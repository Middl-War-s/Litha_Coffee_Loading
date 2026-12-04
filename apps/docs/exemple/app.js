/* ═══════════════════════════════════════════════════════════════
   Crema Cloud — example app using @middleware010/litha-coffee-loader.
   The package comes from the <script> tag (window.LithaCoffeeLoader).
   The "servers" are simulated here; the loader is the real one.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  var optTheme = $('optTheme'), optLocale = $('optLocale'), logEl = $('log'), statusEl = $('libStatus');
  var buttons = ['btnUpload', 'btnDash', 'btnSync', 'btnExport'].map($);
  var t0 = Date.now();

  /** Picks the French or English text, following the language menu. */
  function L(fr, en) { return optLocale.value === 'en' ? en : fr; }
  function fmt(n) { return Math.round(n).toLocaleString(optLocale.value === 'en' ? 'en-GB' : 'fr-FR'); }
  function bytes(n) { return n >= 1e6 ? (n / 1e6).toFixed(1) + ' Mo' : Math.max(1, Math.round(n / 1e3)) + ' Ko'; }

  function log(text, kind) {
    var li = document.createElement('li');
    var t = document.createElement('span'); t.className = 't'; t.textContent = ((Date.now() - t0) / 1000).toFixed(1) + 's ';
    var m = document.createElement('span'); m.className = kind || ''; m.textContent = text;
    li.appendChild(t); li.appendChild(m);
    logEl.appendChild(li);
    logEl.scrollTop = logEl.scrollHeight;
  }
  $('logClear').addEventListener('click', function () { logEl.innerHTML = ''; t0 = Date.now(); });

  /* ── 0. The package must be there: jsDelivr (the <script> tag), else unpkg as a fallback ── */
  var FALLBACK = 'https://unpkg.com/@middleware010/litha-coffee-loader@1.0.0/dist/coffee-loader.global.js';
  function ready(l) { return l && typeof l.createCoffeeLoader === 'function'; }
  function fail() {
    statusEl.textContent = 'Le package n’a pas pu être chargé depuis le CDN. Vérifiez votre connexion, puis rechargez la page.';
    statusEl.classList.add('err');
    buttons.forEach(function (b) { b.disabled = true; });
  }
  if (ready(window.LithaCoffeeLoader)) {
    main(window.LithaCoffeeLoader);
  } else {
    var s = document.createElement('script');
    s.src = FALLBACK;
    s.onload = function () { if (ready(window.LithaCoffeeLoader)) main(window.LithaCoffeeLoader); else fail(); };
    s.onerror = fail;
    document.head.appendChild(s);
  }

  function main(lib) {
  statusEl.textContent = '✔ Package chargé : @middleware010/litha-coffee-loader@1.0.0';

  /* ── 1. ONE loader for the whole app ── */
  var onReady = null; // what to show once the coffee is ready (set by each action)

  var loader = lib.createCoffeeLoader({
    theme: optTheme.value,
    locale: optLocale.value,
    onComplete: function () {
      log('onComplete()  → café prêt', 'ev');
      if (onReady) { var show = onReady; onReady = null; show(); }
    },
    onError: function (err) { log('onError("' + (err && err.message) + '")', 'er'); },
    onClose: function () { log('onClose()', 'ev'); },
  });
  log('createCoffeeLoader({ theme: \'' + optTheme.value + '\', locale: \'' + optLocale.value + '\' })');

  optTheme.addEventListener('change', function () {
    loader.update({ theme: optTheme.value });
    log('loader.update({ theme: \'' + optTheme.value + '\' })');
  });
  optLocale.addEventListener('change', function () {
    loader.update({ locale: optLocale.value });
    log('loader.update({ locale: \'' + optLocale.value + '\' })');
  });

  /* Each action gets a token; starting another action or cancelling stops the old one. */
  var current = { cancelled: true };
  function newTask() { current.cancelled = true; current = { cancelled: false }; return current; }

  /** Sends setProgress and logs it at each quarter (not every tick). */
  function progress(task, p) {
    var q = Math.floor(p / 25);
    if (q > (task.lastQ || 0)) { task.lastQ = q; log('loader.setProgress(' + Math.round(p) + ')'); }
    loader.setProgress(p);
  }

  /** Simulated work: raises the progress from `from` to `to`, then calls `done`. */
  function work(task, from, to, ms, done) {
    var p = from;
    var id = setInterval(function () {
      if (task.cancelled) { clearInterval(id); return; }
      p = Math.min(to, p + 3 + Math.random() * 6);
      progress(task, p);
      if (p >= to) { clearInterval(id); done(); }
    }, ms);
  }

  /* ═════════ 1. Upload files: real progress, from the real file sizes ═════════ */
  var DEMO_FILES = [
    { name: 'menu-printemps.pdf', size: 2400000 },
    { name: 'photo-comptoir.jpg', size: 3800000 },
    { name: 'tarifs-2026.xlsx', size: 900000 },
  ];
  $('files').addEventListener('change', function () {
    var n = this.files.length;
    $('filesLabel').textContent = n ? n + ' fichier(s) choisi(s)' : 'Choisir des fichiers…';
  });

  /** Simulated network: sends a file in slices and reports the bytes of each slice. */
  function sendFile(task, file, onBytes) {
    return new Promise(function (resolve) {
      var left = file.size;
      var slice = Math.max(file.size / 18, 300000); // big files still take ~2 s in the demo
      if (left <= 0) return resolve();
      var id = setInterval(function () {
        if (task.cancelled) { clearInterval(id); return resolve(); }
        var n = Math.min(left, slice * (0.6 + Math.random() * 0.8));
        left -= n;
        onBytes(n);
        if (left <= 0) { clearInterval(id); resolve(); }
      }, 100);
    });
  }

  $('btnUpload').addEventListener('click', async function () {
    var chosen = $('files').files;
    var list = chosen.length
      ? Array.prototype.map.call(chosen, function (f) { return { name: f.name, size: f.size }; })
      : DEMO_FILES;
    var total = Math.max(1, list.reduce(function (s, f) { return s + f.size; }, 0));
    var sent = 0;
    var task = newTask();

    loader.update({ onCancel: function () { task.cancelled = true; log('onCancel()  → envoi interrompu', 'ev'); }, onRetry: undefined });
    log('loader.start({ progress: 0 })');
    loader.start({ progress: 0, message: L('Envoi de ' + list.length + ' fichier(s)…', 'Uploading ' + list.length + ' file(s)…') });

    for (var i = 0; i < list.length; i++) {
      await sendFile(task, list[i], function (n) { sent += n; progress(task, (sent / total) * 100); });
      if (task.cancelled) return;
    }
    onReady = function () {
      var ul = $('uploaded');
      ul.innerHTML = '';
      list.forEach(function (f) {
        var li = document.createElement('li');
        var a = document.createElement('span'); a.textContent = '✔ ' + f.name;
        var b = document.createElement('span'); b.textContent = bytes(f.size);
        li.appendChild(a); li.appendChild(b); ul.appendChild(li);
      });
    };
    log('loader.succeed()');
    loader.succeed();
  });

  /* ═════════ 2. Dashboard: track() a promise, no percentage ═════════ */
  function fakeStatsApi() {
    return new Promise(function (resolve) {
      setTimeout(function () {
        resolve({
          commandes: 180 + Math.floor(Math.random() * 120),
          ca: 2400 + Math.random() * 1800,
          cafes: 900 + Math.floor(Math.random() * 600),
        });
      }, 2600);
    });
  }

  $('btnDash').addEventListener('click', function () {
    newTask();
    loader.update({ onCancel: undefined, onRetry: undefined });
    var request = fakeStatsApi().then(function (stats) {
      onReady = function () {
        var cells = document.querySelectorAll('#stats b');
        cells[0].textContent = fmt(stats.commandes);
        cells[1].textContent = fmt(stats.ca) + ' €';
        cells[2].textContent = fmt(stats.cafes);
      };
      return stats;
    });
    log('loader.track(api.chargerStats())');
    loader.track(request, { message: L('Chargement du tableau de bord…', 'Loading the dashboard…') })
      .then(function (s) { log('→ track() renvoie ' + JSON.stringify({ commandes: s.commandes }) + '…', 'ev'); }, function () {});
  });

  /* ═════════ 3. Sync: fails first, Retry succeeds ═════════ */
  var attempt = 0;
  function sync() {
    var task = newTask();
    attempt += 1;
    var willFail = attempt === 1;
    log('loader.start({ progress: 0 })  → tentative ' + attempt);
    loader.start({ progress: 0, message: L('Synchronisation…', 'Syncing…') });
    work(task, 0, willFail ? 60 : 100, 110, function () {
      if (willFail) {
        log('loader.fail(new Error("Connexion perdue"))', 'er');
        loader.fail(new Error(L('Connexion perdue', 'Connection lost')));
      } else {
        onReady = function () {
          $('syncInfo').textContent = L('Dernière synchronisation : ', 'Last sync: ') +
            new Date().toLocaleTimeString(optLocale.value === 'en' ? 'en-GB' : 'fr-FR') +
            L(' (après ' + attempt + ' tentatives).', ' (after ' + attempt + ' attempts).');
        };
        log('loader.succeed()');
        loader.succeed();
      }
    });
  }
  $('btnSync').addEventListener('click', function () {
    attempt = 0;
    loader.update({
      onCancel: undefined,
      onRetry: function () { log('onRetry()  → nouvelle tentative', 'ev'); sync(); },
    });
    sync();
  });

  /* ═════════ 4. Export: long, cancellable, makes a real CSV file ═════════ */
  var PRODUCTS = ['Espresso', 'Ristretto', 'Cappuccino', 'Latte', 'Flat white', 'Cortado', 'Mocha'];
  var lastUrl = null;

  $('btnExport').addEventListener('click', function () {
    var rows = parseInt($('rows').value, 10);
    var task = newTask();
    var info = $('exportInfo');
    info.textContent = '';
    loader.update({
      onCancel: function () { task.cancelled = true; info.textContent = L('Export annulé.', 'Export cancelled.'); log('onCancel()  → export arrêté', 'ev'); },
      onRetry: undefined,
    });
    log('loader.start({ progress: 0 })  → ' + rows + ' lignes');
    loader.start({ progress: 0, message: L('Export de ' + fmt(rows) + ' lignes…', 'Exporting ' + fmt(rows) + ' rows…') });

    var parts = ['date;commande;produit;quantite;prix_eur\n'];
    var done = 0;
    var perTick = Math.ceil(rows / 70); // ~4 s whatever the size
    var day = Date.UTC(2026, 0, 1);
    var id = setInterval(function () {
      if (task.cancelled) { clearInterval(id); return; }
      var end = Math.min(rows, done + perTick);
      for (var i = done; i < end; i++) {
        var d = new Date(day + Math.floor(i / 60) * 3600000).toISOString().slice(0, 16).replace('T', ' ');
        var q = 1 + (i % 3);
        parts.push(d + ';C' + (100000 + i) + ';' + PRODUCTS[i % PRODUCTS.length] + ';' + q + ';' + (q * (2.2 + (i % 5) * 0.4)).toFixed(2).replace('.', ',') + '\n');
      }
      done = end;
      progress(task, (done / rows) * 100);
      if (done >= rows) {
        clearInterval(id);
        var blob = new Blob(parts, { type: 'text/csv;charset=utf-8' });
        onReady = function () {
          if (lastUrl) URL.revokeObjectURL(lastUrl);
          lastUrl = URL.createObjectURL(blob);
          info.textContent = '';
          var a = document.createElement('a');
          a.href = lastUrl;
          a.download = 'rapport-crema.csv';
          a.textContent = L('Télécharger rapport-crema.csv', 'Download rapport-crema.csv') + ' (' + bytes(blob.size) + ')';
          info.appendChild(a);
        };
        log('loader.succeed()');
        loader.succeed();
      }
    }, 60);
  });
  } // end of main(lib)
})();
