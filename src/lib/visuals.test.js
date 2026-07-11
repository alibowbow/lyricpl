import test from 'node:test';
import assert from 'node:assert/strict';

import {
  STORYBOARD,
  STORYBOARD_CUES,
  STORYBOARD_SCENES,
} from '../data/storyboard.js';
import {
  SCENE_PROFILES,
  SUPPORTED_CUES,
  SUPPORTED_TRANSITIONS,
} from '../components/three/ProceduralWorld.js';

test('Three.js renderer covers every storyboard scene plus the legacy day scene', () => {
  assert.equal(Object.keys(SCENE_PROFILES).length, 31);
  assert.ok(SCENE_PROFILES.day, 'legacy day scene is missing');
  for (const scene of STORYBOARD_SCENES) {
    assert.ok(SCENE_PROFILES[scene], `Three.js profile missing for ${scene}`);
  }
});

test('Three.js renderer covers every line cue, word cue, and transition', () => {
  const cues = new Set(SUPPORTED_CUES);
  for (const cue of STORYBOARD_CUES) {
    assert.ok(cues.has(cue), `Three.js cue missing for ${cue}`);
  }
  for (const entry of STORYBOARD) {
    assert.ok(SUPPORTED_TRANSITIONS.includes(entry.transition), `transition missing for ${entry.transition}`);
    for (const cue of Object.values(entry.wordCues || {})) {
      assert.ok(cues.has(cue), `Three.js word cue missing for ${cue}`);
    }
  }
  assert.ok(cues.has('beat'), 'generic beat cue is missing');
});

test('Three.js scene profiles contain finite camera and staging data', () => {
  for (const [name, profile] of Object.entries(SCENE_PROFILES)) {
    assert.ok(profile.grade && profile.set, `${name}: missing grade or set`);
    for (const key of ['camera', 'target', 'figure']) {
      assert.equal(profile[key].length, 3, `${name}: ${key} must be a vec3`);
      assert.ok(profile[key].every(Number.isFinite), `${name}: invalid ${key}`);
    }
    assert.ok(profile.rain >= 0 && profile.rain <= 1, `${name}: rain outside 0..1`);
    assert.ok(profile.fogDensity > 0, `${name}: invalid fog density`);
  }
});
