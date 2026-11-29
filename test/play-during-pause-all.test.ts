import { htmlaudio, type IMediaInstance, Sound, sound, utils, webaudio } from '../src';

const alert = '/test/resources/alert-7.mp3';

// The sprite's start as a progress value, less a little for rounding
const partStart = 0.44;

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
    describe(`pauseAll() and context.paused (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
    {
        let alias: string;
        let count = 0;
        let s: Sound;

        /** Whether the instance is silent and stays where it started for 200 ms */
        const waits = async (instance: IMediaInstance, start: number): Promise<boolean> =>
        {
            // Firefox's clock can run one more render block, about 12 ms, after pauseAll()
            const still = (): boolean => (useLegacy
                ? (instance as any)._source.paused
                : sound.context.audioContext.state === 'suspended')
                && Math.abs(instance.progress - start) < 0.05;

            // An <audio> element only reports its start once the metadata is in
            if (!await until(still))
            {
                return false;
            }
            await wait(200);

            return still();
        };

        /** Every progress value from now until the instance ends */
        const progressToEnd = async (instance: IMediaInstance): Promise<number[]> =>
        {
            const values: number[] = [];
            let ended = false;

            instance.on('progress', (progress: number) => values.push(progress));
            instance.once('end', () => { ended = true; });
            expect(await until(() => ended)).toBe(true);

            return values;
        };

        beforeEach(async () =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
            alias = `play-during-pause-all-${useLegacy}-${count++}`;
            s = await new Promise<Sound>((resolve, reject) =>
            {
                sound.add(alias, {
                    url: alert,
                    preload: true,
                    sprites: { part: { start: 0.3, end: 0.5 } },
                    loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
                });
            });
        });

        afterEach(() =>
        {
            sound.removeAll();
            sound.resumeAll();
            sound.useLegacy = false;
            (Sound as any)._pool.length = 0;
        });

        const entries: [string, () => IMediaInstance, number][] = [
            ['Sound.play()', () => s.play() as IMediaInstance, 0],
            ['sound.play(alias)', () => sound.play(alias) as IMediaInstance, 0],
            ['a sprite', () => s.play('part') as IMediaInstance, 0.45],
            ['a start option', () => s.play({ start: 0.3 }) as IMediaInstance, 0.45],
        ];

        it.each(entries)('should wait for resumeAll, then play from its start: %s', async (_name, play, start) =>
        {
            sound.pauseAll();

            const instance = play();

            expect(await waits(instance, start)).toBe(true);
            expect(s.isPlaying).toBe(true);

            sound.resumeAll();

            const values = await progressToEnd(instance);

            // Only the first: a WebAudio tick between the end of the buffer and `ended` wraps to near 0
            expect(values[0]).toBeGreaterThan(start - 0.01);
            expect(values[0]).toBeLessThan(start + 0.2);
        });

        it('should wait after togglePauseAll', async () =>
        {
            expect(sound.togglePauseAll()).toBe(true);
            expect(await waits(s.play() as IMediaInstance, 0)).toBe(true);
        });

        it('should play a sprite from its start when resumeAll follows in the same tick', async () =>
        {
            sound.pauseAll();

            const instance = s.play('part') as IMediaInstance;

            sound.resumeAll();

            expect(Math.min(...await progressToEnd(instance))).toBeGreaterThan(partStart);
        });

        it('should keep looping after resumeAll', async () =>
        {
            sound.pauseAll();

            const instance = s.play({ loop: true }) as IMediaInstance;

            expect(await waits(instance, 0)).toBe(true);
            sound.resumeAll();

            let last = 0;
            let wrapped = false;

            instance.on('progress', (progress: number) =>
            {
                wrapped ||= progress < last;
                last = progress;
            });
            expect(await until(() => wrapped)).toBe(true);
        });

        it('should hold playOnce until resumeAll', async () =>
        {
            let completed = false;

            sound.pauseAll();

            const once = sound.find(utils.playOnce(alert, () => { completed = true; }));

            expect(await until(() => once.instances.length > 0)).toBe(true);
            expect(await waits(once.instances[0]!, 0)).toBe(true);
            expect(completed).toBe(false);

            sound.resumeAll();
            expect(await until(() => completed)).toBe(true);
        });

        it('should stay stopped when stopped before resumeAll, and play again after', async () =>
        {
            sound.pauseAll();

            const instance = s.play() as IMediaInstance;

            instance.stop();
            sound.resumeAll();
            expect(s.isPlaying).toBe(false);

            // The same instance comes back from the pool
            const next = s.play() as IMediaInstance;

            expect(next).toBe(instance);
            expect(await until(() => next.progress > 0.1)).toBe(true);
        });

        it('should not be paused when created', () =>
        {
            const context = useLegacy ? new htmlaudio.HTMLAudioContext() : new webaudio.WebAudioContext();

            expect(context.paused).toBe(false);
            context.destroy();
        });

        it('should wait while context.paused is set, then play from its start when set to false', async () =>
        {
            sound.context.paused = true;

            const instance = s.play() as IMediaInstance;

            expect(await waits(instance, 0)).toBe(true);

            sound.context.paused = false;

            expect((await progressToEnd(instance))[0]).toBeLessThan(0.2);
        });

        it('should pause a playing sound when context.paused is set, and carry on when set to false', async () =>
        {
            const instance = s.play() as IMediaInstance;

            expect(await until(() => instance.progress > 0.1)).toBe(true);

            sound.context.paused = true;

            const { progress } = instance;

            expect(await waits(instance, progress)).toBe(true);

            sound.context.paused = false;

            // No upper bound: under load Chromium can resume an <audio> element a few hundred ms past its pause
            expect((await progressToEnd(instance))[0]).toBeGreaterThan(progress - 0.01);
        });
    });
}
