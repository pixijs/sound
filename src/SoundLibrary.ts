import { type Filter } from './filters/Filter';
import { HTMLAudioContext } from './htmlaudio/HTMLAudioContext';
import { type IMediaContext } from './interfaces/IMediaContext';
import { type IMediaInstance } from './interfaces/IMediaInstance';
import { type CompleteCallback, type Options, type PlayOptions, Sound } from './Sound';
import { SoundChannel } from './SoundChannel';
import { withoutUndefined } from './utils/withoutUndefined';
import { WebAudioContext } from './webaudio/WebAudioContext';

type SoundSourceMap = Record<string, Options | string | ArrayBuffer | AudioBuffer | HTMLAudioElement>;
type SoundMap = Record<string, Sound>;

/**
 * Manages the playback of sounds. This is the main class for PixiJS Sound. Only the
 * exported `sound` instance is supported: sounds and filters always use the audio context
 * of `sound`, so a second `SoundLibrary` isn't independent of it. If you're using the
 * browser-based bundled this is `PIXI.sound`. Otherwise, you can do this:
 * @example
 * import { sound } from '@pixi/sound';
 *
 * // sound is an instance of SoundLibrary
 * sound.add('my-sound', 'path/to/file.mp3');
 * sound.play('my-sound');
 */
class SoundLibrary
{
    /**
     * For legacy approach for Audio. Instead of using WebAudio API
     * for playback of sounds, it will use HTML5 `<audio>` element.
     */
    private _useLegacy!: boolean;

    /** The global context to use. */
    private _context!: IMediaContext;

    /** The WebAudio specific context */
    private _webAudioContext: WebAudioContext | undefined;

    /** The HTML Audio (legacy) context. */
    private _htmlAudioContext!: HTMLAudioContext;

    /** The map of all sounds by alias. */
    private _sounds!: SoundMap;

    /** The channels by name. */
    private _channels!: Record<string, SoundChannel>;

    constructor()
    {
        this.init();
    }

    /**
     * Re-initialize the sound library, this will
     * recreate the AudioContext. If there's a hardware-failure
     * call `close` and then `init`. This also sets `useLegacy` back to its
     * default, so set it again before loading sounds.
     * @return Sound instance
     */
    public init(): this
    {
        if (this.supported)
        {
            this._webAudioContext = new WebAudioContext();
        }
        this._htmlAudioContext = new HTMLAudioContext();
        this._sounds = {};
        this._channels = Object.create(null);
        this.useLegacy = !this.supported;

        return this;
    }

    /**
     * Get a channel by name, creating it the first time the name is used.
     * @param name - Name of the channel, as given in a sound's `channel` option.
     * @example
     * import { sound } from '@pixi/sound';
     * sound.add('theme', { url: 'theme.mp3', channel: 'music' });
     * sound.channel('music').volume = 0.5;
     */
    public channel(name: string): SoundChannel
    {
        this._channels[name] ??= new SoundChannel(this._webAudioContext);

        return this._channels[name];
    }

    /**
     * The global context to use.
     * @readonly
     */
    public get context(): IMediaContext
    {
        return this._context;
    }

    /**
     * Apply filters to all sounds. Can be useful
     * for setting global planning or global effects.
     * **Only supported with WebAudio.**
     * @example
     * import { sound, filters } from '@pixi/sound';
     * // Adds a filter to pan all output left
     * sound.filtersAll = [
     *     new filters.StereoFilter(-1)
     * ];
     */
    public get filtersAll(): Filter[]
    {
        if (!this.useLegacy)
        {
            return this._context.filters;
        }

        return [];
    }
    public set filtersAll(filtersAll: Filter[])
    {
        if (!this.useLegacy)
        {
            this._context.filters = filtersAll;
        }
    }

    /**
     * `true` if WebAudio is supported on the current browser.
     */
    public get supported(): boolean
    {
        return WebAudioContext.AudioContext !== null;
    }

