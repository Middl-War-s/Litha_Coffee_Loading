import { useEffect, useRef, useState } from 'react';
import type {
  CoffeeLoaderState,
  LoaderMessages,
  LoaderStatus,
  Locale,
  ScreenMode,
  UseCoffeeLoaderOptions,
} from '../types';

/* ═══════════════════════════════════════════════════════════════
   useCoffeeLoader — the hook DECIDES.
   It turns what the host app says (progress, status) into what the
   scene draws (coffee level, stream, steam, machine display, texts),
   and calls onComplete / onError at the right moment.
   It never runs or cancels the app's real work (rule 8).
   ═══════════════════════════════════════════════════════════════ */

/* ─────────────── Texts ─────────────── */

export const MESSAGES: Record<Locale, LoaderMessages> = {
  fr: {
    loadingLabel: 'Préparation du café',
    loading: 'Préparation de votre espresso…',
    success: 'Votre café est prêt',
    error: 'La machine a rencontré un problème',
    cancelled: 'Préparation annulée',
    cancel: 'Annuler',
    retry: 'Réessayer',
    close: 'Fermer',
  },
  en: {
    loadingLabel: 'Brewing coffee',
    loading: 'Brewing your espresso…',
    success: 'Your coffee is ready',
    error: 'The machine ran into a problem',
    cancelled: 'Brewing cancelled',
    cancel: 'Cancel',
    retry: 'Retry',
    close: 'Close',
  },
};

/** Short labels on the machine's display. */
const SCREEN_LABELS: Record<Locale, Record<'grinding' | 'brewing' | 'done' | 'error' | 'cancelled', string>> = {
  fr: { grinding: 'MOUTURE', brewing: 'EXTRACTION', done: 'PRÊT', error: 'ERREUR', cancelled: 'ANNULÉ' },
  en: { grinding: 'GRINDING', brewing: 'EXTRACTING', done: 'READY', error: 'ERROR', cancelled: 'CANCELLED' },
};

/* ─────────────── Pure rules (exported for tests) ─────────────── */

/** Rule 5: clamp to 0–100. Rule 3: null / undefined / NaN → `null` (indeterminate). */
export function normalizeProgress(progress: number | null | undefined): number | null {
  if (progress === null || progress === undefined || Number.isNaN(progress)) return null;
  return Math.min(100, Math.max(0, progress));
}

/** Rule 2: success only when the app says so, or at 100 when `autoSuccess` is on. */
export function resolveStatus(status: LoaderStatus | undefined, progress: number | null, autoSuccess: boolean): LoaderStatus {
  if (status && status !== 'loading') return status;
  if (autoSuccess && progress === 100) return 'success';
  return 'loading';
}

/* ─────────────── Animation model ─────────────── */

/** Grinding before the first drop (s). */
const GRIND_S = 0.9;
/** Time for the stream to travel from the spout to the glass (s). */
const REACH_S = 0.35;
/** Progress unchanged for this long (s) → the stream thins instead of filling. */
const STALL_S = 1.2;
/** Late drips fade out over this time (s). */
const DRIP_S = 1.6;
/** Level considered "full". */
const FULL = 0.995;

/** Mutable animation values, advanced every frame. */
interface Sim {
  t: number;
  fill: number;
  reach: number;
  flow: number;
  steam: number;
  drip: number;
  /** `t` when the app last changed the progress. */
  lastChangeT: number;
  wasPouring: boolean;
}

const newSim = (): Sim => ({ t: 0, fill: 0, reach: 0, flow: 0, steam: 0, drip: 0, lastChangeT: 0, wasPouring: false });

/** Fraction of the remaining distance covered in `dt` seconds (frame-rate independent easing). */
const ease = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

/** What level the glass is heading to. Error / cancel freeze the current level. */
function targetFillOf(sim: Sim, status: LoaderStatus, target: number | null) {
  if (status === 'success') return 1;
  if (status === 'loading') return (target ?? 0) / 100;
  return sim.fill;
}

