// German and English on every page: the decision logic of assets/sprache.js
// run at its browser boundary, and the markup every bilingual page needs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readText } from './lib/repo.mjs';
import { SEITEN_MIT_WOERTERBUCH, KOPF_SEITEN, SEITEN_MIT_EIGENEM_UEBERSETZER, SKRIPTE_MIT_TEXT } from './lib/sprache.mjs';

const NOW = Date.parse('2026-12-18T12:00:00Z');
const HOUR = 60 * 60 * 1000;
const WARTEN = 'jar-sprache-warten';

function openSprache({ search = '', path = '/team.html', stored = {}, languages = ['en-US'], lookup, woerter } = {}) {
  const storage = new Map(Object.entries(stored));
  const classes = new Set();
  const root = {
    attributes: {},
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c) },
    setAttribute(name, value) { this.attributes[name] = value; },
  };
  const body = { tagName: 'BODY', attributes: [], firstChild: null, getAttribute: () => null };
  const document = {
    readyState: 'complete', documentElement: root, head: { appendChild() {} }, body, title: 'Titel',
    createElement: () => ({}), addEventListener() {}, dispatchEvent() {},
    querySelector: () => null, querySelectorAll: () => [],
  };
  const requests = [];
  const timers = new Map();
  const navigations = [];
  const href = 'https://jar-medical.tech' + path + search;
  const location = {
    href, search, protocol: 'https:',
    reload: () => navigations.push('reload'), replace: (url) => navigations.push(url),
  };
  const context = {
    document, location, navigator: { languages, language: languages[0] }, console, URL, JSON,
    JAR_WOERTER_EN: woerter,
    localStorage: { getItem: (k) => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, String(v)) },
    fetch: (url, options) => {
      requests.push(url);
      return lookup ? lookup(options) : Promise.resolve({ ok: true, text: async () => 'fl=1\nloc=DE\n' });
    },
    setTimeout: (callback) => { const id = timers.size + 1; timers.set(id, callback); return id; },
    clearTimeout: (id) => timers.delete(id),
    Date: { now: () => NOW },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(readText('assets/sprache.js'), context);
  return {
    api: context.JAR_SPRACHE, storage, requests, timers, classes, root, navigations,
    timeout: () => [...timers.values()].forEach((callback) => callback()),
  };
}

const country = (code) => async () => ({ ok: true, text: async () => `fl=1\nh=jar-medical.tech\nloc=${code}\n` });
const settled = () => new Promise((resolve) => setImmediate(resolve));

test('a visitor in Germany gets German, even with an English browser and an old automatic jar.lang', async () => {
  // The old legal pages wrote jar.lang on every visit, so it is no choice.
  const page = openSprache({ stored: { 'jar.lang': 'en' } });
  await settled();
  assert.equal(page.api.lang, 'de');
  assert.equal(page.root.attributes.lang, 'de');
  assert.deepEqual(page.requests, ['/cdn-cgi/trace']);
  assert.equal(page.storage.has('jar.sprache'), false, 'the country must not become a saved choice');
  assert.equal(JSON.parse(page.storage.get('jar.lang.auto')).lang, 'de');
  assert.equal(page.classes.has(WARTEN), false, 'the page is shown again');
  assert.equal(page.timers.size, 0);
});

for (const code of ['AT', 'CH', 'LI']) {
  test(`a visitor from ${code} gets German too`, async () => {
    const page = openSprache({ lookup: country(code) });
    await settled();
    assert.equal(page.api.lang, 'de');
  });
}

test('everyone else gets English, even with a German browser', async () => {
  const page = openSprache({ languages: ['de-DE'], lookup: country('US') });
  await settled();
  assert.equal(page.api.lang, 'en');
  assert.equal(page.root.attributes.lang, 'en');
});

test('a choice made in the menu wins over the country, without asking for it', () => {
  const page = openSprache({ stored: { 'jar.sprache': 'en' } });
  assert.equal(page.api.lang, 'en');
  assert.deepEqual(page.requests, []);
});

test('a choice made earlier on /info/ counts as a choice', () => {
  const page = openSprache({ stored: { 'jar.info.language': 'en' } });
  assert.equal(page.api.lang, 'en');
  assert.deepEqual(page.requests, []);
});

test('?lang= in the address wins and is remembered', () => {
  const page = openSprache({ search: '?lang=en', stored: { 'jar.sprache': 'de' } });
  assert.equal(page.api.lang, 'en');
  assert.equal(page.storage.get('jar.sprache'), 'en');
});

test('the country answer is reused for six hours, then asked again', () => {
  const fresh = openSprache({ stored: { 'jar.lang.auto': JSON.stringify({ lang: 'en', t: NOW - HOUR }) } });
  assert.equal(fresh.api.lang, 'en');
  assert.deepEqual(fresh.requests, []);
  const old = openSprache({ stored: { 'jar.lang.auto': JSON.stringify({ lang: 'en', t: NOW - 7 * HOUR }) } });
  assert.deepEqual(old.requests, ['/cdn-cgi/trace']);
});

test('without a country the browser language decides, and nothing is remembered', async () => {
  for (const [languages, expected] of [[['de-AT'], 'de'], [['en-US'], 'en'], [['fr-FR'], 'en']]) {
    const page = openSprache({ languages, lookup: async () => { throw new Error('offline'); } });
    await settled();
    assert.equal(page.api.lang, expected, languages[0]);
    assert.equal(page.storage.has('jar.lang.auto'), false);
    assert.equal(page.timers.size, 0);
  }
});