    /**
     * Register an existing sound with the library cache.
     * @method add
     * @instance
     * @param {string} alias - The sound alias reference.
     * @param {Sound} sound - Sound reference to use.
     * @return {Sound} Instance of the Sound object.
     */

    /**
     * Adds a new sound by alias.
     * @param alias - The sound alias reference.
     * @param {ArrayBuffer|AudioBuffer|String|Options|HTMLAudioElement} options - Either the path or url to the source file.
     *        or the object of options to use.
     * @return Instance of the Sound object.
     */
    public add(alias: string, options: Options | string | ArrayBuffer | AudioBuffer | HTMLAudioElement | Sound): Sound;

    /**
     * Adds multiple sounds at once.
     * @param map - Map of sounds to add, the key is the alias, the value is the
     *        `string`, `ArrayBuffer`, `AudioBuffer`, `HTMLAudioElement` or the list of options
     *        (see {@link Options} for full options).
     * @param globalOptions - Options applied to every sound in the map. These override
     *        a sound's own options with the same key.
     * @return Instance to the Sound object.
     */
    public add(map: SoundSourceMap, globalOptions?: Options): SoundMap;

    /**
     * @ignore
     */
    public add(source: string | SoundSourceMap,
        sourceOptions?: Options | string | ArrayBuffer | AudioBuffer | HTMLAudioElement | Sound): any
    {
        if (typeof source === 'object')
        {
            const results: SoundMap = {};

            for (const alias in source)
            {
                const options: Options = this._getOptions(
                    source[alias]!,
                    sourceOptions as Options,
                );

                results[alias] = this.add(alias, options);
            }

            return results;
        }

        // eslint-disable-next-line no-console
        console.assert(!this._sounds[source], `Sound with alias ${source} already exists.`);

        if (sourceOptions instanceof Sound)
        {
            this._sounds[source] = sourceOptions;

            return sourceOptions;
        }

        const options: Options = this._getOptions(sourceOptions!);
        const sound: Sound = Sound.from(options);

        this._sounds[source] = sound;

        return sound;
    }

    /**
     * Internal methods for getting the options object
     * @private
     * @param source - The source options
     * @param overrides - Override default options
     * @return The construction options
     */
    private _getOptions(source: string | ArrayBuffer | AudioBuffer | HTMLAudioElement | Options,
        overrides?: Options): Options
    {
        let options: Options;

        if (typeof source === 'string')
        {
            options = { url: source };
        }
        else if (Array.isArray(source))
        {
            options = { url: source };
        }
        else if (source instanceof ArrayBuffer || source instanceof AudioBuffer || source instanceof HTMLAudioElement)
        {
            options = { source };
        }
        else
        {
            options = source as Options;
        }
        options = { ...options, ...withoutUndefined(overrides) };

        return options;
    }

    /**
     * Do not use WebAudio, force the use of legacy. This **must** be set before loading any files:
     * sounds that already exist don't switch, and throw when played after a change. To switch later,
     * remove your sounds (`Assets.unload` the ones loaded with Assets), change it, then load them again.
     * `init()` sets it back to the default.
     */
    public get useLegacy(): boolean
    {
        return this._useLegacy;
    }
    public set useLegacy(legacy: boolean)
    {
        this._useLegacy = legacy;

        // Set the context to use
        this._context = (!legacy && this.supported)
            ? this._webAudioContext!
            : this._htmlAudioContext;
    }

    /**
     * This disables auto-pause all playback when the window blurs (WebAudio only).
     * This is helpful to keep from playing sounds when the user switches tabs.
     * The output fades out first, so sounds pause a little over a tenth of a second after the blur.
     * However, if you're running content within an iframe, this may be undesirable
     * and you should disable (set to `true`) this behavior.
     * Turning it on while a blur has paused the sounds lets them resume on the next focus.
     * When WebAudio isn't supported, nothing auto-pauses, so it reads `true` and setting it does nothing.
     * @default false
     */
    public get disableAutoPause(): boolean
    {
        return !this._webAudioContext?.autoPause;
    }
    public set disableAutoPause(autoPause: boolean)
    {
        if (this._webAudioContext)
        {
            this._webAudioContext.autoPause = !autoPause;
        }
    }

