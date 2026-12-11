# Class: StereoFilter

Filter for adding Stereo panning.

## Extends

- [`Filter`](Filter.html.md)

## Constructors

### Constructor

> **new StereoFilter**(`pan?`): `StereoFilter`

#### Parameters

##### pan?

`number` = `0`

The amount of panning, -1 is left, 1 is right, 0 is centered.

#### Returns

`StereoFilter`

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

### pan

#### Get Signature

> **get** **pan**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **pan**(`value`): `void`

Set the amount of panning, where -1 is left, 1 is right, and 0 is centered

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
