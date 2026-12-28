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
        ['with an end', 5, 8],
        ['to the end of the sound', 7, null],
    ])('starts at the start of the region and stays inside it (%s)', async (_name, start, end) =>
    {
        const values: number[] = [];
        const instance: IMediaInstance = await mySound.play({ start, end, loop: true });
        const first = instance.progress;

        instance.on('progress', (progress: number) => values.push(progress));
        await new Promise<void>((resolve) => { instance.on('progress', () => resolve()); });

        const to = (end ?? 10) / 10;

        for (const progress of [first, ...values])
        {
            expect(progress).toBeGreaterThanOrEqual(start / 10);
            expect(progress).toBeLessThan(to);
        }
        expect(first).toBeCloseTo(start / 10, 2);
    });
});
