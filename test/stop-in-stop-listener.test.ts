import { type IMediaInstance, Sound, sound } from '../src';

const alert = '/test/resources/alert-7.mp3';

for (const useLegacy of [false, true])
{
    describe(`a stop listener that stops its sound (${useLegacy ? 'htmlaudio' : 'webaudio'})`, () =>
    {
        const alias = `stop-in-stop-listener-${useLegacy}`;
        const otherAlias = `${alias}-other`;
        let s: Sound;
        let other: Sound;

        function load(name: string): Promise<Sound>
        {
            return new Promise<Sound>((resolve, reject) =>
            {
                sound.add(name, {
                    url: alert,
                    preload: true,
                    channel: 'stop-in-stop-listener',
                    loaded: (err, loaded) => (err ? reject(err) : resolve(loaded!)),
                });
            });
        }

        /** Plays two instances; stopping the sound stops `b` first */
        function twoPlaying(): [IMediaInstance, IMediaInstance]
        {
            return [s.play() as IMediaInstance, s.play() as IMediaInstance];
        }

        beforeEach(async () =>
        {
            sound.useLegacy = useLegacy;
            (Sound as any)._pool.length = 0;
            s = await load(alias);
            other = await load(otherAlias);
        });

        afterEach(() =>
        {
            sound.removeAll();
        });

        const calls: Record<string, () => unknown> = {
            's.stop()': () => s.stop(),
            'sound.stopAll()': () => sound.stopAll(),
            's.channel!.stop()': () => s.channel!.stop(),
            'sound.stop(alias)': () => sound.stop(alias),
        };
        const outers = ['s.stop()', 'sound.stopAll()', 's.channel!.stop()'];

        it.each(outers.flatMap((outer) => Object.keys(calls).map((inner) => [outer, inner])))(
            'should stop each instance once from %s when a stop listener calls %s',
            (outer, inner) =>
            {
                const [a, b] = twoPlaying();
                const stopA = vi.fn();
                const stopB = vi.fn();

                a.on('stop', stopA);
                b.on('stop', stopB);
                b.once('stop', () => calls[inner]());

                expect(() => calls[outer]()).not.toThrow();
                expect(s.instances.length).toBe(0);
                expect(s.isPlaying).toBe(false);
                expect(stopA).toHaveBeenCalledTimes(1);
                expect(stopB).toHaveBeenCalledTimes(1);
            },
        );

        it('should stop the rest when a stop listener stops another instance', () =>
        {
            const instances = [s.play(), s.play(), s.play()] as IMediaInstance[];
            const stops = instances.map((instance) =>
            {
                const spy = vi.fn();

                instance.on('stop', spy);

                return spy;
            });

            instances[2]!.once('stop', () => instances[0]!.stop());

            expect(() => s.stop()).not.toThrow();
            expect(s.instances.length).toBe(0);
            stops.forEach((spy) => expect(spy).toHaveBeenCalledTimes(1));
        });

        it('should not throw when a listener destroys the sound', () =>
        {
            const [, b] = twoPlaying();

            b.once('stop', () => sound.remove(alias));

            expect(() => s.stop()).not.toThrow();
        });

        it('should keep a sound a listener starts from the pool', () =>
        {
            const [a, b] = twoPlaying();
            let taken: IMediaInstance | undefined;

            b.once('stop', () =>
            {
                s.stop();
                taken = other.play() as IMediaInstance;
            });

            expect(() => s.stop()).not.toThrow();
            expect(taken).toBe(a);
            expect(other.isPlaying).toBe(true);
            expect(other.instances.length).toBe(1);
        });

        it('should stop every library sound when a listener calls stopAll()', () =>
        {
            const [, b] = twoPlaying();
            const otherInstance = other.play() as IMediaInstance;
            const stopOther = vi.fn();

            otherInstance.on('stop', stopOther);
            b.once('stop', () => sound.stopAll());

            expect(() => s.stop()).not.toThrow();
            expect(s.instances.length).toBe(0);
            expect(other.instances.length).toBe(0);
            expect(stopOther).toHaveBeenCalledTimes(1);
        });
    });
}
