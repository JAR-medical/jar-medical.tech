/* ==========================================================================
   03 · Der Ablauf — Steuerung der Vollbild-Erzaehlung.

   Scrollweg -> Schritt (1..5). Schritte 1-2 spielen bei der Einsatzkraft
   (Teil A), 3-5 in der Einsatzleitung (Teil B). Eine feste Perspektivleiste
   ueber dem Bild trennt beide Teile klar voneinander und erlaubt den direkten
   Sprung zwischen A und B.

   Jeder Schritt zeigt eine kurze Aufnahme ueberwiegend in voller Breite;
   nach ihrer eigenen Spielzeit (video.currentTime) erscheinen schlichte
   Rahmen, und nur kurz faehrt die Kamera behutsam naeher heran. Endet die
   Aufnahme, haelt sie kurz das Schlussbild und beginnt dann von vorn.

   Szenenwechsel: die vorige voll deckende Szene (.is-prev) bleibt unter der
   neuen (.is-on) stehen, bis die Blende abgeschlossen ist — auch bei
   schnellem Scrollen blitzt nie dunkler Hintergrund durch. Beim Wechsel von
   A nach B steht kurz eine Tafel ueber der Buehne.

   Laden: Aufnahmen bekommen ihre Quelle erst, wenn der Abschnitt naht; ab
   800 physischen Pixeln Breite die 1920er HD-Fassung.

   Reduzierte Bewegung: kein Autoplay (Pause-Knopf startet), keine Fahrt.
   ========================================================================== */
