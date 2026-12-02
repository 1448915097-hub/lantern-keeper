import Phaser from 'phaser';
import { GAME_W, GAME_H } from './data/config.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';
import { ResultScene } from './scenes/ResultScene.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#05060d',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
  scene: [BootScene, MenuScene, GameScene, ResultScene],
});

window.__game = game;

// Balance-test bot, only when the page is opened with ?bot (see PLAYTEST.md).
if (new URLSearchParams(location.search).has('bot')) {
  import('./debug/bot.js').then((m) => m.installBot(game));
}
