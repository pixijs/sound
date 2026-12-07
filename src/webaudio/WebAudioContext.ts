import { EventEmitter } from 'pixi.js';
import { Filterable } from '../Filterable';
import { type IMediaContext } from '../interfaces';

/** A suspend() or resume() rejects when the context is closed or interrupted before it settles */
const ignore = (): void => { /* nothing to do */ };

/** Time constant in seconds of the fade into a blur pause and out of any pause */
const FADE_TIME_CONSTANT = 0.005;

/** Seconds until that fade is down by 60 dB */
const FADE_OUT = 0.04;

/** Seconds ahead that the fade out starts. Firefox has already rendered up to a block past `currentTime` */
const FADE_LEAD = 0.02;

/** Seconds allowed for the output device to play what has been rendered */
const OUTPUT_DELAY = 0.06;

/** Seconds of audio the compressor holds back. It plays first after a pause, so the fade in waits for it */
const COMPRESSOR_DELAY = 0.006;

/** Milliseconds after a resume within which a running context must have moved its clock on */
const STALL_CHECK = 300;

/** Milliseconds between the checks that a running context still moves its clock on */
const WATCH_INTERVAL = 1000;

/**
 * Main class to handle WebAudio API. There's a simple chain
 * of AudioNode elements: analyser > compressor > gain > context.destination.
 * Any filters that are added are inserted between the analyser and compressor nodes.
 * The gain fades the output out before the window-blur pause and back in afterwards.
 * @memberof webaudio
 */
class WebAudioContext extends Filterable implements IMediaContext
{
    /**
     * Context Compressor node
     * @readonly
     */
    public compressor: DynamicsCompressorNode;

    /**
     * Context Analyser node
     * @readonly
     */
    public analyser: AnalyserNode;

    /**
     * Global speed of all sounds
     * @readonly
     */
    public speed: number;

    /**
     * Sets the muted state.
     * @default false
     */
    public muted: boolean;

    /**
     * Sets the volume from 0 to 1.
     * @default 1
     */
    public volume: number;

    /**
     * Handle global events
     * @type {PIXI.EventEmitter}
     */
    public events: EventEmitter;

    /** The instance of the AudioContext for WebAudio API. */
    private _ctx: AudioContext;

    /** The instance of the OfflineAudioContext for fast decoding audio. */
    private _offlineCtx: OfflineAudioContext;

    /** Current paused status */
    private _paused!: boolean;

    /**
     * Indicated whether audio on iOS has been unlocked, which requires a touchend/mousedown event that plays an
     * empty sound. Only ever goes from true to false.
     */
    private _locked: boolean;

    /**
     * The paused state saved by a window blur, or undefined when no blur is waiting for its focus.
     * Setting paused while it waits clears it, so the focus leaves the app's choice alone.
     */
    private _pausedOnBlur: boolean | undefined;

    /** The last node of the chain, new at each pause. It fades the output out before a blur pause and back in on resume. */
    private _gate: GainNode;

    /** Pauses once the fade started by a blur has been played, or undefined when no blur is fading */
    private _blurTimer: ReturnType<typeof setTimeout> | undefined;

    /**
     * Set when the context reports Safari's "interrupted" state, or when it runs without moving its clock
     * after a resume. iOS can report `running` while its output stays silent, until the context is suspended
     * and resumed again.
     */
    private _needsReconnect = false;

    /** Checks that the clock moves on after a resume, or undefined when no check is waiting */
    private _stallTimer: ReturnType<typeof setTimeout> | undefined;

    /** Checks that the clock moves on while the context runs, or undefined while it doesn't */
    private _watchTimer: ReturnType<typeof setInterval> | undefined;

    /** The clock at the last check, or undefined when there is nothing to compare with */
    private _watchTime: number | undefined;

    /** Set while a reconnect waits for its suspend() to settle, so the other events of the same tap skip it */
    private _reconnecting = false;

    /**
     * Set to false to stop pausing when the window is blurred.
     * A pause that a blur has already made still ends on the next focus or tap.
     */
    public autoPause = true;

