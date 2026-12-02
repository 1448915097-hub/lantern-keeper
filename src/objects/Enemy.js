import { BALANCE, pointAt } from '../data/config.js';

const TEXTURE = { wisp: 'wisp', fox: 'fox', husk: 'husk', moth: 'moth', boss: 'serpent' };

// An enemy walks the path by distance (px). All times are simulation milliseconds.
export class Enemy {
  constructor(scene, type, { wave, hpMul, dist = 0 }) {
    const def = BALANCE.enemies[type];
    this.scene = scene;
    this.type = type;
    this.def = def;
    this.wave = wave;
    this.maxHp = Math.round(def.hp * hpMul);
    this.hp = this.maxHp;
    this.armor = def.armor;
    this.flying = def.flying;
    this.isBoss = type === 'boss';
    this.dist = dist;
    this.alive = true;
    this.slowFactor = 0;
    this.slowUntil = 0;
    this.frozenUntil = 0;
    this.flashUntil = 0;
    this.enraged = false;
    this.summonTimer = def.summonEveryMs || 0;
    this.bobSeed = Math.random() * Math.PI * 2;

    const p = pointAt(scene.path, dist);
    this.x = p.x; this.y = p.y;
    if (this.flying) {
      this.shadow = scene.add.ellipse(p.x, p.y + 10, 18, 6, 0x000000, 0.35).setDepth(5);
    }
    this.sprite = scene.add.sprite(p.x, p.y, TEXTURE[type]).play(`${TEXTURE[type]}-move`);
    this.sprite.anims.setProgress(Math.random());
    if (this.isBoss) this.sprite.setOrigin(0.5, 0.7);
    this.sprite.setAlpha(0);
    scene.tweens.add({ targets: this.sprite, alpha: 1, duration: 250 });
  }

  get progress() { return this.dist; }

  update(dt, now) {
    if (!this.alive) return;
    const frozen = now < this.frozenUntil;
    let speed = this.def.speed;
    if (now < this.slowUntil) speed *= 1 - this.slowFactor;
    if (this.enraged) speed *= this.def.enrageSpeedMul;
    if (!frozen) this.dist += (speed * dt) / 1000;

    const p = pointAt(this.scene.path, this.dist);
    const bob = this.flying ? -12 + Math.sin(now / 180 + this.bobSeed) * 3 : 0;
    this.x = p.x; this.y = p.y + bob;
    this.sprite.setPosition(this.x, this.y);
    if (p.dx !== 0) this.sprite.setFlipX(p.dx < 0);
    this.sprite.setDepth(this.flying ? 900 + p.y : 100 + p.y);
    if (this.shadow) this.shadow.setPosition(p.x, p.y + 10);

    // status tints (hit flash has priority)
    if (now < this.flashUntil) this.sprite.setTintFill(0xffffff);
    else if (frozen) this.sprite.setTint(0x9fe6ff);
    else if (now < this.slowUntil) this.sprite.setTint(0xb4b0ff);
    else if (this.enraged) this.sprite.setTint(0xff8f8f);
    else this.sprite.clearTint();
    if (frozen) this.sprite.anims.pause(); else if (this.sprite.anims.isPaused) this.sprite.anims.resume();

    if (this.isBoss && !frozen) {
      this.summonTimer -= dt;
      if (this.summonTimer <= 0) {
        this.summonTimer = this.enraged ? this.def.enrageSummonEveryMs : this.def.summonEveryMs;
        this.scene.bossSummon(this);
      }
    }
    if (this.dist >= this.scene.path.length) this.scene.enemyReachedLamp(this);
  }

  applySlow(factor, ms, now) {
    if (factor >= this.slowFactor || now >= this.slowUntil) this.slowFactor = factor;
    this.slowUntil = Math.max(this.slowUntil, now + ms);
  }

  freeze(ms, now) { this.frozenUntil = Math.max(this.frozenUntil, now + ms); }

  // Returns the HP actually removed.
  takeDamage(amount, now, ignoreArmor = false) {
    if (!this.alive) return 0;
    const dmg = ignoreArmor ? amount : Math.max(1, amount - this.armor);
    this.hp -= dmg;
    this.flashUntil = now + 60;
    if (this.isBoss && !this.enraged && this.hp > 0 && this.hp / this.maxHp <= this.def.enrageAtHpRatio) {
      this.enraged = true;
      this.scene.bossEnraged(this);
    }
    if (this.hp <= 0) this.scene.enemyKilled(this);
    return dmg;
  }

  destroy() {
    this.alive = false;
    this.sprite.destroy();
    if (this.shadow) this.shadow.destroy();
  }
}
