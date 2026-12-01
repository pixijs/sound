import { EventEmitter, Ticker } from 'pixi.js';
import { type IMediaInstance } from '../interfaces';
import { type PlayOptions } from '../Sound';
import { type WebAudioStreamMedia } from './WebAudioStreamMedia';
import { WebAudioUtils } from './WebAudioUtils';

let id = 0;

/** Chromium throws for a playback rate below this, and Firefox is silent below 0.125 */
const MIN_RATE = 0.0625;

/** Chromium throws for a playback rate above this, and Firefox is silent above 8 */
const MAX_RATE = 16;

/** Events that let a blocked play start. `touchstart` isn't one of them. */
const GESTURES = ['mousedown', 'touchend', 'keydown'];

/**
 * A single play of a streaming sound, which handles the `<audio>` element.
 * @memberof webaudio
 * @extends PIXI.EventEmitter
 */
class WebAudioStreamInstance extends EventEmitter implements IMediaInstance
{
    /**
     * The current unique ID for this instance.
     * @readonly
     */
    public readonly id: number;

    /** The source Sound. */
    private _media: WebAudioStreamMedia | null;

    /** true if paused. */
    private _paused: boolean;

    /** true if paused by the instance, sound, channel or context. */
    private _pausedReal: boolean;

    /** The instance volume */
    private _volume: number;

    /** true if muted. */
    private _muted: boolean;

    /** Playback rate, where 1 is 100%. */
    private _speed: number;

    /** `true` if should be looping. */
    private _loop: boolean;

    constructor(media: WebAudioStreamMedia)
    {
        super();

        this.id = id++;
        this._media = null;
        this._paused = false;
        this._pausedReal = false;
        this._volume = 1;
        this._muted = false;
        this._speed = 1;
        this._loop = false;

        // Initialise
        this.init(media);
    }

    /** Initialises the instance. */
    public init(media: WebAudioStreamMedia): void
    {
        this._media = media;
        media.context.events.on('refresh', this.refresh, this);
        media.context.events.on('refreshPaused', this.refreshPaused, this);
        // A direct `context.paused` write only suspends the context, and the element keeps its own clock
        media.gain.context.addEventListener('statechange', this._onStateChange);
    }

    /** The context was suspended or resumed. */
    private _onStateChange = (event: Event): void =>
    {
        // Not once the library is closed, nor for the old context after a new one is made
        if (this._media!.context?.audioContext === event.target)
        {
            this.refreshPaused();
        }
    };

    /**
     * Set a property by name, this makes it easy to chain values
     * @param name - Name of the property to set.
     * @param value - Value to set property to.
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
                case 'muted': this.muted = value as boolean; break;
                case 'loop': this.loop = value as boolean; break;
                case 'paused': this.paused = value as boolean; break;
            }
        }

        return this;
    }

    /** Stops the instance, don't use after this. */
    public stop(): void
    {
        if (this._media)
        {
            this._internalStop();
            this.emit('stop');
        }
    }

    /**
     * The instance speed. The element plays at the product of the instance, sound and global speeds,
     * limited to 0.0625–16.
     */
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

    /** The current playback progress from 0 to 1. */
    public get progress(): number
    {
        const source = this._media?.source;

        return source ? (source.currentTime / source.duration) || 0 : 0;
    }

    /** Pauses the sound. */
    public get paused(): boolean
    {
        return this._paused;
    }
    public set paused(paused: boolean)
    {
        this._paused = paused;
        this.refreshPaused();
    }

    /** Refresh loop, volume and speed based on changes to parent */
    public refresh(): void
    {
        if (!this._media)
        {
            return;
        }
        const global = this._media.context;
        const sound = this._media.parent;
        const source = this._media.source;

        source.loop = this._loop || sound.loop;

        // Update the volume
        const globalVolume = global.volume * (global.muted ? 0 : 1);
        const soundVolume = sound.volume * (sound.muted ? 0 : 1);
        const channel = sound.channel;
        const channelVolume = channel ? channel.volume * (channel.muted ? 0 : 1) : 1;
        const instanceVolume = this._volume * (this._muted ? 0 : 1);

        WebAudioUtils.setParamValue(this._media.gain.gain, instanceVolume * soundVolume * channelVolume * globalVolume);

        // Update the speed
        source.playbackRate = Math.min(Math.max(this._speed * sound.speed * global.speed, MIN_RATE), MAX_RATE);
    }

