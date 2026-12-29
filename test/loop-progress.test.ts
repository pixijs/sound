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
        ['in the middle', 5.1, 5.3],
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

        expect(values[0]).toBeCloseTo(start / 10, 2);
        for (const progress of values)
        {
            expect(progress).toBeGreaterThanOrEqual(start / 10);
            expect(progress).toBeLessThanOrEqual(to);
        }
        // it went back to the start of the region
        expect(values.some((progress, i) => progress < values[i - 1]!)).toBe(true);
    });

    /** Lets the audio clock move on by `seconds`. */
    async function play(seconds: number): Promise<void>
    {
        const { audioContext } = sound.context as webaudio.WebAudioContext;
        const until = audioContext.currentTime + seconds;

        await vi.waitFor(() => expect(audioContext.currentTime).toBeGreaterThan(until), { timeout: 5000 });
    }

    it('keeps in step with the audio as it loops', async () =>
    {
        const { audioContext } = sound.context as webaudio.WebAudioContext;
        const instance: IMediaInstance = await mySound.play({ start: 5.3, end: 6.3, loop: true });
        const startedAt = audioContext.currentTime;

        await play(1.5);
        const [progress, played] = await new Promise<[number, number]>((resolve) =>
        {
            instance.once('progress', (value: number) => resolve([value, audioContext.currentTime - startedAt]));
        });

        expect(progress).toBeCloseTo((5.3 + (played % 1)) / 10, 2);
    });

    it('starts from 0 when the start is the end of the sound', async () =>
    {
        const instance: IMediaInstance = await mySound.play({ start: 10, loop: true });

        expect(instance.progress).toBe(0);
    });

    it('goes on past the region when loop is turned off', async () =>
    {
        const instance: IMediaInstance = await mySound.play({ start: 0, end: 0.2, loop: true });

        await play(0.5);
        instance.loop = false;
        await play(0.4);

        // the region ends at 0.02 of the sound
        await vi.waitFor(() => expect(instance.progress).toBeGreaterThan(0.03));
        instance.stop();
    });

    it('keeps in step when loop is turned back on past the region', async () =>
    {
        const { audioContext } = sound.context as webaudio.WebAudioContext;
        const instance: IMediaInstance = await mySound.play({ start: 5, end: 6, loop: true });

        instance.loop = false;
        await play(1.5);
        instance.loop = true;

        const turnedOnAt = audioContext.currentTime;

        await play(0.3);
        const [progress, played] = await new Promise<[number, number]>((resolve) =>
        {
            instance.once('progress', (value: number) => resolve([value, audioContext.currentTime - turnedOnAt]));
        });

        expect(progress).toBeCloseTo((5 + (played % 1)) / 10, 2);
        instance.stop();
    });

    it('resumes where it paused after looping, with loop turned off', async () =>
    {
        const instance: IMediaInstance = await mySound.play({ start: 5, end: 6, loop: true });
        let ended = false;

        instance.on('end', () => { ended = true; });
        await play(1.3);
        instance.loop = false;
        instance.paused = true;

        const paused = instance.progress;

        instance.paused = false;
        await play(0.2);

        expect(ended).toBe(false);
        expect(paused).toBeLessThan(0.6);
        expect(instance.progress).toBeGreaterThan(paused);
        instance.stop();
    });
});
