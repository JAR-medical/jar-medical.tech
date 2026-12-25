/* Produktseite JAR Auris: Betriebssystem erkennen, Film abspielen und die
   kleine Vorfuehrung im Seitenkopf (Taste halten, sprechen, loslassen).
   Die Vorfuehrung nimmt nichts auf, der Text ist ein festes Beispiel. */
(function () {
  function seite() {
  function T(s) { return window.JAR_SPRACHE ? window.JAR_SPRACHE.t(s) : s; }
  function $(q, el) { return (el || document).querySelector(q); }
  var BASE = 'https://github.com/JAR-medical/jar-compute/releases/latest/download/JAR-Auris-';
  var SYSTEME = {
    mac: { label: 'Für macOS herunterladen (.dmg)', href: BASE + 'macOS-arm64.dmg', taste: 'fn' },
    win: { label: 'Für Windows herunterladen (.exe)', href: BASE + 'Windows-x64.exe', taste: 'Strg + Win' },
    linux: { label: 'Für Linux herunterladen (.AppImage)', href: BASE + 'Linux-x86_64.AppImage', taste: 'Strg + Super' },
    android: { label: 'Für Android installieren', href: '#dl-android', taste: null },
  };

  function system() {
    var ua = (navigator.userAgent || '').toLowerCase();
    if (/android/.test(ua)) return 'android';
    if (/iphone|ipad|ipod/.test(ua) || (/macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return null;
    var text = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '').toLowerCase() + ' ' + ua;
    return /mac/.test(text) ? 'mac' : /win/.test(text) ? 'win' : /linux|x11/.test(text) ? 'linux' : null;
  }

  var os = system();
  if (os) {
    document.querySelectorAll('[data-os="' + os + '"]').forEach(function (el) {
      el.classList.add('is-detected');
      var marke = $('[data-badge]', el);
      if (marke) marke.hidden = false;
    });
    var knopf = $('[data-cta]');
    if (knopf) {
      $('span', knopf).textContent = T(SYSTEME[os].label);
      knopf.setAttribute('href', SYSTEME[os].href);
    }
  }

  /* ---- Gutscheincode aus dem Link (#c=...) an das Dashboard weitergeben ----
     Er bleibt nur in diesem Tab, auch wenn jemand die Sprache wechselt. */
  if (window.location) {
    var code = /^#c=([0-9A-Za-z-]{12,24})$/.exec(location.hash), CODE = 'jar.code';
    try {
      if (code) sessionStorage.setItem(CODE, code[1]);
      code = sessionStorage.getItem(CODE);
    } catch (e) { code = code && code[1]; }
    if (/^#c=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (code) document.querySelectorAll('a[href="https://dashboard.jar-medical.tech/"]').forEach(function (a) {
      a.href += '#c=' + code;
    });
  }

  /* ---- Film: spielt nur auf Knopfdruck ---- */
  var film = $('#film-video');
  if (film) {
    var start = $('.au-film__knopf');
    start.hidden = false;
    var zeichnen = function () {
      var laeuft = !film.paused && !film.ended;
      $('path', start).setAttribute('d', laeuft ? 'M2 1h3v10H2zM7 1h3v10H7z' : 'M2 1l9 5-9 5z');
      $('span', start).textContent = T(laeuft ? 'Anhalten' : film.ended ? 'Noch einmal' : 'Film abspielen');
    };
    start.addEventListener('click', function () {
      if (!film.paused && !film.ended) film.pause();
      else film.play().catch(function () { film.controls = true; start.hidden = true; });
    });
    ['play', 'pause', 'ended'].forEach(function (e) { film.addEventListener(e, zeichnen); });
  }

  /* ---- Vorfuehrung ---- */
  var demo = $('#demo');
  if (!demo) return;
  var feld = $('.au-demo__text', demo), gesagt = $('.au-demo__gesagt p', demo), taste = $('.au-taste', demo);
  var hinweis = $('[data-hinweis]', taste), balken = demo.querySelectorAll('.au-taste__balken i');
  var ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Das Beispiel steht schon in der Seite, auch ohne Skript lesbar. */
  var woerter = [];
  gesagt.childNodes.forEach(function (n) {
    var art = n.className || '';
    n.textContent.split(/\s+/).filter(Boolean).forEach(function (w) { woerter.push({ w: w, art: art }); });
  });
  var kappe = $('kbd', taste);
  if (os && SYSTEME[os].taste) kappe.textContent = T(SYSTEME[os].taste);
  else kappe.hidden = true;
  demo.classList.add('is-bereit');

  var an = false, da = 0, uhr = 0, welle = 0;

  function sprechen(anzahl) {
    gesagt.textContent = '';
    woerter.slice(0, anzahl).forEach(function (x, i) {
      var el = document.createElement('span');
      if (x.art) el.className = x.art;
      el.textContent = x.w;
      if (i) gesagt.append(' ');
      gesagt.append(el);
    });
  }
  function schreiben(anzahl) {
    var text = '', befehl = '';
    woerter.slice(0, anzahl).forEach(function (x, i, alle) {
      if (x.art === 'au-weg') return;
      if (x.art === 'au-befehl') {
        befehl += x.w;
        if (!alle[i + 1] || alle[i + 1].art !== 'au-befehl') { if (/\.$/.test(befehl)) text += '\n\n'; befehl = ''; }
        return;
      }
      text += (text && !/\n$/.test(text) ? ' ' : '') + x.w;
    });
    return text.replace(/\s+$/, '');
  }
  function zappeln() {
    balken.forEach(function (b, i) {
      b.style.transform = 'scaleY(' + (an && da < woerter.length ? 0.2 + 0.8 * Math.abs(Math.sin(Date.now() / 130 + i * 1.7)) * (0.5 + Math.random() / 2) : 0.14).toFixed(2) + ')';
    });
    if (an) welle = setTimeout(zappeln, 90);
  }
  function los() {
    if (an) return;
    an = true; da = 0;
    demo.classList.add('is-an');
    feld.textContent = '';
    sprechen(0);
    hinweis.textContent = T('Hört zu. Loslassen zum Einfügen');
    if (!ruhig) zappeln();
    (function weiter() {
      if (!an || da >= woerter.length) return;
      sprechen(++da);
      uhr = setTimeout(weiter, 150 + woerter[da - 1].w.length * 22);
    })();
  }
  function ende() {
    if (!an) return;
    an = false;
    clearTimeout(uhr); clearTimeout(welle);
    demo.classList.remove('is-an');
    /* Kurz angetippt: das ganze Beispiel zeigen statt eines leeren Felds. */
    if (da < 3) da = woerter.length;
    sprechen(da);
    feld.textContent = schreiben(da);
    hinweis.textContent = T('Noch einmal halten');
    zappeln();
  }
  taste.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    try { taste.setPointerCapture(e.pointerId); } catch (x) { /* nicht noetig */ }
    los();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (e) { taste.addEventListener(e, ende); });
  taste.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  taste.addEventListener('keydown', function (e) {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) los();
  });
  taste.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); ende(); } });
  taste.addEventListener('blur', ende);
  /* Vorlesehilfen schicken nur einen Klick ohne Zeiger. */
  taste.addEventListener('click', function (e) { if (e.detail === 0 && !an) { los(); ende(); } });
  }
  /* Erst wenn die Sprache feststeht und die Texte getauscht sind. */
  if (window.JAR_SPRACHE) window.JAR_SPRACHE.bereit(seite); else seite();
})();
