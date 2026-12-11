# Class: WebAudioContext

Main class to handle WebAudio API. There's a simple chain
of AudioNode elements: analyser > compressor > gain > context.destination.
Any filters that are added are inserted between the analyser and compressor nodes.
The gain fades the output out before the window-blur pause and back in afterwards.

## Extends

- [`Filterable`](Filterable.html.md)

## Implements

- [`IMediaContext`](IMediaContext.html.md)

## Constructors

### Constructor

> **new WebAudioContext**(): `WebAudioContext`

#### Returns

`WebAudioContext`

#### Overrides

[`Filterable`](Filterable.html.md).[`constructor`](Filterable.html.md#constructor)

## Properties

### analyser

> `readonly` **analyser**: `AnalyserNode`

Context Analyser node

***

### autoPause

> **autoPause**: `boolean` = `true`

Set to false to stop pausing when the window is blurred.
A pause that a blur has already made still ends on the next focus or tap.

***

### compressor

> `readonly` **compressor**: `DynamicsCompressorNode`

Context Compressor node

***

### events

> **events**: `EventEmitter`

Handle global events

***

### muted

> **muted**: `boolean`

Sets the muted state.

#### Default

```ts
false
```

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`muted`](IMediaContext.html.md#muted)

***

### speed

> `readonly` **speed**: `number`

Global speed of all sounds

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`speed`](IMediaContext.html.md#speed)

***

### volume

> **volume**: `number`

Sets the volume from 0 to 1.

#### Default

```ts
1
```

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`volume`](IMediaContext.html.md#volume)

## Accessors

### audioContext

#### Get Signature

> **get** **audioContext**(): `AudioContext`

The WebAudio API AudioContext object.

##### Returns

`AudioContext`

Reference to the Web Audio API AudioContext element, if Web Audio is available

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`audioContext`](IMediaContext.html.md#audiocontext)

***

### destination

#### Get Signature

> **get** **destination**(): `AudioNode`

The destination output audio node

##### Returns

`AudioNode`

#### Inherited from

[`Filterable`](Filterable.html.md).[`destination`](Filterable.html.md#destination)

***

### filters

#### Get Signature

> **get** **filters**(): [`Filter`](Filter.html.md)[]

The collection of filters.

##### Returns

[`Filter`](Filter.html.md)[]

#### Set Signature

> **set** **filters**(`filters`): `void`

Collection of global filter

##### Parameters

###### filters

[`Filter`](Filter.html.md)[]

##### Returns

`void`

Collection of global filter

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`filters`](IMediaContext.html.md#filters)

#### Inherited from

[`Filterable`](Filterable.html.md).[`filters`](Filterable.html.md#filters)

***

### offlineContext

#### Get Signature

> **get** **offlineContext**(): `OfflineAudioContext`

The WebAudio API OfflineAudioContext object.

##### Returns

`OfflineAudioContext`

***

### paused

#### Get Signature

> **get** **paused**(): `boolean`

Set the paused state for all sound

##### Returns

`boolean`

#### Set Signature

> **set** **paused**(`paused`): `void`

Pauses all sounds, even though we handle this at the instance
level, we'll also pause the audioContext so that the
time used to compute progress isn't messed up.
The audioContext follows the last value set, including when
it's changed more than once in the same tick.
While not paused, a context stopped by the browser is resumed on the next tap,
including one stopped by calling `audioContext.suspend()` directly. Use `paused` or
`pauseAll()` to pause.
On iOS the output can stay silent after a screen lock or an alarm, also while the context
reports `running` with its clock standing still. The next tap then suspends and resumes
the context to reconnect it.
Setting it while the window is blurred overrides the blur's pause, so the next focus keeps it.
A direct `paused = false` made then resumes the context and streaming sounds, but not the other
sounds, so use `resumeAll()`.

##### Default

```ts
false
```

##### Parameters

###### paused

`boolean`

##### Returns

`void`

Set the paused state for all sound

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`paused`](IMediaContext.html.md#paused)

***

### AudioContext

#### Get Signature

> **get** `static` **AudioContext**(): new (`contextOptions?`) => `AudioContext`

Get AudioContext class, if not supported returns `null`

##### Returns

new (`contextOptions?`) => `AudioContext`

***

### OfflineAudioContext

#### Get Signature

> **get** `static` **OfflineAudioContext**(): \{new (`contextOptions`): `OfflineAudioContext`; new (`numberOfChannels`, `length`, `sampleRate`): `OfflineAudioContext`; \}

Get OfflineAudioContext class, if not supported returns `null`

##### Returns

\{new (`contextOptions`): `OfflineAudioContext`; new (`numberOfChannels`, `length`, `sampleRate`): `OfflineAudioContext`; \}

## Methods

### decode()

> **decode**(`arrayBuffer`, `callback`): `void`

Decode the audio data

#### Parameters

##### arrayBuffer

`ArrayBuffer`

Buffer from loader

##### callback

(`err?`, `buffer?`) => `void`

Called once when decoding finishes, with the browser's error or the decoded buffer.

#### Returns

`void`

***

### destroy()

> **destroy**(): `void`

Destroy this context.

#### Returns

`void`

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`destroy`](IMediaContext.html.md#destroy)

#### Overrides

[`Filterable`](Filterable.html.md).[`destroy`](Filterable.html.md#destroy)

***

### playEmptySound()

> **playEmptySound**(): `void`

Plays an empty sound in the web audio context.  This is used to enable web audio on iOS devices, as they
require the first sound to be played inside of a user initiated event (touch/click).
If the context is paused, it's suspended again as soon as it has started.

#### Returns

`void`

***

### refresh()

> **refresh**(): `void`

Emit event when muted, volume or speed changes

#### Returns

`void`

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`refresh`](IMediaContext.html.md#refresh)

***

### refreshPaused()

> **refreshPaused**(): `void`

Emit event when muted, volume or speed changes

#### Returns

`void`

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`refreshPaused`](IMediaContext.html.md#refreshpaused)

***

### toggleMute()

> **toggleMute**(): `boolean`

Toggles the muted state.

#### Returns

`boolean`

The current muted state.

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`toggleMute`](IMediaContext.html.md#togglemute)

***

### togglePause()

> **togglePause**(): `boolean`

Toggles the paused state.

#### Returns

`boolean`

The current muted state.

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`togglePause`](IMediaContext.html.md#togglepause)
