// Procedural pixel-art sprite definitions for Lantern Keeper.
// Every function returns PixelCanvas frames at 1x; build.js scales them ×2 for the game.
import { PixelCanvas, rng } from './canvas.js';
import { P } from './palette.js';

const O = P.outline;

// ---------- shared parts ----------
function pedestal(c, level) {
  c.ellipse(11.5, 25.5, 11, 2.5, [0, 0, 0, 90]);
  c.rect(2, 21, 20, 5, P.stone1);
  c.hline(2, 21, 21, P.stone3);
  c.hline(2, 21, 22, P.stone2);
  c.hline(2, 21, 25, P.stone0);
  for (let x = 6; x < 21; x += 6) c.vline(x, 23, 24, P.stone0);
  for (let i = 0; i < level; i++) {
    const x = 9 + i * 3;
    c.set(x, 23, P.gold2); c.set(x + 1, 23, P.gold3); c.set(x, 24, P.gold1); c.set(x + 1, 24, P.gold2);
  }
}

function lantern(c, cx, top, rx, ry, glow = true) {
  const cy = top + ry + 1;
  if (glow) c.ellipse(cx, cy, rx + 3, ry + 3, [255, 200, 90, 55]);
  c.rect(Math.round(cx - rx + 1), top, rx * 2 - 1, 1, P.gold1);
  c.ellipse(cx, cy, rx, ry, P.red1);
  c.ellipse(cx - 1, cy - 1, rx - 1.5, ry - 1.5, P.red2);
  c.vline(Math.round(cx - rx + 1), cy - 1, cy + 1, P.red3);
  c.vline(Math.round(cx), cy - ry + 1, cy + ry - 1, P.red0);
  c.set(Math.round(cx - 1), cy - 1, P.light2);
  c.rect(Math.round(cx - rx + 1), top + ry * 2 + 1, rx * 2 - 1, 1, P.gold1);
  c.vline(Math.round(cx), top + ry * 2 + 2, top + ry * 2 + 3, P.gold2);
}

function roof(c, x1, x2, y, color, trim) {
  // swallow-tail style roof: wide bar with upturned ends
  c.hline(x1, x2, y, color); c.hline(x1 + 1, x2 - 1, y - 1, color); c.hline(x1 + 3, x2 - 3, y - 2, color);
  c.set(x1 - 1, y - 1, trim); c.set(x2 + 1, y - 1, trim); c.set(x1 - 1, y - 2, trim); c.set(x2 + 1, y - 2, trim);
  c.hline(x1, x2, y + 1, trim);
  c.hline(x1 + 3, x2 - 3, y - 3, trim);
}

// ---------- towers (24x28) ----------
export function towerLantern(level) {
  const c = new PixelCanvas(24, 28);
  pedestal(c, level);
  // pole
  c.rect(11, 5, 2, 17, P.wood1); c.vline(11, 5, 21, P.wood2);
  if (level === 1) {
    c.hline(11, 18, 6, P.wood2); c.hline(11, 18, 7, P.wood0);
    c.vline(17, 8, 9, P.wood0);
    lantern(c, 17, 10, 3, 4);
    c.rect(10, 3, 4, 2, P.red1); c.hline(10, 13, 3, P.gold2);
  } else if (level === 2) {
    c.hline(5, 18, 6, P.wood2); c.hline(5, 18, 7, P.wood0);
    c.vline(6, 8, 9, P.wood0); c.vline(17, 8, 9, P.wood0);
    lantern(c, 6, 10, 3, 4); lantern(c, 17, 10, 3, 4);
    roof(c, 9, 14, 4, P.red1, P.gold1);
  } else {
    c.hline(3, 20, 7, P.gold1); c.hline(3, 20, 8, P.wood0);
    c.vline(5, 9, 9, P.wood0); c.vline(18, 9, 9, P.wood0);
    lantern(c, 5, 10, 3, 5); lantern(c, 18, 10, 3, 5);
    lantern(c, 11.5, 11, 3, 4);
    roof(c, 7, 16, 4, P.red1, P.gold2);
    c.set(11, 0, P.gold2); c.set(12, 0, P.gold2);
  }
  return c.outline(O);
}

