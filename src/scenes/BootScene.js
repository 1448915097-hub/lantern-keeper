import Phaser from 'phaser';
import manifest from '../../config/asset-manifest.json';
import { FONT } from '../data/config.js';

// Texture key derived from the manifest id (see config/asset-manifest.json).
export function keyOf(id) {
  if (id.startsWith('tower_')) return id.replace('tower_', 'tower-');
  if (id.startsWith('icon_')) return id.replace('icon_', 'icon-');
  return id.replace(/^(enemy|boss|proj|vfx|bg)_/, '');
}

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 200, height / 2, 0, 10, 0xf2c14e).setOrigin(0, 0.5);
    this.add.rectangle(width / 2, height / 2, 404, 14).setStrokeStyle(2, 0xf2c14e, 0.6);
    this.add.text(width / 2, height / 2 - 30, '點燈中…', { fontFamily: FONT, fontSize: '18px', color: '#f5ead1' }).setOrigin(0.5);
    this.load.on('progress', (v) => bar.setSize(400 * v, 10));

    for (const a of manifest.assets) {
      const url = a.file.replace(/^public\//, '');
      const key = keyOf(a.id);
      if (a.load === 'spritesheet') {
        this.load.spritesheet(key, url, { frameWidth: a.displayFrameSize[0], frameHeight: a.displayFrameSize[1] });
      } else {
        this.load.image(key, url);
      }
    }
  }

  create() {
    for (const a of manifest.assets) {
      if (!a.anim) continue;
      const key = keyOf(a.id);
      this.anims.create({
        key: `${key}-${a.anim.loop ? 'move' : 'play'}`,
        frames: this.anims.generateFrameNumbers(key, { start: 0, end: a.frames - 1 }),
        frameRate: a.anim.fps,
        repeat: a.anim.loop ? -1 : 0,
      });
    }
    this.scene.start('Menu');
  }
}
