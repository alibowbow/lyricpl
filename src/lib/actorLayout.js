// Sprite and scenery use the same integer grid and support anchors.
export const pixelScale = p => Math.max(1, Math.round(p / 3));
export const seatedFootDrop = (p, dangle = false) => pixelScale(p) * (dangle ? 12 : 8);

export function chairLayout(cx, seatY, p) {
  const s = pixelScale(p);
  return { x: Math.round(cx - 11 * s), y: Math.round(seatY), w: 22 * s,
    thickness: 2 * s, backHeight: 17 * s, legWidth: 2 * s,
    floorY: Math.round(seatY) + seatedFootDrop(p) };
}

export function stairsLayout(w, h) {
  const steps = 12;
  return { x0: w * .06, y0: h * .79, stepRun: w * .8 / steps,
    stepRise: h * .034, steps };
}

export function advanceStairs(progress, playing) {
  return Math.min(1, Math.max(0, progress) + (playing ? .0024 : 0));
}

export function stairPosition(progress, layout) {
  const { x0, y0, stepRun, stepRise, steps } = layout;
  const p = Math.min(1, Math.max(0, progress)), distance = p * steps;
  const step = Math.min(steps, Math.floor(distance)), phase = distance - step;
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  // Lift before passing the riser, plant on the next tread, then settle.
  const across = ease((phase - .2) / .7), lift = ease(phase / .5);
  return { x: x0 + (step + .5 + across) * stepRun,
    y: y0 - (step + lift) * stepRise, moving: p < 1,
    walk: distance * Math.PI * 2 };
}
