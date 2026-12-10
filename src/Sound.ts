import { path } from 'pixi.js';
import { type Filter } from './filters/Filter';
import { HTMLAudioMedia } from './htmlaudio/HTMLAudioMedia';
import { getInstance } from './instance';
import { type IMedia, type IMediaContext, type IMediaInstance } from './interfaces';
import { type SoundChannel } from './SoundChannel';
import { SoundSprite, type SoundSpriteData, type SoundSprites } from './SoundSprite';
import { extensions, supported } from './utils/supported';
import { withoutUndefined } from './utils/withoutUndefined';
import { WebAudioMedia } from './webaudio/WebAudioMedia';
import { WebAudioStreamInstance } from './webaudio/WebAudioStreamInstance';
import { WebAudioStreamMedia } from './webaudio/WebAudioStreamMedia';

/**
 * Options to use for creating sounds.
 */
interface Options
{
    /**
     * `true` to start playing as soon as the sound has loaded.
     * @default false
     */
    autoPlay?: boolean;
    /**
     * Name of the channel the sound belongs to. See {@link SoundLibrary#channel}. Can't be changed later.
     * An empty name means no channel.
     */
    channel?: string;
    /**
     * `true` to disallow playing multiple layered instances at once.
     * @default false
     */
    singleInstance?: boolean;
    /**
     * `true` to start playing while the file downloads, for long sounds such as music. It plays
     * through an `<audio>` element connected to WebAudio, instead of downloading and decoding the
     * whole file first, so it counts as loaded once the browser can play it through.
     * Volume, mute, speed, loop, pause, sound and channel filters and `filtersAll` still apply.
     * It plays one instance at a time (`play()` restarts it), plays to the end of the file
     * (`end` and play `filters` are ignored, so a sprite plays from its start to the end of the file),
     * and limits speed to 0.0625–16 (Firefox is silent outside 0.125–8). `start` needs a server that
     * supports range requests, and a file on another origin needs CORS headers. It needs a `url` or
     * an `<audio>` `source`: an `ArrayBuffer` or `AudioBuffer` `source` is played as usual, with a
     * warning. No effect with `useLegacy`.
     * @default false
     */
    streaming?: boolean;
    /**
     * The amount of volume 1 = 100%.
     * @default 1
     */
    volume?: number;
    /**
     * The playback rate where 1 is 100% speed.
     * @default 1
     */
    speed?: number;
    /**
     * Called when a play ends, unless that play has its own `complete`.
     * @type {Function}
     */
    complete?: CompleteCallback | null;
    /**
     * Call when finished loading, which `preload`, `autoPlay` or `play()` starts.
     * Called once with an error if loading or decoding fails.
     * With WebAudio the error message names the file and the original error is in `cause`.
     * If no callback is given, the error is logged to the console instead.
     * Called once, even if `play()` is called while the sound is still loading.
     * @type {Function}
     */
    loaded?: LoadedCallback | null;
    /**
     * `true` to immediately start preloading if loading from `url`. Calling `play()` while
     * it is still loading waits for this load; it does not start another.
     */
    preload?: boolean;
    /**
     * Initial loop value, `true` is loop infinitely
     * @default false
     */
    loop?: boolean;
    /**
     * The source of the file being loaded
     */
    url?: string | string[] | null;
    /**
     * If sound is already preloaded, available.
     */
    source?: ArrayBuffer | AudioBuffer | HTMLAudioElement | null;
    /**
     * The map of sprite data. Where a sprite is an object
     * with a `start` and `end`, which are the times in seconds. Optionally, can include
     * a `speed` amount where 1 is 100% speed.
     */
    sprites?: Record<string, SoundSpriteData>;
}

/**
 * Options used for sound playback.
 */
