# Native Canvas pixel art

Every visual is drawn in code. There are no generated illustrations, image
downloads, texture atlases or runtime artwork dependencies.

`pixelCharacter.js` defines the black-haired, charcoal-coated character in pixel
coordinates. The face is a seventeen-pixel color map; body, lapels, scarf, cuffs,
walking feet and knocking arm are rectangles on the same grid. Standing, seated,
walking, smiling and knocking poses retain the original character identity.

`pixelScenes.js` provides dedicated architecture for street, alley, citywalk,
neon, house, dawn, room and storm. It draws brick courses, stepped roof tiles,
window frames, curtains, layered skylines, shopfronts, lamps and a hallway behind
the opening door. Night and dawn use the same house geometry. There are no flower
pots, purple flowers or decorative grass. All other locations keep their existing
Canvas composition and use the same pixel character and output grid.

The visible canvas displays an offscreen Canvas 2D buffer with nearest-neighbor
scaling. Backing-store scale is an integer derived from DPR; image smoothing is
disabled on both contexts and CSS uses `image-rendering: pixelated`. The grid
therefore applies consistently to scenery, characters, rain and transitions.
UI and lyrics are outside the buffer and retain their normal font rendering.

Skylines move at separate rates. Wet ground uses horizontal stepped highlights,
sparse seeded ripple positions and foot-contact splashes. Palette variation and
ordered boundary dithering are stable: no random noise texture covers the frame.

The original 31 scene identifiers, all lyric cues, rhythm edits and transitions
remain supported. Validate with `npm test`, `npm run build`, and a browser sweep
through all scenes, including house approach, knocking, final-open, restart,
reduced motion, parent resizing, and playback pause. Verify that no image asset
requests are made and that each backing-store pixel block remains uniform.
