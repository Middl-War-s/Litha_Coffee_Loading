import { memo, useId, type CSSProperties, type ReactNode } from 'react';
import { CoffeeMachine, CoffeeStream } from './CoffeeMachine';
import { CoffeeCup } from './CoffeeCup';
import { useCoffeeAnimation } from '../hooks/useCoffeeLoader';
import { GLASS, MACHINE, VIEW, surfaceY } from '../types';
import type { LoaderSize, LoaderStatus, LoaderTheme, Locale, SceneState } from '../types';

/** React's useId() can contain ':' (React 18) or '«»' (React 19); keep only characters safe inside url(#…). */
const useSvgId = () => useId().replace(/[^a-zA-Z0-9_-]/g, '');

/* ═════════════ Background particles (beans + aroma motes) ═════════════ */
export interface ParticlesProps {
  /** Number of floating coffee beans. */
  beans?: number;
  /** Number of dust/aroma motes. */
  motes?: number;
  /** 0..1 */
  opacity?: number;
}

const rand = (i: number, n: number) => {
  const s = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** A single coffee bean (vector). */
export function Bean({ size = 24, style, className }: { size?: number; style?: CSSProperties; className?: string }) {
  const gid = `lcl-bean-${useSvgId()}`;
  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 50 36" style={style} className={className} aria-hidden="true">
      <defs>
        <radialGradient id={gid} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#8a4d26" />
          <stop offset="0.6" stopColor="#4d2410" />
          <stop offset="1" stopColor="#2a1207" />
        </radialGradient>
      </defs>
      <ellipse cx="25" cy="18" rx="23" ry="16" fill={`url(#${gid})`} />
      <path d="M4,19 C14,11 22,25 32,16 S44,14 47,17" stroke="#1a0904" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="17" cy="9" rx="9" ry="3" fill="#e0a87a" opacity="0.25" />
    </svg>
  );
}

/**
 * Background atmosphere: floating beans at several depths (blurred = out of focus) and
 * aroma motes drifting upward. Pure HTML + CSS keyframes, independent from the SVG scene.
 */
export const Particles = memo(function Particles({ beans = 9, motes = 26, opacity = 1 }: ParticlesProps) {
  return (
    <div className="lcl-particles" style={{ opacity }} aria-hidden="true">
      {Array.from({ length: beans }, (_, i) => {
        const depth = rand(i, 1); // 0 = far, 1 = near
        const size = 14 + depth * 30;
        const style: CSSProperties = {
          left: `${(rand(i, 2) * 100).toFixed(1)}%`,
          top: `${(rand(i, 3) * 100).toFixed(1)}%`,
          filter: `blur(${depth > 0.75 ? 3.5 : depth < 0.25 ? 2.2 : 0.4}px)`,
          opacity: 0.25 + depth * 0.5,
          animationDuration: `${9 + rand(i, 4) * 8}s`,
          animationDelay: `-${(rand(i, 5) * 12).toFixed(2)}s`,
          ['--r0' as string]: `${Math.round(rand(i, 6) * 360)}deg`,
        };
        return (
          <div key={`b${i}`} className="lcl-bean-float" style={style}>
            <Bean size={size} />
          </div>
        );
      })}
      {Array.from({ length: motes }, (_, i) => (
        <span
          key={`m${i}`}
          className="lcl-mote"
          style={{
            left: `${(rand(i, 7) * 100).toFixed(1)}%`,
            top: `${(20 + rand(i, 8) * 80).toFixed(1)}%`,
            width: `${2 + rand(i, 9) * 3}px`,
            height: `${2 + rand(i, 9) * 3}px`,
            animationDuration: `${7 + rand(i, 10) * 7}s`,
            animationDelay: `-${(rand(i, 11) * 10).toFixed(2)}s`,
          }}
        />
      ))}
    </div>
  );
});