export function towerFirecracker(level) {
  const c = new PixelCanvas(24, 28);
  pedestal(c, level);
  // table
  c.rect(3, 15, 18, 3, P.wood2); c.hline(3, 20, 15, P.wood3); c.hline(3, 20, 17, P.wood0);
  c.vline(4, 18, 20, P.wood0); c.vline(19, 18, 20, P.wood0);
  // posts
  c.vline(4, 7, 14, P.wood1); c.vline(19, 7, 14, P.wood1);
  // awning with stripes
  const top = level === 1 ? 5 : 4;
  const x1 = level === 1 ? 2 : 1, x2 = level === 1 ? 21 : 22;
  c.rect(x1, top, x2 - x1 + 1, 4, P.red1);
  for (let x = x1; x <= x2; x += 4) c.rect(x, top, 2, 4, P.red2);
  c.hline(x1, x2, top, level === 3 ? P.gold2 : P.red3);
  for (let x = x1; x <= x2; x += 2) c.set(x, top + 4, level >= 2 ? P.gold1 : P.red0);
  // firecracker strings
  const strings = level === 1 ? [8, 15] : level === 2 ? [7, 11, 16] : [6, 10, 14, 18];
  for (const sx of strings) {
    for (let y = top + 5; y < 14; y += 2) { c.set(sx, y, P.red2); c.set(sx + 1, y, P.red1); c.set(sx, y + 1, P.gold2); }
  }
  // goods on table
  c.rect(6, 13, 3, 2, P.red1); c.set(7, 12, P.gold2);
  c.rect(15, 13, 3, 2, P.red1); c.set(16, 12, P.gold2);
  if (level === 3) {
    c.rect(9, 10, 6, 5, P.red1); c.hline(9, 14, 10, P.gold2); c.hline(9, 14, 14, P.gold1);
    c.vline(11, 11, 13, P.gold2); c.set(12, 8, P.light2); c.set(12, 9, P.wood3);
  }
  return c.outline(O);
}

export function towerGong(level) {
  const c = new PixelCanvas(24, 28);
  pedestal(c, level);
  const beam = level === 3 ? P.red1 : P.wood2;
  c.vline(4, 4, 21, P.wood1); c.vline(5, 4, 21, P.wood2);
  c.vline(18, 4, 21, P.wood1); c.vline(19, 4, 21, P.wood0);
  c.rect(2, 4, 20, 2, beam); c.hline(2, 21, 4, level >= 2 ? P.gold2 : P.wood3);
  if (level >= 2) { c.set(1, 4, P.gold2); c.set(22, 4, P.gold2); }
  if (level === 3) roof(c, 4, 19, 2, P.red1, P.gold2);
  const r = 4 + level;
  const cy = 13;
  c.vline(8, 6, cy - r + 1, P.wood0); c.vline(15, 6, cy - r + 1, P.wood0);
  c.circle(11.5, cy, r, P.bronze1);
  c.circle(11, cy - 0.5, r - 1, P.bronze2);
  c.ring(11.5, cy, r - 1.5, P.bronze0);
  c.circle(11.5, cy, 1.6, P.bronze3);
  c.set(9, cy - 3, P.bronze3); c.set(10, cy - 4, P.bronze3);
  // mallet
  c.line(20, 20, 16, 16, P.wood2); c.circle(15.5, 15.5, 1.3, P.red1);
  return c.outline(O);
}

export function towerSky(level) {
  const c = new PixelCanvas(24, 28);
  pedestal(c, level);
  const topY = 13 - level * 2;
  c.vline(7, topY, 21, P.bamboo1); c.vline(16, topY, 21, P.bamboo1);
  c.vline(8, topY, 21, P.bamboo0); c.vline(15, topY, 21, P.bamboo0);
  for (let y = topY + 2; y < 21; y += 4) { c.line(8, y, 15, y + 3, P.bamboo2); c.line(15, y, 8, y + 3, P.bamboo0); }
  c.rect(5, topY - 1, 14, 2, level === 3 ? P.gold1 : P.wood2);
  c.hline(5, 18, topY - 1, level === 3 ? P.gold3 : P.wood3);
  // floating sky lanterns
  const sky = (x, y, w, h) => {
    c.ellipse(x + w / 2, y + h / 2, w / 2 + 3, h / 2 + 3, [255, 210, 110, 60]);
    c.rect(x, y, w, h, P.paper); c.rect(x + 1, y + 1, w - 2, h - 1, P.light2);
    c.vline(x + Math.floor(w / 2), y + 1, y + h - 1, P.light1);
    c.hline(x, x + w - 1, y + h - 1, P.light0); c.set(x + Math.floor(w / 2), y + h, P.light3);
    c.hline(x + 1, x + w - 2, y - 1, P.paper2);
  };
  sky(9, topY - 9, 6, 7);
  if (level >= 2) sky(2, topY - 6, 4, 5);
  if (level === 3) sky(18, topY - 7, 4, 5);
  return c.outline(O);
}

