import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readText, exists } from './lib/repo.mjs';

test('get-involved.html exists, parses cleanly, and covers macOS, Windows, and Linux downloads', () => {
  assert.equal(exists('get-involved.html'), true);
  assert.equal(exists('assets/get-involved.css'), true);
  assert.equal(exists('assets/get-involved.js'), true);

  const html = readText('get-involved.html');
  assert.match(html, /data-gi-os="mac"/);
  assert.match(html, /data-gi-os="win"/);
  assert.match(html, /data-gi-os="linux"/);
  assert.match(html, /JAR Auris · Version 1/);
  assert.match(html, /Uninstall JAR Auris/);
  assert.match(html, /Ed25519/);
  // The limits and the missing certificates stay on the page.
  assert.match(html, /Diktieren Sie keine Patientendaten/);
  assert.match(html, /kein Medizinprodukt/);
  assert.match(html, /noch kein Apple-Zertifikat/);
  assert.match(html, /noch kein Microsoft-Zertifikat/);

  // Parse inline scripts and external get-involved.js
  const scripts = [...html.matchAll(/<script(?!\s+type="application\/ld\+json")(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
  for (const [, script] of scripts) {
    if (script.trim()) new vm.Script(script, { filename: 'get-involved.html' });
  }
  new vm.Script(readText('assets/get-involved.js'), { filename: 'assets/get-involved.js' });

  // Verify JSON-LD SoftwareApplication metadata
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const graph = JSON.parse(ld)['@graph'];
  const app = graph.find((n) => n['@type'] === 'SoftwareApplication');
  assert.ok(app, 'Missing SoftwareApplication JSON-LD node');
  assert.equal(app.name, 'JAR Auris');
});

test('the main button offers the installer for the computer, and none on phones', () => {
  const button = (userAgent) => {
    const label = { textContent: 'App herunterladen' };
    const cta = { href: '#download', setAttribute(_name, value) { this.href = value; } };
    const document = {
      querySelector: (q) => ({ '[data-gi-primary-cta]': cta, '[data-gi-primary-label]': label })[q] || null,
      querySelectorAll: () => [],
    };
    vm.runInNewContext(readText('assets/get-involved.js'), { window: {}, document, navigator: { userAgent } });
    return cta.href.split('/').pop();
  };
  assert.match(button('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), /macOS-arm64\.dmg$/);
  assert.match(button('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), /Windows-x64\.exe$/);
  assert.match(button('Mozilla/5.0 (X11; Linux x86_64)'), /Linux-x86_64\.AppImage$/);
  assert.equal(button('Mozilla/5.0 (Linux; Android 16; Pixel 9) Mobile'), '#download');
  assert.equal(button('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Mobile'), '#download');
});

test('get-involved.html stays unlisted from the main landing page and other nav bars for now', () => {
  for (const page of ['index.html', 'team.html', 'katastrophenschutz.html']) {
    const html = readText(page);
    assert.doesNotMatch(html, /href="get-involved\.html"/, `${page} should not link to get-involved.html while unlisted`);
  }
});
