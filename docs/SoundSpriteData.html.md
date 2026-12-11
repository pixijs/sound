# Interface: SoundSpriteData

Data for adding new sound sprites.

## Properties

### end

> **end**: `number`

The end time in seconds.

***

### speed?

> `optional` **speed?**: `number`

The optional speed, where 1 is 100% speed. Defaults to 1.
The parent sound's speed still applies on top of it.
A `speed` passed to `play()` overrides it.

***

### start

> **start**: `number`

The start time in seconds.
