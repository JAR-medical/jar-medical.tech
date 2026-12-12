/* ==========================================================================
   Modell testen (modell-testen.html)
   1. Übungsfilm: Marke "Sprache erkannt", Transkript und Befund laufen
      zeitgleich zu den gesprochenen Sätzen mit (CUES).
   2. Selbst sprechen: Mikrofon, Spracherkennung live (Pegel gegen ein
      mitlaufendes Grundrauschen), Aufnahme zum Anhören. Gesendet wird nur,
      wenn data-endpoint an [data-mt-rec] gesetzt ist: dann geht die Aufnahme
      als multipart (audio, language) an {endpoint}/transcribe.
   3. Konto und API: Registrierung und Anmeldung per E-Mail-Code oder Google
      über das Kundenportal (corporate/js/backend.js, erst bei Bedarf
      geladen), danach API-Schlüssel erstellen und widerrufen.
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function fmt(sec) { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  function num(n) { return n.toLocaleString('de-DE', { maximumFractionDigits: 1 }); }
  function datum(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
  function fill(s, vars) {
    return s.replace(/\{(\w+)\}/g, function (_, k) { return vars && vars[k] != null ? String(vars[k]) : ''; });
  }

  /* ------------------------------------------------------------------------
     1. Übungsfilm
     27,5 s aus der Übung am 16.11.2026. Die Einblendung im Film zeigt jeden
     Satz, den der Hub transkribiert hat; start = Sekunde, in der die
     Einblendung erscheint. Gesprochen wird jeweils kurz davor (LEAD).
     ------------------------------------------------------------------------ */
  var CUES = [
    { start: 2.8, say: '„Also ich sehe kein A-Problem.“', code: 'A', field: 'Atemweg: frei' },
    { start: 7.8, say: '„Wie ist denn mit der Luft? – Sehr schwer.“', code: 'B', field: 'Atmung: Atemnot' },
    { start: 23.8, say: '„Puls ist regelmäßig und gut tastbar.“', code: 'C', field: 'Kreislauf: Puls regelmäßig, gut tastbar' }
  ];
  var LEAD = 1.0;
  function typeTime(cue) { return 0.6 + cue.say.length * 0.03; }

  (function initStage() {
    var stage = document.querySelector('[data-mt-stage]');
    if (!stage) return;
    var video = stage.querySelector('video');
    if (!video) return;
    var bars = Array.prototype.slice.call(stage.querySelectorAll('.mt-bars i'));
    var liveEl = stage.querySelector('[data-mt-live]');
    var stateEl = stage.querySelector('[data-mt-state]');
    var sayEl = stage.querySelector('[data-mt-say]');
    var fieldEl = stage.querySelector('[data-mt-field]');
    var soundBtn = stage.querySelector('[data-mt-sound]');
    var pauseBtn = stage.querySelector('[data-mt-pause]');
    var playCover = stage.querySelector('[data-mt-play]');
    var IDLE_FIELD = fieldEl ? fieldEl.textContent : '';

    var visible = true, userPaused = false, raf = 0;
    var last = { say: null, cue: undefined, speech: null };
    var levels = bars.map(function () { return 0.15; });

    video.removeAttribute('controls'); /* ohne JavaScript bleiben die Bedienelemente */
    video.muted = true;

    function labels() {
      var on = stage.dataset.speech === 'on';
      var txt = on ? 'Sprache erkannt' : (video.paused ? 'Pausiert' : 'Hört zu');
      if (liveEl) liveEl.textContent = txt;
      if (stateEl) stateEl.textContent = txt;
      if (soundBtn) {
        soundBtn.setAttribute('aria-pressed', video.muted ? 'false' : 'true');
        soundBtn.querySelector('span').textContent = video.muted ? 'Ton an' : 'Ton aus';
      }
      if (pauseBtn) pauseBtn.querySelector('span').textContent = video.paused ? 'Abspielen' : 'Pause';
    }

    function showField(cue) {
      if (!fieldEl) return;
      fieldEl.textContent = '';
      if (!cue) { fieldEl.textContent = IDLE_FIELD; fieldEl.classList.remove('is-on'); return; }
      var b = document.createElement('b');
      b.textContent = cue.code;
      fieldEl.appendChild(b);
      fieldEl.appendChild(document.createTextNode(cue.field));
      fieldEl.classList.add('is-on');
    }

    function frame() {
      raf = 0;
      var tm = video.currentTime || 0;
      var idx = -1, speaking = false;
      for (var i = 0; i < CUES.length; i++) {
        if (tm >= CUES[i].start) idx = i;
        if (tm >= CUES[i].start - LEAD && tm < CUES[i].start + typeTime(CUES[i])) speaking = true;
      }
      var say = '', done = null, typing = false;
      if (idx >= 0) {
        var cue = CUES[idx];
        var p = clamp((tm - cue.start) / typeTime(cue), 0, 1);
        say = cue.say.slice(0, Math.max(1, Math.ceil(p * cue.say.length)));
        typing = p < 1;
        done = typing ? (idx > 0 ? CUES[idx - 1] : null) : cue;
      }
      if (say !== last.say) { sayEl.textContent = say; last.say = say; }
      if (typing) sayEl.setAttribute('data-typing', ''); else sayEl.removeAttribute('data-typing');
      if (done !== last.cue) { last.cue = done; showField(done); }
      if (speaking !== last.speech) {
        last.speech = speaking;
        stage.dataset.speech = speaking ? 'on' : 'off';
        labels();
      }
      /* Die Balken bewegen sich wie eine Stimme, solange gesprochen wird,
         und ruhen dazwischen fast. */
      for (var b = 0; b < bars.length; b++) {
        var target = speaking && !video.paused
          ? 0.35 + 0.65 * Math.abs(Math.sin(tm * (6 + (b % 7) * 1.7) + b)) * (0.6 + 0.4 * Math.random())
          : 0.12 + 0.06 * Math.abs(Math.sin(tm * 2 + b));
        levels[b] += (target - levels[b]) * 0.35;
        bars[b].style.setProperty('--l', levels[b].toFixed(3));
      }
      if (!video.paused && visible) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    function play() {
      var pr = video.play();
      if (pr && pr.catch) pr.catch(function () { if (playCover) playCover.hidden = false; labels(); });
    }

    video.addEventListener('play', function () { if (playCover) playCover.hidden = true; labels(); kick(); });
    video.addEventListener('pause', labels);
    video.addEventListener('seeked', kick);
    video.addEventListener('timeupdate', function () { if (!raf) frame(); });

    if (soundBtn) soundBtn.addEventListener('click', function () {
      video.muted = !video.muted;
      if (!video.muted && video.paused) { userPaused = false; play(); }
      labels();
    });
    if (pauseBtn) pauseBtn.addEventListener('click', function () {
      if (video.paused) { userPaused = false; play(); } else { userPaused = true; video.pause(); }
      labels();
    });
    if (playCover) playCover.addEventListener('click', function () { userPaused = false; play(); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (!visible && !video.paused) video.pause();
        else if (visible && !userPaused && video.paused) play();
      }, { threshold: 0.2 }).observe(stage);
    }
    if (reduceMotion) { userPaused = true; if (playCover) playCover.hidden = false; }
    else play();

    stage.dataset.speech = 'off';
    labels();
    frame();
  })();

  /* ------------------------------------------------------------------------
     2. Selbst sprechen
     ------------------------------------------------------------------------ */
  (function initRecorder() {
    var box = document.querySelector('[data-mt-rec]');
    if (!box) return;
    var MAX_SECONDS = Number(box.dataset.max) || 30;
    var btn = box.querySelector('[data-mt-mic]');
    var labelEl = box.querySelector('[data-mt-rec-label]');
    var timeEl = box.querySelector('[data-mt-rec-time]');
    var vadEl = box.querySelector('[data-mt-vad]');
    var canvas = box.querySelector('canvas');
    var statusEl = box.querySelector('[data-mt-status]');
    var result = box.querySelector('[data-mt-result]');
    var textEl = box.querySelector('[data-mt-text]');
    var statsEl = box.querySelector('[data-mt-stats]');
    var audioEl = box.querySelector('audio');
    var againBtn = box.querySelector('[data-mt-again]');

    var LABEL = {
      idle: 'Zum Sprechen tippen',
      asking: 'Mikrofon wird freigegeben …',
      recording: 'Aufnahme läuft · zum Beenden tippen',
      done: 'Aufnahme beendet · zum Neustart tippen'
    };
    var TEXT = {
      pending: 'Ihre Aufnahme ist fertig. Die Anbindung an unser Modell folgt in Kürze, dann erscheint hier das Transkript. Bis dahin bleibt die Aufnahme in Ihrem Browser und wird nicht gesendet.',
      sending: 'Wird transkribiert …',
      empty: 'In der Aufnahme wurde keine Sprache erkannt.',
      error: 'Die Transkription ist gerade nicht erreichbar. Bitte versuchen Sie es später noch einmal.'
    };
    var ERR = {
      api: 'Ihr Browser erlaubt hier keine Mikrofonaufnahme. Öffnen Sie die Seite über https in einem aktuellen Browser.',
      denied: 'Der Zugriff auf das Mikrofon wurde blockiert. Erlauben Sie ihn in der Adressleiste und tippen Sie erneut.',
      nodevice: 'Es wurde kein Mikrofon gefunden.',
      mic: 'Das Mikrofon konnte nicht gestartet werden.',
      max: 'Die kostenlose Aufnahme ist auf {s} Sekunden begrenzt.'
    };

    var state = 'idle', stream = null, ctx = null, analyser = null, buf = null, mr = null, chunks = [];
    var t0 = 0, raf = 0, floor = -50, above = 0, lastVoice = 0, speech = false;
    var buckets = [], bucketStart = 0, bucketMax = 0, bucketSpeech = false, url = null;
    var BUCKET_MS = 50;

    function setState(s) {
      state = s;
      box.dataset.state = s;
      btn.disabled = s === 'asking';
      btn.setAttribute('aria-pressed', s === 'recording' ? 'true' : 'false');
      btn.setAttribute('aria-label', s === 'recording' ? 'Aufnahme beenden' : 'Zum Sprechen tippen');
      labelEl.textContent = LABEL[s];
      renderVad();
    }
    function setSpeech(on) {
      if (on === speech) return;
      speech = on;
      box.dataset.speech = on ? 'on' : 'off';
      renderVad();
    }
    function renderVad() {
      vadEl.textContent = state === 'recording' ? (speech ? 'Sprache erkannt' : 'Stille') : 'Bereit';
    }
    function status(text, kind) {
      statusEl.textContent = text || '';
      if (kind) statusEl.dataset.kind = kind; else statusEl.removeAttribute('data-kind');
    }

    function pickMime() {
      if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
      var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      for (var i = 0; i < list.length; i++) if (MediaRecorder.isTypeSupported(list[i])) return list[i];
      return '';
    }

    async function start() {
      status('');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return status(ERR.api, 'error');
      setState('asking');
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      } catch (e) {
        setState('idle');
        var n = e && e.name;
        return status(n === 'NotAllowedError' || n === 'SecurityError' ? ERR.denied : n === 'NotFoundError' ? ERR.nodevice : ERR.mic, 'error');
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) { /* egal */ } }
      analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(analyser);
      buf = new Float32Array(analyser.fftSize);
      chunks = [];
      var mime = pickMime();
      mr = null;
      if (window.MediaRecorder) {
        try { mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); } catch (e) { mr = null; }
      }
      if (mr) {
        mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        mr.onstop = finish;
        mr.start(250);
      }
      result.hidden = true;
      if (audioEl) { audioEl.pause(); audioEl.removeAttribute('src'); audioEl.hidden = true; }
      if (url) { URL.revokeObjectURL(url); url = null; }
      t0 = performance.now();
      floor = -50; above = 0; lastVoice = 0; speech = true; setSpeech(false);
      buckets = []; bucketStart = t0; bucketMax = 0; bucketSpeech = false;
      setState('recording');
      loop();
    }

    function stop(reason) {
      if (state !== 'recording') return;
      cancelAnimationFrame(raf);
      raf = 0;
      if (reason === 'max') status(fill(ERR.max, { s: MAX_SECONDS }), 'warn');
      if (mr && mr.state !== 'inactive') mr.stop(); else finish();
    }

    function loop() {
      raf = requestAnimationFrame(loop);
      var now = performance.now();
      analyser.getFloatTimeDomainData(buf);
      var sum = 0;
      for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      var db = 20 * Math.log10(Math.sqrt(sum / buf.length) + 1e-8);
      /* Grundrauschen: fällt schnell, steigt langsam. Sprache = einige
         Messungen deutlich darüber, mit kurzer Nachhaltezeit. */
      if (db < floor) floor += (db - floor) * 0.2; else floor += 0.02;
      var thr = Math.max(floor + 10, -58);
      if (db > thr) { above++; if (above >= 3) lastVoice = now; } else above = 0;
      setSpeech(lastVoice > 0 && now - lastVoice < 320);
      var lvl = clamp((db + 62) / 52, 0, 1);
      btn.style.setProperty('--lvl', lvl.toFixed(3));
      bucketMax = Math.max(bucketMax, lvl);
      bucketSpeech = bucketSpeech || speech;
      if (now - bucketStart >= BUCKET_MS) {
        buckets.push({ l: bucketMax, s: bucketSpeech });
        bucketStart = now; bucketMax = 0; bucketSpeech = false;
        draw(false);
      }
      var el = (now - t0) / 1000;
      timeEl.textContent = fmt(el) + ' / ' + fmt(MAX_SECONDS);
      if (el >= MAX_SECONDS) stop('max');
    }

    function draw(whole) {
      var dpr = window.devicePixelRatio || 1;
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      var g = canvas.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      var styles = getComputedStyle(box);
      var on = styles.getPropertyValue('--cobalt').trim() || '#2443e8';
      var off = styles.getPropertyValue('--line-strong').trim() || '#b9b9b2';
      var step = 4, barW = 2;
      var n = Math.floor(w / step);
      var data = buckets;
      if (whole && data.length > n) {
        var out = [];
        for (var k = 0; k < n; k++) {
          var a = Math.floor(k * data.length / n), b = Math.max(a + 1, Math.floor((k + 1) * data.length / n));
          var m = 0, s = false;
          for (var j = a; j < b; j++) { m = Math.max(m, data[j].l); s = s || data[j].s; }
          out.push({ l: m, s: s });
        }
        data = out;
      } else if (!whole) {
        data = data.slice(-n);
      }
      var x0 = whole ? 0 : w - data.length * step;
      for (var q = 0; q < data.length; q++) {
        var bh = Math.max(2, data[q].l * (h - 8));
        g.fillStyle = data[q].s ? on : off;
        g.fillRect(x0 + q * step, (h - bh) / 2, barW, bh);
      }
    }

    function stats() {
      var segs = 0, sp = 0, prev = false;
      for (var i = 0; i < buckets.length; i++) {
        if (buckets[i].s) { sp++; if (!prev) segs++; }
        prev = buckets[i].s;
      }
      return { n: segs, s: sp * BUCKET_MS / 1000, t: buckets.length * BUCKET_MS / 1000 };
    }

    function showResult(kind, text, st) {
      if (kind === 'text') { textEl.textContent = text; textEl.removeAttribute('data-kind'); }
      else { textEl.textContent = TEXT[kind]; textEl.dataset.kind = 'pending'; }
      statsEl.textContent = st.n
        ? (st.n === 1 ? '1 Sprachabschnitt' : st.n + ' Sprachabschnitte') + ' erkannt · ' + num(st.s) + ' s Sprache in ' + num(st.t) + ' s Aufnahme'
        : 'Keine Sprache erkannt. Sprechen Sie etwas näher am Mikrofon.';
    }

    async function finish() {
      if (stream) stream.getTracks().forEach(function (tr) { tr.stop(); });
      stream = null;
      if (ctx) { try { ctx.close(); } catch (e) { /* egal */ } ctx = null; }
      btn.style.setProperty('--lvl', '0');
      setSpeech(false);
      setState('done');
      draw(true);
      var st = stats();
      var blob = chunks.length ? new Blob(chunks, { type: (mr && mr.mimeType) || 'audio/webm' }) : null;
      result.hidden = false;
      if (blob && audioEl) {
        url = URL.createObjectURL(blob);
        audioEl.src = url;
        audioEl.hidden = false;
      }
      var endpoint = (box.dataset.endpoint || '').trim().replace(/\/+$/, '');
      if (!endpoint || !blob) { showResult('pending', '', st); return; }
      showResult('sending', '', st);
      try {
        var fd = new FormData();
        var ext = /mp4/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
        fd.append('audio', blob, 'aufnahme.' + ext);
        fd.append('language', 'de');
        var ctrl = new AbortController();
        var timer = setTimeout(function () { ctrl.abort(); }, 60000);
        var res = await fetch(endpoint + '/transcribe', { method: 'POST', body: fd, signal: ctrl.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var json = await res.json();
        var text = (json.segments || []).map(function (s) { return String(s.text || '').trim(); }).filter(Boolean).join(' ')
          || String(json.text || '').trim();
        if (text) showResult('text', text, st); else showResult('empty', '', st);
      } catch (e) {
        showResult('error', '', st);
      }
    }

    btn.addEventListener('click', function () {
      if (state === 'recording') stop('user');
      else if (state === 'idle' || state === 'done') start();
    });
    if (againBtn) againBtn.addEventListener('click', function () { start(); });
    window.addEventListener('resize', function () { if (state === 'done') draw(true); });
    setState('idle');
    box.dataset.speech = 'off';
    timeEl.textContent = fmt(0) + ' / ' + fmt(MAX_SECONDS);
  })();

  /* ------------------------------------------------------------------------
     3. Konto und API (Kundenportal-Backend)
     ------------------------------------------------------------------------ */
  (function initAccount() {
    var section = document.querySelector('[data-mt-api]');
    var dialog = document.getElementById('mtAccount');
    if (!section || !dialog) return;
    var BACKEND_URL = new URL('corporate/js/backend.js', document.baseURI).href;
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    var MAX_KEYS = 5;
    var RETURN_FLAG = 'mtNachAnmeldung';
    /* Eine Rückkehr von Google oder aus dem Link in der E-Mail bringt die
       Sitzung im Adressteil mit. Merken, bevor Supabase ihn aufräumt. */
    var fromAuthLink = /(^#|&)(access_token|error_description)=/.test(location.hash) || /[?&]code=/.test(location.search);

    var outBox = section.querySelector('[data-mt-out]');
    var inBox = section.querySelector('[data-mt-in]');
    var whoEl = section.querySelector('[data-mt-who]');
    var backendPromise = null, backend = null, user = null, keysFor = null;

    var ERR = {
      'invalid-code': 'Dieser Code ist falsch oder abgelaufen. Fordern Sie bei Bedarf einen neuen an.',
      'no-account': 'Zu dieser Adresse gibt es noch kein Konto. Wechseln Sie zu „Registrieren“.',
      'rate-limited': 'Zu viele Versuche. Bitte warten Sie einen Moment.',
      'network': 'Keine Verbindung zum Server. Bitte prüfen Sie Ihre Internetverbindung.',
      'invalid-input': 'Bitte prüfen Sie Ihre Eingaben.',
      'unsupported': 'Diese Anmeldeart ist noch nicht freigeschaltet. Bitte nutzen Sie den E-Mail-Code.',
      'limit-reached': 'Höchstens fünf aktive Schlüssel. Widerrufen Sie einen, um einen neuen zu erstellen.',
      'unavailable': 'Die Schlüsselverwaltung wird gerade eingerichtet. Bitte versuchen Sie es in Kürze erneut.',
      'not-signed-in': 'Ihre Anmeldung ist abgelaufen. Bitte melden Sie sich erneut an.',
      'unknown': 'Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.'
    };
    function errText(e) { return ERR[e && e.code] || ERR.unknown; }

    function loadBackend() {
      if (!backendPromise) {
        backendPromise = import(BACKEND_URL).then(function (m) {
          backend = m.backend;
          backend.onAuthChange(function (u) { setUser(u); });
          return backend;
        });
        backendPromise.catch(function () { backendPromise = null; });
      }
      return backendPromise;
    }
    /* Portal (und Supabase) nur dann sofort laden, wenn es eine Sitzung
       geben kann. Sonst erst beim Klick auf "Konto erstellen". */
    function maybeSignedIn() {
      if (fromAuthLink) return true;
      try {
        if (/(^|[?&])demo=1\b/.test(location.search) || sessionStorage.getItem('jarCorporatePreview') === '1') return true;
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i) || '';
          if (/^sb-.+-auth-token$/.test(k) || /^jarCorporate/.test(k)) return true;
        }
      } catch (e) { /* Speicher gesperrt */ }
      return false;
    }

    function setUser(u) {
      user = u || null;
      outBox.hidden = !!user;
      inBox.hidden = !user;
      if (user) {
        whoEl.textContent = user.email;
        if (keysFor !== user.id) { keysFor = user.id; loadKeys(); }
      } else {
        keysFor = null;
        hideNewKey();
      }
    }

    function goToConsole() {
      var target = user ? inBox : section;
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }

    async function refreshUser() {
      try {
        var b = await loadBackend();
        setUser(await b.getUser());
        var back = false;
        try { back = sessionStorage.getItem(RETURN_FLAG) === '1'; sessionStorage.removeItem(RETURN_FLAG); } catch (e) { /* egal */ }
        if (user && (back || fromAuthLink)) goToConsole();
      } catch (e) { /* Portal nicht erreichbar: abgemeldet bleiben */ }
    }

    /* ---- API-Konsole ---- */
    var keyList = section.querySelector('[data-mt-keylist]');
    var keyCount = section.querySelector('[data-mt-keycount]');
    var keyForm = section.querySelector('[data-mt-keyform]');
    var keyName = section.querySelector('#mtKeyName');
    var keyMsg = section.querySelector('[data-mt-keymsg]');
    var newBox = section.querySelector('[data-mt-newkey]');
    var newVal = section.querySelector('[data-mt-newkey-value]');
    var copyBtn = section.querySelector('[data-mt-copy]');
    var newDone = section.querySelector('[data-mt-newkey-done]');
    var epChip = section.querySelector('[data-mt-endpoint-chip]');
    var epText = section.querySelector('[data-mt-endpoint-text]');
    var epUrl = section.querySelector('[data-mt-endpoint-url]');

    function kmsg(text, kind) {
      keyMsg.textContent = text || '';
      if (kind) keyMsg.dataset.kind = kind; else keyMsg.removeAttribute('data-kind');
    }
    function hideNewKey() { newBox.hidden = true; newVal.textContent = ''; }

    function renderEndpoint() {
      var ep = backend && backend.apiEndpoint;
      if (!ep) return;
      epChip.classList.remove('u-chip--offen');
      epChip.querySelector('span').textContent = 'Online';
      epText.textContent = 'Die API ist online. Senden Sie Ihren Schlüssel im Header Authorization mit.';
      epUrl.textContent = ep.replace(/\/+$/, '');
    }

    function renderKeys(rows) {
      keyList.textContent = '';
      var active = rows.filter(function (r) { return !r.revoked_at; });
      keyCount.textContent = active.length + ' von ' + MAX_KEYS + ' aktiv';
      keyForm.querySelector('button').disabled = active.length >= MAX_KEYS;
      if (!rows.length) {
        var empty = document.createElement('li');
        empty.className = 'mt-keys__leer';
        empty.textContent = 'Noch kein Schlüssel. Erstellen Sie unten Ihren ersten.';
        keyList.appendChild(empty);
        return;
      }
      rows.forEach(function (r) {
        var li = document.createElement('li');
        if (r.revoked_at) li.className = 'is-revoked';
        var name = document.createElement('span');
        name.className = 'mt-keys__name';
        name.textContent = r.name || 'Ohne Namen';
        var meta = document.createElement('span');
        meta.className = 'mt-keys__meta';
        var pre = document.createElement('code');
        pre.textContent = r.prefix + '…';
        meta.appendChild(pre);
        var parts = [' · erstellt ' + datum(r.created_at)];
        if (r.revoked_at) parts.push('widerrufen ' + datum(r.revoked_at));
        else parts.push(r.last_used_at ? 'zuletzt genutzt ' + datum(r.last_used_at) : 'noch nie genutzt');
        meta.appendChild(document.createTextNode(parts.join(' · ')));
        li.appendChild(name);
        li.appendChild(meta);
        if (!r.revoked_at) {
          var rv = document.createElement('button');
          rv.type = 'button';
          rv.className = 'mt-knopf mt-knopf--klein mt-knopf--gefahr';
          rv.textContent = 'Widerrufen';
          rv.setAttribute('aria-label', 'Schlüssel „' + (r.name || r.prefix) + '“ widerrufen');
          rv.addEventListener('click', function () { revoke(r, rv); });
          li.appendChild(rv);
        }
        keyList.appendChild(li);
      });
    }

    async function loadKeys() {
      kmsg('');
      renderEndpoint();
      try {
        var b = await loadBackend();
        renderKeys(await b.listMyApiKeys());
      } catch (e) {
        renderKeys([]);
        kmsg(errText(e), 'error');
      }
    }

    async function revoke(r, button) {
      var label = r.name || r.prefix;
      if (!window.confirm('Schlüssel „' + label + '“ widerrufen? Anwendungen, die ihn nutzen, verlieren sofort den Zugriff.')) return;
      button.disabled = true;
      try {
        var b = await loadBackend();
        await b.revokeApiKey(r.id);
        hideNewKey();
        kmsg('Schlüssel „' + label + '“ widerrufen.', 'ok');
        renderKeys(await b.listMyApiKeys());
      } catch (e) {
        button.disabled = false;
        kmsg(errText(e), 'error');
      }
    }

    keyForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      var name = keyName.value.trim();
      if (name.length > 60) { kmsg('Der Name darf höchstens 60 Zeichen haben.', 'error'); keyName.focus(); return; }
      var button = keyForm.querySelector('button');
      button.disabled = true;
      kmsg('');
      try {
        var b = await loadBackend();
        var created = await b.createApiKey(name);
        keyName.value = '';
        newVal.textContent = created.key;
        newBox.hidden = false;
        copyBtn.textContent = 'Kopieren';
        renderKeys(await b.listMyApiKeys());
        copyBtn.focus();
      } catch (err) {
        kmsg(errText(err), 'error');
        button.disabled = false;
      }
    });

    copyBtn.addEventListener('click', function () {
      var key = newVal.textContent;
      function selectIt() {
        var range = document.createRange();
        range.selectNodeContents(newVal);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        copyBtn.textContent = 'Markiert, bitte kopieren';
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(key).then(function () { copyBtn.textContent = 'Kopiert'; }, selectIt);
      } else {
        selectIt();
      }
    });
    newDone.addEventListener('click', function () { hideNewKey(); keyName.focus(); });

    var outBtn = section.querySelector('[data-mt-signout]');
    outBtn.addEventListener('click', async function () {
      outBtn.disabled = true;
      try { var b = await loadBackend(); await b.signOut(); setUser(null); } catch (e) { /* egal */ }
      outBtn.disabled = false;
    });

    section.querySelectorAll('[data-mt-open]').forEach(function (b) {
      b.addEventListener('click', function () { open(b.getAttribute('data-mt-open')); });
    });

    /* ---- Dialog ---- */
    var steps = {
      start: dialog.querySelector('[data-step="start"]'),
      code: dialog.querySelector('[data-step="code"]'),
      done: dialog.querySelector('[data-step="done"]')
    };
    var titleEl = dialog.querySelector('[data-mt-title]');
    var leadEl = dialog.querySelector('[data-mt-lead]');
    var tabs = dialog.querySelectorAll('[data-mt-tab]');
    var regOnly = dialog.querySelectorAll('[data-reg-only]');
    var googleBtn = dialog.querySelector('[data-mt-google]');
    var oderEl = dialog.querySelector('[data-mt-oder]');
    var demoNote = dialog.querySelector('[data-mt-demo]');
    var startForm = steps.start.querySelector('form');
    var codeForm = steps.code.querySelector('form');
    var f = {
      name: dialog.querySelector('#mtName'), org: dialog.querySelector('#mtOrg'),
      email: dialog.querySelector('#mtEmail'), consent: dialog.querySelector('#mtConsent'),
      code: dialog.querySelector('#mtCode')
    };
    var startMsg = steps.start.querySelector('[data-mt-msg]');
    var codeMsg = steps.code.querySelector('[data-mt-msg]');
    var resendBtn = dialog.querySelector('[data-mt-resend]');
    var mode = 'register', step = 'start', pending = null, cooldown = 0, cdTimer = 0;

    var COPY = {
      register: ['Kostenlos registrieren', 'Mit Ihrem Konto erhalten Sie API-Schlüssel und mehr Nutzung. Bestätigt wird per Code aus Ihrer E-Mail.'],
      signin: ['Anmelden', 'Wir senden Ihnen einen Anmeldecode per E-Mail. Ein Passwort brauchen Sie nicht.'],
      code: ['Code eingeben', 'Wir haben einen Code an {email} gesendet. Er ist eine Stunde gültig. Sehen Sie bitte auch im Spam-Ordner nach.'],
      done: ['Konto bestätigt', 'Sie sind angemeldet als {email}. In der API-Konsole erstellen Sie jetzt Ihren ersten Schlüssel.']
    };

    function msg(node, text, kind) {
      node.textContent = text || '';
      if (kind) node.dataset.kind = kind; else node.removeAttribute('data-kind');
    }
    function fieldErr(input, text) {
      var err = input.closest('.mt-feld, .mt-check').querySelector('.mt-fehler');
      if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      if (err) err.textContent = text || '';
      return !text;
    }
    function busy(button, on, label) {
      if (on) { button.dataset.label = button.innerHTML; button.textContent = label || 'Bitte warten …'; button.disabled = true; }
      else { if (button.dataset.label) button.innerHTML = button.dataset.label; button.disabled = false; }
    }

    function render() {
      Object.keys(steps).forEach(function (k) { steps[k].hidden = k !== step; });
      tabs.forEach(function (tb) { tb.setAttribute('aria-selected', tb.getAttribute('data-mt-tab') === mode ? 'true' : 'false'); });
      regOnly.forEach(function (n) { n.hidden = mode !== 'register'; });
      var copy = step === 'start' ? COPY[mode] : COPY[step];
      var email = step === 'done' && user ? user.email : (pending ? pending.email : '');
      titleEl.textContent = copy[0];
      leadEl.textContent = fill(copy[1], { email: email });
      if (step === 'done') demoNote.hidden = true;
      renderResend();
    }
    function renderResend() {
      resendBtn.disabled = cooldown > 0;
      resendBtn.textContent = cooldown > 0 ? 'Erneut senden in ' + cooldown + ' s' : 'Code erneut senden';
    }
    function startCooldown() {
      cooldown = 60;
      clearInterval(cdTimer);
      cdTimer = setInterval(function () {
        cooldown--;
        if (cooldown <= 0) { cooldown = 0; clearInterval(cdTimer); }
        renderResend();
      }, 1000);
      renderResend();
    }

    async function open(m) {
      mode = m === 'signin' ? 'signin' : 'register';
      step = user ? 'done' : 'start';
      msg(startMsg, ''); msg(codeMsg, '');
      render();
      if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
      (step === 'start' ? (mode === 'register' ? f.name : f.email) : steps.done.querySelector('.btn')).focus();
      try {
        var b = await loadBackend();
        var providers = typeof b.getOAuthProviders === 'function' ? await b.getOAuthProviders() : (b.oauthProviders || []);
        var google = providers.indexOf('google') !== -1;
        googleBtn.hidden = !google;
        oderEl.hidden = !google;
        demoNote.hidden = b.mode !== 'demo' || step === 'done';
        if (b.mode === 'demo') demoNote.textContent = 'Demo-Modus (lokale Vorschau): Es wird keine E-Mail verschickt. Der Code lautet 123456.';
      } catch (e) {
        msg(startMsg, ERR.network, 'error');
      }
    }
    function close() { if (dialog.open) dialog.close(); else dialog.removeAttribute('open'); }

    dialog.querySelector('[data-mt-close]').addEventListener('click', close);
    dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });
    tabs.forEach(function (tb) {
      tb.addEventListener('click', function () {
        mode = tb.getAttribute('data-mt-tab');
        step = 'start';
        msg(startMsg, '');
        render();
      });
    });
    dialog.querySelector('[data-mt-change]').addEventListener('click', function () {
      step = 'start'; msg(codeMsg, ''); render(); f.email.focus();
    });
    dialog.querySelector('[data-mt-toconsole]').addEventListener('click', function (e) {
      e.preventDefault();
      close();
      goToConsole();
      setTimeout(function () { keyName.focus({ preventScroll: true }); }, reduceMotion ? 0 : 500);
    });

    googleBtn.addEventListener('click', async function () {
      if (mode === 'register' && !fieldErr(f.consent, f.consent.checked ? '' : 'Bitte stimmen Sie zu, um ein Konto anzulegen.')) { f.consent.focus(); return; }
      busy(googleBtn, true, 'Weiter zu Google …');
      try {
        var b = await loadBackend();
        try { sessionStorage.setItem(RETURN_FLAG, '1'); } catch (e) { /* egal */ }
        await b.signInWithOAuth('google', { next: '../modell-testen.html' }); /* verlässt die Seite */
        if (b.mode === 'demo') { setUser(await b.getUser()); step = 'done'; render(); }
      } catch (err) {
        msg(startMsg, errText(err), 'error');
      } finally {
        busy(googleBtn, false);
      }
    });

    startForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      var ok = true;
      var email = f.email.value.trim();
      ok = fieldErr(f.email, !email ? 'Bitte ausfüllen.' : !EMAIL_RE.test(email) ? 'Bitte eine gültige E-Mail-Adresse eingeben.' : '') && ok;
      if (mode === 'register') {
        var name = f.name.value.trim(), org = f.org.value.trim();
        ok = fieldErr(f.name, !name ? 'Bitte ausfüllen.' : name.length > 120 ? 'Höchstens 120 Zeichen.' : '') && ok;
        ok = fieldErr(f.org, org.length > 120 ? 'Höchstens 120 Zeichen.' : '') && ok;
        ok = fieldErr(f.consent, f.consent.checked ? '' : 'Bitte stimmen Sie zu, um ein Konto anzulegen.') && ok;
      }
      if (!ok) { var bad = startForm.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); return; }
      var button = startForm.querySelector('button[type="submit"]');
      msg(startMsg, '');
      busy(button, true);
      try {
        var b = await loadBackend();
        pending = mode === 'register'
          ? { email: email, fullName: f.name.value.trim(), organization: f.org.value.trim(), createUser: true, next: '../modell-testen.html' }
          : { email: email, createUser: false, next: '../modell-testen.html' };
        await b.sendEmailCode(pending);
        step = 'code';
        f.code.value = '';
        fieldErr(f.code, '');
        startCooldown();
        render();
        f.code.focus();
      } catch (err) {
        msg(startMsg, errText(err), 'error');
      } finally {
        busy(button, false);
      }
    });

    codeForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      var code = f.code.value.replace(/\s+/g, '');
      if (!fieldErr(f.code, /^\d{6,10}$/.test(code) ? '' : 'Bitte den Code aus der E-Mail eingeben (6 bis 10 Ziffern).')) { f.code.focus(); return; }
      var button = codeForm.querySelector('button[type="submit"]');
      msg(codeMsg, '');
      busy(button, true);
      try {
        var b = await loadBackend();
        setUser(await b.verifyEmailCode(pending.email, code));
        step = 'done';
        render();
        steps.done.querySelector('.btn').focus();
      } catch (err) {
        msg(codeMsg, errText(err), 'error');
        f.code.select();
      } finally {
        busy(button, false);
      }
    });

    resendBtn.addEventListener('click', async function () {
      if (!pending || cooldown > 0) return;
      resendBtn.disabled = true;
      try {
        var b = await loadBackend();
        await b.sendEmailCode(pending);
        msg(codeMsg, 'Ein neuer Code ist unterwegs.', 'ok');
        startCooldown();
      } catch (err) {
        msg(codeMsg, errText(err), 'error');
        renderResend();
      }
    });
    f.code.addEventListener('input', function () {
      var v = f.code.value.replace(/\D+/g, '').slice(0, 10);
      if (v !== f.code.value) f.code.value = v;
    });
    /* Ein Hinweis verschwindet, sobald das Feld bearbeitet wird. */
    [f.name, f.org, f.email, f.consent, f.code].forEach(function (input) {
      input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', function () {
        if (input.getAttribute('aria-invalid') === 'true') fieldErr(input, '');
      });
    });

    if (maybeSignedIn()) refreshUser();
  })();
})();
