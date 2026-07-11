// Shader source is kept framework-free so the engine can reuse it for WebGL1
// and WebGL2 renderers.  No derivatives or texture lookups are required.

export const skyVertexShader = /* glsl */`
  varying vec3 vWorld;
  varying vec3 vViewDirection;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vViewDirection = normalize(world.xyz - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const skyFragmentShader = /* glsl */`
  precision highp float;
  uniform vec3 uLow;
  uniform vec3 uHigh;
  uniform vec3 uAccent;
  uniform float uTime;
  uniform float uDawn;
  uniform float uLightning;
  varying vec3 vWorld;
  varying vec3 vViewDirection;

  float hash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    float h = clamp(vViewDirection.y * 0.62 + 0.46, 0.0, 1.0);
    vec3 col = mix(uLow, uHigh, smoothstep(0.0, 0.88, h));

    // Large, slow cloud masses.  Their movement is intentionally subtle so the
    // sky reads as atmosphere rather than procedural noise.
    float cloudA = sin(vViewDirection.x * 8.0 + uTime * 0.018)
                 * sin(vViewDirection.z * 7.0 - uTime * 0.011);
    float cloudB = sin(vViewDirection.x * 17.0 - vViewDirection.z * 11.0 + uTime * 0.009);
    float cloud = smoothstep(0.18, 0.78, cloudA * 0.54 + cloudB * 0.24 + 0.45);
    col = mix(col, col * vec3(0.62, 0.68, 0.78), cloud * (0.2 - uDawn * 0.08));

    float horizon = exp(-abs(vViewDirection.y + 0.055) * 11.0);
    col += uAccent * horizon * (0.055 + uDawn * 0.2);

    // Sparse stable stars, extinguished as dawn arrives.
    vec3 starCell = floor(normalize(vViewDirection) * 410.0);
    float star = step(0.9962, hash(starCell));
    float twinkle = 0.72 + 0.28 * sin(uTime * 1.5 + hash(starCell + 7.0) * 18.0);
    col += vec3(star * twinkle * (1.0 - uDawn) * smoothstep(0.2, 0.7, h));
    col += vec3(uLightning * 0.56);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const wetGroundVertexShader = /* glsl */`
  varying vec2 vUv;
  varying vec3 vWorld;
  varying float vViewDepth;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mv = viewMatrix * world;
    vViewDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const wetGroundFragmentShader = /* glsl */`
  precision highp float;
  uniform vec3 uBase;
  uniform vec3 uSky;
  uniform vec3 uAccent;
  uniform vec3 uFog;
  uniform float uTime;
  uniform float uWetness;
  uniform float uPulse;
  uniform float uFogNear;
  uniform float uFogFar;
  varying vec2 vUv;
  varying vec3 vWorld;
  varying float vViewDepth;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 p = vWorld.xz;
    float grain = hash(floor(p * 11.0)) * 0.025;
    float lane = smoothstep(0.485, 0.498, abs(fract(p.x * 0.075 + 0.5) - 0.5));
    float sheen = pow(1.0 - clamp(abs(normalize(vWorld - cameraPosition).y), 0.0, 1.0), 2.1);
    float brokenReflection = 0.55 + 0.45 * sin(p.x * 3.2 + sin(p.y * 1.7) + uTime * 0.09);

    vec2 cell = floor((p + vec2(50.0)) * 0.55);
    vec2 local = fract((p + vec2(50.0)) * 0.55) - 0.5;
    float ringAge = fract(uTime * 0.26 + hash(cell));
    float ringRadius = ringAge * 0.48;
    float ring = 1.0 - smoothstep(0.018, 0.065, abs(length(local) - ringRadius));
    ring *= (1.0 - ringAge) * step(0.72, hash(cell + 4.1));

    vec3 col = uBase * (0.88 + grain);
    col = mix(col, uSky, sheen * uWetness * (0.18 + brokenReflection * 0.12));
    col += uAccent * (ring * 0.08 * uWetness + uPulse * 0.055 * sheen);
    col += lane * vec3(0.018);
    float fog = smoothstep(uFogNear, uFogFar, vViewDepth);
    col = mix(col, uFog, fog * 0.92);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const rainVertexShader = /* glsl */`
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aLayer;
  uniform float uTime;
  uniform float uFallDistance;
  uniform float uTop;
  uniform float uWind;
  uniform float uPixelRatio;
  uniform float uMotion;
  varying float vAlpha;
  varying float vLayer;
  void main() {
    vec3 p = position;
    float fall = mod(aPhase + uTime * aSpeed * uMotion, uFallDistance);
    p.y = uTop - fall;
    p.x += fall * uWind + sin(aPhase * 13.7 + uTime * 0.13) * 0.07;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float perspective = clamp(10.0 / max(1.0, -mv.z), 0.45, 2.4);
    gl_PointSize = (7.0 + aLayer * 7.0) * uPixelRatio * perspective;
    gl_Position = projectionMatrix * mv;
    vLayer = aLayer;
    vAlpha = (0.16 + aLayer * 0.42) * (1.0 - smoothstep(2.0, 42.0, -mv.z));
  }
`;

