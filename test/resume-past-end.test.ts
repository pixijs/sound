import { type IMediaInstance, Sound, sound, type webaudio } from '../src';

const alert = '/test/resources/alert-7.mp3';
const realTime = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime')!.get!;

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

/**
 * Land the instance's next tick after the end of its play, before the source's `ended`.
 * WebAudio: the tick reads an audio clock moved on by `seconds`. HTML: wait for the element to pass `end`.
 */
async function tickPastEnd(instance: IMediaInstance, seconds: number, end: number): Promise<void>
{
    if (sound.useLegacy)
    {
        const element = (instance as any)._source as HTMLAudioElement;

        await until(() => element.currentTime >= end);

        return;
    }
    const { audioContext } = sound.context as webaudio.WebAudioContext;

    Object.defineProperty(audioContext, 'currentTime', {
        configurable: true,
        get: () => realTime.call(audioContext) + seconds,
    });
    try
    {
        await new Promise((resolve) => instance.once('progress', resolve));
    }
    finally
    {
        delete (audioContext as any).currentTime;
    }
}

/** Resolves after the instance has emitted `count` more `progress` events. */
function ticks(instance: IMediaInstance, count: number): Promise<void>
{
    return new Promise((resolve) =>
    {
        const onProgress = (): void =>
        {
            if (--count <= 0)
            {
                instance.off('progress', onProgress);
                resolve();
            }
        };

        instance.on('progress', onProgress);
    });
}

describe.each([false, true])('resume past the end (useLegacy: %s)', (useLegacy) =>
{
    let s: Sound;

    beforeEach(async () =>
    {
        sound.useLegacy = useLegacy;
        (Sound as any)._pool.length = 0;
        s = await new Promise<Sound>((resolve, reject) =>
        {
            sound.add('pastend', {
                url: alert,
                preload: true,
                loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
            });
        });
    });

    afterEach(() =>
    {
        sound.resumeAll();
        sound.removeAll();
        sound.useLegacy = false;
        (Sound as any)._pool.length = 0;
    });

    it.each([
        ['at speed 1', { start: 0.3, end: 0.5 }],
        ['at speed 2', { start: 0.1, end: 0.3, speed: 2 }],
    ])('should end a sprite paused and resumed after its end (%s)', async (_name, options) =>
    {
        const instance = s.play(options) as IMediaInstance;
        let ends = 0;

        instance.on('end', () => { ends++; });
        // 0.25 s lands between the end and the end of the buffer whether the rate reads 1 or 2
        await tickPastEnd(instance, 0.25, options.end);
        const asserts = vi.spyOn(console, 'assert');

        instance.paused = true;
        instance.paused = false;
        const failed = asserts.mock.calls.filter(([condition]) => !condition);

        asserts.mockRestore();
        expect(failed).toHaveLength(0);

        expect(await until(() => ends > 0, 1000)).toBe(true);
        expect(ends).toBe(1);
        expect(s.instances).not.toContain(instance);
    });

    it('should resume the other sounds when resumeAll() meets a sprite after its end', async () =>
    {
        const sprite = s.play({ start: 0.3, end: 0.5 }) as IMediaInstance;
        const other = s.play({ loop: true }) as IMediaInstance;
        let ends = 0;

        sprite.on('end', () => { ends++; });
        await tickPastEnd(sprite, 0.25, 0.5);
        sound.pauseAll();
        sound.resumeAll();
        let progress = 0;

        other.on('progress', () => { progress++; });

        expect(await until(() => ends > 0, 1000)).toBe(true);
        expect(await until(() => progress > 0, 1000)).toBe(true);
    });

    // WebAudio only: an HTML sprite that ends at the end of the file has ended before it can be paused
    it.skipIf(useLegacy).each([1, 2])('should end a sprite ending at the end of the buffer, resumed %i times after its end',
        async (resumes) =>
        {
            const instance = s.play({ start: 0.4, end: s.duration }) as IMediaInstance;
            let ends = 0;

            instance.on('end', () => { ends++; });
            await tickPastEnd(instance, 0.3, s.duration);
            const starts = vi.spyOn(AudioBufferSourceNode.prototype, 'start');

            for (let i = 0; i < resumes; i++)
            {
                instance.paused = true;
                instance.paused = false;
            }
            const offsets = starts.mock.calls.map(([, offset]) => offset);

            starts.mockRestore();
            // The running total is past the end of the buffer: a wrapped offset replays from before the start
            expect(offsets).toEqual(Array(resumes).fill(s.duration));

            expect(await until(() => ends > 0, 1000)).toBe(true);
            expect(ends).toBe(1);
            expect(s.instances).not.toContain(instance);
        });

    // WebAudio only: HTML play() reads the context after `start`, so a listener that stops it there throws
    it.skipIf(useLegacy)('should not throw when a listener stops a sprite resumed after its end', async () =>
    {
        const instance = s.play({ start: 0.3, end: 0.5 }) as IMediaInstance;

        await tickPastEnd(instance, 0.25, 0.5);
        instance.paused = true;
        instance.once('start', () => instance.stop());

        expect(() => { instance.paused = false; }).not.toThrow();
        expect(s.instances).not.toContain(instance);
    });

    it('should play on when a sprite is paused and resumed before its end', async () =>
    {
        const instance = s.play({ start: 0.1, end: 0.5 }) as IMediaInstance;
        let ends = 0;

        instance.on('end', () => { ends++; });
        instance.paused = true;
        instance.paused = false;
        await ticks(instance, 6);

        expect(ends).toBe(0);
        expect(s.instances).toContain(instance);
    });

    it('should keep a looping sprite looping when paused and resumed after its end', async () =>
    {
        const instance = s.play({ start: 0.1, end: 0.5, loop: true }) as IMediaInstance;
        let ends = 0;

        instance.on('end', () => { ends++; });
        if (useLegacy)
        {
            await ticks(instance, 1);
        }
        else
        {
            await tickPastEnd(instance, 0.45, 0.5);
        }
        instance.paused = true;
        instance.paused = false;
        await ticks(instance, 6);

        expect(ends).toBe(0);
        expect(s.instances).toContain(instance);
    });

    it('should play on when a play with an end of 0 is paused and resumed at its start', async () =>
    {
        const instance = s.play({ end: 0 }) as IMediaInstance;
        let ends = 0;

        instance.on('end', () => { ends++; });
        instance.paused = true;
        instance.paused = false;
        await ticks(instance, 6);

        expect(ends).toBe(0);
        expect(s.instances).toContain(instance);
    });

    it('should play on when a whole-file loop turned off after a wrap is paused and resumed', async () =>
    {
        const instance = s.play({ loop: true }) as IMediaInstance;
        let ends = 0;

        instance.on('end', () => { ends++; });
        if (useLegacy)
        {
            await ticks(instance, 1);
        }
        else
        {
            await tickPastEnd(instance, 0.75, 0);
        }
        instance.loop = false;
        instance.paused = true;
        instance.paused = false;
        await ticks(instance, 6);

        expect(ends).toBe(0);
        expect(s.instances).toContain(instance);
    });
});
