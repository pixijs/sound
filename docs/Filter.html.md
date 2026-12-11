# Class: Filter

Base class for all filters. Wraps any WebAudio `AudioNode`, or a chain of them,
so it can be used in `Sound.filters`, `PlayOptions.filters` or `sound.filtersAll`.
Wrap a node directly, or extend this class for a reusable filter.
**Only supported with WebAudio.**

## Example

```ts
import { filters, sound } from '@pixi/sound';
const { audioContext } = sound.context;

// Wrap a single node
const lowpass = audioContext.createBiquadFilter();
lowpass.frequency.value = 800;
sound.find('music').filters = [new filters.Filter(lowpass)];

// Wrap a chain: pass the first node (input) and the last node (output)
const highpass = audioContext.createBiquadFilter();
const gain = audioContext.createGain();
highpass.type = 'highpass';
highpass.connect(gain);
sound.play('music', { filters: [new filters.Filter(highpass, gain)] });
```

## Extended by

- [`DistortionFilter`](filters.DistortionFilter.html.md)
- [`EqualizerFilter`](filters.EqualizerFilter.html.md)
- [`MonoFilter`](filters.MonoFilter.html.md)
- [`ReverbFilter`](filters.ReverbFilter.html.md)
- [`StereoFilter`](filters.StereoFilter.html.md)
- [`StreamFilter`](filters.StreamFilter.html.md)
- [`TelephoneFilter`](filters.TelephoneFilter.html.md)

## Constructors

### Constructor

> **new Filter**(`destination`, `source?`): `Filter`

#### Parameters

##### destination

`AudioNode`

The audio node to use as the destination for the input AudioNode

##### source?

`AudioNode`

Optional output node, defaults to destination node. This is useful
       when creating filters which contains multiple AudioNode elements chained together.

#### Returns

`Filter`

## Properties

### destination

> **destination**: `AudioNode`

The input node, which the previous filter connects to.

***

### source

> **source**: `AudioNode`

The output node, which connects to the next filter.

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

***

### destroy()

> **destroy**(): `void`

Destroy the filter and don't use after this.

#### Returns

`void`

***

### disconnect()

> **disconnect**(): `void`

Completely disconnect filter from destination and source nodes.

#### Returns

`void`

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
