# Class: Sound

Sound represents a single piece of loaded media. When playing a sound [IMediaInstance](IMediaInstance.html.md) objects
are created. Properties such a `volume`, `pause`, `mute`, `speed`, etc will have an effect on all instances.

## Properties

### autoPlay

> `readonly` **autoPlay**: `boolean`

true to start playing immediate after load.

#### Default

```ts
false
```

***

### channel?

> `readonly` `optional` **channel?**: [`SoundChannel`](SoundChannel.html.md)

The sound's channel, if it was created with one.

***

### isLoaded

> **isLoaded**: `boolean`

`true` if the buffer is loaded.

#### Default

```ts
false
```

***

### isPlaying

> `readonly` **isPlaying**: `boolean`

`true` while the sound has instances and isn't paused with `pause()` or `paused`.
A paused channel, `pauseAll()` or the page losing focus holds the sound without changing it.
It's `false` once the sound is destroyed.

#### Default

```ts
false
```

***

### media

> **media**: [`IMedia`](IMedia.html.md)

The audio source

***

### options

> `readonly` **options**: [`Options`](Options.html.md)

The constructor options.

***

### preload

> `readonly` **preload**: `boolean`

`true` to immediately start preloading.

#### Default

```ts
false
```

***

### singleInstance

> **singleInstance**: `boolean`

`true` to disallow playing multiple layered instances at once.

#### Default

```ts
false
```

***

### url

> `readonly` **url**: `string`

The file source to load.

## Accessors

### context

#### Get Signature

> **get** **context**(): [`IMediaContext`](IMediaContext.html.md)

Instance of the media context.

##### Returns

[`IMediaContext`](IMediaContext.html.md)

***

### duration

#### Get Signature

> **get** **duration**(): `number`

The duration of the audio in seconds, or `NaN` while it isn't known: before the sound
has loaded, if loading failed, or after `destroy()`. Use `isPlayable` to check for a loaded sound.
With HTML audio the duration can be known as soon as the file's metadata arrives,
shortly before `isPlayable` is `true`.

##### Returns

`number`

***

### filters

#### Get Signature

> **get** **filters**(): [`Filter`](Filter.html.md)[]

Set the filters. Only supported with WebAudio.

##### Returns

[`Filter`](Filter.html.md)[]

#### Set Signature

> **set** **filters**(`filters`): `void`

##### Parameters

###### filters

[`Filter`](Filter.html.md)[]

##### Returns

`void`

***

### instances

#### Get Signature

> **get** **instances**(): [`IMediaInstance`](IMediaInstance.html.md)[]

Gets the list of instances that are currently being played of this sound.

##### Returns

[`IMediaInstance`](IMediaInstance.html.md)[]

***

### isPlayable

#### Get Signature

> **get** **isPlayable**(): `boolean`

If the current sound is playable (loaded).

##### Returns

`boolean`

***

### loop

#### Get Signature

> **get** **loop**(): `boolean`

Gets and sets the looping.

##### Returns

`boolean`

#### Set Signature

> **set** **loop**(`loop`): `void`

##### Parameters

###### loop

`boolean`

##### Returns

`void`

***

### muted

#### Get Signature

> **get** **muted**(): `boolean`

Gets and sets the muted flag.

##### Returns

`boolean`

#### Set Signature

> **set** **muted**(`muted`): `void`

##### Parameters

###### muted

`boolean`

##### Returns

`void`

***

### paused

#### Get Signature

> **get** **paused**(): `boolean`

`true` to pause all the instances of this sound. A sound played while it's paused
starts paused, and plays when it's resumed.

##### Returns

`boolean`

#### Set Signature

> **set** **paused**(`paused`): `void`

##### Parameters

###### paused

`boolean`

##### Returns

`void`

***

### speed

#### Get Signature

> **get** **speed**(): `number`

The playback rate.

##### Returns

`number`

#### Set Signature

> **set** **speed**(`speed`): `void`

##### Parameters

###### speed

`number`

##### Returns

`void`

***

### sprites

#### Get Signature

> **get** **sprites**(): [`SoundSprites`](SoundSprites.html.md)

Get the map of sprites.

##### Returns

[`SoundSprites`](SoundSprites.html.md)

***

### volume

#### Get Signature

> **get** **volume**(): `number`

Gets and sets the volume.

##### Returns

`number`

#### Set Signature

> **set** **volume**(`volume`): `void`

##### Parameters

###### volume

`number`

##### Returns

