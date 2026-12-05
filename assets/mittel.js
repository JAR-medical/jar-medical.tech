/* ==========================================================================
   Mittelteil: Stepper, Uebergaenge, Diagramm-Hoehe
   ========================================================================== */
(function () {
  'use strict';

  /* ---- 1 · Uebergaenge einblenden, wenn sie in den Blick kommen ---------- */
  var brueche = document.querySelectorAll('.bruch');
  if (brueche.length && 'IntersectionObserver' in window) {
    var bo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); bo.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.2 });
    brueche.forEach(function (b) { bo.observe(b); });
  } else {
    brueche.forEach(function (b) { b.classList.add('is-in'); });
  }

  /* ---- 2 · Kapitelachse links ---------------------------------------------
     Der Strich gehoert zum Dokument: er beginnt beim Inhaltsverzeichnis und
     endet am Fuss. Die Kreise sitzen auf der Hoehe ihrer Abschnitte. */
  var step = document.getElementById('step');
  var fill = step ? step.querySelector('.step__fill') : null;
  var inhalt = document.getElementById('inhalt');
  var fuss = document.querySelector('.fuss');
  var ziele = (step ? step.querySelectorAll('.step__a') : []);

  /* Welche Kapitel die Achse zeigt. Reihenfolge = Reihenfolge im Dokument. */
  var kapitel = [];
  Array.prototype.forEach.call(ziele, function (a) {
    var id = (a.getAttribute('href') || '').replace('#', '');
    var el = document.getElementById(id);
    if (el) kapitel.push({ a: a, el: el, li: a.parentNode });
  });

  /* Steht dieser Abschnitt auf dunklem Grund? Der erste Vorfahr mit einer
     deckenden Hintergrundfarbe entscheidet. Wird ueber die tatsaechliche
     Position des Kreises bestimmt, nicht ueber das Kapitel: die Kreise
     haengen an den Ueberschriften und liegen damit nicht immer im Abschnitt
     ihres Kapitels (Kreis 01 steht schon im hellen Verzeichnis). */
  function grundAnY(y) {
    var treffer = null;
    for (var i = 0; i < abschnitte.length; i++) {
      var a = abschnitte[i];
      if (y >= a.oben && y <= a.unten) { treffer = a; break; }
    }
    return treffer ? treffer.dunkel : false;
  }

  /* Alle Abschnitte mit ihrer Lage und ihrem Grund, einmal beim Aufbau. */
  var abschnitte = [];
  function abschnitteMessen(oben) {
    abschnitte = [];
    var alle = document.querySelectorAll('main section, main > div');
    Array.prototype.forEach.call(alle, function (el) {
      var r0 = el.getBoundingClientRect();
      if (r0.height < 4) return;
      abschnitte.push({
        oben: docTop(el) - oben,
        unten: docTop(el) + r0.height - oben,
        dunkel: aufDunklemGrund(el),
        /* Tiefer im Baum gewinnt: das spaetere Element liegt oben. */
        tiefe: (function (n) { var t = 0; while (n) { t++; n = n.parentNode; } return t; })(el)
      });
    });
    abschnitte.sort(function (a, b) { return b.tiefe - a.tiefe; });
  }

  function aufDunklemGrund(el) {
    var n = el;
    while (n && n !== document.documentElement) {
      var bg = window.getComputedStyle(n).backgroundColor;
      var m = bg.match(/rgba?\(([^)]+)\)/);
      if (m) {
        var t = m[1].split(',').map(function (v) { return parseFloat(v); });
        var a = t.length > 3 ? t[3] : 1;
        if (a > 0.5) {
          var helligkeit = (t[0] * 299 + t[1] * 587 + t[2] * 114) / 1000;
          return helligkeit < 110;
        }
      }
      n = n.parentNode;
    }
    return false;
  }

  function docTop(el) {
    return el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset);
  }

  /* Wo im Dokument faengt die Achse an? Am Inhaltsverzeichnis, nicht am
     ersten Kapitel: das Problem steht davor. */
  function achseAufbauen() {
    if (!step || !kapitel.length || !inhalt) return;

    var oben = docTop(inhalt);
    var unten = fuss ? docTop(fuss) : document.body.scrollHeight;
    var hoehe = Math.max(0, unten - oben);

    step.style.top = oben + 'px';
    step.style.height = hoehe + 'px';
    /* Links neben den Text: Achse auf der Flucht der Textkante, der Kreis
       sitzt mittig darueber. */
    var wrap = inhalt.querySelector('.wrap');
    var links = wrap ? wrap.getBoundingClientRect().left : 0;
    step.style.left = Math.max(8, links - 46) + 'px';

    abschnitteMessen(oben);

    /* Jedes Kapitel auf seine Hoehe setzen, relativ zum Anfang der Achse.
       Nicht auf die Oberkante des Abschnitts: dort liegt die Farbgrenze zum
       vorigen Block, und ein offener Kreis wuerde genau auf der Kante
       zwischen hell und dunkel sitzen. Der Kreis haengt deshalb an der
       Ueberschrift des Kapitels, die sicher im Inneren steht. */
    kapitel.forEach(function (k) {
      var bezug = k.el.querySelector('h2');
      var y;
      if (bezug) {
        var br = bezug.getBoundingClientRect();
        y = docTop(bezug) + br.height / 2 - oben;
      } else {
        y = docTop(k.el) - oben + 120;
      }
      /* Sicherheitsabstand zur Kante: mindestens 70 px vom Abschnittsanfang
         und 70 px vom Ende, damit der Kreis nie auf einer Farbgrenze liegt. */
      var obenImAbschnitt = docTop(k.el) - oben;
      var untenImAbschnitt = obenImAbschnitt + k.el.getBoundingClientRect().height;
      y = Math.max(obenImAbschnitt + 70, Math.min(untenImAbschnitt - 70, y));

      /* Kapitel 01 liegt vor dem Inhaltsverzeichnis. Ohne Einlauf faellt sein
         Kreis auf den Anfang der Achse - und damit genau auf die Kante
         zwischen dem dunklen Problem-Abschnitt und dem hellen Verzeichnis.
         Deshalb beginnt die Achse mit einem Einlauf, in dem kein Kreis sitzt. */
      y = Math.max(70, Math.min(hoehe - 70, y));
      k.li.style.top = y + 'px';
      k.y = y;
      /* Liegt der Kreis auf dunklem Grund? Nach seiner tatsaechlichen Lage. */
      k.a.classList.toggle('is-dark', grundAnY(y));
    });

    /* Die Linie im Kreis aussetzen: eine Maske stanzt an jeder Kreisposition
       ein Loch in die Spur. Damit haengt es nicht von der Hintergrundfarbe ab
       (die Abschnitte sind mal hell, mal dunkel, mal leicht abgesetzt). */
    var track = step.querySelector('.step__track');
    if (track) {
      var loecher = kapitel
        .map(function (k) { return Math.max(0, Math.min(hoehe, k.y || 0)); })
        .sort(function (a, b) { return a - b; });

      var r = 13; /* halber Kreisdurchmesser: innen bleibt die Linie weg */
      var stops = [];
      var vorher = 0;
      loecher.forEach(function (mitte) {
        var a = Math.max(0, mitte - r);
        var b2 = Math.min(hoehe, mitte + r);
        if (b2 <= vorher) return;
        if (a > vorher) stops.push('#000 ' + vorher + 'px', '#000 ' + a + 'px');
        stops.push('transparent ' + a + 'px', 'transparent ' + b2 + 'px');
        vorher = b2;
      });
      stops.push('#000 ' + vorher + 'px', '#000 ' + hoehe + 'px');

      var verlauf = 'linear-gradient(to bottom,' + stops.join(',') + ')';
      track.style.webkitMaskImage = verlauf;
      track.style.maskImage = verlauf;
    }
    step.dataset.hoehe = String(hoehe);
  }

  function naechstesKapitel() {
    /* Das letzte Kapitel, dessen Oberkante die Mitte des Schirms passiert hat */
    var mitte = window.innerHeight * 0.36;
    var treffer = -1;
    for (var i = 0; i < kapitel.length; i++) {
      if (kapitel[i].el.getBoundingClientRect().top <= mitte) treffer = i;
    }
    return treffer;
  }

  function achseAktualisieren() {
    if (!step || !kapitel.length || !inhalt) return;

    var y = window.scrollY || window.pageYOffset;
    var oben = docTop(inhalt);
    var unten = fuss ? docTop(fuss) : document.body.scrollHeight;

    /* Sichtbar, sobald das Inhaltsverzeichnis im Blick ist, bis zum Fuss.
       Wer ueber die Achse zum ersten Kapitel springt, soll sie nicht
       verlieren: deshalb zaehlt die Oberkante des Inhaltsverzeichnisses,
       nicht die des angesprungenen Kapitels. */
    var sichtbar = y + window.innerHeight * 0.72 > oben && y + 120 < unten;
    step.classList.toggle('is-visible', sichtbar);

    var idx = naechstesKapitel();
    kapitel.forEach(function (k, i) { k.a.classList.toggle('is-here', i === idx); });

    /* Fuellung bis zum aktuellen Kapitel: sie zeigt, wie weit man ist. */
    if (fill) {
      if (idx < 0) {
        fill.style.height = '0px';
      } else {
        var zielY = Math.max(0, kapitel[idx].y || 0);
        // Zwischen zwei Kapiteln mitlaufen, nicht springen.
        var naechstes = kapitel[idx + 1];
        if (naechstes) {
          var von = kapitel[idx].el.getBoundingClientRect().top;
          var bis = naechstes.el.getBoundingClientRect().top;
          var anteil = bis > von ? Math.min(1, Math.max(0, (window.innerHeight * 0.36 - von) / (bis - von))) : 0;
          zielY += anteil * ((naechstes.y || 0) - zielY);
        }
        fill.style.height = zielY + 'px';
      }
    }
  }

  if (step) {
    var laeuft = false;
    var neuBauen = false;
    window.addEventListener('scroll', function () {
      if (laeuft) return;
      laeuft = true;
      window.requestAnimationFrame(function () { achseAktualisieren(); laeuft = false; });
    }, { passive: true });
    window.addEventListener('resize', function () {
      if (neuBauen) return;
      neuBauen = true;
      window.requestAnimationFrame(function () {
        achseAufbauen(); achseAktualisieren(); neuBauen = false;
      });
    }, { passive: true });
    window.addEventListener('load', function () { achseAufbauen(); achseAktualisieren(); });
    achseAufbauen();
    achseAktualisieren();
    /* Nach dem Laden der Bilder kann sich die Hoehe noch verschieben. */
    setTimeout(function () { achseAufbauen(); achseAktualisieren(); }, 900);
  }

  /* ---- 3 · Diagramm: Hoehe an den Inhalt anpassen ------------------------- */
  var rahmen = document.querySelector('.diagramm__rahmen iframe');
  if (rahmen) {
    /* Das Diagramm meldet seine Hoehe per postMessage. */
    window.addEventListener('message', function (e) {
      if (!e.data || e.data.typ !== 'diagramm-hoehe') return;
      var hh = parseInt(e.data.hoehe, 10);
      if (hh > 200 && hh < 4000) rahmen.style.height = hh + 'px';
    });
  }
})();
