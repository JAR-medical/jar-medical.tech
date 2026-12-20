/* ==========================================================================
   Sprache: Deutsch und Englisch auf allen Seiten mit Kopfleiste.

   Wird synchron im <head> geladen, damit niemand kurz die falsche Sprache
   sieht. Deutsch steht im HTML. Die englische Fassung steht am Ende jeder
   Seite in einem Woerterbuch:

     <script>window.JAR_WOERTER_EN = { 'Deutscher Text': 'English text', ... };</script>

   Uebersetzt wird nach dem deutschen Text. Aendert jemand den deutschen Text,
   fehlt dafuer die Uebersetzung und die Stelle bleibt deutsch; der Test
   tests/e2e/sprache.spec.mjs meldet das. Ein Wert darf HTML enthalten, wenn
   der deutsche Absatz selbst Auszeichnung wie <b> oder <a> traegt.

   Welche Sprache?
     1. ?lang=de oder ?lang=en in der Adresse (wird als Wahl gespeichert),
     2. die Wahl im Menue (localStorage jar.sprache; eine Wahl von frueher auf
        /info/ unter jar.info.language zaehlt auch). Nicht jar.lang: das haben
        die alten Rechtsseiten bei jedem Besuch von selbst geschrieben, es ist
        also keine Wahl.
     3. das Land: Besucher aus Deutschland, Oesterreich, der Schweiz und
        Liechtenstein bekommen Deutsch, alle anderen Englisch. Das Land kommt
        von Cloudflare unter /cdn-cgi/trace (gleiche Herkunft, keine Ortung,
        kein Cookie). Das Ergebnis wird sechs Stunden gemerkt.
     4. Gibt es kein Land (lokale Vorschau, offline), die Browsersprache.

   Seiten mit eigenem Uebersetzer (Rechtsseiten, Kundenportal, /info/) holen
   sich die Sprache mit JAR_SPRACHE.bereit(function (lang) { ... }).
   Skripte, die selbst Text schreiben, nehmen JAR_SPRACHE.t('Deutscher Text').
   ========================================================================== */
