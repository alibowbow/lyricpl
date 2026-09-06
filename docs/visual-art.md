# Procedural pixel dioramas

All artwork is authored with Canvas 2D primitives. There are no generated images,
external artwork requests, raster textures, Three.js or WebGL dependencies.

`dioramaScenes.js` supplies eight principal sets: street, alley, citywalk, neon,
house, dawn, room and storm. Building side walls, roof planes, raised foundations,
window recesses and converging pavement create miniature-set depth. The house
uses identical architecture at night and dawn; its opening door reveals a lit
hallway. Props are limited to useful architectural details, shutters, a lamp,
crate, drain and interior furniture. No decorative grass or flowers are added.
Receding walls use perspective masonry and inset windows. Street facades alternate
shop awnings and residential balconies, with projecting signs, gutters and floor
cornices. The home sits on a raised stone terrace with a stair flight, iron railings, an
uphill arched passage and a neighbouring facade. A dormer and entrance canopy
break up the roof silhouette; half-timber framing distinguishes the wall planes.
The room has converging timber floorboards, recessed wall panels, framed artwork
and a stocked bookshelf; material changes distinguish the interior from the street.

`surfaceMaterials.js` supplies deterministic chipped stone courses, bevel shading,
wood grain, plaster texture and projected occluder shadows. These are authored
Canvas primitives; they do not require normal maps or a shader pipeline.
Receding stone faces now include chipped bevels, lower occlusion and small surface
inclusions in their own perspective. Slate courses have varied chipped lips,
occasional fractures, gutters and exposed rafter ends. Recessed windows include
lit bevels, glass streaks and sill shadows. Four-pane window light is projected
onto the terrace and street; the room receives a cool projection clipped to its
floor and rug. These effects are baked into the existing backdrop cache.
The room adds gathered curtain folds, a ceiling cornice, book-spine details,
an open book and a cup on the desk. Door panels, grain, hinges and the brass
handle are clipped to the animated door leaf, including its fully open state.

Static masonry, distant skylines, stone courses and light bounce are cached in a
canvas with twice the geometry-buffer width and height. Only actors, door motion, rain and reflections are redrawn.
The cache is replaced on scene/size changes and released on component cleanup.
The previous backing store is explicitly cleared on replacement. A temporary
reflection copy is released immediately after use. Wet-surface paths mask both
cached architecture reflections and animated ripples/actor reflections; dry
pavement and the room floor receive no reflection overlay. Ground shadows point
away from the scene lamp. Foreground masonry blur is baked into the home cache.
The original 23 other scenes retain their lyric-specific compositions.

`pixelCharacter.js` supplies the shared pixel character, facial expressions,
walking, knocking and seated poses. Cast shadows and compressed reflections
anchor the actor to the scene's ground plane. The character wears a dark knit
shirt and open charcoal collar with no scarf. Its 40-pixel silhouette allocates
14 pixels to the head, 14 to the torso and 12 to the legs. One pixel of exposed
neck connects the jaw to the shoulder line. The sprite uses an integer scale,
counter-swinging arms, bent seated knees and a connected knocking elbow.
The companion uses the same pixel grid and seat anchor, with layered chestnut
hair, a cream cardigan and a muted rose dress. Both her seated memory pose and
walking flashlight appearance use this detailed sprite. Bench spacing follows
the actual sprite scale so her hair cannot obscure the lead's face.

`actorLayout.js` shares integer sprite scale, seat surfaces and ground contact
between characters and scenery. Seated thighs and coat hems meet the seat at
sprite row 28; both knees remain underneath the thighs when the head turns.
The room chair's seat, back and legs scale with its occupant, with shoe soles
meeting the chair's floor anchor. Storm and memory use a ground-anchored kneeling
pose. Storm's resting actor has a fixed position, without walking drift.
Train, taxi, rooftop and boat seating use the actual drawn support surface.
The stair flight fits the viewport and uses independent normalized progress:
it advances continuously, stops at the top, preserves progress on pause/resize,
and resets only on entry to a new visit. It never wraps to the starting position.

Facial features are masked to skin pixels. Each open eye is a single vertical
1-by-2 stroke, including at left/right gaze. There is no horizontal upper lid
that could form an L shape. Blinking closes each eye to one pixel.
Eyes, nose, cheeks and lips move on a shared horizontal face axis. The two-pixel
lip stays exactly centered under the eye pair in every gaze and expression,
including during blinks; the nose highlight is no longer fixed in the head map.
Regression tests cover gaze, expressions and blinking for both characters.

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

Research references (principles only, no copied code or game assets):
- Square Enix / Acquire on environment detail and lighting:
  https://www.unrealengine.com/developer-interviews/octopath-traveler-ii-builds-a-bigger-bolder-world-in-its-stunning-hd-2d-style
- 2D surface lighting principles: https://github.com/mattdesl/lwjgl-basics/wiki/ShaderLesson6
- Tile variation: https://doc.mapeditor.org/en/stable/manual/terrain/