`void`

## Methods

### addSprites()

#### Call Signature

> **addSprites**(`alias`, `data`): [`SoundSprite`](SoundSprite.html.md)

Add a sound sprite, which is a saved instance of a longer sound.
Similar to an image spritesheet.

##### Parameters

###### alias

`string`

The unique name of the sound sprite.

###### data

[`SoundSpriteData`](SoundSpriteData.html.md)

The start and end times.

##### Returns

[`SoundSprite`](SoundSprite.html.md)

#### Call Signature

> **addSprites**(`data`): [`SoundSprites`](SoundSprites.html.md)

Convenience method to add more than one sprite add a time.

##### Parameters

###### data

[`SoundSpriteDataMap`](SoundSpriteDataMap.html.md)

Map of sounds to add where the key is the alias,
       and the data are configuration options.

##### Returns

[`SoundSprites`](SoundSprites.html.md)

The map of sound sprites added.

***

### autoPlayStart()

> **autoPlayStart**(): [`IMediaInstance`](IMediaInstance.html.md)

Auto play the first instance.

#### Returns

[`IMediaInstance`](IMediaInstance.html.md)

***

### destroy()

> **destroy**(): `void`

Destructor, safer to use `SoundLibrary.remove(alias)` to remove this sound.

#### Returns

`void`

***

### pause()

> **pause**(): `this`

Stops all the instances of this sound from playing.

#### Returns

`this`

***

### play()

#### Call Signature

> **play**(`alias`, `callback?`): [`IMediaInstance`](IMediaInstance.html.md) \| `Promise`\<[`IMediaInstance`](IMediaInstance.html.md)\>

Play a sound sprite, which is a saved instance of a longer sound.
Similar to an image spritesheet.

##### Parameters

###### alias

`string`

The unique name of the sound sprite.

###### callback?

`CompleteCallback`

Callback when completed.

##### Returns

[`IMediaInstance`](IMediaInstance.html.md) \| `Promise`\<[`IMediaInstance`](IMediaInstance.html.md)\>

The sound instance,
       this cannot be reused after it is done playing. Returns a Promise for it if the sound
       has not yet loaded. Each call made before loading starts its own instance once the
       sound has loaded. The promise rejects if loading fails. Returns `null` if there's no
       sprite with that name.

#### Call Signature

> **play**(`source?`, `callback?`): [`IMediaInstance`](IMediaInstance.html.md) \| `Promise`\<[`IMediaInstance`](IMediaInstance.html.md)\>

Plays the sound.

##### Parameters

###### source?

`string` \| [`PlayOptions`](PlayOptions.html.md) \| `CompleteCallback`

Either completed function or play options.

###### callback?

`CompleteCallback`

Callback when completed.

##### Returns

[`IMediaInstance`](IMediaInstance.html.md) \| `Promise`\<[`IMediaInstance`](IMediaInstance.html.md)\>

The sound instance,
       this cannot be reused after it is done playing. Returns a Promise for it if the sound
       has not yet loaded. Each call made before loading starts its own instance once the
       sound has loaded. The promise rejects if loading fails. Returns `null` if there's no
       sprite with that name.

***

### refresh()

> **refresh**(): `void`

Internal only, speed, loop, volume change occured.

#### Returns

`void`

***

### refreshPaused()

> **refreshPaused**(): `void`

Handle changes in paused state. Internal only.

#### Returns

`void`

***

### removeSprites()

> **removeSprites**(`alias?`): `Sound`

Remove a sound sprite.

#### Parameters

##### alias?

`string`

The unique name of the sound sprite, if alias is omitted, removes all sprites.

#### Returns

`Sound`

***

### resume()

> **resume**(): `this`

Resuming all the instances of this sound from playing

#### Returns

`this`

***

### stop()

> **stop**(): `this`

Stops all the instances of this sound from playing.

#### Returns

`this`

***

### from()

> `static` **from**(`source`): `Sound`

Create a new sound instance from source.
The sound isn't added to the library, so `sound.stopAll()`, `sound.removeAll()` and
`sound.isPlaying()` skip it until you call `sound.add('alias', mySound)`. The global
volume, speed, mute, pause and filters still apply.

#### Parameters

##### source

`string` \| `HTMLAudioElement` \| [`Options`](Options.html.md) \| `ArrayBuffer` \| `AudioBuffer` \| `string`[]

Either the path or url to the source file.
       or the object of options to use.

#### Returns

`Sound`

Created sound instance.
