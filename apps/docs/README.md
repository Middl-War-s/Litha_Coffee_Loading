# Documentation site — `@middleware010/litha-coffee-loader`

A static documentation site (in French) for the package, with a live demo and a complete example app.
No build step and no dependency: plain HTML, CSS and JavaScript.

## Open it

- Double-click `index.html`, or
- serve the folder (needed for nothing, but closer to production):

```bash
npx serve apps/docs
```

The pages load the **published** package `@middleware010/litha-coffee-loader@1.0.0` from jsDelivr,
so an internet connection is needed for the demos.

## What is inside

```
apps/docs/
  index.html            every documentation page (hash routing: #/demarrer, #/guides/erreurs…)
  assets/
    docs.css            styles (light / dark, Litha colours)
    snippets.js         EVERY code sample: shown on the page AND copied by the Copy buttons
    docs.js             routing, search (Ctrl/⌘ K), copy, tabs, table of contents, live demo
  exemple/
    index.html          "Crema Cloud": an example app using the package
    app.js              upload with real progress, dashboard with track(), sync with error + retry,
                        cancellable CSV export
    app.css
```

Pages: Accueil · Démarrage rapide (install, import, first loader) · Guides (progress, indeterminate,
promise, errors, cancel, customise, accessibility, other frameworks) · Avec React · Référence API ·
Démo interactive · Exemple d'application · FAQ · Nouveautés.

## Updating

- **A code sample**: edit it in `assets/snippets.js` only; the page and its Copy button follow.
- **A new package version**: change `VERSION` in `assets/snippets.js` and the two `<script src=…@1.0.0…>`
  lines in `index.html` and `exemple/index.html`.
- **A new page**: add a `<section class="page" data-page="name" data-title="…">` in `index.html`,
  a link `href="#/name"` in the sidebar, and an entry in `INDEX` (search) in `assets/docs.js`.
  Sections inside a page use the id `name-section`, reached with `#/name/section`.
