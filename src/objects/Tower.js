import { BALANCE, tileCenter, towerStats, TILE } from '../data/config.js';
import { sfx } from '../systems/audio.js';

const GLOW = { lantern: 0xffb347, firecracker: 0xff7a5a, gong: 0xf5d58a, sky: 0xffe49a };

export class Tower {
  constructor(scene, type, col, row) {
    this.scene = scene;
    this.type = type;
    this.col = col;
    this.row = row;
    this.level = 1;
    this.cooldown = 300;
    this.kills = 0;
    const c = tileCenter(col, row);
    this.x = c.x; this.y = c.y;
    this.glow = scene.add.circle(c.x, c.y + 6, 26, GLOW[type], 0.13).setDepth(40).setBlendMode('ADD');
    scene.tweens.add({ targets: this.glow, alpha: 0.06, duration: 900 + Math.random() * 500, yoyo: true, repeat: -1 });
    this.sprite = scene.add.sprite(c.x, c.y + TILE / 2 + 4, `tower-${type}`, 0).setOrigin(0.5, 1).setDepth(100 + c.y);
    this.sprite.setScale(0.6);
    scene.tweens.add({ targets: this.sprite, scale: 1, duration: 260, ease: 'Back.Out' });
  }

  get stats() { return towerStats(this.type, this.level); }
  get def() { return BALANCE.towers[this.type]; }
  get maxed() { return this.level >= this.def.levels.length; }
  get upgradeCost() { return this.maxed ? null : this.def.levels[this.level].upgradeCost; }

  upgrade() {
    this.level++;
    this.sprite.setFrame(this.level - 1);
    this.glow.setRadius(26 + this.level * 4);
    this.scene.tweens.add({ targets: this.sprite, scaleX: 1.2, scaleY: 0.85, duration: 90, yoyo: true });
  }

  inRange(e, range) {
    if (!e.alive) return false;
    if (e.flying && !this.def.hitsAir) return false;
    return (e.x - this.x) ** 2 + (e.y - this.y) ** 2 <= range * range;
  }

  pickTarget(enemies, range) {
    let best = null;
    for (const e of enemies) {
      if (!this.inRange(e, range)) continue;
      if (!best) { best = e; continue; }
      if (this.def.targeting === 'strongest' ? e.hp > best.hp : e.progress > best.progress) best = e;
    }
    return best;
  }

  update(dt, now, enemies) {
    this.cooldown -= dt;
    if (this.cooldown > 0) return;
    const s = this.stats;
    if (this.type === 'gong') {
      const hit = enemies.filter(e => this.inRange(e, s.range));
      if (!hit.length) return;
      this.cooldown = s.fireRateMs;
      this.scene.gongPulse(this, hit, s, now);
      sfx.gong();
      this.recoil();
      return;
    }
    const target = this.pickTarget(enemies, s.range);
    if (!target) return;
    this.cooldown = s.fireRateMs;
    this.recoil();
    if (this.type === 'lantern') {
      const shots = s.shots || 1;
      for (let i = 0; i < shots; i++) {
        const tgt = i === 0 ? target : (enemies.filter(e => e !== target && this.inRange(e, s.range))[0] || target);
        this.scene.fireProjectile({ kind: 'ember', from: this, target: tgt, damage: s.damage, speed: s.projectileSpeed, offset: shots > 1 ? (i ? 10 : -10) : 0 });
      }
      sfx.shoot();
    } else if (this.type === 'firecracker') {
      this.scene.fireProjectile({ kind: 'cracker', from: this, target, damage: s.damage, speed: s.projectileSpeed, splash: s.splashRadius, cluster: s.clusterBlasts });
      sfx.cracker();
    } else if (this.type === 'sky') {
      this.scene.fireProjectile({ kind: 'sky', from: this, target, damage: s.damage, speed: s.projectileSpeed });
      sfx.sky();
    }
  }

  recoil() {
    this.scene.tweens.add({ targets: this.sprite, scaleY: 0.9, scaleX: 1.06, duration: 70, yoyo: true });
  }

  destroy() {
    this.sprite.destroy();
    this.glow.destroy();
  }
}
