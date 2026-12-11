# Class: SoundChannel

A named group of sounds with its own volume, mute, pause and (WebAudio only) filters, applied
on top of each sound's own settings and under the global ones. Get one with `sound.channel(name)`.

## Constructors

### Constructor

> **new SoundChannel**(`context?`): `SoundChannel`

#### Parameters

##### context?

[`WebAudioContext`](webaudio.WebAudioContext.html.md)

The WebAudio context, if WebAudio is supported

#### Returns

`SoundChannel`

## Accessors

### filters

#### Get Signature

> **get** **filters**(): [`Filter`](Filter.html.md)[]

Filters applied to every sound in the channel, after each sound's own filters and before
`sound.filtersAll`. **Only supported with WebAudio.**

##### Returns

[`Filter`](Filter.html.md)[]

#### Set Signature

> **set** **filters**(`filters`): `void`

##### Parameters

###### filters

[`Filter`](Filter.html.md)[]

##### Returns

`void`

***

### isPlaying

#### Get Signature

> **get** **isPlaying**(): `boolean`

`true` if any sound in the channel is playing, also while the channel is paused.
A sound stops counting once it's paused with `pause()`.

##### Returns

`boolean`

***

### muted

#### Get Signature

> **get** **muted**(): `boolean`

`true` to silence the channel's sounds without changing any volume.

##### Returns

`boolean`

#### Set Signature

> **set** **muted**(`muted`): `void`

##### Parameters

###### muted

`boolean`

##### Returns

`void`

***

### paused

#### Get Signature

> **get** **paused**(): `boolean`

`true` to pause the channel's sounds. They resume when this is set back to `false`,
unless they are also paused themselves or globally. A sound played while its channel
is paused starts paused.

##### Returns

`boolean`

#### Set Signature

> **set** **paused**(`paused`): `void`

##### Parameters

###### paused

`boolean`

##### Returns

`void`

***

### volume

#### Get Signature

> **get** **volume**(): `number`

Volume of the channel, from 0 to 1. Multiplied with the sound's and the global volume.

##### Returns

`number`

#### Set Signature

> **set** **volume**(`volume`): `void`

##### Parameters

###### volume

`number`

##### Returns

`void`

## Methods

### stop()

> **stop**(): `this`

Stops every sound in the channel, paused ones too, including sounds never added to the library.

#### Returns

`this`

Instance for chaining.
