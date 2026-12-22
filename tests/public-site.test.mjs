import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readText, exists, htmlFiles } from './lib/repo.mjs';
import { i18nKeys } from './lib/html.mjs';
import { SEITEN_MIT_WOERTERBUCH } from './lib/sprache.mjs';

export const PUBLIC_PAGES = ['index.html', 'krankenhaus.html', 'pflegedienst.html', 'katastrophenschutz.html', 'rettungsdienst.html', 'team.html', 'mitmachen-aufnahme.html', 'impressum.html', 'datenschutz.html', 'nutzungsbedingungen.html'];

// Die Seiten im Clinical-Grid-Design tragen kein data-i18n: assets/sprache.js
// uebersetzt sie aus dem Woerterbuch am Seitenende (tests/sprache.test.mjs und
// tests/e2e/sprache.spec.mjs). Die uebrigen Seiten behalten ihren eigenen
// Uebersetzer und werden hier auf vollstaendige Uebersetzungen geprueft.

test('every public page has parseable scripts and complete English translations', () => {
  for (const page of PUBLIC_PAGES) {
    const html = readText(page);
    const scripts = [...html.matchAll(/<script(?!\s+type="application\/ld\+json")(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
    for (const [, script] of scripts) new vm.Script(script, { filename: page });
    if (SEITEN_MIT_WOERTERBUCH.includes(page)) {
      assert.doesNotMatch(html, /data-i18n=/, `${page} is translated by assets/sprache.js, not data-i18n`);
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

// "Mitmachen" (mitmachen.html) hiess ab 12.12.2026 "Modell testen"
// (modell-testen.html). Seit 22.12.2026 testet man das Modell im Dashboard; beide
// alten Adressen leiten dorthin weiter, die alte Vorschau ueber modell-testen.html.
const PLAYGROUND = 'https://dashboard.jar-medical.tech/#playground';
const MOVED = { 'mitmachen.html': '/modell-testen.html' };
const PREVIEW_PAGES = [...PUBLIC_PAGES, 'mitmachen.html'];

test('all former preview pages redirect publicly and preserve URL suffixes', () => {
  for (const page of PREVIEW_PAGES) {
    const html = readText(`website-preview/${page}`);
    const destination = MOVED[page] || (page === 'index.html' ? '/' : `/${page}`);
    assert.ok(html.includes(`url=${destination}`));
    assert.ok(html.includes('location.search + location.hash'));
  }
});

test('the old Mitmachen and Modell testen addresses forward to the dashboard playground, and nothing links to them', () => {
  for (const page of ['mitmachen.html', 'modell-testen.html']) {
    const html = readText(page);
    assert.ok(html.includes(`<meta http-equiv="refresh" content="0; url=${PLAYGROUND}">`), page);
    assert.ok(html.includes(`<link rel="canonical" href="${PLAYGROUND}">`), page);
    assert.ok(html.includes(`<a href="${PLAYGROUND}">`), `${page}: visible link`);
    assert.match(html, /<meta name="robots" content="noindex">/, page);
    assert.ok(!readText('sitemap.xml').includes(page), `${page} must stay out of sitemap.xml`);
  }
  const linking = htmlFiles().filter(page => page !== 'website-preview/mitmachen.html'
    && /href="[^"]*(?:mitmachen|modell-testen)\.html[^"]*"/.test(readText(page)));
  assert.deepEqual(linking, [], `link to ${PLAYGROUND} instead`);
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
