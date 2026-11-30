import { Filterable } from './Filterable';
import { type Filter } from './filters/Filter';
import { getInstance } from './instance';
import { type Sound } from './Sound';
import { type WebAudioContext } from './webaudio/WebAudioContext';

/**
 * A named group of sounds with its own volume, mute, pause and (WebAudio only) filters, applied
 * on top of each sound's own settings and under the global ones. Get one with `sound.channel(name)`.
 */
class SoundChannel
{
    private _volume = 1;
    private _muted = false;
    private _paused = false;

    /**
     * The channel's sounds that have instances, playing or paused.
     * @ignore
     */
    public readonly sounds = new Set<Sound>();

    /** The filter chain between the channel's WebAudio sounds and the global filters, if WebAudio is supported */
    private _nodes: Filterable | undefined;

    /** @param context - The WebAudio context, if WebAudio is supported */
    constructor(context?: WebAudioContext)
    {
        if (context)
        {
            const input = context.audioContext.createGain();

            input.connect(context.destination);
            this._nodes = new Filterable(input, context.destination);
        }
    }

    /**
     * The node the channel's WebAudio sounds connect to.
     * @ignore
     */
    public get destination(): AudioNode | undefined
    {
        return this._nodes?.destination;
    }

    /**
     * Filters applied to every sound in the channel, after each sound's own filters and before
     * `sound.filtersAll`. **Only supported with WebAudio.**
     */
    public get filters(): Filter[]
    {
        return getInstance().useLegacy ? [] : this._nodes!.filters;
    }
    public set filters(filters: Filter[])
    {
        if (getInstance().useLegacy)
        {
            console.warn('HTML Audio does not support filters');

            return;
        }
        this._nodes!.filters = filters;
    }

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

    /**
     * `true` if any sound in the channel is playing, also while the channel is paused.
     * A sound stops counting once it's paused with `pause()`.
     */
    public get isPlaying(): boolean
    {
        return [...this.sounds].some((sound) => sound.isPlaying);
    }

    /**
     * Stops every sound in the channel, paused ones too, including sounds never added to the library.
     * @return Instance for chaining.
     */
    public stop(): this
    {
        for (const sound of [...this.sounds])
        {
            sound.stop();
        }

        return this;
    }
}

export { SoundChannel };
