import Phaser from 'phaser';
import {
  BALANCE, LEVEL, GAME_W, GAME_H, TILE, MAP_X, MAP_Y, MAP_W, MAP_H, PANEL_X, TOWER_TYPES, COLORS, NIGHT_HOURS,
  buildPath, pathTiles, tileCenter, worldToTile, towerStats, totalInvested,
} from '../data/config.js';
import { Enemy } from '../objects/Enemy.js';
import { Tower } from '../objects/Tower.js';
import { text, button, floatText } from '../ui/ui.js';
import { sfx, isMuted, setMuted } from '../systems/audio.js';
import { saveRecord } from '../systems/storage.js';

const ENEMY_ICON = { wisp: 'wisp', fox: 'fox', husk: 'husk', moth: 'moth', boss: 'serpent' };

export class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.difficulty = data.difficulty || 'normal';
  }

  // ------------------------------------------------------------------ setup
  create() {
    const diff = BALANCE.difficulty[this.difficulty];
    this.diffDef = diff;
    this.path = buildPath();
    this.coins = diff.startCoins;
    this.lampHp = BALANCE.player.lampHp;
    this.score = 0;
    this.kills = 0;
    this.leaked = 0;
    this.waveIndex = 0;                // number of waves launched
    this.waveState = {};               // wave -> { pending, alive, cleared }
    this.spawnQueue = [];
    this.enemies = [];
    this.towers = [];
    this.projectiles = [];
    this.simTime = 0;
    this.speed = 1;
    this.paused = false;
    this.over = false;
    this.mode = null;                  // null | 'build' | 'firework'
    this.buildType = null;
    this.selected = null;
    this.skillReadyAt = { firework: 0, bell: 0 };
    this.boss = null;
    this.bannerC = null;
    this.popup = null;
    this.popupUp = null;
    this.pointer = null;
    this.panelSig = null;
    this.anims.globalTimeScale = 1;
    this.anims.resumeAll();
    this.time.timeScale = 1;
    this.time.paused = false;
    this.tweens.timeScale = 1;

    this.buildGrid();
    this.createWorld();
    this.createHud();
    this.createPanel();
    this.createInput();
    this.refreshPanel();

    this.cameras.main.fadeIn(400, 5, 6, 13);
    this.banner('守夜開始', '在綠色空地建造防禦塔，準備好就按「開始第 1 波」');

    // Debug hooks for playtesting (used by PLAYTEST.md); harmless in normal play.
    window.__lk = this;
  }

  buildGrid() {
    this.grid = [];
    const pathSet = pathTiles();
    for (let r = 0; r < LEVEL.rows; r++) {
      this.grid[r] = [];
      for (let c = 0; c < LEVEL.cols; c++) this.grid[r][c] = pathSet.has(`${c},${r}`) ? 'path' : null;
    }
    const t = LEVEL.temple;
    for (let r = t.row; r < t.row + t.rows; r++) for (let c = t.col; c < t.col + t.cols; c++) this.grid[r][c] = 'temple';
    for (const [c, r] of LEVEL.blocked) this.grid[r][c] = 'blocked';
  }

  createWorld() {
    this.add.image(MAP_X, MAP_Y, 'map').setOrigin(0).setDepth(0);

    // mist rolling in from the entrance
    const entry = this.path.points[0];
    this.fog = this.add.particles(0, 0, 'puff', {
      frame: 0, x: { min: 0, max: 40 }, y: { min: entry.y - 50, max: entry.y + 50 },
      speedX: { min: 10, max: 40 }, speedY: { min: -6, max: 6 }, scale: { start: 2.5, end: 5 },
      alpha: { start: 0.22, end: 0 }, lifespan: 3200, frequency: 180, tint: 0x8d9cc7,
    }).setDepth(50);

    // the eternal lamp (objective)
    const lc = tileCenter(...LEVEL.lamp);
    this.lampGlow = this.add.circle(lc.x, lc.y, 70, 0xffb347, 0.16).setDepth(45).setBlendMode('ADD');
    this.tweens.add({ targets: this.lampGlow, scale: 1.12, alpha: 0.1, duration: 1300, yoyo: true, repeat: -1 });
    this.lamp = this.add.sprite(lc.x, lc.y + 18, 'lamp').setOrigin(0.5, 1).play('lamp-move').setDepth(100 + lc.y);

    // night overlay brightens toward dawn as waves are cleared
    this.night = this.add.rectangle(MAP_X, MAP_Y, MAP_W, MAP_H, 0x070a1e, 0.32).setOrigin(0).setDepth(1500);
    this.dawn = this.add.rectangle(MAP_X, MAP_Y, MAP_W, MAP_H, 0xffa860, 0).setOrigin(0).setDepth(1501).setBlendMode('ADD');

    this.overlayG = this.add.graphics().setDepth(1600);   // hover / range
    this.barsG = this.add.graphics().setDepth(2000);      // HP bars
    this.ghost = this.add.sprite(0, 0, 'tower-lantern', 0).setOrigin(0.5, 1).setAlpha(0.6).setVisible(false).setDepth(1700);
  }

  // ------------------------------------------------------------------ HUD (top bar)
  createHud() {
    this.add.rectangle(0, 0, MAP_W, MAP_Y, COLORS.panelDark).setOrigin(0).setDepth(2500);
    this.add.rectangle(0, MAP_Y - 2, MAP_W, 2, COLORS.gold, 0.6).setOrigin(0).setDepth(2500);
    const d = 2501;
    this.add.image(26, 32, 'icon-lamp').setScale(1.4).setDepth(d);
    text(this, 48, 10, '長明燈', 12, COLORS.muted).setDepth(d);
    this.lampText = text(this, 48, 26, '', 20, COLORS.ink).setDepth(d);
    this.lampBarBg = this.add.rectangle(120, 36, 110, 10, 0x2a1a1a).setOrigin(0, 0.5).setDepth(d);
    this.lampBar = this.add.rectangle(120, 36, 110, 10, COLORS.red).setOrigin(0, 0.5).setDepth(d);

    this.add.image(272, 32, 'icon-coin').setScale(1.4).setDepth(d);
    text(this, 294, 10, '香火錢', 12, COLORS.muted).setDepth(d);
    this.coinText = text(this, 294, 26, '', 22, COLORS.goldText).setDepth(d);

    text(this, 420, 10, '波次', 12, COLORS.muted).setDepth(d);
    this.waveText = text(this, 420, 26, '', 20, COLORS.ink).setDepth(d);
    this.hourText = text(this, 540, 30, '', 14, COLORS.cyanText).setDepth(d);

    text(this, 650, 10, '分數', 12, COLORS.muted).setDepth(d);
    this.scoreText = text(this, 650, 26, '', 20, COLORS.ink).setDepth(d);

    text(this, 820, 10, '難度', 12, COLORS.muted).setDepth(d);
    text(this, 820, 26, this.diffDef.label, 18, COLORS.ink).setDepth(d);
    this.speedTag = text(this, 880, 26, '', 18, COLORS.goldText).setDepth(d);

    // boss HP bar (hidden until the boss appears)
    this.bossBar = this.add.container(MAP_W / 2, MAP_Y + 22).setDepth(2400).setVisible(false);
    const bbBg = this.add.rectangle(0, 0, 420, 16, 0x0a0b14, 0.85).setStrokeStyle(2, 0x9aa3e8);
    this.bossFill = this.add.rectangle(-208, 0, 416, 10, 0x9aa3e8).setOrigin(0, 0.5);
    const bbName = text(this, 0, -20, '霧魘大蛇', 14, '#c9d0ff', { stroke: '#0a0b14', strokeThickness: 4 }).setOrigin(0.5);
    this.bossBar.add([bbBg, this.bossFill, bbName]);
  }

  // ------------------------------------------------------------------ right panel
  createPanel() {
    const x0 = PANEL_X;
    this.add.rectangle(x0, 0, GAME_W - x0, GAME_H, COLORS.panelDark).setOrigin(0).setDepth(2500);
    this.add.rectangle(x0, 0, 2, GAME_H, COLORS.gold, 0.6).setOrigin(0).setDepth(2501);
    const d = 2502;
    text(this, x0 + 16, 12, '防禦塔', 16, COLORS.goldText).setDepth(d);
    text(this, x0 + 80, 15, '點一下，再點地圖空地', 11, COLORS.muted).setDepth(d);

    this.cards = {};
    TOWER_TYPES.forEach((type, i) => {
      const def = BALANCE.towers[type];
      const y = 40 + i * 66;
      const c = this.add.container(x0 + 10, y).setDepth(d);
      const bg = this.add.rectangle(0, 0, 220, 60, 0x1a2040).setOrigin(0).setStrokeStyle(2, COLORS.panelLine);
      const icon = this.add.image(28, 56, `tower-${type}`, 0).setOrigin(0.5, 1).setScale(0.95);
      const name = text(this, 58, 6, def.name, 15, COLORS.ink);
      const coin = this.add.image(64, 36, 'icon-coin');
      const cost = text(this, 74, 28, `${def.cost}`, 14, COLORS.goldText);
      const desc = text(this, 110, 30, def.desc, 11, COLORS.muted, { wordWrap: { width: 108 } });
      c.add([bg, icon, name, coin, cost, desc]);
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => bg.setFillStyle(0x252d58));
      bg.on('pointerout', () => bg.setFillStyle(0x1a2040));
      bg.on('pointerdown', (p) => { if (!p.rightButtonDown()) this.selectBuild(type); });
      this.cards[type] = { c, bg, cost };
    });

    // skills
    text(this, x0 + 16, 310, '技能', 16, COLORS.goldText).setDepth(d);
    this.skillUi = {};
    [['firework', 'icon-firework'], ['bell', 'icon-bell']].forEach(([id, icon], i) => {
      const s = BALANCE.skills[id];
      const x = x0 + 10 + i * 112, y = 336;
      const c = this.add.container(x, y).setDepth(d);
      const bg = this.add.rectangle(0, 0, 106, 58, 0x1a2040).setOrigin(0).setStrokeStyle(2, COLORS.panelLine);
      const ic = this.add.image(22, 29, icon).setScale(2);
      const name = text(this, 44, 8, s.name, 15, COLORS.ink);
      const key = text(this, 44, 30, s.desc, 10, COLORS.muted, { wordWrap: { width: 60 } });
      const shade = this.add.rectangle(0, 58, 106, 0, 0x000000, 0.6).setOrigin(0, 1);
      const cd = text(this, 53, 29, '', 18, COLORS.ink, { stroke: '#0a0b14', strokeThickness: 4 }).setOrigin(0.5);
      c.add([bg, ic, name, key, shade, cd]);
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerdown', (p) => { if (!p.rightButtonDown()) this.useSkill(id); });
      this.skillUi[id] = { bg, shade, cd };
    });

    // info box (selected tower or next-wave preview)
    this.infoBox = this.add.container(x0 + 10, 406).setDepth(d);
    this.infoBox.add(this.add.rectangle(0, 0, 220, 140, 0x10152c).setOrigin(0).setStrokeStyle(1, COLORS.panelLine));
    this.infoTitle = text(this, 10, 8, '', 15, COLORS.goldText);
    this.infoBody = text(this, 10, 32, '', 12, COLORS.ink, { lineSpacing: 4 });
    this.infoIcons = this.add.container(0, 0);
    this.infoBox.add([this.infoTitle, this.infoBody, this.infoIcons]);

    // wave + game controls
    this.waveBtn = button(this, x0 + 10, 556, 220, 40, '', () => this.callWave(), { size: 16, fill: 0x6b2e2e }).setDepth(d);
    this.speedBtn = button(this, x0 + 10, 602, 70, 30, '×1', () => this.toggleSpeed(), { size: 14 }).setDepth(d);
    this.pauseBtn = button(this, x0 + 85, 602, 70, 30, '暫停', () => this.togglePause(), { size: 14 }).setDepth(d);
    this.muteBtn = button(this, x0 + 160, 602, 70, 30, isMuted() ? '靜音' : '音效', () => this.toggleMute(), { size: 14 }).setDepth(d);

    this.pauseShade = this.add.rectangle(MAP_X, MAP_Y, MAP_W, MAP_H, 0x000000, 0.45).setOrigin(0).setDepth(2450).setVisible(false);
    this.pauseText = text(this, MAP_W / 2, MAP_Y + MAP_H / 2, '暫停中\n點右下角「繼續」返回', 28, COLORS.ink, { align: 'center' }).setOrigin(0.5).setDepth(2451).setVisible(false);
  }

  createInput() {
    this.input.mouse?.disableContextMenu();
    this.input.on('pointermove', (p) => this.onPointerMove(p));
    this.input.on('pointerdown', (p, over) => { if (!over || over.length === 0) this.onPointerDown(p); });
    const kb = this.input.keyboard;
    // The game is fully mouse-driven (4399-style). Only three optional shortcuts remain.
    kb.addCapture('SPACE'); // keep Space from scrolling the web page
    kb.on('keydown-SPACE', () => this.callWave());
    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown-ESC', () => this.cancelMode());
  }

  // ------------------------------------------------------------------ input
  inMap(p) { return p.x >= MAP_X && p.x < MAP_X + MAP_W && p.y >= MAP_Y && p.y < MAP_Y + MAP_H; }

  canBuildAt(col, row) {
    return row >= 0 && row < LEVEL.rows && col >= 0 && col < LEVEL.cols && this.grid[row][col] === null;
  }

  onPointerMove(p) { this.pointer = { x: p.x, y: p.y }; }

  onPointerDown(p) {
    if (this.over) return;
    if (p.rightButtonDown()) { this.cancelMode(); return; }
    if (!this.inMap(p) || this.paused) return;
    const { col, row } = worldToTile(p.x, p.y);
    if (this.mode === 'firework') { this.castFirework(p.x, p.y); return; }
    if (this.mode === 'build') {
      const cost = BALANCE.towers[this.buildType].cost;
      if (!this.canBuildAt(col, row)) {
        const cell = this.grid[row]?.[col];
        if (cell instanceof Tower) { this.selectTower(cell); return; }
        sfx.error(); floatText(this, p.x, p.y, '這裡不能建造', COLORS.redText); return;
      }
      if (this.coins < cost) { sfx.error(); floatText(this, p.x, p.y, '香火錢不足', COLORS.redText); return; }
      this.buildTower(this.buildType, col, row);
      this.cancelMode(); // one click = one tower, like classic flash TD games
      return;
    }
    const cell = this.grid[row]?.[col];
    if (cell instanceof Tower) this.selectTower(cell);
    else this.selectTower(null);
  }

  selectBuild(type) {
    if (this.over) return;
    if (this.mode === 'build' && this.buildType === type) { this.cancelMode(); return; }
    this.selectTower(null);
    this.mode = 'build';
    this.buildType = type;
    this.ghost.setTexture(`tower-${type}`, 0);
    sfx.click();
    this.refreshPanel();
  }

  cancelMode() {
    this.mode = null;
    this.buildType = null;
    this.selectTower(null);
  }

  selectTower(t) {
    this.selected = t;
    if (t) { this.mode = null; this.buildType = null; sfx.click(); }
    this.refreshPanel();
  }

  // ------------------------------------------------------------------ towers
  buildTower(type, col, row) {
    const def = BALANCE.towers[type];
    this.coins -= def.cost;
    const t = new Tower(this, type, col, row);
    this.grid[row][col] = t;
    this.towers.push(t);
    sfx.build();
    const c = tileCenter(col, row);
    this.add.sprite(c.x, c.y + 10, 'puff').setTint(0xd8c8a8).setDepth(1400).play('puff-play').once('animationcomplete', function () { this.destroy(); });
    floatText(this, c.x, c.y - 30, `-${def.cost}`, COLORS.goldText);
    this.refreshPanel();
  }

  upgradeSelected() {
    const t = this.selected;
    if (!t || this.over) return;
    if (t.maxed) { sfx.error(); return; }
    const cost = t.upgradeCost;
    if (this.coins < cost) { sfx.error(); floatText(this, t.x, t.y - 30, '香火錢不足', COLORS.redText); return; }
    this.coins -= cost;
    t.upgrade();
    sfx.upgrade();
    this.add.sprite(t.x, t.y, 'spark').setScale(3).setDepth(1400).play('spark-play').once('animationcomplete', function () { this.destroy(); });
    floatText(this, t.x, t.y - 34, `Lv.${t.level}!`, COLORS.greenText, 16);
    this.refreshPanel();
  }

  sellSelected() {
    const t = this.selected;
    if (!t || this.over) return;
    const refund = Math.floor(totalInvested(t.type, t.level) * BALANCE.player.sellRatio);
    this.coins += refund;
    this.grid[t.row][t.col] = null;
    this.towers = this.towers.filter((x) => x !== t);
    t.destroy();
    sfx.sell();
    floatText(this, t.x, t.y - 20, `+${refund}`, COLORS.goldText);
    this.selectTower(null);
  }

  // ------------------------------------------------------------------ waves
  canCallWave() {
    return !this.over && this.waveIndex < BALANCE.waves.length && this.spawnQueue.length === 0;
  }

  callWave() {
    if (!this.canCallWave() || this.paused) { if (!this.over) sfx.error(); return; }
    const early = this.enemies.length > 0;
    const w = BALANCE.waves[this.waveIndex];
    this.waveIndex++;
    const n = this.waveIndex;
    let count = 0;
    for (const g of w.groups) {
      for (let i = 0; i < g.count; i++) this.spawnQueue.push({ at: this.simTime + g.delayMs + i * g.intervalMs, type: g.type, wave: n });
      count += g.count;
    }
    this.spawnQueue.sort((a, b) => a.at - b.at);
    this.waveState[n] = { pending: count, alive: 0, cleared: false };
    if (early) {
      this.coins += BALANCE.player.earlyCallBonus;
      floatText(this, PANEL_X + 120, 548, `提早召喚 +${BALANCE.player.earlyCallBonus}`, COLORS.goldText, 15);
    }
    if (w.boss) {
      sfx.boss();
      this.cameras.main.flash(500, 120, 20, 40);
      this.cameras.main.shake(600, 0.006);
      this.banner('霧魘大蛇 現身', '它會不斷分裂出霧魅；生命低於一半時會暴怒加速！', '#ff7a8a');
    } else {
      sfx.waveStart();
      this.banner(`第 ${n} 波`, NIGHT_HOURS[n - 1]);
    }
    this.refreshPanel();
  }

  hpMul(wave) {
    return this.diffDef.enemyHpMul * (1 + BALANCE.hpGrowthPerWave * (wave - 1));
  }

  spawnEnemy(type, wave, dist = 0) {
    const e = new Enemy(this, type, { wave, hpMul: this.hpMul(wave), dist });
    this.enemies.push(e);
    this.waveState[wave].alive++;
    if (e.isBoss) { this.boss = e; this.bossBar.setVisible(true); }
    return e;
  }

  bossSummon(boss) {
    const n = boss.def.summonCount;
    for (let i = 0; i < n; i++) {
      const e = this.spawnEnemy(boss.def.summonType, boss.wave, Math.max(0, boss.dist - 14 - i * 18));
      e.sprite.setScale(0.4);
      this.tweens.add({ targets: e.sprite, scale: 1, duration: 300 });
    }
    this.add.sprite(boss.x, boss.y, 'puff').setScale(2.5).setTint(0x8d9cc7).setDepth(1400).play('puff-play').once('animationcomplete', function () { this.destroy(); });
  }

  bossEnraged(boss) {
    this.cameras.main.shake(400, 0.008);
    sfx.boss();
    this.banner('霧魘大蛇 暴怒！', '速度提升、召喚加快', '#ff7a8a');
    this.bossFill.setFillStyle(0xff4d6d);
  }

  enemyKilled(e) {
    if (!e.alive) return;
    this.coins += e.def.reward;
    this.score += e.def.score;
    this.kills++;
    this.waveState[e.wave].alive--;
    this.add.sprite(e.x, e.y, 'puff').setScale(e.isBoss ? 5 : 1.4).setDepth(1400).play('puff-play').once('animationcomplete', function () { this.destroy(); });
    floatText(this, e.x, e.y - 14, `+${e.def.reward}`, COLORS.goldText, 12);
    sfx.kill(); sfx.coin();
    if (e.isBoss) {
      this.boss = null;
      this.bossBar.setVisible(false);
      this.cameras.main.shake(700, 0.01);
      this.cameras.main.flash(400, 255, 230, 180);
      for (let i = 0; i < 6; i++) {
        this.time.delayedCall(i * 120, () => {
          this.add.sprite(e.x + Phaser.Math.Between(-40, 40), e.y + Phaser.Math.Between(-30, 30), 'explosion').setScale(2.5).setDepth(1400).play('explosion-play').once('animationcomplete', function () { this.destroy(); });
          sfx.explode();
        });
      }
      this.banner('霧魘大蛇 消散', '黎明就要來了');
    }
    e.destroy();
  }

  enemyReachedLamp(e) {
    if (!e.alive) return;
    const dmg = e.def.lampDamage;
    this.lampHp = Math.max(0, this.lampHp - dmg);
    this.leaked++;
    this.waveState[e.wave].alive--;
    if (e.isBoss) { this.boss = null; this.bossBar.setVisible(false); }
    e.destroy();
    sfx.leak();
    this.cameras.main.shake(200, 0.004);
    this.lamp.setTintFill(0xff4d4d);
    this.time.delayedCall(120, () => this.lamp.clearTint());
    floatText(this, this.lamp.x, this.lamp.y - 70, `長明燈 -${dmg}`, COLORS.redText, 16);
    if (this.lampHp <= 0) this.gameOver(false);
  }

  checkWaves() {
    for (const [n, s] of Object.entries(this.waveState)) {
      if (s.cleared || s.pending > 0 || s.alive > 0) continue;
      s.cleared = true;
      const reward = BALANCE.player.waveClearBase + BALANCE.player.waveClearPerWave * Number(n);
      this.coins += reward;
      sfx.waveClear();
      floatText(this, MAP_W / 2, MAP_Y + 80, `第 ${n} 波 守住了！ +${reward}`, COLORS.goldText, 20);
      // brighten toward dawn
      const cleared = Object.values(this.waveState).filter((x) => x.cleared).length;
      const k = cleared / BALANCE.waves.length;
      this.tweens.add({ targets: this.night, alpha: 0.32 * (1 - k), duration: 1500 });
      this.tweens.add({ targets: this.dawn, alpha: 0.08 * k, duration: 1500 });
      this.refreshPanel();
    }
    const allLaunched = this.waveIndex >= BALANCE.waves.length;
    if (allLaunched && this.spawnQueue.length === 0 && this.enemies.length === 0 && Object.values(this.waveState).every((s) => s.cleared)) {
      this.gameOver(true);
    }
  }

  // ------------------------------------------------------------------ combat
  fireProjectile({ kind, from, target, damage, speed, splash = 0, cluster = 0, offset = 0 }) {
    const key = kind === 'ember' ? 'ember' : kind === 'cracker' ? 'cracker' : 'sky';
    const sx = from.x + offset, sy = from.y - 22;
    const p = {
      kind, target, damage, speed, splash, cluster, alive: true,
      x: sx, y: sy, tx: target.x, ty: target.y, sx, sy,
      sprite: this.add.image(sx, sy, key).setDepth(1300),
    };
    if (kind === 'ember') p.sprite.setBlendMode('ADD');
    p.total = Math.max(1, Math.hypot(p.tx - sx, p.ty - sy));
    this.projectiles.push(p);
  }

  updateProjectiles(dt) {
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      const homing = p.kind !== 'cracker';
      if (homing && p.target.alive) { p.tx = p.target.x; p.ty = p.target.y; }
      const dx = p.tx - p.x, dy = p.ty - p.y;
      const d = Math.hypot(dx, dy);
      const step = (p.speed * dt) / 1000;
      if (d <= step + 2) { this.projectileHit(p); continue; }
      p.x += (dx / d) * step; p.y += (dy / d) * step;
      if (p.kind === 'cracker') {
        const prog = 1 - Math.hypot(p.tx - p.x, p.ty - p.y) / p.total;
        p.sprite.setPosition(p.x, p.y - Math.sin(prog * Math.PI) * 26).setScale(1 + Math.sin(prog * Math.PI) * 0.6);
        p.sprite.rotation += dt * 0.02;
      } else {
        p.sprite.setPosition(p.x, p.y);
        if (p.kind === 'sky') p.sprite.setRotation(Math.atan2(dy, dx) + Math.PI / 2);
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }

  projectileHit(p) {
    p.alive = false;
    p.sprite.destroy();
    const now = this.simTime;
    if (p.kind === 'ember') {
      if (p.target.alive) { p.target.takeDamage(p.damage, now); sfx.hit(); }
      this.add.sprite(p.x, p.y, 'spark').setDepth(1400).setBlendMode('ADD').play('spark-play').once('animationcomplete', function () { this.destroy(); });
    } else if (p.kind === 'sky') {
      if (p.target.alive) p.target.takeDamage(p.damage, now);
      this.add.sprite(p.x, p.y, 'explosion').setScale(0.8).setDepth(1400).play('explosion-play').once('animationcomplete', function () { this.destroy(); });
      sfx.explode();
    } else {
      this.explode(p.x, p.y, p.splash, p.damage, { hitsAir: false });
      for (let i = 0; i < p.cluster; i++) {
        this.time.delayedCall(110 * (i + 1), () => {
          if (this.over) return;
          const a = Math.random() * Math.PI * 2;
          this.explode(p.x + Math.cos(a) * 28, p.y + Math.sin(a) * 28, p.splash * 0.7, p.damage * 0.5, { hitsAir: false, scale: 0.7 });
        });
      }
    }
  }

  explode(x, y, radius, damage, { hitsAir = false, ignoreArmor = false, scale = 1, visual = true } = {}) {
    if (visual) {
      this.add.sprite(x, y, 'explosion').setScale((radius / 24) * scale * 1.1).setDepth(1400).play('explosion-play').once('animationcomplete', function () { this.destroy(); });
      sfx.explode();
    }
    const now = this.simTime;
    for (const e of this.enemies) {
      if (!e.alive || (e.flying && !hitsAir)) continue;
      const r = radius + (e.isBoss ? 30 : 10);
      if ((e.x - x) ** 2 + (e.y - y) ** 2 <= r * r) e.takeDamage(damage, now, ignoreArmor);
    }
  }

  gongPulse(tower, hit, s, now) {
    const ring = this.add.circle(tower.x, tower.y, 10).setStrokeStyle(4, 0xf5d58a, 0.9).setDepth(1350);
    this.tweens.add({ targets: ring, radius: s.range, alpha: 0, duration: 380, ease: 'Cubic.Out', onComplete: () => ring.destroy() });
    for (const e of hit) {
      e.takeDamage(s.damage, now);
      if (e.alive) e.applySlow(s.slow, s.slowMs, now);
    }
  }

  // ------------------------------------------------------------------ skills
  skillReady(id) { return this.simTime >= this.skillReadyAt[id]; }

  useSkill(id) {
    if (this.over || this.paused) return;
    if (!this.skillReady(id)) { sfx.error(); return; }
    if (id === 'firework') {
      this.selectTower(null);
      this.mode = this.mode === 'firework' ? null : 'firework';
      sfx.click();
      this.refreshPanel();
      return;
    }
    // bell: freeze everything
    const s = BALANCE.skills.bell;
    this.skillReadyAt.bell = this.simTime + s.cooldownMs;
    sfx.bell();
    this.cameras.main.flash(300, 200, 230, 255);
    const lc = tileCenter(...LEVEL.lamp);
    for (let i = 0; i < 3; i++) {
      const ring = this.add.circle(lc.x, lc.y, 20).setStrokeStyle(6, 0xc4f7ff, 0.8).setDepth(1350);
      this.tweens.add({ targets: ring, radius: 1000, alpha: 0, duration: 1200, delay: i * 180, onComplete: () => ring.destroy() });
    }
    const icon = this.add.image(MAP_W / 2, MAP_Y + MAP_H / 2, 'icon-bell').setScale(10).setAlpha(0.9).setDepth(2300);
    this.tweens.add({ targets: icon, scale: 14, alpha: 0, duration: 900, onComplete: () => icon.destroy() });
    for (const e of this.enemies) e.freeze(s.freezeMs, this.simTime);
    this.banner('晨鐘', `全場敵人定身 ${s.freezeMs / 1000} 秒`, '#c4f7ff');
  }

  castFirework(x, y) {
    const s = BALANCE.skills.firework;
    this.mode = null;
    this.skillReadyAt.firework = this.simTime + s.cooldownMs;
    sfx.firework();
    const trail = this.add.image(x, MAP_Y + MAP_H, 'ember').setScale(1.5).setDepth(1450).setBlendMode('ADD');
    this.tweens.add({
      targets: trail, y, duration: 380, ease: 'Quad.Out',
      onComplete: () => {
        trail.destroy();
        this.add.sprite(x, y, 'firework').setScale((s.radius * 2) / 80 * 1.1).setDepth(1450).setBlendMode('ADD').play('firework-play').once('animationcomplete', function () { this.destroy(); });
        this.cameras.main.shake(250, 0.006);
        this.explode(x, y, s.radius, s.damage, { hitsAir: true, ignoreArmor: true, visual: false });
      },
    });
    this.refreshPanel();
  }

  // ------------------------------------------------------------------ controls
  toggleSpeed() {
    if (this.over) return;
    this.speed = this.speed === 1 ? 2 : 1;
    this.tweens.timeScale = this.speed;
    this.time.timeScale = this.speed;
    this.anims.globalTimeScale = this.speed;
    this.speedBtn.setLabel(`×${this.speed}`);
  }

  togglePause() {
    if (this.over) return;
    this.paused = !this.paused;
    if (this.paused) { this.tweens.pauseAll(); this.anims.pauseAll(); this.time.paused = true; this.fog.pause(); }
    else { this.tweens.resumeAll(); this.anims.resumeAll(); this.time.paused = false; this.fog.resume(); }
    this.pauseBtn.setLabel(this.paused ? '繼續' : '暫停');
    this.pauseShade.setVisible(this.paused);
    this.pauseText.setVisible(this.paused);
  }

  toggleMute() {
    setMuted(!isMuted());
    this.muteBtn.setLabel(isMuted() ? '靜音' : '音效');
  }

  banner(title, sub = '', color = COLORS.goldText) {
    if (this.bannerC) this.bannerC.destroy();
    const c = this.add.container(MAP_W / 2, MAP_Y + MAP_H / 2 - 40).setDepth(2600);
    const bg = this.add.rectangle(0, 0, MAP_W, 88, 0x05060d, 0.72);
    const t1 = text(this, 0, -14, title, 34, color, { stroke: '#0a0b14', strokeThickness: 6 }).setOrigin(0.5);
    const t2 = text(this, 0, 26, sub, 15, COLORS.ink).setOrigin(0.5);
    c.add([bg, t1, t2]);
    c.setAlpha(0);
    this.bannerC = c;
    this.tweens.add({ targets: c, alpha: 1, duration: 200, hold: 1400, yoyo: true, onComplete: () => { if (this.bannerC === c) this.bannerC = null; c.destroy(); } });
  }

  // ------------------------------------------------------------------ panel refresh
  refreshPanel() {
    // tower cards
    for (const type of TOWER_TYPES) {
      const card = this.cards[type];
      const afford = this.coins >= BALANCE.towers[type].cost;
      card.c.setAlpha(afford ? 1 : 0.5);
      card.bg.setStrokeStyle(2, this.mode === 'build' && this.buildType === type ? COLORS.gold : COLORS.panelLine);
    }
    this.skillUi.firework.bg.setStrokeStyle(2, this.mode === 'firework' ? COLORS.gold : COLORS.panelLine);

    // info box
    this.infoIcons.removeAll(true);
    const t = this.selected;
    if (t) {
      const s = t.stats;
      const def = t.def;
      this.infoTitle.setText(`${def.name}　Lv.${t.level}${t.maxed ? '（滿級）' : ''}`);
      const lines = [];
      lines.push(`傷害 ${s.damage}${s.shots > 1 ? ` ×${s.shots}` : ''}　攻速 ${(1000 / s.fireRateMs).toFixed(2)}/秒`);
      lines.push(`射程 ${s.range}　${def.hitsAir ? '可對空' : '僅對地'}`);
      if (s.splashRadius) lines.push(`爆炸半徑 ${s.splashRadius}${s.clusterBlasts ? `＋連環炸 ${s.clusterBlasts}` : ''}`);
      if (s.slow) lines.push(`緩速 ${Math.round(s.slow * 100)}%　${s.slowMs / 1000} 秒`);
      if (!t.maxed) {
        const n = towerStats(t.type, t.level + 1);
        lines.push(`下一級：傷害 ${n.damage}・射程 ${n.range}`);
      }
      this.infoBody.setText(lines.join('\n'));
    } else {
      if (this.waveIndex < BALANCE.waves.length) {
        const w = BALANCE.waves[this.waveIndex];
        this.infoTitle.setText(`下一波：第 ${this.waveIndex + 1} 波${w.boss ? '（Boss）' : ''}`);
        this.infoBody.setText('');
        const counts = {};
        for (const g of w.groups) counts[g.type] = (counts[g.type] || 0) + g.count;
        Object.entries(counts).forEach(([type, n], i) => {
          const x = 30 + (i % 2) * 104, y = 52 + Math.floor(i / 2) * 44;
          const icon = this.add.image(x, y, ENEMY_ICON[type], 0).setScale(type === 'boss' ? 0.45 : 0.9);
          const label = text(this, x + 22, y - 9, `${BALANCE.enemies[type].name}\n×${n}${BALANCE.enemies[type].flying ? ' 飛' : ''}`, 11, BALANCE.enemies[type].flying ? COLORS.cyanText : COLORS.ink);
          this.infoIcons.add([icon, label]);
        });
      } else {
        this.infoTitle.setText('最後一波！');
        this.infoBody.setText('撐過去，黎明就會到來。');
      }
    }

    // wave button
    const canCall = this.canCallWave();
    if (this.waveIndex >= BALANCE.waves.length) this.waveBtn.setLabel('最後一波進行中').setEnabled(false);
    else if (!canCall) this.waveBtn.setLabel('敵人出現中…').setEnabled(false);
    else if (this.enemies.length > 0) this.waveBtn.setLabel(`提早召喚第 ${this.waveIndex + 1} 波 +${BALANCE.player.earlyCallBonus}`).setEnabled(true);
    else this.waveBtn.setLabel(`開始第 ${this.waveIndex + 1} 波`).setEnabled(true);
    this.updatePopup();
  }

  // Classic flash-TD popup: clicking a tower shows Upgrade / Sell right next to it.
  updatePopup() {
    if (this.popup) { this.popup.forEach((b) => b.destroy()); this.popup = null; this.popupUp = null; }
    const t = this.selected;
    if (!t || this.over) return;
    const x = Phaser.Math.Clamp(t.x, MAP_X + 96, MAP_X + MAP_W - 96);
    const y = t.row >= 2 ? t.y - 76 : t.y + 34;
    const refund = Math.floor(totalInvested(t.type, t.level) * BALANCE.player.sellRatio);
    const up = button(this, x - 92, y, 90, 30, t.maxed ? '已滿級' : `▲升級 ${t.upgradeCost}`, () => this.upgradeSelected(), { size: 13, fill: 0x1f4a2a, line: 0x7ad97a });
    up.setEnabled(!t.maxed && this.coins >= t.upgradeCost);
    const sell = button(this, x + 2, y, 90, 30, `販售 +${refund}`, () => this.sellSelected(), { size: 13, fill: 0x4a1d22, line: 0xe04a3a });
    // kept as top-level objects: Phaser does not hit-test buttons nested two containers deep
    up.setDepth(2440); sell.setDepth(2440);
    this.popup = [up, sell];
    this.popupUp = up;
  }

  updateHud() {
    this.lampText.setText(`${this.lampHp} / ${BALANCE.player.lampHp}`);
    this.lampBar.width = 110 * (this.lampHp / BALANCE.player.lampHp);
    this.coinText.setText(`${this.coins}`);
    this.waveText.setText(`${this.waveIndex} / ${BALANCE.waves.length}`);
    this.hourText.setText(this.waveIndex ? NIGHT_HOURS[this.waveIndex - 1] : '午夜');
    this.scoreText.setText(`${this.score}`);
    this.speedTag.setText(this.speed > 1 ? '×2' : '');
    for (const id of ['firework', 'bell']) {
      const ui = this.skillUi[id];
      const left = this.skillReadyAt[id] - this.simTime;
      const cd = BALANCE.skills[id].cooldownMs;
      ui.shade.height = left > 0 ? 58 * (left / cd) : 0;
      ui.cd.setText(left > 0 ? `${Math.ceil(left / 1000)}` : '');
    }
    if (this.boss) this.bossFill.width = 416 * Math.max(0, this.boss.hp / this.boss.maxHp);
    // keep affordability + wave button in sync without rebuilding the info icons every frame
    const sig = `${this.coins}|${this.enemies.length > 0}|${this.spawnQueue.length === 0}|${this.waveIndex}`;
    if (sig !== this.panelSig) { this.panelSig = sig; this.refreshPanelLight(); }
  }

  refreshPanelLight() {
    for (const type of TOWER_TYPES) this.cards[type].c.setAlpha(this.coins >= BALANCE.towers[type].cost ? 1 : 0.5);
    if (this.selected && !this.selected.maxed) {
      this.popupUp?.setEnabled(this.coins >= this.selected.upgradeCost);
    }
    const canCall = this.canCallWave();
    if (this.waveIndex >= BALANCE.waves.length) this.waveBtn.setLabel('最後一波進行中').setEnabled(false);
    else if (!canCall) this.waveBtn.setLabel('敵人出現中…').setEnabled(false);
    else if (this.enemies.length > 0) this.waveBtn.setLabel(`提早召喚第 ${this.waveIndex + 1} 波 +${BALANCE.player.earlyCallBonus}`).setEnabled(true);
    else this.waveBtn.setLabel(`開始第 ${this.waveIndex + 1} 波`).setEnabled(true);
  }

  drawOverlay() {
    const g = this.overlayG;
    g.clear();
    const p = this.pointer;
    this.ghost.setVisible(false);
    if (this.selected) {
      const s = this.selected.stats;
      g.lineStyle(2, COLORS.gold, 0.8).fillStyle(COLORS.gold, 0.08);
      g.fillCircle(this.selected.x, this.selected.y, s.range).strokeCircle(this.selected.x, this.selected.y, s.range);
      g.lineStyle(2, 0xffffff, 0.9).strokeRect(MAP_X + this.selected.col * TILE, MAP_Y + this.selected.row * TILE, TILE, TILE);
    }
    if (!p || !this.inMap(p) || this.paused) return;
    if (this.mode === 'build') {
      const { col, row } = worldToTile(p.x, p.y);
      const ok = this.canBuildAt(col, row) && this.coins >= BALANCE.towers[this.buildType].cost;
      const c = tileCenter(col, row);
      const color = ok ? COLORS.green : COLORS.red;
      g.fillStyle(color, 0.25).fillRect(MAP_X + col * TILE, MAP_Y + row * TILE, TILE, TILE);
      g.lineStyle(2, color, 0.9).strokeRect(MAP_X + col * TILE, MAP_Y + row * TILE, TILE, TILE);
      const r = towerStats(this.buildType, 1).range;
      g.lineStyle(2, color, 0.6).strokeCircle(c.x, c.y, r);
      this.ghost.setVisible(true).setPosition(c.x, c.y + TILE / 2 + 4).setTint(ok ? 0xffffff : 0xff8080);
    } else if (this.mode === 'firework') {
      const r = BALANCE.skills.firework.radius;
      g.fillStyle(0xff7a5a, 0.15).fillCircle(p.x, p.y, r);
      g.lineStyle(2, 0xffd36b, 0.9).strokeCircle(p.x, p.y, r);
    }
  }

  drawBars() {
    const g = this.barsG;
    g.clear();
    for (const e of this.enemies) {
      if (!e.alive || e.isBoss || e.hp >= e.maxHp) continue;
      const w = e.type === 'husk' ? 30 : 24;
      const y = e.y - (e.type === 'husk' ? 24 : 20);
      g.fillStyle(0x0a0b14, 0.9).fillRect(e.x - w / 2 - 1, y - 1, w + 2, 5);
      g.fillStyle(e.hp / e.maxHp > 0.5 ? 0x7ad97a : e.hp / e.maxHp > 0.25 ? 0xf2c14e : 0xe04a3a).fillRect(e.x - w / 2, y, w * (e.hp / e.maxHp), 3);
    }
  }

  // ------------------------------------------------------------------ loop
  update(_time, delta) {
    if (this.over) return;
    this.drawOverlay();
    if (this.paused) return;
    const dt = Math.min(delta, 50) * this.speed;
    this.simTime += dt;
    const now = this.simTime;

    while (this.spawnQueue.length && this.spawnQueue[0].at <= now) {
      const s = this.spawnQueue.shift();
      this.waveState[s.wave].pending--;
      this.spawnEnemy(s.type, s.wave);
    }

    for (const e of this.enemies) e.update(dt, now);
    if (this.over) return;
    this.enemies = this.enemies.filter((e) => e.alive);
    for (const t of this.towers) t.update(dt, now, this.enemies);
    this.updateProjectiles(dt);
    this.enemies = this.enemies.filter((e) => e.alive);

    this.checkWaves();
    if (this.over) return;
    this.drawBars();
    this.updateHud();
  }

  // ------------------------------------------------------------------ end
  gameOver(win) {
    if (this.over) return;
    this.over = true;
    this.selected = null;
    this.updatePopup();
    this.mode = null;
    this.overlayG.clear();
    this.ghost.setVisible(false);
    this.barsG.clear();
    this.updateHud();
    const r = BALANCE.rating;
    const stars = !win ? 0 : this.lampHp >= r.threeStarsMinLamp ? 3 : this.lampHp >= r.twoStarsMinLamp ? 2 : 1;
    const finalScore = this.score + (win ? this.lampHp * r.scorePerLamp + this.coins : 0);
    const rec = saveRecord(this.difficulty, stars, finalScore);
    if (win) {
      sfx.victory();
      this.tweens.add({ targets: this.night, alpha: 0, duration: 2000 });
      this.tweens.add({ targets: this.dawn, alpha: 0.22, duration: 2000 });
      this.banner('黎明到來', '長明燈守住了！');
    } else {
      sfx.defeat();
      this.lamp.anims.stop();
      this.lamp.setTint(0x333344);
      this.tweens.add({ targets: this.lampGlow, alpha: 0, duration: 800 });
      this.tweens.add({ targets: this.night, alpha: 0.7, duration: 1500 });
      this.banner('長明燈熄滅了', '夜霧吞沒了舊城…', '#ff7a8a');
    }
    for (const p of this.projectiles) p.sprite.destroy();
    this.projectiles = [];
    this.time.delayedCall(2300, () => {
      this.scene.launch('Result', {
        win, stars, score: finalScore, best: rec.score, newBest: rec.newBest,
        difficulty: this.difficulty, wave: this.waveIndex, kills: this.kills, lampHp: this.lampHp, leaked: this.leaked,
      });
    });
  }
}
