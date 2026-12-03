import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    {
      // Same as tsup's `.css: text` loader: `import css from './x.css'` gives the file as a string.
      name: 'lcl-css-as-text',
      enforce: 'pre',
      resolveId(source, importer) {
        if (source.endsWith('.css') && importer) return '\0lcl-css:' + new URL(source, 'file://' + importer).pathname + '.js';
      },
      load(id) {
        if (id.startsWith('\0lcl-css:')) return `export default ${JSON.stringify(readFileSync(id.slice(9, -3), 'utf8'))};`;
      },
    },
  ],
  esbuild: { jsx: 'automatic' },
  test: { environment: 'jsdom', include: ['test/**/*.test.{ts,tsx}'], setupFiles: ['test/setup.ts'] },
});
