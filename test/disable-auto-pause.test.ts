import { sound, webaudio } from '../src';

describe('disableAutoPause', () =>
{
    afterEach(() =>
    {
        vi.restoreAllMocks();
        sound.close();
        sound.init();
    });

    describe('without WebAudio', () =>
    {
        beforeEach(() =>
        {
            vi.spyOn(webaudio.WebAudioContext, 'AudioContext', 'get').mockReturnValue(null as any);
            sound.close();
            sound.init();
        });

        it('should read true, as nothing pauses on a blur', () =>
        {
            expect(sound.supported).toBe(false);
            expect(sound.disableAutoPause).toBe(true);
        });

        it('should ignore a write', () =>
        {
            expect(() =>
            {
                sound.disableAutoPause = false;
            }).not.toThrow();
            expect(sound.disableAutoPause).toBe(true);
        });
    });

    for (const useLegacy of [false, true])
    {
        it(`should set the WebAudio context's autoPause (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
        {
            const ctx = (sound as any)._webAudioContext;

            sound.useLegacy = useLegacy;
            expect(sound.disableAutoPause).toBe(false);
            sound.disableAutoPause = true;
            expect(sound.disableAutoPause).toBe(true);
            expect(ctx.autoPause).toBe(false);
            sound.disableAutoPause = false;
            expect(ctx.autoPause).toBe(true);
        });
    }
});
