---
name: pixijs-sound
description: 'Use this skill whenever writing or editing code that plays audio with PixiJS Sound (@pixi/sound), or adding sound effects, music or audio to a PixiJS app: loading sounds with Assets, sound.add and sound.play, volume, mute, pause, loop, speed, sound sprites, music and effects channels, streaming long files, fades, audio filters (reverb, stereo panning, equaliser, distortion), recording, autoplay and "click to start", iOS silent mode, sound pausing when the window loses focus. Read it before writing any @pixi/sound code: several mistakes fail silently, and the older pixi-sound package differs. Triggers on: @pixi/sound, pixi sound, PixiJS Sound, SoundLibrary, SoundChannel, IMediaInstance, sound.add, sound.play, PIXI.sound, game audio in pixi.'
license: MIT
---

PixiJS Sound (`@pixi/sound`) plays audio in PixiJS apps through WebAudio, with HTML audio as the fallback. Version 6 works with PixiJS 8. Channels and streaming need 6.1.0 or later.

There are four things to know:

- **`sound`** is the library, a singleton that finds sounds by alias: `sound.play('coin')`.
- **`Sound`** is one loaded file. `Assets.load` and `sound.add` return one.
- **An instance** (`IMediaInstance`) is one play of a sound. `play()` returns it, and a sound can have many at once.
- **A channel** (`SoundChannel`) is a named group of sounds, such as music or effects, with its own volume, mute and pause.

For a signature this skill doesn't cover, read the types in `node_modules/@pixi/sound/lib/`, or the class's page at `https://pixijs.io/sound/docs/<Class>.html` (e.g., `Sound`, `SoundLibrary`, `PlayOptions`, `filters.StereoFilter`).

## Quick start

```ts
import { sound } from '@pixi/sound';
import { Application, Assets, Text } from 'pixi.js';

const app = new Application();
await app.init({ resizeTo: window });
document.body.appendChild(app.canvas);

// Importing @pixi/sound taught Assets to load audio. `data` takes the sound's options.
Assets.add({ alias: 'music', src: 'audio/music.mp3', data: { channel: 'music', loop: true, streaming: true } });
Assets.add({ alias: 'coin', src: 'audio/coin.{ogg,mp3}', data: { channel: 'sfx', volume: 0.6 } });
await Assets.load(['music', 'coin']);

sound.channel('music').volume = 0.5;

// Browsers block audio until the user interacts, so start on a click or tap
const start = new Text({ text: 'Click to start', style: { fill: 'white' } });
start.eventMode = 'static';
start.cursor = 'pointer';
start.once('pointertap', () => {
  start.destroy();
  sound.play('music');
});
app.stage.addChild(start);

// Later, for each coin collected:
const onCoin = () => sound.play('coin', { speed: 0.95 + Math.random() * 0.1 });
```

## Common jobs

| Job | Code |
| --- | --- |
| Play | `sound.play('coin')` |
| Play with options | `sound.play('coin', { volume: 0.5, speed: 1.2, start: 0.1 })` |
| Run code when it ends | `sound.play('coin', { complete: () => next() })` |
| Stop, pause, resume | `sound.stop('music')`, `sound.pause('music')`, `sound.resume('music')` |
| Volume of one sound | `sound.volume('music', 0.5)` or `sound.find('music').volume = 0.5` |
| Mute one sound | `sound.find('music').muted = true` |
| Volume of a group | `sound.channel('sfx').volume = 0.5` |
| Mute a group | `sound.channel('music').muted = true` |
| Volume of everything | `sound.volumeAll = 0.5` |
| Mute everything | `sound.toggleMuteAll()`, `sound.muteAll()`, `sound.unmuteAll()` |
| Pause everything | `sound.togglePauseAll()`, `sound.pauseAll()`, `sound.resumeAll()` |
| Stop everything | `sound.stopAll()` |
| Never overlap itself | `singleInstance: true` in the sound's options |
| Unload | `await Assets.unload('music')`, or `sound.remove('music')` if it came from `sound.add` |

Some names mean different things on the library and on a `Sound`. On the library, `volume`, `speed`, `pause`, `isPlaying` are methods: `sound.volume(alias, value)`, `sound.isPlaying()`. On a `Sound`, `volume`, `speed`, `muted`, `paused`, `loop` and `isPlaying` are properties. The library has no `mute(alias)`.

Volumes multiply: instance × sound × channel × `volumeAll`. So do speeds: instance × sound × `speedAll`.

## References

Read the one for your job before writing the code.

- [loading-and-sprites](references/loading-and-sprites.md): `Assets`, `sound.add`, file formats, streaming music, sound sprites, errors, unloading.
- [channels-and-filters](references/channels-and-filters.md): volume settings, fades and crossfades, filters, custom filters, recording.
- [autoplay-and-ios](references/autoplay-and-ios.md): click to start, sound pausing on blur, iOS silent mode, server-side rendering.

## Pitfalls that fail silently

**Playing**

- `play()` returns a promise if the sound hasn't loaded, and `null` if the alias or sprite doesn't exist (the types leave out `null`). Load first, or `await` it: `const instance = await sound.play('coin')`. Awaiting works either way.
- An instance is recycled once it ends or is stopped: the next `play()` of any sound can return the same object. Drop your reference when it's over, or a later `instance.stop()` can stop a different sound. See [instances](references/loading-and-sprites.md#instances-and-events).
- The `complete` in a sound's own options only runs for `autoPlay`. Pass `complete` to `play()`. It doesn't run when the sound is stopped, replaced or removed, or while it loops.
- The `loaded` in a sound's own options only runs with `preload: true` or `autoPlay: true`.
- `volume` in `play()` is multiplied with the sound's volume, it doesn't replace it. `loop: false` in `play()` doesn't turn off a sound's `loop: true`.
- `stop()` doesn't undo `pause()`. A sound that's paused, stopped and then played starts paused: call `resume()`.
- `sound.add()` with an alias that's taken replaces the sound but doesn't stop the old one. Call `sound.remove(alias)` first.

**Loading**

- TypeScript drops an import that's only used for types, and then `Assets` can't load audio. Add `import '@pixi/sound';` to the entry file, before `Assets.init()` or the first `Assets.load()`.
- Unload a sound that `Assets` loaded with `Assets.unload`. After `sound.remove()` or `sound.removeAll()`, `Assets.load` returns the destroyed sound from its cache.
- The `{ogg,mp3}` pattern only works in `Assets`. In `sound.add`, pass an array: `url: ['coin.ogg', 'coin.mp3']`.

**Filters**

- `sound.filters` is `undefined` or `null` until it's set, and pushing to the array does nothing. Assign a new one: `s.filters = [...(s.filters ?? []), filter]`.
- Don't use one filter object in two places. Create one for each.
- Changing a `ReverbFilter` has no effect until you assign `filters` again.

**Browser**

- Sounds played before the first click or tap aren't dropped: they all start at once on it. Don't play effects until then.
- All sound pauses when the window loses focus, also when the user clicks outside an iframe. Set `sound.disableAutoPause = true` to turn that off.
- `sound.useLegacy = true` must be set before loading any sounds, and has no filters.
- The package needs a browser: importing it in Node.js throws `document is not defined`.

## Older code

`pixi-sound` is the old name of this package. In v6 the classes and namespaces are named exports, not properties of `sound`: use `import { sound, Sound, filters, utils } from '@pixi/sound'`, not `sound.Sound` or `sound.filters`. Only the script tag build has them on a global, `PIXI.sound.Sound`. PixiJS 8 has no `Loader`: use `Assets`.
