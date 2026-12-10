# Channels and filters

## Volume settings with channels

Channels need 6.1.0 or later. A sound joins a channel by name in its options, and can't change it later. `sound.channel(name)` returns the channel, and creates it the first time.

```ts
import { sound } from '@pixi/sound';

sound.add('theme', { url: 'audio/theme.mp3', channel: 'music', loop: true });
sound.add('hit', { url: 'audio/hit.mp3', channel: 'sfx' });

// A settings screen
function setVolume(channel: 'music' | 'sfx', volume: number) {
  sound.channel(channel).volume = volume; // 0 to 1
  localStorage.setItem(`volume-${channel}`, String(volume));
}

for (const channel of ['music', 'sfx'] as const) {
  setVolume(channel, Number(localStorage.getItem(`volume-${channel}`) ?? 1));
}

sound.channel('sfx').muted = true;
sound.channel('sfx').paused = true; // sounds played now start paused
sound.channel('sfx').stop(); // stops all its sounds
sound.channel('music').isPlaying;
```

To pause the game but keep the music and menu sounds, pause the `sfx` channel instead of calling `sound.pauseAll()`.

## Fades

There's no fade method. Change `volume` with the ticker. This works on a `Sound`, a channel or an instance:

```ts
import { sound } from '@pixi/sound';
import { Ticker } from 'pixi.js';

function fade(target: { volume: number }, to: number, seconds: number, ticker = Ticker.shared): Promise<void> {
  const from = target.volume;
  let elapsed = 0;

  return new Promise((resolve) => {
    const update = () => {
      elapsed += ticker.deltaMS / 1000;
      const t = Math.min(elapsed / seconds, 1);

      target.volume = from + (to - from) * t;
      if (t === 1) {
        ticker.remove(update);
        resolve();
      }
    };

    ticker.add(update);
  });
}

// Crossfade from one track to another
async function crossfade(fromAlias: string, toAlias: string, seconds = 2) {
  const previous = sound.find(fromAlias);
  const next = sound.find(toAlias);
  const { volume: previousVolume } = previous;
  const { volume: nextVolume } = next;

  next.volume = 0;
  next.play();
  await Promise.all([fade(previous, 0, seconds), fade(next, nextVolume, seconds)]);
  previous.stop();
  previous.volume = previousVolume; // for the next time it plays
}
```

Pass `app.ticker` unless you start `Ticker.shared` yourself. Fade the `Sound` rather than an instance, which may be recycled halfway. If the player can change the volume during the fade, put the setting on the channel and fade the `Sound`, so they don't overwrite each other.

## Ducking

```ts
import { sound } from '@pixi/sound';

// Quieter music while a voice line plays
sound.channel('music').volume = 0.2;
await sound.play('voice', {
  complete: () => {
    sound.channel('music').volume = 1;
  },
});
```

`complete` doesn't run if the voice line is stopped, so also restore the volume where you stop it.

## Filters

Filters only work with WebAudio, so not with `useLegacy`. Import them from `filters`:

| Filter | Arguments and defaults | Change later |
| --- | --- | --- |
| `StereoFilter` | `pan = 0`, from -1 (left) to 1 (right) | `pan` |
| `ReverbFilter` | `seconds = 3, decay = 2, reverse = false` | `seconds` (1 to 50), `decay`, `reverse`, then assign `filters` again |
| `DistortionFilter` | `amount = 0`, from 0 to 1 | `amount` |
| `EqualizerFilter` | gain for each of 32, 64, 125, 250, 500, 1k, 2k, 4k, 8k and 16k Hz, all `0` | `f32` to `f16k`, `reset()` |
| `TelephoneFilter` | none | |
| `MonoFilter` | none | |
| `StreamFilter` | none | `stream` |

There are four places to put them:

```ts
import { filters, sound } from '@pixi/sound';

const music = sound.find('music');
const pan = new filters.StereoFilter(0.2);

sound.play('hit', { filters: [new filters.StereoFilter(-0.5)] }); // one play
music.filters = [new filters.ReverbFilter(2, 3), pan]; // one sound
sound.channel('sfx').filters = [new filters.TelephoneFilter()]; // one channel
sound.filtersAll = [new filters.MonoFilter()]; // everything

pan.pan = -0.2; // changes the sound that's playing

music.filters = []; // remove them
```

- Assign a whole array. Pushing to `music.filters` has no effect, and it's `undefined` or `null` when there are none.
- Create a filter for each place. One filter in two places joins their sounds together.
- Changing a `ReverbFilter` replaces its audio node, so the change is only heard after assigning again: `music.filters = [...music.filters]`. Building it is slow, so don't create one for every play or change it every frame.

### Pan with the position on screen

```ts
import { filters, sound } from '@pixi/sound';
import type { Application, Container } from 'pixi.js';

function playAt(alias: string, target: Container, app: Application) {
  const x = target.getGlobalPosition().x;
  const pan = Math.max(-1, Math.min(1, (x / app.screen.width) * 2 - 1));

  return sound.play(alias, { filters: [new filters.StereoFilter(pan)] });
}
```

### Custom filters

Wrap any WebAudio node with `filters.Filter`. For several nodes, pass the first and the last:

```ts
import { filters, sound } from '@pixi/sound';

const { audioContext } = sound.context;

// Underwater: cut the high frequencies
const lowpass = audioContext.createBiquadFilter();
lowpass.type = 'lowpass';
lowpass.frequency.value = 800;
sound.channel('music').filters = [new filters.Filter(lowpass)];

// Echo: input → output, and input → delay → output
const input = audioContext.createGain();
const delay = audioContext.createDelay();
const feedback = audioContext.createGain();
const output = audioContext.createGain();
delay.delayTime.value = 0.3;
feedback.gain.value = 0.4;
input.connect(output);
input.connect(delay);
delay.connect(feedback).connect(delay);
delay.connect(output);
sound.find('voice').filters = [new filters.Filter(input, output)];
```

## Recording

`StreamFilter` gives a `MediaStream` of what passes through it:

```ts
import { filters, sound } from '@pixi/sound';

const recorder = new filters.StreamFilter();
sound.filtersAll = [recorder];

const media = new MediaRecorder(recorder.stream);
const chunks: Blob[] = [];
media.ondataavailable = (e) => chunks.push(e.data);
media.onstop = () => {
  sound.filtersAll = [];
  const url = URL.createObjectURL(new Blob(chunks, { type: media.mimeType }));
  console.log(url);
};
media.start();
setTimeout(() => media.stop(), 5000);
```

## Generated sounds

`utils.sineTone(hertz, seconds)` returns a `Sound` without needing a file, which is handy as a placeholder or in a test: `sound.add('beep', utils.sineTone(440, 0.2))`. It's at full volume, so turn it down. `utils.playOnce(url)` plays a file once and then removes it.