test('a stalled lookup keeps the page hidden only until the timeout', () => {
  const page = openSprache({ lookup: () => new Promise(() => {}) });
  assert.equal(page.api.lang, null);
  assert.equal(page.classes.has(WARTEN), true, 'no flash of the wrong language');
  page.timeout();
  assert.equal(page.api.lang, 'en');
  assert.equal(page.classes.has(WARTEN), false);
});

test('pages with their own translator get the language once it is decided', () => {
  const page = openSprache({ lookup: () => new Promise(() => {}) });
  const seen = [];
  page.api.bereit((lang) => seen.push(lang));
  assert.deepEqual(seen, []);
  page.timeout();
  page.api.bereit((lang) => seen.push('late ' + lang));
  assert.deepEqual(seen, ['en', 'late en']);
});

test('choosing in the menu saves the choice everywhere and reloads without ?lang', () => {
  const page = openSprache({ search: '?lang=de&x=1' });
  page.api.set('en');
  assert.equal(page.storage.get('jar.sprache'), 'en');
  assert.equal(page.storage.get('jar.info.language'), 'en');
  assert.equal(page.storage.get('jar.lang'), 'en');
  assert.deepEqual(page.navigations, ['https://jar-medical.tech/team.html?x=1']);
});

test('t() passes German through in German and looks it up in English', () => {
  const woerter = { Titel: 'Title', Kopieren: 'Copy' };
  const de = openSprache({ stored: { 'jar.sprache': 'de' }, woerter });
  assert.equal(de.api.t('Kopieren'), 'Kopieren');
  const en = openSprache({ stored: { 'jar.sprache': 'en' }, woerter });
  assert.equal(en.api.t('Kopieren'), 'Copy');
  assert.equal(en.api.t('Unbekannt'), 'Unbekannt');
  assert.deepEqual([...en.api.fehlend], ['Unbekannt']);
});

/* ---- Markup ------------------------------------------------------------- */

const ALL_PAGES = [...SEITEN_MIT_WOERTERBUCH, ...Object.keys(SEITEN_MIT_EIGENEM_UEBERSETZER)];

test('every bilingual page loads assets/sprache.js in its head, not deferred', () => {
  for (const page of ALL_PAGES) {
    const head = readText(page).split('</head>')[0];
    assert.match(head, /<script src="[^"]*assets\/sprache\.js\?v=[\w.]+"><\/script>/, page);
  }
});

/** The markup of the element that opens with the given id, up to its </nav>. */
function menu(html, id) {
  const start = html.search(new RegExp(`<nav[^>]*\\bid="${id}"`));
  assert.ok(start >= 0, `no <nav id="${id}">`);
  return html.slice(start, html.indexOf('</nav>', start));
}

test('the language switch sits in the menu behind the burger on every page, and only there', () => {
  const where = { ...Object.fromEntries(KOPF_SEITEN.map((page) => [page, '#kopfLinks'])), ...SEITEN_MIT_EIGENEM_UEBERSETZER, 'pflege/index.html': '#navigation' };
  for (const [page, selector] of Object.entries(where)) {
    const html = readText(page);
    const inMenu = menu(html, selector.slice(1));
    for (const lang of ['de', 'en']) assert.match(inMenu, new RegExp(`<button type="button" data-sprache="${lang}"`), `${page}: ${lang} button`);
    assert.equal((html.match(/data-sprache="(?:de|en)"/g) || []).length, 2, `${page}: one switch only`);
    assert.doesNotMatch(html, /class="langswitch|data-language=|class="languages"/, `${page}: old switch in the bar`);
  }
});

function dictionary(page) {
  const html = readText(page);
  const start = html.indexOf('<!-- Englisch (assets/sprache.js) -->');
  assert.ok(start >= 0, `${page}: no dictionary block`);
  const block = html.slice(start, html.indexOf('<!-- /Englisch -->', start));
  const source = block.slice(block.indexOf('<script>') + 8, block.lastIndexOf('</script>'));
  const context = { window: {} };
  vm.runInNewContext(source, context, { filename: page });
  return { source, words: context.window.JAR_WOERTER_EN };
}

test('every dictionary parses, has no key twice and only holds strings', () => {
  for (const page of SEITEN_MIT_WOERTERBUCH) {
    const { source, words } = dictionary(page);
    assert.ok(Object.keys(words).length > 0, page);
    const keys = [...source.matchAll(/^\s*'((?:[^'\\\n]|\\.)*)':/gm)].map((m) => m[1]);
    const twice = keys.filter((key, i) => keys.indexOf(key) !== i);
    assert.deepEqual(twice, [], `${page}: keys listed twice`);
    for (const [key, value] of Object.entries(words)) assert.equal(typeof value, 'string', `${page}: ${key}`);
  }
});

test('text that scripts write themselves is in the dictionary of their page', () => {
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  for (const [script, page] of Object.entries(SKRIPTE_MIT_TEXT)) {
    const keys = new Set(Object.keys(dictionary(page).words).map(norm));
    const source = readText(script).replace(/^\s*\/\/.*$/gm, '');
    const literals = [...source.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1]);
    // German UI text: words and a space or an umlaut. Selectors, media queries
    // and the spoken German quotes („…“) of the exercise film are no UI text.
    const missing = [...new Set(literals)].filter((s) => /[a-zäöüß]{3,}/.test(s) && /\s|[ÄÖÜäöüß]/.test(s)
      && !/^[.(#„]/.test(s) && !/--/.test(s) && s !== 'use strict' && !keys.has(norm(s)));
    assert.deepEqual(missing, [], `${script}: add these to the dictionary of ${page} (and wrap them in T())`);
  }
});
