# filters

Set of dynamic filters to be applied to Sound.

## Example

```ts
import { Sound, filters } from '@pixi/sound';
const sound = Sound.from('file.mp3');
sound.filters = [
  new filters.StereoFilter(-1),
  new filters.ReverbFilter()
];
```

## Classes

- [DistortionFilter](filters.DistortionFilter.html.md)
- [EqualizerFilter](filters.EqualizerFilter.html.md)
- [MonoFilter](filters.MonoFilter.html.md)
- [ReverbFilter](filters.ReverbFilter.html.md)
- [StereoFilter](filters.StereoFilter.html.md)
- [StreamFilter](filters.StreamFilter.html.md)
- [TelephoneFilter](filters.TelephoneFilter.html.md)

## References

### Filter

Re-exports [Filter](Filter.html.md)