interface PlayOptions
{
    /**
     * Start time offset in seconds.
     * @default 0
     */
    start?: number;
    /**
     * End time in seconds.
     */
    end?: number | null;
    /**
     * The instance speed, where 1 is 100%. The sound and global speeds multiply it.
     * Defaults to 1, or to the sprite's speed when playing a sprite, which this overrides.
     */
    speed?: number;
    /**
     * `true` to loop this play. `false` doesn't stop a looping sound from looping.
     * @default false
     */
    loop?: boolean;
    /**
     * The instance volume, where 1 is 100%. The sound, channel and global volumes multiply it.
     * @default 1
     */
    volume?: number;
    /**
     * The sprite to play.
     */
    sprite?: string | null;
    /**
     * If sound instance is muted by default.
     * @default false
     */
    muted?: boolean;
    /**
     * Filters that apply to play.
     * Only supported with WebAudio.
     */
    filters?: Filter[];
    /**
     * When completed. Replaces the sound's own `complete`.
     * @type {Function}
     */
    complete?: CompleteCallback | null;
    /**
     * If the sound has not loaded yet, called when it has, with the instance this call started.
     * Not called if loading fails; the promise from `play()` rejects instead.
     * @type {Function}
     */
    loaded?: LoadedCallback | null;
    /**
     * Setting `true` will stop any playing instances. This is the same as
     * the singleInstance property on Sound, but is play-specific.
     */
    singleInstance?: boolean;
}

/**
 * Callback when sound is loaded.
 * @ignore
 * @param {Error} err - The callback error.
 * @param {Sound} sound - The instance of new sound.
 * @param {IMediaInstance} instance - The instance of auto-played sound.
 */
type LoadedCallback = (err: Error, sound?: Sound, instance?: IMediaInstance) => void;

/**
 * Callback when sound is completed.
 * @ignore
 * @param {Sound} sound - The instance of sound.
 */
type CompleteCallback = (sound: Sound) => void;

type SoundSpriteDataMap = Record<string, SoundSpriteData>;

/** A `play()` call that is waiting for the sound to load. */
interface PendingPlay
{
    options: PlayOptions;
    resolve: (instance: IMediaInstance) => void;
    reject: (err: Error) => void;
}

/**
 * Sound represents a single piece of loaded media. When playing a sound {@link IMediaInstance} objects
 * are created. Properties such a `volume`, `pause`, `mute`, `speed`, etc will have an effect on all instances.
 */
class Sound
{
    /** Pool of instances */
    private static _pool: IMediaInstance[] = [];

    /**
     * `true` if the buffer is loaded.
     * @default false
     */
    public isLoaded: boolean;

    /**
     * `true` while the sound has instances and isn't paused with `pause()` or `paused`.
     * A paused channel, `pauseAll()` or the page losing focus holds the sound without changing it.
     * It's `false` once the sound is destroyed.
     * @readonly
     * @default false
     */
    public isPlaying: boolean;

    /**
     * true to start playing immediate after load.
     * @readonly
     * @default false
     */
    public autoPlay: boolean;

    /**
     * `true` to disallow playing multiple layered instances at once.
     * @default false
     */
    public singleInstance: boolean;

    /**
     * `true` to immediately start preloading.
     * @readonly
     * @default false
     */
    public preload: boolean;

    /**
     * The file source to load.
     * @readonly
     */
    public url: string;

    /**
     * The constructor options.
     * @readonly
     */
    public options: Options;

    /** The audio source */
    public media: IMedia;

    /**
     * The sound's channel, if it was created with one.
     * @readonly
     */
    public readonly channel?: SoundChannel;

    /**
     * Called when the sound is destroyed.
     * @ignore
     */
    public onDestroy?: () => void;

    /** The play calls, after the first one, that are waiting for the sound to load. */
    private _preloadQueue: PendingPlay[] | null;

    /** The `loaded` option, until it's called. */
    private _loadedCallback: LoadedCallback | null | undefined;

    /** The callbacks waiting for the load in progress, or `null` when nothing is loading. */
    private _loadCallbacks: LoadedCallback[] | null;

    /** The collection of instances being played. */
    private _instances: IMediaInstance[];

    /** The user defined sound sprites. */
    private _sprites: SoundSprites;

    /** The options when auto-playing. */
    private _autoPlayOptions: PlayOptions | null;

    /** The internal volume. */
    private _volume!: number;

    /** The internal paused state. */
    private _paused: boolean | undefined;