    constructor()
    {
        const win: any = window as any;
        const ctx = new WebAudioContext.AudioContext();
        const compressor: DynamicsCompressorNode = ctx.createDynamicsCompressor();
        const analyser: AnalyserNode = ctx.createAnalyser();
        const gate = ctx.createGain();

        // setup the end of the node chain
        analyser.connect(compressor);
        compressor.connect(gate);
        gate.connect(ctx.destination);

        super(analyser, compressor);

        this._gate = gate;
        this._ctx = ctx;
        // ios11 safari's webkitOfflineAudioContext allows only 44100 Hz sample rate
        //
        // For the sample rate value passed to OfflineAudioContext constructor,
        // all browsers are required to support a range of 8000 to 96000.
        // Reference:
        // https://www.w3.org/TR/webaudio/#dom-offlineaudiocontext-offlineaudiocontext-numberofchannels-length-samplerate
        this._offlineCtx = new WebAudioContext.OfflineAudioContext(1, 2,
            (win.OfflineAudioContext) ? Math.max(8000, Math.min(96000, ctx.sampleRate)) : 44100);

        this.compressor = compressor;
        this.analyser = analyser;
        this.events = new EventEmitter();

        // Set the defaults
        this.volume = 1;
        this.speed = 1;
        this.muted = false;
        this.paused = false;

        this._locked = ctx.state === 'suspended' && ('ontouchstart' in globalThis || 'onclick' in globalThis);

        this._unlock = this._unlock.bind(this);
        this._checkUnlocked = this._checkUnlocked.bind(this);
        this._onStateChange = this._onStateChange.bind(this);
        this._checkClock = this._checkClock.bind(this);
        ctx.addEventListener('statechange', this._onStateChange);
        if (ctx.state === 'running')
        {
            // It doesn't change state, so start watching its clock now
            this._watchTimer = setInterval(this._checkClock, WATCH_INTERVAL);
        }
        // Listen for document level clicks to unlock WebAudio the first time, and to start it again
        // after the OS stops it. See the _unlock method.
        document.addEventListener('mousedown', this._unlock, true);
        document.addEventListener('touchstart', this._unlock, true);
        document.addEventListener('touchend', this._unlock, true);
        if (this._locked)
        {
            // The context can also start without one of these: the app resumes it, or a sound starts in a key press
            ctx.addEventListener('statechange', this._checkUnlocked);
            this._unlock(); // When played inside of a touch event, this will enable audio on iOS immediately.
        }

        this.onFocus = this.onFocus.bind(this);
        this.onBlur = this.onBlur.bind(this);
        globalThis.addEventListener('focus', this.onFocus);
        globalThis.addEventListener('blur', this.onBlur);
    }

    /** Handle mobile WebAudio context resume */
    private onFocus(): void
    {
        const paused = this._pausedOnBlur;

        if (paused === undefined)
        {
            // No blur to undo. Safari can still have stopped the context (it uses the non-standard
            // "interrupted" state when the screen is locked or the user switches to another app)
            if (this.autoPause && !this._paused)
            {
                void this._resume();
            }

            return;
        }
        this.paused = paused;
        this.refreshPaused();
    }

    /** Handle mobile WebAudio context suspend */
    private onBlur(): void
    {
        if (!this.autoPause)
        {
            return;
        }
        if (!this._locked && this._pausedOnBlur === undefined)
        {
            const ctx = this._ctx;
            const pausedOnBlur = this._paused;
            const pause = (): void =>
            {
                this.paused = true;
                // The setter forgets a waiting blur, as it must for the app's own pause, so save it again
                this._pausedOnBlur = pausedOnBlur;
                this.refreshPaused();
            };

            this._pausedOnBlur = pausedOnBlur;
            if (this._paused || ctx.state !== 'running')
            {
                pause();

                return;
            }
            // suspend() cuts the output wherever the wave is, so fade out first. It also drops what
            // has been rendered but not yet played, so wait for the output delay as well.
            // Reading outputLatency can stall Firefox's audio, hence the fixed allowance
            this._paused = true;
            this._fade(0, FADE_LEAD);
            this._blurTimer = setTimeout(pause,
                (FADE_LEAD + FADE_OUT + (ctx.baseLatency || 0) + OUTPUT_DELAY) * 1000);
        }
    }

    /** Fade the output level to `value`, starting `delay` seconds from now. */
    private _fade(value: number, delay: number): void
    {
        const { gain } = this._gate;
        const at = this._ctx.currentTime + delay;

        gain.cancelScheduledValues(at);
        gain.setTargetAtTime(value, at, FADE_TIME_CONSTANT);
    }

