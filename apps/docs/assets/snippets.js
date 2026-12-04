/* ═══════════════════════════════════════════════════════════════
   Every code sample of the documentation, in ONE place.
   The page shows them (with syntax colours) AND the Copy button
   copies exactly this text, so what you read is what you paste.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  var PKG = '@middleware010/litha-coffee-loader';
  var VERSION = '1.0.0';
  var CDN = 'https://cdn.jsdelivr.net/npm/' + PKG + '@' + VERSION + '/dist';

  window.LITHA_DOCS = {
    PKG: PKG,
    VERSION: VERSION,
    CDN: CDN,

    /* Install commands, one per package manager (tabs). */
    INSTALL: {
      npm: 'npm install ' + PKG,
      pnpm: 'pnpm add ' + PKG,
      yarn: 'yarn add ' + PKG,
      bun: 'bun add ' + PKG,
    },

    CODE: {
      /* ───────── Import ───────── */
      importVanilla: "import { createCoffeeLoader } from '" + PKG + "/vanilla';",

      importReact:
        "import { CoffeeModal, useCoffeeLoader } from '" + PKG + "';\n" +
        "import '" + PKG + "/styles.css';",

      importScript:
        '<script src="' + CDN + '/coffee-loader.global.js"></script>\n' +
        '<script>\n' +
        '  // Le package est disponible sur window.LithaCoffeeLoader\n' +
        '  const loader = LithaCoffeeLoader.createCoffeeLoader({ locale: \'fr\' });\n' +
        '</script>',

      /* ───────── Hero / first loader ───────── */
      hero:
        "import { createCoffeeLoader } from '" + PKG + "/vanilla';\n" +
        '\n' +
        "const loader = createCoffeeLoader({ locale: 'fr' });\n" +
        '\n' +
        '// la machine se met en route\n' +
        'loader.start({ progress: 0 });\n' +
        '// le verre suit votre progression\n' +
        'loader.setProgress(60);\n' +
        '// « Votre café est prêt » ☕\n' +
        'loader.succeed();',

      first:
        "import { createCoffeeLoader } from '" + PKG + "/vanilla';\n" +
        '\n' +
        '// 1. Créez le loader une seule fois (le style est injecté automatiquement)\n' +
        "const loader = createCoffeeLoader({ locale: 'fr', theme: 'forest' });\n" +
        '\n' +
        'async function chargerCommandes() {\n' +
        '  // 2. Ouvrez la fenêtre : la machine moud puis verse\n' +
        '  loader.start();\n' +
        '\n' +
        '  try {\n' +
        "    const res = await fetch('/api/commandes');\n" +
        '    const commandes = await res.json();\n' +
        '    // 3. Le travail est fini : le verre se remplit, puis la fenêtre se ferme\n' +
        '    loader.succeed();\n' +
        '    return commandes;\n' +
        '  } catch (err) {\n' +
        '    // 3 bis. Échec : état d’erreur, bien distinct du succès\n' +
        '    loader.fail(err);\n' +
        '  }\n' +
        '}',

      /* ───────── Guides ───────── */
      progress:
        'const loader = createCoffeeLoader();\n' +
        '\n' +
        'async function envoyerFichiers(fichiers) {\n' +
        '  loader.start({ progress: 0 });\n' +
        '\n' +
        '  for (const [i, fichier] of fichiers.entries()) {\n' +
        '    await upload(fichier);\n' +
        '    // 0 à 100 : le niveau du café ne dépasse JAMAIS cette valeur\n' +
        '    loader.setProgress(((i + 1) / fichiers.length) * 100);\n' +
        '  }\n' +
        '\n' +
        '  // Atteindre 100 ne suffit pas : confirmez le succès vous-même\n' +
        '  loader.succeed();\n' +
        '}',

      indeterminate:
        '// Sans progression connue : la machine verse, aucun pourcentage n’est affiché\n' +
        'loader.start();\n' +
        '\n' +
        '// Vous pouvez basculer à tout moment\n' +
        'loader.setProgress(30);    // progression réelle\n' +
        'loader.setProgress(null);  // de nouveau indéterminé',

      track:
        'const loader = createCoffeeLoader({\n' +
        "  message: 'Chargement du tableau de bord…',\n" +
        '});\n' +
        '\n' +
        'try {\n' +
        '  // start() → succeed() si la promesse réussit, fail(err) si elle échoue\n' +
        '  const stats = await loader.track(\n' +
        "    fetch('/api/stats').then((r) => r.json()),\n" +
        '  );\n' +
        '  afficher(stats);\n' +
        '} catch (err) {\n' +
        '  // track() renvoie la même erreur : gérez-la comme d’habitude\n' +
        '}',

      errors:
        'const loader = createCoffeeLoader({\n' +
        "  onError: (err) => console.error('Import impossible', err),\n" +
        '  onRetry: () => importer(),   // affiche le bouton « Réessayer »\n' +
        "  onClose: () => console.log('fenêtre fermée'),\n" +
        '});\n' +
        '\n' +
        'async function importer() {\n' +
        '  loader.start({ progress: 0 });\n' +
        '  try {\n' +
        '    await importerDonnees((p) => loader.setProgress(p));\n' +
        '    loader.succeed();\n' +
        '  } catch (err) {\n' +
        '    loader.fail(err);           // état erreur + boutons Réessayer / Fermer\n' +
        '  }\n' +
        '}',

      cancel:
        'const controller = new AbortController();\n' +
        '\n' +
        'const loader = createCoffeeLoader({\n' +
        '  // Avec onCancel : bouton « Annuler » + la touche Échap annule\n' +
        '  onCancel: () => controller.abort(),\n' +
        '});\n' +
        '\n' +
        'loader.start();\n' +
        "fetch('/api/export', { signal: controller.signal })\n" +
        '  .then(() => loader.succeed())\n' +
        '  .catch((err) => {\n' +
        "    if (err.name !== 'AbortError') loader.fail(err);\n" +
        '  });\n' +
        '\n' +
        '// Le package n’arrête jamais votre requête lui-même :\n' +
        '// c’est vous qui décidez quoi faire dans onCancel.',

      options:
        'const loader = createCoffeeLoader({\n' +
        "  theme: 'cream',             // 'forest' (vert profond) ou 'cream'\n" +
        "  size: 'lg',                 // 'sm', 'md' ou 'lg'\n" +
        "  locale: 'en',               // 'fr' ou 'en'\n" +
        "  message: 'Préparation de votre rapport…',\n" +
        "  logoSrc: '/brand/logo.svg', // logo dessiné sur la machine\n" +
        '  duration: 2500,             // ms d’affichage de « café prêt »\n' +
        '  closeOnComplete: true,\n' +
        '});\n' +
        '\n' +
        '// Tout peut changer plus tard\n' +
        "loader.update({ theme: 'forest', locale: 'fr' });",

      cssVars:
        '/* Surchargez les variables sur .lcl-card (ou un parent) */\n' +
        '.lcl-card {\n' +
        '  --lcl-crema: #f0b35a;            /* accents, barre de progression */\n' +
        '  --lcl-btn-primary-bg: #f0b35a;\n' +
        '  --lcl-btn-primary-text: #2a160a;\n' +
        '  --lcl-width: 420px;              /* largeur de la carte */\n' +
        '}',

      csp:
        '// CSP stricte : pas de <style> injecté…\n' +
        'const loader = createCoffeeLoader({ injectStyles: false });\n' +
        '\n' +
        '// …chargez la feuille de style vous-même\n' +
        "import '" + PKG + "/styles.css';",

      cspLink: '<link rel="stylesheet" href="' + CDN + '/animations/coffee-animations.css">',

      destroy:
        '// Quand la page ou le composant disparaît :\n' +
        'loader.destroy();   // démonte tout et retire le nœud du DOM',

      /* ───────── React ───────── */
      reactHook:
        "import { CoffeeModal, useCoffeeLoader } from '" + PKG + "';\n" +
        "import '" + PKG + "/styles.css';\n" +
        '\n' +
        'export function BoutonTelechargement() {\n' +
        '  const loader = useCoffeeLoader({\n' +
        "    onComplete: () => console.log('café prêt'),\n" +
        '    onError: (err) => console.error(err),\n' +
        '  });\n' +
        '\n' +
        '  async function telecharger() {\n' +
        '    loader.start({ progress: 0 });\n' +
        '    try {\n' +
        '      await telechargerAvecProgression((p) => loader.setProgress(p));\n' +
        '      loader.succeed();\n' +
        '    } catch (err) {\n' +
        '      loader.fail(err);\n' +
        '    }\n' +
        '  }\n' +
        '\n' +
        '  return (\n' +
        '    <>\n' +
        '      <button onClick={telecharger}>Télécharger</button>\n' +
        '      <CoffeeModal {...loader.modalProps} theme="forest" />\n' +
        '    </>\n' +
        '  );\n' +
        '}',

      reactProps:
        "import { CoffeeModal } from '" + PKG + "';\n" +
        "import '" + PKG + "/styles.css';\n" +
        '\n' +
        '// Piloté directement par les props, sans le hook\n' +
        '<CoffeeModal\n' +
        '  show={ouvert}\n' +
        '  progress={pourcentage}        // null → indéterminé\n' +
        '  status={statut}               // \'loading\' | \'success\' | \'error\' | \'cancelled\'\n' +
        '  theme="cream"\n' +
        '  size="lg"\n' +
        '  closeOnComplete\n' +
        '  onClose={() => setOuvert(false)}\n' +
        '/>',

      reactInline:
        "import { CoffeeLoader } from '" + PKG + "';\n" +
        '\n' +
        '// La même carte, sans fenêtre modale : à placer dans votre page\n' +
        '<CoffeeLoader progress={42} theme="cream" size="sm" />',

      /* ───────── Other frameworks ───────── */
      vue:
        '<script setup>\n' +
        "import { onBeforeUnmount } from 'vue';\n" +
        "import { createCoffeeLoader } from '" + PKG + "/vanilla';\n" +
        '\n' +
        "const loader = createCoffeeLoader({ locale: 'fr' });\n" +
        'onBeforeUnmount(() => loader.destroy());\n' +
        '\n' +
        'async function charger() {\n' +
        "  await loader.track(fetch('/api/menu'));\n" +
        '}\n' +
        '</script>\n' +
        '\n' +
        '<template>\n' +
        '  <button @click="charger">Charger le menu</button>\n' +
        '</template>',

      /* ───────── Example app (apps/docs/exemple) ───────── */
      exUpload:
        '// Exemple 1 : envoi de fichiers avec progression réelle\n' +
        'async function envoyer(fichiers) {\n' +
        '  const total = fichiers.reduce((s, f) => s + f.size, 0);\n' +
        '  let envoye = 0;\n' +
        '\n' +
        '  loader.start({ progress: 0, message: `Envoi de ${fichiers.length} fichier(s)…` });\n' +
        '  for (const f of fichiers) {\n' +
        '    await envoyerParMorceaux(f, (octets) => {\n' +
        '      envoye += octets;\n' +
        '      loader.setProgress((envoye / total) * 100);\n' +
        '    });\n' +
        '  }\n' +
        '  loader.succeed();\n' +
        '}',

      exDashboard:
        '// Exemple 2 : une promesse, sans pourcentage\n' +
        'const stats = await loader.track(api.chargerStats(), {\n' +
        "  message: 'Chargement du tableau de bord…',\n" +
        '});\n' +
        'afficherStats(stats);',

      exSync:
        '// Exemple 3 : erreur, puis « Réessayer »\n' +
        'loader.update({ onRetry: () => synchroniser() });\n' +
        '\n' +
        'async function synchroniser() {\n' +
        '  loader.start({ progress: 0 });\n' +
        '  try {\n' +
        '    await api.synchroniser((p) => loader.setProgress(p));\n' +
        '    loader.succeed();\n' +
        '  } catch (err) {\n' +
        '    loader.fail(err);\n' +
        '  }\n' +
        '}',

      exExport:
        '// Exemple 4 : export long, annulable (bouton Annuler ou Échap)\n' +
        'let annule = false;\n' +
        'loader.update({ onCancel: () => { annule = true; } });\n' +
        '\n' +
        'loader.start({ progress: 0 });\n' +
        'const csv = await genererCsv({\n' +
        '  onProgress: (p) => loader.setProgress(p),\n' +
        '  estAnnule: () => annule,\n' +
        '});\n' +
        'if (!annule) {\n' +
        '  loader.succeed();\n' +
        '  telecharger(csv, \'rapport.csv\');\n' +
        '}',
    },
  };
})();
