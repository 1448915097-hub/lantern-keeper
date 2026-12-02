// Single entry point for all data-driven settings (GAME_BALANCE.md / GDD.md are the human-readable sources).
import balance from '../../config/game-balance.json';
import level from '../../config/level.json';

export const BALANCE = balance;
export const LEVEL = level;

export const GAME_W = 1200;
export const GAME_H = 640;
export const TILE = level.tileSize;          // 48 px
export const MAP_X = level.originX;          // 0
export const MAP_Y = level.originY;          // 64 (below HUD bar)
export const MAP_W = level.cols * TILE;      // 960
export const MAP_H = level.rows * TILE;      // 576
export const PANEL_X = MAP_W;                // right-side build panel

export const TOWER_TYPES = ['lantern', 'firecracker', 'gong', 'sky'];

export const FONT = '"Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif';

export const COLORS = {
  gold: 0xf2c14e, goldText: '#f2c14e', ink: '#f5ead1', muted: '#a9a3c0',
  panel: 0x141a33, panelDark: 0x0d1021, panelLine: 0x2a3158,
  red: 0xe04a3a, redText: '#ff7a5a', green: 0x7ad97a, greenText: '#9be89b', cyanText: '#63e6ff',
};

// Night watches shown in the HUD: each wave advances the night toward dawn.
export const NIGHT_HOURS = ['子時', '子時', '丑時', '丑時', '寅時', '寅時', '寅時', '卯時', '卯時', '黎明前'];

export function tileCenter(col, row) {
  return { x: MAP_X + col * TILE + TILE / 2, y: MAP_Y + row * TILE + TILE / 2 };
}

export function worldToTile(x, y) {
  return { col: Math.floor((x - MAP_X) / TILE), row: Math.floor((y - MAP_Y) / TILE) };
}

// Path waypoints in world pixels + cumulative length table for distance-based movement.
export function buildPath() {
  const pts = level.path.map(([c, r]) => tileCenter(c, r));
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    segs.push({ a, b, start: total, len });
    total += len;
  }
  return { points: pts, segs, length: total };
}

export function pointAt(path, dist) {
  if (dist <= 0) return { x: path.points[0].x, y: path.points[0].y, dx: 1, dy: 0 };
  for (const s of path.segs) {
    if (dist <= s.start + s.len) {
      const t = (dist - s.start) / s.len;
      return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t, dx: Math.sign(s.b.x - s.a.x), dy: Math.sign(s.b.y - s.a.y) };
    }
  }
  const last = path.points[path.points.length - 1];
  return { x: last.x, y: last.y, dx: 1, dy: 0 };
}

export function pathTiles() {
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

export function towerStats(type, level) {
  const def = BALANCE.towers[type];
  return { ...def.levels[level - 1], hitsAir: def.hitsAir, targeting: def.targeting };
}

export function totalInvested(type, level) {
  const def = BALANCE.towers[type];
  let sum = def.cost;
  for (let i = 1; i < level; i++) sum += def.levels[i].upgradeCost;
  return sum;
}