    /**
     * Removes a sound and all aliases referencing it.
     * @param alias - The sound alias reference.
     * @return Instance for chaining.
     */
    public remove(alias: string): this
    {
        const sound = this.find(alias);

        if (!sound)
        {
            return this;
        }

        for (const name in this._sounds)
        {
            if (this._sounds[name] === sound)
            {
                delete this._sounds[name];
            }
        }
        sound.destroy();

        return this;
    }

    /**
     * Set the global volume for all sounds. To set per-sound volume see {@link SoundLibrary#volume}.
     */
    public get volumeAll(): number
    {
        return this._context.volume;
    }
    public set volumeAll(volume: number)
    {
        this._context.volume = volume;
        this._context.refresh();
    }

    /**
     * Set the global speed for all sounds. To set per-sound speed see {@link SoundLibrary#speed}.
     */
    public get speedAll(): number
    {
        return this._context.speed;
    }
    public set speedAll(speed: number)
    {
        this._context.speed = speed;
        this._context.refresh();
    }

    /**
     * Toggle paused property for all sounds.
     * @return `true` if all sounds are paused.
     */
    public togglePauseAll(): boolean
    {
        return this._context.togglePause();
    }

    /**
     * Pauses any playing sounds. A sound played while paused starts on `resumeAll()`.
     * @return Instance for chaining.
     */
    public pauseAll(): this
    {
        this._context.paused = true;
        this._context.refreshPaused();

        return this;
    }

    /**
     * Resumes any sounds.
     * @return Instance for chaining.
     */
    public resumeAll(): this
    {
        this._context.paused = false;
        this._context.refreshPaused();

        return this;
    }

    /**
     * Toggle muted property for all sounds.
     * @return `true` if all sounds are muted.
     */
    public toggleMuteAll(): boolean
    {
        return this._context.toggleMute();
    }

    /**
     * Mutes all playing sounds.
     * @return Instance for chaining.
     */
    public muteAll(): this
    {
        this._context.muted = true;
        this._context.refresh();

        return this;
    }

    /**
     * Unmutes all playing sounds.
     * @return Instance for chaining.
     */
    public unmuteAll(): this
    {
        this._context.muted = false;
        this._context.refresh();

        return this;
    }

    /**
     * Stops and removes all sounds in the library. They cannot be used after this.
     * @return Instance for chaining.
     */
    public removeAll(): this
    {
        if (!this._sounds)
        {
            return this;
        }
        for (const sound of new Set(Object.values(this._sounds)))
        {
            sound.destroy();
        }
        this._sounds = {};

        return this;
    }

    /**
     * Stops all sounds in the library (see {@link Sound.from}).
     * @return Instance for chaining.
     */
    public stopAll(): this
    {
        if (!this._sounds)
        {
            return this;
        }
        for (const sound of new Set(Object.values(this._sounds)))
        {
            sound.stop();
        }

        return this;
    }

    /**
     * Checks if a sound by alias exists.
     * @param alias - Check for alias.
     * @param assert - Whether enable console.assert.
     * @return true if the sound exists.
     */
    public exists(alias: string, assert = false): boolean
    {
        const exists = !!this._sounds[alias];

        if (assert)
        {
            // eslint-disable-next-line no-console
            console.assert(exists, `No sound matching alias '${alias}'.`);
        }

        return exists;
    }

    /**
     * Convenience function to check to see if any sound in the library is playing.
     * @returns `true` if any sound is currently playing.
     */
    public isPlaying(): boolean
    {
        for (const alias in this._sounds)
        {
            if (this._sounds[alias]!.isPlaying)
            {
                return true;
            }
        }

        return false;
    }

