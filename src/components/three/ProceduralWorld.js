import * as THREE from 'three';
import { PALETTE, gradeColors, lerpGrade } from './palette.js';
import {
  SCENE_PROFILES as DECLARATIVE_SCENE_PROFILES,
  SUPPORTED_CUES as DECLARATIVE_CUES,
  SUPPORTED_TRANSITIONS as DECLARATIVE_TRANSITIONS,
} from './sceneConfig.js';
import {
  beamFragmentShader,
  beamVertexShader,
  overlayFragmentShader,
  overlayVertexShader,
  particleFragmentShader,
  particleVertexShader,
  rainFragmentShader,
  rainVertexShader,
  skyFragmentShader,
  skyVertexShader,
  wetGroundFragmentShader,
  wetGroundVertexShader,
} from './shaders.js';

const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
const ZERO = new THREE.Vector3();

const DEFAULT_PROPS = Object.freeze({
  scene: 'street',
  sceneProgress: 0,
  transition: 'dissolve',
  visualEvent: null,
  isPlaying: false,
  reducedMotion: false,
});

const TRANSITION_STYLE = Object.freeze({
  dissolve: { veil: 0.72, flash: 0, warmth: 0, speed: 2.6 },
  'warm-fade': { veil: 0.78, flash: 0, warmth: 0.8, speed: 2.15 },
  'light-wipe': { veil: 0.64, flash: 0.06, warmth: 0.9, speed: 3.25 },
  'rain-wipe': { veil: 0.82, flash: 0, warmth: 0, speed: 3.0 },
  'flash-cut': { veil: 0.2, flash: 0.78, warmth: 0, speed: 6.5 },
});

/**
 * All storyboard names have an authored camera/composition, but they share a
 * small number of procedural sets.  This makes cuts feel like the same city
 * while still providing a different visual idea for every line.
 */
const ENGINE_SCENE_LAYOUT = Object.freeze({
  day: scene('dawn', 'city', [0.1, 2.55, 9.6], [0, 1.2, -2.5], [-1.1, 0, -0.6], 0.08, 0.006),
  street: scene('night', 'city', [0.1, 2.45, 9.2], [0, 1.2, -2], [-1.25, 0, -0.5], 0.66, 0.012),
  alley: scene('night', 'alley', [-0.15, 2.2, 7.0], [0, 1.15, -4], [-0.9, 0, -1.8], 0.74, 0.02),
  crossroad: scene('night', 'crossroad', [0, 4.4, 11.8], [0, 0.2, -5], [-0.7, 0, -1], 0.56, 0.012),
  room: scene('intimate', 'room', [0.2, 2.3, 7.0], [0, 1.45, 0], [-0.65, 0, 0.3], 0.25, 0.016),
  overpass: scene('night', 'overpass', [5.8, 3.25, 8.9], [0, 0.9, -3], [-0.2, 0.65, -1], 0.72, 0.016),
  busstop: scene('night', 'busstop', [-4.2, 2.45, 8.4], [-0.5, 1.1, -2.2], [-0.6, 0, -1.2], 0.7, 0.015),
  memory: scene('memory', 'memory', [0, 2.25, 7.4], [0, 1.1, -0.5], [-0.5, 0, -0.3], 0.2, 0.022),
  clocktower: scene('night', 'clock', [4.6, 3.3, 9.4], [0, 2.3, -3.2], [-0.45, 0, -1.1], 0.54, 0.014),
  bench: scene('memory', 'bench', [2.8, 2.0, 7.2], [0, 1.05, -1], [-0.4, 0, -0.65], 0.28, 0.018),
  citywalk: scene('night', 'city', [-4.8, 2.75, 8.3], [0, 1.15, -2.2], [-1.1, 0, -0.8], 0.62, 0.012),
  store: scene('intimate', 'store', [4.4, 2.2, 7.4], [0, 1.3, -1.4], [-0.6, 0, -0.8], 0.52, 0.017),
  platform: scene('night', 'platform', [-5.8, 2.65, 8.4], [0.3, 1.1, -2.6], [-0.55, 0, -0.9], 0.6, 0.017),
  window: scene('intimate', 'window', [0, 2.15, 6.5], [0, 1.45, -0.4], [-0.7, 0, 0.1], 0.82, 0.025),
  house: scene('intimate', 'house', [4.6, 2.7, 8.6], [0, 1.25, -1.8], [-0.7, 0, -0.9], 0.68, 0.018),
  neon: scene('neon', 'neon', [-4.7, 2.25, 7.6], [0, 1.1, -2.7], [-0.75, 0, -1], 0.86, 0.026),
  vigil: scene('night', 'house', [-6.2, 2.25, 9.2], [0.2, 1.15, -2], [-1.6, 0, 0.3], 0.58, 0.012),
  puddle: scene('night', 'puddle', [3.5, 1.05, 6.1], [0, 0.05, -1.6], [-0.45, 0, -0.7], 0.8, 0.026),
  rooftop: scene('night', 'rooftop', [3.8, 2.75, 7.7], [0, 1.15, -3], [-0.35, 0.2, -1.8], 0.69, 0.01),
  flashbeam: scene('night', 'flashbeam', [-3.8, 1.9, 6.7], [0, 1, -1.4], [-0.5, 0, -0.4], 0.48, 0.025),
  storm: scene('storm', 'storm', [0.2, 2.05, 7.6], [0, 1.0, -2.5], [-0.45, 0, -0.8], 1, 0.038),
  phonebooth: scene('neon', 'phonebooth', [4.4, 2.25, 7.6], [0, 1.15, -1.5], [-0.45, 0, -0.6], 0.86, 0.025),
  train: scene('night', 'train', [-4.8, 2.45, 8.2], [0, 1.05, -2.4], [-0.65, 0, -0.7], 0.64, 0.018),
  bridge: scene('night', 'bridge', [5.8, 2.8, 9.8], [0, 0.9, -4], [-0.55, 0, -1], 0.74, 0.016),
  taxi: scene('intimate', 'taxi', [0, 1.55, 6.2], [0, 1.15, -0.2], [-0.5, 0, -0.2], 0.74, 0.021),
  stairs: scene('night', 'stairs', [4.8, 3.5, 8.4], [0, 1.55, -2], [-0.6, 0.65, -1], 0.6, 0.016),
  cliff: scene('storm', 'cliff', [-5.6, 3.25, 9.2], [0, 1, -4.2], [-0.4, 0.55, -2.1], 0.62, 0.018),
  sunset: scene('dawn', 'sunset', [5.2, 2.5, 9.0], [0, 0.75, -3.2], [-0.55, 0, -1.2], 0.18, 0.012),
  mirror: scene('memory', 'mirror', [0, 2.2, 6.4], [0, 1.3, -0.5], [-0.6, 0, 0], 0.35, 0.02),
  boat: scene('memory', 'boat', [4.8, 2.25, 8.8], [0, 0.45, -3], [-0.25, 0.25, -1.9], 0.3, 0.011),
  // The finale returns to the same front door, now in dawn light. Reusing the
  // house set preserves the door pivot so `final-open` can complete the story.
  dawn: scene('dawn', 'house', [0, 2.55, 9.8], [0, 1.05, -3.6], [-0.5, 0, -1.2], 0.08, 0.007),
});

// The serialisable registry is the public contract and supplies grading,
// weather, lens and character intent.  Local layout coordinates remain tied to
// the geometry assembled below, so profiles can evolve without breaking a set.
const SCENE_CONFIG = Object.freeze(Object.fromEntries(
  Object.entries(DECLARATIVE_SCENE_PROFILES).map(([name, profile]) => {
    const layout = ENGINE_SCENE_LAYOUT[name] || ENGINE_SCENE_LAYOUT.street;
    return [name, {
      ...layout,
      grade: profile.grade,
      rain: profile.rain,
      wetness: profile.wetness,
      fov: profile.camera.fov,
      cameraDrift: profile.camera.drift,
      heroMode: profile.hero.mode,
      focalLight: profile.focalLight,
    }];
  }),
));

export {
  DECLARATIVE_CUES as SUPPORTED_CUES,
  DECLARATIVE_TRANSITIONS as SUPPORTED_TRANSITIONS,
};
export { SCENE_CONFIG as SCENE_PROFILES };

function scene(grade, set, camera, target, figure, rain, fogDensity) {
  return { grade, set, camera, target, figure, rain, fogDensity };
}

function clamp01(n) {
  return Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
}

function damping(rate, dt) {
  return 1 - Math.exp(-rate * dt);
}

function seededRandom(seed = 1) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function disposeMaterial(material, disposed) {
  if (!material || disposed.has(material)) return;
  disposed.add(material);
  for (const value of Object.values(material)) {
    if (value?.isTexture && !disposed.has(value)) {
      disposed.add(value);
      value.dispose();
    }
  }
  material.dispose?.();
}

function setObjectOpacity(object, opacity) {
  object.traverse((child) => {
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      if (!material) continue;
      material.transparent = opacity < 0.999 || material.userData.forceTransparent;
      material.opacity = opacity;
      material.depthWrite = opacity > 0.7;
    }
  });
}

