// Builds the site for GitHub Pages and checks it.
// Runs only inside GitHub Actions. You never run this yourself.
//
// 1. Copies the "site" folder to "dist".
// 2. Fills in the placeholders (__SITE_URL__, __BASE_PATH__, __BUILD_ID__, __BUILD_DATE__).
// 3. Checks that the manifest, icons, service worker and local links are valid.
// A problem that would ship a broken site stops the build with a plain-English message.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, posix, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const SRC = resolve(process.env.SRC_DIR || 'site');
const OUT = resolve(process.env.OUT_DIR || 'dist');

const problems = [];
const fail = (message) => problems.push(message);
const ok = (message) => console.log(`  ok  ${message}`);

function siteUrl() {
  let url = (process.env.SITE_URL || '').trim();
  if (!url && process.env.GITHUB_REPOSITORY) {
    const [owner, repo] = process.env.GITHUB_REPOSITORY.split('/');
    url = repo.toLowerCase() === `${owner.toLowerCase()}.github.io`
      ? `https://${owner.toLowerCase()}.github.io/`
      : `https://${owner.toLowerCase()}.github.io/${repo}/`;
  }
  if (!url) url = 'http://localhost:8080/';
  if (!url.endsWith('/')) url += '/';
  return url;
}

const SITE_URL = siteUrl();
const BASE_PATH = new URL(SITE_URL).pathname;
const BUILD_ID = (process.env.BUILD_ID || process.env.GITHUB_SHA || String(Date.now())).slice(0, 12);
const BUILD_DATE = new Date().toISOString().slice(0, 10);
const TOKENS = { __SITE_URL__: SITE_URL, __BASE_PATH__: BASE_PATH, __BUILD_ID__: BUILD_ID, __BUILD_DATE__: BUILD_DATE };

console.log('Building Digital Clock');
console.log(`  site url : ${SITE_URL}`);
console.log(`  base path: ${BASE_PATH}`);
console.log(`  build id : ${BUILD_ID}`);

if (!existsSync(SRC)) {
  console.error(`\nThe "${SRC}" folder is missing. Extract the ZIP again so the "site" folder sits at the top of the repository.`);
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(SRC, OUT, { recursive: true });

const TEXT_EXT = new Set(['.html', '.js', '.css', '.xml', '.txt', '.webmanifest', '.json', '.svg']);
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}
const files = walk(OUT);

for (const file of files) {
  if (!TEXT_EXT.has(extname(file))) continue;
  let text = readFileSync(file, 'utf8');
  let changed = text;
  for (const [token, value] of Object.entries(TOKENS)) changed = changed.split(token).join(value);
  if (changed !== text) writeFileSync(file, changed);
  const leftover = changed.match(/__[A-Z_]{3,}__/g);
  if (leftover && !file.endsWith('LICENSE-Inter.txt')) fail(`${rel(file)} still contains an unfilled placeholder: ${[...new Set(leftover)].join(', ')}`);
}
function rel(file) { return file.slice(OUT.length + 1).split('\\').join('/'); }

// 1. Required files
console.log('\nChecking required files');
for (const name of ['index.html', '404.html', 'offline.html', 'manifest.webmanifest', 'sw.js', 'robots.txt', 'sitemap.xml', 'favicon.svg', 'favicon.ico']) {
  if (existsSync(join(OUT, name))) ok(name); else fail(`Required file is missing from the "site" folder: ${name}`);
}

// 2. Manifest and icons
console.log('\nChecking the app manifest');
function pngSize(file) {
  const buf = readFileSync(file);
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') return null;
  return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
}
try {
  const manifest = JSON.parse(readFileSync(join(OUT, 'manifest.webmanifest'), 'utf8'));
  for (const key of ['name', 'short_name', 'start_url', 'scope', 'display', 'icons']) {
    if (!manifest[key]) fail(`manifest.webmanifest is missing "${key}"`);
  }
  const check = (list, kind) => (list || []).forEach((item) => {
    const path = join(OUT, item.src);
    if (!existsSync(path)) { fail(`manifest.webmanifest points to a ${kind} that does not exist: ${item.src}`); return; }
    if (item.type === 'image/png') {
      const real = pngSize(path);
      if (real !== item.sizes) fail(`${item.src} is ${real || 'not a PNG'} but the manifest says ${item.sizes}`);
    }
  });
  check(manifest.icons, 'icon');
  check(manifest.screenshots, 'screenshot');
  (manifest.shortcuts || []).forEach((s) => check(s.icons, 'shortcut icon'));
  const sizes = (manifest.icons || []).map((i) => `${i.sizes}:${i.purpose || 'any'}`);
  for (const need of ['192x192:any', '512x512:any', '512x512:maskable']) {
    if (!sizes.includes(need)) fail(`manifest.webmanifest needs an icon with size and purpose ${need}`);
  }
  ok('manifest.webmanifest is valid and every icon and screenshot exists');
} catch (error) {
  fail(`manifest.webmanifest could not be read: ${error.message}`);
}

// 3. Service worker
console.log('\nChecking the service worker');
try {
  const sw = readFileSync(join(OUT, 'sw.js'), 'utf8');
  const block = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
  if (!block) fail('sw.js has no PRECACHE list');
  else {
    const entries = [...block[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    for (const entry of entries) {
      const target = entry === './' ? 'index.html' : entry;
      if (!existsSync(join(OUT, target))) fail(`sw.js caches a file that does not exist: ${entry}`);
    }
    ok(`sw.js lists ${entries.length} files and all of them exist`);
  }
  if (!sw.includes(`'${BUILD_ID}'`)) fail('sw.js did not receive the build id, so updates would not reach visitors');
} catch (error) {
  fail(`sw.js could not be read: ${error.message}`);
}

// 4. JavaScript syntax
console.log('\nChecking JavaScript');
for (const file of files.filter((f) => f.endsWith('.js'))) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status === 0) ok(rel(file)); else fail(`${rel(file)} has a JavaScript error:\n${result.stderr}`);
}

// 5. Local links and files referenced by HTML
console.log('\nChecking links and images in the pages');
for (const file of files.filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  const refs = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|data:|#|javascript:)/i.test(ref)) continue;
    const clean = ref.split('#')[0].split('?')[0];
    if (!clean) continue;
    let target;
    if (clean.startsWith(BASE_PATH) && BASE_PATH !== '/') target = clean.slice(BASE_PATH.length);
    else if (clean.startsWith('/')) target = clean.slice(1);
    else target = posix.join(dirname(rel(file)), clean);
    target = target === '' || target.endsWith('/') ? posix.join(target, 'index.html') : target;
    if (!existsSync(join(OUT, target))) fail(`${rel(file)} links to "${ref}" but that file does not exist`);
  }
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const block of ld) {
    try { JSON.parse(block[1]); } catch (error) { fail(`${rel(file)} has invalid JSON-LD: ${error.message}`); }
  }
  ok(`${rel(file)}: ${refs.length} references checked`);
}

// 6. Search engine files
const index = readFileSync(join(OUT, 'index.html'), 'utf8');
if (!index.includes(`<link rel="canonical" href="${SITE_URL}">`)) fail('index.html has the wrong canonical link');
if (!readFileSync(join(OUT, 'sitemap.xml'), 'utf8').includes(`<loc>${SITE_URL}</loc>`)) fail('sitemap.xml has the wrong address');

console.log('');
if (problems.length) {
  console.error('The build found problems that would break the site:\n');
  problems.forEach((p, i) => console.error(`  ${i + 1}. ${p}`));
  console.error('\nFix the items above, commit, and push again.');
  process.exit(1);
}
console.log('Build finished with no problems.');
