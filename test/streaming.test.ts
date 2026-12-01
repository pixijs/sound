import { Assets, Ticker } from 'pixi.js';
import { server } from 'vitest/browser';
import { filters, htmlaudio, type IMediaInstance, type Options, Sound, sound, webaudio } from '../src';

const musical = 'musical-11.mp3';
const alert = '/test/resources/alert-4.mp3';

let counter = 0;

/** A url that holds back the last eighth of `file` until `release()` */
function slow(file: string, query = ''): { url: string; release: () => Promise<boolean> }
{
    const id = `${Date.now()}${counter++}${Math.random().toString(36).slice(2, 6)}`;

    return {
        url: `/slow/${file}?id=${id}${query}`,
        release: async () => (await (await fetch(`/slow-release/${id}`)).json()).held,
    };
}

/** The level of what an analyser hears */
function level(analyser: AnalyserNode): number
{
    const data = new Float32Array(analyser.fftSize);

    analyser.getFloatTimeDomainData(data);

    return Math.sqrt(data.reduce((sum, v) => sum + (v * v), 0) / data.length);
}

const soundLevel = (s: Sound): number => level((s.media as webaudio.WebAudioStreamMedia).nodes.analyser);
const contextLevel = (): number => level((sound.context as webaudio.WebAudioContext).analyser);

/** The errors thrown by event listeners while `fn` runs */
async function errorsIn(fn: () => unknown): Promise<unknown[]>
{
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent): number => errors.push(event.error);

    window.addEventListener('error', onError);
    await fn();
    window.removeEventListener('error', onError);

    return errors;
}

const gain = (s: Sound): number => (vi.mocked(webaudio.WebAudioUtils.setParamValue).mock.calls
    .filter(([param]) => param === (s.media as webaudio.WebAudioStreamMedia).gain.gain).pop()![1]);

