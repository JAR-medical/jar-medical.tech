/* ==========================================================================
   03 · Der Ablauf — Steuerung der Scroll-Erzaehlung.

   Scrollweg -> Schritt (1..4). Jeder Schritt spielt eine kurze Choreografie
   ab: Kamerafahrten auf Bildausschnitte (Koordinaten als Anteile des
   Screenshots), Markierungen, Einblendungen, Tippen. Wechselt der Schritt,
   werden alle laufenden Zeitgeber verworfen; nichts kann haengen bleiben.

   Reduzierte Bewegung: gleiche Schritte, aber ohne Fahrten und ohne
   Tippen — der Endzustand steht sofort da.
   ========================================================================== */
(function () {
  'use strict';
  var sec = document.getElementById('neu-ablauf');
  if (!sec || !sec.classList.contains('ablauf')) return;

  var track = sec.querySelector('.ablauf__track');
  var cam = sec.querySelector('.ablauf__cam');
  var view = sec.querySelector('.ablauf__view');
  var shots = sec.querySelectorAll('.ablauf__shot');
  var marks = {};
  Array.prototype.forEach.call(sec.querySelectorAll('[data-mark]'), function (m) { marks[m.getAttribute('data-mark')] = m; });
  var ovs = {};
  Array.prototype.forEach.call(sec.querySelectorAll('[data-ov]'), function (o) { ovs[o.getAttribute('data-ov')] = o; });
  var steps = sec.querySelectorAll('.ablauf__step');
  var zeiger = sec.querySelector('[data-zeiger]');
  var quelle = sec.querySelector('[data-ablauf-quelle]');
  var src = sec.querySelector('[data-ablauf-src]');
  var fort = sec.querySelector('.ablauf__fort');
  var sayEl = sec.querySelector('[data-typ]');
  var jsonEl = sec.querySelector('[data-typ-json]');
  if (!track || !cam || !view || shots.length !== 4 || steps.length !== 4) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var N = 4;

  /* Bildausschnitte (x0, y0, x1, y1) als Anteile des Screenshots. */
  var FOKUS = {
    voll:      [0, 0, 1, 1],
    sprache:   [0.30, 0.52, 0.80, 0.98],
    karte:     [0.38, 0.10, 1.00, 0.62],
    vorschlag: [0.48, 0.03, 0.99, 0.64],
    knopf:     [0.40, 0.36, 0.80, 0.72],
    drohne:    [0.00, 0.00, 0.665, 0.667],
    lagekarte: [0.62, 0.30, 1.00, 0.70]
  };

  var TEXT = {
    1: { quelle: 'AR-Brille · Sichter', src: 'Übung mit den Johannitern, 16.11.2026 · Sicht des Sichters · Overlay rekonstruiert' },
    2: { quelle: 'AR-Brille · Patientenkarte', src: 'Übung mit den Johannitern, 16.11.2026 · Patientin 1, SK II · Overlay rekonstruiert' },
    3: { quelle: 'Dashboard · Einsatzleitung', src: 'Dashboard der Einsatzleitung während der Übung, 16.11.2026' },
    4: { quelle: 'Drohne · Lagekarte', src: 'Drohne mit KI-Erkennung, Bodycam und Lagekarte · Übung, 16.11.2026' }
  };

  var JSON_ZEILEN = [
    ['{', ''],
    ['  "patient": ', '"P1",'],
    ['  "sk": ', '"II",', 'sk'],
    ['  "a": ', '"frei",'],
    ['  "b": ', '"Atemnot, sehr schwer Luft",'],
    ['  "c": ', '"Puls regelmäßig, gut tastbar",'],
    ['  "d": ', '"orientiert"'],
    ['}', '']
  ];

  /* ---- Kamera ---------------------------------------------------------- */
  function kamera(name) {
    var r = FOKUS[name] || FOKUS.voll;
    var w = r[2] - r[0], h = r[3] - r[1];
    var s = Math.min(1 / w, 1 / h);
    s = Math.max(1, Math.min(2.6, s));
    var cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
    var tx = 0.5 - cx * s, ty = 0.5 - cy * s;
    /* Nie ueber den Bildrand hinaus fahren */
    tx = Math.min(0, Math.max(1 - s, tx));
    ty = Math.min(0, Math.max(1 - s, ty));
    cam.style.setProperty('--cam-s', s.toFixed(4));
    cam.style.setProperty('--cam-x', tx.toFixed(4));
    cam.style.setProperty('--cam-y', ty.toFixed(4));
    return { s: s, tx: tx, ty: ty };
  }
  /* Bildpunkt (Anteile) -> Bildschirmpunkt (Anteile der Ansicht) */
  function aufAnsicht(k, x, y) { return [x * k.s + k.tx, y * k.s + k.ty]; }

  /* ---- Zeitgeber, die beim Schrittwechsel verworfen werden --------------- */
  var uhr = [];
  function spaeter(ms, fn) {
    if (reduce.matches) { fn(); return; }
    uhr.push(setTimeout(fn, ms));
  }
  function allesStop() { uhr.forEach(clearTimeout); uhr = []; }

  function markiere(name) {
    Object.keys(marks).forEach(function (k) { marks[k].classList.toggle('is-on', k === name); });
  }
  function zeige(name, an) { if (ovs[name]) ovs[name].classList.toggle('is-on', !!an); }
  function alleAus() {
    Object.keys(ovs).forEach(function (k) { zeige(k, false); });
    markiere(null);
    zeiger.classList.remove('is-on', 'is-click');
  }

  /* Tippen: Text Zeichen fuer Zeichen, mit Cursor */
  function tippe(el, text, start, tempo) {
    el.textContent = '';
    if (reduce.matches) { el.textContent = text; return; }
    var caret = document.createElement('span');
    caret.className = 'ablauf__caret';
    spaeter(start, function () {
      el.appendChild(caret);
      var i = 0;
      (function weiter() {
        if (i >= text.length) { uhr.push(setTimeout(function () { caret.remove(); }, 900)); return; }
        caret.insertAdjacentText('beforebegin', text.charAt(i++));
        uhr.push(setTimeout(weiter, tempo + Math.random() * tempo * 0.8));
      })();
    });
  }

  function tippeJson(start) {
    jsonEl.innerHTML = '';
    var zeilen = JSON_ZEILEN.map(function (z) {
      var line = document.createElement('span');
      line.style.display = 'block';
      var k = document.createElement('span'); k.className = 'k'; k.textContent = z[0];
      var v = document.createElement('span'); v.className = z[2] === 'sk' ? 'sk' : 'v'; v.textContent = z[1];
      line.appendChild(k); line.appendChild(v);
      return line;
    });
    if (reduce.matches) { zeilen.forEach(function (l) { jsonEl.appendChild(l); }); return; }
    zeilen.forEach(function (l, i) {
      spaeter(start + i * 330, function () { jsonEl.appendChild(l); });
    });
  }

  /* ---- Choreografien ---------------------------------------------------- */
  var SZENEN = {
    1: function () {
      kamera('voll');
      zeige('hoer', true);
      tippe(sayEl, sayEl.getAttribute('data-typ'), 900, 55);
      spaeter(650, function () { kamera('sprache'); markiere('sprache'); });
    },
    2: function () {
      kamera('voll');
      spaeter(500, function () { kamera('karte'); markiere('karte'); });
      spaeter(1100, function () { zeige('json', true); });
      tippeJson(1300);
    },
    3: function () {
      kamera('voll');
      spaeter(450, function () { kamera('vorschlag'); markiere('vorschlag'); });
      spaeter(2500, function () {
        var k = kamera('knopf');
        markiere('knopf');
        /* Zeiger von unten rechts auf den Knopf "Uebernehmen" */
        var ziel = aufAnsicht(k, 0.542, 0.574);
        var vw = view.clientWidth, vh = view.clientHeight;
        zeiger.style.setProperty('--zx', (vw * 0.86) + 'px');
        zeiger.style.setProperty('--zy', (vh * 0.92) + 'px');
        zeiger.classList.add('is-on');
        uhr.push(setTimeout(function () {
          zeiger.style.setProperty('--zx', (vw * ziel[0] - 3) + 'px');
          zeiger.style.setProperty('--zy', (vh * ziel[1] - 2) + 'px');
        }, reduce.matches ? 0 : 1350));
        uhr.push(setTimeout(function () { zeiger.classList.add('is-click'); }, reduce.matches ? 0 : 2550));
        uhr.push(setTimeout(function () { zeige('ok', true); }, reduce.matches ? 0 : 2750));
      });
    },
    4: function () {
      kamera('voll');
      spaeter(450, function () { kamera('drohne'); markiere('drohne'); });
      spaeter(1200, function () { zeige('zahl', true); });
      spaeter(3300, function () { kamera('lagekarte'); markiere('lagekarte'); });
      spaeter(5600, function () { kamera('voll'); markiere(null); });
    }
  };

  var aktiv = 0;
  function setzeSchritt(n) {
    if (n === aktiv) return;
    aktiv = n;
    allesStop();
    alleAus();
    Array.prototype.forEach.call(shots, function (img) {
      img.classList.toggle('is-on', +img.getAttribute('data-shot') === n);
    });
    Array.prototype.forEach.call(steps, function (li) {
      var i = +li.getAttribute('data-step');
      li.classList.toggle('is-here', i === n);
      li.classList.toggle('is-done', i < n);
    });
    quelle.textContent = TEXT[n].quelle;
    src.textContent = TEXT[n].src;
    SZENEN[n]();
  }

  /* ---- Scroll -> Schritt ------------------------------------------------ */
  var wartet = false;
  function messen() {
    wartet = false;
    var r = track.getBoundingClientRect();
    var weg = r.height - window.innerHeight;
    var p = weg > 0 ? Math.min(1, Math.max(0, -r.top / weg)) : 0;
    var roh = p * N;
    var n = Math.min(N, Math.floor(roh) + 1);
    fort.style.setProperty('--p', p.toFixed(4));
    Array.prototype.forEach.call(steps, function (li) {
      var i = +li.getAttribute('data-step');
      var lokal = Math.min(1, Math.max(0, roh - (i - 1)));
      li.style.setProperty('--sp', lokal.toFixed(3));
    });
    /* Erst wenn die Buehne steht, laeuft die Szene: vorher bleibt Schritt 1. */
    if (r.top > window.innerHeight * 0.6) { if (aktiv !== 1) setzeSchritt(1); return; }
    setzeSchritt(n);
  }
  function anfordern() { if (!wartet) { wartet = true; requestAnimationFrame(messen); } }

  /* Klick auf einen Schritt: an dessen Anfang scrollen */
  Array.prototype.forEach.call(steps, function (li) {
    li.querySelector('.ablauf__btn').addEventListener('click', function () {
      var i = +li.getAttribute('data-step');
      var r = track.getBoundingClientRect();
      var weg = r.height - window.innerHeight;
      var y = window.scrollY + r.top + weg * ((i - 1) / N) + 2;
      window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
    });
  });

  /* Szene neu starten, wenn die Buehne wieder ins Bild kommt */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) { allesStop(); return; }
        if (aktiv) { var m = aktiv; aktiv = 0; setzeSchritt(m); }
      });
    }, { threshold: 0.35 }).observe(view);
  }

  sec.classList.add('is-live');
  window.addEventListener('scroll', anfordern, { passive: true });
  window.addEventListener('resize', anfordern, { passive: true });
  /* Bilder erst laden, wenn der Abschnitt naht (loading=lazy reicht nicht,
     weil drei Bilder unsichtbar gestapelt sind) */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es, obs) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        Array.prototype.forEach.call(shots, function (img) { img.loading = 'eager'; });
        obs.disconnect();
      });
    }, { rootMargin: '600px 0px' }).observe(sec);
  }
  messen();
})();
