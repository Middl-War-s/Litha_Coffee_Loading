import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

/** Toggle to simulate `prefers-reduced-motion: reduce` (levels jump: no rAF needed in tests). */
export const media = { reduce: false };

window.matchMedia = ((q: string) => ({
  matches: media.reduce && q.includes('reduce'),
  media: q,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia;

afterEach(() => {
  cleanup();
  media.reduce = false;
});
