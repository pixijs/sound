import { EventEmitter, Ticker } from 'pixi.js';
import { type Filter } from '../filters/Filter';
import { type IMediaInstance } from '../interfaces/IMediaInstance';
import { type PlayOptions } from '../Sound';
import { type HTMLAudioMedia } from './HTMLAudioMedia';

let id = 0;

/**
 * Instance which wraps the `<audio>` element playback.
 * @memberof htmlaudio
 * @extends PIXI.EventEmitter
 */
class HTMLAudioInstance extends EventEmitter implements IMediaInstance
{
    /** Extra padding, in seconds, to deal with low-latecy of HTMLAudio. */
    public static readonly PADDING: number = 0.1;

    /** The current unique ID for this instance. */
    public readonly id: number;

    /** The instance of the Audio element. */
    private _source!: HTMLAudioElement;

    /** The instance of the Audio media element. */
    private _media!: HTMLAudioMedia;

    /** When playback ends, in seconds, including the padding. */
    private _end!: number;

    /** Current instance paused state. */
    private _paused: boolean | undefined;

    /** Current instance muted state. */
    private _muted!: boolean;

    /** Current actual paused state. */
    private _pausedReal: boolean;

    /** Total length of the audio. */
    private _duration!: number;

    /** Playback rate, where 1 is 100%. */
    private _start!: number;

    /** Volume for the instance. */
    private _volume!: number;

    /** Speed for the instance. */
    private _speed!: number;

    /** `true` for looping the playback */
    private _loop!: boolean;

    /** @param parent - Parent element */
    constructor(parent: HTMLAudioMedia)
    {
        super();

        this.id = id++;
        this._pausedReal = false;

        this.init(parent);
    }

    /**
     * Set a property by name, this makes it easy to chain values
     * @param name - Name of the property to set
     * @param value - Value to set property to
     */
    public set(name: 'speed' | 'volume' | 'muted' | 'loop' | 'paused', value: number | boolean): this
    {
        if (this[name] === undefined)
        {
            throw new Error(`Property with name ${name} does not exist.`);
        }
        else
        {
            switch (name)
            {
                case 'speed': this.speed = value as number; break;
                case 'volume': this.volume = value as number; break;
                case 'paused': this.paused = value as boolean; break;
                case 'loop': this.loop = value as boolean; break;
                case 'muted': this.muted = value as boolean; break;
            }
        }

        return this;
    }

    /** The current playback progress from 0 to 1. */
    public get progress(): number
    {
        const { currentTime } = this._source;

        return currentTime / this._duration;
    }

    /** Pauses the sound. */
    public get paused(): boolean
    {
        return this._paused!;
    }
    public set paused(paused: boolean)
    {
        this._paused = paused;
        this.refreshPaused();
    }

    /**
     * Initialize the instance.
     * @param {htmlaudio.HTMLAudioMedia} media - Same as constructor
     */
    public init(media: HTMLAudioMedia): void
    {
        this._duration = media.source.duration;
        const source = this._source = media.source.cloneNode(false) as HTMLAudioElement;

        source.src = media.parent.url;
        media.context.on('refresh', this.refresh, this);
        media.context.on('refreshPaused', this.refreshPaused, this);
        this._media = media;
    }

    /**
     * Stop the sound playing
     * @private
     */
    private _internalStop(): void
    {
        if (this._source)
        {
            this._source.onended = null;
            this._source.pause();
        }
    }

    /** Stop the sound playing */
    public stop(): void
    {
        this._internalStop();

        if (this._source)
        {
            this.emit('stop');
        }
    }

    /** Set the instance speed from 0 to 1 */
    public get speed(): number
    {
        return this._speed;
    }
    public set speed(speed: number)
    {
        this._speed = speed;
        this.refresh();
    }

    /** Get the set the volume for this instance from 0 to 1 */
    public get volume(): number
    {
        return this._volume;
    }
    public set volume(volume: number)
    {
        this._volume = volume;
        this.refresh();
    }

    /** If the sound instance should loop playback */
    public get loop(): boolean
    {
        return this._loop;
    }
    public set loop(loop: boolean)
    {
        this._loop = loop;
        this.refresh();
    }

    /** `true` if the sound is muted */
    public get muted(): boolean
    {
        return this._muted;
    }
    public set muted(muted: boolean)
    {
        this._muted = muted;
        this.refresh();
    }

    /**
     * HTML Audio does not support filters, this is non-functional API.
     */
    public get filters(): Filter[]
    {
        console.warn('HTML Audio does not support filters');

        return null!;
    }
    public set filters(_filters: Filter[])
    {
        console.warn('HTML Audio does not support filters');
    }

    /** Call whenever the loop, speed or volume changes */
    public refresh(): void
    {
        const global = this._media.context;
        const sound = this._media.parent;

        // Update the looping
        this._source.loop = this._loop || sound.loop;

        // Update the volume
        const globalVolume = global.volume * (global.muted ? 0 : 1);
        const soundVolume = sound.volume * (sound.muted ? 0 : 1);
        const channel = sound.channel;
        const channelVolume = channel ? channel.volume * (channel.muted ? 0 : 1) : 1;
        const instanceVolume = this._volume * (this._muted ? 0 : 1);

        this._source.volume = instanceVolume * soundVolume * channelVolume * globalVolume;

        // Update the speed
        this._source.playbackRate = this._speed * global.speed * sound.speed;
    }

