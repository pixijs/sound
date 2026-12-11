# Class: EqualizerFilter

Filter for adding equalizer bands.

## Extends

- [`Filter`](Filter.html.md)

## Constructors

### Constructor

> **new EqualizerFilter**(`f32?`, `f64?`, `f125?`, `f250?`, `f500?`, `f1k?`, `f2k?`, `f4k?`, `f8k?`, `f16k?`): `EqualizerFilter`

#### Parameters

##### f32?

`number` = `0`

Default gain for 32 Hz

##### f64?

`number` = `0`

Default gain for 64 Hz

##### f125?

`number` = `0`

Default gain for 125 Hz

##### f250?

`number` = `0`

Default gain for 250 Hz

##### f500?

`number` = `0`

Default gain for 500 Hz

##### f1k?

`number` = `0`

Default gain for 1000 Hz

##### f2k?

`number` = `0`

Default gain for 2000 Hz

##### f4k?

`number` = `0`

Default gain for 4000 Hz

##### f8k?

`number` = `0`

Default gain for 8000 Hz

##### f16k?

`number` = `0`

Default gain for 16000 Hz

#### Returns

`EqualizerFilter`

#### Overrides

[`Filter`](Filter.html.md).[`constructor`](Filter.html.md#constructor)

## Properties

### bands

> `readonly` **bands**: `BiquadFilterNode`[]

The list of bands

***

### bandsMap

> `readonly` **bandsMap**: `Record`\<`number`, `BiquadFilterNode`\>

The map of bands to frequency

***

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

***

### F125

> `readonly` `static` **F125**: `number` = `125`

Band at 125 Hz

***

### F16K

> `readonly` `static` **F16K**: `number` = `16000`

Band at 16000 Hz

***

### F1K

> `readonly` `static` **F1K**: `number` = `1000`

Band at 1000 Hz

***

### F250

> `readonly` `static` **F250**: `number` = `250`

Band at 250 Hz

***

### F2K

> `readonly` `static` **F2K**: `number` = `2000`

Band at 2000 Hz

***

### F32

> `readonly` `static` **F32**: `number` = `32`

Band at 32 Hz

***

### F4K

> `readonly` `static` **F4K**: `number` = `4000`

Band at 4000 Hz

***

### F500

> `readonly` `static` **F500**: `number` = `500`

Band at 500 Hz

***

### F64

> `readonly` `static` **F64**: `number` = `64`

Band at 64 Hz

***

### F8K

> `readonly` `static` **F8K**: `number` = `8000`

Band at 8000 Hz

## Accessors

### f125

#### Get Signature

> **get** **f125**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **f125**(`value`): `void`

Gain at 125 Hz frequencey.

##### Default

```ts
0
```

##### Parameters

###### value

`number`

##### Returns

`void`

***

### f16k

#### Get Signature

> **get** **f16k**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **f16k**(`value`): `void`

Gain at 16 KHz frequencey.

##### Default

```ts
0
```

##### Parameters

###### value

`number`

##### Returns

`void`

***

### f1k

#### Get Signature

> **get** **f1k**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **f1k**(`value`): `void`

Gain at 1 KHz frequencey.

##### Default

```ts
0
```

##### Parameters

###### value

`number`

##### Returns

`void`

***

### f250

#### Get Signature

> **get** **f250**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **f250**(`value`): `void`

Gain at 250 Hz frequencey.

##### Default

```ts
0
```

##### Parameters

###### value

`number`

##### Returns

`void`

***

### f2k

#### Get Signature

> **get** **f2k**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **f2k**(`value`): `void`

Gain at 2 KHz frequencey.

##### Default

```ts
0
```

##### Parameters

###### value

`number`

##### Returns

`void`

***

### f32

#### Get Signature

> **get** **f32**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **f32**(`value`): `void`

Gain at 32 Hz frequencey.

##### Default

```ts
0
```

##### Parameters

###### value

`number`

##### Returns

`void`

***

### f4k

#### Get Signature

> **get** **f4k**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **f4k**(`value`): `void`

Gain at 4 KHz frequencey.

##### Default

```ts
0
```

##### Parameters

###### value

`number`

##### Returns

`void`

***

### f500

#### Get Signature

> **get** **f500**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **f500**(`value`): `void`

Gain at 500 Hz frequencey.

##### Default

```ts
0
```

##### Parameters

###### value

`number`

##### Returns

`void`

***

### f64

#### Get Signature

> **get** **f64**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **f64**(`value`): `void`

Gain at 64 Hz frequencey.

##### Default

```ts
0
```

##### Parameters

###### value

`number`

##### Returns

`void`

***

### f8k

#### Get Signature

> **get** **f8k**(): `number`

##### Returns

`number`

#### Set Signature

> **set** **f8k**(`value`): `void`

Gain at 8 KHz frequencey.

##### Default

```ts
0
```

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

### getGain()

> **getGain**(`frequency`): `number`

Get gain amount on a specific frequency.

#### Parameters

##### frequency

`number`

#### Returns

`number`

The amount of gain set.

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

***

### reset()

> **reset**(): `void`

Reset all frequency bands to have gain of 0

#### Returns

`void`

***

### setGain()

> **setGain**(`frequency`, `gain?`): `void`

Set gain on a specific frequency.

#### Parameters

##### frequency

`number`

The frequency, see EqualizerFilter.F* for bands

##### gain?

`number` = `0`

Recommended -40 to 40.

#### Returns

`void`
