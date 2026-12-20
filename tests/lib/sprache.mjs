// Which pages are bilingual, and how. Shared by tests/sprache.test.mjs and
// tests/e2e/sprache.spec.mjs; see assets/sprache.js for the mechanism.

/** Pages translated by assets/sprache.js from their own JAR_WOERTER_EN block. */
export const SEITEN_MIT_WOERTERBUCH = [
  'index.html', 'katastrophenschutz.html', 'rettungsdienst.html', 'krankenhaus.html', 'pflegedienst.html',
  'team.html', 'modell-testen.html', 'sprachmodell.html', 'lagebild.html', 'presse.html', 'get-involved.html',
  'pflege/index.html', '404.html',
];

/** Pages with the shared header (assets/kopf.js): language block in #kopfLinks. */
export const KOPF_SEITEN = SEITEN_MIT_WOERTERBUCH.filter((page) => !['pflege/index.html', '404.html'].includes(page));

/**
 * Pages that keep their own translator and only take the language from
 * assets/sprache.js, with the selector of the menu that holds the switch.
 */
export const SEITEN_MIT_EIGENEM_UEBERSETZER = {
  'impressum.html': '#navLinks',
  'datenschutz.html': '#navLinks',
  'nutzungsbedingungen.html': '#navLinks',
  'mitmachen-aufnahme.html': '#navLinks',
  'corporate/index.html': '#navLinks',
  'corporate/dashboard.html': '#navLinks',
  'corporate/course.html': '#navLinks',
  'corporate/admin.html': '#navLinks',
  'corporate/reset.html': '#navLinks',
  'info/index.html': '#navigation',
};

/** Scripts that write text themselves, and the page whose dictionary they use. */
export const SKRIPTE_MIT_TEXT = {
  'assets/modell-testen.js': 'modell-testen.html',
  'assets/get-involved.js': 'get-involved.html',
  'assets/ablauf.js': 'index.html',
  'assets/galerie.js': 'index.html',
};

/** URL path a page is served at. */
export function pfad(page) {
  return '/' + page.replace(/(^|\/)index\.html$/, '$1');
}
