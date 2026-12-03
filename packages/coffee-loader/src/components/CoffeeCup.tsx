import { memo, useId, type ReactNode } from 'react';
import { CUP as G, CUP_PLACEMENT as P, clamp01, cupSurfaceY, innerHalfWidth, lerp, outerHalfWidth, smooth } from '../types';

/** Visual theme of the loader card – the glass outline must stay visible on both. */
export type CoffeeCupTheme = 'forest' | 'cream';

/** SVG-safe unique id (React 18 gives ":r0:", React 19 "«r0»" / "_r_0_"). */
function useSvgId() {
  return useId().replace(/[^a-zA-Z0-9_-]/g, '');
}

/** Clamp to 0..1 and turn NaN / undefined into 0. */
const unit = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : 0);

/* ═════════════ Glass ═════════════ */
export interface GlassProps {
  /** Horizontal offset in scene units (slide-in). */
  offsetX?: number;
  opacity?: number;
  /** 0..1 – tints the thick glass base once coffee is inside. */
  tint?: number;
  /** 'forest' (dark background, light glass edges) or 'cream' (light background, dark glass edges). */
  theme?: CoffeeCupTheme;
  /** Content drawn INSIDE the glass (liquid, stream end) – sits between back and front walls. */
  children?: ReactNode;
}

const f2 = (n: number) => n.toFixed(2);

/** Samples (y, halfWidth) pairs of a wall profile from y0 to y1. */
function profilePoints(y0: number, y1: number, half: (y: number) => number, n = 18) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const y = lerp(y0, y1, i / n);
    return [y, half(y)] as const;
  });
}

/** Right side of a profile going down, then the left side coming back up (for closed shapes). */
function sides(cx: number, pts: ReadonlyArray<readonly [number, number]>) {
  const right = pts.map(([y, h]) => `L${f2(cx + h)},${f2(y)}`).join(' ');
  const left = [...pts].reverse().map(([y, h]) => `L${f2(cx - h)},${f2(y)}`).join(' ');
  return { right, left };
}

/** Path of the inner cavity – exported so the liquid can be clipped to the glass shape. */
export function glassCavityPath(cx = G.cx) {
  const r = 6;
  const b = G.innerBottomY;
  const ib = G.innerBottomHalf;
  const { right, left } = sides(cx, profilePoints(G.innerTopY, b - r, innerHalfWidth));
  return [
    `M${cx - G.innerTopHalf},${G.innerTopY}`,
    right,
    `Q${cx + ib},${b} ${cx + ib - r},${b}`,
    `L${cx - ib + r},${b}`,
    `Q${cx - ib},${b} ${f2(cx - innerHalfWidth(b - r))},${b - r}`,
    left,
    'Z',
  ].join(' ');
}

/** Bowl + short foot with a slight waist and a perspective (elliptical) bottom. */
function outerPath(cx: number) {
  const { right, left } = sides(cx, profilePoints(G.rimY, G.footTopY, outerHalfWidth));
  const ft = G.footTopY;
  const b = G.bottomY;
  const fw = G.footHalf;
  const w = G.outerBottomHalf - 1.5; // waist
  return [
    `M${cx - G.outerTopHalf},${G.rimY}`,
    right,
    `Q${cx + w},${ft + 4} ${cx + fw},${b - 3}`,
    `A${fw},3 0 0 1 ${cx - fw},${b - 3}`,
    `Q${cx - w},${ft + 4} ${cx - G.outerBottomHalf},${ft}`,
    left,
    'Z',
  ].join(' ');
}

/** Thick glass floor between the cavity and the bottom of the foot. */
function basePath(cx: number) {
  const iw = G.innerBottomHalf + 1;
  const ft = G.footTopY;
  const b = G.bottomY - 1;
  const fw = G.footHalf - 1;
  const w = G.outerBottomHalf - 2.5;
  return [
    `M${cx - iw},${G.innerBottomY - 1}`,
    `A${iw},3.5 0 0 0 ${cx + iw},${G.innerBottomY - 1}`,
    `L${cx + G.outerBottomHalf - 1},${ft}`,
    `Q${cx + w},${ft + 4} ${cx + fw},${b - 2}`,
    `A${fw},2.6 0 0 1 ${cx - fw},${b - 2}`,
    `Q${cx - w},${ft + 4} ${cx - G.outerBottomHalf + 1},${ft}`,
    'Z',
  ].join(' ');
}

