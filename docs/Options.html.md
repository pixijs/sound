# Interface: Options

Options to use for creating sounds.

## Properties

### autoPlay?

> `optional` **autoPlay?**: `boolean`

`true` to start playing as soon as the sound has loaded.

#### Default

```ts
false
```

***

### channel?

> `optional` **channel?**: `string`

Name of the channel the sound belongs to. See [SoundLibrary#channel](SoundLibrary.html.md#channel). Can't be changed later.
An empty name means no channel.

***

### complete?

> `optional` **complete?**: `CompleteCallback` \| `null`

Called when a play ends, unless that play has its own `complete`.

***

### loaded?

> `optional` **loaded?**: `LoadedCallback` \| `null`

Call when finished loading, which `preload`, `autoPlay` or `play()` starts.
Called once with an error if loading or decoding fails.
With WebAudio the error message names the file and the original error is in `cause`.
If no callback is given, the error is logged to the console instead.
Called once, even if `play()` is called while the sound is still loading.

***

### loop?

> `optional` **loop?**: `boolean`

Initial loop value, `true` is loop infinitely

#### Default

```ts
false
```

***

### preload?

> `optional` **preload?**: `boolean`

`true` to immediately start preloading if loading from `url`. Calling `play()` while
it is still loading waits for this load; it does not start another.

***

### singleInstance?

> `optional` **singleInstance?**: `boolean`

`true` to disallow playing multiple layered instances at once.

#### Default

```ts
false
```

***

### source?

> `optional` **source?**: `HTMLAudioElement` \| `ArrayBuffer` \| `AudioBuffer` \| `null`

If sound is already preloaded, available.

***

### speed?

> `optional` **speed?**: `number`

The playback rate where 1 is 100% speed.

#### Default

```ts
1
```

***

### sprites?

> `optional` **sprites?**: `Record`\<`string`, [`SoundSpriteData`](SoundSpriteData.html.md)\>

The map of sprite data. Where a sprite is an object
with a `start` and `end`, which are the times in seconds. Optionally, can include
a `speed` amount where 1 is 100% speed.

***

### streaming?

> `optional` **streaming?**: `boolean`

`true` to start playing while the file downloads, for long sounds such as music. It plays
through an `<audio>` element connected to WebAudio, instead of downloading and decoding the
whole file first, so it counts as loaded once the browser can play it through.
Volume, mute, speed, loop, pause, sound and channel filters and `filtersAll` still apply.
It plays one instance at a time (`play()` restarts it), plays to the end of the file
(`end` and play `filters` are ignored, so a sprite plays from its start to the end of the file),
and limits speed to 0.0625–16 (Firefox is silent outside 0.125–8). `start` needs a server that
supports range requests, and a file on another origin needs CORS headers. It needs a `url` or
an `<audio>` `source`: an `ArrayBuffer` or `AudioBuffer` `source` is played as usual, with a
warning. No effect with `useLegacy`.

#### Default

```ts
false
```

***

### url?

> `optional` **url?**: `string` \| `string`[] \| `null`

The source of the file being loaded

***

### volume?

> `optional` **volume?**: `number`

The amount of volume 1 = 100%.

#### Default

```ts
1
```