/** Advance the animation by `dt` seconds. */
function step(sim: Sim, dt: number, status: LoaderStatus, target: number | null) {
  sim.t += dt;
  const loading = status === 'loading';
  const success = status === 'success';
  const grinding = loading && sim.t < GRIND_S;
  const targetFill = targetFillOf(sim, status, target);

  // Rule 1: never above the real progress. If the app goes back, follow it down at once.
  if (sim.fill > targetFill) sim.fill = targetFill;

  const pouring = (loading && !grinding) || (success && sim.fill < FULL);
  if (pouring) {
    sim.reach = Math.min(1, sim.reach + dt / REACH_S);
    // The glass only fills once the stream has reached it; easing from below can never overshoot.
    if (sim.reach >= 1) {
      sim.fill += (targetFill - sim.fill) * ease(dt, success ? 4 : 2.5);
      if (targetFill - sim.fill < 0.0005) sim.fill = targetFill;
    }
  }

  // Progress stalled → thin stream instead of fake filling.
  const stalled = loading && target !== null && targetFill - sim.fill < 0.004 && sim.t - sim.lastChangeT > STALL_S;
  const flowTarget = pouring ? (stalled ? 0.4 : 1) : 0;
  sim.flow += (flowTarget - sim.flow) * ease(dt, 6);

  if (!pouring && sim.wasPouring && sim.reach >= 1) sim.drip = 1; // the stream just stopped
  sim.wasPouring = pouring;
  if (!pouring && sim.flow < 0.02) {
    sim.flow = 0;
    sim.reach = 0;
  }
  sim.drip = Math.max(0, sim.drip - dt / DRIP_S);

  const steamTarget = success ? 1 : loading ? 0.25 * sim.fill : 0;
  sim.steam += (steamTarget - sim.steam) * ease(dt, 1.5);
}

/** Rule 7 (reduced motion): no easing — jump straight to the final values. */
function settle(sim: Sim, status: LoaderStatus, target: number | null) {
  const loading = status === 'loading';
  sim.fill = targetFillOf(sim, status, target);
  sim.reach = loading ? 1 : 0;
  sim.flow = loading ? 1 : 0;
  sim.drip = 0;
  sim.steam = status === 'success' ? 1 : 0;
  sim.wasPouring = loading;
}

/** Nothing left to animate (error / cancel after the last drip has fallen). */
const isSettled = (sim: Sim, status: LoaderStatus) =>
  (status === 'error' || status === 'cancelled') && sim.flow === 0 && sim.drip === 0 && sim.steam < 0.005;

/* ─────────────── Reduced motion ─────────────── */

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update); // rule 6
  }, []);
  return reduced;
}

/* ─────────────── The hook ─────────────── */

