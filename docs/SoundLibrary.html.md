# Class: SoundLibrary

Manages the playback of sounds. This is the main class for PixiJS Sound. Only the
exported `sound` instance is supported: sounds and filters always use the audio context
of `sound`, so a second `SoundLibrary` isn't independent of it. If you're using the
browser-based bundled this is `PIXI.sound`. Otherwise, you can do this:

## Example

```ts
import { sound } from '@pixi/sound';

// sound is an instance of SoundLibrary
sound.add('my-sound', 'path/to/file.mp3');
sound.play('my-sound');
```

## Constructors

### Constructor

> **new SoundLibrary**(): `SoundLibrary`

#### Returns

`SoundLibrary`

## Accessors

### context

#### Get Signature

> **get** **context**(): [`IMediaContext`](IMediaContext.html.md)

The global context to use.

##### Returns

[`IMediaContext`](IMediaContext.html.md)

***

### disableAutoPause

#### Get Signature

> **get** **disableAutoPause**(): `boolean`

This disables auto-pause all playback when the window blurs (WebAudio only).
This is helpful to keep from playing sounds when the user switches tabs.
The output fades out first, so sounds pause a little over a tenth of a second after the blur.
However, if you're running content within an iframe, this may be undesirable
and you should disable (set to `true`) this behavior.
Turning it on while a blur has paused the sounds lets them resume on the next focus.
When WebAudio isn't supported, nothing auto-pauses, so it reads `true` and setting it does nothing.

##### Default

```ts
false
```

##### Returns

`boolean`

#### Set Signature

> **set** **disableAutoPause**(`autoPause`): `void`

##### Parameters

###### autoPause

`boolean`

##### Returns

`void`

***

### filtersAll

#### Get Signature

> **get** **filtersAll**(): [`Filter`](Filter.html.md)[]

Apply filters to all sounds. Can be useful
for setting global planning or global effects.
**Only supported with WebAudio.**

##### Example

```ts
import { sound, filters } from '@pixi/sound';
// Adds a filter to pan all output left
sound.filtersAll = [
    new filters.StereoFilter(-1)
];
```

##### Returns

[`Filter`](Filter.html.md)[]

#### Set Signature

> **set** **filtersAll**(`filtersAll`): `void`

##### Parameters

###### filtersAll

[`Filter`](Filter.html.md)[]

##### Returns

`void`

***

### speedAll

#### Get Signature

> **get** **speedAll**(): `number`