function createQualityProfile() {
  if (typeof window === 'undefined') {
    return { tier: 'medium', pixelRatio: 1, maxPixelRatio: 1, rainCount: 520, particles: 120 };
  }
  const nav = window.navigator || {};
  const memory = nav.deviceMemory || 4;
  const cores = nav.hardwareConcurrency || 4;
  const mobile = window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth < 760;
  const low = memory <= 2 || cores <= 2;
  const high = !mobile && memory >= 8 && cores >= 8;
  const tier = low ? 'low' : high ? 'high' : 'medium';
  const maxPixelRatio = low ? 1 : mobile ? 1.25 : high ? 1.8 : 1.5;
  return {
    tier,
    pixelRatio: Math.min(window.devicePixelRatio || 1, maxPixelRatio),
    maxPixelRatio,
    rainCount: low ? 360 : mobile ? 620 : high ? 1200 : 820,
    particles: low ? 72 : high ? 190 : 124,
  };
}

class CueParticlePool {
  constructor(count, color, pixelRatio) {
    this.count = count;
    this.cursor = 0;
    this.positions = new Float32Array(count * 3);
    this.velocities = new Float32Array(count * 3);
    this.life = new Float32Array(count);
    this.maxLife = new Float32Array(count);
    this.size = new Float32Array(count);
    this.alpha = new Float32Array(count);
    this.geometry = new THREE.BufferGeometry();
    this.positionAttribute = new THREE.BufferAttribute(this.positions, 3);
    this.alphaAttribute = new THREE.BufferAttribute(this.alpha, 1);
    this.geometry.setAttribute('position', this.positionAttribute);
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.geometry.setAttribute('aAlpha', this.alphaAttribute);
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: 1 },
        uPixelRatio: { value: pixelRatio },
      },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 8;
  }

  emit(origin, amount, options = {}) {
    const {
      spread = 0.7,
      speed = 0.8,
      rise = 0.35,
      life = 1.1,
      size = 8,
      ring = false,
    } = options;
    for (let i = 0; i < amount; i += 1) {
      const index = this.cursor;
      this.cursor = (this.cursor + 1) % this.count;
      const i3 = index * 3;
      const angle = Math.random() * TAU;
      const radius = ring ? spread * (0.8 + Math.random() * 0.2) : spread * Math.random();
      this.positions[i3] = origin.x + Math.cos(angle) * radius;
      this.positions[i3 + 1] = origin.y + (Math.random() - 0.5) * spread * 0.35;
      this.positions[i3 + 2] = origin.z + Math.sin(angle) * radius * 0.45;
      const velocity = speed * (0.45 + Math.random() * 0.7);
      this.velocities[i3] = Math.cos(angle) * velocity;
      this.velocities[i3 + 1] = rise + Math.random() * speed;
      this.velocities[i3 + 2] = Math.sin(angle) * velocity * 0.5;
      this.life[index] = this.maxLife[index] = life * (0.75 + Math.random() * 0.45);
      this.size[index] = size * (0.55 + Math.random());
      this.alpha[index] = 1;
    }
    this.positionAttribute.needsUpdate = true;
    this.alphaAttribute.needsUpdate = true;
  }

  update(dt, motion = 1) {
    let changed = false;
    for (let i = 0; i < this.count; i += 1) {
      if (this.life[i] <= 0) continue;
      changed = true;
      this.life[i] = Math.max(0, this.life[i] - dt);
      const i3 = i * 3;
      this.positions[i3] += this.velocities[i3] * dt * motion;
      this.positions[i3 + 1] += this.velocities[i3 + 1] * dt * motion;
      this.positions[i3 + 2] += this.velocities[i3 + 2] * dt * motion;
      this.velocities[i3] *= Math.exp(-1.3 * dt);
      this.velocities[i3 + 1] -= 0.2 * dt * motion;
      this.velocities[i3 + 2] *= Math.exp(-1.3 * dt);
      const normalized = this.maxLife[i] ? this.life[i] / this.maxLife[i] : 0;
      this.alpha[i] = Math.sin(normalized * Math.PI) * Math.min(1, normalized * 4);
    }
    if (changed) {
      this.positionAttribute.needsUpdate = true;
      this.alphaAttribute.needsUpdate = true;
    }
  }

  setPixelRatio(value) {
    this.material.uniforms.uPixelRatio.value = value;
  }
}

class RipplePool {
  constructor(color) {
    this.group = new THREE.Group();
    this.ripples = Array.from({ length: 7 }, () => {
      const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      material.userData.forceTransparent = true;
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 5, 36), material);
      mesh.visible = false;
      mesh.userData.life = 0;
      mesh.userData.maxLife = 1;
      this.group.add(mesh);
      return mesh;
    });
    this.cursor = 0;
  }

  trigger(position, rotation, strength = 1) {
    const ripple = this.ripples[this.cursor];
    this.cursor = (this.cursor + 1) % this.ripples.length;
    ripple.visible = true;
    ripple.position.copy(position);
    ripple.rotation.copy(rotation || ZERO);
    ripple.scale.setScalar(0.6);
    ripple.material.opacity = 0.72;
    ripple.userData.life = ripple.userData.maxLife = 0.72 + strength * 0.28;
    ripple.userData.strength = strength;
  }

  update(dt) {
    for (const ripple of this.ripples) {
      if (ripple.userData.life <= 0) continue;
      ripple.userData.life -= dt;
      const p = 1 - Math.max(0, ripple.userData.life) / ripple.userData.maxLife;
      ripple.scale.setScalar(0.6 + p * (2.2 + ripple.userData.strength));
      ripple.material.opacity = Math.pow(1 - p, 1.6) * 0.68;
      if (ripple.userData.life <= 0) ripple.visible = false;
    }
  }
}

/**
 * Imperative Three.js engine consumed by the React canvas wrapper.
 *
 *   const world = new ProceduralWorld(canvas, props)
 *   world.setProps(nextProps)
 *   world.dispose()
 *
 * The engine owns its RAF and ResizeObserver, and remains safe if React Strict
 * Mode constructs/disposes it twice.
 */
export class ProceduralWorld {
  constructor(options, legacyInitialProps = {}) {
    const objectSignature = options && typeof options === 'object' && 'canvas' in options;
    const canvas = objectSignature ? options.canvas : options;
    const initialProps = objectSignature
      ? { ...legacyInitialProps, reducedMotion: Boolean(options.reducedMotion) }
      : legacyInitialProps;
    if (!canvas) throw new TypeError('ProceduralWorld requires a canvas element');
    this.canvas = canvas;
    // The object-form constructor is the React wrapper contract; React owns
    // resize/visibility/context subscriptions in that mode.  The legacy canvas
    // form remains self-managing for standalone embeds.
    this.externalLifecycle = objectSignature;
    this.onReady = objectSignature && typeof options.onReady === 'function' ? options.onReady : null;
    this.onError = objectSignature && typeof options.onError === 'function' ? options.onError : null;
    this.props = { ...DEFAULT_PROPS, ...initialProps };
    this.currentSceneName = SCENE_CONFIG[this.props.scene] ? this.props.scene : 'street';
    this.currentConfig = SCENE_CONFIG[this.currentSceneName];
    this.targetConfig = this.currentConfig;
    this.lastEventId = null;
    this.disposed = false;
    this.running = false;
    this.contextLost = false;
    this.raf = 0;
    this.lastFrame = 0;
    this.elapsed = 0;
    this.wallElapsed = 0;
    this.transitionTime = 0;
    this.smoothedSceneProgress = clamp01(this.props.sceneProgress);
    this.frameStats = { sum: 0, count: 0, coolDown: 0 };
    this.quality = createQualityProfile();
    this.grade = gradeColors(this.currentConfig.grade);
    this.targetGrade = gradeColors(this.currentConfig.grade);
    this.effects = {
      beat: 0,
      flash: 0,
      lightning: 0,
      warmth: 0,
      red: 0,
      veil: 0,
      wipe: -0.2,
      transitionSpeed: 3,
      shake: 0,
      drift: 0,
      driftTarget: 0,
      beam: 0,
      phone: 0,
      doorOpen: 0,
      doorTarget: 0,
      headBow: 0,
      row: 0,
      storm: 0,
      dawn: this.currentConfig.grade === 'dawn' ? 1 : 0,
    };

    this._onContextLost = this._onContextLost.bind(this);
    this._onContextRestored = this._onContextRestored.bind(this);
    this._onVisibility = this._onVisibility.bind(this);
    this._animate = this._animate.bind(this);

    try {
      this._createRenderer();
      this._createWorld();
      this._createOverlay();
      if (!this.externalLifecycle) this._installObservers();
      this._applyScene(this.currentSceneName, true);
      this.resize();
      this.start();
      if (this.props.visualEvent) this._triggerEvent(this.props.visualEvent);
      this.onReady?.({ renderer: this.renderer, quality: { ...this.quality } });
    } catch (error) {
      this.onError?.(error);
      throw error;
    }
  }

