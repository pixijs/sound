# Class: HTMLAudioMedia

The fallback version of Sound which uses `<audio>` instead of WebAudio API.

## Extends

- `EventEmitter`

## Implements

- [`IMedia`](IMedia.html.md)

## Constructors

### Constructor

> **new HTMLAudioMedia**(): `HTMLAudioMedia`

#### Returns

`HTMLAudioMedia`

#### Inherited from

`EventEmitter.constructor`

## Properties

### parent

> **parent**: [`Sound`](Sound.html.md)

## Accessors

### context

#### Get Signature

> **get** **context**(): [`HTMLAudioContext`](htmlaudio.HTMLAudioContext.html.md)

Reference to the context.

##### Returns

[`HTMLAudioContext`](htmlaudio.HTMLAudioContext.html.md)

Reference to the context.

#### Implementation of

[`IMedia`](IMedia.html.md).[`context`](IMedia.html.md#context)

***

### duration

#### Get Signature

> **get** **duration**(): `number`

The duration of the media in seconds, or `NaN` until the element has loaded its metadata.

##### Returns

`number`

Length of sound in seconds, or `NaN` until it's known (not loaded yet, or loading failed).

#### Implementation of

[`IMedia`](IMedia.html.md).[`duration`](IMedia.html.md#duration)

***

### filters

#### Get Signature

> **get** **filters**(): [`Filter`](Filter.html.md)[]

The collection of filters, does not apply to HTML Audio.

##### Returns

[`Filter`](Filter.html.md)[]

#### Set Signature

> **set** **filters**(`_filters`): `void`

Collection of global filters

##### Parameters

###### \_filters

[`Filter`](Filter.html.md)[]

##### Returns

`void`

Collection of global filters

#### Implementation of

[`IMedia`](IMedia.html.md).[`filters`](IMedia.html.md#filters)

***

### isPlayable

#### Get Signature

> **get** **isPlayable**(): `boolean`

If the audio media is playable (ready).

##### Returns

`boolean`

Flag to check if sound is currently playable (e.g., has been loaded/decoded).

#### Implementation of

[`IMedia`](IMedia.html.md).[`isPlayable`](IMedia.html.md#isplayable)

***

### source

#### Get Signature

> **get** **source**(): `HTMLAudioElement`

Get the audio source element.

##### Returns

`HTMLAudioElement`

## Methods

### create()

> **create**(): [`HTMLAudioInstance`](htmlaudio.HTMLAudioInstance.html.md)

#### Returns

[`HTMLAudioInstance`](htmlaudio.HTMLAudioInstance.html.md)

#### Implementation of

[`IMedia`](IMedia.html.md).[`create`](IMedia.html.md#create)

***

### destroy()

> **destroy**(): `void`

#### Returns

`void`

#### Implementation of

[`IMedia`](IMedia.html.md).[`destroy`](IMedia.html.md#destroy)

***

### init()

> **init**(`parent`): `void`

#### Parameters

##### parent

[`Sound`](Sound.html.md)

#### Returns

`void`

#### Implementation of

[`IMedia`](IMedia.html.md).[`init`](IMedia.html.md#init)

***

### load()

> **load**(`callback?`): `void`

#### Parameters

##### callback?

`LoadedCallback`

#### Returns

`void`

#### Implementation of

[`IMedia`](IMedia.html.md).[`load`](IMedia.html.md#load)