export const rainFragmentShader = /* glsl */`
  // Match the vertex-stage precision for uniforms shared across stages.
  // Some WebGL2 drivers reject the program when uWind is highp in the vertex
  // shader but mediump here, even though many desktop drivers accept it.
  precision highp float;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uWind;
  varying float vAlpha;
  varying float vLayer;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    p.x -= p.y * uWind * 0.7;
    float line = 1.0 - smoothstep(0.025, 0.12, abs(p.x));
    float ends = smoothstep(0.0, 0.16, gl_PointCoord.y)
               * smoothstep(0.0, 0.32, 1.0 - gl_PointCoord.y);
    float head = mix(0.72, 1.0, gl_PointCoord.y);
    float alpha = line * ends * head * vAlpha * uOpacity;
    if (alpha < 0.012) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export const particleVertexShader = /* glsl */`
  attribute float aSize;
  attribute float aAlpha;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * clamp(8.0 / max(1.0, -mv.z), 0.45, 2.2);
    gl_Position = projectionMatrix * mv;
    vAlpha = aAlpha;
  }
`;

export const particleFragmentShader = /* glsl */`
  precision mediump float;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float alpha = (1.0 - smoothstep(0.15, 1.0, d)) * vAlpha * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export const beamVertexShader = /* glsl */`
  varying vec3 vLocal;
  void main() {
    vLocal = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const beamFragmentShader = /* glsl */`
  precision mediump float;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vLocal;
  void main() {
    float edge = 1.0 - smoothstep(0.08, 0.52, length(vLocal.xz));
    float fade = smoothstep(-0.58, 0.15, vLocal.y) * smoothstep(0.68, 0.12, vLocal.y);
    gl_FragColor = vec4(uColor, edge * fade * uOpacity);
  }
`;

export const overlayVertexShader = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const overlayFragmentShader = /* glsl */`
  precision mediump float;
  uniform float uVeil;
  uniform float uFlash;
  uniform float uWarmth;
  uniform float uRed;
  uniform float uWipe;
  uniform float uGrain;
  uniform float uTime;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 c = vUv - 0.5;
    float vignette = smoothstep(0.35, 0.82, length(c * vec2(0.82, 1.0)));
    float wipeBand = exp(-pow((vUv.x - uWipe) * 6.0, 2.0));
    vec3 col = vec3(0.006, 0.008, 0.02) * (uVeil + vignette * 0.25);
    col += vec3(1.0, 0.72, 0.42) * (uWarmth * 0.16 + wipeBand * uVeil * 0.28);
    col += vec3(0.85, 0.025, 0.055) * uRed * 0.18;
    col += vec3(uFlash);
    float alpha = clamp(uVeil * 0.94 + vignette * 0.23 + uFlash * 0.72 + uWarmth * 0.05 + uRed * 0.08, 0.0, 0.96);
    float grain = (hash(vUv * vec2(1103.0, 647.0) + uTime) - 0.5) * uGrain;
    gl_FragColor = vec4(max(vec3(0.0), col + grain), alpha);
  }
`;
