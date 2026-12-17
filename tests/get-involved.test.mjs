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
  assert.match(html, /Stop Current Process/);
  assert.match(html, /Pause 4h/);
  assert.match(html, /Uninstall App/);
  assert.match(html, /Ed25519/);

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
  assert.equal(app.name, 'J.A.R. Compute');
});

test('get-involved.html stays unlisted from the main landing page and other nav bars for now', () => {
  for (const page of ['index.html', 'modell-testen.html', 'team.html', 'katastrophenschutz.html']) {
    const html = readText(page);
    assert.doesNotMatch(html, /href="get-involved\.html"/, `${page} should not link to get-involved.html while unlisted`);
  }
});
