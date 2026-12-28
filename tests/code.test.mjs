// The gift-code page /code/: reading codes, amounts and hours, and the same settings as on the film page.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readText } from './lib/repo.mjs';

function settings(file, name) {
  const window = {};
  vm.runInNewContext(readText(file), { window });
  return window[name];
}
const window = { JAR_CODE: settings('code/config.js', 'JAR_CODE') };
vm.runInNewContext(readText('code/logic.js'), { window, decodeURIComponent });
const L = window.JAR_CODE_LOGIC;
const plain = (value) => JSON.parse(JSON.stringify(value));

test('codes are read the way people type and print them', () => {
  for (const text of ['K7QM4XPA9TRW', 'JAR-K7QM-4XPA-9TRW', ' jar k7qm 4xpa 9trw ', 'JAR–K7QM–4XPA–9TRW']) assert.equal(L.parse(text), 'K7QM4XPA9TRW', text);
  assert.equal(L.parse('JAR-OIL0-1111-2222'), '011011112222', 'O, I and L are read as 0 and 1');
  for (const text of ['', null, undefined, 'JAR-K7QM', 'K7QM4XPA9TRWX', 'K7QM4XPA9TRU']) assert.equal(L.parse(text), null, String(text));
  assert.equal(L.format('K7QM4XPA9TRW'), 'JAR-K7QM-4XPA-9TRW');
});

test('the link carries the code after #c=, and a broken link does not stop the page', () => {
  assert.deepEqual(plain(L.fromHash('#c=JAR-K7QM-4XPA-9TRW')), { found: true, code: 'K7QM4XPA9TRW', text: 'JAR-K7QM-4XPA-9TRW' });
  assert.deepEqual(plain(L.fromHash('#c=JAR-K7QM')), { found: true, code: null, text: 'JAR-K7QM' });
  assert.deepEqual(plain(L.fromHash('#c=%E0%A4')), { found: true, code: null, text: '%E0%A4' });
  assert.equal(L.fromHash('').found, false);
  assert.equal(L.fromHash('#main').found, false);
});

test('amounts, credits and hours', () => {
  assert.equal(L.euro(3000, 'de'), '30 €');
  assert.equal(L.euro(750, 'de'), '7,50 €');
  assert.equal(L.euro(3000, 'en'), '€30');
  assert.equal(L.euro(750, 'en'), '€7.50');
  assert.equal(L.credits(3000, 'de'), '300');
  assert.deepEqual(plain(L.time(3000, 19)), { n: 157, unit: 'hours' });
  assert.deepEqual(plain(L.time(3000, 39)), { n: 76, unit: 'hours' });
  assert.deepEqual(plain(L.time(20, 19)), { n: 1, unit: 'hour' });
  assert.deepEqual(plain(L.time(19, 39)), { n: 29, unit: 'minutes' });
});

test('the answer of the database is read carefully', () => {
  const ok = { status: 'ok', euro_cents: 3000, name: ' Klasse Q12 ', services: ['compute', 'eu'] };
  assert.deepEqual(plain(L.read(ok)), { status: 'ok', cents: 3000, name: 'Klasse Q12', dashboard: true, auris: true });
  assert.equal(L.read({ ...ok, services: ['compute'] }).dashboard, false, 'a code for JAR Auris only pays for nothing in the dashboard');
  assert.equal(L.read({ ...ok, services: ['eu'] }).auris, false);
  assert.deepEqual(plain(L.read({ ...ok, services: null, name: null })), { status: 'ok', cents: 3000, name: '', dashboard: true, auris: true });
  assert.equal(L.read({ status: 'invalid' }).status, 'invalid');
  for (const answer of [null, 'x', {}, { status: 'ok' }, { status: 'ok', euro_cents: 0 }, { status: 'new', euro_cents: 100 }]) assert.equal(L.read(answer).status, 'offline', JSON.stringify(answer));
});

test('film page and gift page use the same database, prices and dashboard', () => {
  const film = settings('weihnachten/config.js', 'JAR_XMAS');
  for (const key of ['SUPABASE_URL', 'SUPABASE_KEY', 'VALUE_FUNCTION', 'CREDITS_PER_EURO', 'MODELS', 'CENTS_PER_HOUR', 'DASHBOARD']) {
    assert.deepEqual(plain(window.JAR_CODE[key]), plain(film[key]), key);
  }
  const year = settings('silvester/config.js', 'JAR_YEAR'); // names the models without a price, so it has no MODELS
  for (const key of ['SUPABASE_URL', 'SUPABASE_KEY', 'VALUE_FUNCTION', 'CREDITS_PER_EURO', 'CENTS_PER_HOUR', 'DASHBOARD', 'AURIS_URL']) {
    assert.deepEqual(plain(year[key]), plain(film[key]), `silvester: ${key}`);
  }
});

test('the New Year page stays private and may load its film', () => {
  const html = readText('silvester/index.html');
  assert.match(html, /<meta name="robots" content="noindex/);
  assert.match(html, /<meta name="referrer" content="no-referrer">/);
  assert.ok(!readText('sitemap.xml').includes('/silvester/'));
  const { origin } = new URL(settings('silvester/config.js', 'JAR_YEAR').MEDIA);
  for (const rule of ['media-src', 'connect-src']) assert.match(html, new RegExp(`${rule} [^;]*${origin.replaceAll('.', '\\.')}`), rule);
});

test('the day a code was created decides which gift page the admin page links to', () => {
  const admin = readText('corporate/js/pages/admin.js'), at = admin.indexOf('const NEW_YEAR_FROM');
  const lines = admin.slice(at).split('\n').slice(0, 3).join('\n');
  const link = vm.runInNewContext(`${lines}; giftLink`, { URL, Date, encodeURIComponent, location: { href: 'https://jar-medical.tech/corporate/admin.html' } });
  for (const [created_at, page] of [['2026-12-28T22:59:59+00:00', 'weihnachten'], ['2026-12-28T23:00:00+00:00', 'silvester'], ['2027-01-07T22:59:59+00:00', 'silvester'], ['2027-01-07T23:00:00+00:00', 'code']]) {
    assert.equal(link({ created_at }, 'K7QM4XPA9TRW'), `https://jar-medical.tech/${page}/#c=K7QM4XPA9TRW`, created_at);
  }
});

test('every text exists in German and English', () => {
  const source = readText('code/page.js');
  const [, de, en] = /const TEXT = \{\s*de: \{([\s\S]*?)\n    \},\s*en: \{([\s\S]*?)\n    \},/.exec(source);
  const keys = (block) => Object.keys(vm.runInNewContext(`({${block}})`)).sort();
  assert.deepEqual(keys(de), keys(en));
  const used = [...readText('code/index.html').matchAll(/data-t="([^"]+)"/g)].map((m) => m[1]);
  for (const key of used) assert.ok(keys(de).includes(key), key);
});

test('the gift page stays private: not found by search engines, nothing in the address passed on', () => {
  const html = readText('code/index.html');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /<meta name="referrer" content="no-referrer">/);
  assert.match(html, /Content-Security-Policy" content="default-src 'none'/);
  assert.ok(!readText('sitemap.xml').includes('/code/'));
});
