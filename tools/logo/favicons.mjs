// Renders the PNG favicons from assets/favicon.svg with headless Chrome (macOS path by default):
//   node tools/logo/favicons.mjs            (from the repo root)
// CHROME=/path/to/chrome overrides the browser. Writes favicon-32.png, favicon-192.png, apple-touch-icon.png.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) { console.error(`Chrome not found at ${chrome}; set CHROME`); process.exit(1); }
const svg = readFileSync(resolve('assets/favicon.svg'), 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'favicons-'));
// apple-touch-icon is opaque (iOS fills transparency with black), the others keep the transparent corners.
const out = [['assets/favicon-32.png', 32, false], ['assets/favicon-192.png', 192, false], ['assets/apple-touch-icon.png', 180, true]];
for (const [file, size, opaque] of out) {
  const page = join(dir, `${size}.html`);
  writeFileSync(page, `<!doctype html><style>html,body{margin:0;background:${opaque ? '#fff' : 'transparent'}}` +
    `img{display:block;width:${size}px;height:${size}px}</style><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`);
  const shot = join(dir, `${size}.png`);
  const r = spawnSync(chrome, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${size},${size}`, '--default-background-color=00000000', `--user-data-dir=${join(dir, 'p')}`,
    `--screenshot=${shot}`, `file://${page}`], { stdio: 'ignore', timeout: 60000 });
  if (r.status !== 0 || !existsSync(shot)) { console.error(`render failed for ${file}`); process.exit(1); }
  writeFileSync(resolve(file), readFileSync(shot));
  console.log(file);
}
rmSync(dir, { recursive: true, force: true });
