import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { STORYBOARD, STORYBOARD_CUES, STORYBOARD_SCENES } from '../data/storyboard.js';

const rendererSource = await readFile(
  new URL('../components/ComeOverVisuals.jsx', import.meta.url),
  'utf8',
);

test('2D renderer covers every storyboard scene plus the legacy day scene', () => {
  const sceneMap = rendererSource.match(/const SCENES = \{([\s\S]*?)\n\s*\};/u);
  assert.ok(sceneMap, 'SCENES map is missing from the 2D renderer');

  const implemented = new Set(
    [...sceneMap[1].matchAll(/\b([a-z]+):\s*scene[A-Z][A-Za-z]+/gu)].map((match) => match[1]),
  );

  assert.equal(implemented.size, 31);
  assert.ok(implemented.has('day'), 'legacy day scene is missing');
  for (const scene of STORYBOARD_SCENES) {
    assert.ok(implemented.has(scene), `2D scene missing for ${scene}`);
  }
});

test('2D renderer recognizes every storyboard cue and transition', () => {
  const cues = new Set([
    ...STORYBOARD_CUES,
    ...STORYBOARD.flatMap((entry) => Object.values(entry.wordCues || {})),
  ]);

  for (const cue of cues) {
    assert.ok(rendererSource.includes(`'${cue}'`), `2D cue missing for ${cue}`);
  }

  const transitions = new Set(STORYBOARD.map((entry) => entry.transition));
  for (const transition of transitions) {
    assert.ok(rendererSource.includes(`'${transition}'`), `2D transition missing for ${transition}`);
  }
});