// ---------- enemies ----------
export function wisp(frame) {
  const c = new PixelCanvas(16, 16);
  c.ellipse(8, 14.5, 4, 1.2, [0, 0, 0, 80]);
  const bob = frame === 0 ? 0 : 1;
  c.ellipse(8, 6 + bob, 5, 5, P.mist2);
  c.rect(3, 6 + bob, 11, 4, P.mist2);
  // wavy tail
  const tail = frame === 0 ? [3, 6, 9, 12] : [4, 7, 10, 13];
  for (const x of tail) { c.vline(x, 10 + bob, 11 + bob, P.mist1); c.set(x + 1, 10 + bob, P.mist1); }
  c.ellipse(7, 5 + bob, 3, 3, P.mist3);
  c.set(5, 3 + bob, P.mist4); c.set(6, 3 + bob, P.mist4);
  c.shadeWhere((x, y) => y >= 9 + bob && y <= 10 + bob, P.mist1);
  c.set(6, 6 + bob, P.cyan2); c.set(10, 6 + bob, P.cyan2);
  c.set(6, 7 + bob, P.cyan0); c.set(10, 7 + bob, P.cyan0);
  return c.outline(O);
}

export function fox(frame) {
  const c = new PixelCanvas(16, 16);
  c.ellipse(8, 14.5, 5, 1.2, [0, 0, 0, 80]);
  // body
  c.ellipse(8, 9, 4.5, 3, P.cyan1);
  c.ellipse(8, 8, 3, 2, P.cyan2);
  // head facing right
  c.ellipse(12, 7, 2.5, 2.2, P.cyan2);
  c.set(11, 4, P.cyan2); c.set(11, 5, P.cyan1); c.set(13, 4, P.cyan2); c.set(13, 5, P.cyan1);
  c.set(14, 8, P.cyan3); c.set(13, 7, P.night0);
  // legs
  const l = frame === 0 ? [5, 10] : [6, 11];
  c.vline(l[0], 11, 12, P.cyan0); c.vline(l[1], 11, 12, P.cyan0);
  // flame tail
  const t = frame === 0 ? 0 : 1;
  c.ellipse(3, 7 - t, 2.5, 2, P.cyan1);
  c.set(1, 4 - t, P.cyan2); c.set(2, 3 - t, P.cyan3); c.set(3, 5 - t, P.cyan3); c.set(0, 6, P.cyan1);
  c.set(7, 7, P.cyan3); c.set(8, 7, P.cyan3);
  return c.outline(O);
}

export function husk(frame) {
  const c = new PixelCanvas(20, 20);
  c.ellipse(10, 18.5, 7, 1.5, [0, 0, 0, 90]);
  const f = frame === 0 ? 0 : 1;
  // legs
  c.rect(4, 14, 4, 4 - f, P.stone0); c.rect(12, 14, 4, 3 + f, P.stone0);
  // body block
  c.rect(3, 5, 14, 10, P.stone1);
  c.rect(4, 4, 12, 2, P.stone2);
  c.hline(4, 15, 4, P.stone3);
  c.rect(3, 12, 14, 3, P.stone0);
  // mane / head (stone lion-ish)
  c.rect(11, 3, 7, 7, P.stone2); c.hline(11, 17, 3, P.stone3);
  c.set(16, 6, P.cyan2); c.set(14, 6, P.cyan2); c.hline(13, 17, 8, P.stone0);
  // glowing cracks
  c.line(5, 7, 8, 10, P.cyan1); c.line(8, 10, 7, 12, P.cyan1); c.set(10, 7, P.cyan2); c.set(6, 6, P.cyan2);
  // armor plates
  c.hline(3, 10, 11, P.stone3);
  return c.outline(O);
}

