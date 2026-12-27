// =============================================================
// TitleScene.js: the start screen.
// A little painted landscape (hills, river, rice fields) made from
// plain shapes, the hero sprite, and "press to start".
// =============================================================

import { GAME_W, GAME_H, FONT } from '../config.js';
import { getSave, clearSave } from '../systems/save.js';
import { initAudio, startMusic, sfx } from '../systems/sound.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    const g = this.add.graphics();

    // Sky, hills, fields: back to front.
    g.fillStyle(0xf6b26b).fillRect(0, 0, GAME_W, GAME_H);              // evening sky
    g.fillStyle(0xffd38a).fillCircle(GAME_W * 0.75, 210, 90);           // sun
    g.fillStyle(0x7d8f8a);                                              // far hills
    g.fillTriangle(-50, 380, 260, 150, 560, 380);
    g.fillTriangle(380, 380, 700, 120, 1020, 380);
    g.fillTriangle(860, 380, 1120, 180, 1400, 380);
    g.fillStyle(0xe9eef2);                                              // snowy peaks
    g.fillTriangle(232, 175, 260, 150, 288, 175);
    g.fillTriangle(668, 150, 700, 120, 732, 150);
    g.fillStyle(0x2f6d2b).fillRect(0, 370, GAME_W, 350);                // land
    g.fillStyle(0x2b78bf).fillRect(800, 370, 180, 350);                 // river
    g.fillStyle(0xe2cc8a).fillRect(790, 370, 10, 350).fillRect(980, 370, 10, 350);
    // Rice field rows.
    for (let y = 420; y < GAME_H; y += 26) {
      g.fillStyle(0x5e9e86).fillRect(0, y, 780, 16);
      g.fillStyle(0x8fd13f);
      for (let x = 6; x < 780; x += 14) g.fillRect(x, y - 6, 3, 10);
    }

    // Palm trees and a hut from our sprites, scaled up.
    this.add.image(1080, 430, 'palm').setScale(4);
    this.add.image(1210, 470, 'palm').setScale(3);
    this.add.image(640, 400, 'hut').setScale(2.5);

    // The hero, gently bobbing.
    const hero = this.add.image(GAME_W / 2 - 40, 560, 'hero').setScale(5);
    this.tweens.add({ targets: hero, y: 548, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.easeInOut' });

    // Title text.
    const style = { fontFamily: FONT, color: '#ffffff', stroke: '#0b2a20', strokeThickness: 10 };
    this.add.text(GAME_W / 2, 110, 'The Treasure of the Padma', { ...style, fontSize: '72px' }).setOrigin(0.5);
    this.add.text(GAME_W / 2, 185, 'A village adventure in Bangladesh', { ...style, fontSize: '28px', strokeThickness: 6 }).setOrigin(0.5);

    const hasSave = !!getSave();
    const startText = this.add.text(GAME_W / 2, 660,
      hasSave ? 'Press Enter or tap to continue  ·  N for a new game' : 'Press Enter or tap to start',
      { ...style, fontSize: '30px', strokeThickness: 6 }).setOrigin(0.5);
    this.tweens.add({ targets: startText, alpha: 0.35, yoyo: true, repeat: -1, duration: 700 });

    // Start the game on Enter, Space or a tap. N wipes the save first.
    let started = false; // guard so pressing two keys doesn't start twice
    const start = () => {
      if (started) return;
      started = true;
      // Browsers only allow sound after a key press or tap, so this is the moment.
      initAudio();
      startMusic();
      sfx.discover();
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game'));
    };
    this.input.keyboard.once('keydown-ENTER', start);
    this.input.keyboard.once('keydown-SPACE', start);
    this.input.once('pointerdown', start);
    this.input.keyboard.once('keydown-N', () => { clearSave(); start(); });
  }
}
