// =============================================================
// main.js: the starting point. index.html loads this file.
//
// Reading order for learning the codebase:
//   1. main.js              (you are here) creates the Phaser game
//   2. config.js            all the tunable numbers
//   3. scenes/BootScene.js  loads images
//   4. world/mapGen.js      builds the map grid
//   5. scenes/GameScene.js  the game rules
//   6. entities/*.js        player, enemies, villagers
//   7. scenes/UIScene.js    the HUD
// =============================================================

import { GAME_W, GAME_H } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { GameScene } from './scenes/GameScene.js';
import { UIScene } from './scenes/UIScene.js';
import { initSave, getSave } from './systems/save.js';
import { bindTouchControls } from './input/touch.js';
import { toggleMute, isMuted } from './systems/sound.js';

// Mute button in the page, plus the M key anywhere.
const muteBtn = document.getElementById('mute');
const showMute = () => { muteBtn.textContent = isMuted() ? 'Sound: off' : 'Sound: on'; };
muteBtn.addEventListener('click', () => { toggleMute(); showMute(); muteBtn.blur(); });
window.addEventListener('keydown', (e) => { if (e.code === 'KeyM') { toggleMute(); showMute(); } });
showMute();

// Phaser is loaded as a global <script> in index.html, so `Phaser`
// is available everywhere without importing it.
const config = {
  type: Phaser.AUTO,          // WebGL if available, else Canvas
  parent: 'game',             // the <div id="game"> in index.html
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#0b2a20',
  pixelArt: true,             // no smoothing: keeps pixels sharp
  roundPixels: true,
  physics: {
    default: 'arcade',        // simple, fast box-based physics
    arcade: { debug: false }, // set to true to SEE every collision box!
  },
  scale: {
    mode: Phaser.Scale.FIT,   // shrink/grow to fit the page, keeping 16:9
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // All scenes. The first one (Boot) starts automatically.
  scene: [BootScene, TitleScene, GameScene, UIScene],
};

async function start(hotData) {
  initSave(hotData);
  bindTouchControls();
  // Wait for the pixel font so the first text isn't drawn in a fallback font.
  try { await document.fonts.load('20px "Pixelify Sans"'); } catch {}
  // Kept on window so you can explore from the browser console (F12), e.g.
  //   game.scene.getScene('Game').player.gainXp(100)
  window.game = new Phaser.Game(config);
}

// On the hosted page, claude.hot hands back the last game state when
// a new version of the page loads. Elsewhere it simply doesn't exist.
const hot = window.claude?.hot;
hot?.snapshot?.(() => getSave());
if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});
