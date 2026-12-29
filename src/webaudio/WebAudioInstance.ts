import { EventEmitter, Ticker } from 'pixi.js';
import { type Filter } from '../filters/Filter';
import { type IMediaInstance } from '../interfaces';
import { type PlayOptions } from '../Sound';
import { type WebAudioMedia } from './WebAudioMedia';
import { WebAudioUtils } from './WebAudioUtils';

let id = 0;

/**
 * A single play instance that handles the AudioBufferSourceNode.
 * @extends PIXI.EventEmitter
 */
class WebAudioInstance extends EventEmitter implements IMediaInstance
{
    /**
     * The current unique ID for this instance.
     * @readonly
     */
    public readonly id: number;

    /** The source Sound. */
    private _media: WebAudioMedia;

    /** true if paused. */
    private _paused: boolean;

    /** true if muted. */
    private _muted: boolean;

    /** true if paused. */
    private _pausedReal: boolean;

    /** The instance volume */
    private _volume!: number;

    /** Last update frame number. */
    private _lastUpdate!: number;

    /** The total number of seconds elapsed in playback. */
    private _elapsed: number;

    /** Playback rate, where 1 is 100%. */
    private _speed!: number;

    /** Playback rate, where 1 is 100%. */
    private _end: number | null | undefined;

    /** `true` if should be looping. */
    private _loop!: boolean;

    /**
     * Start of the region from the first `play()`, looping or not, so a loop turned on later
     * still starts there. Resume seeks inside this region instead of using the offset as `loopStart`.
     */
    private _loopRegionStart: number | null = null;

    /** Gain node for controlling volume of instance */
    private _gain!: GainNode;

    /** Length of the sound in seconds. */
    private _duration!: number;

    /** The progress of the sound from 0 to 1. */
    private _progress!: number;

    /** Audio buffer source clone from Sound object. */
    private _source: AudioBufferSourceNode | null | undefined;

    /** The filters */
    private _filters: Filter[] | null | undefined;