    /** The internal muted state. */
    private _muted: boolean | undefined;

    /** The internal volume. */
    private _loop!: boolean;

    /** The internal playbackRate */
    private _speed!: number;

    /**
     * Create a new sound instance from source.
     * The sound isn't added to the library, so `sound.stopAll()`, `sound.removeAll()` and
     * `sound.isPlaying()` skip it until you call `sound.add('alias', mySound)`. The global
     * volume, speed, mute, pause and filters still apply.
     * @param source - Either the path or url to the source file.
     *        or the object of options to use.
     * @return Created sound instance.
     */
    public static from(source: string | string[] | Options | ArrayBuffer | HTMLAudioElement | AudioBuffer): Sound
    {
        let options: Options = {};

        if (typeof source === 'string')
        {
            options.url = source as string;
        }
        else if (source instanceof ArrayBuffer || source instanceof AudioBuffer || source instanceof HTMLAudioElement)
        {
            options.source = source;
        }
        else if (Array.isArray(source))
        {
            options.url = source;
        }
        else
        {
            options = source;
        }

        // Default settings
        options = {
            autoPlay: false,
            singleInstance: false,
            streaming: false,
            url: null,
            source: null,
            preload: false,
            volume: 1,
            speed: 1,
            complete: null,
            loaded: null,
            loop: false, ...withoutUndefined(options)
        };

        Object.freeze(options);

        let media: IMedia;

        if (getInstance().useLegacy)
        {
            media = new HTMLAudioMedia();
        }
        else
        {
            // An ArrayBuffer or AudioBuffer is already in memory, so there's nothing to stream
            const streaming = options.streaming && (!options.source || options.source instanceof HTMLAudioElement);

            if (options.streaming && !streaming)
            {
                console.warn('streaming can\'t use an ArrayBuffer or AudioBuffer source, so this sound plays without it');
            }
            media = streaming ? new WebAudioStreamMedia() : new WebAudioMedia();
        }

        return new Sound(media, options);
    }

    /**
     * Use `Sound.from`
     * @ignore
     */
    constructor(media: IMedia, options: Options)
    {
        this.media = media;
        this.options = options;
        this.channel = options.channel ? getInstance().channel(options.channel) : undefined;
        this._instances = [];
        this._sprites = {};

        this.media.init(this);

        this._autoPlayOptions = null;
        this._loadedCallback = options.loaded;
        this.isLoaded = false;
        this._preloadQueue = null;
        this._loadCallbacks = null;
        this.isPlaying = false;
        this.autoPlay = options.autoPlay!;
        this.singleInstance = options.singleInstance!;
        this.preload = options.preload || this.autoPlay;

        this.url = Array.isArray(options.url)
            ? this.preferUrl(options.url)
            : options.url!;
        this.speed = options.speed!;
        this.volume = options.volume!;
        this.loop = options.loop!;

        if (options.sprites)
        {
            this.addSprites(options.sprites);
        }

        if (this.preload)
        {
            this._preload();
        }
    }

    /**
     * Internal help for resolving which file to use if there are multiple provide
     * this is especially helpful for working with bundlers (non Assets loading).
     */
    private preferUrl(urls: string[]): string
    {
        const [file] = urls
            .map((url) => ({ url, ext: path.extname(url).slice(1) }))
            .filter(({ ext }) => supported[ext])
            .sort((a, b) => extensions.indexOf(a.ext) - extensions.indexOf(b.ext));

        if (!file)
        {
            throw new Error('No supported file type found');
        }

        return file.url;
    }

    /** Instance of the media context. */
    public get context(): IMediaContext
    {
        return getInstance().context;
    }

    /** Stops all the instances of this sound from playing. */
    public pause(): this
    {
        this.paused = true;

        return this;
    }

    /** Resuming all the instances of this sound from playing */
    public resume(): this
    {
        this.paused = false;

        return this;
    }

    /**
     * `true` to pause all the instances of this sound. A sound played while it's paused
     * starts paused, and plays when it's resumed.
     */
    public get paused(): boolean
    {
        return this._paused!;
    }
    public set paused(paused: boolean)
    {
        this._paused = paused;
        this.isPlaying = !paused && this._instances.length > 0;
        this.refreshPaused();
    }

