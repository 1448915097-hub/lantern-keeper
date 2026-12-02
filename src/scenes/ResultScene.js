import Phaser from 'phaser';
import { BALANCE, MAP_W, MAP_Y, MAP_H, COLORS } from '../data/config.js';
import { text, button } from '../ui/ui.js';

export class ResultScene extends Phaser.Scene {
  constructor() { super('Result'); }

  create(data) {
    const cx = MAP_W / 2, cy = MAP_Y + MAP_H / 2;
    this.add.rectangle(0, MAP_Y, MAP_W, MAP_H, 0x05060d, 0.6).setOrigin(0);
    const panel = this.add.container(cx, cy).setAlpha(0).setScale(0.9);
    const bg = this.add.rectangle(0, 0, 460, 330, 0x141a33, 0.97).setStrokeStyle(3, data.win ? COLORS.gold : 0xe04a3a);
    const title = text(this, 0, -130, data.win ? '黎明到來・守燈成功' : '長明燈熄滅了', 30, data.win ? COLORS.goldText : COLORS.redText).setOrigin(0.5);
    panel.add([bg, title]);

    if (data.win) {
      for (let i = 0; i < 3; i++) {
        const s = this.add.image(-60 + i * 60, -86, 'icon-star', i < data.stars ? 0 : 1).setScale(0);
        panel.add(s);
        this.tweens.add({ targets: s, scale: 2.6, delay: 400 + i * 250, duration: 300, ease: 'Back.Out' });
      }
    } else {
      panel.add(text(this, 0, -86, `撐到了第 ${data.wave} 波`, 18, COLORS.ink).setOrigin(0.5));
    }

    const diff = BALANCE.difficulty[data.difficulty].label;
    const lines = [
      `難度　${diff}`,
      `擊倒敵人　${data.kills}　漏掉　${data.leaked}`,
      `剩餘長明燈　${data.lampHp} / ${BALANCE.player.lampHp}`,
      `分數　${data.score}${data.newBest ? '　★ 新紀錄！' : `　（最佳 ${data.best}）`}`,
    ];
    panel.add(text(this, 0, 0, lines.join('\n'), 17, COLORS.ink, { align: 'center', lineSpacing: 8 }).setOrigin(0.5, 0.5).setY(12));
    if (!data.win) panel.add(text(this, 0, 74, '提示：在彎道放鞭炮攤＋銅鑼台；夜蛾要靠燈籠哨或天燈塔。', 13, COLORS.muted).setOrigin(0.5));

    this.tweens.add({ targets: panel, alpha: 1, scale: 1, duration: 350, ease: 'Back.Out' });

    const again = button(this, cx - 200, cy + 96, 190, 46, '再玩一次', () => this.restart(), { size: 18, fill: 0x6b2e2e });
    const menu = button(this, cx + 10, cy + 96, 190, 46, '回標題', () => this.toMenu(), { size: 18 });
    again.setAlpha(0); menu.setAlpha(0);
    this.tweens.add({ targets: [again, menu], alpha: 1, delay: 500, duration: 300 });
    this.data_ = data;
    this.input.keyboard.once('keydown-ENTER', () => this.restart());
  }

  restart() {
    this.scene.stop('Game');
    this.scene.start('Game', { difficulty: this.data_.difficulty });
  }

  toMenu() {
    this.scene.stop('Game');
    this.scene.start('Menu');
  }
}
