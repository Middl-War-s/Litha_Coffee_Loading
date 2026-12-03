import { memo, useId } from 'react';
import { GLASS as G, MACHINE as M, SPOUT, TRAY_Y, lerp, smooth } from '../types';
import type { SceneState } from '../types';

/** React's useId() can contain ':' (React 18) or '«»' (React 19); keep only characters safe inside url(#…). */
const useSvgId = () => useId().replace(/[^a-zA-Z0-9_-]/g, '');

/* ═════════════ Brand logo ═════════════ */
export interface BrandLogoProps {
  /** Centre of the logo (SVG units). */
  x: number;
  y: number;
  /** Target width of the logo (SVG units). */
  width: number;
  color?: string;
  /**
   * URL of the OFFICIAL Litha Espresso logo (e.g. `/brand/logo-menu-litha.svg`).
   * When provided it is drawn with preserveAspectRatio (never distorted).
   * When absent, a neutral typographic placeholder of the brand name is drawn —
   * replace it with the official file before publishing.
   */
  src?: string;
  /** Aspect ratio (w/h) of the official file, used to reserve the right box. */
  aspect?: number;
  opacity?: number;
}

/** SVG-embeddable brand mark. Works inside the machine, the scene, or the end card. */
export const BrandLogo = memo(function BrandLogo({ x, y, width, color = '#f4ecdc', src, aspect = 3.2, opacity = 1 }: BrandLogoProps) {
  if (src) {
    const h = width / aspect;
    return (
      <image
        href={src}
        x={x - width / 2}
        y={y - h / 2}
        width={width}
        height={h}
        preserveAspectRatio="xMidYMid meet"
        opacity={opacity}
      />
    );
  }
  const s = width / 120;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color} opacity={opacity} aria-label="Litha Espresso">
      <text
        x={0}
        y={2}
        textAnchor="middle"
        fontFamily="'Cormorant Garamond', 'Playfair Display', Georgia, serif"
        fontWeight={600}
        fontSize={30}
        letterSpacing={7}
      >
        LITHA
      </text>
      <text
        x={0}
        y={16}
        textAnchor="middle"
        fontFamily="'Manrope', 'Helvetica Neue', Arial, sans-serif"
        fontWeight={600}
        fontSize={6.4}
        letterSpacing={3.2}
      >
        ESPRESSO
      </text>
    </g>
  );
});

/* ═════════════ Machine ═════════════ */
export interface CoffeeMachineProps {
  power: number;
  vibrate: boolean;
  grinding: boolean;
  screenLabel: string;
  screenPercent: number | null;
  screenMode: SceneState['screenMode'];
  logoSrc?: string;
  /** Id used for the floor reflection (<use href>). */
  groupId?: string;
}

