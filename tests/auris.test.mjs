// Product page of JAR Auris: downloads, limits, prices and the link from the Christmas film.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readText, exists } from './lib/repo.mjs';

const html = readText('auris/index.html');

test('the page offers macOS, Windows, Linux and Android', () => {
  for (const os of ['mac', 'win', 'linux', 'android']) assert.match(html, new RegExp(`id="dl-${os}" data-os="${os}"`));
  for (const file of ['macOS-arm64.dmg', 'macOS-x64.dmg', 'Windows-x64.exe', 'Linux-x86_64.AppImage', 'Linux-amd64.deb']) assert.ok(html.includes(`releases/latest/download/JAR-Auris-${file}`), file);
  assert.equal(html.match(/<h1[\s>]/g).length, 1);
});

test('limits, storage of recordings and missing certificates stay on the page', () => {
  for (const text of ['Diktieren Sie keine Patientendaten', 'kein Medizinprodukt', 'Wir speichern sie mit dem Text', 'nutzungsbedingungen.html', 'noch kein Apple-Zertifikat', 'noch kein Microsoft-Zertifikat']) assert.ok(html.includes(text), text);
});

test('no id is used twice', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('the hours match the price the Christmas page uses', () => {
  const window = {};
  vm.runInNewContext(readText('weihnachten/config.js'), { window });
  const { CENTS_PER_HOUR, AURIS_URL } = window.JAR_XMAS;
  assert.equal(AURIS_URL, 'https://jar-medical.tech/auris/');
  assert.ok(html.includes(`0,${CENTS_PER_HOUR} €`));
  for (const [, euro, hours] of html.matchAll(/<dt>(\d+) €<\/dt><dd>(\d+) h/g)) assert.equal(Math.floor(euro * 100 / CENTS_PER_HOUR), Number(hours), `${euro} €`);
});

test('the main button follows the device', () => {
  const button = (userAgent, maxTouchPoints = 0) => {
    const span = { textContent: '' };
    const cta = { href: '#download', querySelector: () => span, setAttribute(_n, v) { this.href = v; } };
    const document = { querySelector: (q) => (q === '[data-cta]' ? cta : null), querySelectorAll: () => [] };
    vm.runInNewContext(readText('assets/auris.js'), { window: {}, document, navigator: { userAgent, maxTouchPoints } });
    return cta.href;
  };
  assert.match(button('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), /macOS-arm64\.dmg$/);
  assert.match(button('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), /Windows-x64\.exe$/);
  assert.match(button('Mozilla/5.0 (X11; Linux x86_64)'), /Linux-x86_64\.AppImage$/);
  assert.equal(button('Mozilla/5.0 (Linux; Android 16; Pixel 9) Mobile'), '#dl-android');
  assert.equal(button('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Mobile'), '#download');
  assert.equal(button('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), '#download'); // iPad
  assert.ok(exists('assets/auris.css'));
});