export function moth(frame) {
  const c = new PixelCanvas(16, 16);
  c.ellipse(8, 15, 3, 0.8, [0, 0, 0, 60]);
  const up = frame === 0;
  const wing = (dir) => {
    const x0 = 8 + dir;
    if (up) {
      c.ellipse(8 + dir * 4, 4, 3.5, 3.5, P.purple1);
      c.ellipse(8 + dir * 4, 4, 2, 2, P.purple2);
      c.set(8 + dir * 4, 4, P.purple3);
      c.ellipse(8 + dir * 3, 9, 2.5, 2, P.purple1);
    } else {
      c.ellipse(8 + dir * 5, 7, 3.5, 2.5, P.purple1);
      c.ellipse(8 + dir * 5, 7, 2, 1.4, P.purple2);
      c.set(8 + dir * 5, 7, P.purple3);
      c.ellipse(8 + dir * 3, 10, 2.5, 1.6, P.purple1);
    }
    c.set(x0, 6, P.purple0);
  };
  wing(-1); wing(1);
  c.rect(7, 4, 2, 8, P.purple0); c.set(7, 4, P.purple2); c.set(8, 4, P.purple2);
  c.set(6, 2, P.purple3); c.set(9, 2, P.purple3); c.set(7, 3, P.purple2); c.set(8, 3, P.purple2);
  return c.outline(O);
}

export function boss(frame) {
  const c = new PixelCanvas(44, 30);
  c.ellipse(22, 27, 19, 2.5, [0, 0, 0, 100]);
  const ph = frame === 0 ? 0 : Math.PI;
  // body segments from tail (left) to neck (right)
  for (let i = 0; i < 9; i++) {
    const x = 4 + i * 3.6;
    const y = 17 + Math.sin(i * 0.9 + ph) * 3;
    const r = 2.5 + i * 0.45;
    c.circle(x, y, r, P.serp1);
    c.circle(x - 0.5, y - 1, r - 1.2, P.serp2);
    c.set(Math.round(x), Math.round(y - r + 1), P.serp3);
    if (i % 2 === 0) c.set(Math.round(x), Math.round(y + r - 1), P.mist1);
  }
  // head
  c.ellipse(37, 12, 6, 5, P.serp1);
  c.ellipse(36.5, 11, 5, 3.5, P.serp2);
  c.rect(39, 13, 5, 3, P.serp1); c.hline(39, 43, 16, P.serp0);
  // horns
  c.line(34, 7, 31, 2, P.bronze2); c.line(35, 7, 33, 1, P.bronze3);
  c.line(39, 7, 41, 2, P.bronze2);
  // eye + fangs
  c.rect(38, 10, 2, 2, P.eye); c.set(39, 10, '#ffffff');
  c.set(41, 17, P.mist4); c.set(43, 17, P.mist4);
  // mist mane
  for (let i = 0; i < 6; i++) c.set(30 + i, 8 + (i % 2), P.mist3);
  return c.outline(O);
}

export function lamp(frame) {
  const c = new PixelCanvas(20, 30);
  c.ellipse(10, 15, 9, 10, [255, 200, 90, frame === 0 ? 50 : 70]);
  c.ellipse(10, 28, 8, 1.8, [0, 0, 0, 100]);
  // stone pedestal
  c.rect(5, 22, 10, 6, P.stone1); c.hline(5, 14, 22, P.stone3); c.hline(5, 14, 27, P.stone0);
  c.rect(7, 18, 6, 4, P.stone2); c.hline(7, 12, 18, P.stone3);
  // bronze lamp body
  c.rect(6, 10, 8, 8, P.bronze1); c.rect(7, 11, 6, 6, P.light2);
  c.vline(9, 11, 16, P.bronze1); c.vline(10, 11, 16, P.bronze1);
  c.hline(6, 13, 10, P.bronze2); c.hline(6, 13, 17, P.bronze0);
  // roof
  c.hline(4, 15, 9, P.red1); c.hline(5, 14, 8, P.red1); c.hline(7, 12, 7, P.red2); c.set(3, 8, P.gold2); c.set(16, 8, P.gold2);
  c.set(9, 6, P.gold2); c.set(10, 6, P.gold2);
  // flame
  const fy = frame === 0 ? 0 : 1;
  c.ellipse(10, 4 - fy, 2, 3, P.light0);
  c.ellipse(10, 4.5 - fy, 1.2, 2, P.light2);
  c.set(10, 1 - fy, P.light3);
  // flame shown through window
  c.set(8, 13, P.light3); c.set(11, 14, P.light3);
  return c.outline(O);
}

