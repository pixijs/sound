# Class: WebAudioUtils

Internal class for Web Audio abstractions and convenience methods.

## Constructors

### Constructor

> **new WebAudioUtils**(): `WebAudioUtils`

#### Returns

`WebAudioUtils`

## Methods

### setParamValue()

> `static` **setParamValue**(`param`, `value`): `number`

Dezippering is removed in the future Web Audio API, instead
we use the `setValueAtTime` method, however, this is not available
in all environments (e.g., Android webview), so we fallback to the `value` setter.

#### Parameters

##### param

`AudioParam`

AudioNode parameter object

##### value

`number`

Value to set

#### Returns

`number`

The value set
