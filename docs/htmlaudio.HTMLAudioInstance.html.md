# Class: HTMLAudioInstance

Instance which wraps the `<audio>` element playback.

## Extends

- `EventEmitter`

## Implements

- [`IMediaInstance`](IMediaInstance.html.md)

## Constructors

### Constructor

> **new HTMLAudioInstance**(`parent`): `HTMLAudioInstance`

#### Parameters

##### parent

[`HTMLAudioMedia`](htmlaudio.HTMLAudioMedia.html.md)

Parent element

#### Returns

`HTMLAudioInstance`

#### Overrides

`EventEmitter.constructor`

## Properties

### id

> `readonly` **id**: `number`

The current unique ID for this instance.

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`id`](IMediaInstance.html.md#id)

***

### PADDING

> `readonly` `static` **PADDING**: `number` = `0.1`

Extra padding, in seconds, to deal with low-latecy of HTMLAudio.

## Accessors

### filters

#### Get Signature

> **get** **filters**(): [`Filter`](Filter.html.md)[]

HTML Audio does not support filters, this is non-functional API.

##### Returns

[`Filter`](Filter.html.md)[]

#### Set Signature

> **set** **filters**(`_filters`): `void`

##### Parameters

###### \_filters

[`Filter`](Filter.html.md)[]

##### Returns

`void`

***

### loop

#### Get Signature

> **get** **loop**(): `boolean`

If the sound instance should loop playback

##### Returns

`boolean`

#### Set Signature

> **set** **loop**(`loop`): `void`

If the current instance is set to loop

##### Parameters

###### loop

`boolean`

##### Returns

`void`

If the current instance is set to loop

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`loop`](IMediaInstance.html.md#loop)

***

### muted

#### Get Signature

> **get** **muted**(): `boolean`

`true` if the sound is muted

##### Returns

`boolean`

#### Set Signature

> **set** **muted**(`muted`): `void`

Set the muted state of the instance

##### Parameters

###### muted

`boolean`

##### Returns

`void`

Set the muted state of the instance

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`muted`](IMediaInstance.html.md#muted)

***

### paused

#### Get Signature

> **get** **paused**(): `boolean`

Pauses the sound.

##### Returns

`boolean`

#### Set Signature

> **set** **paused**(`paused`): `void`

If the instance is paused, if the sound or global context
is paused, this could still be false.

##### Parameters

###### paused

`boolean`

##### Returns

`void`

If the instance is paused, if the sound or global context
is paused, this could still be false.

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`paused`](IMediaInstance.html.md#paused)

***

### progress

#### Get Signature

> **get** **progress**(): `number`

The current playback progress from 0 to 1.

##### Returns

`number`

Current progress of the sound from 0 to 1

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`progress`](IMediaInstance.html.md#progress)

***

### speed

#### Get Signature

> **get** **speed**(): `number`

Set the instance speed from 0 to 1

##### Returns

`number`

#### Set Signature

> **set** **speed**(`speed`): `void`

Current speed of the instance. This is not the actual speed
since it takes into account the global context and the sound volume.

##### Parameters

###### speed

`number`

##### Returns

`void`

Current speed of the instance. This is not the actual speed
since it takes into account the global context and the sound volume.

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`speed`](IMediaInstance.html.md#speed)

***

### volume

#### Get Signature

> **get** **volume**(): `number`

Get the set the volume for this instance from 0 to 1

##### Returns

`number`

#### Set Signature

> **set** **volume**(`volume`): `void`

Current volume of the instance. This is not the actual volume
since it takes into account the global context and the sound volume.

##### Parameters

###### volume

`number`

##### Returns

`void`

Current volume of the instance. This is not the actual volume
since it takes into account the global context and the sound volume.

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`volume`](IMediaInstance.html.md#volume)

## Methods

### destroy()

> **destroy**(): `void`

Don't use after this.

#### Returns

`void`

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`destroy`](IMediaInstance.html.md#destroy)

***

### init()

> **init**(`media`): `void`

Initialize the instance.

#### Parameters

##### media

[`HTMLAudioMedia`](htmlaudio.HTMLAudioMedia.html.md)

Same as constructor

#### Returns

`void`

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`init`](IMediaInstance.html.md#init)

***

### play()

> **play**(`options`): `void`

Start playing the sound/

#### Parameters

##### options

[`PlayOptions`](PlayOptions.html.md)

#### Returns

`void`

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`play`](IMediaInstance.html.md#play)

***

### refresh()

> **refresh**(): `void`

Call whenever the loop, speed or volume changes

#### Returns

`void`

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`refresh`](IMediaInstance.html.md#refresh)

***

### refreshPaused()

> **refreshPaused**(): `void`

Handle changes in paused state, from the instance, sound, channel or global

#### Returns

`void`

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`refreshPaused`](IMediaInstance.html.md#refreshpaused)

***

### set()

> **set**(`name`, `value`): `this`

Set a property by name, this makes it easy to chain values

#### Parameters

##### name

`"paused"` \| `"speed"` \| `"volume"` \| `"muted"` \| `"loop"`

Name of the property to set

##### value

`number` \| `boolean`

Value to set property to

#### Returns

`this`

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`set`](IMediaInstance.html.md#set)

***

### stop()

> **stop**(): `void`

Stop the sound playing

#### Returns

`void`

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`stop`](IMediaInstance.html.md#stop)

***

### toString()

> **toString**(): `string`

To string method for instance.

#### Returns

`string`

The string representation of instance.

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`toString`](IMediaInstance.html.md#tostring)
