# Interface: IMedia

Interface represents either a WebAudio source or an HTML5 AudioElement source

## Properties

### context

> `readonly` **context**: [`IMediaContext`](IMediaContext.html.md)

Reference to the context.

***

### duration

> `readonly` **duration**: `number`

Length of sound in seconds, or `NaN` until it's known (not loaded yet, or loading failed).

***

### filters

> **filters**: [`Filter`](Filter.html.md)[]

Collection of global filters

***

### isPlayable

> `readonly` **isPlayable**: `boolean`

Flag to check if sound is currently playable (e.g., has been loaded/decoded).

## Methods

### create()

> **create**(): [`IMediaInstance`](IMediaInstance.html.md)

#### Returns

[`IMediaInstance`](IMediaInstance.html.md)

***

### destroy()

> **destroy**(): `void`

#### Returns

`void`

***

### init()

> **init**(`sound`): `void`

#### Parameters

##### sound

[`Sound`](Sound.html.md)

#### Returns

`void`

***

### load()

> **load**(`callback?`): `void`

#### Parameters

##### callback?

`LoadedCallback`

#### Returns

`void`
