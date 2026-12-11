# Class: WebAudioStreamMedia

A sound that plays while it downloads, through an `<audio>` element connected to WebAudio.
Made by [Sound.from](Sound.html.md#from) for the `streaming` option.

## Implements

- [`IMedia`](IMedia.html.md)

## Constructors

### Constructor

> **new WebAudioStreamMedia**(): `WebAudioStreamMedia`

#### Returns

`WebAudioStreamMedia`

## Properties

### parent

> `readonly` **parent**: [`Sound`](Sound.html.md)

Reference to the parent Sound container.

## Accessors

### context

#### Get Signature

> **get** **context**(): [`WebAudioContext`](webaudio.WebAudioContext.html.md)

Reference to the context.

##### Returns

[`WebAudioContext`](webaudio.WebAudioContext.html.md)

Reference to the context.

#### Implementation of

[`IMedia`](IMedia.html.md).[`context`](IMedia.html.md#context)

***

### duration

#### Get Signature

> **get** **duration**(): `number`

Length of sound in seconds, or `NaN` until it's known (not loaded yet, or loading failed).

##### Returns

`number`

Length of sound in seconds, or `NaN` until it's known (not loaded yet, or loading failed).

#### Implementation of

[`IMedia`](IMedia.html.md).[`duration`](IMedia.html.md#duration)

***

### filters

#### Get Signature

> **get** **filters**(): [`Filter`](Filter.html.md)[]

Collection of global filters

##### Returns

[`Filter`](Filter.html.md)[]

#### Set Signature

> **set** **filters**(`filters`): `void`

Collection of global filters

##### Parameters

###### filters

[`Filter`](Filter.html.md)[]

##### Returns

`void`

Collection of global filters

#### Implementation of

[`IMedia`](IMedia.html.md).[`filters`](IMedia.html.md#filters)

***

### gain

#### Get Signature

> **get** **gain**(): `GainNode`

The gain for the volume of the instance, sound, channel and context.

##### Returns

`GainNode`

***

### isPlayable

#### Get Signature

> **get** **isPlayable**(): `boolean`

Flag to check if sound is currently playable (e.g., has been loaded/decoded).

##### Returns

`boolean`

Flag to check if sound is currently playable (e.g., has been loaded/decoded).

#### Implementation of

[`IMedia`](IMedia.html.md).[`isPlayable`](IMedia.html.md#isplayable)

***

### nodes

#### Get Signature

> **get** **nodes**(): [`WebAudioNodes`](webaudio.WebAudioNodes.html.md)

Get the current chained nodes object

##### Returns

[`WebAudioNodes`](webaudio.WebAudioNodes.html.md)

***

### source

#### Get Signature

> **get** **source**(): `HTMLAudioElement`

The audio element.

##### Returns

`HTMLAudioElement`

## Methods

### create()

> **create**(): [`WebAudioStreamInstance`](webaudio.WebAudioStreamInstance.html.md)

#### Returns

[`WebAudioStreamInstance`](webaudio.WebAudioStreamInstance.html.md)

#### Implementation of

[`IMedia`](IMedia.html.md).[`create`](IMedia.html.md#create)

***

### destroy()

> **destroy**(): `void`

Destructor, safer to use `SoundLibrary.remove(alias)` to remove this sound.

#### Returns

`void`

#### Implementation of

[`IMedia`](IMedia.html.md).[`destroy`](IMedia.html.md#destroy)

***

### init()

> **init**(`parent`): `void`

Re-initialise without constructing.

#### Parameters

##### parent

[`Sound`](Sound.html.md)

Instance of parent Sound container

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
