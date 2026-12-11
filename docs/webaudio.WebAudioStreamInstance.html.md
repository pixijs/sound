# Class: WebAudioStreamInstance

A single play of a streaming sound, which handles the `<audio>` element.

## Extends

- `EventEmitter`

## Implements

- [`IMediaInstance`](IMediaInstance.html.md)

## Constructors

### Constructor

> **new WebAudioStreamInstance**(`media`): `WebAudioStreamInstance`

#### Parameters

##### media

[`WebAudioStreamMedia`](webaudio.WebAudioStreamMedia.html.md)

#### Returns

`WebAudioStreamInstance`

#### Overrides

`EventEmitter.constructor`

## Properties

### id

> `readonly` **id**: `number`

The current unique ID for this instance.

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`id`](IMediaInstance.html.md#id)

## Accessors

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

The instance speed. The element plays at the product of the instance, sound and global speeds,
limited to 0.0625–16.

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

Initialises the instance.

#### Parameters

##### media

[`WebAudioStreamMedia`](webaudio.WebAudioStreamMedia.html.md)

#### Returns

`void`

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`init`](IMediaInstance.html.md#init)

***

### play()

> **play**(`options`): `void`

Plays the sound. `end` and play filters are ignored, so a sprite plays from its start to the end of the file.

#### Parameters

##### options

[`PlayOptions`](PlayOptions.html.md)

Play options.

#### Returns

`void`

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`play`](IMediaInstance.html.md#play)

***

### refresh()

> **refresh**(): `void`

Refresh loop, volume and speed based on changes to parent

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

Name of the property to set.

##### value

`number` \| `boolean`

Value to set property to.

#### Returns

`this`

#### Implementation of

[`IMediaInstance`](IMediaInstance.html.md).[`set`](IMediaInstance.html.md#set)

***

### stop()

> **stop**(): `void`

Stops the instance, don't use after this.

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
