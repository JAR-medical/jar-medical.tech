/* ==========================================================================
   Fotokarussell (05 · Meilensteine)
   - laeuft alle 4,5 s ein Foto weiter und springt am Ende an den Anfang
   - haelt an, solange gezeigt, fokussiert, gewischt wird oder es nicht zu
     sehen ist; ohne Bewegungswunsch laeuft es gar nicht von selbst
   - Knoepfe und Pfeiltasten steuern es; Wischen ist natives Scrollen
   ========================================================================== */
(function () {
  'use strict';
  var root = document.querySelector('.galerie');
  if (!root) return;
  var spur = root.querySelector('.galerie__spur');
  var dias = spur ? spur.querySelectorAll('.galerie__dia') : [];
  var nr = root.querySelector('[data-galerie-nr]');
  var leiste = root.querySelector('.galerie__leiste');
  if (!spur || !dias.length) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TAKT = 4500;
  var timer = null, sichtbar = false, gehalten = false, wischt = 0;

  function aktuellerIndex() {
    var links = spur.scrollLeft + parseFloat(getComputedStyle(spur).scrollPaddingLeft || 0);
    var best = 0, abstand = Infinity;
    Array.prototype.forEach.call(dias, function (d, i) {
      var a = Math.abs(d.offsetLeft - links);
      if (a < abstand) { abstand = a; best = i; }
    });
    return best;
  }
  function amEnde() { return spur.scrollLeft + spur.clientWidth >= spur.scrollWidth - 4; }

  function gehe(i) {
    var n = dias.length;
    i = ((i % n) + n) % n;
    var pad = parseFloat(getComputedStyle(spur).scrollPaddingLeft || 0);
    spur.scrollTo({ left: dias[i].offsetLeft - pad, behavior: reduce.matches ? 'auto' : 'smooth' });
  }
  function weiter() { gehe(amEnde() ? 0 : aktuellerIndex() + 1); }
  function zurueck() { gehe(aktuellerIndex() === 0 ? dias.length - 1 : aktuellerIndex() - 1); }

  function anzeige() {
    var i = aktuellerIndex();
    var p = amEnde() ? 1 : (i + 1) / dias.length;
    if (nr) nr.textContent = (amEnde() ? dias.length : i + 1).toString().padStart(2, '0');
    if (leiste) leiste.style.setProperty('--g', p.toFixed(3));
  }

  function plane() {
    clearTimeout(timer);
    if (reduce.matches || !sichtbar || gehalten || Date.now() - wischt < 6000) return;
    timer = setTimeout(function () { weiter(); plane(); }, TAKT);
  }

  root.querySelector('[data-galerie="weiter"]').addEventListener('click', function () { weiter(); wischt = Date.now(); plane(); });
  root.querySelector('[data-galerie="zurueck"]').addEventListener('click', function () { zurueck(); wischt = Date.now(); plane(); });
  spur.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); weiter(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); zurueck(); }
  });
  ['pointerenter', 'focusin'].forEach(function (t) { root.addEventListener(t, function () { gehalten = true; clearTimeout(timer); }); });
  ['pointerleave', 'focusout'].forEach(function (t) { root.addEventListener(t, function () { gehalten = false; plane(); }); });
  spur.addEventListener('touchstart', function () { wischt = Date.now(); clearTimeout(timer); }, { passive: true });
  spur.addEventListener('touchend', function () { plane(); }, { passive: true });

  var warte = false;
  spur.addEventListener('scroll', function () {
    if (warte) return; warte = true;
    requestAnimationFrame(function () { warte = false; anzeige(); });
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { sichtbar = e.isIntersecting; plane(); });
    }, { threshold: 0.4 }).observe(spur);
  } else { sichtbar = true; plane(); }
  if (reduce.addEventListener) reduce.addEventListener('change', plane);
  anzeige();
})();
