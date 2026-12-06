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

   Reduzierte Bewegung: gleiche Schritte, die Kamera springt ohne Fahrt.
   ========================================================================== */
(function () {
  'use strict';
  var sec = document.getElementById('neu-ablauf');
  if (!sec || !sec.classList.contains('ablauf')) return;

  var track = sec.querySelector('.ablauf__track');
  var buehne = sec.querySelector('.ablauf__buehne');
  var fenster = sec.querySelector('.ablauf__fenster');
  var cam = sec.querySelector('.ablauf__cam');
  var box = sec.querySelector('.ablauf__box');
  var tafel = sec.querySelector('.ablauf__tafel');
  var bilder = sec.querySelectorAll('.ablauf__bild');
  var schritte = sec.querySelectorAll('.ablauf__schritt');
  var segs = sec.querySelectorAll('.ablauf__seg');
  var marks = {};
  Array.prototype.forEach.call(sec.querySelectorAll('[data-mark]'), function (m) {
    marks[m.getAttribute('data-mark')] = m;
  });
  var N = schritte.length;
  if (!track || !buehne || !fenster || !cam || !box || !tafel || !N ||
      bilder.length !== N || segs.length !== N) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var BILD = 16 / 9;

  /* Ablauf je Schritt: Folge von Ausschnitten. Jeder Eintrag: Rahmen-Name
     (data-mark) und Verweildauer in ms, bevor der naechste kommt. */
  var FOLGE = {
    1: [{ mark: '1a', nach: 700 }],
    2: [{ mark: '2a', nach: 700 }],
    3: [{ mark: '3a', nach: 700 }, { mark: '3b', nach: 2600 }],
    4: [{ mark: '4a', nach: 700 }],
    5: [{ mark: '5a', nach: 700 }, { mark: '5b', nach: 3000 }]
  };

  /* ---- Geometrie ------------------------------------------------------- */
  var geo = { W: 0, H: 0, bx: 0, by: 0, bw: 0, bh: 0, schmal: false };

  function messeFlaeche() {
    var schmal = window.innerWidth / window.innerHeight < 1.1 || window.innerWidth < 760;
    buehne.classList.toggle('is-schmal', schmal);
    var W = fenster.clientWidth, H = fenster.clientHeight;
    var bw, bh;
    if (W / H >= BILD) { bw = W; bh = W / BILD; } else { bh = H; bw = H * BILD; }
    geo = { W: W, H: H, bw: bw, bh: bh, bx: (W - bw) / 2, by: (H - bh) / 2, schmal: schmal };
    box.style.setProperty('--bx', geo.bx.toFixed(1) + 'px');
    box.style.setProperty('--by', geo.by.toFixed(1) + 'px');
    box.style.setProperty('--bw', geo.bw.toFixed(1) + 'px');
    box.style.setProperty('--bh', geo.bh.toFixed(1) + 'px');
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

  function setzeKamera(s, tx, ty) {
    cam.style.setProperty('--s', s.toFixed(4));
    cam.style.setProperty('--tx', tx.toFixed(1) + 'px');
    cam.style.setProperty('--ty', ty.toFixed(1) + 'px');
  }

  function totale() { setzeKamera(1, 0, 0); }

  /* Ausschnitt r = [x0, y0, x1, y1] (Anteile des Bildes) in die freie
     Flaeche zielen: Punkt p -> s*p + t. */
  function zieleAuf(r) {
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
    setzeKamera(s, tx, ty);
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
  function markiere(name) {
    Object.keys(marks).forEach(function (k) { marks[k].classList.toggle('is-on', k === name); });
  }

  var aktiv = 0, beat = -1;
  function zeigeBeat(n, i) {
    var f = FOLGE[n][i];
    beat = i;
    var r = rahmenVon(f.mark);
    if (r) zieleAuf(r);
    markiere(f.mark);
  }

  function spieleSchritt(n) {
    allesStop();
    markiere(null);
    var folge = FOLGE[n] || [];
    if (reduce.matches) {
      /* Ohne Fahrt: gleich der erste Ausschnitt, die weiteren nach Zeit. */
      if (folge.length) zeigeBeat(n, 0);
      var t0 = 0;
      folge.slice(1).forEach(function (f, j) {
        t0 += f.nach + 600;
        uhr.push(setTimeout(function () { zeigeBeat(n, j + 1); }, t0));
      });
      return;
    }
    totale();
    beat = -1;
    var t = 0;
    folge.forEach(function (f, i) {
      t += f.nach;
      uhr.push(setTimeout(function () { zeigeBeat(n, i); }, t));
    });
  }

  function setzeSchritt(n) {
    if (n === aktiv) return;
    aktiv = n;
    Array.prototype.forEach.call(bilder, function (img) {
      img.classList.toggle('is-on', +img.getAttribute('data-bild') === n);
    });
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
    if (aktiv && beat >= 0) zeigeBeat(aktiv, beat); else totale();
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
