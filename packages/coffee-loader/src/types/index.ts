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
 * Produced by `useCoffeeAnimation`, consumed by `CoffeeScene` and its layers.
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

/* ─────────────── Loading controller (useCoffeeLoader) ─────────────── */

/** Where the loading is: not started (`idle`), or one of the displayed statuses. */
export type LoaderPhase = 'idle' | LoaderStatus;

/** The loading state managed by `useCoffeeLoader` (and the vanilla API). */
export interface LoaderState {
  phase: LoaderPhase;
  /** Is the loader window shown. */
  open: boolean;
  /** 0–100, or `null` = indeterminate. Always normalised (clamped, NaN → null). */
  progress: number | null;
  /** Custom message while loading (`undefined` → default text for the locale). */
  message?: string;
  /** What `fail(error)` received. */
  error?: unknown;
}

/** Options of `useCoffeeLoader`. */
export interface UseCoffeeLoaderOptions {
  /** progress = 100 counts as success without calling `succeed()`. Default false (rule 2). */
  autoSuccess?: boolean;
  /** Close the window once the coffee is ready (after `onComplete`). Default true. */
  closeOnComplete?: boolean;
  /** Close the window when the user cancels. Default true. */
  closeOnCancel?: boolean;
  /** Show a Cancel button (and Escape cancels) while loading. Default true. */
  cancellable?: boolean;
  /** Called by `start()`. */
  onStart?: () => void;
  /** End callback: the work succeeded and the coffee is ready (after the "coffee ready" pause). */
  onComplete?: () => void;
  /** End callback: `fail(error)` was called. */
  onError?: (error: unknown) => void;
  /** End callback: the loading was cancelled (Cancel button, Escape or `cancel()`). */
  onCancel?: () => void;
  /** The window was closed (whatever the reason). */
  onClose?: () => void;
  /** If set, a Retry button is shown on error. */
  onRetry?: () => void;
}

/** What `useCoffeeLoader` returns: the state, the actions, and ready-made props for `<CoffeeModal>`. */
export interface CoffeeLoaderController {
  /* state */
  phase: LoaderPhase;
  isOpen: boolean;
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  isCancelled: boolean;
  /** 0–100, or `null` when indeterminate. */
  progress: number | null;
  indeterminate: boolean;
  error: unknown;
  /* actions */
  /** Opens the window and starts a fresh loading (indeterminate unless a progress is given). */
  start: (options?: { progress?: number | null; message?: string }) => void;
  /** Real progress 0–100, or `null` for indeterminate. Ignored when not loading. */
  setProgress: (progress: number | null) => void;
  setMessage: (message: string | undefined) => void;
  /** The work is done → the glass fills up → "coffee ready" → `onComplete`. */
  succeed: () => void;
  /** The work failed → error state → `onError(error)`. */
  fail: (error?: unknown) => void;
  /** Cancels the loading → `onCancel` (and closes unless `closeOnCancel: false`). */
  cancel: () => void;
  /** Hides the window → `onClose`. */
  close: () => void;
  /** Back to `idle`, window closed, no callback. */
  reset: () => void;
  /** start(), then succeed() / fail(error) when the promise settles. Late results after a cancel are ignored. */
  track: <T>(promise: Promise<T>, options?: { progress?: number | null; message?: string }) => Promise<T>;
  /** Spread on the modal: `<CoffeeModal {...loader.modalProps} />`. */
  modalProps: {
    show: boolean;
    status: LoaderStatus;
    progress: number | null;
    message?: string;
    autoSuccess: boolean;
    onComplete: () => void;
    onCancel?: () => void;
    onClose: () => void;
    onRetry?: () => void;
  };
}

/* ─────────────── Animation hook contract (useCoffeeAnimation) ─────────────── */

/** Options of `useCoffeeAnimation` (CoffeeLoader passes its props through). */
export interface UseCoffeeAnimationOptions {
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

/** What `useCoffeeAnimation` returns: everything the card and the scene draw. */
export interface CoffeeAnimationState {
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

/**
 * The glass tea/coffee cup with handle, drawn in its own local units (designed in a 200×300 box).
 * The bowl is wide at the rim, slightly convex, and sits on a short thick glass foot.
 * `CoffeeCup` draws it with these numbers, then `CUP_PLACEMENT` puts it on the drip tray.
 */
export const CUP = {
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
  /** Highest coffee level when full (a little below the rim). */
  fillTopY: 170,
  /** Vertical radius of the rim ellipse (perspective). */
  rimRy: 5,
} as const;

/** How the cup sits in the scene: scaled, centred under the spout, foot on the tray grill. */
export const CUP_PLACEMENT = {
  scale: 1.3,
  x: 270 - CUP.cx * 1.3,
  y: TRAY_Y - 6 - CUP.bottomY * 1.3,
} as const;

/** Cup local Y → scene Y. */
const cupToSceneY = (y: number) => CUP_PLACEMENT.y + y * CUP_PLACEMENT.scale;

/** The cup in scene units, standing on the drip tray under the spout (derived from `CUP`). */
export const GLASS = {
  /** Horizontal centre (the stream converges here). */
  cx: 270,
  /** Rim (top of the cup). */
  rimY: cupToSceneY(CUP.rimY),
  /** Outside bottom, resting on the tray grill. */
  bottomY: TRAY_Y - 6,
  /** Inside bottom: where the coffee starts (thick glass base). */
  innerBottomY: cupToSceneY(CUP.innerBottomY),
  /** Highest coffee level when full (a little below the rim). */
  fillTopY: cupToSceneY(CUP.fillTopY),
  /** Half-width at the rim and at the foot. */
  rimHalfW: CUP.outerTopHalf * CUP_PLACEMENT.scale,
  baseHalfW: CUP.footHalf * CUP_PLACEMENT.scale,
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

/* ─────────────── Cup helpers (CUP local units) ─────────────── */

/** Y of the coffee surface inside the cup, in CUP units (matches `surfaceY` once placed). */
export const cupSurfaceY = (fill: number) => lerp(CUP.innerBottomY, CUP.fillTopY, clamp01(fill));

/** Wall profile: 0 at the bottom → 1 at the rim, slightly convex like a glass tea cup. */
export function wallProfile(k: number) {
  const c = clamp01(k);
  return c + 0.45 * c * (1 - c);
}

/** Outer half-width of the bowl at height y (rim → top of the foot), CUP units. */
export function outerHalfWidth(y: number) {
  const k = (CUP.footTopY - y) / (CUP.footTopY - CUP.rimY);
  return lerp(CUP.outerBottomHalf, CUP.outerTopHalf, wallProfile(k));
}

/** Inner half-width of the cup at height y (same convex profile as the outside), CUP units. */
export function innerHalfWidth(y: number) {
  const k = (CUP.innerBottomY - y) / (CUP.innerBottomY - CUP.innerTopY);
  return lerp(CUP.innerBottomHalf, CUP.innerTopHalf, wallProfile(k));
}