  _createRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: false,
      antialias: this.quality.tier !== 'low',
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.grade.exposure;
    this.renderer.setClearColor(PALETTE.ink, 1);
    this.renderer.setPixelRatio(this.quality.pixelRatio);
    this.renderer.autoClear = true;
  }

  _createWorld() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.ink);
    this.scene.fog = new THREE.FogExp2(this.grade.fog, this.currentConfig.fogDensity);
    this.portraitFovOffset = 0;
    this.targetFov = this.currentConfig.fov || 42;
    this.camera = new THREE.PerspectiveCamera(this.targetFov, 1, 0.08, 110);
    this.camera.position.fromArray(this.currentConfig.camera);
    this.cameraTarget = new THREE.Vector3().fromArray(this.currentConfig.target);
    this.targetCameraPosition = this.camera.position.clone();
    this.targetCameraTarget = this.cameraTarget.clone();

    this.world = new THREE.Group();
    this.scene.add(this.world);
    this._createSky();
    this._createGround();
    this._createLighting();
    this._createCity();
    this._createRain();
    this._createSets();
    this._createFigure();
    this._createEffects();
  }

  _createSky() {
    this.skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uLow: { value: this.grade.skyLow.clone() },
        uHigh: { value: this.grade.skyHigh.clone() },
        uAccent: { value: this.grade.accent.clone() },
        uTime: { value: 0 },
        uDawn: { value: this.effects.dawn },
        uLightning: { value: 0 },
      },
      vertexShader: skyVertexShader,
      fragmentShader: skyFragmentShader,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 18), this.skyMaterial);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
  }

  _createGround() {
    this.groundMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uBase: { value: new THREE.Color(PALETTE.wetAsphalt) },
        uSky: { value: this.grade.skyLow.clone() },
        uAccent: { value: this.grade.accent.clone() },
        uFog: { value: this.grade.fog.clone() },
        uTime: { value: 0 },
        uWetness: { value: 1 },
        uPulse: { value: 0 },
        uFogNear: { value: 7 },
        uFogFar: { value: 45 },
      },
      vertexShader: wetGroundVertexShader,
      fragmentShader: wetGroundFragmentShader,
    });
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 100, 1, 1), this.groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.set(0, -0.025, -15);
    this.ground.receiveShadow = false;
    this.world.add(this.ground);

    const curbMaterial = new THREE.MeshStandardMaterial({ color: PALETTE.pavement, roughness: 0.72, metalness: 0.05 });
    this.curbs = new THREE.Group();
    for (const side of [-1, 1]) {
      const pavement = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.18, 70), curbMaterial);
      pavement.position.set(side * 7.6, 0.04, -18);
      this.curbs.add(pavement);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 70), curbMaterial);
      curb.position.set(side * 4.45, 0.12, -18);
      this.curbs.add(curb);
    }
    this.world.add(this.curbs);

    this.waterMaterial = new THREE.MeshPhysicalMaterial({
      color: '#0b2537',
      roughness: 0.16,
      metalness: 0.26,
      transparent: true,
      opacity: 0.94,
      clearcoat: 0.75,
      clearcoatRoughness: 0.2,
    });
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(90, 80), this.waterMaterial);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.set(0, 0.02, -20);
    this.water.visible = false;
    this.world.add(this.water);
  }

  _createLighting() {
    this.hemisphere = new THREE.HemisphereLight(this.grade.key, this.grade.fog, 1.45);
    this.scene.add(this.hemisphere);
    this.keyLight = new THREE.DirectionalLight(this.grade.key, 1.9);
    this.keyLight.position.set(-4, 8, 5);
    this.scene.add(this.keyLight);
    this.fillLight = new THREE.PointLight(this.grade.fill, 23, 18, 2);
    this.fillLight.position.set(-3.5, 3, 2);
    this.scene.add(this.fillLight);
    this.accentLight = new THREE.PointLight(this.grade.accent, 30, 16, 2);
    this.accentLight.position.set(3.2, 2.4, -0.5);
    this.targetAccentPosition = this.accentLight.position.clone();
    this.scene.add(this.accentLight);
    this.phoneLight = new THREE.PointLight(PALETTE.windowCool, 0, 3.8, 2);
    this.phoneLight.position.set(-0.35, 1.36, 0.08);
    this.scene.add(this.phoneLight);
  }

  _createCity() {
    const random = seededRandom(880621);
    this.city = new THREE.Group();
    this.city.name = 'procedural-city';
    const count = this.quality.tier === 'low' ? 34 : 52;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({ color: '#101522', roughness: 0.82, metalness: 0.08 });
    this.buildings = new THREE.InstancedMesh(geometry, material, count);
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const position = new THREE.Vector3();
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 ? -1 : 1;
      const z = 10 - Math.floor(i / 2) * (1.35 + random() * 0.65);
      const width = 2.4 + random() * 4.7;
      const depth = 2.5 + random() * 3.8;
      const height = 3.5 + Math.pow(random(), 0.72) * 13;
      position.set(side * (7.2 + random() * 4.5), height / 2 - 0.02, z);
      scale.set(width, height, depth);
      matrix.compose(position, quaternion, scale);
      this.buildings.setMatrixAt(i, matrix);
    }
    this.buildings.instanceMatrix.needsUpdate = true;
    this.city.add(this.buildings);

    const windowCount = this.quality.tier === 'low' ? 120 : 260;
    const windowGeometry = new THREE.PlaneGeometry(0.24, 0.18);
    const windowMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.windowCool,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    windowMaterial.userData.forceTransparent = true;
    this.windows = new THREE.InstancedMesh(windowGeometry, windowMaterial, windowCount);
    for (let i = 0; i < windowCount; i += 1) {
      const side = i % 2 ? -1 : 1;
      const row = Math.floor(i / 2);
      const z = 8.5 - (row % 34) * 1.35 - random() * 0.6;
      const y = 1.2 + (Math.floor(row / 34) % 7) * 0.9 + random() * 0.18;
      position.set(side * (5.25 + random() * 0.75), y, z);
      quaternion.setFromAxisAngle(UP, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      scale.setScalar(0.65 + random() * 0.7);
      matrix.compose(position, quaternion, scale);
      this.windows.setMatrixAt(i, matrix);
      this.windows.setColorAt(i, new THREE.Color(random() > 0.75 ? PALETTE.sodium : PALETTE.windowCool));
    }
    this.windows.instanceMatrix.needsUpdate = true;
    if (this.windows.instanceColor) this.windows.instanceColor.needsUpdate = true;
    this.city.add(this.windows);
    this._createStreetLights(this.city);
    this.world.add(this.city);
  }

  _createStreetLights(parent) {
    const poleMaterial = new THREE.MeshStandardMaterial({ color: PALETTE.metal, roughness: 0.5, metalness: 0.7 });
    const bulbMaterial = new THREE.MeshBasicMaterial({ color: PALETTE.porch, toneMapped: false });
    const poleGeometry = new THREE.CylinderGeometry(0.035, 0.055, 3.4, 7);
    const bulbGeometry = new THREE.SphereGeometry(0.11, 9, 7);
    const count = this.quality.tier === 'low' ? 8 : 14;
    const poles = new THREE.InstancedMesh(poleGeometry, poleMaterial, count);
    const bulbs = new THREE.InstancedMesh(bulbGeometry, bulbMaterial, count);
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 ? -1 : 1;
      const z = 6 - Math.floor(i / 2) * 6.5;
      matrix.makeTranslation(side * 4.82, 1.7, z);
      poles.setMatrixAt(i, matrix);
      matrix.makeTranslation(side * 4.45, 3.28, z);
      bulbs.setMatrixAt(i, matrix);
    }
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    parent.add(poles, bulbs);
  }

  _createRain() {
    const random = seededRandom(197909);
    const count = this.quality.rainCount;
    const positions = new Float32Array(count * 3);
    const speed = new Float32Array(count);
    const phase = new Float32Array(count);
    const layer = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      positions[i3] = (random() - 0.5) * 34;
      positions[i3 + 1] = 0;
      positions[i3 + 2] = 12 - random() * 48;
      speed[i] = 5.8 + random() * 8.2;
      phase[i] = random() * 18;
      layer[i] = random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geometry.setAttribute('aLayer', new THREE.BufferAttribute(layer, 1));
    this.rainMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uFallDistance: { value: 18 },
        uTop: { value: 12 },
        uWind: { value: 0.045 },
        uPixelRatio: { value: this.quality.pixelRatio },
        uMotion: { value: 1 },
        uColor: { value: new THREE.Color(PALETTE.rain) },
        uOpacity: { value: this.currentConfig.rain },
      },
      vertexShader: rainVertexShader,
      fragmentShader: rainFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.rain = new THREE.Points(geometry, this.rainMaterial);
    this.rain.frustumCulled = false;
    this.rain.renderOrder = 6;
    this.world.add(this.rain);
  }

  _standard(colorValue, options = {}) {
    return new THREE.MeshStandardMaterial({
      color: colorValue,
      roughness: options.roughness ?? 0.72,
      metalness: options.metalness ?? 0.05,
      emissive: options.emissive ?? '#000000',
      emissiveIntensity: options.emissiveIntensity ?? 0,
      transparent: options.transparent ?? false,
      opacity: options.opacity ?? 1,
      side: options.side,
    });
  }

  _box(parent, size, position, material, rotation = null) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.fromArray(position);
    if (rotation) mesh.rotation.fromArray(rotation);
    parent.add(mesh);
    return mesh;
  }

  _createSets() {
    this.sets = {};
    const setNames = [...new Set(Object.values(SCENE_CONFIG).map((config) => config.set))];
    for (const name of setNames) {
      const group = new THREE.Group();
      group.name = `set-${name}`;
      group.visible = false;
      this.sets[name] = group;
      this.world.add(group);
    }
    this._buildHouseSet();
    this._buildInteriorSets();
    this._buildTransitSets();
    this._buildLandmarkSets();
    this._buildLandscapeSets();
  }

  _buildHouseSet() {
    const group = this.sets.house;
    const wall = this._standard('#252838', { roughness: 0.84 });
    const trim = this._standard('#565467', { roughness: 0.68 });
    this._box(group, [8.2, 5.2, 1.2], [0, 2.5, -4.6], wall);
    this._box(group, [8.6, 0.18, 1.5], [0, 5.14, -4.5], trim);
    for (const x of [-2.4, 2.4]) {
      const windowMat = new THREE.MeshBasicMaterial({ color: x > 0 ? '#d2a369' : '#627d9e', toneMapped: false });
      this._box(group, [1.45, 1.65, 0.06], [x, 2.75, -3.96], windowMat);
      this._box(group, [0.07, 1.72, 0.1], [x, 2.75, -3.9], trim);
      this._box(group, [1.5, 0.07, 0.1], [x, 2.75, -3.89], trim);
    }
    const doorFrame = this._standard('#6d5c51', { roughness: 0.48 });
    this._box(group, [1.6, 2.85, 0.18], [0, 1.43, -3.92], doorFrame);
    this.doorPivot = new THREE.Group();
    this.doorPivot.position.set(-0.7, 1.43, -3.79);
    const doorMat = this._standard('#382d2d', { roughness: 0.66 });
    const door = this._box(this.doorPivot, [1.38, 2.64, 0.12], [0.69, 0, 0], doorMat);
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 9, 7), this._standard(PALETTE.sodium, { metalness: 0.75, roughness: 0.25 }));
    handle.position.set(1.16, 0, 0.1);
    door.add(handle);
    group.add(this.doorPivot);
    this.doorLight = new THREE.PointLight(PALETTE.porch, 24, 9, 2);
    this.doorLight.position.set(0, 1.9, -2.95);
    group.add(this.doorLight);
    this.doorGlowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 3.2),
      new THREE.MeshBasicMaterial({ color: PALETTE.porch, transparent: true, opacity: 0.11, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.doorGlowPlane.material.userData.forceTransparent = true;
    this.doorGlowPlane.position.set(0, 1.6, -3.69);
    group.add(this.doorGlowPlane);
    const canopy = this._box(group, [2.5, 0.15, 1.3], [0, 3.15, -3.35], trim, [-0.08, 0, 0]);
    canopy.rotation.z = 0;
    group.add(this.ripples?.group || new THREE.Group());

    // Vigil is the same house seen from far across the road.
    this.sets.vigil?.add?.(group.clone());
  }

  _buildInteriorSets() {
    const room = this.sets.room;
    const wall = this._standard('#1c1d28', { roughness: 0.9 });
    this._box(room, [9, 5, 0.3], [0, 2.5, -3.4], wall);
    this._box(room, [0.25, 5, 8], [-4.4, 2.5, 0], wall);
    const windowMat = new THREE.MeshBasicMaterial({ color: '#345474', toneMapped: false });
    this._box(room, [2.8, 2.1, 0.05], [1.7, 2.9, -3.2], windowMat);
    this._box(room, [3.1, 0.08, 0.1], [1.7, 2.9, -3.1], this._standard('#777381'));
    this._box(room, [0.08, 2.25, 0.1], [1.7, 2.9, -3.1], this._standard('#777381'));
    this._box(room, [2.9, 0.58, 4.1], [-1.7, 0.38, -0.4], this._standard('#30313d', { roughness: 0.95 }));
    this._box(room, [1.3, 0.2, 1.1], [-1.7, 0.84, 0.8], this._standard('#a09686', { roughness: 1 }));

    this.sets.window.add(room.clone());
    const rainGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, 3.3),
      new THREE.MeshPhysicalMaterial({ color: PALETTE.glass, transparent: true, opacity: 0.33, roughness: 0.18, metalness: 0.1 }),
    );
    rainGlass.position.set(0.9, 2.45, -1.7);
    this.sets.window.add(rainGlass);

    const mirror = this.sets.mirror;
    this._box(mirror, [7.5, 4.7, 0.35], [0, 2.35, -3.5], wall);
    const mirrorSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 3.5),
      new THREE.MeshPhysicalMaterial({ color: '#586675', metalness: 0.72, roughness: 0.16, transparent: true, opacity: 0.78 }),
    );
    mirrorSurface.position.set(0.6, 2.45, -3.29);
    mirror.add(mirrorSurface);

    const memory = this.sets.memory;
    this._box(memory, [7.2, 0.18, 7], [0, 0.04, -1], this._standard('#322735', { roughness: 0.92 }));
    const frame = this._box(memory, [1.8, 1.35, 0.08], [0.75, 1.15, -1.5], this._standard('#8a694f', { metalness: 0.12, roughness: 0.55 }), [0.15, -0.18, 0.08]);
    frame.rotation.z = -0.14;
    this._box(memory, [1.42, 0.98, 0.04], [0.75, 1.15, -1.44], new THREE.MeshBasicMaterial({ color: '#ae8a7b' }), [0.15, -0.18, -0.06]);
  }

  _buildTransitSets() {
    const metal = this._standard(PALETTE.metal, { metalness: 0.72, roughness: 0.34 });
    const glass = new THREE.MeshPhysicalMaterial({ color: PALETTE.glass, transparent: true, opacity: 0.42, roughness: 0.16, metalness: 0.08 });
    const bus = this.sets.busstop;
    this._box(bus, [5.1, 0.13, 1.7], [0, 3.05, -2.7], metal);
    for (const x of [-2.35, 2.35]) this._box(bus, [0.09, 3, 0.1], [x, 1.5, -2.7], metal);
    this._box(bus, [4.7, 2.7, 0.05], [0, 1.65, -2.75], glass);
    this._box(bus, [3.2, 0.18, 0.65], [0, 0.7, -1.95], this._standard('#3b414e'));

    const platform = this.sets.platform;
    this._box(platform, [15, 0.28, 7], [0, 0.05, -3], this._standard('#262b35', { roughness: 0.88 }));
    for (const x of [-2.8, 2.8]) this._box(platform, [0.1, 3.3, 0.1], [x, 1.65, -3.4], metal);
    this._box(platform, [7.2, 0.18, 2.6], [0, 3.25, -3.4], metal);
    for (const x of [-2.2, 0, 2.2]) {
      this._box(platform, [1.2, 0.05, 0.5], [x, 3.05, -2.9], new THREE.MeshBasicMaterial({ color: '#d4c4a4', toneMapped: false }));
    }

    const train = this.sets.train;
    train.add(platform.clone());
    this.trainCar = new THREE.Group();
    this._box(this.trainCar, [15, 2.5, 2.65], [0, 1.45, -3.2], this._standard('#303744', { metalness: 0.68, roughness: 0.31 }));
    for (let i = -5; i <= 5; i += 2) {
      this._box(this.trainCar, [1.2, 0.88, 0.06], [i, 1.72, -1.85], new THREE.MeshBasicMaterial({ color: i % 4 ? '#8ca8bb' : '#c0a26d', toneMapped: false }));
    }
    train.add(this.trainCar);

    const taxi = this.sets.taxi;
    this._box(taxi, [5.5, 1.4, 2.6], [0, 0.9, -1.4], this._standard('#373a40', { metalness: 0.56, roughness: 0.25 }));
    this._box(taxi, [3.35, 1.1, 2.35], [-0.4, 1.8, -1.4], glass);
    this._box(taxi, [0.7, 0.2, 0.55], [0, 2.45, -1.4], new THREE.MeshBasicMaterial({ color: PALETTE.sodium, toneMapped: false }));

    const overpass = this.sets.overpass;
    this._box(overpass, [24, 0.45, 6], [0, 1.25, -4], this._standard('#30343c', { roughness: 0.9 }));
    for (const x of [-7, 0, 7]) this._box(overpass, [0.72, 3, 0.8], [x, -0.15, -4], this._standard('#292d35', { roughness: 1 }));
  }

  _buildLandmarkSets() {
    const concrete = this._standard(PALETTE.concrete, { roughness: 0.9 });
    const metal = this._standard(PALETTE.metal, { metalness: 0.67, roughness: 0.4 });
    const clock = this.sets.clock;
    this._box(clock, [3.4, 8.5, 2.2], [0, 4.25, -5], concrete);
    const faceMaterial = new THREE.MeshBasicMaterial({ color: '#d8cba9', toneMapped: false });
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.06, 48), faceMaterial);
    face.position.set(0, 5.8, -3.88);
    clock.add(face);
    for (let i = 0; i < 12; i += 1) {
      const tick = this._box(clock, [0.045, 0.18, 0.03], [Math.sin(i / 12 * TAU) * 0.79, 5.8 + Math.cos(i / 12 * TAU) * 0.79, -3.82], this._standard('#27242a'));
      tick.rotation.z = -i / 12 * TAU;
    }
    this.clockHands = new THREE.Group();
    this.clockHands.position.copy(face.position).z += 0.08;
    const hour = this._box(this.clockHands, [0.06, 0.55, 0.04], [0, 0.22, 0], this._standard('#16141a'));
    hour.rotation.z = 0.7;
    const minute = this._box(this.clockHands, [0.045, 0.78, 0.04], [0, 0.34, 0], this._standard('#16141a'));
    minute.rotation.z = -1.5;
    clock.add(this.clockHands);

    const bench = this.sets.bench;
    for (const y of [0.55, 0.83, 1.1]) this._box(bench, [3.8, 0.15, 0.32], [0, y, -2], this._standard('#5c493e', { roughness: 0.8 }));
    this._box(bench, [3.8, 0.15, 0.72], [0, 0.46, -1.65], this._standard('#5c493e', { roughness: 0.8 }));
    for (const x of [-1.55, 1.55]) this._box(bench, [0.12, 0.9, 0.12], [x, 0.25, -1.75], metal);

    const phone = this.sets.phonebooth;
    this._box(phone, [2.5, 0.16, 2.4], [0, 3.45, -2.1], metal);
    this._box(phone, [2.5, 0.16, 2.4], [0, 0.08, -2.1], metal);
    for (const x of [-1.16, 1.16]) for (const z of [-3.15, -1.05]) this._box(phone, [0.1, 3.3, 0.1], [x, 1.7, z], metal);
    this._box(phone, [2.25, 3.1, 0.05], [0, 1.7, -1.03], new THREE.MeshPhysicalMaterial({ color: PALETTE.glass, transparent: true, opacity: 0.4, roughness: 0.1 }));
    const phoneGlow = new THREE.PointLight(PALETTE.neonCyan, 18, 7, 2);
    phoneGlow.position.set(0, 2, -1);
    phone.add(phoneGlow);

    const store = this.sets.store;
    this._box(store, [9, 5.2, 1.2], [0, 2.55, -4.2], this._standard('#242431'));
    this._box(store, [6.2, 2.7, 0.06], [0, 1.62, -3.56], new THREE.MeshBasicMaterial({ color: '#6f6f77', toneMapped: false }));
    this._box(store, [6.5, 0.5, 0.15], [0, 3.36, -3.48], new THREE.MeshBasicMaterial({ color: PALETTE.neonRose, toneMapped: false }));

    const neon = this.sets.neon;
    const cyan = new THREE.MeshBasicMaterial({ color: PALETTE.neonCyan, toneMapped: false });
    const rose = new THREE.MeshBasicMaterial({ color: PALETTE.neonRose, toneMapped: false });
    for (let i = 0; i < 8; i += 1) {
      const x = i % 2 ? -4.9 : 4.9;
      const z = 5 - Math.floor(i / 2) * 5.7;
      this._box(neon, [0.12, 1.8 + (i % 3) * 0.3, 1.1], [x, 2.1, z], i % 3 ? cyan : rose);
    }

    const alley = this.sets.alley;
    this._box(alley, [5, 9, 38], [-5.4, 4.5, -10], this._standard('#151925'));
    this._box(alley, [5, 9, 38], [5.4, 4.5, -10], this._standard('#171922'));
    for (let i = 0; i < 7; i += 1) {
      this._box(alley, [8.5, 0.035, 0.035], [0, 4.4 - i * 0.26, 1 - i * 4.8], metal, [0, 0, i % 2 ? 0.08 : -0.08]);
    }
  }

  _buildLandscapeSets() {
    const bridge = this.sets.bridge;
    this._box(bridge, [9, 0.28, 48], [0, 1.1, -17], this._standard('#29313b', { roughness: 0.74 }));
    for (const side of [-1, 1]) {
      this._box(bridge, [0.09, 1.4, 48], [side * 4.1, 1.8, -17], this._standard(PALETTE.metal, { metalness: 0.72, roughness: 0.35 }));
      for (let z = 4; z > -38; z -= 4) this._box(bridge, [0.06, 1.4, 0.06], [side * 4.1, 1.8, z], this._standard(PALETTE.metal, { metalness: 0.72, roughness: 0.35 }));
    }

    const stairs = this.sets.stairs;
    for (let i = 0; i < 12; i += 1) this._box(stairs, [5.6, 0.22, 0.8], [0, i * 0.19, -i * 0.69 - 0.5], this._standard('#303541', { roughness: 0.94 }));

    const rooftop = this.sets.rooftop;
    this._box(rooftop, [18, 0.4, 16], [0, 0.05, -4], this._standard('#222832', { roughness: 0.9 }));
    this._box(rooftop, [18, 1.1, 0.4], [0, 0.65, -11.8], this._standard('#343a43', { roughness: 0.9 }));

    const cliff = this.sets.cliff;
    const rockMat = this._standard('#20242c', { roughness: 1 });
    for (let i = 0; i < 15; i += 1) {
      const random = seededRandom(301 + i);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + random() * 2.8, 0), rockMat);
      rock.scale.set(1.4 + random() * 2, 0.8 + random() * 1.8, 1 + random() * 2.2);
      rock.position.set((random() - 0.5) * 15, -0.2 + random() * 0.4, -1 - random() * 10);
      rock.rotation.set(random() * 2, random() * 2, random() * 2);
      cliff.add(rock);
    }

    const boat = this.sets.boat;
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.1, 4.3, 12, 1, false, 0, Math.PI), this._standard('#49382f', { roughness: 0.7 }));
    hull.rotation.set(0, 0, Math.PI / 2);
    hull.position.set(0, 0.48, -2.4);
    boat.add(hull);
    this.oar = this._box(boat, [4.2, 0.08, 0.16], [0.8, 1.0, -2.1], this._standard('#7a5a3f', { roughness: 0.7 }), [0, 0.1, -0.55]);

    const sunset = this.sets.sunset;
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffd4a0', toneMapped: false }));
    sun.position.set(1.8, 2.1, -18);
    sunset.add(sun);
    this.dawnSun = sun.clone();
    this.dawnSun.position.set(2.8, 6.2, -15);
    this.dawnSun.visible = false;
    this.world.add(this.dawnSun);

    const crossroad = this.sets.crossroad;
    for (const angle of [-0.48, 0, 0.48]) {
      const line = this._box(crossroad, [0.11, 0.018, 28], [0, 0.04, -11], new THREE.MeshBasicMaterial({ color: '#706f6c' }));
      line.rotation.y = angle;
    }

    const storm = this.sets.storm;
    this._box(storm, [0.12, 7.5, 0.12], [-2.4, 3.6, -3], this._standard('#424957', { metalness: 0.72 }));
    this._box(storm, [4.4, 0.08, 0.08], [-0.3, 6.8, -3], this._standard('#424957', { metalness: 0.72 }), [0, 0, -0.04]);

    const flashbeam = this.sets.flashbeam;
    this._box(flashbeam, [12, 5, 0.4], [0, 2.5, -5], this._standard('#151824'));
    const puddle = this.sets.puddle;
    const puddleMesh = new THREE.Mesh(new THREE.CircleGeometry(2.4, 48), new THREE.MeshPhysicalMaterial({ color: '#182f46', roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.72 }));
    puddleMesh.rotation.x = -Math.PI / 2;
    puddleMesh.scale.set(1.5, 0.55, 1);
    puddleMesh.position.set(0.4, 0.02, -1.2);
    puddle.add(puddleMesh);
  }

  _createFigure() {
    this.figure = new THREE.Group();
    this.figure.name = 'wanderer';
    const coat = this._standard(PALETTE.coat, {
      roughness: 0.83,
      emissive: '#101827',
      emissiveIntensity: 0.34,
    });
    const skin = this._standard(PALETTE.skin, { roughness: 0.78 });
    const hair = this._standard(PALETTE.silhouette, { roughness: 0.64 });
    const scarf = this._standard(PALETTE.scarf, { roughness: 0.95 });
    const pants = this._standard('#171c28', {
      roughness: 0.8,
      emissive: '#080c14',
      emissiveIntensity: 0.22,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 1.25, 10), coat);
    body.position.y = 1.15;
    this.figure.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), skin);
    head.scale.set(0.86, 1, 0.82);
    head.position.y = 2.05;
    this.figureHead = head;
    this.figure.add(head);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10, 0, TAU, 0, Math.PI * 0.58), hair);
    hairCap.position.set(0, 2.14, 0);
    this.figure.add(hairCap);
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.08, 7, 18), scarf);
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.set(0, 1.72, 0);
    this.figure.add(scarfRing);
    this.figureArms = [];
    for (const side of [-1, 1]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.38, 1.55, 0);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.05, 8), coat);
      arm.position.y = -0.45;
      arm.rotation.z = side * 0.1;
      armPivot.add(arm);
      this.figure.add(armPivot);
      this.figureArms.push(armPivot);
    }
    this.figureLegs = [];
    for (const side of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.18, 0.61, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.92, 8), pants);
      leg.position.y = -0.4;
      legPivot.add(leg);
      this.figure.add(legPivot);
      this.figureLegs.push(legPivot);
    }
    this.figure.scale.setScalar(0.82);
    this.world.add(this.figure);
  }

  _createEffects() {
    this.warmParticles = new CueParticlePool(this.quality.particles, PALETTE.porch, this.quality.pixelRatio);
    this.coolParticles = new CueParticlePool(this.quality.particles, PALETTE.neonCyan, this.quality.pixelRatio);
    this.redParticles = new CueParticlePool(Math.max(48, Math.floor(this.quality.particles * 0.6)), PALETTE.neonRed, this.quality.pixelRatio);
    this.world.add(this.warmParticles.points, this.coolParticles.points, this.redParticles.points);
    this.ripples = new RipplePool(PALETTE.porch);
    this.world.add(this.ripples.group);

    this.beamMaterial = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(PALETTE.porch) }, uOpacity: { value: 0 } },
      vertexShader: beamVertexShader,
      fragmentShader: beamFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.beam = new THREE.Mesh(new THREE.ConeGeometry(1.8, 7, 24, 1, true), this.beamMaterial);
    this.beam.position.set(1.4, 2.5, -0.2);
    this.beam.rotation.z = Math.PI / 2.7;
    this.beam.rotation.x = -0.35;
    this.beam.renderOrder = 4;
    this.world.add(this.beam);
  }

  _createOverlay() {
    this.overlayScene = new THREE.Scene();
    this.overlayCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.overlayMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uVeil: { value: 0 },
        uFlash: { value: 0 },
        uWarmth: { value: 0 },
        uRed: { value: 0 },
        uWipe: { value: -0.2 },
        uGrain: { value: this.quality.tier === 'low' ? 0.006 : 0.012 },
        uTime: { value: 0 },
      },
      vertexShader: overlayVertexShader,
      fragmentShader: overlayFragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const overlay = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.overlayMaterial);
    overlay.frustumCulled = false;
    this.overlayScene.add(overlay);
  }

  _installObservers() {
    this.canvas.addEventListener('webglcontextlost', this._onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this._onVisibility);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas.parentElement || this.canvas);
    } else if (typeof window !== 'undefined') {
      this.windowResize = () => this.resize();
      window.addEventListener('resize', this.windowResize, { passive: true });
    }
  }

  _onContextLost(event) {
    event.preventDefault();
    this.contextLost = true;
    this.stop();
  }

  _onContextRestored() {
    if (this.disposed) return;
    this.contextLost = false;
    this.lastFrame = 0;
    this.resize();
    this.start();
  }

  _onVisibility() {
    if (this.disposed) return;
    if (document.hidden) this.stop();
    else if (!this.contextLost) {
      this.lastFrame = 0;
      this.start();
    }
  }

  setProps(nextProps = {}) {
    if (this.disposed) return;
    const previousScene = this.props.scene;
    this.props = { ...this.props, ...nextProps };
    if (this.props.scene !== previousScene) this._applyScene(this.props.scene, false);
    const event = this.props.visualEvent;
    if (event && event.id !== this.lastEventId) this._triggerEvent(event);
    this.rainMaterial.uniforms.uMotion.value = this.props.reducedMotion ? 0.075 : 1;
  }

  // Alias makes the class ergonomic for wrappers that call `update(props)`.
  update(nextProps) {
    this.setProps(nextProps);
  }

  setState(nextState) {
    this.setProps(nextState);
  }

  _applyScene(name, immediate) {
    const validName = SCENE_CONFIG[name] ? name : 'street';
    const previousScene = this.currentSceneName;
    const enteringHouse = validName === 'house' && previousScene !== 'house';
    this.currentSceneName = validName;
    this.targetConfig = SCENE_CONFIG[validName];
    this.targetGrade = gradeColors(this.targetConfig.grade);
    const focalColor = PALETTE[this.targetConfig.focalLight?.color] || this.targetConfig.focalLight?.color;
    if (focalColor) this.targetGrade.accent.set(focalColor);
    this.targetCameraPosition.fromArray(this.targetConfig.camera);
    this.targetCameraTarget.fromArray(this.targetConfig.target);
    this.targetFov = (this.targetConfig.fov || 42) + this.portraitFovOffset;
    if (this.targetConfig.focalLight?.position) this.targetAccentPosition.fromArray(this.targetConfig.focalLight.position);
    for (const [setName, group] of Object.entries(this.sets)) group.visible = setName === this.targetConfig.set;
    this.water.visible = ['bridge', 'boat', 'sunset', 'cliff'].includes(validName);
    if (this.dawnSun) this.dawnSun.visible = validName === 'dawn';
    this.curbs.visible = !['room', 'window', 'memory', 'mirror', 'boat', 'sunset', 'dawn', 'cliff', 'taxi'].includes(validName);
    this.city.visible = !['room', 'window', 'memory', 'mirror', 'taxi'].includes(validName);
    this.figure.position.fromArray(this.targetConfig.figure);
    this.figure.rotation.y = validName === 'house' ? -0.25 : validName === 'vigil' ? 0.45 : -0.08;
    this.figure.visible = validName !== 'crossroad';
    this.effects.storm = this.targetConfig.grade === 'storm' ? 1 : 0;
    if (this.targetConfig.grade === 'dawn') this.effects.dawn = Math.max(this.effects.dawn, 0.5);
    // The post-chorus intentionally stays in one continuous house shot.  Door
    // state is reset only on a genuine arrival from a different scene, never on
    // repeated house lines/cues.
    if (enteringHouse) {
      this.effects.doorOpen = Math.min(this.effects.doorOpen, 0.12);
      this.effects.doorTarget = 0;
      this.effects.warmth = Math.max(this.effects.warmth, 0.14);
    }
    if (previousScene === 'dawn' && validName !== 'dawn') {
      this.effects.doorOpen = 0;
      this.effects.doorTarget = 0;
      this.effects.dawn = 0;
    }

    if (immediate) {
      this.currentConfig = this.targetConfig;
      this.grade = gradeColors(this.targetConfig.grade);
      this.camera.position.copy(this.targetCameraPosition);
      this.cameraTarget.copy(this.targetCameraTarget);
      return;
    }
    const style = TRANSITION_STYLE[this.props.transition] || TRANSITION_STYLE.dissolve;
    this.effects.veil = Math.max(this.effects.veil, style.veil);
    this.effects.flash = Math.max(this.effects.flash, style.flash);
    this.effects.warmth = Math.max(this.effects.warmth, style.warmth * 0.45);
    this.effects.wipe = this.props.transition === 'light-wipe' ? -0.25 : 1.25;
    this.effects.transitionSpeed = style.speed;
    this.transitionTime = 1;
  }

  _triggerEvent(event) {
    if (!event || event.id === this.lastEventId) return;
    this.lastEventId = event.id;
    const intensity = clamp01(event.intensity ?? 0.55);
    const reduced = Boolean(this.props.reducedMotion);
    const amount = (base) => Math.max(2, Math.round(base * (0.45 + intensity * 0.7) * (reduced ? 0.45 : 1)));
    const figureOrigin = this.figure.position.clone().add(new THREE.Vector3(0, 1.15, 0));
    const doorOrigin = new THREE.Vector3(0, 1.6, -3.55);
    this.effects.beat = Math.max(this.effects.beat, intensity);

    switch (event.type) {
      case 'knock':
        this.effects.doorTarget = Math.max(this.effects.doorTarget, 0.04);
        this.ripples.trigger(doorOrigin, new THREE.Euler(0, 0, 0), 0.65 + intensity);
        this.warmParticles.emit(doorOrigin, amount(14), { spread: 0.24, speed: 0.38, rise: 0.15, life: 0.75, size: 7, ring: true });
        this.effects.beat = 1;
        break;
      case 'heartbeat-knock':
        this.effects.doorTarget = Math.max(this.effects.doorTarget, 0.05);
        this.effects.red = Math.max(this.effects.red, 0.5);
        this.effects.shake = reduced ? 0 : Math.max(this.effects.shake, 0.055);
        this.ripples.trigger(doorOrigin, new THREE.Euler(0, 0, 0), 1.25);
        this.redParticles.emit(figureOrigin, amount(18), { spread: 0.38, speed: 0.3, rise: 0.38, life: 1.0, size: 8, ring: true });
        break;
      case 'door-open':
        this.effects.doorTarget = Math.max(this.effects.doorTarget, 0.28);
        this.effects.warmth = Math.max(this.effects.warmth, 0.72);
        this.warmParticles.emit(doorOrigin, amount(24), { spread: 0.8, speed: 0.42, rise: 0.65, life: 1.8, size: 9 });
        break;
      case 'final-open':
        this.effects.doorTarget = 1;
        this.effects.dawn = 1;
        this.effects.warmth = 1;
        this.warmParticles.emit(doorOrigin, amount(58), { spread: 1.4, speed: 0.6, rise: 0.8, life: 2.4, size: 11 });
        break;
      case 'arrive-door':
      case 'approach-door':
        this.effects.warmth = Math.max(this.effects.warmth, 0.28);
        break;
      case 'echo-over':
        this.ripples.trigger(doorOrigin, new THREE.Euler(0, 0, 0), 0.7);
        break;
      case 'love-fade':
        this.effects.warmth *= 0.5;
        break;
      case 'phone-glow':
      case 'phone-check':
        this.effects.phone = 1;
        this.coolParticles.emit(figureOrigin, amount(10), { spread: 0.3, speed: 0.18, rise: 0.25, life: 1.2, size: 6 });
        break;
      case 'blood-pulse':
        this.effects.red = 1;
        this.redParticles.emit(figureOrigin, amount(34), { spread: 0.6, speed: 0.65, rise: 0.25, life: 1.25, size: 9, ring: true });
        break;
      case 'smoke':
        this.coolParticles.emit(figureOrigin, amount(36), { spread: 0.8, speed: 0.12, rise: 0.65, life: 2.7, size: 16 });
        break;
      case 'dust-beam':
        this.effects.beam = 1;
        this.warmParticles.emit(new THREE.Vector3(0.3, 1.4, -1), amount(42), { spread: 1.8, speed: 0.12, rise: 0.18, life: 2.2, size: 7 });
        break;
      case 'page-turn':
        this.warmParticles.emit(new THREE.Vector3(-1.7, 1.4, -1.2), amount(32), { spread: 1.3, speed: 0.85, rise: 0.3, life: 2.0, size: 9 });
        break;
      case 'bury-memory':
        this.effects.headBow = Math.max(this.effects.headBow, 0.75);
        this.warmParticles.emit(new THREE.Vector3(0.7, 0.45, -1.2), amount(16), { spread: 0.42, speed: 0.08, rise: 0.12, life: 2.4, size: 6 });
        break;
      case 'late-clock':
        this.effects.driftTarget = Math.max(this.effects.driftTarget, 0.35);
        this.coolParticles.emit(new THREE.Vector3(0, 5.8, -3.7), amount(8), { spread: 0.34, speed: 0.12, rise: 0.08, life: 1.4, size: 5, ring: true });
        break;
      case 'rewind-restart':
        this.effects.warmth = Math.max(this.effects.warmth, 0.42);
        this.warmParticles.emit(figureOrigin, amount(18), { spread: 0.65, speed: 0.22, rise: 0.25, life: 1.8, size: 7, ring: true });
        break;
      case 'return-route':
        this.effects.driftTarget = 0;
        this.effects.warmth = Math.max(this.effects.warmth, 0.24);
        break;
      case 'question':
        this.ripples.trigger(new THREE.Vector3(0.4, 0.06, -1.2), new THREE.Euler(Math.PI / 2, 0, 0), 0.85);
        this.effects.headBow = Math.max(this.effects.headBow, 0.5);
        break;
      case 'pain-fade':
        this.effects.red = Math.max(this.effects.red, 0.32);
        this.effects.headBow = Math.max(this.effects.headBow, 0.55);
        break;
      case 'row-forward':
        this.effects.row = 1;
        this.coolParticles.emit(new THREE.Vector3(0.7, 0.2, -2.2), amount(22), { spread: 0.7, speed: 0.6, rise: 0.18, life: 1.3, size: 8 });
        break;
      case 'apology':
      case 'apology-reflection':
        this.effects.headBow = 1;
        break;
      case 'rescue-light':
        this.effects.beam = 1;
        this.effects.dawn = Math.max(this.effects.dawn, 0.52);
        this.effects.warmth = Math.max(this.effects.warmth, 0.55);
        break;
      case 'lost-drift':
        this.effects.driftTarget = 0.55;
        break;
      case 'lost-echo':
      case 'ghost-trail':
        this.effects.driftTarget = 0.9;
        this.coolParticles.emit(figureOrigin, amount(16), { spread: 0.5, speed: 0.12, rise: 0.2, life: 2.2, size: 10 });
        break;
      case 'cliff-wind':
        this.effects.driftTarget = 0.7;
        break;
      case 'hurt-storm':
        this.effects.lightning = 0.65;
        this.effects.shake = reduced ? 0 : 0.16;
        break;
      case 'metaphor-distort':
        this.effects.flash = Math.max(this.effects.flash, 0.32);
        this.effects.shake = reduced ? 0 : 0.1;
        break;
      case 'night-fall':
        this.coolParticles.emit(figureOrigin, amount(12), { spread: 1, speed: 0.12, rise: 0.14, life: 2.1, size: 6 });
        break;
      default:
        // Generic lyric beats affect only lighting; no camera kick on every word.
        break;
    }
  }

  _update(dt, wallDt) {
    const playing = Boolean(this.props.isPlaying);
    const reduced = Boolean(this.props.reducedMotion);
    const motion = reduced ? 0.12 : 1;
    const activeDt = playing ? dt : 0;
    this.elapsed += activeDt;
    this.wallElapsed += wallDt;

    this.currentConfig = this.targetConfig;
    lerpGrade(this.grade, this.targetGrade, damping(2.6, dt));
    const cameraEase = damping(this.transitionTime > 0 ? 3.1 : 1.25, dt);
    this.camera.position.lerp(this.targetCameraPosition, cameraEase);
    this.cameraTarget.lerp(this.targetCameraTarget, cameraEase);
    const nextFov = this.camera.fov + (this.targetFov - this.camera.fov) * cameraEase;
    if (Math.abs(nextFov - this.camera.fov) > 0.001) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    const rawProgress = clamp01(this.props.sceneProgress);
    if (rawProgress < this.smoothedSceneProgress - 0.55) this.smoothedSceneProgress = rawProgress;
    else this.smoothedSceneProgress += (rawProgress - this.smoothedSceneProgress) * damping(8.5, dt);
    const progress = this.smoothedSceneProgress;
    const authoredDrift = this.targetConfig.cameraDrift ?? 0.2;
    const sway = reduced ? 0 : (Math.sin(this.elapsed * 0.28) * 0.028 + Math.sin(this.elapsed * 0.073) * 0.018) * (0.45 + authoredDrift * 1.8);
    const drift = this.effects.drift * (0.05 + progress * 0.035);
    const shake = this.effects.shake;
    const shakeX = shake > 0 ? Math.sin(this.wallElapsed * 71) * shake : 0;
    const shakeY = shake > 0 ? Math.sin(this.wallElapsed * 89 + 1.1) * shake * 0.55 : 0;
    this.camera.position.x += sway + drift + shakeX;
    this.camera.position.y += shakeY;
    this.camera.lookAt(this.cameraTarget);

    this.sky.position.copy(this.camera.position);
    this.skyMaterial.uniforms.uTime.value = this.elapsed;
    this.skyMaterial.uniforms.uLow.value.copy(this.grade.skyLow);
    this.skyMaterial.uniforms.uHigh.value.copy(this.grade.skyHigh);
    this.skyMaterial.uniforms.uAccent.value.copy(this.grade.accent);
    this.skyMaterial.uniforms.uDawn.value = this.effects.dawn;
    this.skyMaterial.uniforms.uLightning.value = this.effects.lightning;

    this.scene.fog.color.copy(this.grade.fog);
    this.scene.fog.density += (this.targetConfig.fogDensity - this.scene.fog.density) * damping(2.2, dt);
    this.hemisphere.color.copy(this.grade.key);
    this.hemisphere.groundColor.copy(this.grade.fog);
    this.keyLight.color.copy(this.grade.key);
    this.fillLight.color.copy(this.grade.fill);
    this.accentLight.color.copy(this.grade.accent);
    this.accentLight.position.lerp(this.targetAccentPosition, damping(1.8, dt));
    this.keyLight.intensity = 1.35 + this.effects.lightning * 5 + this.effects.beat * 0.22;
    this.accentLight.intensity = 12 + (this.targetConfig.focalLight?.intensity || 2) * 5 + this.effects.warmth * 26 + this.effects.beat * 8;
    this.renderer.toneMappingExposure += (this.grade.exposure + this.effects.flash * 0.12 - this.effects.red * 0.04 - this.renderer.toneMappingExposure) * damping(2.6, dt);

    this.groundMaterial.uniforms.uTime.value = this.elapsed;
    this.groundMaterial.uniforms.uSky.value.copy(this.grade.skyLow);
    this.groundMaterial.uniforms.uAccent.value.copy(this.grade.accent);
    this.groundMaterial.uniforms.uFog.value.copy(this.grade.fog);
    this.groundMaterial.uniforms.uPulse.value = this.effects.beat + this.effects.red * 0.5;
    this.groundMaterial.uniforms.uWetness.value += ((this.targetConfig.wetness ?? 1) - this.groundMaterial.uniforms.uWetness.value) * damping(2.4, dt);
    this.rainMaterial.uniforms.uTime.value = this.elapsed;
    this.rainMaterial.uniforms.uOpacity.value += (this.targetConfig.rain - this.rainMaterial.uniforms.uOpacity.value) * damping(3.2, dt);
    this.rainMaterial.uniforms.uWind.value = 0.035 + this.effects.storm * 0.09 + Math.sin(this.elapsed * 0.1) * 0.012;
    this.rainMaterial.uniforms.uMotion.value = reduced ? 0.075 : 1;

    this.effects.drift += (this.effects.driftTarget - this.effects.drift) * damping(1.5, dt);
    this.effects.driftTarget *= Math.exp(-0.28 * dt);
    this.effects.beat *= Math.exp(-5.2 * dt);
    this.effects.flash *= Math.exp(-6.2 * dt);
    this.effects.lightning *= Math.exp(-7.4 * dt);
    this.effects.warmth *= Math.exp(-0.75 * dt);
    this.effects.red *= Math.exp(-3.7 * dt);
    this.effects.shake *= Math.exp(-8.5 * dt);
    this.effects.beam *= Math.exp(-1.25 * dt);
    this.effects.phone *= Math.exp(-2.0 * dt);
    this.effects.headBow *= Math.exp(-1.5 * dt);
    this.effects.row *= Math.exp(-2.6 * dt);
    if (this.targetConfig.grade !== 'dawn') this.effects.dawn *= Math.exp(-0.32 * dt);

    this.effects.doorOpen += (this.effects.doorTarget - this.effects.doorOpen) * damping(3.4, dt);
    if (this.effects.doorTarget < 0.1) this.effects.doorTarget *= Math.exp(-3 * dt);
    if (this.doorPivot) this.doorPivot.rotation.y = -this.effects.doorOpen * 1.18;
    if (this.doorLight) this.doorLight.intensity = 18 + this.effects.doorOpen * 75 + this.effects.warmth * 20;
    if (this.doorGlowPlane) {
      this.doorGlowPlane.material.opacity = 0.08 + this.effects.doorOpen * 0.34 + this.effects.warmth * 0.08;
      this.doorGlowPlane.scale.x = 1 + this.effects.doorOpen * 1.4;
    }
    this.phoneLight.intensity = this.effects.phone * 28;
    this.beamMaterial.uniforms.uOpacity.value = this.effects.beam * 0.24;

    this._updateFigure(activeDt, motion, progress);
    this._updateSetMotion(activeDt, motion, progress);
    this.warmParticles.update(activeDt, motion);
    this.coolParticles.update(activeDt, motion);
    this.redParticles.update(activeDt, motion);
    this.ripples.update(activeDt);

    if (this.effects.veil > 0.001) this.effects.veil *= Math.exp(-this.effects.transitionSpeed * dt);
    if (this.props.transition === 'light-wipe' && this.effects.veil > 0.005) this.effects.wipe += dt * 2.25;
    this.transitionTime = Math.max(0, this.transitionTime - dt * 1.6);
    this.overlayMaterial.uniforms.uVeil.value = this.effects.veil;
    this.overlayMaterial.uniforms.uFlash.value = this.effects.flash;
    this.overlayMaterial.uniforms.uWarmth.value = this.effects.warmth;
    this.overlayMaterial.uniforms.uRed.value = this.effects.red;
    this.overlayMaterial.uniforms.uWipe.value = this.effects.wipe;
    this.overlayMaterial.uniforms.uTime.value = this.wallElapsed;
  }

  _updateFigure(dt, motion, progress) {
    const walking = ['walk', 'climb'].includes(this.targetConfig.heroMode)
      || ['street', 'alley', 'citywalk', 'neon', 'bridge', 'stairs'].includes(this.currentSceneName);
    const phase = this.elapsed * 3.2 + progress * TAU * 1.4;
    const gait = walking ? Math.sin(phase) * 0.36 * motion : 0;
    this.figureLegs[0].rotation.x = gait;
    this.figureLegs[1].rotation.x = -gait;
    this.figureArms[0].rotation.x = -gait * 0.56;
    this.figureArms[1].rotation.x = gait * 0.56;
    if (this.currentSceneName === 'house' && this.effects.beat > 0.4) {
      this.figureArms[1].rotation.x = -1.1 - this.effects.beat * 0.3;
      this.figureArms[1].rotation.z = -0.42;
    } else {
      this.figureArms[1].rotation.z *= Math.exp(-5 * dt);
    }
    this.figure.position.y = this.targetConfig.figure[1] + (walking ? Math.abs(Math.sin(phase)) * 0.035 * motion : Math.sin(this.elapsed * 1.35) * 0.012 * motion);
    this.figure.rotation.z = -this.effects.headBow * 0.06;
    this.figureHead.rotation.x = this.effects.headBow * 0.38;
  }

  _updateSetMotion(dt, motion, progress) {
    if (this.trainCar && this.currentSceneName === 'train') {
      this.trainCar.position.x = 8 - ((this.elapsed * 3.5) % 26);
    }
    if (this.clockHands && this.currentSceneName === 'clocktower') {
      this.clockHands.rotation.z -= dt * 0.03 * motion;
    }
    if (this.oar && this.currentSceneName === 'boat') {
      this.oar.rotation.z = -0.55 + Math.sin(this.elapsed * 0.9) * 0.2 * motion + this.effects.row * 0.55;
      this.oar.rotation.x = this.effects.row * 0.2;
    }
    if (this.water.visible) {
      this.water.position.y = 0.018 + Math.sin(this.elapsed * 0.48) * 0.012 * motion;
      this.waterMaterial.opacity = 0.9 + Math.sin(this.elapsed * 0.27) * 0.03;
    }
    if (this.currentSceneName === 'stairs') this.figure.position.y += progress * 1.35;
  }

  _render() {
    if (this.contextLost || this.disposed) return;
    this.renderer.autoClear = true;
    this.renderer.render(this.scene, this.camera);
    this.renderer.autoClear = false;
    this.renderer.render(this.overlayScene, this.overlayCamera);
    this.renderer.autoClear = true;
  }

  _animate(now) {
    if (!this.running || this.disposed) return;
    this.raf = requestAnimationFrame(this._animate);
    if (!this.lastFrame) this.lastFrame = now;
    const frameMs = Math.min(100, Math.max(0, now - this.lastFrame));
    this.lastFrame = now;
    const dt = Math.min(0.05, frameMs / 1000);
    try {
      this._update(dt, dt);
      this._render();
      this._samplePerformance(frameMs);
    } catch (error) {
      this.stop();
      this.onError?.(error);
    }
  }

  _samplePerformance(frameMs) {
    if (!this.props.isPlaying || this.quality.pixelRatio <= 0.76) return;
    const stats = this.frameStats;
    if (stats.coolDown > 0) {
      stats.coolDown -= 1;
      return;
    }
    stats.sum += frameMs;
    stats.count += 1;
    if (stats.count < 120) return;
    const average = stats.sum / stats.count;
    stats.sum = 0;
    stats.count = 0;
    if (average > 22.5) {
      this.quality.pixelRatio = Math.max(0.75, this.quality.pixelRatio - 0.18);
      this.renderer.setPixelRatio(this.quality.pixelRatio);
      this.rainMaterial.uniforms.uPixelRatio.value = this.quality.pixelRatio;
      this.warmParticles.setPixelRatio(this.quality.pixelRatio);
      this.coolParticles.setPixelRatio(this.quality.pixelRatio);
      this.redParticles.setPixelRatio(this.quality.pixelRatio);
      this.resize();
      stats.coolDown = 360;
    }
  }

  resize(width, height, dpr) {
    if (this.disposed || !this.renderer) return;
    if (Number.isFinite(dpr) && dpr > 0) {
      const nextPixelRatio = Math.max(0.65, Math.min(dpr, this.quality.maxPixelRatio));
      if (Math.abs(nextPixelRatio - this.quality.pixelRatio) > 0.01) {
        this.quality.pixelRatio = nextPixelRatio;
        this.renderer.setPixelRatio(this.quality.pixelRatio);
        this.rainMaterial.uniforms.uPixelRatio.value = this.quality.pixelRatio;
        this.warmParticles.setPixelRatio(this.quality.pixelRatio);
        this.coolParticles.setPixelRatio(this.quality.pixelRatio);
        this.redParticles.setPixelRatio(this.quality.pixelRatio);
      }
    }
    const parent = this.canvas.parentElement;
    const nextWidth = Math.max(1, Math.floor(width || parent?.clientWidth || this.canvas.clientWidth || 1));
    const nextHeight = Math.max(1, Math.floor(height || parent?.clientHeight || this.canvas.clientHeight || 1));
    const drawing = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const expectedWidth = Math.floor(nextWidth * this.quality.pixelRatio);
    const expectedHeight = Math.floor(nextHeight * this.quality.pixelRatio);
    if (drawing.x !== expectedWidth || drawing.y !== expectedHeight) this.renderer.setSize(nextWidth, nextHeight, false);
    this.canvas.style.width = `${nextWidth}px`;
    this.canvas.style.height = `${nextHeight}px`;
    this.camera.aspect = nextWidth / nextHeight;
    // Slightly wider lens on portrait screens keeps the environment legible.
    this.portraitFovOffset = nextWidth / nextHeight < 0.8 ? 8 : 0;
    this.targetFov = (this.targetConfig.fov || 42) + this.portraitFovOffset;
    this.camera.fov = this.targetFov;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.running || this.disposed || this.contextLost) return;
    this.running = true;
    this.lastFrame = 0;
    this.raf = requestAnimationFrame(this._animate);
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    this.resizeObserver?.disconnect();
    if (this.windowResize && typeof window !== 'undefined') window.removeEventListener('resize', this.windowResize);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this._onVisibility);
    this.canvas.removeEventListener('webglcontextlost', this._onContextLost, false);
    this.canvas.removeEventListener('webglcontextrestored', this._onContextRestored, false);

    const disposed = new Set();
    const disposeTree = (root) => root?.traverse((object) => {
      if (object.geometry && !disposed.has(object.geometry)) {
        disposed.add(object.geometry);
        object.geometry.dispose?.();
      }
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) disposeMaterial(material, disposed);
    });
    disposeTree(this.scene);
    disposeTree(this.overlayScene);
    this.renderer.renderLists?.dispose?.();
    this.renderer.dispose();
    this.scene.clear();
    this.overlayScene.clear();
  }
}

export default ProceduralWorld;