(function () {
  'use strict';
  var sec = document.getElementById('neu-ablauf');
  if (!sec || !sec.classList.contains('ablauf')) return;

  var track = sec.querySelector('.ablauf__track');
  var buehne = sec.querySelector('.ablauf__buehne');
  var fenster = sec.querySelector('.ablauf__fenster');
  var tafel = sec.querySelector('.ablauf__tafel');
  var wechsel = sec.querySelector('.ablauf__wechsel');
  var pauseBtn = sec.querySelector('.ablauf__pause');
  var szenen = sec.querySelectorAll('.ablauf__szene');
  var schritte = sec.querySelectorAll('.ablauf__schritt');
  var segs = sec.querySelectorAll('.ablauf__seg');
  var gruppen = sec.querySelectorAll('.ablauf__gruppe');
  var orte = sec.querySelectorAll('.ablauf__ort');
  var N = schritte.length;
  if (!track || !buehne || !fenster || !tafel || !wechsel || !pauseBtn || !N ||
      szenen.length !== N || segs.length !== N) return;

  var S = {};   /* n -> { el, cam, box, video, teil } */
  Array.prototype.forEach.call(szenen, function (sz) {
    var n = +sz.getAttribute('data-bild');
    var box = sz.querySelector('.ablauf__box');
    var video = sz.querySelector('video');
    var poster = video && video.getAttribute('poster');
    if (box && poster) box.style.backgroundImage = 'url("' + poster + '")';
    S[n] = { el: sz, cam: sz.querySelector('.ablauf__cam'), box: box, video: video,
             teil: sz.getAttribute('data-teil') };
  });
  for (var k = 1; k <= N; k++) if (!S[k] || !S[k].cam || !S[k].video) return;
  var marks = {};
  Array.prototype.forEach.call(sec.querySelectorAll('[data-mark]'), function (m) {
    marks[m.getAttribute('data-mark')] = m;
  });

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var BILD = 16 / 9;
  var BLENDE = 650;   /* Szenenwechsel, wie .ablauf__szene.is-on in ablauf.css */
  var FAHRT = 1500;   /* Kamerafahrt, wie .ablauf__cam in ablauf.css */
  var TAFEL = 1150;   /* Wechseltafel A -> B */

  /* Ablauf je Schritt in Millisekunden der Aufnahme, exakt auf die Ereignisse
     in den Clips abgestimmt: ab "at" gilt der Rahmen "mark" (null = keiner);
     "zoom" ist die sanfte Hoechstvergroesserung, 0 = volle Sicht (1x). */
  var FOLGE = {
    1: [{ at: 0, mark: null, zoom: 0 }, { at: 5000, mark: '1a', zoom: 0 },
        { at: 7400, mark: '1b', zoom: 1.45 }, { at: 10200, mark: '1b', zoom: 0 }],
    2: [{ at: 0, mark: null, zoom: 0 }, { at: 2000, mark: '2a', zoom: 0 },
        { at: 4200, mark: '2a', zoom: 1.38 }, { at: 7400, mark: '2a', zoom: 0 },
        { at: 13100, mark: '2b', zoom: 0 }],
    3: [{ at: 0, mark: null, zoom: 0 }, { at: 1400, mark: '3c', zoom: 0 },
        { at: 4800, mark: '3a', zoom: 0 }, { at: 8600, mark: '3b', zoom: 1.5 },
        { at: 11800, mark: '3b', zoom: 0 }],
    4: [{ at: 0, mark: null, zoom: 0 }, { at: 1400, mark: '4a', zoom: 0 },
        { at: 4200, mark: '4a', zoom: 1.4 }, { at: 7800, mark: '4b', zoom: 0 }],
    5: [{ at: 0, mark: null, zoom: 0 }, { at: 1400, mark: '5a', zoom: 0 },
        { at: 7600, mark: '5b', zoom: 0 }]
  };

  /* ---- Geometrie ------------------------------------------------------- */
  var geo = { W: 0, H: 0, bx: 0, by: 0, bw: 0, bh: 0, schmal: false };

  function messeFlaeche() {
    var schmal = window.innerWidth / window.innerHeight < 1.1 || window.innerWidth < 760;
    buehne.classList.toggle('is-schmal', schmal);
    var W = fenster.clientWidth, H = fenster.clientHeight;
    if (!W || !H) return;
    var bw, bh;
    if (W / H >= BILD) { bw = W; bh = W / BILD; } else { bh = H; bw = H * BILD; }
    /* 2 px Sicherheitszugabe fangen Subpixel-Rundungen und Browser-Zoom ab,
       damit an keinem Rand je ein dunkler Spalt entsteht. */
    bw = Math.ceil(bw) + 2; bh = Math.ceil(bh) + 2;
    geo = { W: W, H: H, bw: bw, bh: bh, bx: Math.floor((W - bw) / 2), by: Math.floor((H - bh) / 2), schmal: schmal };
    fenster.style.setProperty('--bx', geo.bx + 'px');
    fenster.style.setProperty('--by', geo.by + 'px');
    fenster.style.setProperty('--bw', geo.bw + 'px');
    fenster.style.setProperty('--bh', geo.bh + 'px');
  }

  /* Freier Teil der Flaeche fuer sanfte Nahaufnahmen (rechts vom Textblock). */
  function freieFlaeche() {
    var rand = 24;
    if (geo.schmal) return { x0: 8, y0: 10, x1: geo.W - 8, y1: geo.H - 8 };
    var f = fenster.getBoundingClientRect(), t = tafel.getBoundingClientRect();
    var links = Math.max(rand, t.right - f.left + rand);
    if (geo.W - links < geo.W * 0.42) {
      return { x0: rand, y0: rand, x1: geo.W - rand, y1: Math.max(rand + 120, t.top - f.top - rand) };
    }
    return { x0: links, y0: rand, x1: geo.W - rand, y1: geo.H - rand };
  }

  function setzeKamera(n, s, tx, ty) {
    var c = S[n].cam;
    c.style.setProperty('--s', s.toFixed(4));
    c.style.setProperty('--tx', tx.toFixed(1) + 'px');
    c.style.setProperty('--ty', ty.toFixed(1) + 'px');
  }

  /* Totale (1x); sofort = ohne Fahrt (fuer unsichtbare Szenen und Spruenge). */
  function totale(n, sofort) {
    var c = S[n].cam;
    if (sofort) c.classList.add('is-sofort');
    setzeKamera(n, 1, 0, 0);
    if (sofort) { void c.offsetWidth; c.classList.remove('is-sofort'); }
  }

  /* In der Totalen (s = 1, kein Zoom) nur dann minimal schwenken, wenn der
     Rahmen wegen Cover-Beschnitt an einem Rand aus dem Fenster ragen wuerde. */
  function panInTotale(n, r, name, sofort) {
    var tx = 0, ty = 0;
    if (r && (geo.bx < -1 || geo.by < -1)) {
      var x0 = geo.bx + r[0] * geo.bw, x1 = geo.bx + r[2] * geo.bw;
      var y0 = geo.by + r[1] * geo.bh, y1 = geo.by + r[3] * geo.bh;
      var unten = name && marks[name] && marks[name].classList.contains('ablauf__mark--unten');
      var pad = 10, padTop = unten ? 6 : 28, padBot = unten ? 28 : 6;
      if (x0 < pad) tx = pad - x0;
      else if (x1 > geo.W - pad) tx = (geo.W - pad) - x1;
      if (y0 < padTop) ty = padTop - y0;
      else if (y1 > geo.H - padBot) ty = (geo.H - padBot) - y1;
      /* Nie ueber den Bildrand hinaus verschieben. */
      tx = Math.min(-geo.bx, Math.max(geo.W - (geo.bx + geo.bw), tx));
      ty = Math.min(-geo.by, Math.max(geo.H - (geo.by + geo.bh), ty));
    }
    var c = S[n].cam;
    if (sofort) c.classList.add('is-sofort');
    setzeKamera(n, 1, tx, ty);
    if (sofort) { void c.offsetWidth; c.classList.remove('is-sofort'); }
  }

  /* Ausschnitt r = [x0, y0, x1, y1] (Anteile der Aufnahme) in die freie
     Flaeche zielen, hoechstens um smax vergroessert: Punkt p -> s*p + t. */
  function zieleAuf(n, r, smax, sofort) {
    var fx0 = geo.bx + r[0] * geo.bw, fy0 = geo.by + r[1] * geo.bh;
    var fw = (r[2] - r[0]) * geo.bw, fh = (r[3] - r[1]) * geo.bh;
    var F = freieFlaeche();
    var Fw = F.x1 - F.x0, Fh = F.y1 - F.y0;
    var s = Math.min(Fw / fw, Fh / fh) * 0.9;
    s = Math.max(1, Math.min(smax, s));
    var tx = (F.x0 + Fw / 2) - s * (fx0 + fw / 2);
    var ty = (F.y0 + Fh / 2) - s * (fy0 + fh / 2);
    /* Die vergroesserte Aufnahme muss die Flaeche weiter ganz bedecken. */
    tx = Math.min(-s * geo.bx, Math.max(geo.W - s * (geo.bx + geo.bw), tx));
    ty = Math.min(-s * geo.by, Math.max(geo.H - s * (geo.by + geo.bh), ty));
    var c = S[n].cam;
    if (sofort) c.classList.add('is-sofort');
    setzeKamera(n, s, tx, ty);
    if (sofort) { void c.offsetWidth; c.classList.remove('is-sofort'); }
  }

  function rahmenVon(name) {
    var m = marks[name];
    if (!m) return null;
    var st = m.style;
    return [st.getPropertyValue('--x0'), st.getPropertyValue('--y0'),
            st.getPropertyValue('--x1'), st.getPropertyValue('--y1')].map(parseFloat);
  }

  /* Rahmen einer Szene setzen; name = null nimmt alle Rahmen der Szene weg. */
  function markiere(n, name) {
    Object.keys(marks).forEach(function (k) {
      if (k.charAt(0) === String(n)) marks[k].classList.toggle('is-on', k === name);
    });
  }

  /* ---- Aufnahmen laden und abspielen ------------------------------------ */
  var nah = false;
  function quelleFuer(v) {
    var breit = fenster.clientWidth * (window.devicePixelRatio || 1) > 800;
    return v.getAttribute(breit ? 'data-hd' : 'data-sd');
  }
  function lade(n) {
    if (!nah || !S[n]) return;
    var v = S[n].video, src = quelleFuer(v);
    if (src && v.getAttribute('src') !== src) {
      v.setAttribute('src', src);
      v.preload = 'auto';
      v.load();
    }
  }
  function spiele(n) {
    if (pausiert || !S[n]) return;
    nah = true;
    lade(n);
    var v = S[n].video;
    if (!v.getAttribute('src')) return;
    var p = v.play();
    if (p && p.catch) p.catch(function () { /* Autoplay verweigert: Standbild bleibt */ });
  }
  function halteAn(n) { if (S[n]) S[n].video.pause(); }

  /* ---- Takt: Rahmen und Kamera folgen der Zeit der Aufnahme --------------- */
  var aktiv = 0, beat = -1, start = 0, pausiert = false, sichtbar = false;
  var markUhr = 0, startUhr = 0, loopUhr = 0;
  function stopMarkUhr() { clearTimeout(markUhr); markUhr = 0; }
  function stopAblaufUhren() {
    stopMarkUhr();
    clearTimeout(startUhr); startUhr = 0;
    clearTimeout(loopUhr); loopUhr = 0;
  }

  function zeigeBeat(n, i, sofort) {
    var b = FOLGE[n][i], vorher = FOLGE[n][beat] || { zoom: 0 };
    beat = i;
    stopMarkUhr();
    var r = b.mark ? rahmenVon(b.mark) : null;
    var faehrt = !sofort && !reduce.matches && (b.zoom || vorher.zoom);
    if (b.zoom && r) zieleAuf(n, r, b.zoom, sofort || reduce.matches);
    else panInTotale(n, r, b.mark, sofort || reduce.matches);
    /* Wechselt der Rahmen waehrend einer Zoom-Fahrt, erscheint er kurz vor
       Ankunft; bleibt er gleich oder ohne Zoom, erscheint er sofort. */
    var gleich = b.mark && marks[b.mark] && marks[b.mark].classList.contains('is-on');
    if (!faehrt || gleich) markiere(n, b.mark);
    else {
      markiere(n, null);
      markUhr = setTimeout(function () { if (n === aktiv) markiere(n, b.mark); }, FAHRT - 300);
    }
  }

  /* Zeit der aktuellen Aufnahme in ms; solange sie noch laedt, die Uhr. */
  function zeit(n) {
    var v = S[n].video;
    if (v.readyState >= 2 && !isNaN(v.currentTime)) return v.currentTime * 1000;
    return (pausiert || startUhr) ? 0 : Math.max(0, performance.now() - start);
  }
  var takt = 0;
  function tick() {
    takt = 0;
    if (!aktiv || !sichtbar) return;
    if (!startUhr && !loopUhr) {
      var f = FOLGE[aktiv], t = zeit(aktiv), i = 0;
      for (var j = 0; j < f.length; j++) if (t >= f[j].at) i = j;
      if (i !== beat) zeigeBeat(aktiv, i, false);
    }
    takt = requestAnimationFrame(tick);
  }
  function laufen() { if (!takt) takt = requestAnimationFrame(tick); }

  function spieleSchritt(n, ab) {
    stopAblaufUhren();
    markiere(n, null);
    beat = -1;
    var v = S[n].video;
    if (v.readyState >= 1 && v.currentTime > 0.05) {
      try { v.currentTime = 0; } catch (e) { /* noch nicht suchbar */ }
    }
    totale(n, true);
    if (reduce.matches || pausiert) {
      start = performance.now();
      zeigeBeat(n, Math.min(1, FOLGE[n].length - 1), true);
      return;
    }
    if (ab) {
      startUhr = setTimeout(function () {
        startUhr = 0;
        if (n !== aktiv || pausiert || !sichtbar) return;
        start = performance.now();
        spiele(n);
      }, ab);
    } else {
      start = performance.now();
      spiele(n);
    }
    laufen();
  }

  /* Endet eine Aufnahme, haelt sie das Schlussbild (z. B. SK II) kurz an,
     zieht zurueck in die Totale und beginnt dann sauber von vorn. */
  Object.keys(S).forEach(function (n) {
    n = +n;
    S[n].video.addEventListener('ended', function () {
      if (n !== aktiv || pausiert) return;
      var v = S[n].video;
      clearTimeout(loopUhr);
      loopUhr = setTimeout(function () {
        loopUhr = 0;
        if (n !== aktiv || pausiert || !sichtbar) return;
        markiere(n, null);
        totale(n, false);
        beat = -1;
        v.currentTime = 0;
        start = performance.now();
        spiele(n);
      }, 1100);
    });
  });

  /* ---- Szenenwechsel mit sicherer Unterlage (.is-prev) ------------------ */
  var deckend = 0, blendeFertig = true, aufraeumen = 0;
  function raeumeAuf(ziel) {
    clearTimeout(aufraeumen);
    aufraeumen = setTimeout(function () {
      deckend = ziel;
      blendeFertig = true;
      for (var k = 1; k <= N; k++) {
        S[k].el.classList.remove('is-prev');
        if (k === aktiv) continue;
        halteAn(k); markiere(k, null); totale(k, true);
      }
    }, BLENDE + 60);
  }

  var tafelUhr = 0;
  function zeigeTafel() {
    clearTimeout(tafelUhr);
    wechsel.classList.add('is-on');
    tafelUhr = setTimeout(function () { wechsel.classList.remove('is-on'); }, TAFEL);
  }

  function setzeSchritt(n) {
    if (n === aktiv) return;
    var vorher = aktiv;
    aktiv = n;
    var teil = S[n].teil, teilVorher = vorher ? S[vorher].teil : teil;

    /* Unterlage waehlen: bleibt waehrend der gesamten Blende bei opacity 1. */
    if (vorher) {
      markiere(vorher, null);
      if (blendeFertig) deckend = vorher;
      blendeFertig = false;
    } else {
      deckend = n;
      blendeFertig = true;
    }
    Array.prototype.forEach.call(szenen, function (sz) {
      var id = +sz.getAttribute('data-bild');
      sz.classList.toggle('is-prev', vorher !== 0 && id === deckend && id !== n);
      sz.classList.toggle('is-on', id === n);
    });

    Array.prototype.forEach.call(schritte, function (li) {
      li.classList.toggle('is-here', +li.getAttribute('data-schritt') === n);
    });
    Array.prototype.forEach.call(segs, function (b) {
      var i = +b.getAttribute('data-seg');
      b.classList.toggle('is-here', i === n);
      if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    Array.prototype.forEach.call(gruppen, function (g) { g.classList.toggle('is-here', g.getAttribute('data-teil') === teil); });
    Array.prototype.forEach.call(orte, function (o) {
      var ist = o.getAttribute('data-teil') === teil;
      o.classList.toggle('is-on', ist);
      if (ist) o.setAttribute('aria-current', 'true'); else o.removeAttribute('aria-current');
    });

    lade(n);
    if (n < N) lade(n + 1);
    if (n > 1) lade(n - 1);

    var wechselt = vorher && teilVorher === 'a' && teil === 'b' && sichtbar;
    if (wechselt) zeigeTafel(); else { clearTimeout(tafelUhr); wechsel.classList.remove('is-on'); }
    if (vorher) raeumeAuf(n);
    spieleSchritt(n, wechselt ? TAFEL - 250 : 0);
  }

  /* ---- Pause ------------------------------------------------------------ */
  function setzePause(p) {
    pausiert = p;
    sec.classList.toggle('is-pausiert', p);
    pauseBtn.setAttribute('aria-label', p ? 'Aufnahmen abspielen' : 'Aufnahmen anhalten');
    if (!aktiv) return;
    if (p) {
      stopAblaufUhren();
      halteAn(aktiv);
    } else {
      spiele(aktiv);
      laufen();
    }
  }
  pauseBtn.addEventListener('click', function () { setzePause(!pausiert); });

  /* ---- Scroll -> Schritt & direkte Sprungziele -------------------------- */
  function springeZuSchritt(i) {
    var r = track.getBoundingClientRect();
    var weg = r.height - window.innerHeight;
    var y = window.scrollY + r.top + weg * ((i - 1) / N) + 4;
    window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
  }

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
    if (r.top > window.innerHeight * 0.5) { if (aktiv !== 1) setzeSchritt(1); return; }
    setzeSchritt(n);
  }
  function anfordern() { if (!wartet) { wartet = true; requestAnimationFrame(messen); } }

  Array.prototype.forEach.call(segs, function (b) {
    b.addEventListener('click', function () { springeZuSchritt(+b.getAttribute('data-seg')); });
  });
  Array.prototype.forEach.call(orte, function (o) {
    o.addEventListener('click', function () { springeZuSchritt(+o.getAttribute('data-ziel')); });
  });

  function neuVermessen() {
    messeFlaeche();
    for (var k = 1; k <= N; k++) if (k !== aktiv) totale(k, true);
    if (aktiv && beat >= 0) zeigeBeat(aktiv, beat, true); else if (aktiv) totale(aktiv, true);
  }

  /* ---- Sichtbarkeit und Laden -------------------------------------------- */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        sichtbar = e.isIntersecting;
        if (!sichtbar) { stopAblaufUhren(); if (aktiv) halteAn(aktiv); return; }
        if (aktiv) spieleSchritt(aktiv);
      });
    }, { threshold: 0.4 }).observe(fenster);

    new IntersectionObserver(function (es, obs) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        nah = true;
        lade(aktiv || 1); lade((aktiv || 1) + 1);
        obs.disconnect();
      });
    }, { rootMargin: '900px 0px' }).observe(sec);
  } else {
    nah = true; sichtbar = true;
  }

  if (reduce.matches) setzePause(true);
  if (reduce.addEventListener) {
    reduce.addEventListener('change', function (e) { if (e.matches) setzePause(true); });
  }

  /* ---- Schritt fuer Schritt -------------------------------------------------
     Solange die Buehne steht, schaltet jede Scroll-Geste (Mausrad, Trackpad
     samt Nachlauf, Wischen, Pfeil-, Bild- und Leertaste) genau einen Schritt
     weiter. So rauscht niemand an den Aufnahmen vorbei. Vor Schritt 1 und nach
     Schritt 5 scrollt die Seite normal; eine Geste, die ausserhalb begann und
     in die Buehne hineinlaeuft, endet dort, statt Schritte zu ueberspringen.
     Programmatisches Scrollen (Anker, Segmente) bleibt unberuehrt. */
  var RUHE = 220;     /* ms ohne Radereignis: naechstes Ereignis ist eine neue Geste */
  var SPERRE = 900;   /* ms nach einem Schritt, in denen nichts weiterschaltet */
  var gesperrtBis = 0, letztesRad = 0, letzteStaerke = 0;
  var gesteVerbraucht = false, gesteDraussen = false, radSumme = 0;

  function lage() {
    var r = track.getBoundingClientRect();
    var weg = r.height - window.innerHeight;
    var top = window.scrollY + r.top, d = -r.top;
    var n = weg > 0 ? Math.min(N, Math.floor(Math.max(0, d) / weg * N) + 1) : 1;
    return { top: top, weg: weg, d: d, n: n };
  }
  function yVon(L, i) { return L.top + L.weg * ((i - 1) / N) + 4; }
  function inZone(L) { return L.weg > 0 && L.d >= -2 && L.d < L.weg - 2; }

  /* Einen Schritt weiter (+1) oder zurueck (-1); nach Schritt 5 hinaus. */
  function geh(richtung) {
    var L = lage();
    if (!inZone(L)) return false;
    var jetzt = performance.now();
    if (jetzt < gesperrtBis) return true;
    var ziel;
    if (richtung > 0) ziel = L.n < N ? yVon(L, L.n + 1) : L.top + L.weg + 2;
    else if (L.d > yVon(L, L.n) - L.top + 40) ziel = yVon(L, L.n);   /* mitten im Schritt: an seinen Anfang */
    else if (L.n > 1) ziel = yVon(L, L.n - 1);
    else return false;
    gesperrtBis = jetzt + SPERRE;
    window.scrollTo({ top: ziel, behavior: reduce.matches ? 'auto' : 'smooth' });
    return true;
  }
  /* Oberhalb von Schritt 1 nach oben: normal scrollen lassen. */
  function obenHinaus(L, richtung) { return richtung < 0 && L.n === 1 && L.d <= yVon(L, 1) - L.top + 40; }

  window.addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;                                   /* Pinch-Zoom */
    var dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
    if (Math.abs(dy) < Math.abs(e.deltaX)) return;           /* waagerecht */
    var jetzt = performance.now(), staerke = Math.abs(dy);
    /* Neue Geste: Pause im Ereignisstrom, oder ein neuer Schub mitten im
       abklingenden Trackpad-Nachlauf. */
    var neu = jetzt - letztesRad > RUHE ||
              (jetzt >= gesperrtBis && staerke > 12 && staerke > letzteStaerke * 1.8);
    letztesRad = jetzt; letzteStaerke = staerke;
    var L = lage();
    if (neu) { gesteVerbraucht = false; radSumme = 0; gesteDraussen = !inZone(L); }
    if (!inZone(L)) return;
    if (obenHinaus(L, dy < 0 ? -1 : 1) && !gesteDraussen) return;
    e.preventDefault();
    if (gesteDraussen || gesteVerbraucht) return;            /* hereingeflogen: hier anhalten */
    radSumme += dy;
    if (Math.abs(radSumme) < 30) return;
    if (geh(radSumme > 0 ? 1 : -1)) gesteVerbraucht = true;
  }, { passive: false });

  var touchY = null, touchVerbraucht = false;
  window.addEventListener('touchstart', function (e) {
    touchY = e.touches.length === 1 ? e.touches[0].clientY : null;
    touchVerbraucht = false;
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (touchY === null) return;
    var L = lage();
    if (!inZone(L)) return;
    var dy = touchY - e.touches[0].clientY;                  /* > 0: nach unten scrollen */
    if (obenHinaus(L, dy < 0 ? -1 : 1)) return;
    if (e.cancelable) e.preventDefault();
    if (!touchVerbraucht && Math.abs(dy) > 36 && geh(dy > 0 ? 1 : -1)) touchVerbraucht = true;
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === ' ' && t && /^(BUTTON|A)$/.test(t.tagName)) return;   /* Leertaste loest Knoepfe aus */
    var richtung = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key];
    if (!richtung) return;
    var L = lage();
    if (!inZone(L) || obenHinaus(L, richtung)) return;
    e.preventDefault();
    geh(richtung);
  });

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