    /**
     * Try to unlock audio on iOS. This is triggered from either WebAudio plugin setup (which will work if inside of
     * a `mousedown` or `touchend` event stack), or the first document touchend/mousedown event. If it fails (touchend
     * will fail if the user presses for too long, indicating a scroll event instead of a click event.
     *
     * Note that earlier versions of iOS supported `touchstart` for this, but iOS9 removed this functionality. Adding
     * a `touchstart` event to support older platforms may preclude a `mousedown` even from getting fired on iOS9, so we
     * stick with `mousedown` and `touchend`.
     *
     * Once unlocked, the same events restart a context that iOS stopped (app switch, call, headphones unplugged)
     * unless it's paused.
     */
    private _unlock(): void
    {
        if (this._locked)
        {
            this.playEmptySound();
            this._checkUnlocked();

            return;
        }
        this._recover();
    }

    /**
     * Clear the lock once the context is running, whatever started it. Firefox and Safari only
     * update the state when resume() settles, so this also runs on `statechange` and after each resume().
     */
    private _checkUnlocked(): void
    {
        if (this._locked && this._ctx.state === 'running')
        {
            this._locked = false;
            this._ctx.removeEventListener('statechange', this._checkUnlocked);
        }
    }

    /**
     * Remember an interruption, so the next tap reconnects the output even if the state is back to `running`.
     * A context can be interrupted before it's unlocked: the unlock starts it, so that one is left alone.
     */
    private _onStateChange(): void
    {
        const state = this._ctx.state as AudioContextState | 'interrupted';

        if (!this._locked && state === 'interrupted')
        {
            this._needsReconnect = true;
        }
        if (state === 'running' && this._watchTimer === undefined)
        {
            this._watchTime = undefined;
            this._watchTimer = setInterval(this._checkClock, WATCH_INTERVAL);
        }
    }

    /**
     * Start the context again when something other than `paused` stopped it: iOS suspends or interrupts it
     * on an app switch, a call or when headphones are unplugged, and may only let it resume in a user gesture.
     * After an interruption (an alarm, Siri or a call), the tap also reconnects the output, which iOS can
     * leave silent while the context reports `running`.
     */
    private _recover(): void
    {
        // A tap means the page is in front, even if the focus event never came
        if (this._pausedOnBlur !== undefined)
        {
            this.onFocus();
            if (!this._needsReconnect)
            {
                return;
            }
        }
        if (this._paused)
        {
            return;
        }
        const state = this._ctx.state as AudioContextState | 'interrupted';

        // While still interrupted, WebKit can leave a suspend() pending, so only try resume() then
        if (this._needsReconnect && state !== 'interrupted')
        {
            this._reconnect();

            return;
        }
        if (state === 'suspended' || state === 'interrupted')
        {
            void this._resume();
        }
    }

    /**
     * Suspend the context and resume it once that has settled, which makes iOS open the output device again.
     * Both calls must be awaited: a resume() made before the suspend() settles leaves the output silent.
     * Only made once the context has left the "interrupted" state. Nothing is resumed if the context is paused
     * or the page hidden by then. A reconnect that doesn't leave the context running is tried again on the next tap.
     */
    private _reconnect(): void
    {
        if (this._reconnecting)
        {
            return;
        }
        const ctx = this._ctx;

        this._reconnecting = true;
        Promise.resolve(ctx.suspend()).then(() =>
        {
            if (this._ctx !== ctx)
            {
                return undefined;
            }
            this._reconnecting = false;
            if (this._paused || document.hidden)
            {
                return undefined;
            }

            return this._resume()?.then(() =>
            {
                if (this._ctx === ctx && !this._paused && ctx.state === 'running')
                {
                    this._needsReconnect = false;
                }
            });
        }).catch(() =>
        {
            if (this._ctx === ctx)
            {
                this._reconnecting = false;
            }
        });
    }

    /** Stop listening for the events that unlock or restart the context. */
    private _removeUnlockListeners(): void
    {
        this._ctx.removeEventListener('statechange', this._checkUnlocked);
        this._ctx.removeEventListener('statechange', this._onStateChange);
        document.removeEventListener('mousedown', this._unlock, true);
        document.removeEventListener('touchend', this._unlock, true);
        document.removeEventListener('touchstart', this._unlock, true);
    }

