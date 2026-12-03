/* ═══════════════════════════════════════════════════════════════
   Public types + shared scene geometry.
   Every component and the hook import from here, so they all agree
   on the same names, the same states and the same coordinates.
   ═══════════════════════════════════════════════════════════════ */

/* ─────────────── Public option types ─────────────── */

/**
 * What the host app tells the loader.
 * - `loading`: work in progress (the default)
 * - `success`: the app confirms the work is done → "coffee ready"
 * - `error`: the work failed
 * - `cancelled`: the user or the app stopped the work
 */
export type LoaderStatus = 'loading' | 'success' | 'error' | 'cancelled';

/** Colour theme of the card: dark forest green or light cream. */
export type LoaderTheme = 'forest' | 'cream';

/** Size of the card. */
export type LoaderSize = 'sm' | 'md' | 'lg';

/** Language of the built-in messages. */
export type Locale = 'fr' | 'en';

/* ─────────────── Messages (FR / EN) ─────────────── */

/** Every text the loader can show. The hook picks the right set for the `locale`. */
export interface LoaderMessages {
  /** Accessible name of the progress bar. */
  loadingLabel: string;
  /** Default message while loading (when the app gives no `message`). */
  loading: string;
  /** Shown when the app confirms success: the coffee is ready. */
  success: string;
  /** Shown on error. */
  error: string;
  /** Shown after cancel. */
  cancelled: string;
  /** Button labels. */
  cancel: string;
  retry: string;
  close: string;
}

/* ─────────────── Scene state (what gets drawn) ─────────────── */

/** What the machine's display / indicators show. */
export type ScreenMode = 'idle' | 'brewing' | 'done' | 'error';

/**
 * Everything the SVG scene needs for one moment of the animation.
 * Produced by `useCoffeeLoader`, consumed by `CoffeeScene` and its layers.
 * All 0..1 values are already clamped.
 */
export interface SceneState {
  /** 0..1 coffee level in the glass. Never above the real progress (rule 1). */
  fill: number;
  /** 0..1 thickness of the espresso stream (0 = not pouring). */
  flow: number;
  /** 0..1 how far the stream head has travelled from the spout to the glass. */
  reach: number;
  /** 0..1 amount of steam above the glass. */
  steam: number;
  /** 0..1 machine lights / display brightness. */
  power: number;
  /** Machine body shakes (pump running). Ignored with reduced motion. */
  vibrate: boolean;
  /** Beans move in the hopper (grinder running). Ignored with reduced motion. */
  grinding: boolean;
  /** Short label on the machine, e.g. "EXTRACTION". */
  screenLabel: string;
  /** Percentage shown on the machine, or `null` when indeterminate (rule 3). */
  screenPercent: number | null;
  screenMode: ScreenMode;
  /** Horizontal slide of the glass (SVG units), for the glass arriving / leaving. */
  glassOffsetX: number;
  /** 0..1 glass opacity, for the glass appearing / disappearing. */
  glassOpacity: number;
}

/* ─────────────── Hook contract ─────────────── */

/** Options of `useCoffeeLoader` (CoffeeLoader passes its props through). */
export interface UseCoffeeLoaderOptions {
  /** Is the loader running. Default true. */
  active?: boolean;
  /** Real progress 0–100. `null` / `undefined` / `NaN` → indeterminate. Clamped to 0–100. */
  progress?: number | null;
  /** Explicit status from the app. Default 'loading'. */
  status?: LoaderStatus;
  /** When true, progress=100 counts as success. Default false (rule 2). */
  autoSuccess?: boolean;
  /** Custom message; replaces the default loading text. */
  message?: string;
  locale?: Locale;
  /** Freeze all animations. */
  paused?: boolean;
  /** ms the "coffee ready" state stays before `onComplete`. */
  duration?: number;
  onComplete?: () => void;
  onError?: () => void;
}

/** What `useCoffeeLoader` returns. */
export interface CoffeeLoaderState {
  /** Status actually displayed. */
  status: LoaderStatus;
  /** No real progress known: the machine pours, no percentage is claimed. */
  indeterminate: boolean;
  /** Success confirmed and the coffee is ready. */
  done: boolean;
  /** The user asked for reduced motion (`prefers-reduced-motion`). */
  reducedMotion: boolean;
  /** Rounded percentage to display, or `null` when indeterminate. */
  percent: number | null;
  /** 0..1 smoothed level, used by the glass and the progress bar. */
  fill: number;
  /** Message to show and announce. */
  text: string;
  /** All texts for the current locale. */
  messages: LoaderMessages;
  /** What the SVG scene draws. */
  scene: SceneState;
  /** Animation time in seconds. */
  t: number;
  /** 0..1 late drips after the stream stops. */
  drip: number;
}

/* ─────────────── Scene geometry (SVG units) ─────────────── */

/** The SVG viewBox. Wide enough for the machine's 3/4 side and its floor reflection. */
export const VIEW = { w: 588, h: 760 } as const;

/** Machine body. `depthX` / `depthY` draw the 3/4 side and top faces (depthY < 0 = goes up). */
export const MACHINE = {
  x0: 130,
  x1: 410,
  y0: 104,
  y1: 652,
  depthX: 48,
  depthY: -19,
  radius: 18,
} as const;

/** Top of the drip tray grill is at TRAY_Y - 6; the glass stands on it. */
export const TRAY_Y = 606;

/** Brew head: the espresso leaves the two nozzles at `outletY`. */
export const SPOUT = {
  cx: 270,
  nozzles: [263, 277] as readonly number[],
  outletY: 404,
} as const;

/** The espresso glass, standing on the drip tray under the spout. */
export const GLASS = {
  /** Horizontal centre (the stream converges here). */
  cx: 270,
  /** Rim (top of the glass). */
  rimY: 452,
  /** Outside bottom, resting on the tray grill. */
  bottomY: TRAY_Y - 6,
  /** Inside bottom: where the coffee starts (thick glass base). */
  innerBottomY: TRAY_Y - 18,
  /** Highest coffee level when full (a little below the rim). */
  fillTopY: 472,
  /** Half-width at the rim and at the base (the glass is slightly tapered). */
  rimHalfW: 44,
  baseHalfW: 36,
} as const;

/* ─────────────── Math helpers ─────────────── */

/** Clamp to 0..1. */
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Linear interpolation: a at t=0, b at t=1. */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Smoothstep: 0 below `edge0`, 1 above `edge1`, smooth S-curve in between. */
export const smooth = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/** Y of the coffee surface for a fill level 0..1. */
export const surfaceY = (fill: number) => lerp(GLASS.innerBottomY, GLASS.fillTopY, clamp01(fill));
