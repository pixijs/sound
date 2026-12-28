import { type IMediaInstance, Sound, sound, type webaudio } from '../src';

describe('Progress of a looping region (webaudio)', () =>
{
    let mySound: Sound;

    beforeAll(() =>
    {
        sound.useLegacy = false;
    });

    beforeEach(() =>
    {
        const { audioContext } = sound.context as webaudio.WebAudioContext;

        mySound = Sound.from(audioContext.createBuffer(1, audioContext.sampleRate * 10, audioContext.sampleRate));
    });

    afterEach(() =>
    {
        mySound.destroy();
    });

    it.each([
        ['in the middle', 5, 5.2],
        ['at the start of the sound', 0, 0.2],
        ['to the end of the sound', 9.8, null],
        ['with an end past the sound', 9.8, 12],
    ])('stays inside the region after looping (%s)', async (_name, start, end) =>
    {
        const { audioContext } = sound.context as webaudio.WebAudioContext;
        const values: number[] = [];
        const instance: IMediaInstance = await mySound.play({ start, end, loop: true });

        values.push(instance.progress);
        instance.on('progress', (progress: number) => values.push(progress));

        // long enough to go round the 0.2s region a few times
        const until = audioContext.currentTime + 0.7;

        await vi.waitFor(() => expect(audioContext.currentTime).toBeGreaterThan(until), { timeout: 5000 });
        instance.stop();

        const to = Math.min(end ?? 10, 10) / 10;

        for (const progress of values)
        {
            expect(progress).toBeGreaterThanOrEqual(start / 10);
            expect(progress).toBeLessThanOrEqual(to);
        }
        // it went back to the start of the region
        expect(values.some((progress, i) => progress < values[i - 1]!)).toBe(true);
    });
});
