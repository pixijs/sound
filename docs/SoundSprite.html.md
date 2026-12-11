# Class: SoundSprite

Object that represents a single Sound's sprite. To add sound sprites
use the [Sound#addSprites](Sound.html.md#addsprites) method.

## Example

```ts
import { sound } from '@pixi/sound';
sound.add('alias', {
  url: 'path/to/file.ogg',
  preload: true,
  sprites: {
    blast: { start: 0, end: 0.2 },
    boom: { start: 0.3, end: 0.5 },
  },
  loaded() {
    sound.play('alias', 'blast');
  }
});
```

## Constructors

### Constructor

> **new SoundSprite**(`parent`, `options`): `SoundSprite`

#### Parameters

##### parent

[`Sound`](Sound.html.md)

The parent sound

##### options

[`SoundSpriteData`](SoundSpriteData.html.md)

Data associated with object.

#### Returns

`SoundSprite`

## Properties

### duration

> `readonly` **duration**: `number`

The duration of the sound in seconds.

***

### end

> `readonly` **end**: `number`

The ending location in seconds

***

### loop

> `readonly` **loop**: `boolean`

Whether to loop the sound sprite.

***

### parent

> `readonly` **parent**: [`Sound`](Sound.html.md)

The reference sound

***

### speed

> `readonly` **speed**: `number`

Default instance speed for this sprite, where 1 is 100%.
The parent sound's speed multiplies it.

***

### start

> `readonly` **start**: `number`

The starting location in seconds.

## Methods

### destroy()

> **destroy**(): `void`

Destroy and don't use after this

#### Returns

`void`

***

### play()

> **play**(`complete?`): [`IMediaInstance`](IMediaInstance.html.md) \| `Promise`\<[`IMediaInstance`](IMediaInstance.html.md)\>

Play the sound sprite.

#### Parameters

##### complete?

`CompleteCallback`

Function call when complete

#### Returns

[`IMediaInstance`](IMediaInstance.html.md) \| `Promise`\<[`IMediaInstance`](IMediaInstance.html.md)\>

Sound instance being played.