describe('Streaming', () =>
{
    let aliasCount = 0;

    /** Add a streaming sound and wait for it to load */
    function make(options: Options = {}): Promise<Sound>
    {
        return new Promise<Sound>((resolve, reject) =>
        {
            sound.add(`s${aliasCount++}`, {
                url: alert,
                streaming: true,
                preload: true,
                loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
                ...options,
            });
        });
    }

    const element = (s: Sound): HTMLAudioElement => (s.media as webaudio.WebAudioStreamMedia).source;
    const play = (s: Sound, options?: any): IMediaInstance => s.play(options) as IMediaInstance;

    beforeEach(() =>
    {
        sound.useLegacy = false;
        (Sound as any)._pool.length = 0;
    });

    afterEach(() =>
    {
        vi.restoreAllMocks();
        sound.resumeAll();
        sound.removeAll();
        sound.close();
        sound.init();
        sound.useLegacy = false;
        (Sound as any)._pool.length = 0;
    });

    describe('loading', () =>
    {
        it('should play before the download finishes', async () =>
        {
            const { url, release } = slow(musical);
            const s = await make({ url });

            play(s);
            await vi.waitFor(() => expect(soundLevel(s)).toBeGreaterThan(0.001), { timeout: 5000 });
            expect(await release()).toBe(true);
        });

        it('should load through Assets before the download finishes, and empty the element on unload', async () =>
        {
            const { url, release } = slow(musical);
            const alias = `streaming-asset-${counter++}`;

            Assets.add({ alias, src: url, data: { streaming: true } });
            const s = await Assets.load<Sound>(alias);

            expect(s.media).toBeInstanceOf(webaudio.WebAudioStreamMedia);
            const el = element(s);

            play(s);
            await vi.waitFor(() => expect(soundLevel(s)).toBeGreaterThan(0.001), { timeout: 5000 });
            expect(await release()).toBe(true);
            await Assets.unload(alias);
            expect(el.getAttribute('src')).toBe('');
            expect(s.media).toBeNull();
        });

        it('should make a streaming media with the element set up', async () =>
        {
            const s = await make();
            const media = s.media as webaudio.WebAudioStreamMedia;

            expect(media).toBeInstanceOf(webaudio.WebAudioStreamMedia);
            expect(media.source.crossOrigin).toBe('anonymous');
            expect(media.source.preservesPitch).toBe(false);
        });

        it.each(['ArrayBuffer', 'AudioBuffer'])('should warn and play an %s source without streaming', async (type) =>
        {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
            const data = await (await fetch(alert)).arrayBuffer();
            const source = type === 'ArrayBuffer' ? data : await sound.context.audioContext.decodeAudioData(data);
            const s = await new Promise<Sound>((resolve, reject) =>
            {
                Sound.from({
                    source,
                    streaming: true,
                    preload: true,
                    loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
                });
            });

            expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('streaming'));
            expect(s.media).toBeInstanceOf(webaudio.WebAudioMedia);
            expect(s.isPlayable).toBe(true);
            s.destroy();
        });

        it('should leave an element passed as the source alone', async () =>
        {
            const el = new Audio();
            const s = await make({ url: alert, source: el });

            expect(element(s)).toBe(el);
            expect(el.crossOrigin).toBeNull();
        });

        it('should report an error for a file on another origin without CORS headers', async () =>
        {
            const { url } = slow(musical);
            const other = location.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
            const err = await make({ url: `${location.protocol}//${other}:${location.port}${url}` })
                .then(() => null, (e) => e);

            expect(err.message).toContain('code: 4');
        });

        it('should play a file on another origin with CORS headers', async () =>
        {
            const { url, release } = slow(musical, '&cors=1');
            const other = location.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
            const s = await make({ url: `${location.protocol}//${other}:${location.port}${url}` });

            play(s);
            await vi.waitFor(() => expect(soundLevel(s)).toBeGreaterThan(0.001), { timeout: 5000 });
            expect(await release()).toBe(true);
        });
    });

    describe('instances', () =>
    {
        it('should play one instance at a time, restarting on a second play', async () =>
        {
            const s = await make();
            const first = play(s);

            await vi.waitFor(() => expect(element(s).currentTime).toBeGreaterThan(0.1));
            const second = play(s);

            expect(second).toBeInstanceOf(webaudio.WebAudioStreamInstance);
            expect(second).not.toBe(first);
            expect(s.instances.length).toBe(1);
            expect(element(s).currentTime).toBeLessThan(0.3);
            await vi.waitFor(() => expect(element(s).currentTime).toBeGreaterThan(0.1));
        });

        it('should play again from the start after a stop', async () =>
        {
            const s = await make();

            play(s);
            await vi.waitFor(() => expect(element(s).currentTime).toBeGreaterThan(0.3));
            s.stop();
            expect(element(s).paused).toBe(true);
            play(s);
            expect(element(s).currentTime).toBeLessThan(0.3);
            await vi.waitFor(() => expect(element(s).paused).toBe(false));
        });

        it('should not take instances from or give them to the pool', async () =>
        {
            const plain = await new Promise<Sound>((resolve) =>
            {
                sound.add('plain', { url: alert, preload: true, loaded: (_e, loaded) => resolve(loaded!) });
            });
            const other = play(plain);

            expect(other).toBeInstanceOf(webaudio.WebAudioInstance);
            plain.stop();
            const pool = (Sound as any)._pool as IMediaInstance[];

            expect(pool.length).toBe(1);

            const s = await make();
            const instance = play(s);

            expect(instance).toBeInstanceOf(webaudio.WebAudioStreamInstance);
            expect(pool.length).toBe(1);
            s.stop();
            expect(pool.length).toBe(1);
            expect(pool).not.toContain(instance);
        });

        it('should keep the old instance from handling the new one\'s end', async () =>
        {
            const s = await make();

            play(s);
            const second = play(s);
            const ended = vi.fn();

            second.on('end', ended);
            expect(await errorsIn(() => element(s).dispatchEvent(new Event('ended')))).toEqual([]);
            expect(ended).toHaveBeenCalledTimes(1);
        });

        it.each(['end', 'stop'])('should leave nothing behind after the %s', async (how) =>
        {
            const s = await make();
            const events = (sound.context as webaudio.WebAudioContext).events;
            const refresh = events.listenerCount('refresh');
            const refreshPaused = events.listenerCount('refreshPaused');
            const instance = play(s) as webaudio.WebAudioStreamInstance;

            instance.on('progress', () => undefined);
            expect(events.listenerCount('refresh')).toBe(refresh + 1);
            expect(events.listenerCount('refreshPaused')).toBe(refreshPaused + 1);
            if (how === 'end')
            {
                element(s).dispatchEvent(new Event('ended'));
            }
            else
            {
                s.stop();
            }
            expect(s.instances.length).toBe(0);
            expect(events.listenerCount('refresh')).toBe(refresh);
            expect(events.listenerCount('refreshPaused')).toBe(refreshPaused);
            expect(instance.listenerCount('progress')).toBe(0);
            expect(instance.progress).toBe(0);
            instance.volume = 0.5;
            instance.paused = true;
            instance.stop();
            // Nor does the context's next state change reach it
            const audioContext = (sound.context as webaudio.WebAudioContext).audioContext;
            const changed = new Promise((resolve) => audioContext.addEventListener('statechange', resolve, { once: true }));

            sound.context.paused = true;
            expect(await errorsIn(() => changed)).toEqual([]);
        });

        it('should remove the sound inside its complete callback', async () =>
        {
            const s = await make();

            play(s, { complete: () => sound.remove(`s${aliasCount - 1}`) });
            expect(await errorsIn(() => element(s).dispatchEvent(new Event('ended')))).toEqual([]);
            expect(s.media).toBeNull();
        });
    });

    describe('pause', () =>
    {
        const layers: [string, (s: Sound) => void, (s: Sound) => void][] = [
            ['instance', () => undefined, () => undefined],
            ['sound', (s) => s.pause(), (s) => s.resume()],
            ['channel', () => { sound.channel('m').paused = true; }, () => { sound.channel('m').paused = false; }],
            ['pauseAll', () => sound.pauseAll(), () => sound.resumeAll()],
        ];

        it.each(layers)('should pause and resume the element with the %s', async (name, pause, resume) =>
        {
            const s = await make({ channel: 'm' });
            const instance = play(s);
            const events: string[] = [];

            instance.on('paused', () => events.push('paused'));
            instance.on('resumed', () => events.push('resumed'));
            instance.on('pause', (paused) => events.push(`pause:${paused}`));
            await vi.waitFor(() => expect(element(s).currentTime).toBeGreaterThan(0.2));

            if (name === 'instance')
            {
                instance.paused = true;
            }
            else
            {
                pause(s);
            }
            expect(element(s).paused).toBe(true);
            expect(instance.paused).toBe(name === 'instance');
            const at = element(s).currentTime;

            expect(s.isPlaying).toBe(name !== 'sound');

            if (name === 'instance')
            {
                instance.paused = false;
            }
            else
            {
                resume(s);
            }
            await vi.waitFor(() => expect(element(s).paused).toBe(false));
            await vi.waitFor(() => expect(element(s).currentTime).toBeGreaterThan(at + 0.1));
            expect(element(s).currentTime).toBeLessThan(at + 1);
            expect(events).toEqual(['paused', 'pause:true', 'resumed', 'pause:false']);
        });

        it('should pause the element when the window blurs, and play it after the focus', async () =>
        {
            const s = await make();

            play(s);
            await vi.waitFor(() => expect(element(s).currentTime).toBeGreaterThan(0.2));
            window.dispatchEvent(new Event('blur'));
            await vi.waitFor(() => expect(element(s).paused).toBe(true));
            window.dispatchEvent(new Event('focus'));
            await vi.waitFor(() => expect(element(s).paused).toBe(false));
        });

        it('should pause and play the element on a direct context.paused write', async () =>
        {
            const s = await make();

            play(s);
            await vi.waitFor(() => expect(element(s).currentTime).toBeGreaterThan(0.2));
            sound.context.paused = true;
            await vi.waitFor(() => expect(element(s).paused).toBe(true));
            sound.context.paused = false;
            await vi.waitFor(() => expect(element(s).paused).toBe(false));
        });

        it.each([
            ['a paused sound', (s: Sound) => s.pause(), (s: Sound) => s.resume()],
            ['a paused channel', () => { sound.channel('m').paused = true; }, () => { sound.channel('m').paused = false; }],
            ['pauseAll', () => sound.pauseAll(), () => sound.resumeAll()],
        ])('should hold a play into %s', async (_name, pause, resume) =>
        {
            const s = await make({ channel: 'm' });
            const elementPlay = vi.spyOn(element(s), 'play');

            pause(s);
            play(s, { start: 1 });
            expect(elementPlay).not.toHaveBeenCalled();
            expect(element(s).paused).toBe(true);
            expect(s.isPlaying).toBe(_name !== 'a paused sound');
            resume(s);
            await vi.waitFor(() => expect(element(s).paused).toBe(false));
            expect(element(s).currentTime).toBeGreaterThanOrEqual(1);
        });

        it('should only pause and resume the element when the layers change it', async () =>
        {
            const s = await make();
            const instance = play(s);
            const pauseEl = vi.spyOn(element(s), 'pause');
            const events: string[] = [];

            instance.on('paused', () => events.push('paused'));
            instance.on('resumed', () => events.push('resumed'));
            instance.paused = true;
            s.pause();
            expect(pauseEl).toHaveBeenCalledTimes(1);
            s.resume();
            expect(events).toEqual(['paused']);
            instance.paused = false;
            expect(events).toEqual(['paused', 'resumed']);
        });

        it('should play after a pause and resume in the same tick as the play', async () =>
        {
            const error = vi.spyOn(console, 'error');
            const s = await make();

            play(s);
            s.pause();
            s.resume();
            await vi.waitFor(() => expect(element(s).currentTime).toBeGreaterThan(0.1));
            expect(element(s).paused).toBe(false);
            expect(error).not.toHaveBeenCalled();
        });
    });

    describe('settings', () =>
    {
        it('should multiply the volume of every layer on the gain and mute each of them', async () =>
        {
            const spy = vi.spyOn(webaudio.WebAudioUtils, 'setParamValue');
            const s = await make({ channel: 'm', volume: 0.8 });
            const instance = play(s, { volume: 0.9 });
            const elementVolume = element(s).volume;

            sound.channel('m').volume = 0.7;
            sound.volumeAll = 0.6;
            expect(gain(s)).toBeCloseTo(0.3024);
            expect(element(s).volume).toBe(elementVolume);

            instance.muted = true;
            expect(gain(s)).toBe(0);
            instance.muted = false;
            s.muted = true;
            expect(gain(s)).toBe(0);
            s.muted = false;
            sound.channel('m').muted = true;
            expect(gain(s)).toBe(0);
            sound.channel('m').muted = false;
            sound.muteAll();
            expect(gain(s)).toBe(0);
            sound.unmuteAll();
            expect(gain(s)).toBeCloseTo(0.3024);
            expect(element(s).volume).toBe(elementVolume);
            spy.mockRestore();
        });

        it('should set the speed, volume, loop, mute and pause on the instance', async () =>
        {
            const spy = vi.spyOn(webaudio.WebAudioUtils, 'setParamValue');
            const s = await make();
            const instance = play(s);

            instance.set('speed', 2).set('volume', 0.5).set('loop', true);
            expect(element(s).playbackRate).toBe(2);
            expect(gain(s)).toBe(0.5);
            expect(element(s).loop).toBe(true);
            expect([instance.speed, instance.volume, instance.loop]).toEqual([2, 0.5, true]);
            expect(() => instance.set('nope' as any, 1)).toThrow('Property with name nope does not exist.');

            instance.speed = 0.5;
            expect(element(s).playbackRate).toBe(0.5);
            instance.volume = 0.25;
            expect(gain(s)).toBe(0.25);
            instance.loop = false;
            expect(element(s).loop).toBe(false);
            expect([instance.speed, instance.volume, instance.loop]).toEqual([0.5, 0.25, false]);

            instance.set('muted', true).set('paused', true);
            expect(gain(s)).toBe(0);
            expect(element(s).paused).toBe(true);
            expect([instance.muted, instance.paused]).toEqual([true, true]);
            spy.mockRestore();
        });

        it('should clamp the speed to what browsers accept', async () =>
        {
            const s = await make({ speed: 2 });

            play(s, { speed: 2 });
            expect(element(s).playbackRate).toBe(4);
            sound.speedAll = 40;
            expect(element(s).playbackRate).toBe(16);
            sound.speedAll = 0.001;
            expect(element(s).playbackRate).toBe(0.0625);
            sound.speedAll = -1;
            expect(element(s).playbackRate).toBe(0.0625);
        });

        it('should loop from the play options and from the sound', async () =>
        {
            const s = await make();

            play(s, { loop: true });
            expect(element(s).loop).toBe(true);
            s.stop();
            play(s);
            expect(element(s).loop).toBe(false);
            s.loop = true;
            expect(element(s).loop).toBe(true);
        });

        it('should not end while looping', async () =>
        {
            const s = await make({ loop: true });
            const ended = vi.fn();

            play(s).on('end', ended);
            // The time wraps back to the start
            let latest = 0;

            await vi.waitFor(() =>
            {
                const time = element(s).currentTime;

                latest = Math.max(latest, time);
                expect(latest - time).toBeGreaterThan(0.5);
            }, { timeout: 5000, interval: 20 });
            expect(ended).not.toHaveBeenCalled();
            expect(s.isPlaying).toBe(true);
        });
    });

    describe('playback', () =>
    {
        it('should report the progress 1, then call complete, then end, when it plays to the end', async () =>
        {
            const events: string[] = [];
            const complete = vi.fn(() => events.push('complete'));
            const s = await make();
            const instance = play(s, { start: s.duration - 0.5, complete });

            instance.on('progress', (progress: number) => progress === 1 && events.push('progress:1'));
            instance.on('end', () => events.push('end'));
            await vi.waitFor(() => expect(complete).toHaveBeenCalled(), { timeout: 5000 });
            // The sound's own end listener runs before this one, so complete comes first
            expect([...new Set(events)]).toEqual(['progress:1', 'complete', 'end']);
            expect(s.isPlaying).toBe(false);
            expect(s.instances.length).toBe(0);
        });

        it('should report the progress 1, then call complete, then end, when the element ends', async () =>
        {
            const events: string[] = [];
            const s = await make();
            const instance = play(s, { complete: () => events.push('complete') });

            instance.on('progress', (progress: number, duration: number) => events.push(`progress:${progress}:${duration}`));
            instance.on('end', () => events.push('end'));
            element(s).dispatchEvent(new Event('ended'));
            expect(events).toEqual([`progress:1:${s.duration}`, 'complete', 'end']);
        });

        it('should seek to the start option', async () =>
        {
            const s = await make();

            play(s, { start: 1 });
            expect(s.isPlayable).toBe(true);
            await vi.waitFor(() => expect(element(s).currentTime).toBeGreaterThanOrEqual(1));
            expect(element(s).paused).toBe(false);
            expect(s.isPlayable).toBe(true);
        });

        it('should warn and play to the end of the file for end, sprites and play filters', async () =>
        {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
            const s = await make({ sprites: { part: { start: 0.2, end: 0.4 } } });

            play(s);
            expect(warn).not.toHaveBeenCalled();
            s.stop();

            for (const options of [{ end: 0.5 }, { sprite: 'part' }, { filters: [new filters.TelephoneFilter()] }])
            {
                warn.mockClear();
                play(s, options);
                expect(warn).toHaveBeenCalledTimes(1);
                await vi.waitFor(() => expect(element(s).currentTime).toBeGreaterThan(0.6), { timeout: 3000 });
                s.stop();
            }
        });

        it('should report the progress while playing', async () =>
        {
            const s = await make();
            const instance = play(s);
            const progress = vi.fn();

            expect(instance.progress).toBe(0);
            instance.on('progress', progress);
            // The first update can come before the element has moved
            await vi.waitFor(() => expect(progress.mock.lastCall?.[0]).toBeGreaterThan(0));
            expect(instance.progress).toBeCloseTo(element(s).currentTime / element(s).duration, 2);
            expect(progress.mock.lastCall![1]).toBeCloseTo(s.duration);
        });
    });

    describe('filters', () =>
    {
        const silence = (): filters.EqualizerFilter => new filters.EqualizerFilter(...Array(10).fill(-40));

        it('should apply sound filters and remove them', async () =>
        {
            const { url, release } = slow(musical);
            const s = await make({ url });

            play(s);
            await vi.waitFor(() => expect(soundLevel(s)).toBeGreaterThan(0.001), { timeout: 5000 });
            await vi.waitFor(() => expect(contextLevel()).toBeGreaterThan(0.001));
            s.filters = [silence()];
            await vi.waitFor(() => expect(contextLevel()).toBeLessThan(soundLevel(s) / 10));
            s.filters = [];
            await vi.waitFor(() => expect(contextLevel()).toBeGreaterThan(0.001));
            await release();
        });

        it('should stop through a channel', async () =>
        {
            const s = await make({ channel: 'music' });
            const channel = sound.channel('music');

            channel.filters = [new filters.TelephoneFilter()];
            play(s);
            expect(channel.isPlaying).toBe(true);
            channel.stop();
            expect(element(s).paused).toBe(true);
            expect(channel.isPlaying).toBe(false);
        });

        it.each(['filtersAll', 'channel filters'])('should play through %s', async (where) =>
        {
            const s = await make({ channel: 'm' });
            // A filter that only listens, to hear what passes through it
            const analyser = (sound.context as webaudio.WebAudioContext).audioContext.createAnalyser();
            const listen = [new filters.Filter(analyser)];

            if (where === 'filtersAll')
            {
                sound.filtersAll = listen;
            }
            else
            {
                sound.channel('m').filters = listen;
            }
            play(s);
            await vi.waitFor(() => expect(level(analyser)).toBeGreaterThan(0.001));
            sound.filtersAll = [];
        });
    });

    describe('autoplay', () =>
    {
        const keydown = (): boolean => document.dispatchEvent(new KeyboardEvent('keydown'));
        /** Resolves after the instance has handled the `n`th call's rejection */
        const settled = (stub: { mock: { results: { value: unknown }[] } }, n: number): Promise<void> =>
            (stub.mock.results[n]!.value as Promise<void>).catch(() => undefined);

        it.each(['mousedown', 'touchend', 'keydown'])('should retry a blocked play on the next %s, once', async (name) =>
        {
            const s = await make();
            const el = element(s);
            const real = el.play.bind(el);
            const stub = vi.spyOn(el, 'play')
                .mockImplementationOnce(() => Promise.reject(new DOMException('', 'NotAllowedError')))
                .mockImplementation(real);
            const progress = vi.fn();

            const instance = play(s);

            await settled(stub, 0);
            document.dispatchEvent(new Event(name));
            expect(stub).toHaveBeenCalledTimes(2);
            keydown();
            expect(stub).toHaveBeenCalledTimes(2);
            // The retry doesn't add a second progress update
            instance.on('progress', progress);
            Ticker.shared.update(performance.now() + 20);
            expect(progress).toHaveBeenCalledTimes(1);
        });

        it.each(['paused', 'destroyed'])('should not wait for a gesture when %s before the play settles', async (how) =>
        {
            const s = await make();
            const stub = vi.spyOn(element(s), 'play').mockRejectedValue(new DOMException('', 'NotAllowedError'));
            const listen = vi.spyOn(document, 'addEventListener');

            const instance = play(s);

            if (how === 'paused')
            {
                instance.paused = true;
            }
            else
            {
                instance.destroy();
            }
            await settled(stub, 0);
            keydown();
            expect(stub).toHaveBeenCalledTimes(1);
            expect(listen).not.toHaveBeenCalled();
        });

        it('should stop waiting for a gesture when paused', async () =>
        {
            const s = await make();
            const stub = vi.spyOn(element(s), 'play').mockRejectedValue(new DOMException('', 'NotAllowedError'));
            const unlisten = vi.spyOn(document, 'removeEventListener');

            const instance = play(s);

            await settled(stub, 0);
            instance.paused = true;
            expect(unlisten.mock.calls.map(([name]) => name)).toEqual(['mousedown', 'touchend', 'keydown']);
            keydown();
            expect(stub).toHaveBeenCalledTimes(1);
        });

        it.each(['stopped', 'removed'])('should stop waiting for a gesture when %s', async (how) =>
        {
            const s = await make();
            const stub = vi.spyOn(element(s), 'play').mockRejectedValue(new DOMException('', 'NotAllowedError'));

            const instance = play(s);

            await settled(stub, 0);
            if (how === 'stopped')
            {
                instance.stop();
            }
            else
            {
                sound.remove(`s${aliasCount - 1}`);
            }
            expect(await errorsIn(keydown)).toEqual([]);
            expect(stub).toHaveBeenCalledTimes(1);
        });

        it('should log other errors but not an abort', async () =>
        {
            const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
            const s = await make();
            const stub = vi.spyOn(element(s), 'play')
                .mockRejectedValueOnce(new DOMException('', 'AbortError'))
                .mockRejectedValueOnce(new DOMException('', 'NotSupportedError'));

            const instance = play(s);

            await settled(stub, 0);
            expect(error).not.toHaveBeenCalled();
            instance.paused = true;
            instance.paused = false;
            await settled(stub, 1);
            expect(error).toHaveBeenCalledTimes(1);
        });
    });

    describe('destroy', () =>
    {
        it.each(['destroy', 'remove'])('should clean up on %s while playing', async (how) =>
        {
            // A sound made with Sound.from isn't in the library, so the clean up can't destroy it twice
            const s = how === 'destroy'
                ? await new Promise<Sound>((resolve) =>
                    Sound.from({ url: alert, streaming: true, preload: true, loaded: (_e, loaded) => resolve(loaded!) }))
                : await make();
            const el = element(s);
            const streamGain = (s.media as webaudio.WebAudioStreamMedia).gain;
            const ticks = Ticker.shared.count;
            const disconnect = vi.spyOn(AudioNode.prototype, 'disconnect');
            const destroyNodes = vi.spyOn(webaudio.WebAudioNodes.prototype, 'destroy');

            play(s);
            await vi.waitFor(() => expect(el.currentTime).toBeGreaterThan(0.1));

            if (how === 'destroy')
            {
                s.destroy();
            }
            else
            {
                sound.remove(`s${aliasCount - 1}`);
            }
            expect(el.getAttribute('src')).toBe('');
            expect(Ticker.shared.count).toBe(ticks);
            expect(disconnect.mock.contexts).toContainEqual(expect.any(MediaElementAudioSourceNode));
            expect(disconnect.mock.contexts).toContain(streamGain);
            expect(destroyNodes).toHaveBeenCalledTimes(1);
        });
    });

    describe('with useLegacy', () =>
    {
        beforeEach(() =>
        {
            sound.useLegacy = true;
        });

        it('should ignore the option', async () =>
        {
            const s = await make();

            expect(s.media).toBeInstanceOf(htmlaudio.HTMLAudioMedia);
            play(s);
            play(s);
            expect(s.instances.length).toBe(2);
            expect(play(s)).toBeInstanceOf(htmlaudio.HTMLAudioInstance);
        });

        // Playwright's WebKit doesn't start a plain <audio> element on the held response
        it.skipIf(server.browser === 'webkit')('should start before the download finishes, as it already does', async () =>
        {
            const { url, release } = slow(musical);
            const s = await make({ url });

            play(s);
            await vi.waitFor(() => expect(s.instances[0].progress).toBeGreaterThan(0), { timeout: 5000 });
            expect(await release()).toBe(true);
        });
    });
});
