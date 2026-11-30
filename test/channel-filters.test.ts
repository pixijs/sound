import { filters, type IMediaInstance, Sound, sound, type SoundChannel, type webaudio } from '../src';

const musical = '/test/resources/musical-11.mp3';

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

const gesture = (): boolean => document.dispatchEvent(new Event('mousedown'));
const blur = (): boolean => globalThis.dispatchEvent(new Event('blur'));
const focus = (): boolean => globalThis.dispatchEvent(new Event('focus'));
const data = new Float32Array(512);

const ac = (): AudioContext => (sound.context as webaudio.WebAudioContext).audioContext;

/** Loudest sample the analyser holds */
function level(tap: AnalyserNode): number
{
    tap.getFloatTimeDomainData(data);

    return data.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
}

/** Loudest level seen over `ms` */
async function peak(tap: AnalyserNode, ms = 300): Promise<number>
{
    let max = 0;
    const end = performance.now() + ms;

    while (performance.now() < end)
    {
        max = Math.max(max, level(tap));
        await wait(10);
    }

    return max;
}

/** Waits until the audio clock has moved on, so the analysers no longer hold samples from before */
async function settle(): Promise<void>
{
    const t = ac().currentTime;

    await until(() => ac().currentTime > t + 0.05);
}

/** A pass-through filter that measures what reaches it */
function tapFilter(): { filter: filters.Filter, tap: AnalyserNode }
{
    const tap = ac().createAnalyser();

    tap.fftSize = data.length;

    return { filter: new filters.Filter(tap), tap };
}

/** A filter that silences */
function muteFilter(): filters.Filter
{
    const gain = ac().createGain();

    gain.gain.value = 0;

    return new filters.Filter(gain);
}

const sounds: Sound[] = [];

function make(options: Record<string, unknown> = {}): Promise<Sound>
{
    return new Promise<Sound>((resolve, reject) => Sound.from({
        url: musical,
        preload: true,
        loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
        ...options,
    }));
}

/** Plays a looped sound and waits until the audio clock is running */
async function playing(options: Record<string, unknown> = {}, before?: (s: Sound) => void): Promise<IMediaInstance>
{
    const s = await make(options);

    sounds.push(s);
    before?.(s);
    const instance = s.play({ loop: true }) as IMediaInstance;

    await until(() => ac().state === 'running');
    const t = ac().currentTime;

    await until(() => ac().currentTime > t + 0.1);

    return instance;
}

