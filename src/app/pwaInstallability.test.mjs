import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('../../../public/manifest.webmanifest', import.meta.url), 'utf8'));
const icons = new Map(manifest.icons.map((icon) => [icon.sizes, icon]));

for (const size of ['192x192', '512x512']) {
  const icon = icons.get(size);
  assert.ok(icon, `manifest must declare a ${size} install icon`);
  assert.equal(icon.purpose, 'any');
  assert.ok(existsSync(new URL(`../../../public${icon.src}`, import.meta.url)), `missing install icon asset: ${icon.src}`);
}

assert.equal(manifest.display, 'standalone');
assert.equal(manifest.start_url, '/');
assert.equal(manifest.scope, '/');

console.log('PWA installability manifest checks passed.');
