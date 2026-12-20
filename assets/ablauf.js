/* ==========================================================================
   03 · Ablauf — Steuerung.

   Buehne (breite Schirme, MODUS unten; setzt .is-buehne): der Abschnitt
   klebt unter der Kopfleiste, der Scrollweg durch .ablauf__track waehlt den
   Schritt (1..5). Links klappt der aktive Schritt seinen Text auf, rechts
   blendet seine Aufnahme ueber die vorige und beginnt von vorn. Die
   Schrittknoepfe springen direkt zu ihrem Schritt.

   Schmale oder niedrige Schirme: alles steht untereinander. Es spielt die
   Aufnahme, die gerade am weitesten im Bild ist, oder die angetippte; die
   Schrittknoepfe holen ihre Aufnahme ins Bild.

   In beiden Faellen folgen die Markierungen (.ablauf__mark) der Spielzeit der
   aktiven Aufnahme (FOLGE). Endet sie, haelt sie kurz das Schlussbild und
   beginnt von vorn. Der Knopf auf jedem Rahmen haelt die Aufnahmen an
   (WCAG 2.2.2) oder spielt sie wieder ab; ein Klick auf das Bild ebenso.

   Laden: Quellen (data-hd / data-sd) erst, wenn der Abschnitt naht — auf der
   Buehne fuer den aktiven Schritt und seine Nachbarn, untereinander fuer
   jede Aufnahme, die sich naehert. Ab 800 physischen Pixeln Rahmenbreite
   die 1920er HD-Fassung.

   Reduzierte Bewegung: kein Autoplay; Standbilder, bis jemand abspielt.
   ========================================================================== */
