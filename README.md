# Litha Coffee Loading ☕

Un composant de chargement aux couleurs de **Litha Espresso** : une fenêtre modale affiche une machine à espresso animée qui **remplit un verre de café au rythme de la progression réelle** de votre application. Quand le chargement est terminé, le café est prêt et la fenêtre se ferme.

Projet réalisé pour le défi **« Litha Coffee Loading »** de la **Nuit de l'Info 2026**, proposé par Litha Espresso Chartres.

Paquet npm : **`@middleware010/litha-coffee-loader`**

---

## Sommaire

1. [Le défi](#1-le-défi)
2. [Fonctionnalités](#2-fonctionnalités)
3. [Installation](#3-installation)
4. [Démarrage rapide](#4-démarrage-rapide)
5. [Référence de l'API](#5-référence-de-lapi)
6. [Cycle de vie du chargement](#6-cycle-de-vie-du-chargement)
7. [Exemple complet : suivre un vrai téléchargement](#7-exemple-complet--suivre-un-vrai-téléchargement)
8. [Personnalisation](#8-personnalisation)
9. [Accessibilité](#9-accessibilité)
10. [Architecture du projet](#10-architecture-du-projet)
11. [Build : ce que contient le paquet](#11-build--ce-que-contient-le-paquet)
12. [Développement](#12-développement)
13. [Tests](#13-tests)
14. [Publication sur npm](#14-publication-sur-npm)
15. [Règles du projet](#15-règles-du-projet)
16. [Performance et limites connues](#16-performance-et-limites-connues)
17. [Façon de travailler](#17-façon-de-travailler)
18. [Licence](#18-licence)

---

## 1. Le défi

Le sujet demande :

| Exigence | Réponse du projet |
|---|---|
| Une fenêtre modale affichant une machine à café aux couleurs de Litha Espresso | `CoffeeModal` + machine SVG dessinée par l'équipe (vert forêt, crème, logo LITHA) |
| Une animation de l'écoulement du café et du remplissage progressif d'un verre | Jet d'espresso, verre qui se remplit, crème, vapeur, gouttes, broyage des grains, vibration de la pompe |
| Déclencher et arrêter le loader depuis JavaScript | `createCoffeeLoader()` → `start()`, `setProgress()`, `succeed()`, `fail()`, `cancel()`, `stop()` |
| Chargement à durée indéterminée **et** progression réelle 0–100 % | `progress: null` = indéterminé (aucun pourcentage affiché), `setProgress(n)` = progression réelle |
| Composant JavaScript autonome, réutilisable, indépendant de tout framework | Build « vanilla » et `<script>` qui embarquent React à l'intérieur : la page hôte n'a besoin d'aucun framework |
| Paquet npm installable et publié | `@middleware010/litha-coffee-loader` (ESM, CJS, types TypeScript, bundle `<script>`, CSS) |

Esprit du jury : créativité, innovation, maîtrise technique. Les « Éléments attendus » officiels, publiés au début de la nuit, priment sur ce fichier en cas de contradiction.

---

## 2. Fonctionnalités

- **Machine Litha Espresso animée** (SVG original) : broyage, jet de café, verre qui se remplit, crème, vapeur, gouttes finales, écran de la machine avec pourcentage et état.
- **Le niveau du café suit la progression réelle** et ne la dépasse jamais.
- **Deux modes** : progression réelle (0–100 %) ou durée indéterminée.
- **États** : chargement, succès (« café prêt »), erreur (bouton Réessayer), annulation.
- **Pilotable en JavaScript pur**, sans framework, ou **en React** (hook + composants).
- **Accessible** : boîte de dialogue, piège de focus, touche Échap, barre de progression ARIA, annonces aux lecteurs d'écran, respect de `prefers-reduced-motion`.
- **Personnalisable** : 2 thèmes, 3 tailles, français / anglais, message, logo, couleurs via variables CSS.
- **TypeScript** : toutes les API sont typées.

---

## 3. Installation

### Avec npm (projet avec bundler : Vite, Webpack, Next, etc.)

```bash
npm install @middleware010/litha-coffee-loader
```

### Sans installation, avec une balise `<script>`

```html
<script src="https://unpkg.com/@middleware010/litha-coffee-loader/dist/coffee-loader.global.js"></script>
<script>
  const loader = LithaCoffeeLoader.createCoffeeLoader();
</script>
```

Le fichier `<script>` contient tout (React, Framer Motion, CSS) : rien d'autre à charger.

### Quel point d'entrée choisir ?

| Import | Pour qui | Dépendances requises |
|---|---|---|
| `@middleware010/litha-coffee-loader/vanilla` | N'importe quel site ou framework (Vue, Angular, Svelte, JS pur…) | Aucune |
| `coffee-loader.global.js` (via `<script>`) | Pages HTML sans build | Aucune |
| `@middleware010/litha-coffee-loader` | Applications React | `react` et `react-dom` ≥ 18 (`framer-motion` est installé automatiquement) |
| `@middleware010/litha-coffee-loader/styles.css` | Entrée React, ou vanilla avec `injectStyles: false` | — |

---

## 4. Démarrage rapide

### JavaScript pur

```js
import { createCoffeeLoader } from '@middleware010/litha-coffee-loader/vanilla';

const loader = createCoffeeLoader({ locale: 'fr', theme: 'forest' });

// Durée indéterminée : la machine verse, aucun pourcentage n'est affiché
loader.start();

// … ou progression réelle
loader.start({ progress: 0 });
loader.setProgress(45);

// Fin du chargement
loader.succeed();      // le verre se remplit → « café prêt » → onComplete → fermeture
// loader.fail(err);   // erreur → boutons Réessayer / Fermer
// loader.cancel();    // annulation → onCancel → fermeture
// loader.stop();      // fermeture immédiate
```

Le CSS est injecté automatiquement dans `<head>`.

### Suivre une promesse en une ligne

```js
const data = await loader.track(fetch('/api/data').then((r) => r.json()));
// start() au début, succeed() si la promesse réussit, fail(erreur) si elle échoue
```

### React avec le hook `useCoffeeLoader`

```tsx
import { CoffeeModal, useCoffeeLoader } from '@middleware010/litha-coffee-loader';
import '@middleware010/litha-coffee-loader/styles.css';

function Export() {
  const loader = useCoffeeLoader({
    onComplete: () => console.log('Café prêt'),
    onError: (err) => console.error(err),
  });

  async function run() {
    loader.start({ progress: 0 });
    try {
      await exportData((p) => loader.setProgress(p)); // votre travail, qui rapporte sa progression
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

```tsx
<CoffeeModal
  show={loading}
  progress={progress}   // number | null
  status={status}       // 'loading' | 'success' | 'error' | 'cancelled'
  closeOnComplete
  onCancel={cancel}
  onClose={() => setLoading(false)}
/>
```

---

## 5. Référence de l'API

### 5.1 `createCoffeeLoader(options)` — JavaScript pur

Exporté par `/vanilla` et par le bundle `<script>` (`window.LithaCoffeeLoader`).

**Options**

| Option | Type | Défaut | Rôle |
|---|---|---|---|
| `theme` | `'forest' \| 'cream'` | `'forest'` | Vert forêt sombre ou crème clair |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Taille de la carte (300 / 380 / 480 px) |
| `locale` | `'fr' \| 'en'` | `'fr'` | Langue des textes intégrés |
| `message` | `string` | — | Texte affiché pendant le chargement |
| `logoSrc` | `string` | — | URL du logo dessiné sur la machine (sinon le texte « LITHA ») |
| `duration` | `number` (ms) | `1800` | Durée de l'état « café prêt » avant `onComplete` |
| `closeOnComplete` | `boolean` | `true` | Fermer automatiquement quand le café est prêt |
| `closeOnOverlayClick` | `boolean` | `false` | Fermer en cliquant sur le fond, une fois le chargement fini |
| `autoSuccess` | `boolean` | `false` | Considérer 100 % comme un succès sans appeler `succeed()` |
| `injectStyles` | `boolean` | `true` | Injecter le CSS dans `<head>` (mettre `false` avec une CSP stricte et charger `styles.css`) |
| `container` | `HTMLElement` | `document.body` | Où monter la fenêtre |
| `onComplete` | `() => void` | — | Le café est prêt (fin réussie) |
| `onError` | `(error) => void` | — | Appelé par `fail(error)` |
| `onCancel` | `() => void` | — | Affiche un bouton Annuler (et Échap annule) pendant le chargement |
| `onRetry` | `() => void` | — | Affiche un bouton Réessayer en cas d'erreur |
| `onClose` | `() => void` | — | La fenêtre se ferme, quelle qu'en soit la raison |

**Méthodes de l'instance** (toutes chaînables, sauf `track` et `destroy`)

| Méthode | Effet |
|---|---|
| `start({ progress?, message? })` | Ouvre la fenêtre et démarre un chargement neuf (verre vide). Sans `progress` : indéterminé |
| `setProgress(n \| null)` | Progression 0–100 (bornée), ou `null` pour repasser en indéterminé |
| `setMessage(text)` | Change le texte du chargement |
| `succeed()` | Succès : le verre se remplit, « café prêt », puis `onComplete` |
| `fail(error?)` | Erreur : `onError(error)`, boutons Réessayer / Fermer |
| `cancel()` | Annulation : `onCancel`, puis fermeture |
| `stop()` | Ferme immédiatement |
| `update(options)` | Change les options à chaud (thème, langue, callbacks…) |
| `track(promise, opts?)` | `start()`, puis `succeed()` ou `fail()` selon la promesse ; renvoie le résultat de la promesse |
| `destroy()` | Démonte tout et retire l'élément du DOM |

**Propriétés en lecture seule** : `isOpen`, `status` (`'idle'`, `'loading'`, `'success'`, `'error'`, `'cancelled'`), `progress`, `error`.

### 5.2 `useCoffeeLoader(options)` — hook React

Gère toute la logique du chargement : état, progression, succès, erreur, annulation et callbacks de fin.

**Options**

| Option | Défaut | Rôle |
|---|---|---|
| `autoSuccess` | `false` | 100 % = succès sans `succeed()` |
| `closeOnComplete` | `true` | Fermer quand le café est prêt |
| `closeOnCancel` | `true` | Fermer à l'annulation |
| `cancellable` | `true` | Bouton Annuler + Échap pendant le chargement |
| `onStart`, `onComplete`, `onError(error)`, `onCancel`, `onClose`, `onRetry` | — | Callbacks |

**Valeur renvoyée**

| Propriété | Description |
|---|---|
| `phase` | `'idle'`, `'loading'`, `'success'`, `'error'` ou `'cancelled'` |
| `isOpen`, `isLoading`, `isSuccess`, `isError`, `isCancelled` | Raccourcis booléens |
| `progress`, `indeterminate`, `error` | Valeurs courantes |
| `start`, `setProgress`, `setMessage`, `succeed`, `fail`, `cancel`, `close`, `reset`, `track` | Actions (stables d'un rendu à l'autre, utilisables dans un `useEffect`) |
| `modalProps` | Props prêtes à étaler sur `<CoffeeModal {...loader.modalProps} />` |

### 5.3 `<CoffeeModal>` — la fenêtre

Toutes les props de `<CoffeeLoader>` (sauf `active` et `titleId`), plus :

| Prop | Défaut | Rôle |
|---|---|---|
| `show` | — (obligatoire) | Afficher / masquer |
| `closeOnComplete` | `false` | Appeler `onClose` après `onComplete` |
| `closeOnOverlayClick` | `false` | Fermer en cliquant sur le fond (après le chargement) |
| `overlayClassName` | — | Classe CSS en plus sur le fond |

### 5.4 `<CoffeeLoader>` — la carte seule (sans fenêtre)

| Prop | Défaut | Rôle |
|---|---|---|
| `progress` | `undefined` | 0–100, ou `null` / `undefined` pour indéterminé |
| `status` | `'loading'` | `'loading'`, `'success'`, `'error'`, `'cancelled'` |
| `autoSuccess` | `false` | 100 % = succès |
| `message`, `theme`, `size`, `locale`, `logoSrc`, `duration` | voir 5.1 | |
| `paused` | `false` | Fige toutes les animations |
| `active` | `true` | Le loader tourne (`CoffeeModal` y passe `show`) |
| `onComplete`, `onError`, `onCancel`, `onRetry`, `onClose` | — | Callbacks ; `onCancel`, `onRetry` et `onClose` font apparaître les boutons correspondants |
| `className` | — | Classe CSS en plus |

### 5.5 Autres exports

| Export | Rôle |
|---|---|
| `loaderReducer(state, action)`, `initialLoaderState` | Règles pures du cycle de vie (partagées par le hook et l'API vanilla) |
| `MESSAGES` | Textes FR / EN intégrés |
| `CoffeeScene` | La scène SVG seule (machine + verre + jet + vapeur) |
| `CoffeeCup`, `Glass`, `CoffeeLiquid`, `Steam`, `glassCavityPath` | Les couches du verre, réutilisables séparément |
| `injectStyles()` (vanilla) | Injecte le CSS manuellement |
| Types | `LoaderStatus`, `LoaderPhase`, `LoaderState`, `LoaderTheme`, `LoaderSize`, `Locale`, `LoaderMessages`, `UseCoffeeLoaderOptions`, `CoffeeLoaderController`, `SceneState`… |

---

## 6. Cycle de vie du chargement

```
  idle ──start()──▶ loading ──succeed() / 100 % + autoSuccess──▶ success ──(duration)──▶ onComplete ──▶ fermeture
                      │
                      ├──fail(err)──▶ error ──start() (Réessayer)──▶ loading
                      │
                      └──cancel()──▶ cancelled ──▶ onCancel ──▶ fermeture

  close() / stop() : ferme la fenêtre à tout moment (un chargement en cours repasse à idle).
```

Règles appliquées par `loaderReducer` :

- `setProgress`, `succeed`, `fail` et `cancel` n'agissent **que pendant `loading`**. Une réponse réseau qui arrive après une annulation ou une fermeture est ignorée.
- Atteindre 100 % **n'est pas** un succès : il faut `succeed()` (ou `autoSuccess`).
- `succeed()` sur un chargement indéterminé reste sans pourcentage (pas de faux chiffre).
- La progression est bornée à 0–100 ; `NaN` = indéterminé.

---

## 7. Exemple complet : suivre un vrai téléchargement

Le verre se remplit selon les octets réellement reçus : `progression = octets reçus ÷ Content-Length × 100`. Le téléchargement reste dans le code de votre page (la bibliothèque ne fait jamais de `fetch`, voir règle 8).

```js
import { createCoffeeLoader } from '@middleware010/litha-coffee-loader/vanilla';

let controller;
const loader = createCoffeeLoader({
  message: 'Téléchargement en cours…',
  onCancel: () => controller.abort(),     // le bouton Annuler arrête vraiment le téléchargement
  onRetry: () => download(url),
});

async function download(url) {
  controller = new AbortController();
  loader.start();                          // indéterminé jusqu'à l'arrivée des en-têtes
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const total = Number(res.headers.get('Content-Length')) || 0;
    loader.setProgress(total ? 0 : null);  // taille inconnue → reste indéterminé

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
    loader.succeed();                      // le verre finit de se remplir → café prêt → fermeture
    return new Blob(chunks);
  } catch (err) {
    if (err.name !== 'AbortError') loader.fail(err);
  }
}
```

---

## 8. Personnalisation

### Thèmes, tailles, langues

- `theme: 'forest'` (fond vert Litha, par défaut) ou `'cream'` (fond crème).
- `size: 'sm' | 'md' | 'lg'`.
- `locale: 'fr' | 'en'` pour tous les textes (messages, boutons, écran de la machine).
- `message` remplace le texte affiché pendant le chargement. Les textes de succès, d'erreur et d'annulation suivent la langue.

### Couleurs : variables CSS

Surchargez-les sur `.lcl-card` (ou un parent) :

| Variable | Rôle |
|---|---|
| `--lcl-bg` | Fond de la carte |
| `--lcl-text`, `--lcl-muted` | Couleur du texte principal / secondaire |
| `--lcl-crema`, `--lcl-coffee` | Couleurs de la barre de progression et de la coche |
| `--lcl-track` | Fond de la barre de progression |
| `--lcl-border` | Bordure de la carte et des boutons |
| `--lcl-btn-bg`, `--lcl-btn-hover` | Boutons secondaires |
| `--lcl-btn-primary-bg`, `--lcl-btn-primary-text` | Bouton principal (Réessayer) |
| `--lcl-focus` | Contour de focus clavier |
| `--lcl-width`, `--lcl-scene-max-h` | Largeur de la carte, hauteur max de la scène |

```css
.lcl-card { --lcl-crema: #d9a35b; --lcl-width: 420px; }
```

Toutes les classes sont préfixées `lcl-` pour ne jamais entrer en conflit avec celles de votre site.

### Logo

`logoSrc: '/logo-litha.svg'` dessine votre logo sur la façade de la machine. Sans logo, la machine affiche le texte « LITHA ESPRESSO ».

---

## 9. Accessibilité

- `role="dialog"`, `aria-modal="true"`, `aria-labelledby` relié au message.
- Le focus entre dans la fenêtre à l'ouverture, reste piégé (Tab / Maj+Tab) et revient à l'élément d'origine à la fermeture.
- **Échap** annule pendant le chargement et ferme une fois terminé.
- Le défilement de la page est bloqué tant que la fenêtre est ouverte.
- `role="progressbar"` avec `aria-valuenow` (absent en mode indéterminé).
- Une zone `aria-live` annonce les changements de message (polie, assertive en cas d'erreur), pas chaque pourcentage.
- `prefers-reduced-motion` : pas de vibration, vagues, gouttes ni particules ; les niveaux sautent au lieu de s'animer.
- Contraste AA visé dans les deux thèmes.

---

## 10. Architecture du projet

```
Litha_Coffee_Loading/
├── package.json                   workspace npm (scripts build / typecheck / test)
├── README.md                      ce fichier
├── apps/
│   └── demo/                      application de démo prévue (fichiers encore vides)
└── packages/
    └── coffee-loader/             le paquet npm
        ├── package.json           nom, exports, scripts, dépendances
        ├── README.md              documentation affichée sur npm (anglais)
        ├── LICENSE                MIT
        ├── tsconfig.json          TypeScript strict
        ├── tsup.config.ts         les 3 builds (React, vanilla, <script>)
        ├── vitest.config.ts       configuration des tests (jsdom)
        ├── test/                  tests Vitest
        └── src/
            ├── index.ts           exports publics (React : composants, hook, types)
            ├── vanilla.tsx        API JavaScript pur : createCoffeeLoader()
            ├── css.d.ts           permet d'importer du CSS en TypeScript
            ├── components/
            │   ├── CoffeeModal.tsx    la fenêtre : fond, transitions, focus, Échap, scroll
            │   ├── CoffeeLoader.tsx   la carte : particules, scène, message, barre, boutons
            │   │                      (contient aussi CoffeeScene et Particles)
            │   ├── CoffeeMachine.tsx  la machine SVG, son écran, son logo, le jet (CoffeeStream)
            │   └── CoffeeCup.tsx      le verre, le café, la crème, la vapeur
            ├── hooks/
            │   └── useCoffeeLoader.ts la logique réutilisable (voir ci-dessous)
            ├── types/
            │   └── index.ts           types publics + géométrie partagée de la scène
            └── animations/
                └── coffee-animations.css  styles et keyframes (classes lcl-*)
```

### Qui fait quoi

| Couche | Rôle |
|---|---|
| `hooks/useCoffeeLoader.ts` | **Décide.** `useCoffeeLoader()` (public) gère l'état du chargement ; `loaderReducer()` contient les règles pures ; `useCoffeeAnimation()` (interne) transforme l'état en scène animée : niveau lissé, jet, vapeur, écran, textes FR / EN, mouvement réduit |
| `components/CoffeeLoader.tsx` | **Assemble** la carte |
| `components/CoffeeModal.tsx` | **Affiche** la carte dans une fenêtre accessible |
| `components/CoffeeMachine.tsx`, `CoffeeCup.tsx` | **Dessinent** (SVG) |
| `vanilla.tsx` | **Expose** tout en JavaScript pur, avec React embarqué |

### Flux des données

```
Votre code ──start / setProgress / succeed / fail──▶ loaderReducer (état)
                                                         │
                                                         ▼
                              CoffeeModal ──▶ CoffeeLoader ──▶ useCoffeeAnimation
                                                         │        (niveau lissé, ne dépasse jamais la progression)
                                                         ▼
                                       CoffeeScene : machine → verre → café → jet → vapeur
```

---

## 11. Build : ce que contient le paquet

`npm run build` produit dans `packages/coffee-loader/dist/` :

| Fichier | Format | Contenu | Taille (gzip) |
|---|---|---|---|
| `index.js` / `index.cjs` + `.d.ts` | ESM / CommonJS | Entrée React (React et Framer Motion externes) | ~17 Ko |
| `vanilla.js` / `vanilla.cjs` + `.d.ts` | ESM / CommonJS | API JavaScript pur, React + Framer Motion + CSS embarqués | ~100 Ko |
| `coffee-loader.global.js` | IIFE | Même API pour `<script>`, variable globale `LithaCoffeeLoader` | ~100 Ko |
| `animations/coffee-animations.css` | CSS | Feuille de style seule | — |

Exports déclarés dans `package.json` : `.`, `./vanilla`, `./global`, `./styles.css`, `./package.json`.

---

## 12. Développement

### Prérequis

- Node.js ≥ 18 (testé avec Node 26) et npm.

### Commandes (depuis la racine)

```bash
npm install          # installe les dépendances du workspace
npm run typecheck    # vérification TypeScript
npm test             # tests Vitest
npm run build        # génère packages/coffee-loader/dist
```

### Dépendances

| Type | Paquets |
|---|---|
| Exécution | `framer-motion` |
| Pairs (facultatives, seulement pour l'entrée React) | `react`, `react-dom` ≥ 18 |
| Développement | `typescript`, `tsup`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@types/react`, `@types/react-dom` |

### Voir le résultat dans un navigateur

L'application `apps/demo/` n'est pas encore écrite. Pour tester sans elle, créez une page HTML qui charge le bundle :

```html
<script src="packages/coffee-loader/dist/coffee-loader.global.js"></script>
<script>
  const loader = LithaCoffeeLoader.createCoffeeLoader();
  loader.start({ progress: 0 });
  let p = 0;
  const timer = setInterval(() => {
    p += 10;
    loader.setProgress(p);
    if (p >= 100) { clearInterval(timer); loader.succeed(); }
  }, 400);
</script>
```

---

## 13. Tests

33 tests Vitest (environnement jsdom), dans `packages/coffee-loader/test/` :

| Fichier | Ce qui est vérifié |
|---|---|
| `useCoffeeLoader.test.tsx` | Règles du réducteur (bornes, indéterminé, succès seulement si confirmé, résultats tardifs ignorés, nouvel essai) ; hook : chargement, progression, succès, erreur, annulation, `track()`, actions stables, callback de fin avec la modale |
| `CoffeeModal.test.tsx` | Rendu masqué, dialogue accessible, focus et scroll, Échap (annuler / fermer), piège Tab, clic sur le fond, `closeOnComplete` |
| `vanilla.test.ts` | Injection du CSS, `start` / `stop`, indéterminé, progression bornée, 100 % ≠ succès, `succeed` → `onComplete` → fermeture, erreur avec boutons, annulation, `track()`, `update` / `destroy` |

`test/setup.ts` simule `matchMedia` ; le mode « mouvement réduit » y est activable pour que les niveaux sautent sans attendre l'animation.

---

## 14. Publication sur npm

`prepublishOnly` relance automatiquement **typecheck + tests + build** avant chaque publication : un paquet cassé ne peut pas partir.

1. Se connecter : `npm login` (compte `middleware010`).
2. npm exige la double authentification pour publier. Au choix :
   - activer la 2FA sur npmjs.com, puis publier avec le code de l'application : `npm publish --access public --otp=123456` ;
   - ou créer un **Granular Access Token** avec « Bypass two-factor authentication » coché, droits Read and write, puis l'enregistrer **depuis le dossier personnel** (pas dans le workspace, sinon erreur `ENOWORKSPACES`) :
     ```bash
     cd ~
     npm config set //registry.npmjs.org/:_authToken=VOTRE_JETON
     ```
     Ne partagez jamais ce jeton ; supprimez-le sur npmjs.com s'il a été exposé.
3. Publier :
   ```bash
   cd packages/coffee-loader
   npm publish --access public
   ```
4. Pour une nouvelle version : `npm version patch` (ou `minor` / `major`) dans `packages/coffee-loader`, puis `npm publish`.

Emplacements une fois publié :

- Page npm : https://www.npmjs.com/package/@middleware010/litha-coffee-loader
- Installation : `npm install @middleware010/litha-coffee-loader`
- CDN : `https://unpkg.com/@middleware010/litha-coffee-loader/dist/coffee-loader.global.js`

---

## 15. Règles du projet

Ces règles sont non négociables ; les tests en vérifient la plupart.

1. Le niveau du café suit la progression réelle et **ne la dépasse jamais**.
2. **Le succès n'est affiché que si l'application le confirme** (`succeed()` / `status="success"`, ou 100 % uniquement avec `autoSuccess`).
3. `progress` à `null` ou `undefined` = indéterminé : la machine verse, **aucun pourcentage n'est affiché**.
4. L'erreur est clairement différente du succès.
5. La progression est bornée à 0–100 ; `NaN` est traité comme indéterminé.
6. Chaque timer, boucle `requestAnimationFrame` et écouteur est nettoyé au démontage ou à l'arrêt.
7. `prefers-reduced-motion` : pas de vibration, vagues, gouttes ni particules flottantes ; les niveaux sautent au lieu de s'animer.
8. La bibliothèque ne contrôle jamais l'opération réelle de l'hôte (aucun `fetch`, aucun `abort` dans le paquet).
9. Aucune dépendance à Next.js. Aucune nouvelle dépendance d'exécution sans accord de l'équipe.
10. Chaque classe CSS commence par `lcl-`. Chaque identifiant SVG est unique par instance (`useId`), jamais une chaîne fixe.
11. Pas de `filter` (flou, ombre portée) sur les éléments qui bougent à chaque image.
12. Aucun élément copié d'un tiers (fichiers Lottie, code CodePen, images) : la machine est notre propre dessin.

---

## 16. Performance et limites connues

Objectifs :

- 60 images/s stables sur un téléphone milieu de gamme (Chrome DevTools, CPU ralenti ×4).
- Les valeurs qui changent à chaque image devraient passer par des refs ou des variables CSS, pas par un état React qui re-rend l'arbre.
- `CoffeeMachine` est mémoïsé et ne se re-rend que si ses props changent.

Limites connues à ce jour :

- **Re-rendu à chaque image** : `useCoffeeAnimation` met à jour un état React (`setSnap`) à chaque image, ce qui va à l'encontre de l'objectif ci-dessus. Dans un Firefox sans accélération graphique, l'animation tournait à environ 4,5 images/s. À mesurer sur un vrai téléphone et à optimiser si besoin.
- **Rattrapage du niveau** : le pas de temps par image est plafonné à 0,25 s pour que le verre suive la progression même quand le navigateur ralentit. Le niveau suit la progression réelle avec environ 0,5 s de retard, et la machine moud le café pendant environ 0,9 s avant le premier jet.
- **Messages** : un message personnalisé ne s'affiche que pendant le chargement ; les textes de succès, d'erreur et d'annulation viennent de la langue choisie.
- **Taille** : les builds vanilla et `<script>` pèsent environ 100 Ko gzip, car React y est embarqué.
- **Logo** : le logo officiel Litha Espresso n'est pas fourni ; il se passe via `logoSrc`.
- **Démo** : `apps/demo/` est encore vide.

---

## 17. Façon de travailler

- Faire le plus petit changement qui accomplit la tâche ; ne pas refactorer le code sans rapport.
- Après chaque changement : `npm run typecheck && npm test && npm run build` doit passer.
- Une branche par fonctionnalité (`CoffeeCup`, `CoffeeModal`…), fusionnée dans `main`.
- Quand une décision appartient à l'équipe (forme de l'API, nouvelle dépendance, suppression d'une fonctionnalité) : s'arrêter et demander.

---

## 18. Licence

MIT — voir [`packages/coffee-loader/LICENSE`](packages/coffee-loader/LICENSE).
