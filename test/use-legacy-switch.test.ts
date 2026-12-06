import { htmlaudio, type IMediaInstance, Sound, sound, webaudio } from '../src';

const alert = '/test/resources/alert-7.mp3';

function load(): Promise<Sound>
{
    return new Promise<Sound>((resolve, reject) =>
    {
        Sound.from({ url: alert, preload: true, loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)) });
    });
}

function add(alias: string): Promise<void>
{
    return new Promise<void>((resolve, reject) =>
    {
        sound.add(alias, { url: alert, preload: true, loaded: (err) => (err ? reject(err) : resolve()) });
    });
}

const instanceClass = (useLegacy: boolean): unknown =>
    (useLegacy ? htmlaudio.HTMLAudioInstance : webaudio.WebAudioInstance);

for (const useLegacy of [false, true])
{
    describe(`sounds created after useLegacy changes (made with useLegacy = ${useLegacy})`, () =>
    {
        const pool = (): IMediaInstance[] => (Sound as any)._pool;

        beforeEach(() =>
        {
            if (sound.context)
            {
                sound.close();
            }
            sound.init();
            sound.useLegacy = useLegacy;
            pool().length = 0;
        });

        afterEach(() =>
        {
            sound.removeAll();
        });

        it('should play a sound loaded after useLegacy changes', async () =>
        {
            const old = await load();

            old.play();
            old.stop();
            old.destroy();
            sound.useLegacy = !useLegacy;
            const fresh = await load();
            const instance = fresh.play() as IMediaInstance;

            expect(instance).toBeInstanceOf(instanceClass(!useLegacy));
            expect(fresh.isPlaying).toBe(true);
            fresh.destroy();
        });

        it('should play a sound added after close() and init()', async () =>
        {
            await add('a');
            sound.play('a');
            sound.stop('a');
            sound.close();
            sound.init();
            await add('a');
            const instance = sound.play('a') as IMediaInstance;

            // init() sets useLegacy back to its default
            expect(instance).toBeInstanceOf(instanceClass(false));
        });

        it('should play a sound added after close(), init() and setting useLegacy again', async () =>
        {
            await add('a');
            sound.play('a');
            sound.stop('a');
            sound.close();
            sound.init();
            sound.useLegacy = true;
            await add('a');
            const instance = sound.play('a') as IMediaInstance;

            expect(instance).toBeInstanceOf(instanceClass(true));
        });

        it('should keep only the new backend\'s instances in the pool', async () =>
        {
            const old = await load();

            old.play();
            old.play();
            old.stop();
            expect(pool().length).toBe(2);
            sound.useLegacy = !useLegacy;
            const fresh = await load();

            fresh.play();
            fresh.stop();
            expect(pool().length).toBe(1);
            expect(pool()[0]).toBeInstanceOf(instanceClass(!useLegacy));
            old.destroy();
            fresh.destroy();
        });

        it('should reuse a pooled instance while useLegacy is unchanged', async () =>
        {
            const first = await load();
            const instance = first.play();

            first.stop();
            const second = await load();

            expect(second.play()).toBe(instance);
            first.destroy();
            second.destroy();
        });

        it('should keep playing a sound played from a complete callback that removed its own sound', async () =>
        {
            await add('a');
            await add('b');
            const errors: string[] = [];
            const onError = (e: ErrorEvent): void =>
            {
                errors.push(e.message);
                e.preventDefault();
            };
            let other: IMediaInstance | undefined;

            window.addEventListener('error', onError);
            try
            {
                await new Promise<void>((resolve) =>
                {
                    sound.play('a', {
                        end: 0.1,
                        complete: () =>
                        {
                            sound.remove('a');
                            other = sound.play('b') as IMediaInstance;
                            setTimeout(resolve, 0);
                        },
                    });
                });
            }
            finally
            {
                window.removeEventListener('error', onError);
            }

            expect(errors).toEqual([]);
            // Pooled means destroyed, which would silence it
            expect(pool()).not.toContain(other);
        });
    });
}
