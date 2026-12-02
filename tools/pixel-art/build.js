// Asset pipeline: draws every sprite procedurally, keeps 1x originals in art/raw/,
// writes ×2 processed spritesheets to public/assets/, bakes the map background,
// renders reference sheets to references/ and writes config/asset-manifest.json.
// Run with:  npm run art
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PixelCanvas, strip, rng, mix } from './canvas.js';
import { P } from './palette.js';
import * as S from './sprites.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SCALE = 2;
const level = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/level.json'), 'utf8'));
const manifest = [];

function save(rel, canvas) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, canvas.toPNG());
  return rel.replace(/\\/g, '/');
}

// Saves raw 1x frames + one processed ×2 strip, records a manifest entry.
function asset(id, category, frames, outRel, extra = {}) {
  const raws = frames.map((f, i) => save(`art/raw/${id}${frames.length > 1 ? `_f${i}` : ''}.png`, f));
  const sheet = strip(frames).scaled(SCALE);
  const file = save(outRel, sheet);
  manifest.push({
    id,
    category,
    file,
    raw: raws,
    sourceFrameSize: [frames[0].w, frames[0].h],
    displayFrameSize: [frames[0].w * SCALE, frames[0].h * SCALE],
    frames: frames.length,
    load: frames.length > 1 ? 'spritesheet' : 'image',
    status: 'done',
    ...extra,
  });
}

// ---------- towers ----------
const towerDefs = { lantern: S.towerLantern, firecracker: S.towerFirecracker, gong: S.towerGong, sky: S.towerSky };
for (const [id, fn] of Object.entries(towerDefs)) {
  asset(`tower_${id}`, 'tower', [fn(1), fn(2), fn(3)], `public/assets/sprites/towers/${id}.png`, { note: 'frame index = tower level - 1', usedIn: 'GameScene' });
}

// ---------- enemies / boss / lamp ----------
asset('enemy_wisp', 'enemy', [S.wisp(0), S.wisp(1)], 'public/assets/enemies/wisp.png', { anim: { fps: 4, loop: true }, usedIn: 'GameScene' });
asset('enemy_fox', 'enemy', [S.fox(0), S.fox(1)], 'public/assets/enemies/fox.png', { anim: { fps: 8, loop: true }, usedIn: 'GameScene' });
asset('enemy_husk', 'enemy', [S.husk(0), S.husk(1)], 'public/assets/enemies/husk.png', { anim: { fps: 3, loop: true }, usedIn: 'GameScene' });
asset('enemy_moth', 'enemy', [S.moth(0), S.moth(1)], 'public/assets/enemies/moth.png', { anim: { fps: 8, loop: true }, usedIn: 'GameScene' });
asset('boss_serpent', 'boss', [S.boss(0), S.boss(1)], 'public/assets/bosses/serpent.png', { anim: { fps: 3, loop: true }, usedIn: 'GameScene' });
asset('lamp', 'objective', [S.lamp(0), S.lamp(1)], 'public/assets/sprites/lamp.png', { anim: { fps: 5, loop: true }, usedIn: 'GameScene, MenuScene' });

// ---------- projectiles ----------
asset('proj_ember', 'projectile', [S.ember()], 'public/assets/sprites/projectiles/ember.png', { usedIn: 'lantern tower' });
asset('proj_cracker', 'projectile', [S.cracker()], 'public/assets/sprites/projectiles/cracker.png', { usedIn: 'firecracker tower' });
asset('proj_sky', 'projectile', [S.skyShot()], 'public/assets/sprites/projectiles/sky.png', { usedIn: 'sky lantern tower' });

// ---------- vfx ----------
asset('vfx_explosion', 'vfx', S.explosionFrames(), 'public/assets/vfx/explosion.png', { anim: { fps: 18, loop: false } });
asset('vfx_spark', 'vfx', S.sparkFrames(), 'public/assets/vfx/spark.png', { anim: { fps: 20, loop: false } });
asset('vfx_puff', 'vfx', S.puffFrames(), 'public/assets/vfx/puff.png', { anim: { fps: 14, loop: false } });
asset('vfx_firework', 'vfx', S.fireworkFrames(), 'public/assets/vfx/firework.png', { anim: { fps: 16, loop: false } });

