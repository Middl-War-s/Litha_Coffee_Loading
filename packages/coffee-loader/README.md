# @middleware010/litha-coffee-loader

A loading modal in Litha Espresso colours: an animated espresso machine pours coffee and **fills a glass as your app loads**.

- Works in **any web page**: plain JavaScript API, no framework required (React is bundled inside).
- **Indeterminate** loading, or **real progress** from 0 to 100 %.
- Start / update / stop it **from JavaScript**.
- Accessible modal: focus trap, Escape, `role="dialog"`, `role="progressbar"`, live region, `prefers-reduced-motion`.
- Also available as **React components** (`CoffeeModal`, `CoffeeLoader`).

## Install

```bash
npm install @middleware010/litha-coffee-loader
```

Or without a build step, with a `<script>` tag:

```html
<script src="https://unpkg.com/@middleware010/litha-coffee-loader/dist/coffee-loader.global.js"></script>
<script>
  const loader = LithaCoffeeLoader.createCoffeeLoader();
</script>
```

## Plain JavaScript (any framework, or none)

```js
import { createCoffeeLoader } from '@middleware010/litha-coffee-loader/vanilla';

const loader = createCoffeeLoader({ locale: 'fr', theme: 'forest' });

// Indeterminate: the machine pours, no percentage is shown
loader.start();

// …or real progress
loader.start({ progress: 0 });
loader.setProgress(45);
loader.setProgress(null); // back to indeterminate

// End of loading
loader.succeed(); // glass fills up → "coffee ready" → onComplete → closes
loader.fail(err); // error state → onError(err) (Retry / Close buttons if callbacks are set)
loader.cancel();  // cancelled → onCancel → closes
loader.stop();    // close immediately

// Or let it follow a promise
const data = await loader.track(fetch('/api/data').then((r) => r.json()));
```

The stylesheet is injected automatically. With a strict CSP, pass `injectStyles: false` and load `@middleware010/litha-coffee-loader/styles.css` yourself.

### Options

| Option | Default | |
|---|---|---|
| `theme` | `'forest'` | `'forest'` (dark green) or `'cream'` |
| `size` | `'md'` | `'sm'`, `'md'`, `'lg'` |
| `locale` | `'fr'` | `'fr'` or `'en'` |
| `message` | — | custom text while loading |
| `logoSrc` | — | URL of the logo drawn on the machine |
| `duration` | `1800` | ms the "coffee ready" state stays before `onComplete` |
| `closeOnComplete` | `true` | close automatically once the coffee is ready |
| `closeOnOverlayClick` | `false` | close by clicking outside once loading is over |
| `autoSuccess` | `false` | treat `progress = 100` as success without `succeed()` |
| `injectStyles` | `true` | add the stylesheet to `<head>` |
| `container` | `document.body` | where the modal is mounted |
| `onComplete`, `onError(error)`, `onClose` | — | end callbacks |
| `onCancel` | — | shows a Cancel button (and Escape cancels) while loading |
| `onRetry` | — | shows a Retry button on error |

### Instance

`start(opts?)`, `setProgress(n | null)`, `setMessage(text)`, `succeed()`, `fail(error?)`, `cancel()`, `stop()`, `update(options)`, `track(promise, opts?)`, `destroy()`, and the read-only `isOpen`, `status` (`'idle'` before `start()`), `progress`, `error`.

Notes: progress is clamped to 0–100 and `NaN` means indeterminate. Reaching 100 is **not** success by itself: call `succeed()` (or set `autoSuccess`). The loader only displays your operation; it never fetches or aborts anything.

## React

### `useCoffeeLoader()` — the loading logic, reusable in any component

It manages the loading state, the progress, success, error, cancellation and the end callbacks.
Plug it into the modal with `modalProps`:

```tsx
import { CoffeeModal, useCoffeeLoader } from '@middleware010/litha-coffee-loader';
import '@middleware010/litha-coffee-loader/styles.css';

function DownloadButton() {
  const loader = useCoffeeLoader({
    onComplete: () => console.log('coffee ready'), // end callbacks
    onError: (err) => console.error(err),
    onCancel: () => controller.abort(),
  });

  async function download() {
    loader.start({ progress: 0 });           // loading state (progress: null → indeterminate)
    try {
      await fetchWithProgress((p) => loader.setProgress(p)); // progress 0–100
      loader.succeed();                      // success → glass fills → onComplete → closes
    } catch (err) {
      loader.fail(err);                      // error → onError(err), Retry / Close
    }
  }

  return (
    <>
      <button onClick={download}>Download</button>
      <CoffeeModal {...loader.modalProps} theme="forest" />
    </>
  );
}
```

| Returned | |
|---|---|
| `phase` | `'idle'`, `'loading'`, `'success'`, `'error'`, `'cancelled'` |
| `isOpen`, `isLoading`, `isSuccess`, `isError`, `isCancelled` | booleans |
| `progress`, `indeterminate`, `error` | current values |
| `start(opts?)`, `setProgress(n \| null)`, `setMessage(text)` | loading |
| `succeed()`, `fail(error?)`, `cancel()`, `close()`, `reset()` | end of loading |
| `track(promise, opts?)` | start, then succeed / fail when the promise settles |
| `modalProps` | spread on `<CoffeeModal>` |

Options: `autoSuccess`, `closeOnComplete` (default `true`), `closeOnCancel` (default `true`), `cancellable` (default `true`),
`onStart`, `onComplete`, `onError(error)`, `onCancel`, `onClose`, `onRetry`.
Actions are stable between renders. `succeed` / `fail` / `setProgress` are ignored once the loading was cancelled or closed,
so a late network answer can't re-open or change it.

The same rules are exported as a pure function, `loaderReducer(state, action)`, used by both the hook and the vanilla API.

### Components

`<CoffeeModal show progress status … />` can also be driven directly by props, and `CoffeeLoader` is the same card without the modal, to use inline.
The React entry needs `react`, `react-dom` (≥ 18) and `framer-motion`; the `vanilla` and `global` builds need nothing.

## Customise

Override the CSS custom properties on `.lcl-card`: `--lcl-bg`, `--lcl-text`, `--lcl-muted`, `--lcl-crema`, `--lcl-coffee`, `--lcl-track`, `--lcl-border`, `--lcl-btn-primary-bg`, `--lcl-btn-primary-text`, `--lcl-width`…

## License

MIT
