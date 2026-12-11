# Class: WebAudioNodes

Abstract class which SoundNodes and SoundContext
both extend. This provides the functionality for adding
dynamic filters.

## Extends

- [`Filterable`](Filterable.html.md)

## Constructors

### Constructor

> **new WebAudioNodes**(`context`, `destination?`): `WebAudioNodes`

#### Parameters

##### context

[`WebAudioContext`](webaudio.WebAudioContext.html.md)

The audio context.

##### destination?

`AudioNode` = `context.destination`

The node the output connects to: the sound's channel, or the context.

#### Returns

`WebAudioNodes`

#### Overrides

[`Filterable`](Filterable.html.md).[`constructor`](Filterable.html.md#constructor)

## Properties

### analyser

> `readonly` **analyser**: `AnalyserNode`

Get the analyser node

***

### bufferSource

> `readonly` **bufferSource**: `AudioBufferSourceNode`

Get the buffer source node

***

### context

> `readonly` **context**: [`WebAudioContext`](webaudio.WebAudioContext.html.md)

Reference to the SoundContext

***

### gain

> `readonly` **gain**: `GainNode`

Get the gain node

***

### BUFFER\_SIZE

> `static` **BUFFER\_SIZE**: `number` = `0`

The buffer size for script processor, default is `0` which auto-detects. If you plan to use
script node on iOS, you'll need to provide a non-zero amount.

#### Default

```ts
0
```

## Accessors

### bufferSize

#### Get Signature

> **get** **bufferSize**(): `number`

Get buffer size of `ScriptProcessorNode`.

##### Returns

`number`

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

##### Parameters

###### filters

[`Filter`](Filter.html.md)[]

##### Returns

`void`

#### Inherited from

[`Filterable`](Filterable.html.md).[`filters`](Filterable.html.md#filters)

***

### script

#### Get Signature

> **get** **script**(): `ScriptProcessorNode`

Get the script processor node.

##### Returns

`ScriptProcessorNode`

## Methods

### cloneBufferSource()

> **cloneBufferSource**(): [`SourceClone`](webaudio.SourceClone.html.md)

Clones the bufferSource. Used just before playing a sound.

#### Returns

[`SourceClone`](webaudio.SourceClone.html.md)

The clone AudioBufferSourceNode.

***

### destroy()

> **destroy**(): `void`

Cleans up.

#### Returns

`void`

#### Overrides

[`Filterable`](Filterable.html.md).[`destroy`](Filterable.html.md#destroy)