(function () {
  'use strict';

  var STORE = 'jar.sprache';
  var INFO_STORE = 'jar.info.language';
  var AUTO = 'jar.lang.auto';
  var AUTO_TTL = 6 * 60 * 60 * 1000;
  var DEUTSCHSPRACHIG = /^(DE|AT|CH|LI)$/;
  var WARTEN = 'jar-sprache-warten';
  var root = document.documentElement;

  /* Bis die Sprache feststeht, bleibt die Seite unsichtbar. Faellt das
     Skript danach aus, zeigt die Animation sie nach 1,5 s trotzdem. */
  var style = document.createElement('style');
  style.textContent = 'html.' + WARTEN + ' body{opacity:0;animation:jar-sprache-zeigen 0s 1.5s forwards}' +
    '@keyframes jar-sprache-zeigen{to{opacity:1}}';
  document.head.appendChild(style);

  var callbacks = [];
  var decided = false;
  var applied = false;
  var domReady = document.readyState !== 'loading';
  var dict = null;

  function norm(s) {
    return String(s).replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim();
  }

  function words() {
    if (dict) return dict;
    dict = Object.create(null);
    var src = window.JAR_WOERTER_EN || {};
    for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) dict[norm(k)] = src[k];
    return dict;
  }

  var api = window.JAR_SPRACHE = {
    lang: null,
    fehlend: [],
    /* Text fuer Skripte: deutsch rein, in der gewaehlten Sprache raus. */
    t: function (de) {
      if (api.lang !== 'en') return de;
      var v = words()[norm(de)];
      if (v == null) { api.fehlend.push(norm(de)); return de; }
      return v;
    },
    /* Wahl aus dem Menue: merken und die Seite in der Sprache neu laden. */
    set: function (lang) {
      if (lang !== 'de' && lang !== 'en') return;
      save(STORE, lang);
      save(INFO_STORE, lang);
      save('jar.lang', lang); /* fuer Seiten, die noch alt im Browser-Cache liegen */
      /* ?lang= in der Adresse wuerde die neue Wahl gleich wieder ueberstimmen. */
      var url = location.href;
      try { var u = new URL(url); u.searchParams.delete('lang'); url = u.href; } catch (e) { /* alt */ }
      if (lang === api.lang && url === location.href) return;
      if (url !== location.href) location.replace(url); else location.reload();
    },
    bereit: function (fn) {
      if (applied) fn(api.lang); else callbacks.push(fn);
    },
    /* Fuer Pflege und Tests: alle deutschen Texte der Seite, die das
       Woerterbuch braucht (nur sinnvoll, solange die Seite deutsch ist). */
    texte: function (mitHtml) {
      var items = [];
      collect(document.body, items);
      var keys = [norm(document.title)];
      var desc = document.querySelector('meta[name="description"]');
      if (desc) keys.push(norm(desc.getAttribute('content')));
      var html = {};
      items.forEach(function (it) {
        keys.push(it.key);
        if (it.html && it.el.firstElementChild) html[it.key] = norm(it.el.innerHTML);
      });
      keys = keys.filter(function (k, i) { return k && keys.indexOf(k) === i; });
      return mitHtml ? keys.map(function (k) { return html[k] ? [k, html[k]] : k; }) : keys;
    }
  };

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* privater Modus */ }
  }
  function load(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function valid(l) { return l === 'de' || l === 'en' ? l : null; }

  function fromUrl() {
    var m = /[?&]lang=(de|en)(?:&|$)/.exec(location.search);
    return m ? m[1] : null;
  }
  function cachedCountry() {
    try {
      var o = JSON.parse(load(AUTO));
      if (o && valid(o.lang) && Date.now() - o.t < AUTO_TTL) return o.lang;
    } catch (e) { /* nichts gemerkt */ }
    return null;
  }
  function browserLanguage() {
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || 'de';
    return /^de\b/i.test(l) ? 'de' : 'en';
  }

  function decide(lang) {
    if (decided) return;
    decided = true;
    api.lang = lang;
    if (lang === 'en') root.classList.add(WARTEN);
    finish();
  }

  function askCountry() {
    root.classList.add(WARTEN);
    var guess = browserLanguage();
    var timer = setTimeout(function () { decide(guess); }, 1200);
    function done(lang, sure) {
      clearTimeout(timer);
      if (sure) save(AUTO, JSON.stringify({ lang: lang, t: Date.now() }));
      decide(lang);
    }
    if (!window.fetch || location.protocol === 'file:') { done(guess, false); return; }
    fetch('/cdn-cgi/trace', { credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (text) {
        var m = /^loc=([A-Z]{2})\s*$/m.exec(text);
        if (m) done(DEUTSCHSPRACHIG.test(m[1]) ? 'de' : 'en', true);
        else done(guess, false);
      }, function () { done(guess, false); });
  }

  /* ---- Uebersetzen ----------------------------------------------------- */
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, SVG: 1, svg: 1, CODE: 1, PRE: 1, TEXTAREA: 1, KBD: 1 };
  var INLINE = { A: 1, ABBR: 1, B: 1, BR: 1, CITE: 1, DFN: 1, EM: 1, I: 1, MARK: 1, Q: 1, S: 1, SMALL: 1,
    SPAN: 1, STRONG: 1, SUB: 1, SUP: 1, TIME: 1, U: 1, WBR: 1, BDI: 1 };
  var VERBATIM = { CODE: 1, KBD: 1 };
  var ATTRS =['alt', 'title', 'aria-label', 'placeholder', 'data-label'];
  var LETTER = /[A-Za-zÄÖÜäöüß]/;

  function skipped(el) {
    return SKIP[el.tagName] || el.getAttribute('translate') === 'no';
  }
  /* Auszeichnung, die zum Satz gehoert (<b>, <a>, <span class>), im
     Unterschied zu Bausteinen wie Pfeilen (aria-hidden) oder Grafiken.
     Elemente mit id oder data-* fassen Skripte an: die bleiben erhalten,
     uebersetzt wird dann Textstueck fuer Textstueck. */
  function hook(el) {
    if (el.id) return true;
    for (var i = 0; i < el.attributes.length; i++) if (el.attributes[i].name.indexOf('data-') === 0) return true;
    return false;
  }
  function partOfSentence(el) {
    /* <code> mitten im Satz: der Satz wird als Ganzes uebersetzt, der Code
       steht unveraendert im englischen Wert. */
    if (VERBATIM[el.tagName]) return !hook(el) && el.getAttribute('translate') !== 'no';
    if (!INLINE[el.tagName] || skipped(el) || hook(el) || el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('role')) return false;
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) if (!partOfSentence(c)) return false;
    return true;
  }

  function collect(el, out) {
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v && LETTER.test(v)) out.push({ el: el, attr: ATTRS[i], key: norm(v) });
    }
    if (skipped(el)) return;
    var text = false, sentence = true, n;
    for (n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { if (LETTER.test(n.nodeValue)) text = true; }
      else if (n.nodeType === 1 && !partOfSentence(n)) sentence = false;
    }
    if (text && sentence) {
      out.push({ el: el, html: true, key: norm(el.textContent) });
      return;
    }
    for (n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { if (LETTER.test(n.nodeValue)) out.push({ node: n, key: norm(n.nodeValue) }); }
      else if (n.nodeType === 1) collect(n, out);
    }
  }

  function translate() {
    var d = words();
    var misses = api.fehlend;
    /* Was Skripte schon mit t() uebersetzt haben, steht bereits englisch da. */
    var done = Object.create(null);
    for (var k in d) done[norm(String(d[k]).replace(/<[^>]*>/g, ''))] = 1;
    function tr(key) {
      var v = d[key];
      if (v == null && !done[key]) misses.push(key);
      return v;
    }
    var v = tr(norm(document.title));
    if (v != null) document.title = v;
    var desc = document.querySelector('meta[name="description"]');
    if (desc) { v = tr(norm(desc.getAttribute('content'))); if (v != null) desc.setAttribute('content', v); }

    var items = [];
    collect(document.body, items);
    items.forEach(function (it) {
      var val = tr(it.key);
      if (val == null) return;
      if (it.attr) it.el.setAttribute(it.attr, val);
      else if (it.html) it.el.innerHTML = val;
      else {
        var m = /^(\s*)[\s\S]*?(\s*)$/.exec(it.node.nodeValue);
        it.node.nodeValue = m[1] + val + m[2];
      }
    });
  }

  function finish() {
    if (!decided || !domReady || applied) return;
    applied = true;
    try {
      /* Seiten mit eigenem Uebersetzer haben kein Woerterbuch. */
      if (api.lang === 'en' && window.JAR_WOERTER_EN) translate();
    } catch (e) {
      if (window.console) console.error(e);
    }
    root.setAttribute('lang', api.lang);
    document.querySelectorAll('[data-sprache]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-sprache') === api.lang ? 'true' : 'false');
    });
    callbacks.splice(0).forEach(function (fn) {
      try { fn(api.lang); } catch (e) { if (window.console) console.error(e); }
    });
    root.classList.remove(WARTEN);
    try { document.dispatchEvent(new CustomEvent('jar:sprache', { detail: { lang: api.lang } })); } catch (e) { /* alt */ }
  }

  if (!domReady) {
    document.addEventListener('DOMContentLoaded', function () { domReady = true; finish(); });
  }

  /* Knoepfe im Menue: <button data-sprache="en">English</button> */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sprache]');
    if (!b) return;
    e.preventDefault();
    api.set(b.getAttribute('data-sprache'));
  });

  var chosen = valid(fromUrl());
  if (chosen) save(STORE, chosen);
  chosen = chosen || valid(load(STORE)) || valid(load(INFO_STORE)) || cachedCountry();
  if (chosen) decide(chosen); else askCountry();
})();
