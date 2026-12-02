// Automated balance-test bot (loaded only when the URL contains ?bot). Used for GAME_BALANCE.md / PLAYTEST.md.
// It plays a fixed, sensible build order, calls each wave once the field is clear, and uses skills
// when enemies get close to the lamp. The game loop is stepped headlessly so it runs fast even in a hidden tab.
//   botInit('normal');  botRun(6000)  -> { over, lamp, wave, ... }
import { BALANCE } from '../data/config.js';

const PLAN = [
  ['b', 'lantern', 5, 3], ['b', 'lantern', 3, 3], ['b', 'firecracker', 5, 7], ['b', 'gong', 3, 7], ['u', 5, 3], ['b', 'lantern', 8, 7],
  ['b', 'sky', 8, 4], ['b', 'firecracker', 10, 7], ['u', 5, 7], ['u', 3, 3], ['b', 'lantern', 10, 4], ['b', 'gong', 13, 4], ['u', 8, 4],
  ['b', 'firecracker', 13, 8], ['b', 'sky', 15, 6], ['u', 5, 3], ['u', 10, 7], ['u', 3, 7], ['u', 8, 7], ['b', 'lantern', 15, 8], ['u', 13, 8],
  ['u', 10, 4], ['u', 15, 6], ['u', 8, 4], ['u', 5, 7], ['u', 15, 8], ['b', 'sky', 12, 2], ['u', 12, 2], ['u', 13, 4], ['u', 12, 2],
  ['u', 10, 7], ['u', 8, 7], ['u', 13, 8], ['u', 15, 8], ['u', 3, 3], ['u', 15, 6], ['u', 10, 4],
];

export function installBot(game) {
  const st = { t: 0, pi: 0, log: [] };

  window.botInit = (difficulty = 'normal') => {
    game.loop.sleep();
    game.scene.getScenes(true).forEach((s) => game.scene.stop(s.scene.key));
    game.scene.start('Game', { difficulty });
    st.t = performance.now(); st.pi = 0; st.log = [];
    for (let k = 0; k < 5; k++) { st.t += 16; game.headlessStep(st.t, 16); }
    return window.__lk.coins;
  };

  window.botRun = (steps = 6000, speed = 4) => {
    const lk = window.__lk;
    for (let s = 0; s < steps && !lk.over; s++) {
      lk.speed = speed; lk.tweens.timeScale = speed; lk.time.timeScale = speed;
      while (st.pi < PLAN.length) {
        const p = PLAN[st.pi];
        if (p[0] === 'b') {
          if (lk.coins < BALANCE.towers[p[1]].cost) break;
          if (lk.canBuildAt(p[2], p[3])) lk.buildTower(p[1], p[2], p[3]);
          st.pi++;
        } else {
          const t = lk.grid[p[2]][p[1]];
          if (!t || !t.upgradeCost) { st.pi++; continue; }
          if (lk.coins < t.upgradeCost) break;
          lk.selected = t; lk.upgradeSelected(); lk.selected = null; st.pi++;
        }
      }
      if (lk.canCallWave() && lk.enemies.length === 0) {
        st.log.push(`w${lk.waveIndex + 1}: lamp ${lk.lampHp} coins ${lk.coins} t=${(lk.simTime / 1000).toFixed(0)}s`);
        lk.callWave();
      }
      if (lk.boss && lk.skillReady('firework')) lk.castFirework(lk.boss.x, lk.boss.y);
      const near = lk.enemies.filter((e) => e.dist > lk.path.length - 300);
      if (near.length >= 4 && lk.skillReady('bell')) lk.useSkill('bell');
      if (near.length >= 3 && lk.skillReady('firework')) {
        const e = near.reduce((a, b) => (a.dist > b.dist ? a : b));
        lk.castFirework(e.x, e.y);
      }
      st.t += 16; game.headlessStep(st.t, 16);
    }
    return {
      over: lk.over, lamp: lk.lampHp, wave: lk.waveIndex, coins: lk.coins, leaked: lk.leaked,
      simMin: (lk.simTime / 60000).toFixed(1), towers: lk.towers.map((t) => t.type[0] + t.level).join(' '), log: st.log,
    };
  };

  window.botResume = () => game.loop.wake();
}
