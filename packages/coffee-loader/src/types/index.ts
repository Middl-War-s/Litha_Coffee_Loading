/**
 * Geometry of the glass tea/coffee cup with handle, in SVG scene units (viewBox 0 0 200 300).
 * The bowl is wide at the rim, slightly convex, and sits on a short thick glass foot.
 */
export const GLASS = {
  cx: 100,
  rimY: 158,
  /** Where the bowl meets the foot. */
  footTopY: 240,
  bottomY: 250,
  outerTopHalf: 50,
  outerBottomHalf: 31,
  footHalf: 32,
  innerTopY: 160,
  innerBottomY: 234,
  innerTopHalf: 47,
  innerBottomHalf: 26,
  /** Vertical radius of the rim ellipse (perspective). */
  rimRy: 5,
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

/** Wall profile: 0 at the bottom → 1 at the rim, slightly convex like a glass tea cup. */
export function wallProfile(k: number) {
  const c = clamp(k);
  return c + 0.45 * c * (1 - c);
}

/** Outer half-width of the bowl at height y (rim → top of the foot). */
export function outerHalfWidth(y: number) {
  const k = (GLASS.footTopY - y) / (GLASS.footTopY - GLASS.rimY);
  return lerp(GLASS.outerBottomHalf, GLASS.outerTopHalf, wallProfile(k));
}

/** Inner half-width of the glass at height y (same convex profile as the outside). */
export function innerHalfWidth(y: number) {
  const k = (GLASS.innerBottomY - y) / (GLASS.innerBottomY - GLASS.innerTopY);
  return lerp(GLASS.innerBottomHalf, GLASS.innerTopHalf, wallProfile(k));
}
