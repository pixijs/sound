# Autoplay and iOS

## Starting audio

Browsers block audio until the user has interacted with the page. `@pixi/sound` starts audio again on the first `mousedown`, `touchstart` or `touchend` anywhere on the page, so nothing is needed beyond a screen to click:

```ts
import { sound } from '@pixi/sound';
import { Assets, type Container } from 'pixi.js';

async function start(playButton: Container) {
  await Assets.load(['music', 'coin']); // loading doesn't need a click

  playButton.eventMode = 'static';
  playButton.once('pointertap', () => sound.play('music'));
}
```

- The "AudioContext was not allowed to start" warning in Chrome's console is expected, as the library creates its `AudioContext` on import.
- A sound played before the first click waits for it. Music started early is fine, but effects pile up and all play together, so hold them back.
- Don't create your own `AudioContext` to unlock audio. Use `sound.context.audioContext`.

A key press doesn't start the audio, so a game that starts from the keyboard needs this:

```ts
import { sound } from '@pixi/sound';

document.addEventListener('keydown', () => {
  if (!sound.context.paused) {
    sound.context.audioContext.resume();
  }
});
```

To show an "unmute" hint while audio is blocked, check `sound.context.audioContext.state !== 'running'`, and listen to the context's `statechange` event.

## Pausing when the window loses focus

With WebAudio, all sound pauses when the window loses focus and resumes when it's back. If the app pauses the sound while the window is blurred, it stays paused.

For a game in an iframe, or a music player, turn it off:

```ts
import { sound } from '@pixi/sound';

sound.disableAutoPause = true;
```

If sound stops while you test, this is usually why: clicking into the developer tools blurs the page.

## iOS

**Silent switch.** The ringer switch mutes WebAudio on iOS, in every browser. If a user reports that only iPhones have no sound, check this first. From iOS 17, the page can ask to play anyway:

```ts
const nav = navigator as Navigator & { audioSession?: { type: string } };

if (nav.audioSession) {
  nav.audioSession.type = 'playback';
}
```

Do this before playing. It can pause music from the user's other apps, so only use it where sound matters.

**Interruptions.** After a call, an alarm or a locked screen, the library starts the audio again when the page is back or on the next tap. Don't write your own handler for it.

## HTML audio

`sound.useLegacy = true` plays through `<audio>` elements instead of WebAudio. It's chosen automatically where WebAudio is missing. It has no filters or streaming, and doesn't pause on blur. Set it before loading any sounds: the ones already loaded don't switch over.

## Server-side rendering and tests

The package needs `document`, so importing it in Node.js throws. In Next.js, Nuxt and others, import it in the browser only, before loading any audio with `Assets`:

```ts
export async function playCoin() {
  const { sound } = await import('@pixi/sound');

  return sound.play('coin');
}
```

In unit tests that run in Node.js or jsdom, mock `@pixi/sound`.

## No sound: what to check

1. `sound.context.audioContext.state` is `running`. If it's `suspended`, the user hasn't clicked yet.
2. `sound.context.paused` and `sound.context.muted` are `false`, and `sound.volumeAll` isn't 0.
3. `sound.exists(alias)` is `true`, and `sound.find(alias).isPlayable` too.
4. The sound isn't `paused` or `muted`, and nor is its channel. A sound stays paused after `stop()`.
5. On iOS, the silent switch is off.
