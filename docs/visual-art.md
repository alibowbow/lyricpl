# Procedural pixel dioramas

All artwork is authored with Canvas 2D primitives. There are no generated images,
external artwork requests, raster textures, Three.js or WebGL dependencies.

`dioramaScenes.js` supplies eight principal sets: street, alley, citywalk, neon,
house, dawn, room and storm. Building side walls, roof planes, raised foundations,
window recesses and converging pavement create miniature-set depth. The house
uses identical architecture at night and dawn; its opening door reveals a lit
hallway. Props are limited to useful architectural details, shutters, a lamp,
crate, drain and interior furniture. No decorative grass or flowers are added.

Static masonry, distant skylines, stone courses and light bounce are cached in a
canvas with twice the geometry-buffer width and height. Only actors, door motion, rain and reflections are redrawn.
The cache is replaced on scene/size changes and released on component cleanup.
The original 23 other scenes retain their lyric-specific compositions.

`pixelCharacter.js` supplies the shared pixel character, facial expressions,
walking, knocking and seated poses. Cast shadows and compressed reflections
anchor the actor to the scene's ground plane. The character wears a dark knit
shirt and open charcoal collar with no scarf; a smaller head balances the silhouette.

Cached backdrops are composited directly to the display canvas, preserving fine
slate bevels, masonry shading and chipped cobble edges. The transparent actor and
effects buffer is integer-upscaled without smoothing on top. Display-resolution
warm light halos and cool atmospheric haze are then composited separately, so
light remains soft without blurring the sprite. Distant architecture receives a
small cached blur; near-camera occluders are softly focused. This approximates
selected HD-2D aesthetics in Canvas, rather than implementing a 3D renderer.
Lighting fades with scene transitions. UI/lyric typography remains independent.

Validation: `npm test`, `npm run build`, and a browser sweep of all 31 scenes.
Check playback controls, final-open, pause, reduced motion, parent resizing,
no image requests and no runtime errors. Final pixels intentionally vary inside
geometry-grid blocks because lighting is rendered at display resolution.

