/* Bildbetrachter im Medienraum (presse.html). Verbessert die einfachen Links
   auf die grossen Dateien: oeffnet sie in einem <dialog>, mit Pfeiltasten,
   Knoepfen und Escape. Ohne JavaScript oder <dialog> oeffnen die Links die
   Datei direkt. */
(function () {
  'use strict';
  var dlg = document.getElementById('pressLb');
  var links = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  if (!dlg || !links.length || typeof dlg.showModal !== 'function') return;

  var img = dlg.querySelector('img');
  var cap = document.getElementById('pressLbCap');
  var credit = document.getElementById('pressLbCredit');
  var count = document.getElementById('pressLbCount');
  var at = 0;

  function show(i) {
    at = (i + links.length) % links.length;
    var fig = links[at].closest('figure');
    var text = fig.querySelector('.p-bild__text').textContent;
    img.src = links[at].href;
    img.alt = text;
    cap.textContent = text;
    credit.textContent = fig.querySelector('.p-bild__quelle').textContent;
    count.textContent = (at + 1) + ' / ' + links.length;
  }

  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      show(i);
      dlg.showModal();
    });
  });
  dlg.addEventListener('click', function (e) {
    var b = e.target.closest('[data-lb]');
    if (b) {
      if (b.dataset.lb === 'close') dlg.close();
      else show(at + (b.dataset.lb === 'next' ? 1 : -1));
    } else if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') show(at + 1);
    else if (e.key === 'ArrowLeft') show(at - 1);
  });
  dlg.addEventListener('close', function () {
    img.removeAttribute('src');
    links[at].focus();
  });
})();
