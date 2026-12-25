# Character sprite sheets

The character renderer accepts transparent PNG sprite sheets through Phaser's
spritesheet loader. Keep one character per sheet and arrange equal-sized frames
in a regular grid, read left-to-right and then top-to-bottom. Export the sheet
with transparency preserved; do not trim individual frames to different sizes.

## Frame dimensions

Each character config provides:

- `spriteSheetAssetKey`: Phaser texture key used by the Fighter.
- `spriteSheetPath`: URL below `public/`, or `null` when the asset is not present.
- `portraitAssetKey`: Phaser texture key used by Character Select.
- `portraitPath`: URL below `public/`, or `null` when no portrait is present.
- `spriteSheetFrameWidth` and `spriteSheetFrameHeight`: dimensions in source
  pixels for every frame in the sheet.

The configured frame dimensions must match the exported grid. The Fighter's
`width` and `height` remain its physics-body dimensions; `scale` changes the
visual and physics-body scale independently of the source frame dimensions.

## Animation ranges

Animation definitions live in `CharacterConfig.animations`. The supported
slots are `idle`, `walk`, `jump`, `fall`, `normalAttack`, `hit`, `block`, and
`defeated`. Each definition supplies a unique Phaser `key`, inclusive
`startFrame` and `endFrame` indices, `frameRate`, and `repeat`. Use `repeat: -1`
for a looping animation and `repeat: 0` for a one-shot animation.

Frame indices are zero-based in the sheet's row-major order. Only add ranges
after the corresponding art has been exported; no ranges are defined for the
current placeholder-only characters. Character states map to animation slots:
`walking` to `walk`, `jumping` to `jump`, `falling` to `fall`, `attacking` to
`normalAttack`, and `blocking` to `block`.

Animation keys should be unique across the roster, for example
`blaze-idle` or `frost-walk`. The animation controller registers only configured
definitions whose sheet has loaded, and does not restart an animation while the
fighter remains in the same state.

## Adding a sheet

1. Put the transparent sheet in `public/assets/characters/`, using a stable
   filename such as `blaze.png`.
2. In that character's config, set `spriteSheetPath` to
   `/assets/characters/blaze.png`, retain its unique `spriteSheetAssetKey`, and
   set the exported frame width and height.
3. Add the animation definitions using frame indices from the actual sheet.
   Leave unsupported slots out until their art exists.
4. To add a character-select portrait, set `portraitPath` to its image path and
   keep `portraitAssetKey` unique. Portraits may be transparent PNGs; the asset
   loader queues them independently of the fighter sheet.

`BootScene` queues configured sheets with `this.load.spritesheet` and configured
portraits with `this.load.image`. No portrait or sheet paths are currently
configured for Blaze, Frost, or Thunder because the characters asset folder
contains no character artwork yet. Character Select draws a colored portrait
placeholder with the character's initial whenever its portrait texture is
unavailable.

## Placeholder fallback

When `spriteSheetPath` is `null`, no request is queued. If a configured sheet
fails to load, its texture key is absent when the Fighter is created. In either
case the Fighter generates its existing Phaser Graphics placeholder using the
character's `placeholderColor` (and any configured placeholder weapon). This
keeps the game playable until real art is supplied.