(function () {
  'use strict';
  /* Text in der gewaehlten Sprache (assets/sprache.js). */
  function T(s) { return window.JAR_SPRACHE ? window.JAR_SPRACHE.t(s) : s; }
  var sec = document.getElementById('neu-ablauf');
  if (!sec || !sec.classList.contains('ablauf')) return;

  var track = sec.querySelector('.ablauf__track');
  var buehneEl = sec.querySelector('.ablauf__buehne');
  var schrittEls = sec.querySelectorAll('.ablauf__schritt');
  var N = schrittEls.length;
  if (!track || !buehneEl || !N) return;

  var KOPF = 68;      /* feste Kopfleiste der Seite (.kopf in site.css), wie top in ablauf.css */
  var BLENDE = 500;   /* Ueberblendung, wie .ablauf__rahmen.is-on in ablauf.css */
  var HALT = 1100;    /* Schlussbild halten, bevor eine Aufnahme von vorn beginnt */
  var MODUS = window.matchMedia('(min-width: 1000px) and (min-height: 600px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* n -> { el, wahl, mehr, rahmen, box, video, pause } */
  var S = {};
  for (var i = 0; i < N; i++) {
    var el = schrittEls[i];
    var n = +el.getAttribute('data-schritt');
    var s = {
      el: el,
      wahl: el.querySelector('.ablauf__wahl'),
      mehr: el.querySelector('.ablauf__mehr-in'),
      rahmen: el.querySelector('.ablauf__rahmen'),
      box: el.querySelector('.ablauf__box'),
      video: el.querySelector('video'),
      pause: el.querySelector('.ablauf__pause')
    };
    if (!n || S[n] || !s.wahl || !s.mehr || !s.rahmen || !s.box || !s.video || !s.pause) return;
    var poster = s.video.getAttribute('poster');
    if (poster) s.box.style.backgroundImage = 'url("' + poster + '")';
    S[n] = s;
  }
  for (var k = 1; k <= N; k++) if (!S[k]) return;

  var marks = {};
  Array.prototype.forEach.call(sec.querySelectorAll('[data-mark]'), function (m) {
    marks[m.getAttribute('data-mark')] = m;
  });

  /* Markierungen je Schritt, auf die Ereignisse in den Clips abgestimmt:
     ab "at" Millisekunden Spielzeit gilt "mark" (null = keine). */
  var FOLGE = {
    1: [{ at: 0, mark: null }, { at: 5000, mark: '1a' }, { at: 7400, mark: '1b' }],
    2: [{ at: 0, mark: null }, { at: 2000, mark: '2a' }, { at: 13100, mark: '2b' }],
    3: [{ at: 0, mark: null }, { at: 1400, mark: '3c' }, { at: 4800, mark: '3a' }, { at: 8600, mark: '3b' }],
    4: [{ at: 0, mark: null }, { at: 1400, mark: '4a' }, { at: 7800, mark: '4b' }],
    5: [{ at: 0, mark: null }, { at: 1400, mark: '5a' }, { at: 7600, mark: '5b' }]
  };
  for (k = 1; k <= N; k++) if (!FOLGE[k]) FOLGE[k] = [{ at: 0, mark: null }];

  var buehne = false;   /* zweispaltige, klebende Darstellung aktiv */
  var klebt = KOPF;     /* top der klebenden Buehne in px (--buehne-top) */
  var aktiv = 0;        /* Schritt, dessen Aufnahme laeuft oder steht */
  var beat = -1;        /* aktueller Eintrag in FOLGE[aktiv] */
  var pausiert = false; /* vom Menschen angehalten oder reduzierte Bewegung */
  var nah = false;      /* Abschnitt in Ladenaehe */
  var sichtbar = false; /* Rahmen des aktiven Schritts ausreichend im Bild */
  var gewaehlt = 0;     /* untereinander: vom Menschen gestartete Aufnahme */

  /* ---- Markierungen ------------------------------------------------------ */
  function markiere(n, name) {
    Object.keys(marks).forEach(function (key) {
      if (key.charAt(0) === String(n)) marks[key].classList.toggle('is-on', key === name);
    });
  }
  function beatZu(n, t) {
    var f = FOLGE[n], b = 0;
    for (var j = 0; j < f.length; j++) if (t >= f[j].at) b = j;
    return b;
  }
  function zeigeBeat(n, b) { beat = b; markiere(n, FOLGE[n][b].mark); }

  /* Stehendes Bild: am Anfang (Standbild) die erste Markierung, damit klar
     ist, worauf es ankommt; sonst die zur Spielzeit passende. */
  function zeigeStand(n) {
    var v = S[n].video;
    var t = v.readyState >= 1 && !isNaN(v.currentTime) ? v.currentTime * 1000 : 0;
    zeigeBeat(n, Math.max(beatZu(n, t), Math.min(1, FOLGE[n].length - 1)));
  }

  /* ---- Laden und Abspielen ------------------------------------------------ */
  function quelleFuer(n) {
    var breite = S[n].rahmen.clientWidth || sec.clientWidth;
    return S[n].video.getAttribute(breite * (window.devicePixelRatio || 1) > 800 ? 'data-hd' : 'data-sd');
  }
  function lade(n) {
    if (!nah || !S[n]) return;
    var v = S[n].video, src = quelleFuer(n), jetzt = v.getAttribute('src');
    if (!src || jetzt === src) return;
    /* Eine geladene HD-Fassung bleibt; SD wird nur gegen HD getauscht. */
    if (jetzt && jetzt === v.getAttribute('data-hd')) return;
    v.setAttribute('src', src);
    v.preload = 'auto';
    v.load();
  }
  function spiele(n) {
    if (!S[n]) return;
    nah = true;
    lade(n);
    var v = S[n].video;
    if (!v.getAttribute('src')) return;
    var p = v.play();
    if (p && p.catch) p.catch(function () { /* Autoplay verweigert: Standbild bleibt */ });
  }
  function halteAn(n) {
    if (!S[n]) return;
    if (!S[n].video.paused) S[n].video.pause();
    setzeSpielt(n, false);
  }

  /* Zustand des Knopfs folgt der tatsaechlichen Wiedergabe. */
  function setzeSpielt(n, ja) {
    S[n].rahmen.classList.toggle('is-spielt', ja);
    S[n].pause.setAttribute('aria-label', T(ja ? 'Aufnahmen anhalten' : 'Aufnahmen abspielen'));
  }

  /* ---- Takt: Markierungen folgen der Spielzeit ---------------------------- */
  var takt = 0, loopUhr = 0;
  function tick() {
    takt = 0;
    if (!aktiv) return;
    var v = S[aktiv].video;
    if (v.paused || v.readyState < 2) return;   /* 'playing' startet den Takt neu */
    var b = beatZu(aktiv, v.currentTime * 1000);
    if (b !== beat) zeigeBeat(aktiv, b);
    takt = requestAnimationFrame(tick);
  }
  function laufen() { if (!takt) takt = requestAnimationFrame(tick); }
  function stopLoop() { clearTimeout(loopUhr); loopUhr = 0; }

  /* Schritt n zeigen: abspielen, wenn erlaubt und im Bild, sonst Standbild. */
  function starte(n, vonVorn, erzwingen) {
    stopLoop();
    var v = S[n].video;
    if (vonVorn && v.readyState >= 1 && v.currentTime > 0.05) {
      try { v.currentTime = 0; } catch (e) { /* noch nicht suchbar */ }
    }
    if (pausiert || (!sichtbar && !erzwingen)) { halteAn(n); zeigeStand(n); return; }
    if (vonVorn || beat < 0) { beat = -1; markiere(n, null); }
    spiele(n);
    laufen();
  }

  Object.keys(S).forEach(function (key) {
    var n = +key, v = S[n].video;
    v.addEventListener('playing', function () {
      if (n !== aktiv || pausiert) { v.pause(); return; }
      setzeSpielt(n, true);
      laufen();
    });
    v.addEventListener('pause', function () {
      /* Am Ende bleibt der Knopf auf "anhalten": die Aufnahme beginnt gleich von vorn. */
      if (!v.ended || n !== aktiv || pausiert) setzeSpielt(n, false);
    });
    v.addEventListener('ended', function () {
      if (n !== aktiv || pausiert) return;
      stopLoop();
      loopUhr = setTimeout(function () {
        loopUhr = 0;
        if (n !== aktiv || pausiert || !sichtbar) { setzeSpielt(n, false); return; }
        markiere(n, null);
        beat = -1;
        try { v.currentTime = 0; } catch (e) { /* noch nicht suchbar */ }
        spiele(n);
        laufen();
      }, HALT);
    });
  });

  /* ---- Schrittwechsel ------------------------------------------------------ */
  var deckend = 0, blendeFertig = true, aufraeumen = 0;

  function zeigeRahmen(n, vorher) {
    clearTimeout(aufraeumen);
    if (vorher && buehne) {
      if (blendeFertig) deckend = vorher;
      blendeFertig = false;
    } else {
      deckend = n;
      blendeFertig = true;
    }
    for (var k = 1; k <= N; k++) {
      S[k].rahmen.classList.toggle('is-prev', !blendeFertig && k === deckend && k !== n);
      S[k].rahmen.classList.toggle('is-on', k === n);
    }
    if (!blendeFertig) {
      aufraeumen = setTimeout(function () {
        blendeFertig = true;
        deckend = aktiv;
        for (var j = 1; j <= N; j++) S[j].rahmen.classList.remove('is-prev');
      }, BLENDE + 60);
    }
  }

  function setzeSchritt(n, erzwingen) {
    if (n === aktiv || !S[n]) return;
    var vorher = aktiv;
    aktiv = n;
    if (vorher) {
      stopLoop();
      halteAn(vorher);
      markiere(vorher, null);
      /* Reduzierte Bewegung: "Abspielen" gilt nur fuer die eine Aufnahme;
         der naechste Schritt zeigt wieder sein Standbild. */
      if (reduce.matches && !erzwingen) setzePause(true);
    }
    for (var k = 1; k <= N; k++) {
      S[k].el.classList.toggle('is-here', k === n);
      if (k === n) S[k].wahl.setAttribute('aria-current', 'step');
      else S[k].wahl.removeAttribute('aria-current');
    }
    zeigeRahmen(n, vorher);
    if (buehne) {
      lade(n);
      if (n < N) lade(n + 1);
      if (n > 1) lade(n - 1);
      sichtbar = anteil(n) >= 0.4;
    } else {
      sichtbar = anteil(n) >= 0.5;
    }
    beat = -1;
    /* Auf der Buehne beginnt jeder Schritt von vorn; untereinander laeuft
       eine Aufnahme dort weiter, wo sie stand. */
    starte(n, buehne, erzwingen);
  }

  /* ---- Anhalten / Abspielen ------------------------------------------------ */
  function setzePause(p) {
    pausiert = p;
    sec.classList.toggle('is-pausiert', p);
    if (!p) return;
    stopLoop();
    for (var k = 1; k <= N; k++) halteAn(k);
  }

  function umschalten(n) {
    if (S[n].rahmen.classList.contains('is-spielt')) { setzePause(true); return; }
    setzePause(false);
    if (!buehne) gewaehlt = n;
    if (n !== aktiv) { setzeSchritt(n, true); return; }
    starte(n, false, true);
  }

  Object.keys(S).forEach(function (key) {
    var n = +key;
    S[n].pause.addEventListener('click', function () { umschalten(n); });
    S[n].box.addEventListener('click', function () { umschalten(n); });
  });

  /* ---- Scrollweg -> Schritt (Buehne) und Sprungziele ----------------------- */
  var sprung = null;   /* { ziel, bis }: waehrend eines Sprungs keine Zwischenschritte */

  function wegInfo() {
    var r = track.getBoundingClientRect();
    return { top: r.top, weg: r.height - buehneEl.offsetHeight };
  }

  function messen() {
    wartet = false;
    if (!buehne) { pruefeSicht(); return; }
    var w = wegInfo();
    var p = w.weg > 0 ? Math.min(1, Math.max(0, (klebt - w.top) / w.weg)) : 0;
    var n = Math.min(N, Math.floor(p * N) + 1);
    if (sprung) {
      if (n === sprung.ziel || performance.now() > sprung.bis) sprung = null;
      else return;
    }
    setzeSchritt(n);
  }
  var wartet = false;
  function anfordern() { if (!wartet) { wartet = true; requestAnimationFrame(messen); } }

  function springe(n) {
    if (buehne) {
      var w = wegInfo();
      /* etwas hinter den Beginn des Schritts, damit leichtes Zurueckscrollen
         nicht sofort den vorigen zeigt */
      var y = window.scrollY + w.top - klebt + Math.max(0, w.weg) * ((n - 1 + 0.25) / N);
      var sanft = !reduce.matches;
      sprung = sanft ? { ziel: n, bis: performance.now() + 1500 } : null;
      setzeSchritt(n);
      window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: sanft ? 'smooth' : 'auto' });
    } else {
      S[n].rahmen.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'auto' : 'smooth' });
    }
  }
  Object.keys(S).forEach(function (key) {
    var n = +key;
    S[n].wahl.addEventListener('click', function () { springe(n); });
  });

  /* ---- Sichtbarkeit -------------------------------------------------------- */
  function setzeSichtbar(ja) {
    if (ja === sichtbar) return;
    sichtbar = ja;
    if (!aktiv) return;
    if (!ja) { stopLoop(); halteAn(aktiv); return; }
    starte(aktiv, false, false);
  }

  /* Sichtbarer Anteil eines Rahmens im Fenster (0..1). */
  function anteil(n) {
    var r = S[n].rahmen.getBoundingClientRect();
    if (!r.height) return 0;
    var ih = window.innerHeight || document.documentElement.clientHeight;
    return Math.max(0, Math.min(r.bottom, ih) - Math.max(r.top, 0)) / r.height;
  }

  function pruefeSicht() {
    if (!aktiv && buehne) return;
    if (buehne) { setzeSichtbar(anteil(aktiv) >= 0.4); return; }
    /* Untereinander: eine angetippte Aufnahme bleibt, solange sie zu einem
       Viertel im Bild ist. Sonst spielt von den mindestens halb sichtbaren
       die, deren Mitte der Fenstermitte am naechsten liegt. */
    if (gewaehlt && gewaehlt === aktiv && anteil(aktiv) >= 0.25) { setzeSichtbar(true); return; }
    gewaehlt = 0;
    var mitte = (window.innerHeight || document.documentElement.clientHeight) / 2;
    var best = 0, abstand = Infinity;
    for (var k = 1; k <= N; k++) {
      if (anteil(k) < 0.5) continue;
      var r = S[k].rahmen.getBoundingClientRect();
      var d = Math.abs(r.top + r.height / 2 - mitte);
      if (d < abstand) { best = k; abstand = d; }
    }
    if (best && best !== aktiv) { setzeSchritt(best); return; }
    setzeSichtbar(best !== 0 && best === aktiv);
  }

  /* Hoechster aufgeklappter Text: haelt die Liste beim Wechsel gleich hoch.
     Gemessen wird der Inhalt selbst (erstes bis letztes Kind samt Raendern),
     nicht die Huelle, die beim aktiven Schritt schon diese Mindesthoehe hat. */
  function messeText() {
    if (!buehne) { sec.style.removeProperty('--ablauf-mehr'); return; }
    var max = 0;
    for (var k = 1; k <= N; k++) {
      var a = S[k].mehr.firstElementChild, z = S[k].mehr.lastElementChild;
      if (!a || !z) continue;
      var h = z.getBoundingClientRect().bottom - a.getBoundingClientRect().top +
              (parseFloat(getComputedStyle(a).marginTop) || 0) +
              (parseFloat(getComputedStyle(z).marginBottom) || 0);
      max = Math.max(max, h);
    }
    if (max > 0) sec.style.setProperty('--ablauf-mehr', Math.ceil(max) + 'px');
  }

  /* Buehne mittig unter die Kopfleiste setzen (--buehne-top). */
  function setzeKlebehoehe() {
    var frei = window.innerHeight - KOPF;
    klebt = Math.round(KOPF + Math.max(0, (frei - buehneEl.offsetHeight) / 2));
    sec.style.setProperty('--buehne-top', klebt + 'px');
  }

  /* Buehne nur, wenn das Fenster breit und hoch genug ist und der Inhalt
     ganz hineinpasst; sonst alles untereinander. */
  var modus = null;
  function setzeModus() {
    var b = MODUS.matches;
    sec.classList.toggle('is-buehne', b);
    buehne = b;
    messeText();
    if (b && buehneEl.offsetHeight > window.innerHeight - KOPF - 16) {
      b = buehne = false;
      sec.classList.remove('is-buehne');
      messeText();
    }
    if (b) setzeKlebehoehe(); else sec.style.removeProperty('--buehne-top');
    if (b !== modus) {
      modus = b;
      sprung = null;
      if (aktiv) zeigeRahmen(aktiv, 0);
    }
    if (buehne) messen(); else pruefeSicht();
  }

  if ('IntersectionObserver' in window) {
    /* Anlass zum Nachsehen; gemessen wird in pruefeSicht() selbst. */
    var sicht = new IntersectionObserver(pruefeSicht, { threshold: [0, 0.25, 0.4, 0.5, 0.6, 0.75, 1] });

    /* Untereinander: jede Aufnahme laedt, sobald sie sich naehert. */
    var naehe = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || buehne) return;
        nah = true;
        lade(+e.target.getAttribute('data-bild'));
      });
    }, { rootMargin: '600px 0px' });

    Object.keys(S).forEach(function (key) {
      sicht.observe(S[key].rahmen);
      naehe.observe(S[key].rahmen);
    });

    new IntersectionObserver(function (es, obs) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        nah = true;
        if (buehne) { lade(aktiv || 1); lade((aktiv || 1) + 1); }
        obs.disconnect();
      });
    }, { rootMargin: '900px 0px' }).observe(sec);
  } else {
    nah = true;
  }

  if (reduce.matches) setzePause(true);
  function beiReduce(e) { if (e.matches) setzePause(true); }
  if (reduce.addEventListener) reduce.addEventListener('change', beiReduce);
  else if (reduce.addListener) reduce.addListener(beiReduce);

  if (MODUS.addEventListener) MODUS.addEventListener('change', setzeModus);
  else if (MODUS.addListener) MODUS.addListener(setzeModus);

  sec.classList.add('is-live');
  setzeModus();
  if (!buehne && !aktiv) {
    /* Bis eine Aufnahme ins Bild kommt, gilt Schritt 1 als aktiv. */
    setzeSchritt(1);
  }

  window.addEventListener('scroll', anfordern, { passive: true });
  var rz = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(setzeModus);
  }, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setzeModus);
})();
