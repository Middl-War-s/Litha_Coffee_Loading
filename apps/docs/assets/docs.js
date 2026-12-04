/* ═══════════════════════════════════════════════════════════════
   Litha Coffee Loader — documentation site behaviour.
   No framework. Sections:
   helpers · code blocks · install tabs · tabs · router · theme ·
   menu · search · table of contents · live demo (the real package)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.LITHA_DOCS;
  var CODE = D.CODE;
  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ─────────────── helpers ─────────────── */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function store(key, val) { try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; } }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  var ICON_COPY = '<svg class="ic ic-copy" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
  var ICON_CHECK = '<svg class="ic ic-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  /* ─────────────── syntax colours (JS / JSX / HTML / CSS) ─────────────── */
  var KEYWORDS = /^(import|from|export|const|let|var|function|return|async|await|try|catch|if|else|new|for|of|true|false|null|undefined|default)$/;
  var TOKENS = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(<\/?[A-Za-z][\w.-]*|(?<![=\-])\/?>)|([A-Za-z_$][\w$]*)/g;

  function highlight(code) {
    var out = '', last = 0, m;
    TOKENS.lastIndex = 0;
    while ((m = TOKENS.exec(code))) {
      out += esc(code.slice(last, m.index));
      var cls = '';
      if (m[1]) cls = 'tk-c';
      else if (m[2]) cls = 'tk-s';
      else if (m[3]) cls = 'tk-n';
      else if (m[4]) cls = 'tk-p';
      else if (KEYWORDS.test(m[5])) cls = 'tk-k';
      else if (/^\s*\(/.test(code.slice(TOKENS.lastIndex, TOKENS.lastIndex + 4))) cls = 'tk-f';
      else if (/^[A-Z]/.test(m[5])) cls = 'tk-t';
      out += cls ? '<span class="' + cls + '">' + esc(m[0]) + '</span>' : esc(m[0]);
      last = TOKENS.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  /* ─────────────── copy (Clipboard API, with a fallback for file://) ─────────────── */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  function wireCopy(btn, label, getText) {
    btn.addEventListener('click', function () {
      copyText(getText()).then(function () {
        btn.classList.add('done');
        label.textContent = 'Copié';
      }, function () {
        label.textContent = 'Copie impossible : sélectionnez le texte';
      });
      label.classList.add('show');
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { btn.classList.remove('done'); label.classList.remove('show'); label.textContent = ''; }, 1800);
    });
  }

  /* ─────────────── code blocks: <div data-code="key" data-name="…" data-lang="…"> ─────────────── */
  function renderCode(el) {
    var key = el.getAttribute('data-code');
    var text = CODE[key];
    if (text === undefined) return;
    el.innerHTML =
      '<div class="cb"><div class="cb-h"><span class="name">' + esc(el.getAttribute('data-name') || '') + '</span>' +
      '<span class="copied" aria-live="polite"></span><span class="lang">' + esc(el.getAttribute('data-lang') || '') + '</span>' +
      '<button type="button" class="copy-btn" aria-label="Copier le code">' + ICON_COPY + ICON_CHECK + '</button></div>' +
      '<pre tabindex="0" aria-label="Code ' + esc(el.getAttribute('data-name') || '') + '"><code>' + highlight(text) + '</code></pre></div>';
    wireCopy($('.copy-btn', el), $('.copied', el), function () { return CODE[key]; });
  }

  /* ─────────────── one-line commands, and install tabs synced across the page ─────────────── */
  var PMS = ['npm', 'pnpm', 'yarn', 'bun'];
  var currentPm = store('litha-docs-pm');
  if (PMS.indexOf(currentPm) < 0) currentPm = 'npm';

  function cmdText(el) {
    return el.hasAttribute('data-cmd-text') ? el.getAttribute('data-cmd-text') : D.INSTALL[currentPm];
  }
  function renderCmd(el) {
    el.innerHTML = '<span class="prompt" aria-hidden="true">$</span><span class="txt"></span><span class="copied" aria-live="polite"></span>' +
      '<button type="button" class="copy-btn" aria-label="Copier la commande">' + ICON_COPY + ICON_CHECK + '</button>';
    $('.txt', el).textContent = cmdText(el);
    wireCopy($('.copy-btn', el), $('.copied', el), function () { return cmdText(el); });
  }

  var installCount = 0;
  function renderInstall(el) {
    var n = ++installCount;
    var tabs = PMS.map(function (pm) {
      return '<button type="button" class="tab" role="tab" id="pm' + n + '-' + pm + '" aria-controls="pm' + n + '-panel" data-pm="' + pm + '">' + pm + '</button>';
    }).join('');
    el.innerHTML = '<div class="tabs" role="tablist" aria-label="Gestionnaire de paquets">' + tabs + '</div>' +
      '<div role="tabpanel" id="pm' + n + '-panel" aria-labelledby="pm' + n + '-npm"><div class="cmd" data-cmd="pm"></div></div>';
    renderCmd($('.cmd', el));
  }

  function setPm(pm) {
    currentPm = pm;
    store('litha-docs-pm', pm);
    $all('[data-pm]').forEach(function (b) {
      var on = b.getAttribute('data-pm') === pm;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      if (on) b.parentNode.nextElementSibling.setAttribute('aria-labelledby', b.id);
    });
    $all('.cmd[data-cmd="pm"] .txt').forEach(function (t) { t.textContent = D.INSTALL[pm]; });
  }

  /* ─────────────── generic tabs (arrow keys move between tabs) ─────────────── */
  function selectTab(tab) {
    var group = tab.getAttribute('data-tabs');
    $all('[data-tabs="' + group + '"]').forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
  }

  document.addEventListener('click', function (e) {
    var pmBtn = e.target.closest('[data-pm]');
    if (pmBtn) setPm(pmBtn.getAttribute('data-pm'));
    var tab = e.target.closest('[data-tabs]');
    if (tab) selectTab(tab);
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (!t.matches || !t.matches('[role="tab"]')) return;
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(e.key) < 0) return;
    var list = $all('[role="tab"]', t.parentNode);
    var i = list.indexOf(t);
    var next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
    e.preventDefault();
    list[next].focus();
    list[next].click();
  });

  /* ─────────────── router: #/page or #/page/section (Back button + deep links work) ─────────────── */
  var PAGES = $all('.page').map(function (p) { return p.getAttribute('data-page'); });
  var TOPNAV = { demo: 'demo', exemple: 'exemple', api: 'api', accueil: '' };

  function parseHash() {
    var parts = decodeURIComponent(location.hash || '').replace(/^#\/?/, '').split('/');
    var page = PAGES.indexOf(parts[0]) >= 0 ? parts[0] : 'accueil';
    return { page: page, sec: parts[1] || '' };
  }

  function markNav(href, page) {
    var items = $all('.side .nav-item');
    var match = items.filter(function (a) { return a.getAttribute('href') === href; })[0] ||
      items.filter(function (a) { return a.getAttribute('href') === '#/' + page; })[0] ||
      items.filter(function (a) { return a.getAttribute('href').indexOf('#/' + page + '/') === 0; })[0];
    items.forEach(function (a) {
      var on = a === match;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  var firstRoute = true;
  function route() {
    var r = parseHash();
    var pageEl = null;
    $all('.page').forEach(function (p) {
      var on = p.getAttribute('data-page') === r.page;
      p.classList.toggle('active', on);
      if (on) pageEl = p;
    });
    document.title = (pageEl.getAttribute('data-title') || 'Documentation') + ' — Litha Coffee Loader';
    markNav('#/' + r.page + (r.sec ? '/' + r.sec : ''), r.page);
    var tn = r.page in TOPNAV ? TOPNAV[r.page] : 'docs';
    $all('.tn').forEach(function (a) {
      var on = a.getAttribute('data-tn') === tn;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    setMenu(false);
    setMobileSearch(false);
    clearSearch();
    var target = r.sec && document.getElementById(r.page + '-' + r.sec);
    if (target) {
      target.scrollIntoView({ behavior: reduceMotion || firstRoute ? 'auto' : 'smooth', block: 'start' });
    } else {
      window.scrollTo(0, 0);
      if (!firstRoute) $('#main').focus({ preventScroll: true });
    }
    firstRoute = false;
  }
  window.addEventListener('hashchange', route);
  // A click on the link of the hash already shown does not fire hashchange: route anyway (scroll back to it).
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#/"]');
    if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); route(); }
  });

  /* ─────────────── theme (follows the system until the user picks one) ─────────────── */
  var themeBtn = $('#themeBtn');
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    themeBtn.setAttribute('aria-label', t === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre');
  }
  var saved = store('litha-docs-theme');
  applyTheme(saved === 'dark' || saved === 'light' ? saved : mq && mq.matches ? 'dark' : 'light');
  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function (e) {
      var s = store('litha-docs-theme');
      if (s !== 'dark' && s !== 'light') applyTheme(e.matches ? 'dark' : 'light');
    });
  }
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    store('litha-docs-theme', next);
  });

  /* ─────────────── mobile menu & mobile search ─────────────── */
  var menuBtn = $('#menuBtn'), side = $('#side'), msearch = $('#msearch'), msearchBtn = $('#msearchBtn');
  function setMenu(open) {
    side.classList.toggle('open', open);
    menuBtn.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }
  function setMobileSearch(open) {
    msearch.hidden = !open;
    msearchBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) $('input', msearch).focus();
  }
  menuBtn.addEventListener('click', function () {
    setMobileSearch(false);
    setMenu(!side.classList.contains('open'));
  });
  msearchBtn.addEventListener('click', function () {
    setMenu(false);
    setMobileSearch(msearch.hidden);
  });

  /* ─────────────── search ─────────────── */
  var INDEX = [
    ['Accueil', 'Docs', '#/accueil', 'presentation machine espresso'],
    ['Démarrage rapide', 'Démarrer', '#/demarrer', 'commencer debut'],
    ['Installation', 'Démarrer', '#/demarrer/installer', 'npm pnpm yarn bun install installer commande cdn'],
    ['Importer le package', 'Démarrer', '#/demarrer/importer', 'import vanilla react script esm'],
    ['Premier chargement', 'Démarrer', '#/demarrer/premier', 'exemple start succeed'],
    ['Les six actions', 'Démarrer', '#/demarrer/cycle', 'start setProgress succeed fail cancel stop'],
    ['Progression réelle', 'Guides', '#/guides/progression', 'setProgress pourcentage upload'],
    ['Sans pourcentage (indéterminé)', 'Guides', '#/guides/indetermine', 'indetermine null duree inconnue'],
    ['Suivre une promesse', 'Guides', '#/guides/promesse', 'track fetch promise async'],
    ['Erreurs et réessai', 'Guides', '#/guides/erreurs', 'fail onError onRetry reessayer erreur'],
    ['Annulation', 'Guides', '#/guides/annulation', 'cancel onCancel abort echap escape'],
    ['Personnaliser', 'Guides', '#/guides/personnaliser', 'theme size locale logo message couleur update'],
    ['CSP stricte', 'Guides', '#/guides/personnaliser', 'injectStyles styles.css securite'],
    ['Accessibilité', 'Guides', '#/guides/accessibilite', 'aria focus clavier lecteur ecran reduced motion'],
    ['Vue, Angular, Svelte', 'Guides', '#/guides/frameworks', 'vue angular svelte framework'],
    ['Nettoyer (destroy)', 'Guides', '#/guides/nettoyage', 'destroy demonter'],
    ['Avec React', 'React', '#/react', 'react hook composant'],
    ['useCoffeeLoader', 'React', '#/react/hook', 'hook modalProps phase'],
    ['CoffeeModal', 'React', '#/react/props', 'composant props show status'],
    ['CoffeeLoader (dans la page)', 'React', '#/react/inline', 'inline carte'],
    ['Next.js', 'React', '#/react/installer', 'nextjs use client ssr'],
    ['createCoffeeLoader (options)', 'Référence', '#/api/create', 'options theme size locale duration container'],
    ['Méthodes de l’instance', 'Référence', '#/api/instance', 'start setProgress succeed fail cancel stop update track destroy isOpen status'],
    ['Props des composants', 'Référence', '#/api/coffeemodal', 'props CoffeeModal CoffeeLoader'],
    ['Variables CSS', 'Référence', '#/api/css', 'css variables --lcl couleurs largeur'],
    ['Types TypeScript', 'Référence', '#/api/types', 'typescript types'],
    ['Démo interactive', 'Essayer', '#/demo', 'demo playground essayer scenario'],
    ['Exemple d’application', 'Essayer', '#/exemple', 'exemple crema cloud application'],
    ['FAQ', 'Ressources', '#/faq', 'questions poids taille'],
    ['Nouveautés', 'Ressources', '#/nouveautes', 'changelog version 1.0.0'],
  ];

  function clearSearch() {
    $all('[data-search]').forEach(function (i) { i.value = ''; i.setAttribute('aria-expanded', 'false'); i.removeAttribute('aria-activedescendant'); i._matches = []; i._sel = -1; });
    $all('.results').forEach(function (r) { r.hidden = true; r.innerHTML = ''; });
  }

  $all('[data-search]').forEach(function (input) {
    var box = document.getElementById(input.getAttribute('aria-controls'));
    input._matches = [];
    input._sel = -1;

    function paint() {
      $all('.res', box).forEach(function (el, i) {
        var on = i === input._sel;
        el.classList.toggle('sel', on);
        el.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) { input.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' }); }
      });
      if (input._sel < 0) input.removeAttribute('aria-activedescendant');
    }

    input.addEventListener('input', function () {
      var q = norm(input.value.trim());
      box.innerHTML = '';
      input._sel = -1;
      if (!q) { input._matches = []; box.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
      input._matches = INDEX.filter(function (r) { return norm(r[0] + ' ' + r[1] + ' ' + r[3]).indexOf(q) !== -1; }).slice(0, 8);
      input._matches.forEach(function (r, i) {
        var a = document.createElement('a');
        a.className = 'res';
        a.id = input.id + '-opt-' + i;
        a.href = r[2];
        a.setAttribute('role', 'option');
        a.setAttribute('aria-selected', 'false');
        var t = document.createElement('span'); t.textContent = r[0];
        var g = document.createElement('small'); g.textContent = r[1];
        a.appendChild(t); a.appendChild(g);
        box.appendChild(a);
      });
      if (!input._matches.length) {
        var d = document.createElement('div');
        d.className = 'res-empty';
        d.textContent = 'Aucun résultat pour « ' + input.value.trim() + ' ».';
        box.appendChild(d);
      }
      box.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    });

    input.addEventListener('keydown', function (e) {
      var n = input._matches.length;
      if (e.key === 'Escape') { clearSearch(); return; }
      if (!n) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); input._sel = (input._sel + 1) % n; paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); input._sel = (input._sel - 1 + n) % n; paint(); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var href = input._matches[Math.max(0, input._sel)][2];
        if (href === location.hash) route(); else location.hash = href;
      }
    });
  });

  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $all('[data-kbd]').forEach(function (k) { k.textContent = isMac ? '⌘ K' : 'Ctrl K'; });
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      var i = $('#search-desk');
      if (i && i.offsetParent) { e.preventDefault(); i.focus(); i.select(); }
      else { e.preventDefault(); setMenu(false); setMobileSearch(true); }
    }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.search')) $all('.results').forEach(function (r) { r.hidden = true; });
  });

  /* ─────────────── table of contents: follows the scroll, keeps the URL in step ─────────────── */
  if ('IntersectionObserver' in window) {
    $all('.toc').forEach(function (toc) {
      var links = $all('a[data-sec]', toc);
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var link = links.filter(function (l) { return l.getAttribute('data-sec') === en.target.id; })[0];
          if (!link) return;
          links.forEach(function (l) { l.classList.toggle('on', l === link); });
          var href = link.getAttribute('href');
          if (location.hash !== href && location.hash.indexOf(href.split('/').slice(0, 2).join('/')) === 0) {
            try { history.replaceState(null, '', href); } catch (err) { /* file:// in some browsers */ }
            markNav(href, href.split('/')[1]);
          }
        });
      }, { rootMargin: '-90px 0px -65% 0px' });
      links.forEach(function (l) { var el = document.getElementById(l.getAttribute('data-sec')); if (el) io.observe(el); });
    });
  }

  /* ═══════════════ live demo: drives the REAL published package ═══════════════ */
  var lib = null; // window.LithaCoffeeLoader once the package is there
  var libState = 'loading';
  var loader = null;
  var timers = [];
  var retryScenario = 'progress';
  var form = $('#pgForm');
  var logEl = $('#log');
  var t0 = Date.now();

  function isLib(l) { return !!(l && typeof l.createCoffeeLoader === 'function'); }
  function showLibStatus(ok, via) {
    libState = ok ? 'ready' : 'failed';
    $all('[data-cdn-status]').forEach(function (s) {
      s.classList.toggle('err', !ok);
      s.textContent = ok
        ? 'Package chargé : ' + D.PKG + '@' + D.VERSION + ' (via ' + via + ').'
        : 'Le package n’a pas pu être chargé depuis le CDN. Vérifiez votre connexion internet, puis rechargez la page.';
    });
  }
  // The <script> tag loads it from jsDelivr; if that failed, try unpkg once.
  if (isLib(window.LithaCoffeeLoader)) {
    lib = window.LithaCoffeeLoader;
    showLibStatus(true, 'jsDelivr');
  } else {
    var fallback = document.createElement('script');
    fallback.src = 'https://unpkg.com/' + D.PKG + '@' + D.VERSION + '/dist/coffee-loader.global.js';
    fallback.onload = function () {
      if (isLib(window.LithaCoffeeLoader)) { lib = window.LithaCoffeeLoader; showLibStatus(true, 'unpkg'); } else showLibStatus(false);
    };
    fallback.onerror = function () { showLibStatus(false); };
    document.head.appendChild(fallback);
  }

  function log(text, kind) {
    if (!logEl) return;
    var empty = $('.log-empty', logEl);
    if (empty) empty.remove();
    var line = document.createElement('div');
    var secs = ((Date.now() - t0) / 1000).toFixed(1).padStart(5, ' ');
    var t = document.createElement('span'); t.className = 't'; t.textContent = secs + 's  ';
    var m = document.createElement('span'); m.className = kind || ''; m.textContent = text;
    line.appendChild(t); line.appendChild(m);
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
  }
  var clearBtn = $('#logClear');
  if (clearBtn) clearBtn.addEventListener('click', function () { logEl.innerHTML = '<div class="log-empty">Journal vidé.</div>'; t0 = Date.now(); });

  function settings() {
    var f = form ? form.elements : null;
    function radio(name, def) { var el = form && form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : def; }
    var duration = f ? parseInt(f.duration.value, 10) : 1800;
    return {
      theme: radio('theme', 'forest'),
      size: radio('size', 'md'),
      locale: radio('locale', 'fr'),
      message: f && f.message.value.trim() ? f.message.value.trim() : undefined,
      duration: isFinite(duration) ? Math.min(10000, Math.max(0, duration)) : 1800,
      cancellable: f ? f.cancellable.checked : true,
      retry: f ? f.retry.checked : true,
      closeOnComplete: f ? f.closeOnComplete.checked : true,
      autoSuccess: f ? f.autoSuccess.checked : false,
    };
  }

  function clearTimers() { timers.forEach(function (id) { clearTimeout(id); clearInterval(id); }); timers = []; }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  function loaderOptions(forceCancel) {
    var s = settings();
    return {
      theme: s.theme,
      size: s.size,
      locale: s.locale,
      message: s.message,
      duration: s.duration,
      closeOnComplete: s.closeOnComplete,
      autoSuccess: s.autoSuccess,
      onComplete: function () { log('onComplete()  → le café est prêt ☕', 'ev'); },
      onError: function (err) { log('onError(' + (err && err.message ? '"' + err.message + '"' : '') + ')', 'er'); },
      onClose: function () { clearTimers(); log('onClose()  → fenêtre fermée', 'ev'); },
      onCancel: s.cancellable || forceCancel ? function () { clearTimers(); log('onCancel()  → vous arrêtez votre travail ici', 'ev'); } : undefined,
      onRetry: s.retry ? function () { log('onRetry()  → on relance', 'ev'); run(retryScenario); } : undefined,
    };
  }

  function ensureLoader(forceCancel) {
    if (!lib) {
      alert(libState === 'loading'
        ? 'Le package est encore en cours de chargement. Réessayez dans un instant.'
        : 'Le package n’a pas pu être chargé depuis le CDN. Vérifiez votre connexion, puis rechargez la page.');
      return null;
    }
    if (!loader) loader = lib.createCoffeeLoader(loaderOptions(forceCancel));
    else loader.update(loaderOptions(forceCancel));
    return loader;
  }

  /** Raises the progress from `from` to `to` in random steps, then calls `done`. */
  function ramp(L, from, to, ms, done) {
    var p = from, lastLogged = Math.floor(from / 25);
    var id = setInterval(function () {
      p = Math.min(to, p + 2 + Math.random() * 6);
      L.setProgress(Math.round(p));
      if (Math.floor(p / 25) > lastLogged) { lastLogged = Math.floor(p / 25); log('loader.setProgress(' + Math.round(p) + ')'); }
      if (p >= to) { clearInterval(id); if (done) done(); }
    }, ms);
    timers.push(id);
  }

  function run(name) {
    var L = ensureLoader(name === 'cancel');
    if (!L) return;
    clearTimers();
    if (name === 'cancel' && !settings().cancellable) log('(bouton Annuler activé pour ce scénario)');

    switch (name) {
      case 'hero':
      case 'progress':
        log('loader.start({ progress: 0 })');
        L.start({ progress: 0 });
        ramp(L, 0, 100, 140, function () { log('loader.succeed()'); L.succeed(); });
        break;

      case 'stall':
        log('loader.start({ progress: 0 })');
        L.start({ progress: 0 });
        ramp(L, 0, 45, 110, function () {
          log('… la progression stagne à 45 % : le filet s’affine');
          later(function () { ramp(L, 45, 100, 140, function () { log('loader.succeed()'); L.succeed(); }); }, 3200);
        });
        break;

      case 'indeterminate':
        log('loader.start()  → sans pourcentage');
        L.start();
        later(function () { log('loader.succeed()'); L.succeed(); }, 3600);
        break;

      case 'track':
        log('loader.track(fetch(…))');
        var request = new Promise(function (resolve) { later(function () { resolve({ commandes: 42 }); }, 2800); });
        L.track(request).then(function (v) { log('→ la promesse renvoie ' + JSON.stringify(v), 'ev'); }, function () {});
        break;

      case 'error':
        retryScenario = 'progress';
        log('loader.start({ progress: 0 })');
        L.start({ progress: 0 });
        ramp(L, 0, 55, 120, function () {
          log('loader.fail(new Error("Serveur indisponible (503)"))', 'er');
          L.fail(new Error('Serveur indisponible (503)'));
          if (!settings().retry) log('(cochez « Bouton Réessayer » pour voir onRetry)');
        });
        break;

      case 'cancel':
        log('loader.start({ progress: 0 })  → long export');
        L.start({ progress: 0, message: settings().locale === 'en' ? 'Exporting 12,000 rows…' : 'Export de 12 000 lignes…' });
        ramp(L, 0, 100, 420, function () { log('loader.succeed()'); L.succeed(); });
        break;
    }
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-try]');
    if (b) run(b.getAttribute('data-try'));
  });

  /* Live state chips on the demo page. */
  setInterval(function () {
    if (!loader || !$('.page[data-page="demo"].active')) return;
    var st = $('[data-st="status"]'), pr = $('[data-st="progress"]'), op = $('[data-st="isOpen"]');
    st.textContent = loader.status;
    pr.textContent = loader.progress === null ? 'null' : String(loader.progress);
    op.textContent = String(loader.isOpen);
  }, 200);

  /* Code written from the playground settings. */
  function playgroundCode() {
    var s = settings();
    var lines = ["import { createCoffeeLoader } from '" + D.PKG + "/vanilla';", ''];
    if (s.cancellable) lines.push('const controller = new AbortController();', '');
    lines.push('const loader = createCoffeeLoader({');
    if (s.theme !== 'forest') lines.push("  theme: '" + s.theme + "',");
    if (s.size !== 'md') lines.push("  size: '" + s.size + "',");
    if (s.locale !== 'fr') lines.push("  locale: '" + s.locale + "',");
    if (s.message) lines.push("  message: '" + s.message.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "',");
    if (s.duration !== 1800) lines.push('  duration: ' + s.duration + ',');
    if (!s.closeOnComplete) lines.push('  closeOnComplete: false,');
    if (s.autoSuccess) lines.push('  autoSuccess: true,');
    lines.push("  onComplete: () => console.log('café prêt'),");
    lines.push('  onError: (err) => console.error(err),');
    if (s.cancellable) lines.push('  onCancel: () => controller.abort(),');
    if (s.retry) lines.push('  onRetry: () => lancer(),');
    lines.push('});', '', 'async function lancer() {', '  loader.start({ progress: 0 });', '  try {',
      s.cancellable
        ? '    await monTravail({ signal: controller.signal, onProgress: (p) => loader.setProgress(p) });'
        : '    await monTravail({ onProgress: (p) => loader.setProgress(p) });',
      '    loader.succeed();', '  } catch (err) {', '    loader.fail(err);', '  }', '}');
    return lines.join('\n');
  }
  function refreshPlayground() {
    CODE.playground = playgroundCode();
    var el = $('[data-code="playground"]');
    if (el) renderCode(el);
    if (loader) loader.update(loaderOptions(false));
  }
  if (form) {
    form.addEventListener('change', refreshPlayground);
    form.addEventListener('input', function (e) { if (e.target.name === 'message') refreshPlayground(); });
  }
  CODE.playground = playgroundCode();

  /* ─────────────── start ─────────────── */
  $all('[data-code]').forEach(renderCode);
  $all('[data-install]').forEach(renderInstall);
  $all('.cmd[data-cmd], .cmd[data-cmd-text]').forEach(function (el) { if (!el.innerHTML) renderCmd(el); });
  setPm(currentPm);
  route();
})();