// ---------- projectiles ----------
export function ember() {
  const c = new PixelCanvas(8, 8);
  c.circle(3.5, 3.5, 3.5, [255, 180, 70, 90]);
  c.circle(3.5, 3.5, 2, P.light1);
  c.circle(3.5, 3.5, 1, P.light3);
  return c;
}
export function cracker() {
  const c = new PixelCanvas(8, 8);
  c.rect(2, 3, 5, 3, P.red1); c.hline(2, 6, 3, P.red2); c.vline(2, 3, 5, P.gold2); c.vline(6, 3, 5, P.gold2);
  c.set(1, 2, P.light2); c.set(0, 1, P.light3);
  return c.outline(O);
}
export function skyShot() {
  const c = new PixelCanvas(10, 12);
  c.ellipse(5, 6, 5, 6, [255, 200, 90, 70]);
  c.rect(2, 2, 6, 7, P.paper); c.rect(3, 3, 4, 6, P.light2); c.vline(5, 3, 8, P.light1);
  c.hline(2, 7, 8, P.light0); c.set(5, 10, P.light3); c.set(4, 9, P.light1);
  return c.outline(O);
}

// ---------- VFX frames ----------
export function explosionFrames() {
  const out = [];
  const R = rng(7);
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(24, 24);
    const r = 3 + f * 1.9;
    if (f < 4) {
      c.circle(12, 12, r, f < 2 ? P.light3 : P.light1);
      c.circle(12, 12, r - 1.5, f < 2 ? P.light2 : P.light0);
      if (f >= 2) c.circle(12, 12, r - 3.5, P.red1);
      if (f === 3) c.circle(12, 12, r - 5, [0, 0, 0, 0]);
    }
    if (f >= 3) {
      for (let i = 0; i < 9; i++) {
        const a = R() * Math.PI * 2, d = r * (0.6 + R() * 0.5);
        c.circle(12 + Math.cos(a) * d, 12 + Math.sin(a) * d, 1.5 + R() * 1.5, f === 5 ? [90, 90, 110, 140] : [120, 110, 120, 200]);
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + f, d = r + 1.5;
      c.set(12 + Math.cos(a) * d, 12 + Math.sin(a) * d, P.light3);
    }
    out.push(c);
  }
  return out;
}

export function sparkFrames() {
  const out = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(12, 12);
    const d = 1 + f * 1.5;
    const col = f < 2 ? P.light3 : P.light1;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      c.set(6 + Math.cos(a) * d, 6 + Math.sin(a) * d, col);
      if (f < 3) c.set(6 + Math.cos(a) * (d - 1), 6 + Math.sin(a) * (d - 1), P.light2);
    }
    if (f === 0) c.circle(6, 6, 1.5, P.light3);
    out.push(c);
  }
  return out;
}

export function puffFrames() {
  const out = [];
  const R = rng(21);
  for (let f = 0; f < 5; f++) {
    const c = new PixelCanvas(16, 16);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + R() * 0.4, d = 1.5 + f * 1.4;
      const alpha = 230 - f * 45;
      c.circle(8 + Math.cos(a) * d, 8 + Math.sin(a) * d - f * 0.5, 2.6 - f * 0.35, [185, 198, 232, alpha]);
    }
    if (f < 2) c.circle(8, 8, 2.5 - f, P.mist4);
    out.push(c);
  }
  return out;
}

export function fireworkFrames() {
  const out = [];
  const cols = [P.light3, P.red3, P.gold2, P.cyan2, P.purple3, P.light1];
  for (let f = 0; f < 7; f++) {
    const c = new PixelCanvas(40, 40);
    const d = 3 + f * 2.6;
    if (f === 0) c.circle(20, 20, 3, P.light3);
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      const col = cols[i % cols.length];
      const alpha = f < 5 ? 255 : 160;
      for (let k = 0; k < 3; k++) {
        const dd = d - k * 1.6;
        if (dd > 0) c.set(20 + Math.cos(a) * dd, 20 + Math.sin(a) * dd + f * 0.3 * k, k === 0 ? [255, 255, 240, alpha] : col);
      }
    }
    out.push(c);
  }
  return out;
}