describe('Channel filters (webaudio)', () =>
{
    beforeEach(() =>
    {
        sound.useLegacy = false;
        (Sound as any)._pool.length = 0;
        gesture();
    });

    afterEach(() =>
    {
        vi.restoreAllMocks();
        focus();
        delete (ac() as any)?.baseLatency;
        sounds.forEach((s) => s.destroy());
        sounds.length = 0;
        sound.filtersAll = null as any;
        sound.close();
        sound.init();
        sound.useLegacy = false;
        (Sound as any)._pool.length = 0;
    });

    it('should connect a channel sound to its channel, not the global chain', async () =>
    {
        const calls: [AudioNode, AudioNode][] = [];
        const connect = AudioNode.prototype.connect;

        vi.spyOn(AudioNode.prototype, 'connect').mockImplementation(function spy(this: AudioNode, ...args: any[])
        {
            calls.push([this, args[0]]);

            return (connect as any).apply(this, args);
        });
        const s = await make({ channel: 'm' });

        sounds.push(s);
        const media = s.media as webaudio.WebAudioMedia;
        const root = (sound.context as webaudio.WebAudioContext).destination;
        const from = (node: AudioNode) => calls.filter(([n]) => n === node).map(([, dest]) => dest);

        expect(from(media.nodes.gain)).toEqual([sound.channel('m').destination]);
        expect(from(media.nodes.script)[0]).toBe(root);
    });

    it('should apply channel filters before filtersAll, to a sound already playing', async () =>
    {
        const g = tapFilter();
        const mute = muteFilter();

        sound.filtersAll = [g.filter];
        await playing({ channel: 'm' });
        sound.channel('m').filters = [mute];
        await settle();

        expect(await peak(g.tap)).toBeLessThan(1e-4);
        expect(sound.channel('m').filters).toEqual([mute]);
    });

    it('should apply a sound\'s own filters before its channel\'s', async () =>
    {
        const c = tapFilter();

        sound.channel('m').filters = [c.filter];
        const instance = await playing({ channel: 'm' });

        expect(await peak(c.tap)).toBeGreaterThan(0.01);

        instance.stop();
        sounds[0].filters = [muteFilter()];
        sounds[0].play({ loop: true });
        await settle();

        expect(await peak(c.tap)).toBeLessThan(1e-4);
    });

    it('should play a channel sound with no channel filters, and again after they are cleared', async () =>
    {
        const g = tapFilter();

        sound.filtersAll = [g.filter];
        await playing({ channel: 'm' });

        expect(await peak(g.tap)).toBeGreaterThan(0.01);

        sound.channel('m').filters = [muteFilter()];
        await settle();
        sound.channel('m').filters = [];
        await settle();

        expect(await peak(g.tap)).toBeGreaterThan(0.01);
    });

    it('should leave a sound with no channel alone', async () =>
    {
        const g = tapFilter();

        sound.filtersAll = [g.filter];
        sound.channel('m').filters = [muteFilter()];
        await playing();

        expect(await peak(g.tap)).toBeGreaterThan(0.01);
    });

    it('should apply filters to a channel first used under useLegacy', async () =>
    {
        sound.useLegacy = true;
        const channel = sound.channel('late');

        sound.useLegacy = false;
        const g = tapFilter();

        sound.filtersAll = [g.filter];
        channel.filters = [muteFilter()];
        await playing({ channel: 'late' });
        await settle();

        expect(await peak(g.tap)).toBeLessThan(1e-4);
    });

    it('should not carry a channel into a pooled instance', async () =>
    {
        const g = tapFilter();

        sound.filtersAll = [g.filter];
        sound.channel('m').filters = [muteFilter()];
        const first = await playing({ channel: 'm' });

        first.stop();
        const second = await playing();

        expect(second).toBe(first);
        expect(await peak(g.tap)).toBeGreaterThan(0.01);
    });

    it('should fade a channel sound out at the gate on blur', async () =>
    {
        const ctx = sound.context as webaudio.WebAudioContext;
        const gate: GainNode = (ctx as any)._gate;
        const tap = ac().createAnalyser();
        const silent = ac().createGain();

        tap.fftSize = data.length;
        silent.gain.value = 0;
        gate.connect(tap);
        tap.connect(silent);
        silent.connect(ac().destination);
        sound.channel('m').filters = [new filters.Filter(ac().createGain())];
        await playing({ channel: 'm' });

        expect(await peak(tap, 200)).toBeGreaterThan(0.01);

        // Hold the pause off for 5 s: a busy machine can stop rendering, and the suspend would freeze the tap
        Object.defineProperty(ac(), 'baseLatency', { configurable: true, value: 4.88 });
        const t = ac().currentTime;

        blur();
        // The fade starts 20 ms ahead and is down by 60 dB 40 ms later, on the audio clock
        expect(await until(() => ac().currentTime > t + 0.08)).toBe(true);
        expect(await peak(tap, 60)).toBeLessThan(0.01);
    });

    it('should make channels after close() without nodes, and new ones after init()', () =>
    {
        sound.close();
        let channel: unknown;

        expect(() => { channel = sound.channel('x'); }).not.toThrow();
        expect((channel as SoundChannel).destination).toBeUndefined();
        sound.init();

        expect(sound.channel('x')).not.toBe(channel);
    });
});

describe('Channel filters (htmlaudio)', () =>
{
    afterEach(() =>
    {
        vi.restoreAllMocks();
        sound.useLegacy = false;
    });

    it('should warn and ignore channel filters on HTML audio', () =>
    {
        sound.useLegacy = true;
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const channel = sound.channel('h');

        channel.filters = [new filters.TelephoneFilter()];

        expect(warn).toHaveBeenCalledWith('HTML Audio does not support filters');
        expect(channel.filters).toEqual([]);
    });
});
