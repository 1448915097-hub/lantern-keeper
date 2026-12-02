import { FONT, COLORS } from '../data/config.js';
import { sfx } from '../systems/audio.js';

export function text(scene, x, y, str, size = 16, color = COLORS.ink, opts = {}) {
  return scene.add.text(x, y, str, {
    fontFamily: FONT, fontSize: `${size}px`, color, resolution: 2, ...opts,
  });
}

// Simple pixel-styled button. Returns a container with setEnabled/setLabel/setActive helpers.
export function button(scene, x, y, w, h, label, onClick, { size = 15, fill = 0x1d2446, line = COLORS.gold, textColor = COLORS.ink } = {}) {
  const c = scene.add.container(x, y);
  const bg = scene.add.rectangle(0, 0, w, h, fill).setOrigin(0).setStrokeStyle(2, line, 0.8);
  const shine = scene.add.rectangle(2, 2, w - 4, 3, 0xffffff, 0.06).setOrigin(0);
  const t = text(scene, w / 2, h / 2, label, size, textColor).setOrigin(0.5);
  c.add([bg, shine, t]);
  c.setSize(w, h);
  bg.setInteractive({ useHandCursor: true });
  c.enabled = true;
  bg.on('pointerover', () => { if (c.enabled) bg.setFillStyle(0x2a3366); });
  bg.on('pointerout', () => bg.setFillStyle(fill));
  bg.on('pointerdown', (p) => {
    if (p.rightButtonDown()) return;
    if (!c.enabled) { sfx.error(); return; }
    sfx.click();
    scene.tweens.add({ targets: c, scale: 0.96, duration: 50, yoyo: true });
    onClick();
  });
  c.bg = bg;
  c.label = t;
  c.setEnabled = (on) => { c.enabled = on; c.setAlpha(on ? 1 : 0.45); return c; };
  c.setLabel = (s) => { t.setText(s); return c; };
  c.setHighlight = (on) => { bg.setStrokeStyle(2, on ? 0xffffff : line, on ? 1 : 0.8); return c; };
  return c;
}

// Floating text that rises and fades (coin gains, damage to the lamp, notices).
export function floatText(scene, x, y, str, color = COLORS.goldText, size = 14) {
  const t = text(scene, x, y, str, size, color, { stroke: '#0a0b14', strokeThickness: 4 }).setOrigin(0.5).setDepth(3000);
  scene.tweens.add({ targets: t, y: y - 26, alpha: 0, duration: 900, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  return t;
}
