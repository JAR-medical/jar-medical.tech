/* ==========================================================================
   03 · Der Ablauf — Steuerung der Vollbild-Erzaehlung.

   Scrollweg -> Schritt (1..5). Jeder Schritt zeigt zuerst das ganze Bild,
   dann faehrt die Kamera auf den Ausschnitt, der zaehlt (Koordinaten als
   Anteile des Screenshots), und ein Rahmen markiert ihn. Manche Schritte
   haben einen zweiten Ausschnitt. Wechselt der Schritt, werden alle
   laufenden Zeitgeber verworfen; nichts kann haengen bleiben.

   Bildlage: Das 16:9-Bild deckt die Flaeche ab (Cover). Die Kamera zielt
   den Ausschnitt in den freien Teil der Flaeche, also neben den Textblock,
   und faehrt nie ueber den Bildrand hinaus.

   Szenen: Jeder Schritt hat ein eigenes Bild mit eigener Kamera. Beim
   Wechsel blendet die alte Szene in ihrer Einstellung aus und die neue in
   der Totalen ein; erst danach faehrt die Kamera, und der Rahmen erscheint,
   wenn sie angekommen ist. Eine ausgeblendete Szene springt unsichtbar in
   die Totale zurueck.

   Reduzierte Bewegung: gleiche Schritte, die Kamera springt ohne Fahrt.
   ========================================================================== */