/** Pre-computed bean positions inside the hopper (deterministic). */
const HOPPER_BEANS = Array.from({ length: 34 }, (_, i) => {
  const r = (n: number) => {
    const s = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
  const row = Math.floor(i / 9);
  return {
    x: 214 + (i % 9) * 18 + r(1) * 8 + (row % 2) * 6,
    y: 88 - row * 9 - r(2) * 4,
    rot: r(3) * 180,
    s: 0.85 + r(4) * 0.3,
    shade: r(5),
  };
});

/**
 * Professional bean-to-cup office machine in 3/4 view, in Litha brand colours
 * (deep forest green body, brushed-steel cup area, warm-white LEDs).
 * Pure SVG; every element is vector so it scales to any size.
 */
export const CoffeeMachine = memo(function CoffeeMachine({
  power,
  vibrate,
  grinding,
  screenLabel,
  screenPercent,
  screenMode,
  logoSrc,
  groupId,
}: CoffeeMachineProps) {
  const id = useSvgId();
  const u = (n: string) => `${id}-${n}`;
  const { x0, x1, y0, y1, depthX: dx, depthY: dy, radius } = M;
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;

  // Screen geometry
  const sx = 176, sy = 194, sw = 188, sh = 102;
  const ringC = { x: sx + 44, y: sy + sh / 2 };
  const ringR = 27;
  const circ = 2 * Math.PI * ringR;
  const pct = screenPercent ?? 0;
  const accent = screenMode === 'error' ? '#f2a03d' : '#e8c48a';

  return (
    <g id={groupId} className={vibrate ? 'lcl-vibrate' : undefined}>
      <defs>
        <linearGradient id={u('front')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b5543" />
          <stop offset="0.45" stopColor="#134636" />
          <stop offset="1" stopColor="#0b2f24" />
        </linearGradient>
        <linearGradient id={u('sheen')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.06" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.09" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.93" stopColor="#000" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={u('side')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0a2a20" />
          <stop offset="0.7" stopColor="#0d3328" />
          <stop offset="1" stopColor="#174a3b" />
        </linearGradient>
        <linearGradient id={u('top')} x1="0" y1="1" x2="0.3" y2="0">
          <stop offset="0" stopColor="#24644f" />
          <stop offset="1" stopColor="#2f7660" />
        </linearGradient>
        <linearGradient id={u('steelH')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5d6663" />
          <stop offset="0.18" stopColor="#d9dfdc" />
          <stop offset="0.32" stopColor="#8f9894" />
          <stop offset="0.55" stopColor="#f4f7f5" />
          <stop offset="0.75" stopColor="#7c8581" />
          <stop offset="1" stopColor="#3e4542" />
        </linearGradient>
        <linearGradient id={u('steelV')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9eeeb" />
          <stop offset="0.35" stopColor="#a3aca8" />
          <stop offset="0.6" stopColor="#d2d8d5" />
          <stop offset="1" stopColor="#5f6865" />
        </linearGradient>
        <linearGradient id={u('recess')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3f3b" />
          <stop offset="0.25" stopColor="#4a4f4a" />
          <stop offset="0.7" stopColor="#2a2e2b" />
          <stop offset="1" stopColor="#151816" />
        </linearGradient>
        <linearGradient id={u('brushed')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.55" />
          <stop offset="0.12" stopColor="#000" stopOpacity="0.1" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="0.88" stopColor="#000" stopOpacity="0.1" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={u('cone')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe2b0" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#ffd59a" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffd59a" stopOpacity="0.04" />
        </linearGradient>
        <radialGradient id={u('screenGlow')} cx="0.3" cy="0.5" r="0.8">
          <stop offset="0" stopColor="#1b3a2f" />
          <stop offset="1" stopColor="#040706" />
        </radialGradient>
        <linearGradient id={u('glassHopper')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1a120c" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#2b1d12" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#3a2a1d" stopOpacity="0.45" />
          <stop offset="1" stopColor="#120c08" stopOpacity="0.9" />
        </linearGradient>
        <filter id={u('glow')} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <filter id={u('soft')} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <pattern id={u('grill')} width="8" height="10" patternUnits="userSpaceOnUse">
          <rect width="8" height="10" fill="#2a2f2c" />
          <rect x="1.5" width="5" height="10" fill="#111412" />
        </pattern>
        <clipPath id={u('hopperClip')}>
          <rect x={206} y={34} width={168} height={60} rx={8} />
        </clipPath>
        <clipPath id={u('recessClip')}>
          <rect x={166} y={346} width={208} height={262} rx={14} />
        </clipPath>
      </defs>

      {/* ── side face (3/4 depth) ───────────────────────── */}
      <path d={`M${x1 - 2},${y0 + 2} L${x1 + dx},${y0 + dy} L${x1 + dx},${y1 + dy - 6} Q${x1 + dx},${y1 + dy} ${x1 + dx - 4},${y1 + dy + 2} L${x1 - 2},${y1} Z`} fill={`url(#${u('side')})`} />
      {/* side vents */}
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M${x1 + 16},${y0 + 40 + i * 9} l26,-10.5`} stroke="#061c15" strokeWidth={3} strokeLinecap="round" opacity={0.75} />
      ))}
      {/* rim light on the back edge */}
      <path d={`M${x1 + dx},${y0 + dy + 4} L${x1 + dx},${y1 + dy - 4}`} stroke="#8fd1b6" strokeOpacity={0.35} strokeWidth={1.2} />
      {/* steel trim between side & front */}
      <path d={`M${x1 + 1},${y0 + 4} L${x1 + 1},${y1 - 4}`} stroke={`url(#${u('steelV')})`} strokeWidth={3} />

      {/* ── top face ───────────────────────── */}
      <path d={`M${x0 + 8},${y0} L${x0 + dx + 8},${y0 + dy} L${x1 + dx - 2},${y0 + dy} L${x1},${y0} Z`} fill={`url(#${u('top')})`} />

      {/* ── bean hopper ───────────────────────── */}
      <g>
        <path d="M374,36 L392,28 L392,86 L374,94 Z" fill="#0e0a07" opacity={0.85} />
        <rect x={206} y={34} width={168} height={60} rx={8} fill="#140d08" />
        <g clipPath={`url(#${u('hopperClip')})`}>
          <g className={grinding ? 'lcl-beans-grind' : undefined}>
            {HOPPER_BEANS.map((b, i) => (
              <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.rot}) scale(${b.s})`}>
                <ellipse rx={7} ry={4.8} fill={b.shade > 0.5 ? '#4a2612' : '#5b3017'} />
                <path d="M-6,0 Q-2,-2 0,0 T6,0" stroke="#1d0c05" strokeWidth={1.1} fill="none" />
                <ellipse rx={4} ry={1.4} cy={-2.4} fill="#c9875a" opacity={0.25} />
              </g>
            ))}
          </g>
          <rect x={206} y={34} width={168} height={60} fill={`url(#${u('glassHopper')})`} />
          {/* glass reflection */}
          <path d="M220,34 L244,34 L222,94 L206,94 Z" fill="#fff" opacity={0.09} />
          <path d="M252,34 L258,34 L236,94 L230,94 Z" fill="#fff" opacity={0.06} />
        </g>
        <rect x={206} y={34} width={168} height={60} rx={8} fill="none" stroke="#fff" strokeOpacity={0.18} />
        {/* lid */}
        <path d="M200,24 L218,16 L396,16 L380,24 Z" fill="#cfd6d2" />
        <rect x={200} y={22} width={182} height={13} rx={6} fill={`url(#${u('steelH')})`} />
        <rect x={276} y={10} width={30} height={7} rx={3.5} fill={`url(#${u('steelH')})`} />
      </g>

      {/* ── front body ───────────────────────── */}
      <rect x={x0} y={y0} width={w} height={y1 - y0} rx={radius} fill={`url(#${u('front')})`} />
      <rect x={x0} y={y0} width={w} height={y1 - y0} rx={radius} fill={`url(#${u('sheen')})`} />
      {/* top bevel highlight */}
      <path d={`M${x0 + radius},${y0 + 1.2} L${x1 - radius},${y0 + 1.2}`} stroke="#bfe7d6" strokeOpacity={0.45} strokeWidth={1.2} />
      {/* left edge specular */}
      <path d={`M${x0 + 1.5},${y0 + radius} L${x0 + 1.5},${y1 - radius}`} stroke="#d5f1e5" strokeOpacity={0.28} strokeWidth={1.4} />

      {/* ── brand ───────────────────────── */}
      <BrandLogo x={cx} y={146} width={112} src={logoSrc} />
      <path d={`M${x0 + 40},${178} L${x1 - 40},${178}`} stroke="#fff" strokeOpacity={0.08} />

      {/* ── touch screen ───────────────────────── */}
      <rect x={sx - 4} y={sy - 4} width={sw + 8} height={sh + 8} rx={15} fill="#0a1c16" stroke="#3f7563" strokeOpacity={0.5} />
      <rect x={sx} y={sy} width={sw} height={sh} rx={11} fill={`url(#${u('screenGlow')})`} />
      <g opacity={power} style={{ transition: 'opacity 600ms ease' }}>
        {/* ring */}
        <circle cx={ringC.x} cy={ringC.y} r={ringR} fill="none" stroke="#fff" strokeOpacity={0.1} strokeWidth={3} />
        {screenMode === 'brewing' && screenPercent === null ? (
          <circle
            className="lcl-spin"
            style={{ transformOrigin: `${ringC.x}px ${ringC.y}px` }}
            cx={ringC.x}
            cy={ringC.y}
            r={ringR}
            fill="none"
            stroke={accent}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={`${circ * 0.28} ${circ}`}
          />
        ) : (
          <circle
            cx={ringC.x}
            cy={ringC.y}
            r={ringR}
            fill="none"
            stroke={accent}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={`${(circ * (screenMode === 'done' ? 100 : screenMode === 'error' ? 100 : pct)) / 100} ${circ}`}
            transform={`rotate(-90 ${ringC.x} ${ringC.y})`}
          />
        )}
        {screenMode === 'done' ? (
          <path d={`M${ringC.x - 10},${ringC.y + 1} l7,7 l13,-15`} fill="none" stroke={accent} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
        ) : screenMode === 'error' ? (
          <text x={ringC.x} y={ringC.y + 9} textAnchor="middle" fill={accent} fontSize={26} fontWeight={700} fontFamily="Manrope, sans-serif">!</text>
        ) : (
          <text x={ringC.x} y={ringC.y + 5} textAnchor="middle" fill="#f6ead6" fontSize={screenPercent === null ? 12 : 14} fontWeight={600} fontFamily="Manrope, sans-serif">
            {screenPercent === null ? '•••' : `${Math.floor(pct)}%`}
          </text>
        )}
        <text x={sx + 86} y={sy + 40} fill="#f6ead6" fontSize={11.5} fontWeight={700} letterSpacing={1.6} fontFamily="Manrope, sans-serif">
          {screenLabel}
        </text>
        <text x={sx + 86} y={sy + 58} fill="#9fc7b6" fontSize={8.5} letterSpacing={1} fontFamily="Manrope, sans-serif">
          ESPRESSO · 30 ML
        </text>
        {/* strength dots */}
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={sx + 90 + i * 11} cy={sy + 75} r={3} fill={i < 4 ? accent : '#fff'} opacity={i < 4 ? 0.9 : 0.15} />
        ))}
      </g>
      {/* screen glare */}
      <path d={`M${sx},${sy + 18} L${sx + 70},${sy} L${sx + 120},${sy} L${sx},${sy + 60} Z`} fill="#fff" opacity={0.045} />

      {/* ── capacitive buttons ───────────────────────── */}
      {[214, 270, 326].map((bx, i) => {
        const active = i === 1 && power > 0.5 && screenMode === 'brewing';
        return (
          <g key={bx}>
            <circle cx={bx} cy={322} r={10} fill="#0b281f" stroke="#fff" strokeOpacity={0.14} />
            <circle cx={bx} cy={322} r={3.4} fill={active ? '#ffd28f' : '#d7efe5'} opacity={0.25 + power * (active ? 0.75 : 0.45)} />
            {active && <circle cx={bx} cy={322} r={7} fill="#ffcf85" opacity={0.5} filter={`url(#${u('glow')})`} className="lcl-pulse" />}
          </g>
        );
      })}

      {/* ── cup recess (brushed steel) ───────────────────────── */}
      <rect x={166} y={346} width={208} height={262} rx={14} fill={`url(#${u('recess')})`} />
      <g clipPath={`url(#${u('recessClip')})`}>
        <rect x={166} y={346} width={208} height={262} fill={`url(#${u('brushed')})`} />
        {/* brushed lines */}
        {Array.from({ length: 26 }, (_, i) => (
          <line key={i} x1={170 + i * 8} x2={170 + i * 8} y1={346} y2={608} stroke="#fff" strokeOpacity={0.025} />
        ))}
        {/* top occlusion */}
        <rect x={166} y={346} width={208} height={30} fill="#000" opacity={0.45} filter={`url(#${u('soft')})`} />
        {/* warm light cone */}
        <path d="M196,352 L344,352 L392,612 L148,612 Z" fill={`url(#${u('cone')})`} opacity={power} style={{ mixBlendMode: 'screen', transition: 'opacity 700ms ease' }} />
      </g>
      <rect x={166} y={346} width={208} height={262} rx={14} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={2} />
      {/* LED strip */}
      <rect x={186} y={350} width={168} height={2.6} rx={1.3} fill="#ffe4b8" opacity={0.25 + power * 0.75} />
      <rect x={186} y={348} width={168} height={6} rx={3} fill="#ffcf8a" opacity={power * 0.9} filter={`url(#${u('glow')})`} />

      {/* ── spout / brew head ───────────────────────── */}
      <path d="M232,352 L308,352 L308,384 Q308,394 298,394 L242,394 Q232,394 232,384 Z" fill={`url(#${u('steelH')})`} />
      <path d="M236,357 L304,357" stroke="#fff" strokeOpacity={0.5} />
      <rect x={252} y={366} width={36} height={8} rx={4} fill="#0f1a16" opacity={0.6} />
      <circle cx={SPOUT.cx} cy={370} r={1.8} fill={power > 0.5 ? '#ffd08a' : '#334'} />
      {SPOUT.nozzles.map((nx) => (
        <g key={nx}>
          <rect x={nx - 4.5} y={392} width={9} height={SPOUT.outletY - 392} rx={2} fill={`url(#${u('steelH')})`} />
          <ellipse cx={nx} cy={SPOUT.outletY} rx={4.5} ry={1.6} fill="#1a1410" />
        </g>
      ))}

      {/* ── drip tray ───────────────────────── */}
      <path d={`M152,${TRAY_Y - 6} L388,${TRAY_Y - 6} L384,${TRAY_Y + 2} L156,${TRAY_Y + 2} Z`} fill={`url(#${u('grill')})`} />
      <rect x={150} y={TRAY_Y + 2} width={240} height={30} rx={5} fill={`url(#${u('steelH')})`} />
      <path d={`M154,${TRAY_Y + 3.5} L386,${TRAY_Y + 3.5}`} stroke="#fff" strokeOpacity={0.7} />
      <rect x={150} y={TRAY_Y + 26} width={240} height={6} rx={3} fill="#000" opacity={0.25} />

      {/* ── plinth ───────────────────────── */}
      <rect x={x0 + 6} y={y1 - 10} width={w - 12} height={4} rx={2} fill="#000" opacity={0.35} />
    </g>
  );
});

/* ═════════════ Espresso stream (leaves the machine nozzles) ═════════════ */
export interface CoffeeStreamProps {
  /** 0..1 – thickness / intensity of the extraction. */
  flow: number;
  /** 0..1 – travel of the stream head from the nozzle to `targetY`. */
  reach: number;
  /** 0..1 – late-extraction drips once the stream has stopped. */
  drip?: number;
  /** Y where the stream lands (liquid surface or glass bottom). */
  targetY: number;
  t: number;
  still?: boolean;
  offsetX?: number;
}

type Pt = { x: number; y: number; w: number };

function ribbon(pts: Pt[], scale: number, shift = 0) {
  const left = pts.map((p) => `${(p.x + shift - (p.w * scale) / 2).toFixed(2)},${p.y.toFixed(2)}`);
  const right = pts.map((p) => `${(p.x + shift + (p.w * scale) / 2).toFixed(2)},${p.y.toFixed(2)}`).reverse();
  return `M${left.join(' L')} L${right.join(' L')} Z`;
}

/**
 * Twin espresso streams leaving the dual nozzle, converging into one "tiger tail" ribbon.
 * Drawn as three stacked ribbons (shadow body / amber core / specular) so it reads
 * as a lit, translucent cylinder of liquid at any size.
 */
export function CoffeeStream({ flow, reach, drip = 0, targetY, t, still = false, offsetX = 0 }: CoffeeStreamProps) {
  const id = useSvgId();
  const u = (n: string) => `${id}-${n}`;
  const y0 = SPOUT.outletY;
  const headY = lerp(y0, targetY, reach);
  const span = Math.max(1, targetY - y0);
  const turb = still ? 0 : 1;

  const streams: Pt[][] = [];
  if (flow > 0.01 && headY > y0 + 1) {
    SPOUT.nozzles.forEach((nx, i) => {
      const pts: Pt[] = [];
      const n = 26;
      for (let k = 0; k <= n; k++) {
        const y = y0 + ((headY - y0) * k) / n;
        const conv = smooth(y0, y0 + 46, y);
        const side = i === 0 ? -1 : 1;
        const x =
          lerp(nx, G.cx + side * 0.9, conv) +
          Math.sin(y * 0.12 - t * 17 + i * 2.1) * 0.35 * turb * conv +
          Math.sin(y * 0.05 - t * 6 + i) * 0.25 * turb;
        const fall = (y - y0) / span; // gravity thins the stream
        const pulse = 1 + 0.16 * turb * Math.sin(y * 0.34 - t * 32 + i * 1.3);
        const w = lerp(3.4, 2.5, fall) * flow * pulse;
        pts.push({ x, y, w });
      }
      streams.push(pts);
    });
  }

  // drips falling from the nozzles at the end of the extraction
  const drops: { x: number; y: number; s: number }[] = [];
  if (drip > 0.01) {
    SPOUT.nozzles.forEach((nx, i) => {
      const period = 1.1 + i * 0.37;
      const p = ((t + i * 0.45) % period) / period;
      const fallP = Math.max(0, (p - 0.35) / 0.65); // hangs, then falls
      const y = y0 + 2 + fallP * fallP * (targetY - y0);
      drops.push({ x: nx + (G.cx - nx) * 0.1 * fallP, y, s: fallP > 0 ? 1 : 0.6 + p * 1.2 });
    });
  }

  return (
    <g transform={`translate(${offsetX} 0)`}>
      <defs>
        <linearGradient id={u('core')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b3010" />
          <stop offset="0.5" stopColor="#a35a24" />
          <stop offset="1" stopColor="#7a3a14" />
        </linearGradient>
        <radialGradient id={u('nozzleGlow')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffb867" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffb867" stopOpacity="0" />
        </radialGradient>
      </defs>

      {streams.length > 0 && <ellipse cx={G.cx} cy={y0 + 2} rx={18} ry={6} fill={`url(#${u('nozzleGlow')})`} opacity={flow} />}

      {streams.map((pts, i) => (
        <g key={i}>
          <path d={ribbon(pts, 1)} fill="#2a1005" />
          <path d={ribbon(pts, 0.55, -0.15)} fill={`url(#${u('core')})`} />
          <path d={ribbon(pts, 0.18, -0.55)} fill="#f2c48c" opacity={0.55} />
          {/* rounded head while the stream is still travelling */}
          {reach < 0.999 && <ellipse cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} rx={pts[pts.length - 1].w * 0.55} ry={pts[pts.length - 1].w * 0.9} fill="#3a1608" />}
        </g>
      ))}

      {/* travelling highlights → sense of liquid speed */}
      {streams.length > 0 &&
        !still &&
        Array.from({ length: 7 }, (_, k) => {
          const p = ((t * 2.4 + k / 7) % 1) * ((headY - y0) / span);
          const y = y0 + 40 + p * (span - 40);
          if (y > headY - 2 || y < y0 + 40) return null;
          return <ellipse key={k} cx={G.cx - 0.6} cy={y} rx={0.9 * flow} ry={2.6} fill="#ffe0b0" opacity={0.45 * flow} />;
        })}

      {drops.map((d, i) => (
        <g key={i} opacity={drip}>
          <ellipse cx={d.x} cy={d.y} rx={1.5 * d.s} ry={2.2 * d.s} fill="#3a1608" />
          <ellipse cx={d.x - 0.5} cy={d.y - 0.6} rx={0.5 * d.s} ry={0.8 * d.s} fill="#f2c48c" opacity={0.7} />
        </g>
      ))}
    </g>
  );
}