// ---------- ui ----------
asset('icon_coin', 'ui', [S.iconCoin()], 'public/assets/ui/coin.png');
asset('icon_lamp', 'ui', [S.iconLamp()], 'public/assets/ui/lamp-icon.png');
asset('icon_bell', 'ui', [S.iconBell()], 'public/assets/ui/bell.png');
asset('icon_firework', 'ui', [S.iconFirework()], 'public/assets/ui/firework.png');
asset('icon_star', 'ui', [S.iconStar(true), S.iconStar(false)], 'public/assets/ui/star.png', { note: 'frame 0 = filled, frame 1 = empty' });

// ---------- background (baked from config/level.json) ----------
function pathCells() {
  const set = new Set();
  const pts = level.path;
  for (let i = 0; i < pts.length - 1; i++) {
    let [x, y] = pts[i];
    const [x2, y2] = pts[i + 1];
    const dx = Math.sign(x2 - x), dy = Math.sign(y2 - y);
    set.add(`${x},${y}`);
    while (x !== x2 || y !== y2) { x += dx; y += dy; set.add(`${x},${y}`); }
  }
  return set;
}

function background() {
  const T = level.tileSize / SCALE; // 24 px at 1x
  const W = level.cols * T, H = level.rows * T;
  const c = new PixelCanvas(W, H);
  const R = rng(1234);
  const cells = pathCells();
  const isPath = (cx, cy) => cells.has(`${cx},${cy}`);
  // ground
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = R();
    c.set(x, y, n < 0.55 ? P.grass1 : n < 0.85 ? P.grass0 : P.grass2);
  }
  for (let i = 0; i < 520; i++) {
    const x = Math.floor(R() * W), y = Math.floor(R() * H);
    c.set(x, y, P.grass3); c.set(x, y - 1, P.grass2);
  }
  for (let i = 0; i < 40; i++) { // tiny night flowers
    c.set(Math.floor(R() * W), Math.floor(R() * H), R() < 0.5 ? P.mist2 : P.gold1);
  }
  // build-grid hint: faint dots at tile corners
  for (let ty = 1; ty < level.rows; ty++) for (let tx = 1; tx < level.cols; tx++) c.set(tx * T, ty * T, [255, 255, 255, 18]);
  // path
  for (let ty = 0; ty < level.rows; ty++) for (let tx = -1; tx < level.cols; tx++) {
    if (!isPath(tx, ty) || tx < 0) continue;
    const x0 = tx * T, y0 = ty * T;
    c.rect(x0, y0, T, T, P.path1);
    for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) {
      const off = (ty + sy) % 2 ? 3 : 0;
      const px = x0 + sx * 12 + off - (off && sx === 1 ? 0 : 0), py = y0 + sy * 12;
      c.rect(px + 1, py + 1, 10, 10, R() < 0.5 ? P.path2 : P.path1);
      c.hline(px + 1, px + 10, py + 1, P.path3);
      c.hline(px, px + 11, py + 11, P.path0); c.vline(px + 11, py, py + 11, P.path0);
      if (R() < 0.3) c.line(px + 3, py + 4, px + 6, py + 7, P.path0);
    }
    // edges toward grass
    if (!isPath(tx, ty - 1)) { c.hline(x0, x0 + T - 1, y0, P.path0); c.hline(x0, x0 + T - 1, y0 - 1, P.grass0); }
    if (!isPath(tx, ty + 1)) { c.hline(x0, x0 + T - 1, y0 + T - 1, P.path0); c.hline(x0, x0 + T - 1, y0 + T, [0, 0, 0, 120]); }
    if (!isPath(tx - 1, ty) && tx > 0) { c.vline(x0, y0, y0 + T - 1, P.path0); c.vline(x0 - 1, y0, y0 + T - 1, P.grass0); }
    if (!isPath(tx + 1, ty)) { c.vline(x0 + T - 1, y0, y0 + T - 1, P.path0); c.vline(x0 + T, y0, y0 + T - 1, [0, 0, 0, 120]); }
  }
  // temple
  const t = level.temple;
  const tx0 = t.col * T, ty0 = t.row * T, tw = t.cols * T, th = t.rows * T;
  c.rect(tx0 + 6, ty0 + 10, tw - 6, th - 14, P.brick1);
  for (let y = ty0 + 12; y < ty0 + th - 4; y += 4) for (let x = tx0 + 6 + ((y / 4) % 2) * 3; x < tx0 + tw; x += 6) c.hline(x, x + 4, y, P.brick2);
  c.rect(tx0 + 6, ty0 + th - 6, tw - 6, 4, P.stone1); c.hline(tx0 + 6, tx0 + tw, ty0 + th - 6, P.stone3);
  // door
  c.rect(tx0 + 14, ty0 + 40, 20, 50, P.red0); c.rect(tx0 + 16, ty0 + 42, 7, 46, P.red1); c.rect(tx0 + 25, ty0 + 42, 7, 46, P.red1);
  for (let y = ty0 + 46; y < ty0 + 86; y += 6) { c.set(tx0 + 19, y, P.gold2); c.set(tx0 + 28, y, P.gold2); }
  // pillars
  for (const px of [tx0 + 8, tx0 + 40]) { c.rect(px, ty0 + 16, 4, th - 22, P.red1); c.vline(px, ty0 + 16, ty0 + th - 7, P.red2); }
  // swallow-tail roof
  for (let i = 0; i < 8; i++) c.hline(tx0 + 2 + i, tx0 + tw - 1, ty0 + 10 - i, i < 2 ? P.gold1 : P.serp1);
  c.hline(tx0, tx0 + tw - 1, ty0 + 11, P.gold2);
  c.line(tx0 + 2, ty0 + 3, tx0 - 2, ty0 - 3, P.gold2); c.line(tx0 + 3, ty0 + 3, tx0 - 1, ty0 - 3, P.gold1);
  c.rect(tx0 + 16, ty0 + 20, 16, 8, P.night0); c.hline(tx0 + 18, tx0 + 29, ty0 + 23, P.gold2); c.hline(tx0 + 18, tx0 + 27, ty0 + 25, P.gold1);
  // lanterns hanging under the eaves
  for (const lx of [tx0 + 9, tx0 + 41]) { c.vline(lx + 1, ty0 + 12, ty0 + 13, P.wood0); c.rect(lx, ty0 + 14, 3, 4, P.red2); c.set(lx, ty0 + 14, P.light2); }
  // plaza in front of the temple (under the lamp)
  const [lc, lr] = level.lamp;
  c.rect(lc * T - 2, lr * T - 4, T + 4, T + 8, P.stone1);
  c.hline(lc * T - 2, lc * T + T + 1, lr * T - 4, P.stone3);
  c.hline(lc * T - 2, lc * T + T + 1, lr * T + T + 3, P.stone0);
  // decor
  const deco = { tree: S.tree, stall: S.stall, well: S.well };
  for (const d of level.decor) c.blit(deco[d.type](), d.col * T, d.row * T - 2);
  // string lights along the top edge and across the plaza
  const garland = (x1, y1, x2, y2, sag, seed) => {
    const r2 = rng(seed);
    for (let i = 0; i <= 100; i++) {
      const k = i / 100, x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k + Math.sin(k * Math.PI) * sag;
      c.set(x, y, P.wood0);
      if (i % 7 === 0) { const col = [P.light2, P.red2, P.light1][Math.floor(r2() * 3)]; c.rect(x, y + 1, 2, 2, col); }
    }
  };
  garland(0, 1, 160, 2, 6, 3); garland(160, 2, 330, 1, 7, 4); garland(330, 1, 430, 3, 5, 5);
  // vignette
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2);
    const v = Math.max(0, Math.hypot(dx, dy) - 0.75);
    if (v > 0) c.set(x, y, [5, 6, 16, Math.min(150, v * 260)]);
  }
  return c;
}

