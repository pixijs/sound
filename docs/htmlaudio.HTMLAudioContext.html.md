# Class: HTMLAudioContext

The fallback version of WebAudioContext which uses `<audio>` instead of WebAudio API.

## Extends

- `EventEmitter`

## Implements

- [`IMediaContext`](IMediaContext.html.md)

## Constructors

### Constructor

> **new HTMLAudioContext**(): `HTMLAudioContext`

#### Returns

`HTMLAudioContext`

#### Inherited from

`EventEmitter.constructor`

## Properties

### muted

> **muted**: `boolean` = `false`

Current muted status of the context

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`muted`](IMediaContext.html.md#muted)

***

### speed

> **speed**: `number` = `1`

Current global speed from 0 to 1

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`speed`](IMediaContext.html.md#speed)

***

### volume

> **volume**: `number` = `1`

Current volume from 0 to 1

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`volume`](IMediaContext.html.md#volume)

## Accessors

### audioContext

#### Get Signature

> **get** **audioContext**(): `AudioContext`

HTML Audio does not support `audioContext`

##### Returns

`AudioContext`

Reference to the Web Audio API AudioContext element, if Web Audio is available

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`audioContext`](IMediaContext.html.md#audiocontext)

***

### filters

#### Get Signature

> **get** **filters**(): [`Filter`](Filter.html.md)[]

HTML Audio does not support filters, this is non-functional API.

##### Returns

[`Filter`](Filter.html.md)[]

#### Set Signature

> **set** **filters**(`_filters`): `void`

Collection of global filter

##### Parameters

###### \_filters

[`Filter`](Filter.html.md)[]

##### Returns

`void`

Collection of global filter

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`filters`](IMediaContext.html.md#filters)

***

### paused

#### Get Signature

> **get** **paused**(): `boolean`

Set the paused state for all sound

##### Returns

`boolean`

#### Set Signature

> **set** **paused**(`paused`): `void`

Pauses or resumes all sounds, the same as `pauseAll()` and `resumeAll()`.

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

## Methods

### destroy()

> **destroy**(): `void`

Destroy and don't use after this

#### Returns

`void`

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`destroy`](IMediaContext.html.md#destroy)

***

### refresh()

> **refresh**(): `void`

Internal trigger when volume, mute or speed changes

#### Returns

`void`

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`refresh`](IMediaContext.html.md#refresh)

***

### refreshPaused()

> **refreshPaused**(): `void`

Internal trigger paused changes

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

The current paused state.

#### Implementation of

[`IMediaContext`](IMediaContext.html.md).[`togglePause`](IMediaContext.html.md#togglepause)
