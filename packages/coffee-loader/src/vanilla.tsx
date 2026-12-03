import { createRoot, type Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { CoffeeModal } from './components/CoffeeModal';
import { initialLoaderState, loaderReducer, type LoaderAction } from './hooks/useCoffeeLoader';
import type { LoaderPhase, LoaderSize, LoaderState, LoaderTheme, Locale } from './types';
// Bundled as plain text (tsup loader `.css: text`) so the vanilla build needs no CSS import.
import css from './animations/coffee-animations.css';

/* ═══════════════════════════════════════════════════════════════
   Framework-independent API.
   React, ReactDOM and Framer Motion are bundled INSIDE this build:
   the host page only calls plain JavaScript functions.
   ═══════════════════════════════════════════════════════════════ */

export interface CoffeeLoaderOptions {
  theme?: LoaderTheme;
  size?: LoaderSize;
  locale?: Locale;
  /** Custom message shown while loading (success / error / cancel texts follow `locale`). */
  message?: string;
  /** URL of the Litha Espresso logo drawn on the machine. */
  logoSrc?: string;
  /** ms the "coffee ready" state stays visible before onComplete. Default 1800. */
  duration?: number;
  /** Hide the modal automatically once the coffee is ready. Default true. */
  closeOnComplete?: boolean;
  /** Close by clicking the overlay once loading is over. Default false. */
  closeOnOverlayClick?: boolean;
  /** Treat progress = 100 as success without calling succeed(). Default false. */
  autoSuccess?: boolean;
  /** Inject the stylesheet in <head> automatically. Default true (set false if you load styles.css yourself, e.g. strict CSP). */
  injectStyles?: boolean;
  /** Element the modal is mounted in. Default document.body. */
  container?: HTMLElement;
  /** Called when the coffee is ready (after `duration`). */
  onComplete?: () => void;
  /** Called by fail(error), with that error. */
  onError?: (error: unknown) => void;
  /** If set, a Cancel button is shown (and Escape cancels) while loading. The loader then closes. */
  onCancel?: () => void;
  /** If set, a Retry button is shown on error. */
  onRetry?: () => void;
  /** Called every time the modal closes (stop(), Close button, Escape, closeOnComplete). */
  onClose?: () => void;
}

export interface StartOptions {
  /** 0–100 for real progress, null/undefined for an indeterminate load. */
  progress?: number | null;
  message?: string;
}

export interface CoffeeLoaderInstance {
  /** Opens the modal and starts brewing (a fresh, empty glass). */
  start(options?: StartOptions): CoffeeLoaderInstance;
  /** Real progress 0–100, or null to switch to indeterminate. */
  setProgress(progress: number | null): CoffeeLoaderInstance;
  setMessage(message: string | undefined): CoffeeLoaderInstance;
  /** The work is done: the glass fills up, "coffee ready", then onComplete (and auto-close). */
  succeed(): CoffeeLoaderInstance;
  /** The work failed: error state (Retry / Close buttons if callbacks are set), then onError(error). */
  fail(error?: unknown): CoffeeLoaderInstance;
  /** Cancels the loading: onCancel, then the window closes. */
  cancel(): CoffeeLoaderInstance;
  /** Closes the modal immediately. */
  stop(): CoffeeLoaderInstance;
  /** Changes options (theme, locale, callbacks…) at any time. */
  update(options: Partial<CoffeeLoaderOptions>): CoffeeLoaderInstance;
  /** Shows the loader while a promise runs: success on resolve, error on reject. Returns the same promise result. */
  track<T>(promise: Promise<T>, options?: StartOptions): Promise<T>;
  /** Unmounts everything and removes the DOM node. The instance can't be used afterwards. */
  destroy(): void;
  readonly isOpen: boolean;
  /** 'idle' before start() and after stop() during a load; otherwise the displayed status. */
  readonly status: LoaderPhase;
  readonly progress: number | null;
  /** What fail(error) received. */
  readonly error: unknown;
}

const STYLE_ID = 'lcl-styles';

/** Adds the stylesheet once per document. */
export function injectStyles(doc: Document = document) {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = css as string;
  doc.head.appendChild(style);
}

/**
 * Creates a coffee loader controlled from plain JavaScript.
 * Same state machine as the React hook (`loaderReducer` in hooks/useCoffeeLoader.ts).
 *
 * ```js
 * const loader = createCoffeeLoader({ locale: 'fr' });
 * loader.start({ progress: 0 });
 * loader.setProgress(40);
 * loader.succeed(); // or loader.fail() / loader.cancel() / loader.stop()
 * ```
 */
export function createCoffeeLoader(initial: CoffeeLoaderOptions = {}): CoffeeLoaderInstance {
  if (typeof document === 'undefined') throw new Error('createCoffeeLoader() must run in a browser.');

  let options: CoffeeLoaderOptions = { closeOnComplete: true, injectStyles: true, ...initial };
  let state: LoaderState = initialLoaderState;
  let destroyed = false;
  let run = 0; // incremented by each start(): track() ignores results of an older run

  if (options.injectStyles !== false) injectStyles();
  const host = document.createElement('div');
  host.setAttribute('data-lcl-root', '');
  (options.container ?? document.body).appendChild(host);
  const root: Root = createRoot(host);

  /** Applies an action; re-renders and returns true if it changed something. */
  function apply(action: LoaderAction) {
    const next = loaderReducer(state, action);
    if (next === state) return false;
    state = next;
    // Synchronous so the DOM matches right after each call (predictable for host code and tests).
    flushSync(render);
    return true;
  }

  const close = () => {
    if (apply({ type: 'close' })) options.onClose?.();
  };
  const cancel = () => {
    if (!apply({ type: 'cancel' })) return;
    options.onCancel?.();
    close();
  };
  /** Called by the modal once the coffee is ready and the "ready" pause is over. */
  const complete = () => {
    if (state.phase !== 'success') return;
    options.onComplete?.();
    if (options.closeOnComplete !== false) close();
  };

  function render() {
    if (destroyed) return;
    const o = options;
    root.render(
      <CoffeeModal
        show={state.open}
        status={state.phase === 'idle' ? 'loading' : state.phase}
        progress={state.progress}
        message={state.message ?? o.message}
        theme={o.theme}
        size={o.size}
        locale={o.locale}
        logoSrc={o.logoSrc}
        duration={o.duration}
        autoSuccess={o.autoSuccess}
        closeOnOverlayClick={o.closeOnOverlayClick}
        onComplete={complete}
        onCancel={o.onCancel ? cancel : undefined}
        onRetry={o.onRetry}
        onClose={close}
      />,
    );
  }

  const assertAlive = () => {
    if (destroyed) throw new Error('This coffee loader was destroyed.');
  };

  const api: CoffeeLoaderInstance = {
    start(opts = {}) {
      assertAlive();
      run += 1;
      // Closed → open, or success/error → loading: the animation starts again from an empty glass.
      apply({ type: 'start', progress: opts.progress, message: opts.message });
      return api;
    },
    setProgress(progress) {
      assertAlive();
      apply({ type: 'progress', progress, autoSuccess: options.autoSuccess });
      return api;
    },
    setMessage(message) {
      assertAlive();
      apply({ type: 'message', message });
      return api;
    },
    succeed() {
      assertAlive();
      apply({ type: 'succeed' });
      return api;
    },
    fail(error) {
      assertAlive();
      if (apply({ type: 'fail', error })) options.onError?.(error);
      return api;
    },
    cancel() {
      assertAlive();
      cancel();
      return api;
    },
    stop() {
      if (!destroyed) close();
      return api;
    },
    update(patch) {
      assertAlive();
      options = { ...options, ...patch };
      if (patch.injectStyles) injectStyles();
      flushSync(render);
      return api;
    },
    async track(promise, opts) {
      api.start(opts);
      const mine = run;
      try {
        const value = await promise;
        if (!destroyed && mine === run) api.succeed();
        return value;
      } catch (err) {
        if (!destroyed && mine === run) api.fail(err);
        throw err;
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      root.unmount();
      host.remove();
    },
    get isOpen() {
      return state.open;
    },
    get status() {
      return state.phase;
    },
    get progress() {
      return state.progress;
    },
    get error() {
      return state.error;
    },
  };

  render();
  return api;
}

export type { LoaderPhase, LoaderSize, LoaderStatus, LoaderTheme, Locale } from './types';