/* ═════════════ CoffeeScene – stacks Machine → Cup → Stream → Steam ═════════════ */
export interface CoffeeSceneProps {
  scene: SceneState;
  /** Animation time in seconds. */
  t: number;
  /** 0..1 drips after the stream stops. */
  drip?: number;
  logoSrc?: string;
  /** Reduced motion: no waves / wobble / vibration. */
  still?: boolean;
  /** Extra CSS transform for the "camera" (3D rotate, dolly, close-up). */
  camera?: string;
  /** Per-layer blur (depth of field) in px. */
  machineBlur?: number;
  className?: string;
  style?: CSSProperties;
  /** Optional overlay inside the SVG (titles, check marks…), drawn last. */
  overlay?: ReactNode;
  title?: string;
}

/**
 * The full coffee scene: machine → glass (back) → coffee → stream → glass (front) → steam.
 * Each layer is an independent component; this file only stacks and aligns them.
 */
export function CoffeeScene({ scene, t, drip = 0, logoSrc, still = false, camera, machineBlur = 0, className, style, overlay, title }: CoffeeSceneProps) {
  const id = useSvgId();
  const sY = surfaceY(scene.fill);
  const target = scene.fill > 0.001 ? sY : GLASS.innerBottomY;
  const reflId = `${id}-world`;

  return (
    <div className={`lcl-stage ${className ?? ''}`} style={style}>
      <div className="lcl-camera" style={{ transform: camera }}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="lcl-svg" role="img" aria-label={title ?? 'Machine à espresso Litha remplissant un verre'}>
          <defs>
            <radialGradient id={`${id}-floor`} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#000" stopOpacity="0.55" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${id}-reflFade`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
              <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id={`${id}-reflMask`} maskUnits="userSpaceOnUse" x="0" y={MACHINE.y1} width={VIEW.w} height={VIEW.h - MACHINE.y1}>
              <rect x="0" y={MACHINE.y1} width={VIEW.w} height={VIEW.h - MACHINE.y1} fill={`url(#${id}-reflFade)`} />
            </mask>
          </defs>

          {/* floor contact shadow (ambient occlusion) */}
          <ellipse cx={(MACHINE.x0 + MACHINE.x1 + MACHINE.depthX) / 2} cy={MACHINE.y1 - 2} rx={215} ry={18} fill={`url(#${id}-floor)`} />

          {/* floor reflection of the machine */}
          <g mask={`url(#${id}-reflMask)`} style={{ filter: 'blur(1.5px)' }}>
            <use href={`#${reflId}`} transform={`translate(0 ${MACHINE.y1 * 2}) scale(1 -1)`} />
          </g>

          <g style={{ filter: machineBlur > 0.05 ? `blur(${machineBlur}px)` : undefined }}>
            <CoffeeMachine
              groupId={reflId}
              power={scene.power}
              vibrate={scene.vibrate && !still}
              grinding={scene.grinding && !still}
              screenLabel={scene.screenLabel}
              screenPercent={scene.screenPercent}
              screenMode={scene.screenMode}
              logoSrc={logoSrc}
            />
          </g>

          <CoffeeCup
            fill={scene.fill}
            t={t}
            flow={scene.flow * (scene.reach >= 0.999 ? 1 : 0)}
            steam={scene.steam}
            offsetX={scene.glassOffsetX}
            opacity={scene.glassOpacity}
            still={still}
          >
            {/* stream sits between the glass walls: open air above the rim, seen through the front wall inside */}
            <CoffeeStream flow={scene.flow} reach={scene.reach} drip={drip} targetY={target} t={t} still={still} offsetX={-scene.glassOffsetX} />
          </CoffeeCup>

          {overlay}
        </svg>
      </div>
    </div>
  );
}