(function () {
  'use strict';
  var sec = document.getElementById('neu-ablauf');
  if (!sec || !sec.classList.contains('ablauf')) return;

  var track = sec.querySelector('.ablauf__track');
  var buehne = sec.querySelector('.ablauf__buehne');
  var fenster = sec.querySelector('.ablauf__fenster');
  var tafel = sec.querySelector('.ablauf__tafel');
  var szenen = sec.querySelectorAll('.ablauf__szene');
  var bilder = sec.querySelectorAll('.ablauf__bild');
  var schritte = sec.querySelectorAll('.ablauf__schritt');
  var segs = sec.querySelectorAll('.ablauf__seg');
  var marks = {};
  Array.prototype.forEach.call(sec.querySelectorAll('[data-mark]'), function (m) {
    marks[m.getAttribute('data-mark')] = m;
  });
  var N = schritte.length;
  if (!track || !buehne || !fenster || !tafel || !N ||
      szenen.length !== N || bilder.length !== N || segs.length !== N) return;
  var cams = {};
  Array.prototype.forEach.call(szenen, function (sz) {
    cams[+sz.getAttribute('data-bild')] = sz.querySelector('.ablauf__cam');
  });
  for (var k = 1; k <= N; k++) if (!cams[k]) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var BILD = 16 / 9;

  /* Ablauf je Schritt: Folge von Ausschnitten. Jeder Eintrag: Rahmen-Name
     (data-mark) und Pause in ms, bevor die Kamera dorthin faehrt (gezaehlt
     ab Ende der Blende bzw. der vorigen Fahrt). */
  var FOLGE = {
    1: [{ mark: '1a', nach: 200 }],
    2: [{ mark: '2a', nach: 200 }],
    3: [{ mark: '3a', nach: 200 }, { mark: '3b', nach: 1800 }],
    4: [{ mark: '4a', nach: 200 }],
    5: [{ mark: '5a', nach: 200 }, { mark: '5b', nach: 2000 }]
  };
  var BLENDE = 700;   /* Szenenwechsel, wie .ablauf__szene in ablauf.css */
  var FAHRT = 1400;   /* Kamerafahrt, wie .ablauf__cam in ablauf.css */

  /* ---- Geometrie ------------------------------------------------------- */
  var geo = { W: 0, H: 0, bx: 0, by: 0, bw: 0, bh: 0, schmal: false };

  function messeFlaeche() {
    var schmal = window.innerWidth / window.innerHeight < 1.1 || window.innerWidth < 760;
    buehne.classList.toggle('is-schmal', schmal);
    var W = fenster.clientWidth, H = fenster.clientHeight;
    var bw, bh;
    if (W / H >= BILD) { bw = W; bh = W / BILD; } else { bh = H; bw = H * BILD; }
    geo = { W: W, H: H, bw: bw, bh: bh, bx: (W - bw) / 2, by: (H - bh) / 2, schmal: schmal };
    fenster.style.setProperty('--bx', geo.bx.toFixed(1) + 'px');
    fenster.style.setProperty('--by', geo.by.toFixed(1) + 'px');
    fenster.style.setProperty('--bw', geo.bw.toFixed(1) + 'px');
    fenster.style.setProperty('--bh', geo.bh.toFixed(1) + 'px');
  }

  /* Freier Teil der Flaeche, in den ein Ausschnitt gezielt wird. Auf breiten
     Schirmen liegt der Textblock unten links ueber dem Bild: der Ausschnitt
     kommt rechts daneben. Oben bleibt Platz fuer die Beschriftung. */
  function freieFlaeche() {
    var rand = 28, oben = 46;
    if (geo.schmal) return { x0: 8, y0: 30, x1: geo.W - 8, y1: geo.H - 8 };
    var f = fenster.getBoundingClientRect(), t = tafel.getBoundingClientRect();
    var links = Math.max(rand, t.right - f.left + rand);
    /* Ist rechts vom Textblock zu wenig Platz, ueber ihm zielen. */
    if (geo.W - links < geo.W * 0.42) {
      return { x0: rand, y0: oben, x1: geo.W - rand, y1: Math.max(oben + 120, t.top - f.top - rand) };
    }
    return { x0: links, y0: oben, x1: geo.W - rand, y1: geo.H - rand };
  }

  function setzeKamera(n, s, tx, ty) {
    var c = cams[n];
    c.style.setProperty('--s', s.toFixed(4));
    c.style.setProperty('--tx', tx.toFixed(1) + 'px');
    c.style.setProperty('--ty', ty.toFixed(1) + 'px');
  }

  /* Totale; sofort = ohne Fahrt (fuer unsichtbare Szenen). */
  function totale(n, sofort) {
    var c = cams[n];
    if (sofort) c.classList.add('is-sofort');
    setzeKamera(n, 1, 0, 0);
    if (sofort) { void c.offsetWidth; c.classList.remove('is-sofort'); }
  }

  /* Ausschnitt r = [x0, y0, x1, y1] (Anteile des Bildes) in die freie
     Flaeche zielen: Punkt p -> s*p + t. */
  function zieleAuf(n, r) {
    var fx0 = geo.bx + r[0] * geo.bw, fy0 = geo.by + r[1] * geo.bh;
    var fw = (r[2] - r[0]) * geo.bw, fh = (r[3] - r[1]) * geo.bh;
    var F = freieFlaeche();
    var Fw = F.x1 - F.x0, Fh = F.y1 - F.y0;
    var s = Math.min(Fw / fw, Fh / fh) * 0.92;
    s = Math.max(1, Math.min(geo.schmal ? 2.2 : 2.6, s));
    var tx = (F.x0 + Fw / 2) - s * (fx0 + fw / 2);
    var ty = (F.y0 + Fh / 2) - s * (fy0 + fh / 2);
    /* Das vergroesserte Bild muss die Flaeche weiter ganz bedecken. */
    tx = Math.min(-s * geo.bx, Math.max(geo.W - s * (geo.bx + geo.bw), tx));
    ty = Math.min(-s * geo.by, Math.max(geo.H - s * (geo.by + geo.bh), ty));
    setzeKamera(n, s, tx, ty);
  }

  function rahmenVon(name) {
    var m = marks[name];
    if (!m) return null;
    var st = m.style;
    return [st.getPropertyValue('--x0'), st.getPropertyValue('--y0'),
            st.getPropertyValue('--x1'), st.getPropertyValue('--y1')].map(parseFloat);
  }

  /* ---- Zeitgeber, die beim Schrittwechsel verworfen werden --------------- */
  var uhr = [];
  function allesStop() { uhr.forEach(clearTimeout); uhr = []; }
  function spaeter(fn, ms) { uhr.push(setTimeout(fn, ms)); }

  /* Rahmen einer Szene setzen; name = null nimmt alle Rahmen der Szene weg. */
  function markiere(n, name) {
    Object.keys(marks).forEach(function (k) {
      if (k.charAt(0) === String(n)) marks[k].classList.toggle('is-on', k === name);
    });
  }

  var aktiv = 0, beat = -1;
  function zeigeBeat(n, i, sofort) {
    var f = FOLGE[n][i];
    beat = i;
    var r = rahmenVon(f.mark);
    markiere(n, null);
    if (r) zieleAuf(n, r);
    /* Der Rahmen erscheint, wenn die Kamera fast angekommen ist. */
    if (sofort) markiere(n, f.mark);
    else spaeter(function () { markiere(n, f.mark); }, FAHRT - 250);
  }

  function spieleSchritt(n) {
    allesStop();
    markiere(n, null);
    var folge = FOLGE[n] || [];
    if (reduce.matches) {
      /* Ohne Fahrt: gleich der erste Ausschnitt, die weiteren nach Zeit. */
      if (folge.length) zeigeBeat(n, 0, true);
      var t0 = 0;
      folge.slice(1).forEach(function (f, j) {
        t0 += f.nach + 600;
        spaeter(function () { zeigeBeat(n, j + 1, true); }, t0);
      });
      return;
    }
    totale(n);
    beat = -1;
    /* Erste Fahrt erst nach der Blende; jede weitere, wenn die vorige samt
       Rahmen steht. */
    var t = BLENDE;
    folge.forEach(function (f, i) {
      t += f.nach + (i ? FAHRT : 0);
      spaeter(function () { zeigeBeat(n, i); }, t);
    });
  }

  /* Ausgeblendete Szenen nach der Blende unsichtbar zuruecksetzen. */
  var aufraeumen = 0;
  function raeumeAuf() {
    clearTimeout(aufraeumen);
    aufraeumen = setTimeout(function () {
      for (var k = 1; k <= N; k++) {
        if (k === aktiv) continue;
        markiere(k, null);
        totale(k, true);
      }
    }, BLENDE + 50);
  }

  function setzeSchritt(n) {
    if (n === aktiv) return;
    var vorher = aktiv;
    aktiv = n;
    Array.prototype.forEach.call(szenen, function (sz) {
      sz.classList.toggle('is-on', +sz.getAttribute('data-bild') === n);
    });
    if (vorher) raeumeAuf();
    Array.prototype.forEach.call(schritte, function (li) {
      li.classList.toggle('is-here', +li.getAttribute('data-schritt') === n);
    });
    Array.prototype.forEach.call(segs, function (b) {
      var i = +b.getAttribute('data-seg');
      b.classList.toggle('is-here', i === n);
      if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    spieleSchritt(n);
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
    Array.prototype.forEach.call(segs, function (b) {
      var i = +b.getAttribute('data-seg');
      var lokal = Math.min(1, Math.max(0, roh - (i - 1)));
      b.style.setProperty('--sp', lokal.toFixed(3));
    });
    /* Die Buehne ist im Bild: dann laeuft der Schritt, sonst bleibt Schritt 1. */
    if (r.top > window.innerHeight * 0.5) { if (aktiv !== 1) setzeSchritt(1); return; }
    setzeSchritt(n);
  }
  function anfordern() { if (!wartet) { wartet = true; requestAnimationFrame(messen); } }

  /* Klick auf ein Segment: an den Anfang dieses Schritts scrollen */
  Array.prototype.forEach.call(segs, function (b) {
    b.addEventListener('click', function () {
      var i = +b.getAttribute('data-seg');
      var r = track.getBoundingClientRect();
      var weg = r.height - window.innerHeight;
      var y = window.scrollY + r.top + weg * ((i - 1) / N) + 4;
      window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
    });
  });

  function neuVermessen() {
    messeFlaeche();
    /* Kamera an die neue Flaeche anpassen, ohne die Folge neu zu starten. */
    for (var k = 1; k <= N; k++) if (k !== aktiv) totale(k, true);
    if (aktiv && beat >= 0) zeigeBeat(aktiv, beat, true); else if (aktiv) totale(aktiv, true);
  }

  /* Szene neu starten, wenn die Buehne wieder ins Bild kommt */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) { allesStop(); return; }
        if (aktiv) spieleSchritt(aktiv);
      });
    }, { threshold: 0.4 }).observe(fenster);

    /* Bilder vorladen, wenn der Abschnitt naht (loading=lazy reicht nicht,
       weil vier Bilder unsichtbar gestapelt sind). */
    new IntersectionObserver(function (es, obs) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        Array.prototype.forEach.call(bilder, function (img) { img.loading = 'eager'; });
        obs.disconnect();
      });
    }, { rootMargin: '800px 0px' }).observe(sec);
  }

  sec.classList.add('is-live');
  messeFlaeche();
  window.addEventListener('scroll', anfordern, { passive: true });
  var rz = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(function () { neuVermessen(); messen(); });
  }, { passive: true });
  messen();
})();
