import { Ticker } from 'pixi.js';
import { type IMediaInstance, Sound, sound, type webaudio } from '../src';

const alert = '/test/resources/alert-7.mp3';

function load(channel?: string, streaming = false): Promise<Sound>
{
    return new Promise<Sound>((resolve, reject) =>
    {
        Sound.from({
            url: alert,
            preload: true,
            channel,
            streaming,
            loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
        });
    });
}

const backends = [['webaudio', false, false], ['htmlaudio', true, false], ['streaming', false, true]] as const;

for (const [name, useLegacy, streaming] of backends)
{
    describe(`closing with sounds outside the library (${name})`, () =>
    {
        let bare: Sound;
        let others: Sound[];

        beforeEach(async () =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
            bare = await load(undefined, streaming);
            others = [bare];
        });

        afterEach(() =>
        {
            if (!sound.context)
            {
                sound.init();
            }
            sound.useLegacy = useLegacy;
            for (const s of others)
            {
                try
                {
                    s.stop();
                    s.destroy();
                }
                catch (_e)
                {
                    // Already failed, so don't cascade
                }
            }
        });

        it('should stop a playing sound after close()', () =>
        {
            bare.play();
            sound.close();

            expect(() => bare.stop()).not.toThrow();
            expect(bare.instances.length).toBe(0);
            expect(() => bare.destroy()).not.toThrow();
            expect(sound.context).toBeNull();
        });

        it('should destroy a held instance after close()', () =>
        {
            const instance = bare.play() as IMediaInstance;

            instance.paused = true;
            sound.close();

            expect(() => instance.destroy()).not.toThrow();
        });

        it('should stop a channel holding a sound after close()', async () =>
        {
            const channel = sound.channel('close-bare');
            const member = await load('close-bare', streaming);

            others.push(member);
            member.play();
            sound.close();

            expect(() => channel.stop()).not.toThrow();
            expect(member.instances.length).toBe(0);
        });

        if (!useLegacy)
        {
            it('should not break the shared ticker after close()', () =>
            {
                const instance = bare.play() as IMediaInstance;
                const held = vi.fn();

                instance.on('pause', held);
                sound.close();

                expect(held).toHaveBeenCalledWith(true);
                expect(() => Ticker.shared.update(performance.now() + 50)).not.toThrow();
            });
        }
        else
        {
            it('should silence the element after close()', () =>
            {
                const instance = bare.play() as IMediaInstance;
                const held = vi.fn();

                instance.on('pause', held);
                sound.close();

                expect(held).toHaveBeenCalledWith(true);
                expect((instance as any)._source.paused).toBe(true);
            });
        }

        if (streaming)
        {
            const closings = ['close()', 'close() and init()'];

            it.each(closings)('should keep the stream held when the old context closes after %s', async (how) =>
            {
                const old = sound.context.audioContext;

                bare.play();
                // Added after the instance's own listener, so it runs after it
                const closed = new Promise((resolve) => old.addEventListener('statechange', () =>
                {
                    if (old.state === 'closed')
                    {
                        resolve(undefined);
                    }
                }));
                const errors: unknown[] = [];
                const onError = (event: ErrorEvent): number => errors.push(event.error);

                window.addEventListener('error', onError);
                sound.close();
                if (how === 'close() and init()')
                {
                    sound.init();
                }
                await closed;
                window.removeEventListener('error', onError);

                expect(errors).toEqual([]);
                expect((bare.media as webaudio.WebAudioStreamMedia).source.paused).toBe(true);
            });
        }

        it('should allow close() twice', () =>
        {
            sound.close();

            expect(() => sound.close()).not.toThrow();
        });

        it('should not hold sounds played after init()', async () =>
        {
            bare.play();
            sound.close();
            sound.init();
            sound.useLegacy = useLegacy;
            const fresh = await load(undefined, streaming);

            others.push(fresh);
            fresh.play();

            expect(sound.context.paused).toBe(false);
        });

        it('should still stop and destroy a bare sound after close() and init()', () =>
        {
            bare.play();
            sound.close();
            sound.init();
            sound.useLegacy = useLegacy;

            expect(() => bare.stop()).not.toThrow();
            expect(() => bare.destroy()).not.toThrow();
        });
    });
}
