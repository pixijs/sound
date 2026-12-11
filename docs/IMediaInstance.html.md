# Interface: IMediaInstance

Interface for single instance return by a Sound play call. This can either
be a WebAudio or HTMLAudio instance.

Listen to its events with `on()` or `once()`:

| Event | Arguments | Description |
|---|---|---|
| `start` | | The sound starts playing. |
| `progress` | `progress: number`, `duration: number` | Progress from 0 to 1, and the audio's length in seconds. |
| `pause` | `paused: boolean` | The sound is paused or resumed. |
| `paused` | | The sound is paused. |
| `resumed` | | The sound is resumed. |
| `stop` | | The sound is stopped. Don't use the instance after this. |
| `end` | | The sound finishes playing. |

## Properties

### id

> `readonly` **id**: `number`

Auto-incrementing ID for the instance.

***

### loop

> **loop**: `boolean`

If the current instance is set to loop

***

### muted

> **muted**: `boolean`

Set the muted state of the instance

***

### paused

> **paused**: `boolean`

If the instance is paused, if the sound or global context
is paused, this could still be false.

***

### progress

> `readonly` **progress**: `number`

Current progress of the sound from 0 to 1

***

### speed

> **speed**: `number`

Current speed of the instance. This is not the actual speed
since it takes into account the global context and the sound volume.

***

### volume

> **volume**: `number`

Current volume of the instance. This is not the actual volume
since it takes into account the global context and the sound volume.

## Methods

### destroy()

> **destroy**(): `void`

#### Returns

`void`

***

### init()

> **init**(`parent`): `void`

#### Parameters

##### parent

[`IMedia`](IMedia.html.md)

#### Returns

`void`

***

### off()

> **off**(`event`, `fn?`, `context?`, `once?`): `this`

#### Parameters

##### event

`"pause"` \| `"progress"` \| `"resumed"` \| `"paused"` \| `"start"` \| `"end"` \| `"stop"`

##### fn?

(...`args`) => `void`

##### context?

`any`

##### once?

`boolean`

#### Returns

`this`

***

### on()

#### Call Signature

> **on**(`event`, `fn`, `context?`): `this`

##### Parameters

###### event

`"pause"`

###### fn

(`paused`) => `void`

###### context?

`any`

##### Returns

`this`

#### Call Signature

> **on**(`event`, `fn`, `context?`): `this`

##### Parameters

###### event

`"progress"`

###### fn

(`progress`, `duration`) => `void`

###### context?

`any`

##### Returns

`this`

#### Call Signature

> **on**(`event`, `fn`, `context?`): `this`

##### Parameters

###### event

`"resumed"` \| `"paused"` \| `"start"` \| `"end"` \| `"stop"`

###### fn

() => `void`

###### context?

`any`

##### Returns

`this`

***

### once()

#### Call Signature

> **once**(`event`, `fn`, `context?`): `this`

##### Parameters

###### event

`"pause"`

###### fn

(`paused`) => `void`

###### context?

`any`

##### Returns

`this`

#### Call Signature

> **once**(`event`, `fn`, `context?`): `this`

##### Parameters

###### event

`"progress"`

###### fn

(`progress`, `duration`) => `void`

###### context?

`any`

##### Returns

`this`

#### Call Signature

> **once**(`event`, `fn`, `context?`): `this`

##### Parameters

###### event

`"resumed"` \| `"paused"` \| `"start"` \| `"end"` \| `"stop"`

###### fn

() => `void`

###### context?

`any`

##### Returns

`this`

***

### play()

> **play**(`options`): `void`

#### Parameters

##### options

[`PlayOptions`](PlayOptions.html.md)

#### Returns

`void`

***

### refresh()

> **refresh**(): `void`

#### Returns

`void`

***

### refreshPaused()

> **refreshPaused**(): `void`

#### Returns

`void`

***

### set()

> **set**(`name`, `value`): `this`

Fired when the sound when progress updates.

#### Parameters

##### name

`"paused"` \| `"speed"` \| `"volume"` \| `"muted"` \| `"loop"`

Name of property.

##### value

`number` \| `boolean`

The total number of seconds of audio

#### Returns

`this`

#### Example

```ts
import { sound } from '@pixi/sound';
sound.play('foo')
  .set('volume', 0.5)
  .set('speed', 0.8);
```

***

### stop()

> **stop**(): `void`

Stop the current instance from playing.

#### Returns

`void`

***

### toString()

> **toString**(): `string`

#### Returns

`string`
