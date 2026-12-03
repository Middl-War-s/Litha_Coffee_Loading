/** Geometry of the espresso glass, in SVG scene units (viewBox 0 0 200 300). */
export const GLASS = {
  cx: 100,
  rimY: 150,
  bottomY: 250,
  outerTopHalf: 38,
  outerBottomHalf: 30,
  innerTopY: 152,
  innerBottomY: 236,
  innerTopHalf: 35.5,
  innerBottomHalf: 27,
} as const;

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Smoothstep between edge0 and edge1 → 0..1. */
export function smooth(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Y of the liquid surface for a fill level 0..1 (full stops a bit under the rim). */
export function surfaceY(fill: number) {
  return lerp(GLASS.innerBottomY, GLASS.innerTopY + 10, clamp(fill));
}

/** Inner half-width of the glass at height y (walls are straight and tapered). */
export function innerHalfWidth(y: number) {
  const k = clamp((GLASS.innerBottomY - y) / (GLASS.innerBottomY - GLASS.innerTopY));
  return lerp(GLASS.innerBottomHalf, GLASS.innerTopHalf, k);
}
