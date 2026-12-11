# Variable: soundAsset

> `const` **soundAsset**: `AssetExtension`\<`any`, `any`\>

Assets extension that loads audio files as [Sound](Sound.html.md) objects and adds them to the library
under every alias. The asset's `data` is passed to [Sound.from](Sound.html.md#from), so it accepts any
[Options](Options.html.md) except `url` and `preload`, including `sprites`.
