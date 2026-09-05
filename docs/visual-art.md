# 2D art direction

The character keeps the original three-head proportions, black hair, charcoal
coat and cream scarf. `celCharacter.js` shares the face, costume and lighting
between standing, walking, knocking and seated poses across the existing scenes.

`paintedScenes.js` adds painted backgrounds to `street`, `alley`, `house` and
`dawn`. Other locations retain their distinct procedural environments. All 31
scene names and all lyric/rhythm data remain intact.

## Local assets

| File | Purpose |
| --- | --- |
| `public/art/alley.webp` | Readable blue nighttime street, wet pavement, restrained architecture |
| `public/art/house.webp` | Closed door at night, amber window and porch lamp |
| `public/art/dawn.webp` | Same house and framing under soft morning light |
| `public/art/interior.webp` | Hallway revealed behind the animated door leaf |

Artwork was created with the built-in image generator, then compressed to WebP.
The user's art-direction correction removes decorative flowers, pots, climbing
ivy and excessive foreground vegetation. Retain the architectural focus when
extending the set; do not reintroduce purple flowers or garden decoration.

Production prompts specify clean contemporary painted anime backgrounds, no 3D,
no people baked into the plates, no readable text and no baked falling rain.
The dawn edit preserves the night house's geometry while changing only lighting.
The hallway is a separate quiet domestic interior with warm light and no plants.

The closed door leaf is registered at `(773, 272, 225, 477)` in the 1536×1024
house plates. Rendering applies the same cover transform to the background,
door, character approach and spill light. Changing the crop without updating
this registration will detach the moving door from its frame.

Rain behind/in front of the actor, puddle rings, contact splashes, actor reflection,
door opening, interior reveal and local illumination remain animated Canvas 2D
layers. Failed image requests fall back to the original procedural scene. Assets
use Vite's base path and require no third-party image host or new runtime package.

## Verification

Run `npm test` and `npm run build`. In a browser, check the street, a complete
approach/knock at the house, and the `final-open` cue after switching into dawn.
Check the remaining scenes, pause, reduced motion, a parent-only resize and
blocked `/art/*.webp` requests. The final-open cue must survive the scene cut,
and a paused painted scene must not continue its camera or rain animation.