    /** The playback rate. */
    public get speed(): number
    {
        return this._speed;
    }
    public set speed(speed: number)
    {
        this._speed = speed;
        this.refresh();
    }

    /** Set the filters. Only supported with WebAudio. */
    public get filters(): Filter[]
    {
        return this.media.filters;
    }
    public set filters(filters: Filter[])
    {
        this.media.filters = filters;
    }

    /**
     * Add a sound sprite, which is a saved instance of a longer sound.
     * Similar to an image spritesheet.
     * @param alias - The unique name of the sound sprite.
     * @param data - The start and end times.
     */
    public addSprites(alias: string, data: SoundSpriteData): SoundSprite;

    /**
     * Convenience method to add more than one sprite add a time.
     * @param data - Map of sounds to add where the key is the alias,
     *        and the data are configuration options.
     * @return The map of sound sprites added.
     */
    public addSprites(data: SoundSpriteDataMap): SoundSprites;

    public addSprites(source: string | SoundSpriteDataMap, data?: SoundSpriteData): any
    {
        if (typeof source === 'object')
        {
            const results: SoundSprites = {};

            for (const alias in source)
            {
                results[alias] = this.addSprites(alias, source[alias]!);
            }

            return results;
        }

        // eslint-disable-next-line no-console
        console.assert(!this._sprites[source], `Alias ${source} is already taken`);
        const sprite = new SoundSprite(this, data!);

        this._sprites[source] = sprite;

        return sprite;
    }

    /** Destructor, safer to use `SoundLibrary.remove(alias)` to remove this sound. */
    public destroy(): void
    {
        this.channel?.sounds.delete(this);
        this._removeInstances();
        this.isPlaying = false;
        this.removeSprites();
        this.media.destroy();
        this.media = null!;
        this._sprites = null!;
        this._instances = null!;
        // The load in progress keeps its own references, and still reports to every waiting call
        this._preloadQueue = null;
        this._loadCallbacks = null;
        this.onDestroy?.();
    }

    /**
     * Remove a sound sprite.
     * @param alias - The unique name of the sound sprite, if alias is omitted, removes all sprites.
     */
    public removeSprites(alias?: string): Sound
    {
        if (!alias)
        {
            for (const name in this._sprites)
            {
                this.removeSprites(name);
            }
        }
        else
        {
            const sprite: SoundSprite | undefined = this._sprites[alias];

            if (sprite !== undefined)
            {
                sprite.destroy();
                delete this._sprites[alias];
            }
        }

        return this;
    }

    /** If the current sound is playable (loaded). */
    public get isPlayable(): boolean
    {
        return this.isLoaded && this.media && this.media.isPlayable;
    }

    /** Stops all the instances of this sound from playing. */
    public stop(): this
    {
        if (!this.isPlayable)
        {
            this.autoPlay = false;
            this._autoPlayOptions = null;

            return this;
        }
        this.isPlaying = false;

        // Go in reverse order so we don't skip items. A stop listener can stop this sound again, which
        // empties the list, or destroy it, which nulls it
        for (let i = this._instances.length - 1; i >= 0; i--)
        {
            this._instances?.[i]?.stop();
        }

        return this;
    }

    /**
     * Play a sound sprite, which is a saved instance of a longer sound.
     * Similar to an image spritesheet.
     * @param alias - The unique name of the sound sprite.
     * @param {Function} callback - Callback when completed.
     * @return The sound instance,
     *        this cannot be reused after it is done playing. Returns a Promise for it if the sound
     *        has not yet loaded. Each call made before loading starts its own instance once the
     *        sound has loaded. The promise rejects if loading fails. Returns `null` if there's no
     *        sprite with that name.
     */
    public play(alias: string, callback?: CompleteCallback): IMediaInstance | Promise<IMediaInstance>;

