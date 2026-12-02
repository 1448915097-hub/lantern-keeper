import Phaser from 'phaser';
import { BALANCE, GAME_W, GAME_H, COLORS, MAP_Y } from '../data/config.js';
import { text, button } from '../ui/ui.js';
import { unlockAudio, startMusic, sfx } from '../systems/audio.js';
import { loadRecords } from '../systems/storage.js';

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    this.anims.globalTimeScale = 1;
    this.starting = false;
    this.difficulty = this.registry.get('difficulty') || 'normal';

    this.add.image(0, MAP_Y, 'map').setOrigin(0).setAlpha(0.55);
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x05060d, 0.55).setOrigin(0);

    // drifting mist
    for (let i = 0; i < 14; i++) {
      const m = this.add.image(Phaser.Math.Between(0, GAME_W), Phaser.Math.Between(80, GAME_H), 'puff', 0)
        .setScale(Phaser.Math.FloatBetween(3, 6)).setAlpha(0.06).setTint(0x8d9cc7);
      this.tweens.add({ targets: m, x: m.x + Phaser.Math.Between(120, 260), alpha: 0.02, duration: Phaser.Math.Between(5000, 9000), yoyo: true, repeat: -1 });
    }

    // lamp + glow
    const glow = this.add.circle(GAME_W / 2, 250, 120, 0xffb347, 0.12).setBlendMode('ADD');
    this.tweens.add({ targets: glow, scale: 1.15, alpha: 0.07, duration: 1400, yoyo: true, repeat: -1 });
    this.add.sprite(GAME_W / 2, 250, 'lamp').play('lamp-move').setScale(2);

    text(this, GAME_W / 2, 70, '守 燈 人', 64, COLORS.goldText, { stroke: '#0a0b14', strokeThickness: 8 }).setOrigin(0.5);
    text(this, GAME_W / 2, 122, 'LANTERN KEEPER　・　舊城廟口的最後一夜', 16, COLORS.muted).setOrigin(0.5);
    text(this, GAME_W / 2, 360, '夜霧吞沒了舊城，只剩廟口的長明燈還亮著。\n擺設燈籠、鞭炮、銅鑼與天燈，撐過十波夜襲，直到天亮。', 17, COLORS.ink, { align: 'center', lineSpacing: 6 }).setOrigin(0.5);

    // difficulty selector
    text(this, GAME_W / 2, 425, '選擇難度', 14, COLORS.muted).setOrigin(0.5);
    const records = loadRecords();
    this.diffButtons = {};
    const keys = Object.keys(BALANCE.difficulty);
    keys.forEach((k, i) => {
      const d = BALANCE.difficulty[k];
      const r = records[k];
      const stars = r ? '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars) : '☆☆☆';
      const b = button(this, GAME_W / 2 - 250 + i * 170, 442, 160, 54, `${d.label}\n${stars}`, () => this.pick(k), { size: 15 });
      b.label.setAlign('center');
      this.diffButtons[k] = b;
    });
    this.pick(this.difficulty, true);

    const start = button(this, GAME_W / 2 - 110, 520, 220, 52, '點燈・開始守夜', () => this.startGame(), { size: 20, fill: 0x6b2e2e });
    this.tweens.add({ targets: start, alpha: 0.8, duration: 800, yoyo: true, repeat: -1 });

    text(this, GAME_W / 2, 600, '全程滑鼠操作：點右側的塔 → 點地圖空地建造　｜　點已蓋的塔可升級或販售', 13, COLORS.muted).setOrigin(0.5);
    this.recordText = text(this, GAME_W / 2, 618, '', 12, COLORS.muted).setOrigin(0.5);
    this.updateRecord();

    this.input.keyboard.addCapture('SPACE');
    this.input.keyboard.on('keydown-ENTER', () => this.startGame());
    this.input.keyboard.on('keydown-SPACE', () => this.startGame());
  }

  pick(k, silent) {
    this.difficulty = k;
    this.registry.set('difficulty', k);
    for (const [key, b] of Object.entries(this.diffButtons)) b.setHighlight(key === k).setScale(key === k ? 1.05 : 1);
    if (!silent) sfx.click();
    this.updateRecord?.();
  }

  updateRecord() {
    if (!this.recordText) return;
    const r = loadRecords()[this.difficulty];
    this.recordText.setText(r ? `最佳紀錄（${BALANCE.difficulty[this.difficulty].label}）：${r.score} 分` : '');
  }

  startGame() {
    if (this.starting) return;
    this.starting = true;
    unlockAudio();
    startMusic();
    sfx.waveStart();
    this.cameras.main.fadeOut(300, 5, 6, 13);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game', { difficulty: this.difficulty }));
  }
}
