import { type Filter } from '../filters/Filter';
import { HTMLAudioMedia } from '../htmlaudio/HTMLAudioMedia';
import { type IMedia } from '../interfaces/IMedia';
import { type LoadedCallback, type Sound } from '../Sound';
import { type WebAudioContext } from './WebAudioContext';
import { WebAudioNodes } from './WebAudioNodes';
import { WebAudioStreamInstance } from './WebAudioStreamInstance';

/**
 * A sound that plays while it downloads, through an `<audio>` element connected to WebAudio.
 * Made by {@link Sound.from} for the `streaming` option.
 * @memberof webaudio
 */
class WebAudioStreamMedia implements IMedia
{
    /**
     * Reference to the parent Sound container.
     * @readonly
     */
    public parent!: Sound;

    /** Loads and holds the element */
    private _html!: HTMLAudioMedia;

    /** Instance of the chain builder. */
    private _nodes!: WebAudioNodes;

    /** The element's node in the graph. */
    private _node!: MediaElementAudioSourceNode;

    /** Volume of the instance, sound, channel and context. */
    private _gain!: GainNode;

    /**
     * Re-initialise without constructing.
     * @param parent - Instance of parent Sound container
     */
    public init(parent: Sound): void
    {
        this.parent = parent;
        this._html = new HTMLAudioMedia();
        this._html.init(parent);

        const source = this._html.source;
        const audioContext = this.context.audioContext;

        // Without it a file on another origin plays silently. An element passed in as the source is left as it is
        if (!parent.options.source)
        {
            source.crossOrigin = 'anonymous';
        }
        // Speed changes pitch, as it does for buffer sounds
        source.preservesPitch = false;
        this._nodes = new WebAudioNodes(this.context, parent.channel?.destination);
        this._gain = audioContext.createGain();
        // Only one node can ever be made for an element
        this._node = audioContext.createMediaElementSource(source);
        this._node.connect(this._gain);
        this._gain.connect(this._nodes.destination);
    }

    /** Destructor, safer to use `SoundLibrary.remove(alias)` to remove this sound. */
    public destroy(): void
    {
        this._node.disconnect();
        this._gain.disconnect();
        this._nodes.destroy();
        this._html.destroy();
        this.parent = null!;
        this._html = null!;
        this._nodes = null!;
        this._node = null!;
        this._gain = null!;
    }

    // Implement create
    public create(): WebAudioStreamInstance
    {
        return new WebAudioStreamInstance(this);
    }

    // Implement context
    public get context(): WebAudioContext
    {
        return this.parent.context as WebAudioContext;
    }

    // Implement isPlayable. Not the element's ready state, which drops while it seeks
    public get isPlayable(): boolean
    {
        return !!this._html;
    }

    // Implement filters
    public get filters(): Filter[]
    {
        return this._nodes.filters;
    }
    public set filters(filters: Filter[])
    {
        this._nodes.filters = filters;
    }

    // Implements duration: NaN until the element has loaded its metadata
    public get duration(): number
    {
        return this._html.duration;
    }

    /**
     * The audio element.
     * @readonly
     */
    public get source(): HTMLAudioElement
    {
        return this._html.source;
    }

    /**
     * The gain for the volume of the instance, sound, channel and context.
     * @readonly
     */
    public get gain(): GainNode
    {
        return this._gain;
    }

    /** Get the current chained nodes object */
    public get nodes(): WebAudioNodes
    {
        return this._nodes;
    }

    // Implements load
    public load(callback?: LoadedCallback): void
    {
        this._html.load(callback);
    }
}

export { WebAudioStreamMedia };