    /**
     * Resume the context, then suspend it again if that settles while paused. Once it runs,
     * check that its clock moves on: see `_checkStall`.
     * @return Settles once that is done, whether the resume() fulfilled or not.
     */
    private _resume(): Promise<void> | undefined
    {
        const ctx = this._ctx;

        return ctx.resume()?.then(() =>
        {
            if (this._ctx !== ctx)
            {
                return;
            }
            this._checkUnlocked();
            // An unlock gesture resumes the context even while paused, and
            // older Chromium ignores a suspend() made while a resume() is in flight.
            // A blur that is still fading out suspends when its timer fires
            if (this._paused && this._blurTimer === undefined && ctx.state === 'running')
            {
                ctx.suspend()?.catch(ignore);
            }
            else if (!this._paused && ctx.state === 'running')
            {
                this._checkStall();
            }
        }).catch(ignore);
    }

    /**
     * iOS can let a resume() fulfill and report `running` while the output device didn't start (seen after
     * unlocking the screen, with or without an "interrupted" state before), so the clock stands still and
     * nothing plays. If the clock hasn't moved on a short while later, the next tap reconnects the context.
     * That includes a reconnect's own resume, so a reconnect that leaves the clock still is tried again.
     */
    private _checkStall(): void
    {
        clearTimeout(this._stallTimer);
        this._watchTime = this._ctx.currentTime;
        this._stallTimer = setTimeout(() =>
        {
            this._stallTimer = undefined;
            this._checkClock();
        }, STALL_CHECK);
    }

    /**
     * Mark the context to be reconnected on the next tap if it runs but its clock hasn't moved on since the
     * last check. Runs every second while the context runs: on iOS an alarm can stop the output of a running
     * context without any event. Stops once the context doesn't run, until the next `statechange` to `running`.
     */
    private _checkClock(): void
    {
        const ctx = this._ctx;

        if (ctx.state !== 'running')
        {
            clearInterval(this._watchTimer);
            this._watchTimer = undefined;
            this._watchTime = undefined;

            return;
        }
        if (this._paused || this._locked || document.hidden)
        {
            this._watchTime = undefined;

            return;
        }
        const time = ctx.currentTime;

        if (time === this._watchTime)
        {
            this._needsReconnect = true;
        }
        this._watchTime = time;
    }

    /**
     * Plays an empty sound in the web audio context.  This is used to enable web audio on iOS devices, as they
     * require the first sound to be played inside of a user initiated event (touch/click).
     * If the context is paused, it's suspended again as soon as it has started.
     */
    public playEmptySound(): void
    {
        const source = this._ctx.createBufferSource();

        source.buffer = this._ctx.createBuffer(1, 1, 22050);
        source.connect(this._ctx.destination);
        source.start(0, 0, 0);
        const state = source.context.state as AudioContextState | 'interrupted';

        if (state === 'suspended' || state === 'interrupted')
        {
            void this._resume();
        }
    }

    /**
     * Get AudioContext class, if not supported returns `null`
     * @type {AudioContext}
     * @readonly
     */
    public static get AudioContext(): typeof AudioContext
    {
        const win: any = window as any;

        return (
            win.AudioContext
            || win.webkitAudioContext
            || null
        );
    }

    /**
     * Get OfflineAudioContext class, if not supported returns `null`
     * @type {OfflineAudioContext}
     * @readonly
     */
    public static get OfflineAudioContext(): typeof OfflineAudioContext
    {
        const win: any = window as any;

        return (
            win.OfflineAudioContext
            || win.webkitOfflineAudioContext
            || null
        );
    }

    /** Destroy this context. */
    public destroy(): void
    {
        super.destroy();

        const ctx: any = this._ctx as any;
        // check if browser supports AudioContext.close()

        if (typeof ctx.close !== 'undefined')
        {
            ctx.close();
        }
        this._removeUnlockListeners();
        clearTimeout(this._blurTimer);
        clearTimeout(this._stallTimer);
        clearInterval(this._watchTimer);
        this._gate.disconnect();
        globalThis.removeEventListener('focus', this.onFocus);
        globalThis.removeEventListener('blur', this.onBlur);
        this.events.removeAllListeners();
        this.analyser.disconnect();
        this.compressor.disconnect();
        this.analyser = null!;
        this.compressor = null!;
        this.events = null!;
        this._gate = null!;
        this._offlineCtx = null!;
        this._ctx = null!;
    }