const bg = background();
save('art/raw/map_old_town.png', bg);
const bgFile = save('public/assets/backgrounds/map.png', bg.scaled(SCALE));
manifest.push({ id: 'bg_map', category: 'background', file: bgFile, raw: ['art/raw/map_old_town.png'], sourceFrameSize: [bg.w, bg.h], displayFrameSize: [bg.w * SCALE, bg.h * SCALE], frames: 1, load: 'image', status: 'done', note: 'baked from config/level.json (path, temple, decor)' });

// ---------- reference sheets (STEP 07 concept / master sheets) ----------
function framesOf(fn, n) { return Array.from({ length: n }, (_, i) => fn(i)); }
{
  // tower master sheet: 4 towers x 3 levels, on a night panel, ×3
  const c = new PixelCanvas(3 * 32 + 8, 4 * 34 + 8);
  c.rect(0, 0, c.w, c.h, P.night1);
  Object.values(towerDefs).forEach((fn, row) => {
    for (let lv = 1; lv <= 3; lv++) { c.rect(4 + (lv - 1) * 32, 4 + row * 34, 30, 32, P.grass1); c.blit(fn(lv), 7 + (lv - 1) * 32, 6 + row * 34); }
  });
  save('references/player_master.png', c.scaled(3));
}
{
  const c = new PixelCanvas(176, 40);
  c.rect(0, 0, c.w, c.h, P.night1);
  const list = [S.wisp(0), S.fox(0), S.husk(0), S.moth(0), S.boss(0), S.lamp(0)];
  let x = 4;
  for (const f of list) { c.blit(f, x, c.h - f.h - 4); x += f.w + 6; }
  save('references/enemy_master.png', c.scaled(3));
}
{
  // concept: full game screen composition (HUD bar + map + towers + enemies)
  const T = 24;
  const c = new PixelCanvas(600, 320);
  c.rect(0, 0, 600, 32, P.night0); c.hline(0, 599, 31, P.gold1);
  c.blit(S.iconLamp(), 8, 10); c.rect(24, 13, 40, 6, P.red1); c.blit(S.iconCoin(), 80, 10); c.rect(96, 13, 30, 6, P.gold1);
  c.rect(480, 32, 120, 288, P.night1); c.vline(480, 32, 319, P.gold1);
  Object.values(towerDefs).forEach((fn, i) => { c.rect(488, 44 + i * 40, 104, 36, P.night2); c.blit(fn(1), 492, 48 + i * 40); });
  c.blit(bg, 0, 32);
  const place = (fn, lv, tx, ty) => c.blit(fn(lv), tx * T, 32 + ty * T - 6);
  place(S.towerLantern, 1, 3, 3); place(S.towerFirecracker, 2, 5, 7); place(S.towerGong, 1, 8, 6);
  place(S.towerSky, 3, 12, 5); place(S.towerLantern, 3, 10, 2); place(S.towerFirecracker, 1, 15, 8);
  c.blit(S.wisp(0), 4 * T + 4, 32 + 4 * T + 4); c.blit(S.wisp(1), 4 * T + 4, 32 + 6 * T + 4);
  c.blit(S.fox(0), 7 * T + 4, 32 + 8 * T + 4); c.blit(S.husk(0), 9 * T + 2, 32 + 5 * T + 2);
  c.blit(S.moth(0), 12 * T + 4, 32 + 3 * T); c.blit(S.boss(0), 13 * T, 32 + 6 * T);
  c.blit(S.lamp(0), level.lamp[0] * T + 2, 32 + level.lamp[1] * T - 8);
  c.blit(S.explosionFrames()[2], 6 * T, 32 + 8 * T - 2);
  save('references/concept.png', c.scaled(2));
}

// ---------- manifest ----------
fs.writeFileSync(path.join(ROOT, 'config/asset-manifest.json'), JSON.stringify({
  _doc: 'Actual asset files produced by tools/pixel-art/build.js. raw = 1x originals in art/raw (never overwritten by hand), file = processed ×2 sheet loaded by Phaser. Frames are laid out horizontally.',
  generator: 'tools/pixel-art (procedural pixel art, Node.js, no external services)',
  scale: SCALE,
  generatedAt: new Date().toISOString().slice(0, 10),
  assets: manifest,
}, null, 2));

// sanity: every manifest path must exist
const missing = manifest.flatMap(m => [m.file, ...m.raw]).filter(f => !fs.existsSync(path.join(ROOT, f)));
console.log(`assets: ${manifest.length}, missing files: ${missing.length}`);
if (missing.length) { console.error(missing); process.exit(1); }
