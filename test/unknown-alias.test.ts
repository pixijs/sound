import { htmlaudio, Sound, sound, utils, webaudio } from '../src';

import type { MockInstance } from 'vitest';

const musical = '/test/resources/musical-11.mp3';
const sprites = { a: { start: 0, end: 0.1 } };

for (const useLegacy of [false, true])
{
    describe(`Unknown alias or sprite (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
    {
        const alias = `unknown-alias-${useLegacy}`;
        let loaded: Sound;
        let assert: MockInstance;
        // console.assert is also called with true on every lookup, so count only the failures
        const failedAsserts = (): number => assert.mock.calls.filter(([ok]) => !ok).length;

        beforeAll(async () =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
            loaded = await new Promise<Sound>((resolve, reject) =>
            {
                Sound.from({
                    url: musical,
                    preload: true,
                    sprites,
                    loaded: (err, s) => (err ? reject(err) : resolve(s!)),
                });
            });
            sound.add(alias, loaded);
        });

        beforeEach(() =>
        {
            assert = vi.spyOn(console, 'assert').mockImplementation(() => undefined);
        });

        afterEach(() =>
        {
            assert.mockRestore();
            loaded.stop();
        });

        afterAll(() =>
        {
            sound.remove(alias);
            (Sound as any)._pool.length = 0;
        });

        it.each([
            ['sound.play', () => sound.play('nope'), null],
            ['sound.stop', () => sound.stop('nope'), undefined],
            ['sound.pause', () => sound.pause('nope'), undefined],
            ['sound.resume', () => sound.resume('nope'), undefined],
            ['sound.volume', () => sound.volume('nope'), NaN],
            ['sound.volume with a value', () => sound.volume('nope', 0.5), NaN],
            ['sound.speed', () => sound.speed('nope'), NaN],
            ['sound.speed with a value', () => sound.speed('nope', 2), NaN],
            ['sound.duration', () => sound.duration('nope'), NaN],
            ['sound.play with a sprite name', () => sound.play(alias, 'nope'), null],
            ['Sound.play with a sprite name', () => loaded.play('nope'), null],
            ['Sound.play with a sprite option', () => loaded.play({ sprite: 'nope' }), null],
        ])('should assert once and not throw: %s', (_name, call, expected) =>
        {
            expect(call()).toBe(expected);
            expect(failedAsserts()).toBe(1);
        });

        it('should assert once and not throw: Sound.play with a sprite before load', () =>
        {
            const notLoaded = Sound.from({ url: musical, sprites });

            onTestFinished(() => notLoaded.destroy());
            expect(notLoaded.play('nope')).toBe(null);
            expect(failedAsserts()).toBe(1);
        });

        it('should not assert and keep other sounds: sound.remove', () =>
        {
            expect(sound.remove('nope')).toBe(sound);
            expect(failedAsserts()).toBe(0);
            expect(sound.find(alias)).toBe(loaded);
        });

        it('should not assert for an alias that is already gone: sound.remove', () =>
        {
            const gone = sound.add(`${alias}-gone`, { url: musical });

            sound.add(`${alias}-gone-too`, gone);
            sound.remove(`${alias}-gone`);
            expect(sound.remove(`${alias}-gone-too`)).toBe(sound);
            expect(sound.remove(`${alias}-gone`)).toBe(sound);
            expect(failedAsserts()).toBe(0);
            expect(gone.media).toBe(null);
            expect(sound.find(alias)).toBe(loaded);
        });

        it('should still play a known sprite and read a known sound', () =>
        {
            const Instance = useLegacy ? htmlaudio.HTMLAudioInstance : webaudio.WebAudioInstance;

            expect(sound.play(alias, 'a')).toBeInstanceOf(Instance);
            expect(sound.volume(alias)).toBe(1);
            expect(sound.speed(alias)).toBe(1);
            expect(sound.speed(alias, 2)).toBe(2);
            expect(sound.duration(alias)).toBeGreaterThan(0);
            expect(failedAsserts()).toBe(0);
            sound.speed(alias, 1);
        });
    });
}

for (const useLegacy of [false, true])
{
    describe(`playOnce removed while loading (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
    {
        let assert: MockInstance;
        let error: MockInstance;
        const failedAsserts = (): number => assert.mock.calls.filter(([ok]) => !ok).length;

        beforeEach(() =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
            assert = vi.spyOn(console, 'assert').mockImplementation(() => undefined);
            error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        });

        afterEach(() =>
        {
            assert.mockRestore();
            error.mockRestore();
            if (!sound.context)
            {
                sound.init();
            }
            sound.removeAll();
            (Sound as any)._pool.length = 0;
        });

        it('should not assert when the sound was removed while loading', async () =>
        {
            const err = await new Promise((resolve) =>
            {
                utils.playOnce('/test/resources/alert-12.mp3', resolve);
                sound.removeAll();
            });

            expect(err).toBeInstanceOf(Error);
            expect(error).toHaveBeenCalledTimes(1);
            expect(failedAsserts()).toBe(0);
        });

        it('should report the load error when the library closes while loading', async () =>
        {
            const err = await new Promise((resolve) =>
            {
                utils.playOnce('/test/resources/alert-12.mp3', resolve);
                sound.close();
            });

            expect(err).toBeInstanceOf(Error);
            expect(error).toHaveBeenCalledTimes(1);
        });

        it('should remove the alias when the file fails to load', async () =>
        {
            let alias = '';
            const err = await new Promise((resolve) =>
            {
                alias = utils.playOnce('/test/resources/missing.mp3', resolve);
            });

            expect(err).toBeInstanceOf(Error);
            expect(sound.exists(alias)).toBe(false);
            expect(failedAsserts()).toBe(0);
        });
    });
}
