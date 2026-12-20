import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readText } from './lib/repo.mjs';

// Run the shipped page script at its browser boundary. The language itself is
// decided by assets/sprache.js (tests/sprache.test.mjs); info.js only follows
// it, so here JAR_SPRACHE is a stand-in that answers when the test says so.
function openInfo({ locale = 'en-US', sprache } = {}) {
  const storage = new Map();
  const makeNode = (extra = {}) => ({
    innerHTML: '', textContent: '', dataset: {},
    attributes: {}, listeners: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, listener) { this.listeners[name] = listener; },
    classList: { remove() {}, contains() { return false; }, toggle() { return true; } },
    ...extra,
  });
  const title = makeNode({ innerHTML: 'Mehr Zeit am Menschen.', dataset: { copy: 'hero_title' } });
  const nodes = new Map([
    ['meta[name="description"]', makeNode({ content: 'Beschreibung' })],
    ['.example-tabs', makeNode()],
    ['.nav', makeNode()], ['.menu-toggle', makeNode()], ['.nav-links', makeNode()],
  ]);
  const document = {
    title: 'J.A.R. Medical', documentElement: { lang: 'de' },
    querySelector: selector => nodes.get(selector),
    querySelectorAll: selector => selector === '[data-copy]' ? [title] : [],
    getElementById: () => makeNode(), addEventListener() {},
  };
  const requests = [];
  vm.runInNewContext(readText('info/info.js'), {
    document, navigator: { language: locale },
    window: { JAR_SPRACHE: sprache, matchMedia: () => ({ matches: true, addEventListener() {} }) },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    fetch: url => { requests.push(url); return new Promise(() => {}); },
  });
  return { document, title, storage, requests };
}

/** A stand-in for assets/sprache.js that decides when told to. */
function sprache() {
  const waiting = [];
  return {
    bereit: fn => waiting.push(fn),
    decide: lang => waiting.splice(0).forEach(fn => fn(lang)),
  };
}

test('the page shows the language assets/sprache.js decides on', () => {
  const site = sprache();
  const page = openInfo({ locale: 'de-DE', sprache: site });
  site.decide('en');
  assert.equal(page.document.documentElement.lang, 'en');
  assert.match(page.document.title, /^About J\.A\.R\. Medical/);
  assert.match(page.title.innerHTML, /More time/);
});

test('German stays German, whatever the browser says', () => {
  const site = sprache();
  const page = openInfo({ locale: 'en-US', sprache: site });
  site.decide('de');
  assert.equal(page.document.documentElement.lang, 'de');
  assert.equal(page.title.innerHTML, 'Mehr Zeit am Menschen.');
});

test('the page neither asks for the country nor saves anything itself', () => {
  const site = sprache();
  const page = openInfo({ sprache: site });
  site.decide('en');
  assert.deepEqual(page.requests, []);
  assert.equal(page.storage.size, 0);
});

test('without assets/sprache.js the browser language is the fallback', () => {
  assert.equal(openInfo({ locale: 'en-US' }).document.documentElement.lang, 'en');
  assert.equal(openInfo({ locale: 'de-DE' }).document.documentElement.lang, 'de');
});