    /**
     * Find a sound by alias.
     * @param alias - The sound alias reference.
     * @return Sound object.
     */
    public find(alias: string): Sound
    {
        this.exists(alias, true);

        return this._sounds[alias]!;
    }

    /**
     * Plays a sound.
     * @method play
     * @instance
     * @param {string} alias - The sound alias reference.
     * @param {string} sprite - The alias of the sprite to play.
     * @return {IMediaInstance|Promise<IMediaInstance>|null} The sound instance, this cannot be reused
     *         after it is done playing. Returns a Promise if the sound has not yet loaded, or `null`
     *         if there's no sound with that alias or no sprite with that name.
     */

    /**
     * Plays a sound.
     * @param alias - The sound alias reference.
     * @param {PlayOptions|Function} options - The options or callback when done.
     * @return The sound instance,
     *        this cannot be reused after it is done playing. Returns a Promise if the sound
     *        has not yet loaded. Returns `null` if there's no sound with that alias or no sprite
     *        with that name.
     */
    public play(
        alias: string,
        options?: PlayOptions | CompleteCallback | string): IMediaInstance | Promise<IMediaInstance>
    {
        return this.find(alias)?.play(options) ?? null;
    }

    /**
     * Stops a sound.
     * @param alias - The sound alias reference.
     * @return Sound object, or `undefined` if there's no sound with that alias.
     */
    public stop(alias: string): Sound
    {
        return this.find(alias)?.stop();
    }

    /**
     * Pauses a sound.
     * @param alias - The sound alias reference.
     * @return Sound object, or `undefined` if there's no sound with that alias.
     */
    public pause(alias: string): Sound
    {
        return this.find(alias)?.pause();
    }

    /**
     * Resumes a sound.
     * @param alias - The sound alias reference.
     * @return Sound object, or `undefined` if there's no sound with that alias.
     */
    public resume(alias: string): Sound
    {
        return this.find(alias)?.resume();
    }

    /**
     * Get or set the volume for a sound.
     * @param alias - The sound alias reference.
     * @param volume - Optional current volume to set.
     * @return The current volume, or `NaN` if there's no sound with that alias.
     */
    public volume(alias: string, volume?: number): number
    {
        const sound = this.find(alias);

        if (sound && volume !== undefined)
        {
            sound.volume = volume;
        }

        return sound?.volume ?? NaN;
    }

    /**
     * Get or set the speed for a sound.
     * @param alias - The sound alias reference.
     * @param speed - Optional current speed to set.
     * @return The current speed, or `NaN` if there's no sound with that alias.
     */
    public speed(alias: string, speed?: number): number
    {
        const sound = this.find(alias);

        if (sound && speed !== undefined)
        {
            sound.speed = speed;
        }

        return sound?.speed ?? NaN;
    }

    /**
     * Get the length of a sound in seconds.
     * @param alias - The sound alias reference.
     * @return The duration in seconds, or `NaN` if the sound hasn't loaded yet, failed to load, or
     *         there's no sound with that alias.
     */
    public duration(alias: string): number
    {
        return this.find(alias)?.duration ?? NaN;
    }

    /**
     * Closes the sound library. This will release/destroy
     * the AudioContext(s). Sounds that aren't in the library are paused, and can
     * still be stopped or destroyed. Playing them again isn't supported, even after
     * `init()`: create them again. Can be used safely if you want to
     * initialize the sound library later. Use `init` method.
     */
    public close(): this
    {
        this.removeAll();
        // Sounds not in the library keep their instances: hold them, so nothing keeps playing after close
        if (this._context)
        {
            this.pauseAll();
        }
        this._sounds = null!;
        if (this._webAudioContext)
        {
            this._webAudioContext.destroy();
            this._webAudioContext = null!;
        }
        if (this._htmlAudioContext)
        {
            this._htmlAudioContext.destroy();
            this._htmlAudioContext = null!;
        }
        this._context = null!;

        return this;
    }
}

export { SoundLibrary };
export type { SoundMap, SoundSourceMap };
