# Interface: IMediaContext

Represents the audio context for playing back sounds. This can
represent either an HTML or WebAudio context.

## Properties

### audioContext

> **audioContext**: `AudioContext`

Reference to the Web Audio API AudioContext element, if Web Audio is available

***

### filters

> **filters**: [`Filter`](Filter.html.md)[]

Collection of global filter

***

### muted

> **muted**: `boolean`

`true` if all sounds are mute

***

### paused

> **paused**: `boolean`

Set the paused state for all sound

***

### speed

> **speed**: `number`

The speed of all sound

***

### volume

> **volume**: `number`

Volume to apply to all sound

## Methods

### destroy()

> **destroy**(): `void`

Destroy the context and don't use after this.

#### Returns

`void`

***

### refresh()

> **refresh**(): `void`

Dispatch event to refresh all instances volume, mute, etc.

#### Returns

`void`

***

### refreshPaused()

> **refreshPaused**(): `void`

Dispatches event to refresh the paused state of playing instances.

#### Returns

`void`

***

### toggleMute()

> **toggleMute**(): `boolean`

Toggle mute for all sounds

#### Returns

`boolean`

***

### togglePause()

> **togglePause**(): `boolean`

Toggle pause for all sounds

#### Returns

`boolean`
