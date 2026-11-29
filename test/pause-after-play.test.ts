import { type IMediaInstance, Sound, sound } from '../src';

const alert = '/test/resources/alert-7.mp3';

// The sprite's start as a progress value, less a little for rounding
const partStart = 0.44;

/** Poll until the check passes, giving up after `cap` milliseconds. Resolves to whether it passed. */
async function until(check: () => boolean, cap = 3000): Promise<boolean>
{
    const end = performance.now() + cap;

    while (!check() && performance.now() < end)
    {
        await new Promise((resolve) => setTimeout(resolve, 10));
    }

    return check();
}

for (const useLegacy of [false, true])
{
    describe(`Pause and resume right after play() (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
    {
        let count = 0;
        let s: Sound;

        // In the same task as play(), so an <audio> element can't have loaded its metadata yet
        const pauses: Record<string, (instance: IMediaInstance) => void> = {
            'the instance': (instance) =>
            {
                instance.paused = true;
                instance.paused = false;
            },
            'the sound': () =>
            {
                s.pause();
                s.resume();
            },
            'all sounds': () =>
            {
                sound.pauseAll();
                sound.resumeAll();
            },
        };

        const eachPause = it.each(Object.entries(pauses));

        /** The lowest progress until the instance ends or passes 0.6, where the file's end and a loop are still ahead */
        const lowestProgress = async (instance: IMediaInstance): Promise<number> =>
        {
            let lowest = Infinity;
            let done = false;

            instance.on('progress', (progress: number) =>
            {
                done ||= progress > 0.6;
                if (!done)
                {
                    lowest = Math.min(lowest, progress);
                }
            });
            instance.once('end', () => { done = true; });
            expect(await until(() => done)).toBe(true);

            return lowest;
        };

        beforeEach(async () =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
            s = await new Promise<Sound>((resolve, reject) =>
            {
                sound.add(`pause-after-play-${useLegacy}-${count++}`, {
                    url: alert,
                    preload: true,
                    sprites: { part: { start: 0.3, end: 0.5 } },
                    loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
                });
            });
        });

        afterEach(() =>
        {
            vi.restoreAllMocks();
            sound.removeAll();
            sound.resumeAll();
            sound.useLegacy = false;
            (Sound as any)._pool.length = 0;
        });

        eachPause('should play a sprite from its start after pausing and resuming %s', async (_name, pause) =>
        {
            const instance = s.play('part') as IMediaInstance;

            pause(instance);

            expect(await lowestProgress(instance)).toBeGreaterThan(partStart);
        });

        eachPause('should play from the start option after pausing and resuming %s', async (_name, pause) =>
        {
            const instance = s.play({ start: 0.3 }) as IMediaInstance;

            pause(instance);

            expect(await lowestProgress(instance)).toBeGreaterThan(partStart);
        });

        it('should play a looping sound from the start option after a pause and resume', async () =>
        {
            const instance = s.play({ start: 0.3, loop: true }) as IMediaInstance;

            instance.paused = true;
            instance.paused = false;

            expect(await lowestProgress(instance)).toBeGreaterThan(partStart);
        });

        it('should play a pooled instance from the sprite start after a pause and resume', async () =>
        {
            const first = s.play('part') as IMediaInstance;

            let ended = false;

            first.once('end', () => { ended = true; });
            expect(await until(() => ended)).toBe(true);

            const instance = s.play('part') as IMediaInstance;

            expect(instance).toBe(first);
            instance.paused = true;
            instance.paused = false;

            expect(await lowestProgress(instance)).toBeGreaterThan(partStart);
        });

        // In the same task as play(), so the stopped play's element loads after the instance is reused
        const stops: Record<string, (first: IMediaInstance) => void> = {
            'the instance': (first) => first.stop(),
            'the sound': () => s.stop(),
            'it with a single-instance play': () => { s.singleInstance = true; },
        };

        it.each(Object.entries(stops))('should play a pooled instance from the sprite start after stopping %s',
            async (_name, stop) =>
            {
                const first = s.play() as IMediaInstance;

                stop(first);

                const instance = s.play('part') as IMediaInstance;

                expect(instance).toBe(first);
                expect(await lowestProgress(instance)).toBeGreaterThan(partStart);
            });

        // WebAudio has no element to seek
        if (useLegacy)
        {
            // As Firefox can, when it loads the metadata before the element can seek
            it('should play from the start option when the element can only seek once its data loads', async () =>
            {
                const seek = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime')!.set!;

                vi.spyOn(HTMLMediaElement.prototype, 'currentTime', 'set').mockImplementation(
                    function drop(this: HTMLMediaElement, time: number)
                    {
                        if (this.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA)
                        {
                            seek.call(this, time);
                        }
                    });
                const instance = s.play({ start: 0.3 }) as IMediaInstance;

                expect(await lowestProgress(instance)).toBeGreaterThan(partStart);
            });

            it('should not seek when resuming where it paused', async () =>
            {
                const instance = s.play() as IMediaInstance;
                const source: HTMLAudioElement = (instance as any)._source;
                let seeks = 0;

                expect(await until(() => instance.progress > 0.1)).toBe(true);
                source.addEventListener('seeking', () => seeks++);
                instance.paused = true;
                const { currentTime } = source;

                instance.paused = false;

                expect(await until(() => source.currentTime > currentTime)).toBe(true);
                expect(seeks).toBe(0);
            });
        }
    });
}
