# Come Over · Lyric Player

A beat-driven multilingual karaoke player for **BTS — "Come Over"**, paired
with a handcrafted, lyric-directed 2D canvas visualizer.

The visualizer matches the mood of the song — *an empty night, a door,
"knockin' on your door"*: a chibi wanderer crosses rain-soaked streets, follows
the light of a softly glowing door, and reacts to the song's emotional cues.

## Features

- **Hand-drawn 2D canvas visualizer** — 31 illustrated environments share a
  cinematic rainy-night palette, layered rain and reflections, atmospheric
  depth, expressive character animation, and polished scene transitions.
- **Native pixel art** — code-authored character poses, brickwork, roof tiles,
  shopfronts, lamps, window light, rain and stepped water reflections. The street,
  alley, boulevard, neon, home, dawn, room and storm have dedicated pixel scenery;
  all 31 scenes share an integer-upscaled Canvas buffer. No image assets or hosts.
  See [art direction](docs/visual-art.md).
- **Lyric-directed storytelling** — 46 storyboard entries drive locations,
  mood, knocks, heartbeats, phone and door light, storm pulses, memories,
  rowing, and the final dawn reveal.
- **Mobile-aware rendering** — capped particles, efficient cached effects,
  high-DPI canvas support, and reduced-motion handling.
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
    ComeOverVisuals.jsx       # procedural 2D canvas scenes and animation
  data/
    lyrics.js                 # original + romanization + translations
    storyboard.js             # scene, cue, transition and timing direction
  main.jsx
  index.css
```

## Stack

React + Vite + Tailwind CSS and the native Canvas 2D API, with `framer-motion`
for lyric highlighting and `lucide-react` for the control icons.
