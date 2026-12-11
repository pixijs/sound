# Class: ReverbFilter

Filter for adding reverb. Refactored from
https://github.com/web-audio-components/simple-reverb/

## Extends

- [`Filter`](Filter.html.md)

## Constructors

### Constructor

> **new ReverbFilter**(`seconds?`, `decay?`, `reverse?`): `ReverbFilter`

#### Parameters

##### seconds?

`number` = `3`

Seconds for reverb

##### decay?

`number` = `2`

The decay length

##### reverse?

`boolean` = `false`

Reverse reverb

#### Returns

`ReverbFilter`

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

### decay

#### Get Signature

> **get** **decay**(): `number`

Decay value from 0 to 100

##### Default

```ts
2
```

##### Returns

`number`

#### Set Signature

> **set** **decay**(`decay`): `void`

##### Parameters

###### decay

`number`

##### Returns

`void`

***

### reverse

#### Get Signature

> **get** **reverse**(): `boolean`

Reverse value from 0 to 1

##### Default

```ts
false
```

##### Returns

`boolean`

#### Set Signature

> **set** **reverse**(`reverse`): `void`

##### Parameters

###### reverse

`boolean`

##### Returns

`void`

***

### seconds

#### Get Signature

> **get** **seconds**(): `number`

Length of reverb in seconds from 1 to 50

##### Default

```ts
3
```

##### Returns

`number`

#### Set Signature

> **set** **seconds**(`seconds`): `void`

##### Parameters

###### seconds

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

#### Inherited from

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
