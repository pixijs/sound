import { Assets } from 'pixi.js';
import { type IMediaInstance, Sound, sound, type webaudio } from '../src';

const alert = '/test/resources/alert-7.mp3';

function wait(ms: number): Promise<void>
{
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Poll until the check passes, giving up after `cap` milliseconds. Resolves to whether it passed. */
async function until(check: () => boolean, cap = 3000): Promise<boolean>
{
    const end = performance.now() + cap;

    while (!check() && performance.now() < end)
    {
        await wait(10);
    }

    return check();
}

const blur = (): boolean => globalThis.dispatchEvent(new Event('blur'));
const focus = (): boolean => globalThis.dispatchEvent(new Event('focus'));
const gesture = (): boolean => document.dispatchEvent(new Event('mousedown'));

for (const useLegacy of [false, true])
{
    describe(`Channels (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
    {
        let count = 0;
        const sounds: Sound[] = [];

        /** Make a sound, and wait for it to load */
        function make(options: Record<string, unknown> = {}): Promise<Sound>
        {
            return new Promise<Sound>((resolve, reject) =>
            {
                const created = Sound.from({
                    url: alert,
                    preload: true,
                    sprites: { part: { start: 0.3, end: 0.5 } },
                    loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
                    ...options,
                });

                sounds.push(created);
            });
        }

        /** Record the events of every instance the sound makes, from its creation, so `start` is seen */
        function track(s: Sound, onStart?: (instance: IMediaInstance) => void): string[]
        {
            const events: string[] = [];
            let started = false;
            const original = (s as any)._createInstance.bind(s);

            (s as any)._createInstance = () =>
            {
                const instance = original() as IMediaInstance;

                instance.on('start', () => events.push('start'));
                instance.on('paused', () => events.push('paused'));
                instance.on('resumed', () => events.push('resumed'));
                instance.on('pause', (paused: boolean) => events.push(`pause:${paused}`));
                if (onStart && !started)
                {
                    started = true;
                    instance.once('start', () => onStart(instance));
                }

                return instance;
            };

            return events;
        }

        /**
         * The volume the instance is output at: the element's volume, or the instance gain once rendered.
         * WebKit reports an element's volume a moment late, so that backend waits for `expected` to show.
         */
        async function outputVolume(instance: IMediaInstance, expected: number): Promise<number>
        {
            if (useLegacy)
            {
                await until(() => Math.abs((instance as any)._source.volume - expected) < 0.001, 500);

                return (instance as any)._source.volume;
            }
            const { audioContext } = sound.context as webaudio.WebAudioContext;

            await until(() => audioContext.state === 'running');
            const target = audioContext.currentTime + 0.02;

            await until(() => audioContext.currentTime >= target);

            return (instance as any)._gain.gain.value;
        }

        /** Whether nothing is sounding: the element is paused, or the source node is gone */
        const held = (instance: IMediaInstance): boolean => (useLegacy
            ? (instance as any)._source.paused
            : !(instance as any)._source);

        /** Whether progress changes within 500 ms. Not `>`, as a loop wraps, and polled, as the audio clock can stall */
        const moves = (instance: IMediaInstance): Promise<boolean> =>
        {
            const before = instance.progress;

            return until(() => instance.progress !== before, 500);
        };

        const play = (s: Sound, options?: any): IMediaInstance => s.play(options) as IMediaInstance;

        beforeEach(() =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
            count++;
        });

        afterEach(() =>
        {
            sound.resumeAll();
            sound.volumeAll = 1;
            sounds.forEach((s) => s.destroy());
            sounds.length = 0;
            sound.removeAll();
            sound.close();
            sound.init();
            sound.useLegacy = false;
            (Sound as any)._pool.length = 0;
        });

        it('should return the same channel for the same name', () =>
        {
            expect(sound.channel('a')).toBe(sound.channel('a'));
            expect(sound.channel('a')).not.toBe(sound.channel('b'));
            expect(sound.channel('toString').volume).toBe(1);
        });

        it('should multiply instance, sound, channel and global volume', async () =>
        {
            const s = await make({ channel: 'music', volume: 0.5 });
            const instance = play(s, { volume: 0.5, loop: true });

            sound.channel('music').volume = 0.5;
            sound.volumeAll = 0.5;
            expect(await outputVolume(instance, 0.0625)).toBeCloseTo(0.0625, 3);

            // volumeAll doesn't write the channel
            sound.volumeAll = 1;
            expect(sound.channel('music').volume).toBe(0.5);
            expect(await outputVolume(instance, 0.125)).toBeCloseTo(0.125, 3);
        });

        it('should silence a muted channel and restore it', async () =>
        {
            const s = await make({ channel: 'music' });
            const instance = play(s, { loop: true });

            sound.channel('music').muted = true;
            expect(await outputVolume(instance, 0)).toBe(0);
            sound.channel('music').muted = false;
            expect(await outputVolume(instance, 1)).toBe(1);
        });

        it('should leave other channels and channel-less sounds alone', async () =>
        {
            const a = play(await make({ channel: 'one' }), { loop: true });
            const b = play(await make({ channel: 'two' }), { loop: true });
            const c = play(await make(), { loop: true });

            sound.channel('one').volume = 0.25;
            sound.channel('one').muted = true;
            expect(await outputVolume(a, 0)).toBe(0);
            expect(await outputVolume(b, 1)).toBe(1);
            expect(await outputVolume(c, 1)).toBe(1);
        });

        it('should pause and resume the sounds of a channel only', async () =>
        {
            const a = play(await make({ channel: 'one' }), { loop: true });
            const b = play(await make({ channel: 'two' }), { loop: true });
            const events: boolean[] = [];

            a.on('pause', (paused: boolean) => events.push(paused));
            expect(await until(() => a.progress > 0.1)).toBe(true);

            sound.channel('one').paused = true;
            expect(held(a)).toBe(true);
            expect(await moves(a)).toBe(false);
            expect(await moves(b)).toBe(true);

            sound.channel('one').paused = false;
            expect(events).toEqual([true, false]);
            expect(held(a)).toBe(false);
            expect(await moves(a)).toBe(true);
        });

        it('should keep a paused channel paused through pauseAll and resumeAll', async () =>
        {
            const instance = play(await make({ channel: 'one' }), { loop: true });

            sound.channel('one').paused = true;
            sound.pauseAll();
            sound.resumeAll();
            expect(held(instance)).toBe(true);
            expect(await moves(instance)).toBe(false);

            sound.channel('one').paused = false;
            expect(held(instance)).toBe(false);
        });

        /** Pause or resume the channel `one`, or everything */
        const channelOne = (paused: boolean): void => { sound.channel('one').paused = paused; };
        const everything = (paused: boolean): void => { paused ? sound.pauseAll() : sound.resumeAll(); };

        it.each([
            ['the channel, then pauseAll', channelOne, everything],
            ['pauseAll, then the channel', everything, channelOne],
        ])('should hold a play made after pausing %s until both resume', async (_name, first, second) =>
        {
            const s = await make({ channel: 'one' });

            first(true);
            second(true);

            const instance = play(s, { start: 0.3 });

            first(false);
            expect(held(instance)).toBe(true);
            second(false);
            expect(held(instance)).toBe(false);

            const values: number[] = [];

            instance.on('progress', (p: number) => values.push(p));
            expect(await until(() => values.length > 0)).toBe(true);
            expect(values[0]).toBeGreaterThan(0.44);
            expect(values[0]).toBeLessThan(0.65);
        });

        it('should start a play into a paused channel held, and play from the start on resume', async () =>
        {
            const s = await make({ channel: 'one' });
            const events = track(s);

            sound.channel('one').paused = true;

            const instance = play(s);

            // Held in the task of the play(): nothing was heard
            expect(held(instance)).toBe(true);
            expect(s.isPlaying).toBe(true);
            await wait(200);
            expect(events).toEqual(['start']);
            expect(instance.progress).toBeLessThan(0.05);
            expect(held(instance)).toBe(true);

            sound.channel('one').paused = false;
            expect(events).toEqual(['start', 'resumed', 'start', 'pause:false']);

            const values: number[] = [];

            instance.on('progress', (p: number) => values.push(p));
            expect(await until(() => values.length > 2)).toBe(true);
            expect(values[0]).toBeLessThan(0.2);
        });

        it.each([
            ['a sprite', 'part'],
            ['a start option', { start: 0.3 }],
        ])('should resume %s at its start', async (_name, options) =>
        {
            const s = await make({ channel: 'one' });

            sound.channel('one').paused = true;

            const instance = play(s, options);

            expect(held(instance)).toBe(true);
            // The held position reads back as the start
            expect(instance.progress).toBeGreaterThan(0.44);
            expect(instance.progress).toBeLessThan(0.65);
            sound.channel('one').paused = false;

            const values: number[] = [];

            instance.on('progress', (p: number) => values.push(p));
            expect(await until(() => values.length > 0)).toBe(true);
            expect(values[0]).toBeGreaterThan(0.44);
            expect(values[0]).toBeLessThan(0.65);
        });

        it('should play a paused sound or a play into another channel as before', async () =>
        {
            const bare = await make();
            const inside = await make({ channel: 'one' });

            bare.pause();
            inside.pause();
            sound.channel('two').paused = true;

            expect(held(play(bare))).toBe(false);
            expect(held(play(inside))).toBe(false);
        });

        it('should not throw when a start listener stops a play into a paused channel', async () =>
        {
            const s = await make({ channel: 'one' });
            let instance: IMediaInstance | undefined;
            const events = track(s, (created) =>
            {
                instance = created;
                created.stop();
            });

            sound.channel('one').paused = true;
            expect(() => s.play()).not.toThrow();
            expect(events).toEqual(['start']);
            expect(s.isPlaying).toBe(false);

            // Resuming the channel has nothing left to resume, and the pooled instance plays again
            sound.channel('one').paused = false;
            sound.channel('one').paused = true;
            sound.channel('one').paused = false;

            const next = play(s);

            expect(next).toBe(instance);
            expect(held(next)).toBe(false);
        });

        it('should hold a play made by a start listener into a paused channel', async () =>
        {
            const s = await make({ channel: 'one' });
            let second: IMediaInstance | undefined;

            track(s, () =>
            {
                second = play(s);
            });
            sound.channel('one').paused = true;

            const first = play(s);

            expect(second).toBeDefined();
            expect(held(first)).toBe(true);
            expect(held(second!)).toBe(true);

            sound.channel('one').paused = false;
            expect(held(first)).toBe(false);
            expect(held(second!)).toBe(false);
        });

        it('should hold a play made by an end listener after it pauses the channel again', async () =>
        {
            const s = await make({ channel: 'one' });
            let second: IMediaInstance | undefined;

            sound.channel('one').paused = true;
            play(s, 'part').once('end', () =>
            {
                sound.channel('one').paused = true;
                second = play(s, 'part');
            });
            sound.channel('one').paused = false;
            expect(await until(() => !!second)).toBe(true);
            expect(held(second!)).toBe(true);

            const ended = vi.fn();

            second!.on('end', ended);
            sound.channel('one').paused = false;
            expect(held(second!)).toBe(false);
            expect(await until(() => ended.mock.calls.length > 0)).toBe(true);
        });

        it('should give every sound added together the channel', () =>
        {
            const added = sound.add({ a: alert, b: alert }, { channel: 'sfx' });

            expect(added.a!.channel).toBe(sound.channel('sfx'));
            expect(added.b!.channel).toBe(sound.channel('sfx'));
        });

        it('should read the channel from the Assets data', async () =>
        {
            const alias = `channels-asset-${useLegacy}-${count}`;

            Assets.add({ alias, src: alert, data: { channel: 'sfx' } });
            const loaded = await Assets.load<Sound>(alias);

            try
            {
                expect(loaded.channel).toBe(sound.channel('sfx'));
                sound.channel('sfx').volume = 0.5;
                expect(await outputVolume(play(loaded, { loop: true }), 0.5)).toBeCloseTo(0.5, 3);
            }
            finally
            {
                await Assets.unload(alias);
            }
        });

        it('should reach a sound that was never added to the library', async () =>
        {
            const instance = play(await make({ channel: 'bare' }), { loop: true });

            sound.channel('bare').volume = 0.5;
            expect(await outputVolume(instance, 0.5)).toBeCloseTo(0.5, 3);
            sound.channel('bare').paused = true;
            expect(held(instance)).toBe(true);
        });

        it('should have no channel unless asked, and a new one after close and init', async () =>
        {
            expect((await make()).channel).toBeUndefined();

            const channel = sound.channel('music');

            channel.volume = 0.5;
            sound.close();
            sound.init();
            sound.useLegacy = useLegacy;
            expect(sound.channel('music')).not.toBe(channel);
            expect(sound.channel('music').volume).toBe(1);
        });
    });
}

describe('Channels with a blur (webaudio)', () =>
{
    let s: Sound;
    let ac: AudioContext;

    beforeEach(async () =>
    {
        sound.useLegacy = false;
        (Sound as any)._pool.length = 0;
        ac = (sound.context as webaudio.WebAudioContext).audioContext;
        gesture();
        await until(() => ac.state === 'running');
        s = await new Promise<Sound>((resolve, reject) => Sound.from({
            url: alert,
            preload: true,
            channel: 'one',
            loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
        }));
    });

    afterEach(() =>
    {
        focus();
        delete (ac as any).baseLatency;
        s.destroy();
        sound.close();
        sound.init();
        (Sound as any)._pool.length = 0;
    });

    it('should keep a paused channel paused through a blur and a focus', async () =>
    {
        const instance = s.play({ loop: true }) as IMediaInstance;
        const resumed = vi.fn();

        instance.on('resumed', resumed);
        sound.channel('one').paused = true;
        blur();
        expect(await until(() => sound.context.paused)).toBe(true);
        focus();
        expect(await until(() => !sound.context.paused)).toBe(true);
        await wait(100);
        expect(resumed).not.toHaveBeenCalled();
        expect((instance as any)._source).toBeNull();
    });

    it('should wait for the focus when a channel resumes during the blur hold', async () =>
    {
        const instance = s.play({ loop: true }) as IMediaInstance;
        const resumed = vi.fn();

        // A pause waits about 300 ms after the blur
        Object.defineProperty(ac, 'baseLatency', { configurable: true, value: 0.18 });
        instance.on('resumed', resumed);
        sound.channel('one').paused = true;
        blur();
        await wait(10);
        sound.channel('one').paused = false;
        expect(sound.context.paused).toBe(true);
        expect(resumed).not.toHaveBeenCalled();
        expect((instance as any)._source).toBeNull();
        focus();
        expect(await until(() => resumed.mock.calls.length > 0)).toBe(true);
    });
});