    /**
     * The WebAudio API AudioContext object.
     * @readonly
     * @type {AudioContext}
     */
    public get audioContext(): AudioContext
    {
        return this._ctx;
    }

    /**
     * The WebAudio API OfflineAudioContext object.
     * @readonly
     * @type {OfflineAudioContext}
     */
    public get offlineContext(): OfflineAudioContext
    {
        return this._offlineCtx;
    }

    /**
     * Pauses all sounds, even though we handle this at the instance
     * level, we'll also pause the audioContext so that the
     * time used to compute progress isn't messed up.
     * The audioContext follows the last value set, including when
     * it's changed more than once in the same tick.
     * While not paused, a context stopped by the browser is resumed on the next tap,
     * including one stopped by calling `audioContext.suspend()` directly. Use `paused` or
     * `pauseAll()` to pause.
     * On iOS the output can stay silent after a screen lock or an alarm while the context
     * reports `running`. Once its clock is seen standing still, the next tap suspends and
     * resumes the context to reconnect it.
     * Setting it while the window is blurred overrides the blur's pause, so the next focus keeps it.
     * A direct `paused = false` made then resumes the context and streaming sounds, but not the other
     * sounds, so use `resumeAll()`.
     * @default false
     */
    public set paused(paused: boolean)
    {
        clearTimeout(this._blurTimer);
        this._blurTimer = undefined;
        this._pausedOnBlur = undefined;
        this._paused = paused;
        const ctx = this._ctx;

        if (ctx.state === 'closed')
        {
            return;
        }
        // The state can still show the old value while an earlier suspend() or resume() is in
        // flight (Firefox, Safari), so always ask for the state we want instead of checking it first
        if (paused)
        {
            // The compressor holds back 6 ms and plays it after the pause, at the level it had before.
            // A gain change can land a sample late, so swap in a gate that starts shut
            try
            {
                this.compressor.disconnect(this._gate);
                const gate = ctx.createGain();

                gate.gain.value = 0;
                this.compressor.connect(gate);
                gate.connect(ctx.destination);
                this._gate = gate;
            }
            catch
            {
                // The app has disconnected the compressor itself, so there is nothing to swap
            }
            ctx.suspend()?.catch(ignore);
        }
        else
        {
            this._fade(1, COMPRESSOR_DELAY);
            void this._resume();
        }
    }
    public get paused(): boolean
    {
        return this._paused;
    }

    /** Emit event when muted, volume or speed changes */
    public refresh(): void
    {
        this.events.emit('refresh');
    }

    /** Emit event when muted, volume or speed changes */
    public refreshPaused(): void
    {
        this.events.emit('refreshPaused');
    }

    /**
     * Toggles the muted state.
     * @return The current muted state.
     */
    public toggleMute(): boolean
    {
        this.muted = !this.muted;
        this.refresh();

        return this.muted;
    }

    /**
     * Toggles the paused state.
     * @return The current muted state.
     */
    public togglePause(): boolean
    {
        this.paused = !this.paused;
        this.refreshPaused();

        return this._paused;
    }

    /**
     * Decode the audio data
     * @param arrayBuffer - Buffer from loader
     * @param callback - Called once when decoding finishes, with the browser's error or the decoded buffer.
     */
    public decode(arrayBuffer: ArrayBuffer, callback: (err?: Error, buffer?: AudioBuffer) => void): void
    {
        // A failed decode rejects the promise and also calls the error callback, and some
        // errors only reject the promise, so listen to both and report the first outcome only
        let settled = false;
        const finish = (err: Error, buffer?: AudioBuffer) =>
        {
            if (settled)
            {
                return;
            }
            settled = true;
            callback(err, buffer);
        };
        const handleError = (err: Error) =>
        {
            // Old engines call back with no error at all
            finish(err?.message ? err : new Error('Unable to decode file'));
        };
        const result = this._offlineCtx.decodeAudioData(
            arrayBuffer, (buffer: AudioBuffer) =>
            {
                finish(null!, buffer);
            },
            handleError,
        );
        // Reference: https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/decodeAudioData
        // decodeAudioData return value: Void, or a Promise object that fulfills with the decodedData.

        if (result)
        {
            result.catch(handleError);
        }
    }
}

export { WebAudioContext };
