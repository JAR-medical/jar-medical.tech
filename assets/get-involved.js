/* Get Involved: automatische Betriebssystem-Erkennung fuer direkten
   1-Klick-Download und optionale anonyme Fortschritts-Statistik. */
(function () {
  /* Text in der gewaehlten Sprache (assets/sprache.js). */
  function T(s) { return window.JAR_SPRACHE ? window.JAR_SPRACHE.t(s) : s; }
  var DL_BASE = 'https://github.com/JAR-medical/jar-compute/releases/latest/download/';
  var RELEASES_BASE = 'https://github.com/JAR-medical/jar-compute/releases/latest';

  function detectPlatform() {
    var ua = (navigator.userAgent || '').toLowerCase();
    // Handys nennen sich auch "Linux" oder "like Mac OS X", die Installer laufen dort aber nicht.
    if (/android|iphone|ipad|ipod/.test(ua)) return null;
    var plat = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '').toLowerCase();
    var text = plat + ' ' + ua;
    if (text.indexOf('mac') !== -1) return 'mac';
    if (text.indexOf('win') !== -1) return 'win';
    if (text.indexOf('linux') !== -1 || text.indexOf('x11') !== -1) return 'linux';
    return null;
  }

  var DIRECT = {
    mac: {
      label: 'Für macOS herunterladen (.dmg)',
      href: DL_BASE + 'JAR-Compute-macOS-arm64.dmg',
    },
    win: {
      label: 'Für Windows herunterladen (.exe)',
      href: DL_BASE + 'JAR-Compute-Windows-x64.exe',
    },
    linux: {
      label: 'Für Linux herunterladen (.AppImage)',
      href: DL_BASE + 'JAR-Compute-Linux-x86_64.AppImage',
    },
  };

  var detected = detectPlatform();
  if (detected) {
    var card = document.querySelector('[data-gi-os="' + detected + '"]');
    if (card) {
      card.classList.add('is-detected');
      var badge = card.querySelector('[data-gi-badge]');
      if (badge) badge.hidden = false;
    }
    var heroBtn = document.querySelector('[data-gi-primary-cta]');
    var heroLabel = document.querySelector('[data-gi-primary-label]');
    if (heroBtn && heroLabel && DIRECT[detected]) {
      heroLabel.textContent = T(DIRECT[detected].label);
      heroBtn.setAttribute('href', DIRECT[detected].href);
    }
  }

  // Optionale Live-Statistik vom Coordinator (schlaegt lautlos fehl, solange
  // noch kein oeffentlicher Tunnel aktiv ist; sendet keinerlei Nutzerdaten).
  var statsEl = document.querySelector('[data-gi-stats]');
  if (statsEl && typeof fetch === 'function') {
    var endpoint = statsEl.getAttribute('data-endpoint');
    if (endpoint) {
      fetch(endpoint + '/v1/stats', { mode: 'cors' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || typeof d.completedJobsTotal !== 'number') return;
          statsEl.textContent = T('Live: {rechner} aktive Rechner · {shards} abgeschlossene Trainings-Shards')
            .replace('{rechner}', d.activeVolunteers).replace('{shards}', d.completedJobsTotal);
          statsEl.hidden = false;
        })
        .catch(function () {});
    }
  }

  document.querySelectorAll('[data-gi-release-link]').forEach(function (a) {
    if (!a.getAttribute('href')) a.setAttribute('href', RELEASES_BASE);
  });
})();
