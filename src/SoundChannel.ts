import { getInstance } from './instance';

/**
 * A named group of sounds with its own volume, mute and pause, applied on top of each
 * sound's own settings and under the global ones. Get one with `sound.channel(name)`.
 */
class SoundChannel
{
    private _volume = 1;
    private _muted = false;
    private _paused = false;

    /** Volume of the channel, from 0 to 1. Multiplied with the sound's and the global volume. */
    public get volume(): number
    {
        return this._volume;
    }
    public set volume(volume: number)
    {
        this._volume = volume;
        getInstance().context.refresh();
    }

    /** `true` to silence the channel's sounds without changing any volume. */
    public get muted(): boolean
    {
        return this._muted;
    }
    public set muted(muted: boolean)
    {
        this._muted = muted;
        getInstance().context.refresh();
    }

    /**
     * `true` to pause the channel's sounds. They resume when this is set back to `false`,
     * unless they are also paused themselves or globally. A sound played while its channel
     * is paused starts paused.
     */
    public get paused(): boolean
    {
        return this._paused;
    }
    public set paused(paused: boolean)
    {
        this._paused = paused;
        getInstance().context.refreshPaused();
    }
}

export { SoundChannel };
