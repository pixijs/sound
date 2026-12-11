# Class: Filterable

Abstract class which SoundNodes and SoundContext
both extend. This provides the functionality for adding
dynamic filters.

## Extended by

- [`WebAudioContext`](webaudio.WebAudioContext.html.md)
- [`WebAudioNodes`](webaudio.WebAudioNodes.html.md)

## Constructors

### Constructor

> **new Filterable**(`input`, `output`): `Filterable`

#### Parameters

##### input

`AudioNode`

The source audio node

##### output

`AudioNode`

The output audio node

#### Returns

`Filterable`

## Accessors

### destination

#### Get Signature

> **get** **destination**(): `AudioNode`

The destination output audio node

##### Returns

`AudioNode`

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

## Methods

### destroy()

> **destroy**(): `void`

Cleans up.

#### Returns

`void`
