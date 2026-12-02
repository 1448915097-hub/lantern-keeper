// Validates the project's JSON specs against each other:  npm run check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const read = (f) => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch (e) { errors.push(`${f}: invalid JSON (${e.message})`); return null; }
};

const bal = read('config/game-balance.json');
const level = read('config/level.json');
const manifest = read('config/asset-manifest.json');
const imgGen = read('config/image-generation.json');
read('config/vfx-generation.json');
read('PROGRESS.json');

if (manifest) {
  for (const a of manifest.assets) for (const f of [a.file, ...a.raw]) if (!fs.existsSync(path.join(ROOT, f))) errors.push(`asset-manifest: missing ${f}`);
  if (imgGen) {
    const ids = new Set(manifest.assets.map((a) => a.id));
    for (const it of imgGen.items) if (!ids.has(it.id)) errors.push(`image-generation: ${it.id} not in manifest`);
  }
}

if (bal) {
  for (const [i, w] of bal.waves.entries()) for (const g of w.groups) if (!bal.enemies[g.type]) errors.push(`wave ${i + 1}: unknown enemy ${g.type}`);
  for (const [k, t] of Object.entries(bal.towers)) {
    if (t.levels.length !== 3) errors.push(`tower ${k}: expected 3 levels`);
    t.levels.slice(1).forEach((l, i) => { if (!(l.upgradeCost > 0)) errors.push(`tower ${k} level ${i + 2}: missing upgradeCost`); });
  }
}

if (level) {
  const path_ = new Set();
  for (let i = 0; i < level.path.length - 1; i++) {
    let [x, y] = level.path[i];
    const [x2, y2] = level.path[i + 1];
    if (x !== x2 && y !== y2) errors.push(`level path segment ${i} is not axis-aligned`);
    while (x !== x2 || y !== y2) { path_.add(`${x},${y}`); x += Math.sign(x2 - x); y += Math.sign(y2 - y); }
  }
  for (const [c, r] of level.blocked) if (path_.has(`${c},${r}`)) errors.push(`blocked tile ${c},${r} is on the path`);
}

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('config check passed: all JSON valid, manifest files exist, waves/towers/level consistent');