/** The two inner wall edges (thickness of the glass), as open lines. */
function innerWallLines(cx: number) {
  const pts = profilePoints(G.innerTopY + 2, G.innerBottomY - 4, innerHalfWidth, 12);
  const line = (sign: number) => pts.map(([y, h], i) => `${i === 0 ? 'M' : 'L'}${f2(cx + sign * h)},${f2(y)}`).join(' ');
  return `${line(-1)} ${line(1)}`;
}

/** Vertical reflection band that follows the curved wall (u = fraction of the half-width, -1..1). */
function stripePath(cx: number, u0: number, u1: number, y0: number, y1: number) {
  const pts = profilePoints(y0, y1, outerHalfWidth, 10);
  const a = pts.map(([y, h], i) => `${i === 0 ? 'M' : 'L'}${f2(cx + u0 * h)},${f2(y)}`).join(' ');
  const c = [...pts].reverse().map(([y, h]) => `L${f2(cx + u1 * h)},${f2(y)}`).join(' ');
  return `${a} ${c} Z`;
}

/** C-shaped glass handle on the right side of the cup. */
function handlePath(cx: number) {
  const y1 = G.rimY + 14;
  const y2 = G.footTopY - 18;
  const x1 = cx + outerHalfWidth(y1) - 1.5;
  const x2 = cx + outerHalfWidth(y2) - 1.5;
  return [
    `M${f2(x1)},${y1}`,
    `C${f2(x1 + 16)},${y1 - 8} ${f2(x1 + 33)},${y1 - 2} ${f2(x1 + 32)},${y1 + 17}`,
    `C${f2(x1 + 31)},${y1 + 33} ${f2(x2 + 20)},${y2 - 8} ${f2(x2)},${y2}`,
  ].join(' ');
}

/**
 * Transparent glass tea/coffee cup with a handle (independent SVG layer).
 * Handle → back wall → children (coffee) → thick base → front wall with reflections & rim.
 */
