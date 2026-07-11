import * as THREE from 'three';

/**
 * Colour direction for the procedural film.  Values deliberately live in one
 * place so a scene cut can grade the whole world instead of swapping unrelated
 * materials.  The renderer runs in sRGB/ACES, therefore these are authored as
 * display colours and converted by THREE.Color.
 */
export const PALETTE = Object.freeze({
  ink: '#050711',
  midnight: '#0a1022',
  blueHour: '#18294a',
  storm: '#11182a',
  cloud: '#35405b',
  rain: '#9ec9ea',
  wetAsphalt: '#0f1726',
  pavement: '#202939',
  concrete: '#30394a',
  metal: '#354052',
  glass: '#203c55',
  windowCool: '#89bff5',
  neonCyan: '#56e1e8',
  neonRose: '#ee5c9a',
  neonRed: '#e53956',
  sodium: '#f3a85a',
  porch: '#ffd299',
  dawnLow: '#e58f70',
  dawnHigh: '#637da7',
  silhouette: '#11141d',
  coat: '#303847',
  scarf: '#d8d2c5',
  skin: '#cda783',
});

export const SCENE_GRADES = Object.freeze({
  night: {
    skyLow: '#182a4a', skyHigh: '#060a16', fog: '#0b1324',
    key: '#b8cdec', fill: '#41669b', accent: '#f3a85a', exposure: 1.08,
  },
  intimate: {
    skyLow: '#24283b', skyHigh: '#0b0c18', fog: '#111421',
    key: '#ead1aa', fill: '#52638c', accent: '#ffd299', exposure: 1.08,
  },
  neon: {
    skyLow: '#231940', skyHigh: '#090818', fog: '#171026',
    key: '#83f2f5', fill: '#7a4997', accent: '#ef5e9e', exposure: 1.12,
  },
  storm: {
    skyLow: '#1b283c', skyHigh: '#050812', fog: '#0c1422',
    key: '#aac2e0', fill: '#3a5275', accent: '#b8d5ef', exposure: 0.96,
  },
  memory: {
    skyLow: '#503b4f', skyHigh: '#150f1d', fog: '#291c2a',
    key: '#edc09c', fill: '#7d6987', accent: '#ffd5a5', exposure: 1.08,
  },
  dawn: {
    skyLow: '#e58f70', skyHigh: '#536f9d', fog: '#7d7081',
    key: '#ffe0ad', fill: '#7893bf', accent: '#fff0c7', exposure: 1.1,
  },
});

export function color(value) {
  return value?.isColor ? value.clone() : new THREE.Color(value);
}

export function gradeColors(name = 'night') {
  const grade = SCENE_GRADES[name] || SCENE_GRADES.night;
  return {
    ...grade,
    skyLow: color(grade.skyLow),
    skyHigh: color(grade.skyHigh),
    fog: color(grade.fog),
    key: color(grade.key),
    fill: color(grade.fill),
    accent: color(grade.accent),
  };
}

export function lerpGrade(target, source, amount) {
  target.skyLow.lerp(source.skyLow, amount);
  target.skyHigh.lerp(source.skyHigh, amount);
  target.fog.lerp(source.fog, amount);
  target.key.lerp(source.key, amount);
  target.fill.lerp(source.fill, amount);
  target.accent.lerp(source.accent, amount);
  target.exposure += (source.exposure - target.exposure) * amount;
  return target;
}