    /** Handle changes in paused state, from the instance, sound, channel or global */
    public refreshPaused(): void
    {
        const global = this._media.context;
        const sound = this._media.parent;

        // Handle the paused state, these can be undefined
        const pausedReal = !!(this._paused || sound.paused || sound.channel?.paused || global.paused);

        if (pausedReal !== this._pausedReal)
        {
            this._pausedReal = pausedReal;

            if (pausedReal)
            {
                this._internalStop();

                /**
                 * The sound is paused.
                 * @event paused
                 */
                this.emit('paused');
            }
            else
            {
                /**
                 * The sound is unpaused.
                 * @event resumed
                 */
                this.emit('resumed');

                // A whole-file play stores the duration as its end,
                // and passing that back would turn the loop off
                let end: number | null = this._end;

                if (this._loop)
                {
                    end = null;
                }

                // resume the playing with offset
                this.play({
                    start: this._source.currentTime,
                    end,
                    volume: this._volume,
                    speed: this._speed,
                    loop: this._loop,
                    muted: this._muted,
                });

                // play() pads the end again, so keep the end the first play() padded. A loop passes
                // no end and keeps play()'s (the duration), so turning the loop off still plays on
                this._end = end ?? this._end;
            }

            /**
             * The sound is paused or unpaused.
             * @event pause
             * @property {boolean} paused - If the instance was paused or not.
             */
            this.emit('pause', pausedReal);
        }
    }

    /** Start playing the sound/ */
    public play(options: PlayOptions): void
    {
        const { start, end, speed, loop, volume, muted } = options;

        if (end)
        {
            // eslint-disable-next-line no-console
            console.assert(end > start!, 'End time is before start time');
        }

        this._speed = speed!;
        this._volume = volume!;
        this._loop = !!loop;
        this._muted = muted!;
        this.refresh();

        // WebAudio doesn't support looping when a duration is set
        // we'll set this just for the heck of it
        if (this.loop && end !== null)
        {
            console.warn('Looping not support when specifying an "end" time');
            this.loop = false;
        }

        this._start = start!;
        this._end = end || this._duration;

        // Lets expand the start and end a little
        // to deal with the low-latecy of playing audio this way
        // this is a little fudge-factor
        this._start = Math.max(0, this._start - HTMLAudioInstance.PADDING);
        this._end = Math.min(this._end + HTMLAudioInstance.PADDING, this._duration);

        // Set now so a resume before the metadata loads reads the start back. The handler sets it again,
        // as Firefox can lose a position set this early. Skipped when it's already there: a seek to the
        // same place still delays a resume
        if (this._source.currentTime !== start)
        {
            this._source.currentTime = start!;
        }
        // On the data rather than the metadata: Firefox can load the metadata before the element can seek
        this._source.onloadeddata = () =>
        {
            if (this._source)
            {
                this._source.currentTime = start!;
                this._source.onloadeddata = null;
                // Before the event, so a listener that stops the instance removes it
                Ticker.shared.add(this._onUpdate, this);
                this.emit('progress', start! / this._duration, this._duration);
            }
        };
        this._source.onended = this._onComplete.bind(this);
        this._source.play()?.catch((error: Error) =>
        {
            // A pause before playback starts rejects play()
            if (error.name !== 'AbortError')
            {
                throw error;
            }
        });

        // There's no AudioContext to suspend, so a play during pauseAll() waits here for resumeAll(),
        // which reads the position back from the element. A play into a paused sound or channel waits the same way
        const sound = this._media.parent;

        if (this._media.context.paused || sound.paused || sound.channel?.paused)
        {
            this._pausedReal = true;
            this._internalStop();
        }

        // Last, as a listener can stop the instance, which resets it for the pool
        /**
         * The sound is started.
         * @event start
         */
        this.emit('start');
    }

    /**
     * Handle time update on sound.
     * @private
     */
    private _onUpdate(): void
    {
        this.emit('progress', this.progress, this._duration);
        // A listener can stop the instance
        if (this._source && this._source.currentTime >= this._end && !this._source.loop)
        {
            this._onComplete();
        }
    }

    /**
     * Callback when completed.
     * @private
     */
    private _onComplete(): void
    {
        Ticker.shared.remove(this._onUpdate, this);
        this._internalStop();
        this.emit('progress', 1, this._duration);
        /**
         * The sound ends, don't use after this
         * @event end
         */
        this.emit('end', this);
    }

    /** Don't use after this. */
    public destroy(): void
    {
        Ticker.shared.remove(this._onUpdate, this);
        this.removeAllListeners();

        const source = this._source;

        if (source)
        {
            // Remove the listeners
            source.onended = null;
            source.onloadeddata = null;

            this._internalStop();
        }

        this._source = null!;
        this._speed = 1;
        this._volume = 1;
        this._loop = false;
        this._end = null!;
        this._start = 0;
        this._duration = 0;
        this._pausedReal = false;
        this._paused = false;
        this._muted = false;

        if (this._media)
        {
            // The context is gone after close()
            this._media.context?.off('refresh', this.refresh, this);
            this._media.context?.off('refreshPaused', this.refreshPaused, this);
            this._media = null!;
        }
    }

    /**
     * To string method for instance.
     * @return The string representation of instance.
     */
    public toString(): string
    {
        return `[HTMLAudioInstance id=${this.id}]`;
    }
}

export { HTMLAudioInstance };