/* ═════════════ CoffeeLoader – the loading card (usable inline, or inside CoffeeModal) ═════════════ */
export interface CoffeeLoaderProps {
  /** Real progress 0–100. `null`/`undefined` → indeterminate (no percentage claimed). */
  progress?: number | null;
  /** Explicit status. Default: 'loading'. Success is shown only when the app sends 'success' (or when `autoSuccess` is on and progress reaches 100). */
  status?: LoaderStatus;
  /** When true, progress=100 counts as success. Default false: the app must send status="success". */
  autoSuccess?: boolean;
  message?: string;
  theme?: LoaderTheme;
  size?: LoaderSize;
  /** ms the "coffee ready" state stays before onComplete. Default 1800. */
  duration?: number;
  locale?: Locale;
  /** URL of the official Litha Espresso logo. */
  logoSrc?: string;
  /** Freeze all animations. */
  paused?: boolean;
  /** Is it running (CoffeeModal passes its `show`). Default true. */
  active?: boolean;
  onComplete?: () => void;
  onError?: () => void;
  /** Shows a Cancel button while loading. */
  onCancel?: () => void;
  /** Shows a Retry button on error. */
  onRetry?: () => void;
  /** Shows a Close button on error / cancel. */
  onClose?: () => void;
  /** id given to the message (used by CoffeeModal for aria-labelledby). */
  titleId?: string;
  className?: string;
}

export function CoffeeLoader({
  progress,
  status,
  autoSuccess = false,
  message,
  theme = 'forest',
  size = 'md',
  duration = 1800,
  locale = 'fr',
  logoSrc,
  paused = false,
  active = true,
  onComplete,
  onError,
  onCancel,
  onRetry,
  onClose,
  titleId,
  className,
}: CoffeeLoaderProps) {
  const ownTitleId = useId();
  const tid = titleId ?? ownTitleId;
  const s = useCoffeeAnimation({ active, progress, status, autoSuccess, message, locale, paused, duration, onComplete, onError });
  const m = s.messages;
  const loading = s.status === 'loading';
  const indet = s.indeterminate && loading;

  return (
    <div
      className={`lcl-card ${s.reducedMotion ? 'lcl-reduced' : ''} ${className ?? ''}`}
      data-theme={theme}
      data-size={size}
      aria-busy={loading}
    >
      <Particles beans={size === 'sm' ? 5 : 8} motes={s.reducedMotion ? 0 : 18} opacity={theme === 'cream' ? 0.6 : 0.9} />
      <CoffeeScene scene={s.scene} t={s.t} drip={s.drip} logoSrc={logoSrc} still={s.reducedMotion} className={s.reducedMotion ? '' : 'lcl-stage--idle'} />

      <div className="lcl-info">
        <div className="lcl-message-row">
          {s.done && (
            <svg className="lcl-check" viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="14" fill="none" stroke="var(--lcl-crema)" strokeWidth="2" />
              <path d="M9.5,16.5 l4.5,4.5 l8.5,-9.5" fill="none" stroke="var(--lcl-crema)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          <p className="lcl-message" id={tid}>
            {s.text}
          </p>
        </div>

        <div
          className={`lcl-progress ${indet ? 'lcl-progress--indeterminate' : ''}`}
          role="progressbar"
          aria-label={m.loadingLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={s.percent ?? undefined}
          aria-valuetext={s.percent === null ? s.text : `${s.percent}%`}
        >
          <div className="lcl-progress-fill" style={indet ? undefined : { width: `${s.fill * 100}%` }} />
        </div>
        <div className="lcl-meta">
          <span className="lcl-percent">{s.percent === null ? '—' : `${s.percent}%`}</span>
          <span>Litha Espresso</span>
        </div>

        {(loading && onCancel) || s.status === 'error' || s.status === 'cancelled' ? (
          <div className="lcl-actions">
            {loading && onCancel && (
              <button type="button" className="lcl-btn" onClick={onCancel}>
                {m.cancel}
              </button>
            )}
            {s.status === 'error' && onRetry && (
              <button type="button" className="lcl-btn lcl-btn--primary" onClick={onRetry}>
                {m.retry}
              </button>
            )}
            {(s.status === 'error' || s.status === 'cancelled') && onClose && (
              <button type="button" className="lcl-btn" onClick={onClose}>
                {m.close}
              </button>
            )}
          </div>
        ) : null}
      </div>

      {/* announces message changes only (not every percent) */}
      <div className="lcl-sr-only" aria-live={s.status === 'error' ? 'assertive' : 'polite'} role="status">
        {s.text}
      </div>
    </div>
  );
}
