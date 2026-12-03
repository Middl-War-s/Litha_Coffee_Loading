import { defineConfig, type Options } from 'tsup';

/** Builds that bundle React + Framer Motion inside, so the host page needs no framework. */
const standalone: Options = {
  target: 'es2020',
  noExternal: [/.*/],
  loader: { '.css': 'text' },
  env: { NODE_ENV: 'production' },
  minify: true,
  treeshake: true,
};

export default defineConfig([
  // 1. React components (React, ReactDOM, Framer Motion stay external).
  {
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    target: 'es2020',
    external: ['react', 'react-dom', 'framer-motion'],
  },
  // 2. Framework-independent JS API for bundlers: import { createCoffeeLoader } from '@middleware010/litha-coffee-loader/vanilla'.
  {
    ...standalone,
    entry: { vanilla: 'src/vanilla.tsx' },
    format: ['esm', 'cjs'],
    dts: true,
  },
  // 3. Same API as a single <script> file: window.LithaCoffeeLoader.createCoffeeLoader(...).
  {
    ...standalone,
    entry: { 'coffee-loader': 'src/vanilla.tsx' },
    format: ['iife'],
    globalName: 'LithaCoffeeLoader',
    outExtension: () => ({ js: '.global.js' }),
  },
]);
