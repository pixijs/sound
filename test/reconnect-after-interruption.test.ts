import { sound, webaudio } from '../src';

const realState = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state')!.get!;
const gestures = ['mousedown', 'touchstart', 'touchend'];

function wait(ms: number): Promise<void>
{
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Poll until the check passes, giving up after `cap` milliseconds. Resolves to whether it passed. */
async function until(check: () => boolean, cap = 2000): Promise<boolean>
{
    const end = performance.now() + cap;

    while (!check() && performance.now() < end)
    {
        await wait(10);
    }

    return check();
}

const gesture = (type = 'touchend'): boolean => document.dispatchEvent(new Event(type));

/** A tap on iOS fires all three events */
const tap = (): void => gestures.forEach(gesture);

// iOS can report "running" again after an alarm, Siri or a call while the output stays silent, until the
// context is suspended and resumed in a user gesture. Only the order of the calls can be checked here
describe('WebAudioContext reconnect after an interruption', () =>
{
    let ctx: webaudio.WebAudioContext;
    let ac: AudioContext;
    /** The state to report instead of the real one, or undefined to report the real one */
    let reported: string | undefined;

    const state = (): string => realState.call(ac);

    /** Whether the audio clock moves on */
    const advances = async (): Promise<boolean> =>
    {
        const time = ac.currentTime;

        return until(() => ac.currentTime > time);
    };
    const needsReconnect = (): boolean => (ctx as any)._needsReconnect;

    /** Report "interrupted" as WebKit does, then the real state again, as iOS does once the interruption ends */
    const interruptAndReturn = (): void =>
    {
        reported = 'interrupted';
        ac.dispatchEvent(new Event('statechange'));
        reported = undefined;
        expect(ac.state).toBe('running');
        expect(needsReconnect()).toBe(true);
    };

    beforeAll(() =>
    {
        // Keep the library's own context out of these taps
        sound.disableAutoPause = true;
    });

    afterAll(() =>
    {
        sound.disableAutoPause = false;
    });

    beforeEach(async () =>
    {
        reported = undefined;
        ctx = new webaudio.WebAudioContext();
        ac = ctx.audioContext;
        Object.defineProperty(ac, 'state', { configurable: true, get: () => reported ?? realState.call(ac) });
        gesture();
        expect(await until(() => !(ctx as any)._locked && state() === 'running')).toBe(true);
    });

    afterEach(() =>
    {
        vi.restoreAllMocks();
        if (ctx.audioContext)
        {
            ctx.destroy();
        }
    });

    it('should suspend, then resume once that settles, on a tap after an interruption', async () =>
    {
        interruptAndReturn();
        const suspend = vi.spyOn(ac, 'suspend');
        const resume = vi.spyOn(ac, 'resume');

        tap();
        expect(suspend).toHaveBeenCalledTimes(1);
        expect(resume).not.toHaveBeenCalled();
        expect(await until(() => resume.mock.calls.length === 1)).toBe(true);
        expect(suspend.mock.invocationCallOrder[0]).toBeLessThan(resume.mock.invocationCallOrder[0]);
        expect(await until(() => !needsReconnect())).toBe(true);
        expect(state()).toBe('running');
        expect(ctx.paused).toBe(false);
    });

    it('should reconnect only once', async () =>
    {
        interruptAndReturn();
        tap();
        expect(await until(() => !needsReconnect())).toBe(true);
        const suspend = vi.spyOn(ac, 'suspend');
        const resume = vi.spyOn(ac, 'resume');

        tap();
        await wait(50);
        expect(suspend).not.toHaveBeenCalled();
        expect(resume).not.toHaveBeenCalled();
    });

    it('should not suspend or resume on a tap when there was no interruption', async () =>
    {
        const suspend = vi.spyOn(ac, 'suspend');
        const resume = vi.spyOn(ac, 'resume');

        tap();
        await wait(50);
        expect(suspend).not.toHaveBeenCalled();
        expect(resume).not.toHaveBeenCalled();
        expect(state()).toBe('running');
    });

    it('should not reconnect on a tap while paused, and reconnect on a tap once unpaused', async () =>
    {
        interruptAndReturn();
        ctx.paused = true;
        expect(await until(() => state() === 'suspended')).toBe(true);
        const suspend = vi.spyOn(ac, 'suspend');
        const resume = vi.spyOn(ac, 'resume');

        tap();
        await wait(50);
        expect(suspend).not.toHaveBeenCalled();
        expect(resume).not.toHaveBeenCalled();
        expect(needsReconnect()).toBe(true);

        ctx.paused = false;
        expect(await until(() => state() === 'running')).toBe(true);
        suspend.mockClear();
        resume.mockClear();
        tap();
        expect(suspend).toHaveBeenCalledTimes(1);
        expect(await until(() => !needsReconnect())).toBe(true);
        expect(resume).toHaveBeenCalledTimes(1);
        expect(state()).toBe('running');
    });

    it('should not resume when paused before the suspend settles', async () =>
    {
        interruptAndReturn();
        const realSuspend = ac.suspend;
        let release!: () => void;
        const suspend = vi.spyOn(ac, 'suspend').mockImplementationOnce(() =>
            new Promise<void>((resolve) => { release = () => resolve(realSuspend.call(ac)); }));
        const resume = vi.spyOn(ac, 'resume');

        tap();
        expect(suspend).toHaveBeenCalledTimes(1);
        ctx.paused = true;
        release();
        expect(await until(() => state() === 'suspended')).toBe(true);
        await wait(50);
        expect(resume).not.toHaveBeenCalled();
        expect(state()).toBe('suspended');
        expect(needsReconnect()).toBe(true);
    });

    it('should try again on the next tap when the reconnect fails', async () =>
    {
        interruptAndReturn();
        const suspend = vi.spyOn(ac, 'suspend');
        // iOS can reject with "InvalidStateError: Failed to start the audio device"
        const resume = vi.spyOn(ac, 'resume').mockImplementationOnce(() =>
            Promise.reject(new DOMException('Failed to start the audio device', 'InvalidStateError')));

        tap();
        expect(await until(() => resume.mock.calls.length === 1)).toBe(true);
        await wait(50);
        expect(needsReconnect()).toBe(true);
        expect(state()).toBe('suspended');

        tap();
        expect(suspend).toHaveBeenCalledTimes(2);
        expect(await until(() => !needsReconnect())).toBe(true);
        expect(resume).toHaveBeenCalledTimes(2);
        expect(state()).toBe('running');
    });

    it('should only resume on a tap while still interrupted, and reconnect on a tap once it is not', async () =>
    {
        interruptAndReturn();
        await ac.suspend();
        reported = 'interrupted';
        // WebKit refuses resume() while interrupted
        const resume = vi.spyOn(ac, 'resume').mockImplementationOnce(() =>
            Promise.reject(new DOMException('Interrupted', 'InvalidStateError')));
        const suspend = vi.spyOn(ac, 'suspend');

        gesture();
        expect(resume).toHaveBeenCalledTimes(1);
        expect(suspend).not.toHaveBeenCalled();
        await wait(50);
        expect(needsReconnect()).toBe(true);

        reported = undefined;
        gesture();
        expect(suspend).toHaveBeenCalledTimes(1);
        expect(await until(() => !needsReconnect())).toBe(true);
        expect(state()).toBe('running');
    });

    describe('when the clock stands still after a resume', () =>
    {
        const realTime = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime')!.get!;

        /** Report the clock as standing still, as iOS does when its output device didn't start */
        const freeze = (): void =>
        {
            const time = realTime.call(ac);

            Object.defineProperty(ac, 'currentTime', { configurable: true, get: () => time });
        };
        const thaw = (): void =>
        {
            delete (ac as any).currentTime;
        };

        /** Pause, then unpause with the clock standing still, as a screen lock's blur and the unlock's focus do */
        const lockAndUnlock = async (): Promise<void> =>
        {
            ctx.paused = true;
            expect(await until(() => state() === 'suspended')).toBe(true);
            freeze();
            ctx.paused = false;
            expect(await until(() => state() === 'running')).toBe(true);
        };

        afterEach(thaw);

        it('should reconnect on the next tap, without an interruption before', async () =>
        {
            await lockAndUnlock();
            expect(await until(needsReconnect)).toBe(true);
            thaw();
            const suspend = vi.spyOn(ac, 'suspend');
            const resume = vi.spyOn(ac, 'resume');

            tap();
            expect(suspend).toHaveBeenCalledTimes(1);
            expect(await until(() => !needsReconnect())).toBe(true);
            expect(resume).toHaveBeenCalledTimes(1);
            expect(suspend.mock.invocationCallOrder[0]).toBeLessThan(resume.mock.invocationCallOrder[0]);
            await wait(500);
            expect(needsReconnect()).toBe(false);
        });

        it('should not reconnect without a tap', async () =>
        {
            await lockAndUnlock();
            const suspend = vi.spyOn(ac, 'suspend');

            await wait(800);
            expect(needsReconnect()).toBe(true);
            expect(suspend).not.toHaveBeenCalled();
        });

        it('should reconnect again on the next tap when the clock still stands still', async () =>
        {
            await lockAndUnlock();
            expect(await until(needsReconnect)).toBe(true);
            const suspend = vi.spyOn(ac, 'suspend');

            tap();
            expect(await until(() => !needsReconnect())).toBe(true);
            expect(await until(needsReconnect)).toBe(true);

            thaw();
            tap();
            expect(suspend).toHaveBeenCalledTimes(2);
            expect(await until(() => !needsReconnect())).toBe(true);
            await wait(500);
            expect(needsReconnect()).toBe(false);
        });

        it('should reconnect on the next tap when the clock stops without any event', async () =>
        {
            // On iOS an alarm can stop the output of a running context and leave it `running`
            expect(await advances()).toBe(true);
            freeze();
            expect(await until(needsReconnect, 3000)).toBe(true);
            thaw();
            const suspend = vi.spyOn(ac, 'suspend');
            const resume = vi.spyOn(ac, 'resume');

            tap();
            expect(suspend).toHaveBeenCalledTimes(1);
            expect(await until(() => !needsReconnect())).toBe(true);
            expect(resume).toHaveBeenCalledTimes(1);
        });

        it('should not mark it while the clock moves on', async () =>
        {
            await wait(2500);
            expect(needsReconnect()).toBe(false);
        });

        it('should not mark it while paused', async () =>
        {
            ctx.paused = true;
            expect(await until(() => state() === 'suspended')).toBe(true);
            await wait(2500);
            expect(needsReconnect()).toBe(false);
        });

        it('should not mark it when the clock moves on', async () =>
        {
            ctx.paused = true;
            expect(await until(() => state() === 'suspended')).toBe(true);
            ctx.paused = false;
            expect(await until(() => state() === 'running')).toBe(true);
            await wait(600);
            expect(needsReconnect()).toBe(false);
        });

        it('should not mark it when paused before the check', async () =>
        {
            await lockAndUnlock();
            ctx.paused = true;
            await wait(600);
            expect(needsReconnect()).toBe(false);
        });
    });

    it('should stop listening for interruptions once destroyed', () =>
    {
        ctx.destroy();
        reported = 'interrupted';
        ac.dispatchEvent(new Event('statechange'));
        expect(needsReconnect()).toBe(false);
    });
});

describe('WebAudioContext interrupted before it is unlocked', () =>
{
    it('should not reconnect after the unlock', async () =>
    {
        const stub = vi.spyOn(BaseAudioContext.prototype, 'state', 'get').mockReturnValue('suspended');
        const ctx = new webaudio.WebAudioContext();
        const ac = ctx.audioContext;

        stub.mockReturnValue('interrupted' as AudioContextState);
        ac.dispatchEvent(new Event('statechange'));
        stub.mockRestore();
        expect((ctx as any)._locked).toBe(true);
        expect((ctx as any)._needsReconnect).toBe(false);

        document.dispatchEvent(new Event('touchend'));
        expect(await until(() => !(ctx as any)._locked && realState.call(ac) === 'running')).toBe(true);
        const suspend = vi.spyOn(ac, 'suspend');

        tap();
        await wait(50);
        expect(suspend).not.toHaveBeenCalled();
        ctx.destroy();
    });
});

describe('WebAudioContext interrupted before it is unlocked', () =>
{
    it('should not reconnect after the unlock', async () =>
    {
        const stub = vi.spyOn(BaseAudioContext.prototype, 'state', 'get').mockReturnValue('suspended');
        const ctx = new webaudio.WebAudioContext();
        const ac = ctx.audioContext;

        stub.mockReturnValue('interrupted' as AudioContextState);
        ac.dispatchEvent(new Event('statechange'));
        stub.mockRestore();
        expect((ctx as any)._locked).toBe(true);
        expect((ctx as any)._needsReconnect).toBe(false);

        gesture();
        expect(await until(() => !(ctx as any)._locked && realState.call(ac) === 'running')).toBe(true);
        const suspend = vi.spyOn(ac, 'suspend');

        tap();
        await wait(50);
        expect(suspend).not.toHaveBeenCalled();
        vi.restoreAllMocks();
        ctx.destroy();
    });
});
