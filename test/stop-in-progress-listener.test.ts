import { Ticker } from 'pixi.js';
import { type IMediaInstance, Sound, sound } from '../src';

const alert = '/test/resources/alert-7.mp3';

function wait(ms: number): Promise<void>
{
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Run the shared ticker by hand until the check passes, giving up after `cap` milliseconds */
async function tickUntil(check: () => boolean, cap = 3000): Promise<boolean>
{
    const end = performance.now() + cap;

    while (!check() && performance.now() < end)
    {
        await wait(10);
        Ticker.shared.update(performance.now());
    }

    return check();
}

for (const useLegacy of [false, true])
{
    describe(`a progress listener that stops the instance (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
    {
        let alias: string;
        let count = 0;
        let s: Sound;

        beforeEach(async () =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
            alias = `stop-in-progress-listener-${useLegacy}-${count++}`;
            s = await new Promise<Sound>((resolve, reject) =>
            {
                sound.add(alias, {
                    url: alert,
                    preload: true,
                    loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
                });
            });
            // Ticked by hand, so an error from a tick fails the test
            Ticker.shared.autoStart = false;
            Ticker.shared.stop();
        });

        afterEach(() =>
        {
            Ticker.shared.autoStart = true;
            Ticker.shared.start();
            sound.removeAll();
        });

        // HTML audio sends the first progress when the element loads, and the rest on ticks
        it.each([
            ['on a tick', true],
            ['at the first progress', false],
        ])('should stop cleanly %s', async (_name, playing) =>
        {
            const listeners = Ticker.shared.count;
            const instance = s.play() as IMediaInstance;

            if (playing)
            {
                expect(await tickUntil(() => instance.progress > 0)).toBe(true);
            }
            let stopped = false;

            instance.on('progress', () =>
            {
                if (!stopped)
                {
                    stopped = true;
                    instance.stop();
                }
            });

            expect(await tickUntil(() => stopped)).toBe(true);
            expect(() => Ticker.shared.update(performance.now() + 1)).not.toThrow();
            expect(s.isPlaying).toBe(false);
            expect(Ticker.shared.count).toBe(listeners);

            // The pooled instance plays again
            const next = s.play() as IMediaInstance;

            expect(next).toBe(instance);
            expect(await tickUntil(() => next.progress > 0.2)).toBe(true);
            expect(Ticker.shared.count).toBe(listeners + 1);
        });
    });
}
