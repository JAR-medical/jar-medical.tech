/* Kopfleiste der Seiten im Clinical-Grid-Design (Startseite und
   Technik-Unterseiten). Wird mit defer geladen. */
/* Kopfleiste: durchsichtig am Anfang, weiss sobald gescrollt wird.
   Dazu Mobilmenue, Sprachwahl und Markierung des aktuellen Abschnitts.
   Die drei Linien oeffnen mobil (bis 1100 px) das ganze Menue, am Desktop
   nur die Sprachwahl; die Links stehen dort ohnehin offen in der Leiste. */
(function () {
  var kopf = document.getElementById('kopf');
  if (!kopf) return;
  var burger = kopf.querySelector('.kopf__burger');
  var links = document.getElementById('kopfLinks');
  var queued = false;

  function paint() {
    queued = false;
    kopf.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(paint);
  }, { passive: true });
  paint();

  var mobil = window.matchMedia('(max-width:1100px)');

  function closeMenu() {
    kopf.classList.remove('is-open');
    kopf.classList.remove('is-sprache');
    burger.setAttribute('aria-expanded', 'false');
  }

  burger.addEventListener('click', function () {
    var cls = mobil.matches ? 'is-open' : 'is-sprache';
    var open = !kopf.classList.contains(cls);
    closeMenu();
    if (open) kopf.classList.add(cls);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && cls === 'is-sprache') {
      var aktiv = kopf.querySelector('.kopf__sprachwahl [aria-pressed="true"]');
      if (aktiv) aktiv.focus({ preventScroll: true });
    }
  });

  links.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeMenu();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeMenu(); closeDrop(); }
  });

  /* Dropdown Einsatzgebiete: Zeigen oeffnet (nur mit echter Maus),
     Klick schaltet um, Fokus ausserhalb oder Escape schliesst. */
  var drop = kopf.querySelector('.kopf__drop');
  var dropBtn = drop && drop.querySelector('.kopf__droptoggle');
  var dropTimer = null;
  var hover = window.matchMedia('(hover:hover) and (pointer:fine)');
  function setDrop(open) {
    if (!drop) return;
    drop.classList.toggle('is-open', open);
    dropBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function closeDrop() { setDrop(false); }
  if (drop) {
    dropBtn.addEventListener('click', function () { setDrop(!drop.classList.contains('is-open')); });
    drop.addEventListener('mouseenter', function () {
      if (!hover.matches || window.innerWidth <= 1100) return;
      clearTimeout(dropTimer); setDrop(true);
    });
    drop.addEventListener('mouseleave', function () {
      if (!hover.matches || window.innerWidth <= 1100) return;
      clearTimeout(dropTimer); dropTimer = setTimeout(closeDrop, 160);
    });
    drop.addEventListener('focusout', function (e) {
      if (!drop.contains(e.relatedTarget)) closeDrop();
    });
    document.addEventListener('click', function (e) {
      if (!drop.contains(e.target)) closeDrop();
    });
  }

  document.addEventListener('click', function (e) {
    if (!kopf.classList.contains('is-open') && !kopf.classList.contains('is-sprache')) return;
    if (!kopf.contains(e.target)) closeMenu();
  });

  /* Wechsel zwischen mobil und Desktop: offenes Menue schliessen. */
  var warMobil = mobil.matches;
  window.addEventListener('resize', function () {
    if (mobil.matches !== warMobil) { warMobil = mobil.matches; closeMenu(); }
  });

  /* Aktueller Abschnitt: nur fuer die Sprungmarke Technologie. */
  var mark = links.querySelector('a[href="#loesung"]');
  var ziel = document.getElementById('funktion');
  if (mark && ziel && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { mark.classList.toggle('is-here', en.isIntersecting); });
    }, { rootMargin: '-45% 0px -45% 0px' }).observe(ziel);
  }
})();
