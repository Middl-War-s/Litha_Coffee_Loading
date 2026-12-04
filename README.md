# Litha Coffee Loading ☕

> Un écran de chargement qui prépare un espresso pendant que votre application travaille.

**Litha Coffee Loading** est un composant de chargement aux couleurs de **Litha Espresso**. Une fenêtre modale affiche une machine à espresso animée qui **remplit un verre de café au rythme de la progression réelle** de votre application. Quand le travail est terminé, le café est prêt et la fenêtre se ferme toute seule.

Projet réalisé pour le défi **« Litha Coffee Loading »** de la **Nuit de l'Info 2026**, proposé par Litha Espresso Chartres.

📦 Paquet npm : [`@middleware010/litha-coffee-loader`](https://www.npmjs.com/package/@middleware010/litha-coffee-loader)

---

## Sommaire

- [Présentation](#présentation)
- [Installation](#installation)
- [Exemples d'utilisation](#exemples-dutilisation)
- [Personnalisation](#personnalisation)
- [Référence rapide de l'API](#référence-rapide-de-lapi)
- [Développement](#développement)
- [Licence](#licence)

---

## Présentation

### Ce que fait le loader

- 🎬 **Une machine Litha Espresso animée** (SVG original) : broyage des grains, jet de café, verre qui se remplit, crème, vapeur, gouttes finales et écran affichant le pourcentage.
- 📈 **Le niveau du café suit la progression réelle** de votre tâche et ne la dépasse jamais.
- ⏳ **Deux modes** : progression réelle de 0 à 100 %, ou durée indéterminée (la machine verse sans afficher de pourcentage).
- ✅ **Tous les états d'un chargement** : en cours, succès (« café prêt »), erreur avec bouton *Réessayer*, annulation.
- 🧩 **Indépendant de tout framework** : utilisable en JavaScript pur, avec une simple balise `<script>`, ou en React (hook + composants).
- ♿ **Accessible** : boîte de dialogue ARIA, piège de focus, touche Échap, annonces aux lecteurs d'écran, respect de `prefers-reduced-motion`.
- 🎨 **Personnalisable** : 2 thèmes, 3 tailles, français / anglais, message, logo et couleurs via variables CSS.
- 🔷 **Écrit en TypeScript** : toutes les API sont typées.

### Comment ça marche

```
Votre code ──start() / setProgress(n) / succeed() / fail()──▶ Loader
                                                               │
                         verre vide ──▶ le café coule ──▶ verre plein ──▶ « Café prêt » ──▶ fermeture
```

Votre application garde le contrôle : c'est elle qui dit au loader où en est la tâche. Le loader ne lance jamais de requête lui-même et n'affiche un succès **que si vous le confirmez**.

---

## Installation

### 1. Avec npm (Vite, Webpack, Next.js, etc.)

```bash
npm install @middleware010/litha-coffee-loader
```

### 2. Sans installation, avec une balise `<script>`

```html
<script src="https://unpkg.com/@middleware010/litha-coffee-loader/dist/coffee-loader.global.js"></script>
```

Ce fichier contient tout (React, Framer Motion et le CSS) : rien d'autre à charger. L'API est disponible dans la variable globale `LithaCoffeeLoader`.

### Quel point d'entrée choisir ?

| Vous utilisez… | Importez | Dépendances à installer |
|---|---|---|
| JavaScript pur, Vue, Angular, Svelte… | `@middleware010/litha-coffee-loader/vanilla` | Aucune |
| Une page HTML sans outil de build | `coffee-loader.global.js` via `<script>` | Aucune |
| React | `@middleware010/litha-coffee-loader` + `/styles.css` | `react` et `react-dom` ≥ 18 |

---

## Exemples d'utilisation

### Page HTML, en 10 lignes

```html
<button id="go">Préparer un café</button>

<script src="https://unpkg.com/@middleware010/litha-coffee-loader/dist/coffee-loader.global.js"></script>
<script>
  const loader = LithaCoffeeLoader.createCoffeeLoader({ locale: 'fr' });

  document.getElementById('go').addEventListener('click', () => {
    loader.start({ progress: 0 });
    let p = 0;
    const timer = setInterval(() => {
      p += 10;
      loader.setProgress(p);
      if (p >= 100) { clearInterval(timer); loader.succeed(); }
    }, 400);
  });
</script>
```

### JavaScript pur (avec un bundler)

```js
import { createCoffeeLoader } from '@middleware010/litha-coffee-loader/vanilla';

const loader = createCoffeeLoader({ theme: 'forest', locale: 'fr' });

// Durée indéterminée : la machine verse, sans pourcentage
loader.start();

// … ou progression réelle
loader.start({ progress: 0 });
loader.setProgress(45);

// Fin du chargement
loader.succeed();     // le verre se remplit → « Café prêt » → fermeture
// loader.fail(err);  // affiche l'erreur et les boutons Réessayer / Fermer
// loader.cancel();   // annule et ferme
// loader.stop();     // ferme immédiatement
```

Le CSS est injecté automatiquement dans `<head>`.

### Suivre une promesse en une ligne

```js
const data = await loader.track(fetch('/api/data').then((r) => r.json()));
// start() au début, succeed() si la promesse réussit, fail(erreur) si elle échoue
```

### Suivre un vrai téléchargement, octet par octet

Le verre se remplit selon les octets réellement reçus, et le bouton *Annuler* arrête vraiment le téléchargement.

```js
import { createCoffeeLoader } from '@middleware010/litha-coffee-loader/vanilla';

let controller;
const loader = createCoffeeLoader({
  message: 'Téléchargement en cours…',
  onCancel: () => controller.abort(),
  onRetry: () => download(url),
});

async function download(url) {
  controller = new AbortController();
  loader.start(); // indéterminé jusqu'à l'arrivée des en-têtes
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);

    const total = Number(res.headers.get('Content-Length')) || 0;
    loader.setProgress(total ? 0 : null); // taille inconnue → reste indéterminé

    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      if (total) loader.setProgress(Math.floor((received / total) * 100));
    }

    loader.succeed();
    return new Blob(chunks);
  } catch (err) {
    if (err.name !== 'AbortError') loader.fail(err);
  }
}
```

### React avec le hook `useCoffeeLoader`

```tsx
import { CoffeeModal, useCoffeeLoader } from '@middleware010/litha-coffee-loader';
import '@middleware010/litha-coffee-loader/styles.css';

export function ExportButton() {
  const loader = useCoffeeLoader({
    onComplete: () => console.log('Café prêt !'),
    onError: (err) => console.error(err),
  });

  async function run() {
    loader.start({ progress: 0 });
    try {
      await exportData((p) => loader.setProgress(p)); // votre tâche, qui rapporte sa progression
      loader.succeed();
    } catch (err) {
      loader.fail(err);
    }
  }

  return (
    <>
      <button onClick={run}>Exporter</button>
      <CoffeeModal {...loader.modalProps} theme="forest" />
    </>
  );
}
```

### React piloté par props

Si vous gérez déjà l'état vous-même :

```tsx
<CoffeeModal
  show={loading}
  progress={progress}   // nombre 0–100, ou null pour indéterminé
  status={status}       // 'loading' | 'success' | 'error' | 'cancelled'
  closeOnComplete
  onCancel={cancel}
  onClose={() => setLoading(false)}
/>
```

### La carte seule, sans fenêtre modale

Pour intégrer l'animation dans une page (un panneau, une section) plutôt qu'en plein écran :

```tsx
import { CoffeeLoader } from '@middleware010/litha-coffee-loader';
import '@middleware010/litha-coffee-loader/styles.css';

<CoffeeLoader progress={60} theme="cream" size="sm" message="Synchronisation…" />
```

---

## Personnalisation

Toutes les options se passent à `createCoffeeLoader({ ... })` (JavaScript pur) ou comme props à `<CoffeeModal>` / `<CoffeeLoader>` (React). Elles peuvent être changées à chaud avec `loader.update({ ... })`.

### Thème

| Valeur | Rendu |
|---|---|
| `'forest'` *(défaut)* | Fond vert forêt Litha, texte crème |
| `'cream'` | Fond crème clair, accents vert forêt |

```js
createCoffeeLoader({ theme: 'cream' });
```

### Taille

| Valeur | Largeur de la carte |
|---|---|
| `'sm'` | 300 px |
| `'md'` *(défaut)* | 380 px |
| `'lg'` | 480 px |

### Langue et message

```js
createCoffeeLoader({
  locale: 'en',                       // 'fr' (défaut) ou 'en' : boutons, écran de la machine, messages
  message: 'Brewing your report…',    // texte affiché pendant le chargement
});

loader.setMessage('Presque prêt…');   // modifiable en cours de route
```

Le message personnalisé s'affiche pendant le chargement ; les textes de succès, d'erreur et d'annulation suivent la langue choisie.

### Logo

```js
createCoffeeLoader({ logoSrc: '/images/logo-litha.svg' });
```

Votre logo est dessiné sur la façade de la machine. Sans logo, la machine affiche le texte « LITHA ESPRESSO ».

### Comportement

| Option | Défaut | Effet |
|---|---|---|
| `duration` | `1800` | Durée (ms) de l'état « Café prêt » avant `onComplete` |
| `closeOnComplete` | `true` | Fermer automatiquement quand le café est prêt |
| `closeOnOverlayClick` | `false` | Fermer en cliquant sur le fond, une fois le chargement terminé |
| `autoSuccess` | `false` | Considérer 100 % comme un succès sans appeler `succeed()` |
| `container` | `document.body` | Élément dans lequel monter la fenêtre |
| `injectStyles` | `true` | Injecter le CSS automatiquement (mettre `false` avec une CSP stricte, puis charger `styles.css`) |

### Boutons et événements

Les boutons n'apparaissent que si vous fournissez le callback correspondant :

| Callback | Bouton affiché | Appelé quand… |
|---|---|---|
| `onCancel` | *Annuler* (et Échap) pendant le chargement | L'utilisateur ou votre code annule |
| `onRetry` | *Réessayer* en cas d'erreur | L'utilisateur clique sur *Réessayer* |
| `onComplete` | — | Le café est prêt (succès) |
| `onError(error)` | — | `fail(error)` est appelé |
| `onClose` | — | La fenêtre se ferme, quelle qu'en soit la raison |

### Couleurs : variables CSS

Toutes les couleurs sont des variables CSS. Surchargez-les pour adapter le loader à votre charte graphique :

```css
html .lcl-card[data-theme] {
  --lcl-crema: #d9a35b;     /* barre de progression */
  --lcl-btn-primary-bg: #d9a35b;
  --lcl-width: 420px;
}
```

> Le sélecteur `html .lcl-card[data-theme]` est assez précis pour l'emporter sur les styles du paquet, même quand ils sont injectés après les vôtres.

| Variable | Rôle |
|---|---|
| `--lcl-bg` | Fond de la carte (couleur ou dégradé) |
| `--lcl-text`, `--lcl-muted` | Texte principal / secondaire |
| `--lcl-crema`, `--lcl-coffee` | Barre de progression et coche de succès |
| `--lcl-track` | Fond de la barre de progression |
| `--lcl-border` | Bordure de la carte et des boutons |
| `--lcl-btn-bg`, `--lcl-btn-hover` | Boutons secondaires |
| `--lcl-btn-primary-bg`, `--lcl-btn-primary-text` | Bouton principal (*Réessayer*) |
| `--lcl-focus` | Contour de focus clavier |
| `--lcl-width` | Largeur de la carte |
| `--lcl-scene-max-h` | Hauteur maximale de l'animation |

Toutes les classes sont préfixées `lcl-` : aucun risque de conflit avec les styles de votre site. En React, `className` (sur la carte) et `overlayClassName` (sur le fond de la fenêtre) permettent d'ajouter vos propres classes.

### Aller plus loin

Les briques de l'animation sont exportées séparément pour composer votre propre écran : `CoffeeScene` (machine + verre + jet + vapeur), `CoffeeCup`, `Glass`, `CoffeeLiquid`, `Steam`. La prop `paused` de `<CoffeeLoader>` fige toutes les animations.

---

## Référence rapide de l'API

### Instance renvoyée par `createCoffeeLoader()`

| Méthode | Effet |
|---|---|
| `start({ progress?, message? })` | Ouvre la fenêtre avec un verre vide. Sans `progress` : mode indéterminé |
| `setProgress(n \| null)` | Progression 0–100 (bornée), ou `null` pour repasser en indéterminé |
| `setMessage(text)` | Change le texte affiché |
| `succeed()` | Succès : le verre se remplit, « Café prêt », puis `onComplete` |
| `fail(error?)` | Erreur : `onError(error)`, boutons *Réessayer* / *Fermer* |
| `cancel()` | Annule : `onCancel`, puis fermeture |
| `stop()` | Ferme immédiatement |
| `update(options)` | Modifie les options à chaud |
| `track(promise)` | Suit une promesse et renvoie son résultat |
| `destroy()` | Démonte le loader et le retire du DOM |

Propriétés en lecture seule : `isOpen`, `status`, `progress`, `error`.

### Hook `useCoffeeLoader(options)`

Mêmes actions que ci-dessus (`start`, `setProgress`, `setMessage`, `succeed`, `fail`, `cancel`, `close`, `reset`, `track`), plus l'état courant (`phase`, `isLoading`, `isSuccess`, `isError`, `progress`…) et `modalProps`, à étaler sur `<CoffeeModal {...loader.modalProps} />`.

Options : `autoSuccess`, `closeOnComplete`, `closeOnCancel`, `cancellable`, et les callbacks `onStart`, `onComplete`, `onError`, `onCancel`, `onClose`, `onRetry`.

### Cycle de vie

```
idle ──start()──▶ loading ──succeed()──▶ success ──▶ onComplete ──▶ fermeture
                    ├──fail(err)──▶ error ──Réessayer──▶ loading
                    └──cancel()──▶ cancelled ──▶ onCancel ──▶ fermeture
```

Une mise à jour qui arrive après une annulation ou une fermeture est ignorée : pas de « café prêt » fantôme.

La documentation complète de l'API (en anglais) est dans [`packages/coffee-loader/README.md`](packages/coffee-loader/README.md).

---

## Développement

Prérequis : Node.js ≥ 18 et npm.

```bash
git clone https://github.com/Middl-War-s/Litha_Coffee_Loading.git
cd Litha_Coffee_Loading
npm install          # dépendances du workspace
npm run typecheck    # vérification TypeScript
npm test             # tests Vitest
npm run build        # génère packages/coffee-loader/dist
```

Structure :

```
Litha_Coffee_Loading/
├── apps/demo/                application de démonstration
└── packages/coffee-loader/   le paquet npm
    ├── src/components/       CoffeeModal, CoffeeLoader, CoffeeMachine, CoffeeCup
    ├── src/hooks/            useCoffeeLoader (logique du chargement)
    ├── src/animations/       styles et animations CSS (classes lcl-*)
    ├── src/vanilla.tsx       API JavaScript pur
    └── test/                 tests
```

---

## Licence

MIT — voir [`packages/coffee-loader/LICENSE`](packages/coffee-loader/LICENSE).
