import { type IMediaInstance, Sound, sound } from '../src';

for (const useLegacy of [false, true])
{
    describe(`isPlaying while paused (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
    {
        let s: Sound;

        beforeEach(async () =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
            s = await new Promise<Sound>((resolve, reject) =>
            {
                Sound.from({
                    url: '/test/resources/alert-7.mp3',
                    preload: true,
                    channel: 'm',
                    loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
                });
            });
            sound.add('s', s);
        });

        afterEach(() =>
        {
            sound.channel('m').paused = false;
            sound.removeAll();
            sound.useLegacy = false;
            (Sound as any)._pool.length = 0;
        });

        const playing = (): boolean[] => [s.isPlaying, s.channel!.isPlaying, sound.isPlaying()];

        it.each([
            ['pause()', () => s.pause(), () => s.resume()],
            ['paused', () => { s.paused = true; }, () => { s.paused = false; }],
        ])('should stay false when an instance stops while paused with %s', (_name, pause, resume) =>
        {
            const first = s.play({ loop: true }) as IMediaInstance;
            const second = s.play({ loop: true }) as IMediaInstance;

            pause();
            expect(playing()).toEqual([false, false, false]);
            first.stop();
            expect(playing()).toEqual([false, false, false]);
            resume();
            expect(playing()).toEqual([true, true, true]);
            pause();
            second.stop();
            resume();
            expect(playing()).toEqual([false, false, false]);
        });

        it('should stay true when one of two instances stops', () =>
        {
            const first = s.play({ loop: true }) as IMediaInstance;

            s.play({ loop: true });
            first.stop();
            expect(playing()).toEqual([true, true, true]);
        });

        // A paused channel holds the sound without pausing it, as with pauseAll()
        it('should stay true when an instance stops while the channel is paused', () =>
        {
            const first = s.play({ loop: true }) as IMediaInstance;

            s.play({ loop: true });
            s.channel!.paused = true;
            first.stop();
            expect(playing()).toEqual([true, true, true]);
        });

        // remove() destroys the sound
        it('should be false once the sound is removed', () =>
        {
            s.play({ loop: true });
            s.play({ loop: true });
            expect(s.isPlaying).toBe(true);
            sound.remove('s');
            expect(s.isPlaying).toBe(false);
        });
    });
}
