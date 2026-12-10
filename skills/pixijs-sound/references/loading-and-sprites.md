# Loading and sprites

## With Assets

Use this in a PixiJS app, so sounds load with the textures and count towards the same progress bar. Importing `@pixi/sound` registers the loader.

```ts
import { sound, type Sound } from '@pixi/sound';
import { Assets } from 'pixi.js';

Assets.addBundle('level-1', [
  { alias: 'hero', src: 'hero.png' },
  { alias: 'jump', src: 'audio/jump.{ogg,mp3}', data: { channel: 'sfx', volume: 0.8 } },
]);
await Assets.loadBundle('level-1', (progress) => console.log(progress));

sound.play('jump');
const jump = Assets.get<Sound>('jump'); // the same Sound as sound.find('jump')
jump.volume = 0.5;
```

- `data` takes any sound option (`Options`) apart from `url` and `preload`.
- A sound is in the library under every one of its aliases. Without an alias, it's the file name without its extension: `Assets.load('audio/jump.mp3')` is `sound.play('jump')`.
- `await Assets.unload('jump')` stops it and removes it from the library. Don't use `sound.remove` or `sound.removeAll` for these: `Assets` keeps the destroyed sound in its cache, and returns it from the next `Assets.load`.

## Without Assets

```ts
import { sound, Sound } from '@pixi/sound';

// In the library. Downloads on the first play(), or straight away with `preload`.
sound.add('click', { url: ['audio/click.ogg', 'audio/click.mp3'], preload: true });

// Several at once. The second argument applies to all of them, and wins over their own options.
sound.add({ hit: 'audio/hit.mp3', miss: 'audio/miss.mp3' }, { preload: true, channel: 'sfx' });

// Not in the library. Keep the reference, and destroy() it when done.
const voice = Sound.from({ url: 'audio/voice.mp3', preload: true });
```

To wait for it:

```ts
import { sound } from '@pixi/sound';

await new Promise<void>((resolve, reject) => {
  sound.add('boss', {
    url: 'audio/boss.mp3',
    preload: true, // needed for `loaded` to run
    loaded: (err) => (err ? reject(err) : resolve()),
  });
});
```

## Sound options

| Option | Default | |
| --- | --- | --- |
| `url` | | File to load. An array picks the best format the browser supports. |
| `source` | | `ArrayBuffer`, `AudioBuffer` or `<audio>` element to use instead of a file. |
| `preload` | `false` | Download straight away. |
| `autoPlay` | `false` | Download and play straight away. |
| `volume`, `speed` | `1` | |
| `loop` | `false` | |
| `singleInstance` | `false` | Playing it again stops the one playing. |
| `channel` | | Name of its channel. Can't be changed later. |
| `streaming` | `false` | Play while downloading. See below. |
| `sprites` | | See below. |
| `loaded` | | Called once with an error or the sound. Needs `preload` or `autoPlay`. |
| `complete` | | Called when the play started by `autoPlay` ends. |

## Formats

The formats are mp3, ogg, oga, opus, m4a, mpeg, wav, aiff, wma, mid and caf, where the browser supports them: `utils.supported.ogg`. An mp3 alone plays everywhere. An ogg with an mp3 fallback loops without the short gap that mp3 can add.

`Assets` goes by the file extension. For a URL without one, such as a blob, name the parser:

```ts
import '@pixi/sound';
import { Assets } from 'pixi.js';

const url = URL.createObjectURL(new Blob([]));

Assets.add({ alias: 'recording', src: url, parser: 'sound' }); // `loadParser` before PixiJS 8.12
```

Do the same for a small `.wav` that the bundler inlines as a `data:` URL, as only mp3 and ogg ones are recognised.

## Streaming long sounds

By default the whole file is downloaded and decoded before it plays, and kept in memory: about 20 MB for each minute of stereo. For music, set `streaming: true` (6.1.0 or later) to play it while it downloads.

A streaming sound:

- plays one instance at a time, and `play()` restarts it
- ignores `end` and `filters` in `play()`, so a sprite plays to the end of the file. The sound's and channel's filters work.
- needs CORS headers if the file is on another origin, and a server with range requests for `start`
- can't use an `ArrayBuffer` or `AudioBuffer`

Keep short effects as normal sounds: they start faster and can overlap.

## Sound sprites

One file with many short sounds. Times are in seconds.

```ts
import { sound } from '@pixi/sound';
import { Assets } from 'pixi.js';

Assets.add({
  alias: 'sfx',
  src: 'audio/sfx.{ogg,mp3}',
  data: {
    sprites: {
      coin: { start: 0, end: 0.4 },
      jump: { start: 0.5, end: 1.1, speed: 1.2 },
    },
  },
});
await Assets.load('sfx');

sound.play('sfx', 'coin');
sound.play('sfx', { sprite: 'jump', volume: 0.5, complete: () => console.log('done') });
sound.find('sfx').addSprites('land', { start: 1.2, end: 1.5 });
```

`sound.stop('sfx')` stops every sprite in the file. To stop one, keep the instance that `play()` returned. An instance's `progress` is its position in the whole file, so it doesn't go from 0 to 1 for a sprite.

## Instances and events

```ts
import { sound, type IMediaInstance } from '@pixi/sound';

let engine: IMediaInstance | null = await sound.play('engine', { loop: true });

// Instances are recycled, so let go of it once it's over
const release = () => {
  engine = null;
};
engine.once('end', release);
engine.once('stop', release);

engine.on('progress', (progress, duration) => console.log(progress * duration));
engine.set('speed', 1.5).set('volume', 0.3);

// Later
engine?.stop();
```

Events: `start`, `progress` (progress, duration), `pause` (paused), `paused`, `resumed`, `stop`, `end`. Stopping an instance fires `stop`, and reaching the end fires `end`.

An instance also ends without any event, and without `complete`, when:

- its sound is removed or unloaded
- `singleInstance` or streaming makes a new `play()` replace it

Drop the reference yourself in those cases. If the sound only ever plays once at a time, skip the instance and control the `Sound`: `sound.find('engine').speed = 1.5`.

## Errors

`Assets.load` and the promise from `play()` reject if the file can't be loaded or decoded. An effect that fails shouldn't break the game, so catch it:

```ts
import { sound } from '@pixi/sound';

async function playSafe(alias: string) {
  if (!sound.exists(alias)) return;
  try {
    await sound.play(alias);
  } catch (err) {
    console.warn(`Can't play ${alias}`, err);
  }
}
```

Calling `stop()` while a sound is loading cancels the play, and its promise resolves with `undefined`.