    /**
     * Plays the sound.
     * @param {Function|PlayOptions} source - Either completed function or play options.
     * @param {Function} callback - Callback when completed.
     * @return The sound instance,
     *        this cannot be reused after it is done playing. Returns a Promise for it if the sound
     *        has not yet loaded. Each call made before loading starts its own instance once the
     *        sound has loaded. The promise rejects if loading fails. Returns `null` if there's no
     *        sprite with that name.
     */
    public play(source?: string | PlayOptions | CompleteCallback,
        callback?: CompleteCallback): IMediaInstance | Promise<IMediaInstance>;

    public play(source?: string | PlayOptions | CompleteCallback,
        complete?: CompleteCallback): IMediaInstance | Promise<IMediaInstance>
    {
        let options: PlayOptions;

        if (typeof source === 'string')
        {
            const sprite: string = source as string;

            options = { sprite, loop: this.loop, complete };
        }
        else if (typeof source === 'function')
        {
            options = {};
            options.complete = source as CompleteCallback;
        }
        else
        {
            options = source as PlayOptions;
        }

        const playOptions = withoutUndefined(options);

        options = {
            complete: this.options.complete,
            loaded: null,
            sprite: null,
            end: null,
            start: 0,
            volume: 1,
            speed: 1,
            muted: false,
            loop: false, ...playOptions
        };

        // A sprite is specified, add the options
        if (options.sprite)
        {
            const alias: string = options.sprite;

            // eslint-disable-next-line no-console
            console.assert(!!this._sprites[alias], `Alias ${alias} is not available`);
            const sprite: SoundSprite | undefined = this._sprites[alias];

            if (!sprite)
            {
                return null!;
            }

            options.start = sprite.start + (options.start || 0);
            options.end = sprite.end;
            options.speed = playOptions.speed ?? (sprite.speed || 1);
            options.loop = sprite.loop || options.loop;
            delete options.sprite;
        }

        // @deprecated offset option
        if ((options as any).offset)
        {
            options.start = (options as any).offset as number;
        }

        // if not yet playable, ignore
        // - usefull when the sound download isnt yet completed
        if (!this.isLoaded)
        {
            return new Promise<IMediaInstance>((resolve, reject) =>
            {
                // Only the first play() asks for the load; the ones after it wait in the queue
                if (this._preloadQueue)
                {
                    this._preloadQueue.push({ options, resolve, reject });

                    return;
                }

                const queue: PendingPlay[] = [];

                this._preloadQueue = queue;
                this.autoPlay = true;
                this._autoPlayOptions = options;

                this._preload((err: Error, sound?: Sound, media?: IMediaInstance) =>
                {
                    this._preloadQueue = null;

                    if (err)
                    {
                        reject(err);
                        queue.forEach((pending) => pending.reject(err));

                        return;
                    }

                    options.loaded?.(null!, sound, media);
                    resolve(media!);

                    for (const pending of queue)
                    {
                        if (!this.media)
                        {
                            pending.reject(new Error('Sound was destroyed when it finished loading'));
                            continue;
                        }

                        const instance = this.play(pending.options) as IMediaInstance;

                        pending.options.loaded?.(null!, sound, instance);
                        pending.resolve(instance);
                    }
                });
            });
        }

        // Stop all sounds. A streaming sound has one element, so it plays one instance at a time
        if (this.singleInstance || options.singleInstance || this.media instanceof WebAudioStreamMedia)
        {
            this._removeInstances();
        }

        // clone the bufferSource
        const instance = this._createInstance();

        this._instances.push(instance);
        this.channel?.sounds.add(this);
        this.isPlaying = !this._paused;
        instance.once('end', () =>
        {
            if (options.complete)
            {
                options.complete(this);
            }
            this._onComplete(instance);
        });
        instance.once('stop', () =>
        {
            this._onComplete(instance);
        });

        instance.play(options);

        return instance;
    }

    /** Internal only, speed, loop, volume change occured. */
    public refresh(): void
    {
        const len = this._instances.length;

        for (let i = 0; i < len; i++)
        {
            this._instances[i]!.refresh();
        }
    }

    /** Handle changes in paused state. Internal only. */
    public refreshPaused(): void
    {
        const len = this._instances.length;

        for (let i = 0; i < len; i++)
        {
            this._instances[i]!.refreshPaused();
        }
    }

