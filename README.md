# Litha Coffee Loading

What we are building, how the code is organised, and the rules every change must follow.

## What we are building

A loading component for the Nuit de l'Info 2026 challenge "Litha Coffee Loading", set by Litha Espresso Chartres.
The brief requires:

- a loader that looks like a **Litha Espresso coffee machine**
- shown in a **modal**
- an animated machine that **progressively fills a glass of coffee**
- when loading ends, the **coffee is ready** and the window **can close**
- a **reusable, customisable JavaScript component**
- **distributed as an npm package** that **any developer** can integrate in a web app

Judging spirit: creativity, innovation, technical mastery. The official deliverables ("Éléments attendus") are published at the start of the night; if they contradict this file, they win.

## Architecture

```
packages/coffee-loader/src/
  components/
    CoffeeModal.tsx     shows / hides the loader: overlay, focus trap, Escape, open/close transitions
    CoffeeLoader.tsx    assembles the card: particles, scene, message, progress bar, action buttons
                        also holds CoffeeScene (stacks machine → glass → stream → steam) and Particles
    CoffeeMachine.tsx   machine SVG, logo, screen, CoffeeStream
    CoffeeCup.tsx       glass, coffee and crema (CoffeeLiquid), steam
  hooks/useCoffeeLoader.ts   decides: smoothed progress, status, messages FR/EN, callbacks, reduced motion
  types/index.ts             public types + shared scene geometry (VIEW, MACHINE, GLASS, surfaceY)
  animations/coffee-animations.css   styles and keyframes, every class prefixed `lcl-`
  index.ts                   public exports
apps/demo/                   demo app (Vite + React), deployed to GitHub Pages
```

Responsibilities: the **hook decides**, **CoffeeLoader assembles**, **CoffeeModal shows**. Keep it that way.

## Non-negotiable rules

1. The coffee level follows real progress and **never exceeds it**.
2. **Success is shown only when the host app confirms it** (`status="success"`, or `progress=100` only when `autoSuccess` is on).
3. `progress={null}` or `undefined` = indeterminate: the machine pours, **no percentage is shown**.
4. Error looks clearly different from success.
5. Progress values are clamped to 0–100; `NaN` is treated as indeterminate.
6. Every timer, rAF loop and listener is cleaned up on unmount or when stopped.
7. `prefers-reduced-motion`: no wobble, waves, vibration, drops or floating particles; levels jump instead of easing.
8. The library never controls the host's real operation (no fetch, no abort inside the package).
9. No dependency on Next.js. No new runtime dependency without asking first.
10. Every CSS class starts with `lcl-`. Every SVG id is unique per instance (`useId`), never a fixed string.
11. No `filter` (blur, drop-shadow) on elements that move every frame.
12. No copied third-party assets (Lottie files, CodePen code, images). The machine is our own drawing.

## Performance rules

- Per-frame animation values (time, wobble, stream shape, drops) are written through refs or CSS custom properties, **not React state** that re-renders the tree.
- `CoffeeMachine` is memoised and re-renders only when its own props change.
- Target: a steady 60 fps on a mid-range phone in Chrome DevTools with 4× CPU throttling.

## Accessibility

`role="dialog"` + `aria-modal` + `aria-labelledby`; focus moves into the modal and returns on close; Escape cancels while loading and closes when done; `role="progressbar"` with `aria-valuenow` (omitted when indeterminate); one polite live region announcing message changes only, assertive on error; AA contrast in both themes.

## Commands

```bash
npm install
npm run build        # builds packages/coffee-loader → dist (ESM + CJS + .d.ts + styles.css)
npm run typecheck
npm test             # vitest
npm run dev          # demo app
```

## Working style

- Make the smallest change that completes the task. Do not refactor unrelated code.
- After each change: `npm run typecheck && npm test && npm run build` must pass.
- Commit after each completed phase of BUILD_PLAN.md, on its own branch.
- When a decision is genuinely ours (API shape, a new dependency, removing a feature), stop and ask.
