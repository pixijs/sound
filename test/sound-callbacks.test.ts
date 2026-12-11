import { type Options, Sound, sound } from '../src';

const url = '/test/resources/alert-4.mp3';
const modes: [string, boolean, boolean][] = [
    ['webaudio', false, false],
    ['streaming', false, true],
    ['htmlaudio', true, false],
];

describe.each(modes)('The callbacks in a sound\'s options (%s)', (_name, useLegacy, streaming) =>
{
    const created: Sound[] = [];

    function from(options: Options): Sound
    {
        const s = Sound.from({ url, streaming, ...options });

        created.push(s);

        return s;
    }

    beforeEach(() =>
    {
        sound.useLegacy = useLegacy;
        (Sound as any)._pool.length = 0;
    });

    afterEach(() =>
    {
        created.splice(0).filter((s) => s.media).forEach((s) => s.destroy());
        sound.useLegacy = false;
        (Sound as any)._pool.length = 0;
    });

    it('should call complete after every play', async () =>
    {
        const complete = vi.fn();
        const s = from({ complete });

        for (const count of [1, 2])
        {
            await s.play();
            await vi.waitFor(() => expect(complete).toHaveBeenCalledTimes(count), { timeout: 5000 });
        }
        expect(complete).toHaveBeenCalledWith(s);
    });

    it('should call complete once for autoPlay', async () =>
    {
        const complete = vi.fn();

        from({ complete, autoPlay: true });

        await vi.waitFor(() => expect(complete).toHaveBeenCalledTimes(1), { timeout: 5000 });
    });

    it.each([
        ['its own complete', true],
        ['a null complete', false],
    ])('should not call complete for a play with %s', async (_label, own) =>
    {
        const complete = vi.fn();
        const s = from({ complete });
        const playComplete = own ? vi.fn() : null;
        const instance = await s.play({ complete: playComplete });

        await new Promise<void>((resolve) => instance.once('end', () => resolve()));
        expect(complete).not.toHaveBeenCalled();
        if (playComplete)
        {
            expect(playComplete).toHaveBeenCalledTimes(1);
        }
    });

    it('should call loaded once when play() loads the sound', async () =>
    {
        const loaded = vi.fn();
        const s = from({ loaded, loop: true });
        const instance = await s.play();

        await s.play();
        expect(loaded).toHaveBeenCalledTimes(1);
        expect(loaded).toHaveBeenCalledWith(null, s, instance);
    });

    it('should call loaded once when play() fails to load the sound', async () =>
    {
        const loaded = vi.fn();
        const s = from({ loaded, url: '/test/resources/missing-callbacks.mp3' });

        const error = await (s.play() as Promise<unknown>).catch((err) => err);

        await (s.play() as Promise<unknown>).catch(() => undefined);
        expect(loaded).toHaveBeenCalledTimes(1);
        expect(loaded.mock.calls[0][0]).toBe(error);
    });

    it('should reject the other plays when loaded destroys the sound', async () =>
    {
        const s = from({ loaded: (_err, loaded) => loaded!.destroy() });
        const [, second] = await Promise.allSettled([s.play(), s.play()]);

        expect(second.status).toBe('rejected');
    });
});