    /** Gets and sets the volume. */
    public get volume(): number
    {
        return this._volume;
    }
    public set volume(volume: number)
    {
        this._volume = volume;
        this.refresh();
    }

    /** Gets and sets the muted flag. */
    public get muted(): boolean
    {
        return this._muted!;
    }
    public set muted(muted: boolean)
    {
        this._muted = muted;
        this.refresh();
    }

    /** Gets and sets the looping. */
    public get loop(): boolean
    {
        return this._loop;
    }
    public set loop(loop: boolean)
    {
        this._loop = loop;
        this.refresh();
    }

    /** Starts the preloading of sound. */
    private _preload(callback?: LoadedCallback): void
    {
        // Already loading: wait for that load, don't start another
        if (this._loadCallbacks)
        {
            if (callback)
            {
                this._loadCallbacks.push(callback);
            }

            return;
        }

        const callbacks = [this._loadedCallback, callback].filter((loaded) => !!loaded);

        this._loadedCallback = null;
        // Set before load(), as an AudioBuffer source calls back straight away
        this._loadCallbacks = callbacks;
        this.media.load((err: Error, sound?: Sound, instance?: IMediaInstance) =>
        {
            // Cleared first, so a play() after a failed load can start a new one
            this._loadCallbacks = null;

            if (err && callbacks.length === 0)
            {
                console.error(err);
            }
            callbacks.forEach((loaded) => loaded(err, sound, instance));
        });
    }

    /** Gets the list of instances that are currently being played of this sound. */
    public get instances(): IMediaInstance[]
    {
        return this._instances;
    }

    /** Get the map of sprites. */
    public get sprites(): SoundSprites
    {
        return this._sprites;
    }

    /**
     * The duration of the audio in seconds, or `NaN` while it isn't known: before the sound
     * has loaded, if loading failed, or after `destroy()`. Use `isPlayable` to check for a loaded sound.
     * With HTML audio the duration can be known as soon as the file's metadata arrives,
     * shortly before `isPlayable` is `true`.
     * @readonly
     */
    public get duration(): number
    {
        return this.media?.duration ?? NaN;
    }

    /** Auto play the first instance. */
    public autoPlayStart(): IMediaInstance
    {
        let instance!: IMediaInstance;

        if (this.autoPlay)
        {
            instance = this.play(this._autoPlayOptions!) as IMediaInstance;
        }

        return instance;
    }

    /** Removes all instances. */
    private _removeInstances(): void
    {
        // destroying also stops
        for (let i = this._instances.length - 1; i >= 0; i--)
        {
            this._poolInstance(this._instances[i]!);
        }
        this._instances.length = 0;
    }

    /**
     * Sound instance completed.
     * @param instance
     */
    private _onComplete(instance: IMediaInstance): void
    {
        if (this._instances)
        {
            const index = this._instances.indexOf(instance);

            if (index > -1)
            {
                this._instances.splice(index, 1);
            }
            this.isPlaying = !this._paused && this._instances.length > 0;
            if (!this._instances.length)
            {
                this.channel?.sounds.delete(this);
            }
        }
        this._poolInstance(instance);
    }

    /** Create a new instance. */
    private _createInstance(): IMediaInstance
    {
        if (!(this.media instanceof WebAudioStreamMedia) && Sound._pool.length > 0)
        {
            const instance: IMediaInstance = Sound._pool.pop()!;

            instance.init(this.media);

            return instance;
        }

        return this.media.create();
    }

    /**
     * Destroy/recycling the instance object.
     * @param instance - Instance to recycle
     */
    private _poolInstance(instance: IMediaInstance): void
    {
        instance.destroy();
        // Add it if it isn't already added
        if (!(instance instanceof WebAudioStreamInstance) && Sound._pool.indexOf(instance) < 0)
        {
            Sound._pool.push(instance);
        }
    }
}

export { Sound };
export type {
    CompleteCallback,
    LoadedCallback,
    Options,
    PlayOptions,
    SoundSpriteDataMap
};