    constructor(media: WebAudioMedia)
    {
        super();

        this.id = id++;
        this._media = null!;
        this._paused = false;
        this._pausedReal = false;
        this._muted = false;
        this._elapsed = 0;

        // Initialize
        this.init(media);
    }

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
        if (this._source || this._pausedReal)
        {
            this._internalStop();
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
        this._update(true); // update progress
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

    /** The collection of filters. */
    public get filters(): Filter[]
    {
        return this._filters!;
    }
    public set filters(filters: Filter[])
    {
        if (this._filters)
        {
            this._filters?.filter((filter) => filter).forEach((filter) => filter.disconnect());
            this._filters = null;
            // A held instance has no source, and play() on resume connects the new filters
            if (this._source)
            {
                // Reconnect the direct path, unhooking the old first filter
                this._source.disconnect();
                this._source.connect(this._gain);
            }
        }
        this._filters = filters?.length ? filters.slice(0) : null;
        this.refresh();
    }

    /** Refresh loop, volume and speed based on changes to parent */
    public refresh(): void
    {
        // Sound could be paused
        if (!this._source)
        {
            return;
        }
        const global = this._media.context;
        const sound = this._media.parent;

        // Updating looping
        const loop = this._loop || sound.loop;

        // a loop turned back on past the region's end jumps to its start, so `_elapsed` does too
        if (loop && !this._source.loop && this._source.loopEnd)
        {
            const now = this._now();

            if (this._elapsed + ((now - this._lastUpdate) * this._source.playbackRate.value) >= this._source.loopEnd)
            {
                this._elapsed = this._source.loopStart;
                this._lastUpdate = now;
            }
        }
        this._source.loop = loop;

        // Update the volume
        const globalVolume = global.volume * (global.muted ? 0 : 1);
        const soundVolume = sound.volume * (sound.muted ? 0 : 1);
        const channel = sound.channel;
        const channelVolume = channel ? channel.volume * (channel.muted ? 0 : 1) : 1;
        const instanceVolume = this._volume * (this._muted ? 0 : 1);

        WebAudioUtils.setParamValue(this._gain.gain, instanceVolume * soundVolume * channelVolume * globalVolume);

        // Update the speed
        WebAudioUtils.setParamValue(this._source.playbackRate, this._speed * sound.speed * global.speed);

        this.applyFilters();
    }

    /** Connect filters nodes to audio context */
    private applyFilters(): void
    {
        if (this._filters?.length)
        {
            // Disconnect direct path before inserting filters
            this._source!.disconnect();

            // Connect each filter
            let source: { connect: (node: AudioNode) => void } = this._source!;

            this._filters.forEach((filter: Filter) =>
            {
                source.connect(filter.destination);
                source = filter;
            });
            source.connect(this._gain);
        }
    }

    /** Handle changes in paused state, from the instance, sound, channel or global */
    public refreshPaused(): void
    {
        const global = this._media.context;
        const sound = this._media.parent;

        // Consider global and sound paused, these can be undefined
        const pausedReal = !!(this._paused || sound.paused || sound.channel?.paused || global.paused);

        if (pausedReal !== this._pausedReal)
        {
            this._pausedReal = pausedReal;

            if (pausedReal)
            {
                // pause the sounds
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

                // A tick can land after the end of a sprite and before `ended`: resume at the end, so it ends
                const pastEnd = !this._loop && !!this._end && this._elapsed >= this._end;

                // resume the playing with offset
                this.play({
                    start: pastEnd ? this._end! : this._elapsed % this._duration,
                    end: this._end,
                    speed: this._speed,
                    loop: this._loop,
                    volume: this._volume,
                    muted: this._muted,
                    filters: this._filters!,
                });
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
     * Plays the sound.
     * @param options - Play options.
     */
    public play(options: PlayOptions): void
    {
        const { end, speed, loop, volume, muted, filters } = options;
        let { start } = options;

        // A play() on an instance that is still playing starts a new region
        if (this._source)
        {
            this._loopRegionStart = null;
        }

        // Resume passes `elapsed % bufferDuration` as start and play() would also
        // use that value as loopStart, collapsing a sprite loop to its tail.
        if (loop && this._loopRegionStart !== null)
        {
            const regionEnd = end ?? this._duration;
            const length = regionEnd - this._loopRegionStart;

            if (length > 0)
            {
                start = this._loopRegionStart + positiveModulo(this._elapsed - this._loopRegionStart, length);
            }
        }

        if (end)
        {
            // eslint-disable-next-line no-console
            console.assert(end >= start!, 'End time is before start time');
        }
        this._paused = false;
        this._internalStop();
        this._gain?.disconnect();
        const { source, gain } = this._media.nodes.cloneBufferSource();

        this._source = source;
        this._gain = gain;
        this._speed = speed!;
        this._volume = volume!;
        this._loop = !!loop;
        this._muted = muted!;
        this._filters = filters;
        this.refresh();

        const duration: number = this._source.buffer!.duration;

        this._duration = duration;
        this._end = end;
        this._lastUpdate = this._now();
        this._elapsed = start!;
        this._source.onended = this._onComplete.bind(this);

        if (this._loopRegionStart === null)
        {
            this._loopRegionStart = start ?? 0;
        }

        if (this._loop)
        {
            this._source.loopEnd = end!;
            this._source.loopStart = this._loopRegionStart;
            this._source.start(0, start);
        }
        else if (end)
        {
            this._source.start(0, start, end - start!);

            // WebKit doesn't fire `ended` for a source with nothing to play
            if (end === start)
            {
                this._source.stop(0);
            }
        }
        else
        {
            this._source.start(0, start);
        }

        // Start handling internal ticks. Before the event, so a listener that stops the instance removes it
        this.enableTicker(true);

        // A play into a paused sound or channel is held. The source stops in the task it started in, so nothing
        // is heard, and a resume plays from this start
        const sound = this._media.parent;

        if (sound.paused || sound.channel?.paused)
        {
            this._progress = start! / duration;
            this._pausedReal = true;
            this._internalStop();
        }

        /**
         * The sound is started.
         * @event start
         */
        this.emit('start');

        // Do an update for the initial progress
        this._update(true);
    }

    /** Start the update progress. */
    private enableTicker(enabled: boolean): void
    {
        Ticker.shared.remove(this._updateListener, this);
        if (enabled)
        {
            Ticker.shared.add(this._updateListener, this);
        }
    }

    /** The current playback progress from 0 to 1. */
    public get progress(): number
    {
        return this._progress;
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

    /** Don't use after this. */
    public destroy(): void
    {
        this.removeAllListeners();
        this._internalStop();
        if (this._gain)
        {
            this._gain.disconnect();
            this._gain = null!;
        }
        if (this._media)
        {
            // The context is gone after close()
            this._media.context?.events.off('refresh', this.refresh, this);
            this._media.context?.events.off('refreshPaused', this.refreshPaused, this);
            this._media = null!;
        }
        this._filters?.forEach((filter) => filter.disconnect());
        this._filters = null;
        this._end = null;
        this._speed = 1;
        this._volume = 1;
        this._loop = false;
        this._elapsed = 0;
        this._duration = 0;
        this._paused = false;
        this._muted = false;
        this._pausedReal = false;
        this._loopRegionStart = null;
    }

    /**
     * To string method for instance.
     * @return The string representation of instance.
     */
    public toString(): string
    {
        return `[WebAudioInstance id=${this.id}]`;
    }

    /**
     * Get the current time in seconds.
     * @return Seconds since start of context
     */
    private _now(): number
    {
        return this._media.context.audioContext.currentTime;
    }

    /** Callback for update listener */
    private _updateListener()
    {
        this._update();
    }

    /** Internal update the progress. */
    private _update(force = false): void
    {
        if (this._source)
        {
            const now: number = this._now();
            const delta: number = now - this._lastUpdate;

            if (delta > 0 || force)
            {
                const speed: number = this._source.playbackRate.value;

                this._elapsed += delta * speed;
                this._lastUpdate = now;
                const duration: number = this._duration;
                const { loop, loopStart, loopEnd } = this._source;
                // a loopEnd of 0 loops to the end of the buffer
                const regionEnd = Math.min(loopEnd || duration, duration);

                // keep `_elapsed` inside the region while it loops, so a resume, or turning the loop off,
                // carries on from where the audio is
                if (loop && loopStart < regionEnd && this._elapsed >= regionEnd)
                {
                    this._elapsed = loopStart + ((this._elapsed - loopStart) % (regionEnd - loopStart));
                }

                const progress = (this._elapsed % duration) / duration;

                // Update the progress
                this._progress = progress;

                /**
                 * The sound progress is updated.
                 * @event progress
                 * @property {number} progress - Amount progressed from 0 to 1
                 * @property {number} duration - The total playback in seconds
                 */
                this.emit('progress', this._progress, duration);
            }
        }
    }

    /** Initializes the instance. */
    public init(media: WebAudioMedia): void
    {
        this._media = media;
        media.context.events.on('refresh', this.refresh, this);
        media.context.events.on('refreshPaused', this.refreshPaused, this);
    }

    /** Stops the instance. */
    private _internalStop(): void
    {
        if (this._source)
        {
            this.enableTicker(false);
            this._source.onended = null;
            try
            {
                this._source.stop(0); // param needed for iOS 8 bug
            }
            catch (err)
            {
                // A source that never started can't be stopped, e.g. play() threw before start()
                if ((err as DOMException).name !== 'InvalidStateError')
                {
                    throw err;
                }
            }
            this._source.disconnect();
            try
            {
                this._source.buffer = null;
            }
            catch (err)
            {
                // try/catch workaround for bug in older Chrome versions
                console.warn('Failed to set AudioBufferSourceNode.buffer to null:', err);
            }
            this._source = null;
        }
    }

    /** Callback when completed. */
    private _onComplete(): void
    {
        if (this._source)
        {
            this.enableTicker(false);
            this._source.onended = null;
            this._source.disconnect();
            try
            {
                this._source.buffer = null;
            }
            catch (err)
            {
                // try/catch workaround for bug in older Chrome versions
                console.warn('Failed to set AudioBufferSourceNode.buffer to null:', err);
            }
        }
        this._source = null;
        this._progress = 1;
        this.emit('progress', 1, this._duration);
        /**
         * The sound ends, don't use after this
         * @event end
         */
        this.emit('end', this);
    }
}

/** Non-negative remainder. Playback elapsed can sit slightly below the region start. */
function positiveModulo(value: number, length: number): number
{
    return ((value % length) + length) % length;
}

export { WebAudioInstance };
