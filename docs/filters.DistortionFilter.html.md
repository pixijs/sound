# Class: DistortionFilter

Filter for adding distortion.

## Extends

- [`Filter`](Filter.html.md)

## Constructors

### Constructor

> **new DistortionFilter**(`amount?`): `DistortionFilter`

#### Parameters

##### amount?

`number` = `0`

The amount of distoration from 0 to 1.

#### Returns

`DistortionFilter`

#### Overrides

[`Filter`](Filter.html.md).[`constructor`](Filter.html.md#constructor)

## Properties

### destination

> **destination**: `AudioNode`

The input node, which the previous filter connects to.

#### Inherited from

[`Filter`](Filter.html.md).[`destination`](Filter.html.md#destination)

***

### source

> **source**: `AudioNode`

The output node, which connects to the next filter.

#### Inherited from

[`Filter`](Filter.html.md).[`source`](Filter.html.md#source)

## Accessors

### amount

#### Get Signature

> **get** **amount**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **amount**(`value`): `void`

The amount of distortion to set.

##### Parameters

###### value

`number`

##### Returns

`void`

## Methods

### connect()

> **connect**(`destination`): `void`

Connect to the destination.

#### Parameters

##### destination

`AudioNode`

The destination node to connect the output to

#### Returns

`void`

#### Inherited from

[`Filter`](Filter.html.md).[`connect`](Filter.html.md#connect)

***

### destroy()

> **destroy**(): `void`

Destroy the filter and don't use after this.

#### Returns

`void`

#### Overrides

[`Filter`](Filter.html.md).[`destroy`](Filter.html.md#destroy)

***

### disconnect()

> **disconnect**(): `void`

Completely disconnect filter from destination and source nodes.

#### Returns

`void`

#### Inherited from

[`Filter`](Filter.html.md).[`disconnect`](Filter.html.md#disconnect)

***

### init()

> `protected` **init**(`destination`, `source?`): `void`

Reinitialize

#### Parameters

##### destination

`AudioNode`

##### source?

`AudioNode`

#### Returns

`void`

#### Inherited from

[`Filter`](Filter.html.md).[`init`](Filter.html.md#init)