export function useCoffeeLoader({
  active = true,
  progress,
  status: statusProp,
  autoSuccess = false,
  message,
  locale = 'fr',
  paused = false,
  duration = 1800,
  onComplete,
  onError,
}: UseCoffeeLoaderOptions = {}): CoffeeLoaderState {
  const target = normalizeProgress(progress);
  const status = resolveStatus(statusProp, target, autoSuccess);
  const reducedMotion = usePrefersReducedMotion();

  const simRef = useRef<Sim>(newSim());
  const [snap, setSnap] = useState<Sim>(() => ({ ...simRef.current }));

  // Latest inputs / callbacks, read by the animation loop and timers without restarting them.
  const inputsRef = useRef({ status, target });
  const callbacksRef = useRef({ onComplete, onError });
  useEffect(() => {
    inputsRef.current = { status, target };
    callbacksRef.current = { onComplete, onError };
  });

  // Hidden → start again from an empty glass next time.
  useEffect(() => {
    if (!active) {
      simRef.current = newSim();
      setSnap({ ...simRef.current });
    }
  }, [active]);

  // Retry: back to 'loading' after an error / cancel → start a fresh brew.
  const prevStatusRef = useRef(status);
  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = status;
    if (status === 'loading' && prev !== 'loading') {
      simRef.current = newSim();
      setSnap({ ...simRef.current });
    }
  }, [status]);

  // Remember when the progress last moved (for the "stalled" thin stream).
  useEffect(() => {
    simRef.current.lastChangeT = simRef.current.t;
  }, [target]);

  // Reduced motion: no loop, values jump.
  useEffect(() => {
    if (!active || !reducedMotion) return;
    settle(simRef.current, status, target);
    setSnap({ ...simRef.current });
  }, [active, reducedMotion, status, target]);

  // Animation loop (one requestAnimationFrame per loader, stopped when hidden, paused or settled).
  useEffect(() => {
    if (!active || paused || reducedMotion || typeof requestAnimationFrame === 'undefined') return;
    let raf = 0;
    let last = -1;
    const frame = (now: number) => {
      const dt = last < 0 ? 0 : Math.min(0.05, (now - last) / 1000); // cap after a background tab
      last = now;
      const { status: s, target: tg } = inputsRef.current;
      step(simRef.current, dt, s, tg);
      setSnap({ ...simRef.current });
      if (!isSettled(simRef.current, s)) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf); // rule 6
  }, [active, paused, reducedMotion, status]);

  const done = status === 'success' && snap.fill >= FULL;

  // onComplete: once the coffee is ready, after `duration` ms.
  useEffect(() => {
    if (!active || !done) return;
    const id = setTimeout(() => callbacksRef.current.onComplete?.(), duration);
    return () => clearTimeout(id); // rule 6
  }, [active, done, duration]);

  // onError: once per error.
  const errorFiredRef = useRef(false);
  useEffect(() => {
    if (status !== 'error') {
      errorFiredRef.current = false;
      return;
    }
    if (active && !errorFiredRef.current) {
      errorFiredRef.current = true;
      callbacksRef.current.onError?.();
    }
  }, [active, status]);

  /* ── Build what the components draw ── */
  const messages = MESSAGES[locale] ?? MESSAGES.fr;
  const labels = SCREEN_LABELS[locale] ?? SCREEN_LABELS.fr;
  const loading = status === 'loading';
  const grinding = active && loading && !reducedMotion && snap.t < GRIND_S;
  const indeterminate = target === null;

  // Floor (never round up past the real value); +1e-6 absorbs float noise like 0.29 * 100 = 28.999….
  const shownPercent = Math.floor(snap.fill * 100 + 1e-6);
  const percent = done ? 100 : status === 'success' ? shownPercent : indeterminate ? null : shownPercent;

  const screenMode: ScreenMode = !active
    ? 'idle'
    : status === 'error'
      ? 'error'
      : done
        ? 'done'
        : status === 'cancelled'
          ? 'idle'
          : 'brewing';

  const screenLabel = grinding
    ? labels.grinding
    : status === 'error'
      ? labels.error
      : status === 'cancelled'
        ? labels.cancelled
        : done
          ? labels.done
          : labels.brewing;

  const text = done
    ? messages.success
    : status === 'error'
      ? messages.error
      : status === 'cancelled'
        ? messages.cancelled
        : (message ?? messages.loading);

  return {
    status,
    indeterminate,
    done,
    reducedMotion,
    percent,
    fill: snap.fill,
    text,
    messages,
    scene: {
      fill: snap.fill,
      flow: snap.flow,
      reach: snap.reach,
      steam: snap.steam,
      power: active ? 1 : 0,
      vibrate: active && loading && !grinding && !reducedMotion && snap.flow > 0.3,
      grinding,
      screenLabel,
      screenPercent: percent,
      screenMode,
      glassOffsetX: 0,
      glassOpacity: 1,
    },
    t: snap.t,
    drip: snap.drip,
  };
}
