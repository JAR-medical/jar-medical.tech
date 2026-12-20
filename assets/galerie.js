/* ==========================================================================
   Fotokarussell (05 · Meilensteine) — Endlosband.

   - Die Fotos laufen gleichmaessig von rechts nach links und beginnen am
     Ende nahtlos von vorn: die Reihe ist zweimal da, die zweite Haelfte ist
     fuer Vorleser verborgen.
   - Beim Zeigen mit der Maus wird das Band langsamer, haelt aber nicht an.
   - Anhalten nur ueber den Pause-Knopf (WCAG 2.2.2), ausserhalb des Bildes
     und in verborgenen Tabs (requestAnimationFrame ruht dort ohnehin).
   - Pfeile und Pfeiltasten springen um ein Foto, Ziehen verschiebt das Band.
   - Reduzierte Bewegung: kein Gleiten; das Band springt alle 6 s ein Foto
     weiter, ohne Animation.
   ========================================================================== */
(function () {
  'use strict';
  /* Text in der gewaehlten Sprache (assets/sprache.js). */
  function T(s) { return window.JAR_SPRACHE ? window.JAR_SPRACHE.t(s) : s; }
  var root = document.querySelector('.galerie');
  if (!root) return;
  var fenster = root.querySelector('.galerie__fenster');
  var spur = root.querySelector('.galerie__spur');
  var nr = root.querySelector('[data-galerie-nr]');
  var leiste = root.querySelector('.galerie__leiste');
  var pauseBtn = root.querySelector('[data-galerie="pause"]');
  if (!fenster || !spur) return;
  var original = Array.prototype.slice.call(spur.querySelectorAll('.galerie__dia'));
  var n = original.length;
  if (!n) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TEMPO = 42;          /* px pro Sekunde */
  var LANGSAM = 0.3;       /* Anteil des Tempos beim Zeigen */
  var SPRUNG_MS = 650;     /* Dauer eines Sprungs um ein Foto */
  var TAKT_RUHIG = 6000;   /* reduzierte Bewegung: Takt der Spruenge */

  /* Zweite Haelfte fuer die Endlosschleife */
  original.forEach(function (li) {
    var c = li.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    Array.prototype.forEach.call(c.querySelectorAll('img'), function (img) { img.alt = ''; });
    spur.appendChild(c);
  });
  var alle = spur.querySelectorAll('.galerie__dia');

  var satz = 0;            /* Breite einer Reihe inkl. Abstand */
  var lagen = [];          /* linke Kante jedes Fotos relativ zur Spur */
  function vermessen() {
    lagen = original.map(function (li) { return li.offsetLeft - original[0].offsetLeft; });
    satz = alle[n].offsetLeft - original[0].offsetLeft;
  }

  var pos = 0;             /* Versatz der Spur nach links, 0 <= pos < satz */
  var pausiert = false, zeigt = false, sichtbar = false;
  var sprung = null;       /* { von, nach, t0 } waehrend eines Sprungs */
  var zieht = null;        /* { x0, pos0, id } waehrend des Ziehens */
  var letzt = 0, raf = 0, ruhigTimer = 0;

  function norm(p) { return satz > 0 ? ((p % satz) + satz) % satz : 0; }
  function zeichne() {
    spur.style.transform = 'translate3d(' + (-pos).toFixed(2) + 'px,0,0)';
    anzeige();
  }

  /* Index des Fotos, das gerade an der linken Kante steht */
  function index() {
    var p = norm(pos) + 1, best = 0;
    for (var i = 0; i < n; i++) if (lagen[i] <= p) best = i;
    return best;
  }
  var letzterIndex = -1;
  function anzeige() {
    var i = index();
    if (i === letzterIndex) return;
    letzterIndex = i;
    if (nr) nr.textContent = String(i + 1).padStart(2, '0');
    if (leiste) leiste.style.setProperty('--g', ((i + 1) / n).toFixed(3));
  }

  function springe(richtung) {
    var i = index();
    var p = norm(pos);
    var ziel;
    if (richtung > 0) {
      ziel = i + 1 < n ? lagen[i + 1] : satz;
    } else {
      /* Steht das Foto schon fast an der Kante, eins weiter zurueck */
      ziel = p - lagen[i] > 24 ? lagen[i] : (i > 0 ? lagen[i - 1] : lagen[n - 1] - satz);
    }
    pos = p;
    if (reduce.matches) { pos = norm(ziel); sprung = null; zeichne(); return; }
    sprung = { von: p, nach: ziel, t0: performance.now() };
    starte();
  }

  function schritt(t) {
    raf = 0;
    var dt = Math.min(0.1, (t - (letzt || t)) / 1000);
    letzt = t;
    if (sprung) {
      var k = Math.min(1, (t - sprung.t0) / SPRUNG_MS);
      var e = 1 - Math.pow(1 - k, 3);
      pos = sprung.von + (sprung.nach - sprung.von) * e;
      if (k >= 1) { pos = norm(sprung.nach); sprung = null; }
    } else if (!zieht && !pausiert && !reduce.matches) {
      pos = norm(pos + TEMPO * (zeigt ? LANGSAM : 1) * dt);
    }
    zeichne();
    if (laeuftWeiter()) raf = requestAnimationFrame(schritt);
  }
  function laeuftWeiter() {
    if (!sichtbar) return false;
    if (sprung || zieht) return true;
    return !pausiert && !reduce.matches;
  }
  function starte() {
    if (!raf && laeuftWeiter()) { letzt = 0; raf = requestAnimationFrame(schritt); }
  }

  /* Reduzierte Bewegung: im Takt springen, solange nicht pausiert */
  function planeRuhig() {
    clearInterval(ruhigTimer);
    if (reduce.matches && !pausiert && sichtbar) {
      ruhigTimer = setInterval(function () { springe(1); }, TAKT_RUHIG);
    }
  }

  /* ---- Bedienung --------------------------------------------------------- */
  root.querySelector('[data-galerie="weiter"]').addEventListener('click', function () { springe(1); });
  root.querySelector('[data-galerie="zurueck"]').addEventListener('click', function () { springe(-1); });
  if (pauseBtn) pauseBtn.addEventListener('click', function () {
    pausiert = !pausiert;
    pauseBtn.setAttribute('aria-pressed', String(pausiert));
    pauseBtn.setAttribute('aria-label', T(pausiert ? 'Karussell fortsetzen' : 'Karussell anhalten'));
    root.classList.toggle('is-pausiert', pausiert);
    planeRuhig();
    starte();
  });
  fenster.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); springe(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); springe(-1); }
  });
  fenster.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') zeigt = true; });
  fenster.addEventListener('pointerleave', function () { zeigt = false; });

  /* Ziehen mit Maus, Stift oder Finger; senkrechtes Scrollen bleibt frei
     (touch-action: pan-y im CSS). */
  fenster.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    sprung = null;
    zieht = { x0: e.clientX, pos0: pos, id: e.pointerId, bewegt: false };
    starte();
  });
  fenster.addEventListener('pointermove', function (e) {
    if (!zieht || e.pointerId !== zieht.id) return;
    var dx = e.clientX - zieht.x0;
    if (!zieht.bewegt && Math.abs(dx) > 4) {
      zieht.bewegt = true;
      try { fenster.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      root.classList.add('is-ziehen');
    }
    if (zieht.bewegt) { pos = norm(zieht.pos0 - dx); zeichne(); }
  });
  function loslassen(e) {
    if (!zieht || (e && e.pointerId !== zieht.id)) return;
    zieht = null;
    root.classList.remove('is-ziehen');
    starte();
  }
  fenster.addEventListener('pointerup', loslassen);
  fenster.addEventListener('pointercancel', loslassen);
  fenster.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* ---- Sichtbarkeit, Groesse, Bewegungswunsch --------------------------- */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        sichtbar = e.isIntersecting;
        if (sichtbar) {
          /* Alle Bilder laden, sobald das Band naht: sonst laufen leere
             Flaechen ins Bild, weil die Kopien weit rechts liegen. */
          Array.prototype.forEach.call(spur.querySelectorAll('img'), function (img) { img.loading = 'eager'; });
          starte();
        }
        planeRuhig();
      });
    }, { rootMargin: '200px 0px' }).observe(fenster);
  } else { sichtbar = true; }

  var rz = 0;
  function neu() {
    var anteil = satz ? norm(pos) / satz : 0;
    vermessen();
    pos = anteil * satz;
    letzterIndex = -1;
    zeichne();
  }
  window.addEventListener('resize', function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(neu); }, { passive: true });
  /* Bildbreiten stehen erst nach dem Laden fest */
  Array.prototype.forEach.call(spur.querySelectorAll('img'), function (img) {
    if (!img.complete) img.addEventListener('load', function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(neu); });
  });
  if (reduce.addEventListener) reduce.addEventListener('change', function () { planeRuhig(); starte(); });

  root.classList.add('is-live');
  vermessen();
  zeichne();
  planeRuhig();
  starte();
})();
