import { type IMediaInstance, Sound, sound } from '../src';

const alert = '/test/resources/alert-7.mp3';

function wait(ms: number): Promise<void>
{
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Poll until the check passes, giving up after `cap` milliseconds. Resolves to whether it passed. */
async function until(check: () => boolean, cap = 3000): Promise<boolean>
{
    const end = performance.now() + cap;

    while (!check() && performance.now() < end)
    {
        await wait(10);
    }

    return check();
}

for (const useLegacy of [false, true])
{
    describe(`Play into a paused sound (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
    {
        const sounds: Sound[] = [];

        /** Make a sound in channel `m`, and wait for it to load */
        function make(options: Record<string, unknown> = {}): Promise<Sound>
        {
            return new Promise<Sound>((resolve, reject) =>
            {
                const created = Sound.from({
                    url: alert,
                    preload: true,
                    channel: 'm',
                    sprites: { part: { start: 0.3, end: 0.5 } },
                    loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
                    ...options,
                });

                sound.add('s', created);
                sounds.push(created);
            });
        }

        /** Record the events of every instance the sound makes, from its creation, so `start` is seen */
        function track(s: Sound): string[]
        {
            const events: string[] = [];
            const original = (s as any)._createInstance.bind(s);

            (s as any)._createInstance = () =>
            {
                const instance = original() as IMediaInstance;

                instance.on('start', () => events.push('start'));
                instance.on('resumed', () => events.push('resumed'));
                instance.on('pause', (paused: boolean) => events.push(`pause:${paused}`));

                return instance;
            };

            return events;
        }

        /** Whether nothing is sounding: the element is paused, or the source node is gone */
        const held = (instance: IMediaInstance): boolean => (useLegacy
            ? ((instance as any)._source?.paused ?? true)
            : !(instance as any)._source);

        /** Whether progress changes within 500 ms. Not `>`, as a loop wraps, and polled, as the audio clock can stall */
        const moves = (instance: IMediaInstance): Promise<boolean> =>
        {
            const before = instance.progress;

            return until(() => instance.progress !== before, 500);
        };

        const play = (s: Sound, options?: any): IMediaInstance => s.play(options) as IMediaInstance;

        /** The sound, its channel and the root `isPlaying` */
        const playing = (s: Sound): boolean[] => [s.isPlaying, s.channel!.isPlaying, sound.isPlaying()];

        beforeEach(() =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
        });

        afterEach(() =>
        {
            sound.resumeAll();
            sound.removeAll();
            sounds.filter((s) => s.media).forEach((s) => s.destroy());
            sounds.length = 0;
            sound.close();
            sound.init();
            sound.useLegacy = false;
            (Sound as any)._pool.length = 0;
        });

        it.each([
            ['pause()', (s: Sound) => s.pause(), (s: Sound) => s.resume()],
            ['paused', (s: Sound) => { s.paused = true; }, (s: Sound) => { s.paused = false; }],
        ])('should hold a play into a sound paused with %s', async (_name, pause, resume) =>
        {
            const s = await make();

            const events = track(s);

            pause(s);
            const instance = play(s, { loop: true });

            expect(held(instance)).toBe(true);
            expect(playing(s)).toEqual([false, false, false]);
            expect(await moves(instance)).toBe(false);
            expect(events).toEqual(['start']);
            expect(instance.progress).toBeLessThan(0.05);

            resume(s);
            expect(events).toEqual(['start', 'resumed', 'start', 'pause:false']);
            expect(await moves(instance)).toBe(true);
            expect(playing(s)).toEqual([true, true, true]);
        });

        it('should keep the start of a sprite played into a paused sound', async () =>
        {
            const s = await make();

            s.pause();
            const instance = play(s, 'part');

            expect(held(instance)).toBe(true);
            expect(instance.progress).toBeGreaterThan(0.44);
            expect(instance.progress).toBeLessThan(0.65);
            s.resume();

            const values: number[] = [];

            instance.on('progress', (p: number) => values.push(p));
            expect(await until(() => values.length > 0)).toBe(true);
            expect(values[0]).toBeGreaterThan(0.44);
            expect(values[0]).toBeLessThan(0.65);
        });

        it('should hold a play that waited for the sound to load', async () =>
        {
            const s = Sound.from({ url: alert, channel: 'm' });

            sound.add('s', s);
            sounds.push(s);
            s.pause();

            const instance = await (s.play() as Promise<IMediaInstance>);

            expect(held(instance)).toBe(true);
            expect(playing(s)).toEqual([false, false, false]);
            s.resume();
            expect(await moves(instance)).toBe(true);
        });

        it('should not complete a play while the sound is paused', async () =>
        {
            const s = await make();
            const complete = vi.fn();

            s.pause();
            play(s, { sprite: 'part', complete });
            // Wait past the end of the 0.2 s sprite: nothing can be polled for a callback that must not run
            await wait(600);
            expect(complete).toHaveBeenCalledTimes(0);
            expect(s.instances.length).toBe(1);
            s.resume();
            expect(await until(() => complete.mock.calls.length > 0)).toBe(true);
            expect(complete).toHaveBeenCalledTimes(1);
        });

        it('should keep isPlaying false when another instance stops while a play is held', async () =>
        {
            const s = await make();
            const a = play(s, { loop: true });

            s.pause();
            const b = play(s, { loop: true });

            expect(held(b)).toBe(true);
            expect(playing(s)).toEqual([false, false, false]);
            a.stop();
            expect(playing(s)).toEqual([false, false, false]);
            expect(held(b)).toBe(true);
            s.resume();
            expect(playing(s)).toEqual([true, true, true]);
            expect(await moves(b)).toBe(true);
        });

        it('should not hold a play into a sound that is not paused', async () =>
        {
            const s = await make();
            const instance = play(s, { loop: true });

            expect(held(instance)).toBe(false);
            expect(playing(s)).toEqual([true, true, true]);
        });
    });
}
