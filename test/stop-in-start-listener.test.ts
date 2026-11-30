import { Ticker } from 'pixi.js';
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
    describe(`a start listener that stops the instance (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
    {
        let alias: string;
        let count = 0;
        let s: Sound;

        beforeEach(async () =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
            alias = `stop-in-start-listener-${useLegacy}-${count++}`;
            s = await new Promise<Sound>((resolve, reject) =>
            {
                sound.add(alias, {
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
        });

        type Step = (instance: IMediaInstance, target: Sound) => void;
        const resumes: [string, Step, Step][] = [
            ['instance.paused', (i) => { i.paused = true; }, (i) => { i.paused = false; }],
            ['Sound.resume()', (_i, target) => target.pause(), (_i, target) => target.resume()],
            ['resumeAll()', () => sound.pauseAll(), () => sound.resumeAll()],
        ];

        it.each(resumes)('should stop cleanly on a resume through %s', async (_name, pause, resume) =>
        {
            const listeners = Ticker.shared.count;
            const instance = s.play() as IMediaInstance;

            // Past the load, so the HTML element has its ticker
            expect(await until(() => instance.progress > 0)).toBe(true);
            pause(instance, s);
            instance.once('start', () => instance.stop());

            expect(() => resume(instance, s)).not.toThrow();
            expect(s.isPlaying).toBe(false);
            expect(Ticker.shared.count).toBe(listeners);

            // The pooled instance plays again
            const next = s.play() as IMediaInstance;

            expect(next).toBe(instance);
            expect(await until(() => next.progress > 0.2)).toBe(true);
        });

        it('should stop cleanly on a play() during pauseAll()', async () =>
        {
            const listeners = Ticker.shared.count;
            const instance = s.play() as IMediaInstance;

            expect(await until(() => instance.progress > 0)).toBe(true);
            sound.pauseAll();
            instance.once('start', () => instance.stop());

            expect(() => instance.play({ start: 0, speed: 1, volume: 1, loop: false, muted: false })).not.toThrow();
            expect(s.isPlaying).toBe(false);
            expect(Ticker.shared.count).toBe(listeners);

            // The pooled instance plays after resumeAll() and pauses on the next pauseAll()
            sound.resumeAll();
            const next = s.play() as IMediaInstance;

            expect(next).toBe(instance);
            expect(await until(() => next.progress > 0.2)).toBe(true);
            sound.pauseAll();
            const held = next.progress;

            await wait(200);
            expect(Math.abs(next.progress - held)).toBeLessThan(0.05);
        });
    });
}