// ---------- UI icons (12x12) ----------
export function iconCoin() {
  const c = new PixelCanvas(12, 12);
  c.circle(5.5, 5.5, 5, P.gold1); c.circle(5, 5, 4, P.gold2);
  c.rect(4, 4, 3, 3, P.gold0); c.set(5, 5, [0, 0, 0, 0]);
  c.set(3, 2, P.gold3); c.set(2, 3, P.gold3);
  return c.outline(O);
}
export function iconLamp() {
  const c = new PixelCanvas(12, 12);
  c.hline(2, 9, 2, P.red1); c.hline(3, 8, 1, P.red2);
  c.rect(3, 3, 6, 6, P.bronze1); c.rect(4, 4, 4, 4, P.light2); c.set(5, 5, P.light3);
  c.hline(3, 8, 9, P.stone2); c.hline(2, 9, 10, P.stone1);
  return c.outline(O);
}
export function iconBell() {
  const c = new PixelCanvas(12, 12);
  c.rect(5, 0, 2, 2, P.bronze0);
  c.ellipse(5.5, 5, 3.5, 3.5, P.bronze2); c.rect(2, 5, 8, 4, P.bronze2); c.hline(1, 10, 9, P.bronze1);
  c.set(4, 3, P.bronze3); c.set(4, 4, P.bronze3); c.set(5, 10, P.bronze0); c.set(6, 10, P.bronze0);
  return c.outline(O);
}
export function iconFirework() {
  const c = new PixelCanvas(12, 12);
  const cols = [P.red3, P.gold2, P.cyan2, P.purple3];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    c.set(5.5 + Math.cos(a) * 4, 5.5 + Math.sin(a) * 4, cols[i % 4]);
    c.set(5.5 + Math.cos(a) * 2.5, 5.5 + Math.sin(a) * 2.5, P.light3);
  }
  c.circle(5.5, 5.5, 1, P.light3);
  return c;
}
export function iconStar(filled) {
  const c = new PixelCanvas(12, 12);
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 5.5 : 2.4, a = -Math.PI / 2 + i * Math.PI / 5;
    pts.push([5.5 + Math.cos(a) * r, 6 + Math.sin(a) * r]);
  }
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) c.set(x, y, filled ? (y < 6 ? P.gold3 : P.gold2) : P.night2);
  }
  return c.outline(O);
}

// ---------- background decor ----------
export function tree() {
  const c = new PixelCanvas(24, 24);
  c.ellipse(12, 21, 8, 2, [0, 0, 0, 90]);
  c.rect(11, 14, 3, 7, P.wood1); c.vline(11, 14, 20, P.wood2);
  c.circle(12, 10, 8, P.leaf1); c.circle(10, 8, 5, P.leaf2); c.circle(15, 12, 4, P.leaf0);
  c.set(8, 6, P.grass3); c.set(9, 5, P.grass3);
  // small red lantern hung in the tree
  c.vline(17, 10, 12, P.wood0); c.rect(16, 13, 3, 3, P.red2); c.set(16, 13, P.light2);
  return c.outline(O);
}
export function stall() {
  const c = new PixelCanvas(24, 24);
  c.ellipse(12, 21, 10, 2, [0, 0, 0, 90]);
  c.rect(3, 11, 18, 9, P.wood1); c.hline(3, 20, 11, P.wood3);
  for (let x = 5; x < 20; x += 4) c.vline(x, 12, 19, P.wood0);
  c.rect(2, 6, 20, 4, P.red1); for (let x = 2; x < 22; x += 4) c.rect(x, 6, 2, 4, P.paper2);
  c.hline(2, 21, 10, P.red0);
  c.rect(8, 2, 8, 4, P.paper); c.hline(9, 14, 3, P.red1); c.hline(9, 13, 4, P.red1);
  return c.outline(O);
}
export function well() {
  const c = new PixelCanvas(24, 24);
  c.ellipse(12, 20, 9, 2, [0, 0, 0, 90]);
  c.ellipse(12, 15, 8, 5, P.stone1); c.ellipse(12, 14, 6, 3, P.night0); c.hline(5, 18, 18, P.stone0);
  c.vline(4, 4, 15, P.wood1); c.vline(19, 4, 15, P.wood1); c.hline(3, 20, 4, P.red1); c.hline(4, 19, 3, P.red2);
  c.vline(12, 5, 11, P.wood0); c.rect(11, 11, 3, 2, P.wood2);
  return c.outline(O);
}
