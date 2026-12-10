import { sound, webaudio } from '../src';

const realState = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state')!.get!;
const gestures = ['mousedown', 'touchstart', 'touchend'];
// Kept from before the fake timers, to wait for the browser's own promises
const realTimeout = globalThis.setTimeout;

function wait(ms: number): Promise<void>
{
    return new Promise((resolve) => realTimeout(resolve, ms));
}

/** Poll until the check passes, giving up after `cap` milliseconds. Resolves to whether it passed. */
async function until(check: () => boolean, cap = 2000): Promise<boolean>
{
    const end = performance.now() + cap;

    while (!check() && performance.now() < end)
    {
        await wait(5);
    }

    return check();
}

const gesture = (type = 'touchend'): boolean => document.dispatchEvent(new Event(type));

/** A tap on iOS fires all three events */
const tap = (): void => gestures.forEach(gesture);

/** A promise and the function that fulfills it */
function deferred(): { promise: Promise<void>, resolve: () => void }
{
    let resolve!: () => void;
    const promise = new Promise<void>((r) => { resolve = r; });

    return { promise, resolve };
}

// WebKit keeps its output device marked as started after the device failed to start or the system stopped it,
// so resume() starts nothing until a suspend() clears that mark. A tap reconnects a context that iOS stopped,
// or a running one whose clock stands still. Only the order of the calls can be checked here
describe('WebAudioContext reconnect after iOS stops the output', () =>
{
    let ctx: webaudio.WebAudioContext;
    let ac: AudioContext;
    /** The state to report instead of the real one, or undefined to report the real one */
    let reported: string | undefined;
    /** The clock that the context reports */
    let clock: number;

    const state = (): string => realState.call(ac);

    /** Run the clock check once, with the clock moved on or standing still since the last one */
    const check = (moved: boolean): void =>
    {
        if (moved)
        {
            clock += 1;
        }
        vi.advanceTimersByTime(1000);
    };

    /** Let the clock stand still for two checks, as iOS does when the output stopped */
    const stall = (): void =>
    {
        check(true);
        check(false);
    };

    /** Spy on suspend() and resume(), calling through */
    const spy = (): { suspend: ReturnType<typeof vi.spyOn>, resume: ReturnType<typeof vi.spyOn> } =>
        ({ suspend: vi.spyOn(ac, 'suspend'), resume: vi.spyOn(ac, 'resume') });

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
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] });
        reported = undefined;
        clock = 0;
        ctx = new webaudio.WebAudioContext();
        ac = ctx.audioContext;
        Object.defineProperty(ac, 'state', { configurable: true, get: () => reported ?? realState.call(ac) });
        Object.defineProperty(ac, 'currentTime', { configurable: true, get: () => clock });
        gesture();
        expect(await until(() => !(ctx as any)._locked && state() === 'running')).toBe(true);
    });

    afterEach(() =>
    {
        vi.restoreAllMocks();
        delete (document as any).hidden;
        if (ctx.audioContext)
        {
            ctx.destroy();
        }
        vi.useRealTimers();
    });

    it('should suspend, then resume once that settles, on a tap after a screen lock', async () =>
    {
        // A screen lock: interrupted while locked, suspended once the interruption ends
        await ac.suspend();
        reported = 'interrupted';
        const { suspend, resume } = spy();

        // WebKit refuses resume() while interrupted, and can leave a suspend() pending then
        resume.mockImplementationOnce(() =>
            Promise.reject(new DOMException('Failed to start the audio device', 'InvalidStateError')));
        gesture();
        expect(resume).toHaveBeenCalledTimes(1);
        expect(suspend).not.toHaveBeenCalled();
        await wait(20);

        reported = undefined;
        tap();
        expect(suspend).toHaveBeenCalledTimes(1);
        expect(resume).toHaveBeenCalledTimes(1);
        expect(await until(() => resume.mock.calls.length === 2)).toBe(true);
        expect(suspend.mock.invocationCallOrder[0]).toBeLessThan(resume.mock.invocationCallOrder[1]);
        expect(await until(() => state() === 'running')).toBe(true);
        expect(ctx.paused).toBe(false);
    });

    it('should reconnect on a tap when the clock stands still while running, without any event', async () =>
    {
        // An unlock that reports running, or an alarm in Safari
        stall();
        const { suspend, resume } = spy();

        tap();
        expect(suspend).toHaveBeenCalledTimes(1);
        expect(resume).not.toHaveBeenCalled();
        expect(await until(() => resume.mock.calls.length === 1)).toBe(true);
        expect(suspend.mock.invocationCallOrder[0]).toBeLessThan(resume.mock.invocationCallOrder[0]);
        expect(await until(() => state() === 'running')).toBe(true);
    });

    it('should reconnect once for the three events of one tap', async () =>
    {
        stall();
        const { suspend, resume } = spy();

        tap();
        expect(await until(() => resume.mock.calls.length === 1)).toBe(true);
        await wait(20);
        expect(suspend).toHaveBeenCalledTimes(1);
        expect(resume).toHaveBeenCalledTimes(1);
    });

    it('should skip later taps until the resume settles, not just the suspend', async () =>
    {
        stall();
        const { suspend, resume } = spy();
        const pending = deferred();
        const realResume = ac.resume;

        resume.mockImplementationOnce(() => pending.promise.then(() => realResume.call(ac)));
        tap();
        expect(await until(() => resume.mock.calls.length === 1)).toBe(true);
        tap();
        await wait(20);
        expect(suspend).toHaveBeenCalledTimes(1);

        pending.resolve();
        expect(await until(() => state() === 'running')).toBe(true);
    });

    it('should reconnect again on the next tap when the clock still stands still', async () =>
    {
        stall();
        const { suspend, resume } = spy();

        tap();
        expect(await until(() => resume.mock.calls.length === 1)).toBe(true);
        await wait(20);
        check(false);

        tap();
        expect(suspend).toHaveBeenCalledTimes(2);
        expect(await until(() => resume.mock.calls.length === 2)).toBe(true);
    });

    it('should not reconnect once the clock moves on again, as after iOS brings the output back itself', async () =>
    {
        stall();
        check(true);
        const { suspend, resume } = spy();

        tap();
        await wait(20);
        expect(suspend).not.toHaveBeenCalled();
        expect(resume).not.toHaveBeenCalled();
    });

    it('should not reconnect a marked context whose clock moved on before the tap, as after an alarm in Chrome', async () =>
    {
        stall();
        clock += 0.1;
        const { suspend, resume } = spy();

        tap();
        await wait(20);
        expect(suspend).not.toHaveBeenCalled();
        expect(resume).not.toHaveBeenCalled();
    });

    it('should not suspend or resume on a tap while the clock moves on', async () =>
    {
        check(true);
        check(true);
        check(true);
        const { suspend, resume } = spy();

        tap();
        tap();
        await wait(20);
        expect(suspend).not.toHaveBeenCalled();
        expect(resume).not.toHaveBeenCalled();
    });

    it('should not reconnect without a tap', async () =>
    {
        stall();
        const { suspend, resume } = spy();

        check(false);
        check(false);
        await wait(20);
        expect(suspend).not.toHaveBeenCalled();
        expect(resume).not.toHaveBeenCalled();
    });

    it('should try again on the next tap when the suspend rejects', async () =>
    {
        stall();
        const { suspend, resume } = spy();

        suspend.mockImplementationOnce(() => Promise.reject(new DOMException('Interrupted', 'InvalidStateError')));
        tap();
        await wait(20);
        expect(suspend).toHaveBeenCalledTimes(1);
        expect(resume).not.toHaveBeenCalled();

        tap();
        expect(suspend).toHaveBeenCalledTimes(2);
        expect(await until(() => resume.mock.calls.length === 1)).toBe(true);
        expect(await until(() => state() === 'running')).toBe(true);
    });

    it('should still recover on a later tap when a suspend never settles', async () =>
    {
        stall();
        const { suspend, resume } = spy();

        // WebKit parks a suspend() while the session is interrupted
        suspend.mockImplementationOnce(() => new Promise<void>(() => { /* never settles */ }));
        tap();
        await wait(20);
        tap();
        expect(suspend).toHaveBeenCalledTimes(1);

        vi.advanceTimersByTime(1000);
        check(false);
        tap();
        expect(suspend).toHaveBeenCalledTimes(2);
        expect(await until(() => resume.mock.calls.length === 1)).toBe(true);
    });

    it('should still resume when the suspend settles after the time limit', async () =>
    {
        stall();
        const { suspend, resume } = spy();
        const pending = deferred();
        const realSuspend = ac.suspend;

        // WebKit can park a suspend() past the limit, then stop the context once it settles
        suspend.mockImplementationOnce(() => pending.promise.then(() => realSuspend.call(ac)));
        tap();
        vi.advanceTimersByTime(1000);
        pending.resolve();
        expect(await until(() => resume.mock.calls.length === 1)).toBe(true);
        expect(await until(() => state() === 'running')).toBe(true);
    });

    it('should not resume when paused before the suspend settles', async () =>
    {
        stall();
        const { suspend, resume } = spy();
        const pending = deferred();
        const realSuspend = ac.suspend;

        suspend.mockImplementationOnce(() => pending.promise.then(() => realSuspend.call(ac)));
        tap();
        ctx.paused = true;
        pending.resolve();
        expect(await until(() => state() === 'suspended')).toBe(true);
        await wait(20);
        expect(resume).not.toHaveBeenCalled();
    });

    it('should do nothing more when destroyed while a reconnect is in flight', async () =>
    {
        stall();
        const { suspend, resume } = spy();
        const pending = deferred();

        suspend.mockImplementationOnce(() => pending.promise);
        tap();
        ctx.destroy();
        pending.resolve();
        await wait(20);
        expect(resume).not.toHaveBeenCalled();
        expect(vi.getTimerCount()).toBe(0);
    });

    it('should not reconnect on a tap while paused, and watch the clock again once unpaused', async () =>
    {
        // pauseAll(), then a screen lock: the app's pause wins
        stall();
        ctx.paused = true;
        expect(await until(() => state() === 'suspended')).toBe(true);
        const { suspend, resume } = spy();

        tap();
        check(false);
        tap();
        await wait(20);
        expect(suspend).not.toHaveBeenCalled();
        expect(resume).not.toHaveBeenCalled();

        ctx.paused = false;
        expect(await until(() => state() === 'running')).toBe(true);
        check(true);
        tap();
        await wait(20);
        expect(suspend).not.toHaveBeenCalled();

        check(false);
        tap();
        expect(suspend).toHaveBeenCalledTimes(1);
        expect(await until(() => resume.mock.calls.length === 2)).toBe(true);
    });

    it('should undo a waiting blur pause and reconnect on one tap when the clock stands still', async () =>
    {
        stall();
        ctx.autoPause = true;
        globalThis.dispatchEvent(new Event('blur'));
        expect(ctx.paused).toBe(true);
        const { suspend, resume } = spy();

        tap();
        expect(ctx.paused).toBe(false);
        expect(resume).toHaveBeenCalledTimes(1);
        expect(suspend).toHaveBeenCalledTimes(1);
        expect(await until(() => resume.mock.calls.length === 2)).toBe(true);
        expect(suspend.mock.invocationCallOrder[0]).toBeLessThan(resume.mock.invocationCallOrder[1]);
    });

    it('should not mark the context while the page is hidden', async () =>
    {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        check(true);
        check(false);
        check(false);
        delete (document as any).hidden;
        const { suspend } = spy();

        tap();
        await wait(20);
        expect(suspend).not.toHaveBeenCalled();
    });

    it('should not mark the context while it is not running', async () =>
    {
        // An interruption that iOS ends by itself, as an alarm in Chrome
        reported = 'interrupted';
        check(true);
        check(false);
        check(false);
        reported = undefined;
        const { suspend } = spy();

        tap();
        await wait(20);
        expect(suspend).not.toHaveBeenCalled();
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