    /** Handle changes in paused state, from the instance, sound, channel or global */
    public refreshPaused(): void
    {
        const media = this._media;

        if (!media)
        {
            return;
        }
        const sound = media.parent;
        const pausedReal = !!(this._paused || sound.paused || sound.channel?.paused || media.context.paused);

        if (pausedReal !== this._pausedReal)
        {
            this._pausedReal = pausedReal;

            if (pausedReal)
            {
                this._internalPause();

                /**
                 * The sound is paused.
                 * @event paused
                 */
                this.emit('paused');
            }
            else
            {
                this._play();

                /**
                 * The sound is unpaused.
                 * @event resumed
                 */
                this.emit('resumed');
            }

            /**
             * The sound is paused or unpaused.
             * @event pause
             * @property {boolean} paused - If the instance was paused or not.
             */
            this.emit('pause', pausedReal);
        }
    }

    /**
     * Plays the sound. `end` and play filters are ignored, so a sprite plays from its start to the end of the file.
     * @param options - Play options.
     */
    public play(options: PlayOptions): void
    {
        const media = this._media!;
        const sound = media.parent;
        const source = media.source;

        if (options.end || options.filters?.length)
        {
            console.warn('A streaming sound plays to the end of the file: end and play filters are ignored');
        }
        this._paused = false;
        this._speed = options.speed!;
        this._loop = !!options.loop;
        this._volume = options.volume!;
        this._muted = options.muted!;
        this.refresh();

        // A seek before the metadata has loaded is queued by the element
        source.currentTime = options.start ?? 0;
        source.addEventListener('ended', this._onEnded);

        // A play into a paused sound, channel or context is held until it's resumed
        this._pausedReal = !!(sound.paused || sound.channel?.paused || media.context.paused);
        if (!this._pausedReal)
        {
            this._play();
        }

        /**
         * The sound is started.
         * @event start
         */
        this.emit('start');
    }

    /** Plays the element, and retries on the next gesture if the browser blocks it. */
    private _play(): void
    {
        Ticker.shared.remove(this._onUpdate, this);
        Ticker.shared.add(this._onUpdate, this);
        this._media!.source.play().catch((err: DOMException) =>
        {
            // This settles later: the instance may have been paused or destroyed since
            if (err.name === 'NotAllowedError')
            {
                if (this._media && !this._pausedReal)
                {
                    this._waitForGesture();
                }
            }
            // A pause before play() settled
            else if (err.name !== 'AbortError')
            {
                console.error(err);
            }
        });
    }

    /** Waits for a gesture that lets the browser play the element. */
    private _waitForGesture(): void
    {
        GESTURES.forEach((name) => document.addEventListener(name, this._onGesture, true));
    }

    /** Stops waiting for a gesture. */
    private _stopWaiting(): void
    {
        GESTURES.forEach((name) => document.removeEventListener(name, this._onGesture, true));
    }

    /** A gesture came, so try the play again. */
    private _onGesture = (): void =>
    {
        this._stopWaiting();
        this._play();
    };

    /** Pauses the element, keeping its position. */
    private _internalPause(): void
    {
        Ticker.shared.remove(this._onUpdate, this);
        this._stopWaiting();
        this._media!.source.pause();
    }

    /** Stops the instance. */
    private _internalStop(): void
    {
        this._internalPause();
        this._media!.source.removeEventListener('ended', this._onEnded);
    }

    /** Update the progress. */
    private _onUpdate(): void
    {
        this.emit('progress', this.progress, this._media!.duration);
    }

    /** Callback when the element reaches the end. It never does while looping. */
    private _onEnded = (): void =>
    {
        this._internalStop();
        this.emit('progress', 1, this._media!.duration);
        /**
         * The sound ends, don't use after this
         * @event end
         */
        this.emit('end', this);
    };

    /** Don't use after this. */
    public destroy(): void
    {
        if (this._media)
        {
            this._internalStop();
            this._media.gain.context.removeEventListener('statechange', this._onStateChange);
            // The context is gone after close()
            this._media.context?.events.off('refresh', this.refresh, this);
            this._media.context?.events.off('refreshPaused', this.refreshPaused, this);
        }
        this.removeAllListeners();
        this._media = null;
        this._paused = false;
        this._pausedReal = false;
        this._volume = 1;
        this._muted = false;
        this._speed = 1;
        this._loop = false;
    }

    /**
     * To string method for instance.
     * @return The string representation of instance.
     */
    public toString(): string
    {
        return `[WebAudioStreamInstance id=${this.id}]`;
    }
}

export { WebAudioStreamInstance };
