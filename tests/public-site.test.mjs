import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readText, exists, htmlFiles } from './lib/repo.mjs';
import { i18nKeys } from './lib/html.mjs';

export const PUBLIC_PAGES = ['index.html', 'krankenhaus.html', 'pflegedienst.html', 'katastrophenschutz.html', 'rettungsdienst.html', 'modell-testen.html', 'team.html', 'mitmachen-aufnahme.html', 'impressum.html', 'datenschutz.html', 'nutzungsbedingungen.html'];

// Die Seiten im Clinical-Grid-Design sind deutsch-only, wie die Startseite seit
// dem 05.12.2026. Sie tragen kein data-i18n und keine Uebersetzungsdatei; die
// uebrigen Seiten behalten ihren Sprachumschalter und werden weiter geprueft.
export const DEUTSCH_ONLY = ['index.html', 'katastrophenschutz.html', 'rettungsdienst.html', 'krankenhaus.html', 'pflegedienst.html', 'modell-testen.html', 'team.html'];

test('every public page has parseable scripts and complete English translations', () => {
  for (const page of PUBLIC_PAGES) {
    const html = readText(page);
    const scripts = [...html.matchAll(/<script(?!\s+type="application\/ld\+json")(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
    for (const [, script] of scripts) new vm.Script(script, { filename: page });
    // index.html wurde auf die neue Startseite umgestellt: sie ist deutsch-only
    // und traegt keine i18n-Datei mehr. Die uebrigen oeffentlichen Seiten sind
    // unveraendert und werden weiter auf vollstaendige Uebersetzungen geprueft.
    if (DEUTSCH_ONLY.includes(page)) {
      assert.doesNotMatch(html, /data-i18n=/, `${page} should not carry untranslated i18n keys`);
      continue;
    }
    const dictionaryScript = scripts.find(([, s]) => s.startsWith('/* js/i18n.js */'))[1];
    const context = { window: {} };
    vm.runInNewContext(dictionaryScript, context);
    const dict = context.window.JAR_I18N.en;
    const missing = i18nKeys(html).filter(key => !dict[key]);
    assert.deepEqual(missing, [], `${page}: missing English copy`);
    assert.match(html, /<main\b/);
    assert.doesNotMatch(html, /(?:jar\.preview\.pw|Vorschau geschützt|type="password"|src="blob:)/);
  }
});

// Seit 12.12.2026 heisst "Mitmachen" (mitmachen.html) "Modell testen"
// (modell-testen.html). Die alte Adresse und ihre Vorschau leiten dorthin weiter.
const MOVED = { 'mitmachen.html': '/modell-testen.html' };
const PREVIEW_PAGES = PUBLIC_PAGES.map(page => page === 'modell-testen.html' ? 'mitmachen.html' : page);

test('all former preview pages redirect publicly and preserve URL suffixes', () => {
  for (const page of PREVIEW_PAGES) {
    const html = readText(`website-preview/${page}`);
    const destination = MOVED[page] || (page === 'index.html' ? '/' : `/${page}`);
    assert.ok(html.includes(`url=${destination}`));
    assert.ok(html.includes('location.search + location.hash'));
  }
});

test('the old Mitmachen address forwards to Modell testen, and nothing links to it', () => {
  const html = readText('mitmachen.html');
  assert.match(html, /<meta http-equiv="refresh" content="0; url=\/modell-testen\.html">/);
  assert.ok(html.includes("location.replace('/modell-testen.html' + location.search + location.hash)"));
  assert.match(html, /<link rel="canonical" href="https:\/\/jar-medical\.tech\/modell-testen\.html">/);
  const linking = htmlFiles().filter(page => !['mitmachen.html', 'website-preview/mitmachen.html'].includes(page)
    && /href="[^"]*mitmachen\.html[^"]*"/.test(readText(page)));
  assert.deepEqual(linking, [], 'link to modell-testen.html instead');
});

test('no deployed HTML page requires the old preview password', () => {
  for (const page of htmlFiles()) {
    assert.doesNotMatch(readText(page), /(?:jar\.preview\.pw|Vorschau geschützt|PBKDF2)/, page);
  }
});

test('the archived homepage and its localized diagrams remain available', () => {
  assert.match(readText('website_old/index.html'), /id="conceptImage"/);
  for (const language of ['de', 'en', 'fr', 'es', 'it', 'pt', 'zh']) {
    assert.ok(exists(`website_old/jar-concept-${language}.png`));
  }
  assert.match(readText('website_old/index.html'), /href="\/demo\/"/);
});