export const Glass = memo(function Glass({ offsetX = 0, opacity = 1, tint = 0, theme = 'forest', children }: GlassProps) {
  const id = useSvgId();
  /** Colour of the glass edges: white on the dark theme, roasted brown on the cream one. */
  const ink = theme === 'cream' ? '#3a2416' : '#fff';
  const edge = theme === 'cream' ? 0.55 : 1; // dark ink needs less opacity to read as glass
  const u = (n: string) => `${id}-${n}`;
  const cx = G.cx;
  const L = cx - G.outerTopHalf;
  const R = cx + G.outerTopHalf;
  const ry = G.rimRy;
  const outer = outerPath(cx);
  const base = basePath(cx);
  const handle = handlePath(cx);
  const top = G.rimY + 9;
  const low = G.footTopY - 8;

  return (
    <g transform={`translate(${offsetX} 0)`} opacity={opacity}>
      <defs>
        <linearGradient id={u('wall')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="0.06" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="0.2" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.01" />
          <stop offset="0.72" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="0.9" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id={u('base')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={u('baseTint')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a3312" stopOpacity="0.85" />
          <stop offset="1" stopColor="#c27a3a" stopOpacity="0.35" />
        </linearGradient>
        <radialGradient id={u('contact')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.7" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={u('caustic')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#d48a45" stopOpacity="0.55" />
          <stop offset="1" stopColor="#d48a45" stopOpacity="0" />
        </radialGradient>
        {/* solid glass tube: only the two edges of the handle stroke */}
        <mask id={u('handleEdges')} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="300">
          <path d={handle} stroke="#fff" strokeWidth={9} fill="none" />
          <path d={handle} stroke="#000" strokeWidth={5.6} fill="none" />
        </mask>
      </defs>

      {/* contact shadow (ambient occlusion) */}
      <ellipse cx={cx + 6} cy={G.bottomY + 1} rx={G.footHalf + 14} ry={5} fill={`url(#${u('contact')})`} />
      {/* warm caustic cast through the coffee onto the tray */}
      <ellipse cx={cx + 16} cy={G.bottomY + 2} rx={38 * tint} ry={4 * tint} fill={`url(#${u('caustic')})`} opacity={tint} />

      {/* handle */}
      <path d={handle} stroke={ink} strokeOpacity={theme === 'cream' ? 0.1 : 0.2} strokeWidth={9} fill="none" />
      <path d={handle} stroke={ink} strokeOpacity={0.7 * edge} strokeWidth={9} fill="none" mask={`url(#${u('handleEdges')})`} />
      <path d={handle} stroke="#fff" strokeOpacity={0.4} strokeWidth={2.2} strokeLinecap="round" fill="none" pathLength={100} strokeDasharray="0 8 52 100" />

      {/* back wall + back rim */}
      <path d={outer} fill={ink} fillOpacity={theme === 'cream' ? 0.04 : 0.05} />
      <path d={`M${L + 1},${G.rimY} A${G.outerTopHalf - 1},${ry} 0 0 1 ${R - 1},${G.rimY}`} fill="none" stroke={ink} strokeOpacity={0.55 * edge} strokeWidth={1.2} />
      <path d={`M${L + 3},${G.rimY + 0.6} A${G.outerTopHalf - 3},${ry - 0.6} 0 0 1 ${R - 3},${G.rimY + 0.6}`} fill="none" stroke={ink} strokeOpacity={0.25 * edge} strokeWidth={0.8} />

      {/* inside: coffee, stream end, bubbles */}
      {children}

      {/* thick base with the concentric reflections of the glass floor */}
      <path d={base} fill={`url(#${u('base')})`} />
      <path d={base} fill={`url(#${u('baseTint')})`} opacity={tint * 0.55} />
      {[22, 14, 7].map((rx, i) => (
        <ellipse key={rx} cx={cx} cy={G.innerBottomY + 1 + i * 0.4} rx={rx} ry={rx * 0.14} fill="none" stroke="#fff" strokeOpacity={0.35 - i * 0.07} strokeWidth={0.8} />
      ))}
      <path
        d={`M${cx - G.footHalf + 3},${G.footTopY + 4} A${G.footHalf - 3},2.5 0 0 0 ${cx + G.footHalf - 3},${G.footTopY + 4}`}
        fill="none"
        stroke="#fff"
        strokeOpacity={0.28}
        strokeWidth={0.8}
      />
      <path
        d={`M${cx - G.footHalf + 1.5},${G.bottomY - 3} Q${cx},${G.bottomY + 2} ${cx + G.footHalf - 1.5},${G.bottomY - 3}`}
        fill="none"
        stroke="#fff"
        strokeOpacity={0.4}
        strokeWidth={1}
      />

      {/* front wall reflections (bands follow the curved wall) */}
      <path d={outer} fill={`url(#${u('wall')})`} />
      <path d={stripePath(cx, -0.66, -0.4, top, low)} fill="#fff" opacity={0.12} />
      <path d={stripePath(cx, -0.3, -0.22, top + 4, low - 4)} fill="#fff" opacity={0.07} />
      <path d={stripePath(cx, 0.3, 0.52, top, low)} fill="#fff" opacity={0.12} />
      {/* glass thickness: inner wall edges */}
      <path d={innerWallLines(cx)} fill="none" stroke={ink} strokeOpacity={0.2 * edge} strokeWidth={0.8} />
      <path d={stripePath(cx, -0.9, -0.84, top + 2, low - 4)} fill="#fff" opacity={0.55} />
      <path d={stripePath(cx, 0.82, 0.87, top + 6, low - 8)} fill="#fff" opacity={0.3} />
      {/* outline */}
      <path d={outer} fill="none" stroke={ink} strokeOpacity={0.42 * edge} strokeWidth={0.9} />
      {/* thick rim: glass ring between outer and inner lip */}
      <path
        d={`M${L},${G.rimY} A${G.outerTopHalf},${ry} 0 1 0 ${R},${G.rimY} A${G.outerTopHalf},${ry} 0 1 0 ${L},${G.rimY} Z M${L + 3},${G.rimY + 0.6} A${G.outerTopHalf - 3},${ry - 0.6} 0 1 0 ${R - 3},${G.rimY + 0.6} A${G.outerTopHalf - 3},${ry - 0.6} 0 1 0 ${L + 3},${G.rimY + 0.6} Z`}
        fill={ink}
        fillOpacity={0.12 * edge}
        fillRule="evenodd"
      />
      {/* thick front rim: outer + inner lip */}
      <path d={`M${L},${G.rimY} A${G.outerTopHalf},${ry} 0 0 0 ${R},${G.rimY}`} fill="none" stroke={ink} strokeOpacity={0.75 * edge} strokeWidth={1.4} />
      <path
        d={`M${L + 3},${G.rimY + 0.6} A${G.outerTopHalf - 3},${ry - 0.6} 0 0 0 ${R - 3},${G.rimY + 0.6}`}
        fill="none"
        stroke={ink}
        strokeOpacity={0.3 * edge}
        strokeWidth={1}
      />
      <ellipse cx={cx - 34} cy={G.rimY + 3.4} rx={7} ry={1} fill="#fff" opacity={0.85} />
    </g>
  );
});

/* ═════════════ Espresso + crema ═════════════ */
export interface CoffeeLiquidProps {
  /** 0..1 level. */
  fill: number;
  /** Time in seconds (waves, ripples, bubbles). */
  t: number;
  /** 0..1 stream intensity – drives surface agitation & impact ripples. */
  flow: number;
  /** Disable waves for reduced motion. */
  still?: boolean;
  offsetX?: number;
}

const BUBBLES = Array.from({ length: 14 }, (_, i) => {
  const r = (n: number) => {
    const s = Math.sin(i * 91.17 + n * 13.37) * 24634.6345;
    return s - Math.floor(s);
  };
  return { a: r(1) * Math.PI * 2, d: 0.25 + r(2) * 0.7, s: 0.5 + r(3) * 1.1, sp: 0.05 + r(4) * 0.12 };
});

/**
 * Espresso inside the glass: dark body with back-light translucency, golden tiger-striped crema,
 * wavy surface, impact ripples and micro-bubbles. Clipped to the glass cavity so it always
 * follows the glass shape.
 */
export function CoffeeLiquid({ fill: rawFill, t, flow: rawFlow, still = false, offsetX = 0 }: CoffeeLiquidProps) {
  const id = useSvgId();
  const u = (n: string) => `${id}-${n}`;
  // the level never leaves 0..1, whatever the caller sends
  const fill = unit(rawFill);
  const flow = unit(rawFlow);
  if (fill <= 0.001) return null;

  const cx = G.cx;
  const sY = cupSurfaceY(fill);
  const hw = innerHalfWidth(sY) + 1;
  const ry = lerp(2.6, 4.8, smooth(0, 0.4, fill)); // perspective of the surface ellipse
  const agitation = still ? 0 : 0.35 + flow * 1.1;

  // crema thickness grows during the extraction
  const cremaH = fill < 0.03 ? 0 : lerp(1.5, 11, smooth(0.04, 0.75, fill));

  // front edge of the surface (wavy)
  const N = 28;
  let front = '';
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    const x = cx - hw + k * hw * 2;
    const ell = Math.sqrt(Math.max(0, 1 - Math.pow((x - cx) / hw, 2)));
    const wave =
      Math.sin(x * 0.11 + t * 3.2) * agitation * 0.8 +
      Math.sin(x * 0.23 - t * 5.1) * agitation * 0.4 -
      Math.exp(-Math.pow((x - cx) / 7, 2)) * flow * 1.6; // dip where the stream lands
    front += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${(sY + ell * ry + wave).toFixed(2)} `;
  }
  const surfacePath = `${front} A${hw},${ry} 0 0 0 ${cx - hw},${sY} Z`;

  return (
    <g transform={`translate(${offsetX} 0)`}>
      <defs>
        <clipPath id={u('cavity')}>
          <path d={glassCavityPath(cx)} />
        </clipPath>
        <linearGradient id={u('body')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a2a10" />
          <stop offset="0.18" stopColor="#3a1808" />
          <stop offset="0.6" stopColor="#220d04" />
          <stop offset="1" stopColor="#140702" />
        </linearGradient>
        <linearGradient id={u('cyl')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.55" />
          <stop offset="0.18" stopColor="#a4501d" stopOpacity="0.28" />
          <stop offset="0.34" stopColor="#7a3a14" stopOpacity="0.12" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0.05" />
          <stop offset="0.9" stopColor="#c0682c" stopOpacity="0.2" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={u('crema')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9a466" />
          <stop offset="0.45" stopColor="#b8773c" />
          <stop offset="1" stopColor="#5a2a10" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={u('top')} cx="0.42" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#f0cd96" />
          <stop offset="0.55" stopColor="#d49b5b" />
          <stop offset="1" stopColor="#9c5a26" />
        </radialGradient>
        <filter id={u('tiger')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09 0.6" numOctaves={2} seed={7} result="n" />
          <feColorMatrix
            in="n"
            type="matrix"
            values="0 0 0 0 0.32  0 0 0 0 0.14  0 0 0 0 0.05  0 0 0 2.2 -0.95"
            result="spots"
          />
          <feComposite in="spots" in2="SourceAlpha" operator="in" />
        </filter>
        <filter id={u('mottle')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.18" numOctaves={2} seed={3} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.22  0 0 0 0 0.08  0 0 0 1.8 -0.85" result="spots" />
          <feComposite in="spots" in2="SourceAlpha" operator="in" />
        </filter>
      </defs>

      <g clipPath={`url(#${u('cavity')})`}>
        {/* body */}
        <rect x={cx - 60} y={sY} width={120} height={G.innerBottomY - sY + 2} fill={`url(#${u('body')})`} />
        <rect x={cx - G.innerTopHalf} y={sY} width={G.innerTopHalf * 2} height={G.innerBottomY - sY + 2} fill={`url(#${u('cyl')})`} />

        {/* crema band */}
        {cremaH > 0 && (
          <>
            <rect x={cx - 60} y={sY} width={120} height={cremaH + ry} fill={`url(#${u('crema')})`} />
            <rect x={cx - 60} y={sY} width={120} height={cremaH + ry} fill="#000" filter={`url(#${u('tiger')})`} opacity={0.9} />
          </>
        )}

        {/* incoming espresso swirling down through the crema while pouring */}
        {flow > 0.05 && (
          <path
            d={`M${cx - 2.2},${sY} C${cx - 4},${sY + 14} ${cx + 6},${sY + 22} ${cx + 3},${sY + Math.min(40, (G.innerBottomY - sY) * 0.8)}`}
            stroke="#1a0904"
            strokeWidth={3.2 * flow}
            fill="none"
            opacity={0.45 * flow}
          />
        )}

        {/* surface (ellipse with wavy front edge) */}
        <path d={surfacePath} fill={cremaH > 0 ? `url(#${u('top')})` : '#4a2210'} />
        {cremaH > 0 && <path d={surfacePath} fill="#000" filter={`url(#${u('mottle')})`} opacity={0.7} />}
        {/* meniscus highlight on the back edge */}
        <path d={`M${cx - hw},${sY} A${hw},${ry} 0 0 1 ${cx + hw},${sY}`} fill="none" stroke="#ffe6bf" strokeOpacity={0.45} strokeWidth={0.8} />

        {/* micro-bubbles in the crema */}
        {cremaH > 0 &&
          BUBBLES.map((b, i) => {
            const a = still ? b.a : b.a + t * b.sp; // frozen with reduced motion
            const bx = cx + Math.cos(a) * hw * b.d * 0.9;
            const by = sY + Math.sin(a) * ry * b.d * 0.9;
            return <circle key={i} cx={bx} cy={by} r={b.s * 0.7} fill="#fbe7c4" opacity={0.55} />;
          })}

        {/* impact ripples */}
        {flow > 0.08 &&
          !still &&
          [0, 1, 2].map((k) => {
            const p = (t * 1.6 + k / 3) % 1;
            return (
              <ellipse
                key={k}
                cx={cx}
                cy={sY + 0.6}
                rx={3 + p * 20}
                ry={(3 + p * 20) * (ry / hw)}
                fill="none"
                stroke="#f6d8a8"
                strokeWidth={0.9}
                opacity={(1 - p) * 0.55 * flow}
              />
            );
          })}
        {flow > 0.08 && <ellipse cx={cx} cy={sY + 0.4} rx={3.2 * flow + 0.6} ry={1.3} fill="#2a1006" opacity={0.85} />}
      </g>
    </g>
  );
}

/* ═════════════ Steam ═════════════ */
export interface SteamProps {
  /** 0..1 overall intensity. */
  intensity: number;
  offsetX?: number;
  /** Base Y the steam rises from (defaults to the glass rim). */
  fromY?: number;
}

const WISPS = [
  { dx: -14, d: 'M0,0 C-8,-18 10,-30 0,-50 C-9,-66 6,-80 -2,-96', w: 9, delay: 0, dur: 4.2 },
  { dx: 6, d: 'M0,0 C9,-16 -8,-32 2,-52 C10,-68 -4,-84 4,-100', w: 12, delay: 1.3, dur: 4.8 },
  { dx: 20, d: 'M0,0 C-6,-14 9,-28 0,-46 C-6,-60 6,-74 0,-90', w: 8, delay: 2.4, dur: 3.9 },
  { dx: -2, d: 'M0,0 C7,-20 -9,-34 0,-56 C7,-72 -6,-88 2,-104', w: 14, delay: 3.1, dur: 5.2 },
];

/**
 * Volumetric-looking steam: blurred, turbulence-displaced strokes animated with CSS keyframes
 * (rise, sway, fade). Independent layer – just set `intensity`.
 */
export const Steam = memo(function Steam({ intensity, offsetX = 0, fromY = G.rimY - 4 }: SteamProps) {
  const id = useSvgId();
  if (!(intensity > 0.01)) return null;
  return (
    <g transform={`translate(${G.cx + offsetX} ${fromY})`} opacity={Math.min(1, intensity)} style={{ pointerEvents: 'none' }}>
      <defs>
        <filter id={`${id}-steam`} x="-100%" y="-50%" width="300%" height="200%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.06" numOctaves={2} seed={4} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={14} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation={4.5} />
        </filter>
      </defs>
      <g filter={`url(#${id}-steam)`}>
        {WISPS.map((w, i) => (
          <path
            key={i}
            className="lcl-steam"
            d={w.d}
            transform={`translate(${w.dx} 0)`}
            stroke="#fff6ea"
            strokeOpacity={0.55}
            strokeWidth={w.w}
            strokeLinecap="round"
            fill="none"
            style={{ animationDelay: `-${w.delay}s`, animationDuration: `${w.dur}s` }}
          />
        ))}
      </g>
    </g>
  );
});

/* ═════════════ CoffeeCup = Glass + CoffeeLiquid + Steam ═════════════ */
export interface CoffeeCupProps {
  /** 0..1 – level of espresso (the progress indicator). */
  fill: number;
  /** Time in seconds. */
  t: number;
  /** 0..1 stream intensity landing in the cup (surface agitation). */
  flow?: number;
  /** 0..1 steam. */
  steam?: number;
  /** Horizontal slide in scene units (the glass arriving / leaving). */
  offsetX?: number;
  opacity?: number;
  still?: boolean;
  /** 'forest' (default) or 'cream' – keeps the glass readable on the card background. */
  theme?: CoffeeCupTheme;
  /** Extra content drawn inside the glass, in scene units (e.g. the end of the stream). */
  children?: ReactNode;
}

/**
 * Drawn in scene units (`VIEW`): the cup stands on the drip tray under the spout.
 * The glass IS the progress bar: `fill` is the progress (0..1), never more.
 * Purely decorative – the parent provides role="progressbar" / aria-valuenow.
 */
export function CoffeeCup({ fill: rawFill, t, flow = 0, steam: rawSteam = 0, offsetX = 0, opacity = 1, still = false, theme = 'forest', children }: CoffeeCupProps) {
  const fill = unit(rawFill);
  const steam = unit(rawSteam);
  return (
    <g aria-hidden="true" transform={`translate(${offsetX} 0)`}>
      {/* the cup is drawn in CUP units, then placed on the drip tray */}
      <g transform={`translate(${P.x} ${P.y}) scale(${P.scale})`}>
        <Glass opacity={opacity} tint={Math.min(1, fill * 4)} theme={theme}>
          <CoffeeLiquid fill={fill} t={t} flow={flow} still={still} />
          {/* children are in scene units: undo the placement */}
          <g transform={`scale(${1 / P.scale}) translate(${-P.x} ${-P.y})`}>{children}</g>
        </Glass>
        <Steam intensity={still ? steam * 0.6 : steam} />
      </g>
    </g>
  );
}
