# Interface: PlayOptions

Options used for sound playback.

## Properties

### complete?

> `optional` **complete?**: `CompleteCallback` \| `null`

When completed. Replaces the sound's own `complete`.

***

### end?

> `optional` **end?**: `number` \| `null`

End time in seconds.

***

### filters?

> `optional` **filters?**: [`Filter`](Filter.html.md)[]

Filters that apply to play.
Only supported with WebAudio.

***

### loaded?

> `optional` **loaded?**: `LoadedCallback` \| `null`

If the sound has not loaded yet, called when it has, with the instance this call started.
Not called if loading fails; the promise from `play()` rejects instead.

***

### loop?

> `optional` **loop?**: `boolean`

`true` to loop this play. `false` doesn't stop a looping sound from looping.

#### Default

```ts
false
```

***

### muted?

> `optional` **muted?**: `boolean`

If sound instance is muted by default.

#### Default

```ts
false
```

***

### singleInstance?

> `optional` **singleInstance?**: `boolean`

Setting `true` will stop any playing instances. This is the same as
the singleInstance property on Sound, but is play-specific.

***

### speed?

> `optional` **speed?**: `number`

The instance speed, where 1 is 100%. The sound and global speeds multiply it.
Defaults to 1, or to the sprite's speed when playing a sprite, which this overrides.

***

### sprite?

> `optional` **sprite?**: `string` \| `null`

The sprite to play.

***

### start?

> `optional` **start?**: `number`

Start time offset in seconds.

#### Default

```ts
0
```

***

### volume?

> `optional` **volume?**: `number`

The instance volume, where 1 is 100%. The sound, channel and global volumes multiply it.

#### Default

```ts
1
```
