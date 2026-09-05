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
- **Painted key scenes** — local anime background plates for the rainy street,
  alley and home, with the same home at dawn, an animated door and hallway reveal,
  contact splashes, live reflections and a shared cel-shaded character.
  See [art direction](docs/visual-art.md) for asset registration and composition.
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