Set the global speed for all sounds. To set per-sound speed see [SoundLibrary#speed](#speed).

##### Returns

`number`

#### Set Signature

> **set** **speedAll**(`speed`): `void`

##### Parameters

###### speed

`number`

##### Returns

`void`

***

### supported

#### Get Signature

> **get** **supported**(): `boolean`

`true` if WebAudio is supported on the current browser.

##### Returns

`boolean`

***

### useLegacy

#### Get Signature

> **get** **useLegacy**(): `boolean`

Do not use WebAudio, force the use of legacy. This **must** be called before loading any files.

##### Returns

`boolean`

#### Set Signature

> **set** **useLegacy**(`legacy`): `void`

##### Parameters

###### legacy

`boolean`

##### Returns

`void`

***

### volumeAll

#### Get Signature

> **get** **volumeAll**(): `number`

Set the global volume for all sounds. To set per-sound volume see [SoundLibrary#volume](#volume).

##### Returns

`number`

#### Set Signature

> **set** **volumeAll**(`volume`): `void`

##### Parameters

###### volume

`number`

##### Returns

`void`

## Methods

### add()

#### Call Signature

> **add**(`alias`, `options`): [`Sound`](Sound.html.md)

Adds a new sound by alias, or registers an existing one.

##### Parameters

###### alias

`string`

The sound alias reference.

###### options

`string` \| [`Sound`](Sound.html.md) \| `HTMLAudioElement` \| [`Options`](Options.html.md) \| `ArrayBuffer` \| `AudioBuffer`

Either the path or url to the source file, the object of options to use,
       or an existing sound.

##### Returns

[`Sound`](Sound.html.md)

Instance of the Sound object.

#### Call Signature

> **add**(`map`, `globalOptions?`): [`SoundMap`](SoundMap.html.md)

Adds multiple sounds at once.

##### Parameters

###### map

[`SoundSourceMap`](SoundSourceMap.html.md)

Map of sounds to add, the key is the alias, the value is the
       `string`, `ArrayBuffer`, `AudioBuffer`, `HTMLAudioElement` or the list of options
       (see [Options](Options.html.md) for full options).

###### globalOptions?

[`Options`](Options.html.md)

Options applied to every sound in the map. These override
       a sound's own options with the same key.

##### Returns

[`SoundMap`](SoundMap.html.md)

Instance to the Sound object.

***

### channel()

> **channel**(`name`): [`SoundChannel`](SoundChannel.html.md)

Get a channel by name, creating it the first time the name is used.

#### Parameters

##### name

`string`

Name of the channel, as given in a sound's `channel` option.

#### Returns

[`SoundChannel`](SoundChannel.html.md)

#### Example

```ts
import { sound } from '@pixi/sound';
sound.add('theme', { url: 'theme.mp3', channel: 'music' });
sound.channel('music').volume = 0.5;
```

***

### close()

> **close**(): `this`

Closes the sound library. This will release/destroy
the AudioContext(s). Sounds that aren't in the library are paused, and can
still be stopped or destroyed. Playing them again isn't supported, even after
`init()`: create them again. Can be used safely if you want to
initialize the sound library later. Use `init` method.

#### Returns

`this`

***

### duration()

> **duration**(`alias`): `number`

Get the length of a sound in seconds.

#### Parameters

##### alias

`string`

The sound alias reference.

#### Returns

`number`

The duration in seconds, or `NaN` if the sound hasn't loaded yet, failed to load, or
        there's no sound with that alias.

***

### exists()

> **exists**(`alias`, `assert?`): `boolean`

Checks if a sound by alias exists.

#### Parameters

##### alias

`string`

Check for alias.

##### assert?

`boolean` = `false`

Whether enable console.assert.

#### Returns

`boolean`

true if the sound exists.

***

### find()

> **find**(`alias`): [`Sound`](Sound.html.md)

Find a sound by alias.

#### Parameters

##### alias

`string`

The sound alias reference.

#### Returns

[`Sound`](Sound.html.md)

Sound object.

***

### init()

> **init**(): `this`

Re-initialize the sound library, this will
recreate the AudioContext. If there's a hardware-failure
call `close` and then `init`.

#### Returns

`this`

Sound instance

***

### isPlaying()

> **isPlaying**(): `boolean`

Convenience function to check to see if any sound in the library is playing.

#### Returns

`boolean`

`true` if any sound is currently playing.

***

### muteAll()

> **muteAll**(): `this`

Mutes all playing sounds.

#### Returns

`this`

Instance for chaining.

***

### pause()

> **pause**(`alias`): [`Sound`](Sound.html.md)

Pauses a sound.

#### Parameters

##### alias

`string`

The sound alias reference.

#### Returns

[`Sound`](Sound.html.md)

Sound object, or `undefined` if there's no sound with that alias.

***

### pauseAll()

> **pauseAll**(): `this`

Pauses any playing sounds. A sound played while paused starts on `resumeAll()`.

#### Returns

`this`

Instance for chaining.

***

### play()

> **play**(`alias`, `options?`): [`IMediaInstance`](IMediaInstance.html.md) \| `Promise`\<[`IMediaInstance`](IMediaInstance.html.md)\>

Plays a sound.

#### Parameters

##### alias

`string`

The sound alias reference.

##### options?

`string` \| [`PlayOptions`](PlayOptions.html.md) \| `CompleteCallback`

The options, a callback when done, or the alias of the sprite to play.

#### Returns

[`IMediaInstance`](IMediaInstance.html.md) \| `Promise`\<[`IMediaInstance`](IMediaInstance.html.md)\>

The sound instance,
       this cannot be reused after it is done playing. Returns a Promise if the sound
       has not yet loaded. Returns `null` if there's no sound with that alias or no sprite
       with that name.

***

### remove()

> **remove**(`alias`): `this`

Removes a sound and all aliases referencing it.

#### Parameters

##### alias

`string`

The sound alias reference.

#### Returns

`this`

Instance for chaining.

***

### removeAll()

> **removeAll**(): `this`

Stops and removes all sounds in the library. They cannot be used after this.

#### Returns

`this`

Instance for chaining.

***

### resume()

> **resume**(`alias`): [`Sound`](Sound.html.md)

Resumes a sound.

#### Parameters

##### alias

`string`

The sound alias reference.

#### Returns

[`Sound`](Sound.html.md)

Sound object, or `undefined` if there's no sound with that alias.

***

### resumeAll()

> **resumeAll**(): `this`

Resumes any sounds.

#### Returns

`this`

Instance for chaining.

***

### speed()

> **speed**(`alias`, `speed?`): `number`

Get or set the speed for a sound.

#### Parameters

##### alias

`string`

The sound alias reference.

##### speed?

`number`

Optional current speed to set.

#### Returns

`number`

The current speed, or `NaN` if there's no sound with that alias.

***

### stop()

> **stop**(`alias`): [`Sound`](Sound.html.md)

Stops a sound.

#### Parameters

##### alias

`string`

The sound alias reference.

#### Returns

[`Sound`](Sound.html.md)

Sound object, or `undefined` if there's no sound with that alias.

***

### stopAll()

> **stopAll**(): `this`

Stops all sounds in the library (see [Sound.from](Sound.html.md#from)).

#### Returns

`this`

Instance for chaining.

***

### toggleMuteAll()

> **toggleMuteAll**(): `boolean`

Toggle muted property for all sounds.

#### Returns

`boolean`

`true` if all sounds are muted.

***

### togglePauseAll()

> **togglePauseAll**(): `boolean`

Toggle paused property for all sounds.

#### Returns

`boolean`

`true` if all sounds are paused.

***

### unmuteAll()

> **unmuteAll**(): `this`

Unmutes all playing sounds.

#### Returns

`this`

Instance for chaining.

***

### volume()

> **volume**(`alias`, `volume?`): `number`

Get or set the volume for a sound.

#### Parameters

##### alias

`string`

The sound alias reference.

##### volume?

`number`

Optional current volume to set.

#### Returns

`number`

The current volume, or `NaN` if there's no sound with that alias.
