# Come Over · Lyric Player

A beat-driven multilingual karaoke player for **BTS — "Come Over"**, paired
with a cinematic, lyric-directed Three.js visualizer.

The visualizer matches the mood of the song — *an empty night, a door,
"knockin' on your door"*: a lone wanderer crosses a rain-soaked procedural city,
reaches a softly glowing door, and responds to the song's semantic cues.

## Features

- **Procedural Three.js visualizer** — 31 staged environments built from code,
  with wet-surface shaders, volumetric-looking light, rain, fog, particles,
  cinematic camera motion, and a stylized 3D character.
- **Lyric-directed storytelling** — 46 storyboard entries drive scene changes,
  five transition styles, facial mood, phone/door light, knocks, heartbeats,
  storm pulses, memory trails, rowing, and the final dawn reveal.
- **Mobile-aware rendering** — adaptive pixel ratio and particle budgets,
  reduced-motion handling, tab/offscreen suspension, resize observation, and a
  graceful fallback when WebGL is unavailable.
- **Tri-lingual karaoke display** — each line shows the original (Korean/English
  as sung), a token-aligned romanization, and an English translation, with
  word-by-word highlighting.
- **Beat engine** — playback is driven by an adjustable BPM (40–200) rather than
  an audio file, so no copyrighted audio is bundled.
- **Controls** — play/pause, previous/next line, restart, and a BPM field.
  Keyboard: `Space` play/pause, `←`/`→` previous/next line, `R` restart.

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build into dist/
npm run preview  # preview the production build
```

## Project structure

```
src/
  App.jsx                     # layout, karaoke beat engine, controls
  components/
    ComeOverVisuals.jsx       # React/WebGL lifecycle and fallback shell
    three/
      ProceduralWorld.js      # Three.js scene graph, animation, cues, disposal
      palette.js              # cinematic colour grades
      shaders.js              # sky, wet ground, rain, particles, overlays
  data/
    lyrics.js                 # original + romanization + translations
    storyboard.js             # scene, cue, transition and timing direction
  main.jsx
  index.css
```

## Stack

React + Vite + Tailwind CSS + Three.js, with `framer-motion` for lyric
highlighting and `lucide-react` for the controls.
