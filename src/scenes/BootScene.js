// =============================================================
// BootScene.js: loads all images, then starts the title screen.
//
// A Phaser "scene" is one screen or layer of the game, with three
// main methods Phaser calls for you:
//   preload()  load files (images, sounds)
//   create()   build objects once, after loading finishes
//   update()   runs every frame (about 60 times a second)
// =============================================================

import { GAME_W, GAME_H, FONT } from '../config.js';
import { createTerrainTexture, createFxTextures } from '../world/terrainTextures.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot'); // the scene's name, used by this.scene.start('Boot')
  }

  preload() {
    // A simple loading bar that fills as files arrive.
    const bar = this.add.rectangle(GAME_W / 2 - 200, GAME_H / 2, 0, 16, 0xf2c14e).setOrigin(0, 0.5);
    this.add.rectangle(GAME_W / 2, GAME_H / 2, 404, 20).setStrokeStyle(2, 0xffffff);
    this.add.text(GAME_W / 2, GAME_H / 2 - 40, 'Loading...', { fontFamily: FONT, fontSize: '24px' }).setOrigin(0.5);
    this.load.on('progress', (p) => { bar.width = 400 * p; });

    // The six sprites generated with SpriteCook (see spritecook-assets.json).
    // The first argument is the "key" we use later, e.g. this.add.sprite(x, y, 'hero').
    this.load.image('hero', 'assets/sprites/hero.png');
    this.load.image('enemy', 'assets/sprites/enemy.png');
    this.load.image('villager', 'assets/sprites/villager.png');
    this.load.image('chest', 'assets/sprites/chest.png');
    this.load.image('hut', 'assets/sprites/hut.png');
    this.load.image('palm', 'assets/sprites/palm.png');
  }

  create() {
    // Terrain tiles and particle textures are drawn by code, not loaded.
    createTerrainTexture(this);
    createFxTextures(this);
    this.scene.start('Title');
  }
}
