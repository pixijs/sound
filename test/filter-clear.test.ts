import { Filterable, filters, type htmlaudio, type IMediaInstance, Sound, sound, type webaudio } from '../src';

function wait(ms: number): Promise<void>
{
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Poll until the check passes, giving up after `cap` milliseconds. Resolves to whether it passed. */
async function until(check: () => boolean, cap = 2000): Promise<boolean>
{
    const end = performance.now() + cap;

    while (!check() && performance.now() < end)
    {
        await wait(5);
    }

    return check();
}

/** A filter that multiplies by `value` */
function gainFilter(context: BaseAudioContext, value: number): filters.Filter
{
    const gain = context.createGain();

    gain.gain.value = value;

    return new filters.Filter(gain);
}

describe('Cleared filters (Filterable)', () =>
{
    it.each([[[]], [null]])('should stop feeding a filter cleared with %j', async (cleared) =>
    {
        // Two chains into one output, like two channels, with a constant 1 into the first only
        const context = new OfflineAudioContext(1, 256, 44100);
        const constant = context.createConstantSource();
        const inputA = context.createGain();
        const inputB = context.createGain();

        constant.connect(inputA);
        inputA.connect(context.destination);
        inputB.connect(context.destination);
        const a = new Filterable(inputA, context.destination);
        const b = new Filterable(inputB, context.destination);
        const triple = gainFilter(context, 3);

        a.filters = [triple];
        a.filters = cleared as any;
        b.filters = [triple];
        constant.start();
        const output = await context.startRendering();

        expect(output.getChannelData(0)[128]).toBeCloseTo(1, 5);
    });
});

describe('Cleared filters (webaudio)', () =>
{
    const LEVEL = 0.1;
    const samples = new Float32Array(512);
    const ac = (): AudioContext => (sound.context as webaudio.WebAudioContext).audioContext;
    const sounds: Sound[] = [];

    /** Loudest sample the analyser holds */
    function level(tap: AnalyserNode): number
    {
        tap.getFloatTimeDomainData(samples);

        return samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
    }

    /** Level once the audio clock has moved on, so the analyser holds no samples from before */
    async function settled(tap: AnalyserNode): Promise<number>
    {
        const t = ac().currentTime;

        await until(() => ac().currentTime > t + 0.1);

        return level(tap);
    }

    /** Plays a looped constant LEVEL, measured by a tap in filtersAll */
    async function playing(options: Record<string, unknown> = {}): Promise<{ instance: IMediaInstance, tap: AnalyserNode }>
    {
        const buffer = ac().createBuffer(1, ac().sampleRate, ac().sampleRate);

        buffer.getChannelData(0).fill(LEVEL);
        const s = await new Promise<Sound>((resolve, reject) => Sound.from({
            source: buffer,
            preload: true,
            loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
            ...options,
        }));

        sounds.push(s);
        const tap = ac().createAnalyser();

        tap.fftSize = samples.length;
        sound.filtersAll = [new filters.Filter(tap)];
        const instance = s.play({ loop: true }) as IMediaInstance;

        await until(() => ac().state === 'running');
        expect(await settled(tap)).toBeCloseTo(LEVEL, 5);

        return { instance, tap };
    }

    beforeEach(() =>
    {
        sound.useLegacy = false;
        document.dispatchEvent(new Event('mousedown'));
    });

    afterEach(() =>
    {
        sounds.forEach((s) => s.destroy());
        sounds.length = 0;
        sound.filtersAll = null as any;
        sound.close();
        sound.init();
        (Sound as any)._pool.length = 0;
    });

    it('should not play a channel through a filter moved to another channel', async () =>
    {
        const { tap } = await playing({ channel: 'a' });
        const triple = gainFilter(ac(), 3);

        sound.channel('a').filters = [triple];
        sound.channel('a').filters = [];
        sound.channel('b').filters = [triple];

        expect(await settled(tap)).toBeCloseTo(LEVEL, 5);
    });

    it('should not play an instance through a filter it no longer has', async () =>
    {
        const { instance, tap } = await playing();
        const triple = gainFilter(ac(), 3);
        const webAudioInstance = instance as webaudio.WebAudioInstance;

        webAudioInstance.filters = [triple];
        expect(await settled(tap)).toBeCloseTo(3 * LEVEL, 5);
        webAudioInstance.filters = [];
        sound.channel('b').filters = [triple];

        expect(await settled(tap)).toBeCloseTo(LEVEL, 5);
    });

    type Hold = (i: webaudio.WebAudioInstance, s: Sound) => void;
    const holds: [string, Hold, Hold][] = [
        ['instance.paused', (i) => { i.paused = true; }, (i) => { i.paused = false; }],
        ['sound.pause()', (_i, s) => { s.pause(); }, (_i, s) => { s.resume(); }],
        ['channel.paused', () => { sound.channel('a').paused = true; }, () => { sound.channel('a').paused = false; }],
        ['sound.pauseAll()', () => { sound.pauseAll(); }, () => { sound.resumeAll(); }],
    ];

    it.each(holds)('should keep filters set while held by %s', async (_name, hold, release) =>
    {
        const { instance, tap } = await playing({ channel: 'a' });
        const webAudioInstance = instance as webaudio.WebAudioInstance;

        webAudioInstance.filters = [gainFilter(ac(), 2)];
        hold(webAudioInstance, sounds[0]);
        expect(() => { webAudioInstance.filters = [gainFilter(ac(), 3)]; }).not.toThrow();
        expect(webAudioInstance.filters).toHaveLength(1);
        release(webAudioInstance, sounds[0]);

        expect(await settled(tap)).toBeCloseTo(3 * LEVEL, 5);
    });
});

describe('Filters while paused (htmlaudio)', () =>
{
    it('should not throw clearing filters on a paused instance', async () =>
    {
        sound.useLegacy = true;
        const s = await new Promise<Sound>((resolve, reject) => Sound.from({
            url: '/test/resources/alert-7.mp3',
            preload: true,
            loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
        }));
        const instance = s.play() as htmlaudio.HTMLAudioInstance;

        instance.paused = true;
        expect(() => { instance.filters = []; }).not.toThrow();
        s.destroy();
        sound.useLegacy = false;
    });
});
