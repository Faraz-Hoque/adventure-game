// =============================================================
// GameScene.js: the world and the rules of the game.
//
// This is the "conductor". It:
//   1. builds the world (tilemap, huts, trees, villagers, chest)
//   2. creates the player and enemies
//   3. sets up physics (who collides with what)
//   4. reads the action keys every frame (attack, talk)
//   5. tells the UIScene what to show, using game events
//
// Talking to the UI through events ('stats', 'toast', 'dialog'...)
// keeps the two scenes independent: the game never draws the HUD,
// and the HUD never changes the game.
// =============================================================

import { TILE, MAP_W, MAP_H, ZOOM, GAME_W, T, SOLID, ZONE_NAMES, FONT, RESPAWN_MS } from '../config.js';
import { generateWorld } from '../world/mapGen.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { Villager } from '../entities/Villager.js';
import { consume } from '../input/touch.js';
import { xpToNext } from '../systems/progression.js';
import { getSave, writeSave } from '../systems/save.js';
import { sfx } from '../systems/sound.js';

const JustDown = Phaser.Input.Keyboard.JustDown;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  // ---------------------------------------------------------------
  // create(): build everything once
  // ---------------------------------------------------------------
  create() {
    const save = getSave() || {};

    // Story progress flags: everything we need to remember besides stats.
    this.flags = {
      metElder: !!save.metElder,
      fordFound: !!save.fordFound,
      guardianDead: !!save.guardianDead,
      chestOpened: !!save.chestOpened,
      kills: save.kills || 0,
      visited: save.visited || ['village'],
    };

    this.world = generateWorld();
    this.buildTerrain();
    this.buildProps();
    this.buildVillagers();
    this.buildChest();

    const start = save.x ? { x: save.x, y: save.y } : this.world.start;
    this.player = new Player(this, start.x, start.y, save);

    this.spawnEnemies();
    this.setupPhysics();
    this.setupCameras();

    // Action keys (movement keys live in Player.js).
    this.keys = this.input.keyboard.addKeys({ attack: 'SPACE', attack2: 'J', talk: 'E', enter: 'ENTER' });

    this.dialog = null;       // { name, lines, i } while talking
    this.victoryOpen = false;
    this.fainting = false;
    this.zone = null;
    this.promptText = null;
    this.saveTimer = 0;
    this.nearVillager = null;
    this.stepTimer = 0;      // time until the next footstep sound

    // Run the HUD scene on top of this one, at the same time.
    this.scene.launch('UI');
  }

  // The terrain grid -> a Phaser tilemap.
  buildTerrain() {
    const map = this.make.tilemap({ data: this.world.tiles, tileWidth: TILE, tileHeight: TILE });
    const tileset = map.addTilesetImage('terrain'); // the texture painted in terrainTextures.js
    this.ground = map.createLayer(0, tileset, 0, 0);
    this.ground.setCollision(SOLID); // water and cliffs block movement
    this.physics.world.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);
  }

  // Huts and palm trees: solid objects that never move.
  buildProps() {
    this.solids = this.physics.add.staticGroup();
    for (const h of this.world.huts) this.addSolid(h.x, h.y, 'hut', 76, 34, 10, 54);
    for (const p of this.world.palms) this.addSolid(p.x, p.y, 'palm', 12, 10, 26, 52);
  }

  // Adds a static sprite whose collision box (w x h at offset ox, oy)
  // covers only its base, so you can walk behind the top part.
  addSolid(x, y, key, w, h, ox, oy) {
    const s = this.solids.create(x, y, key);
    s.body.setSize(w, h).setOffset(ox, oy);
    s.setDepth(y + s.displayHeight / 2); // sorted by its bottom edge
    return s;
  }

  buildVillagers() {
    this.villagers = this.world.villagers.map((def) => new Villager(this, def));
  }

  buildChest() {
    const c = this.world.chest;
    this.chest = this.physics.add.staticSprite(c.x, c.y, 'chest');
    this.chest.body.setSize(24, 14).setOffset(4, 16);
    this.chest.setDepth(c.y + 14);

    // Golden sparkles that hint "something valuable is here".
    this.chestSparkles = this.add.particles(c.x, c.y - 4, 'spark', {
      speed: { min: 4, max: 18 }, lifespan: 900, frequency: 260, quantity: 1,
      scale: { start: 1, end: 0 }, tint: 0xffe27a, emitZone: { type: 'random', source: new Phaser.Geom.Circle(0, 0, 14) },
    }).setDepth(c.y + 15);

    if (this.flags.chestOpened) this.markChestOpened();
  }

  spawnEnemies() {
    // collideWorldBounds is set on the group so it applies to every member.
    this.enemies = this.physics.add.group({ collideWorldBounds: true });
    for (const s of this.world.spawns) {
      if (s.type === 'guardian' && this.flags.guardianDead) continue;
      this.enemies.add(new Enemy(this, s.x, s.y, s.type));
    }
  }

  setupPhysics() {
    const p = this.player;
    // collider = things push each other apart
    this.physics.add.collider(p, this.ground);
    this.physics.add.collider(p, this.solids);
    this.physics.add.collider(p, this.villagers);
    this.physics.add.collider(p, this.chest);
    this.physics.add.collider(this.enemies, this.ground);
    this.physics.add.collider(this.enemies, this.solids);
    this.physics.add.collider(this.enemies, this.villagers);
    // overlap = they pass through each other, but we get a callback
    this.physics.add.overlap(p, this.enemies, (player, enemy) => {
      if (!enemy.dead) player.takeDamage(enemy.stats.dmg, enemy.x, enemy.y, this.time.now);
    });
  }

  setupCameras() {
    const worldW = MAP_W * TILE, worldH = MAP_H * TILE;

    // Main camera: zoomed in, smoothly following the player.
    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldW, worldH).setZoom(ZOOM);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.fadeIn(500);

    // Minimap: a SECOND camera looking at the whole world from far away.
    const mmW = 200, mmH = 150;
    this.minimap = this.cameras.add(GAME_W - mmW - 16, 16, mmW, mmH).setZoom(mmW / worldW).setName('minimap');
    this.minimap.centerOn(worldW / 2, worldH / 2);
    this.minimap.setBackgroundColor('#0b2a20');

    // A big red dot for the player that only the minimap draws.
    this.marker = this.add.circle(0, 0, 40, 0xff3b3b).setStrokeStyle(12, 0xffffff).setDepth(1e6);
    cam.ignore(this.marker);
  }

  // ---------------------------------------------------------------
  // update(): runs every frame
  // ---------------------------------------------------------------
  update(time, delta) {
    const p = this.player;

    // Read each action key ONCE per frame ("JustDown" = pressed this frame).
    const attack = JustDown(this.keys.attack) || JustDown(this.keys.attack2) || consume('attack');
    const talk = JustDown(this.keys.talk) || consume('interact');
    const enter = JustDown(this.keys.enter);

    if (this.fainting) { p.setVelocity(0, 0); return; }

    // While the victory screen is up, any action key closes it.
    if (this.victoryOpen) {
      p.setVelocity(0, 0);
      if (attack || talk || enter) { this.victoryOpen = false; this.game.events.emit('victory-close'); }
      return;
    }

    // While talking, the player can't move; action keys advance the text.
    if (this.dialog) {
      p.frozen = true;
      p.update(time, delta);
      if (attack || talk || enter) this.advanceDialog();
      return;
    }

    p.frozen = false;
    p.update(time, delta);

    if (attack) {
      const hit = p.tryAttack(time);
      if (hit) this.resolveAttack(hit, time);
    }

    // Is there something to talk to / open nearby?
    const target = this.findInteractable();
    this.setPrompt(target ? target.prompt : null);
    if (talk && target) target.action();

    for (const e of this.enemies.getChildren()) e.think(time, p);

    this.footsteps(delta);

    this.marker.setPosition(p.x, p.y);
    this.checkZone();
    if (p.hp <= 0) this.faint();

    // Auto-save every 2 seconds.
    this.saveTimer += delta;
    if (this.saveTimer > 2000) { this.saveTimer = 0; this.save(); }
  }

  // ---------------------------------------------------------------
  // Combat
  // ---------------------------------------------------------------
  // An enemy is hit if it's inside the swing circle in front of the hero,
  // OR so close it's touching the hero (being forgiving feels better).
  resolveAttack(hit, time) {
    const p = this.player;
    for (const e of this.enemies.getChildren()) {
      if (e.dead) continue;
      const inSwing = Phaser.Math.Distance.Between(hit.x, hit.y, e.x, e.y) <= hit.radius + 10 * e.scale;
      const hugging = Phaser.Math.Distance.Between(p.x, p.y + 8, e.x, e.y) <= 20 + 8 * e.scale;
      if (inSwing || hugging) e.takeHit(hit.damage, p.x, p.y, time);
    }
  }

  // Called by Enemy.die()
  onEnemyKilled(enemy) {
    this.flags.kills++;
    this.burst(enemy.x, enemy.y, 0x9be04f, 14);
    this.floatText(enemy.x, enemy.y - 20, `+${enemy.stats.xp} XP`, '#ffe066');
    this.time.delayedCall(150, () => sfx.xp());
    this.player.gainXp(enemy.stats.xp);

    if (enemy.typeKey === 'guardian') {
      this.flags.guardianDead = true;
      this.toast('The river guardian is defeated! The chest is free to open.');
      this.save();
      return;
    }
    this.time.delayedCall(RESPAWN_MS, () => this.tryRespawn(enemy));
  }

  // Don't pop an enemy back right next to the player.
  tryRespawn(enemy) {
    const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.home.x, enemy.home.y);
    if (d < 260) this.time.delayedCall(4000, () => this.tryRespawn(enemy));
    else enemy.respawn();
  }

  // Called by Player.gainXp()
  onLevelUp(level) {
    this.burst(this.player.x, this.player.y, 0xffe066, 30);
    sfx.levelUp();
    this.game.events.emit('level-up', level);
  }

  // HP hit zero: fade out, wake up in the village with full health.
  faint() {
    this.fainting = true;
    sfx.faint();
    const cam = this.cameras.main;
    cam.fadeOut(700, 0, 0, 0);
    cam.once('camerafadeoutcomplete', () => {
      const p = this.player;
      p.setPosition(this.world.start.x, this.world.start.y);
      p.hp = p.maxHp;
      this.pushStats();
      cam.fadeIn(700);
      this.toast('You fainted! The villagers carried you home.');
      this.fainting = false;
    });
  }

  // ---------------------------------------------------------------
  // Interaction: villagers and the chest
  // ---------------------------------------------------------------
  findInteractable() {
    const p = this.player;
    let best = null, bestD = 48;
    for (const v of this.villagers) {
      const d = Phaser.Math.Distance.Between(p.x, p.y, v.x, v.y);
      v.showBubble(d < 90);
      if (d < bestD) {
        bestD = d;
        best = { prompt: `E: talk to ${v.def.name}`, action: () => this.startDialog(v) };
      }
    }
    const dc = Phaser.Math.Distance.Between(p.x, p.y, this.chest.x, this.chest.y);
    if (dc < 46 && !this.flags.chestOpened) {
      best = { prompt: 'E: open the chest', action: () => this.tryOpenChest() };
    }
    return best;
  }

  setPrompt(text) {
    if (text === this.promptText) return; // only send an event when it changes
    this.promptText = text;
    this.game.events.emit('prompt', text);
  }

  startDialog(villager) {
    const def = villager.def;
    if (def.id === 'elder') this.flags.metElder = true;
    if (def.heals) this.player.heal();
    this.dialog = { name: def.name, lines: def.lines, i: 0 };
    sfx.talk();
    this.setPrompt(null);
    this.showDialogLine();
    this.pushStats(); // the quest text may have changed
  }

  advanceDialog() {
    sfx.talk();
    this.dialog.i++;
    if (this.dialog.i >= this.dialog.lines.length) {
      this.dialog = null;
      this.game.events.emit('dialog-close');
    } else {
      this.showDialogLine();
    }
  }

  showDialogLine() {
    const d = this.dialog;
    this.game.events.emit('dialog', { name: d.name, text: d.lines[d.i], last: d.i === d.lines.length - 1 });
  }

  tryOpenChest() {
    if (!this.flags.guardianDead) {
      this.toast('A blue glow seals the chest. Defeat the river guardian first!');
      return;
    }
    this.flags.chestOpened = true;
    this.setPrompt(null);
    this.markChestOpened();
    this.burst(this.chest.x, this.chest.y, 0xffd700, 50);
    sfx.chest();
    this.cameras.main.flash(400, 255, 230, 150);
    this.player.gainXp(250);
    this.save();
    this.victoryOpen = true;
    this.game.events.emit('victory', { level: this.player.level, kills: this.flags.kills });
  }

  markChestOpened() {
    this.chest.setTint(0xfff0a0);
    this.chestSparkles.stop();
  }

  // ---------------------------------------------------------------
  // Exploring: zone names, the secret ford, first-visit XP
  // ---------------------------------------------------------------
  checkZone() {
    const p = this.player;
    const tx = Math.floor(p.x / TILE), ty = Math.floor((p.y + 16) / TILE); // tile under the feet
    const tile = this.world.tiles[ty]?.[tx];

    if (tile === T.FORD && !this.flags.fordFound) {
      this.flags.fordFound = true;
      sfx.discover();
      this.toast('The water is shallow here... stepping stones! (+15 XP)');
      this.player.gainXp(15);
    }

    const zone = this.world.zoneAt(tx, ty);
    if (zone === this.zone) return;
    this.zone = zone;
    this.pushZone();

    // XP the first time you discover each named region.
    if (!this.flags.visited.includes(zone) && zone !== 'countryside' && zone !== 'river') {
      this.flags.visited.push(zone);
      sfx.discover();
      this.toast(`Discovered: ${ZONE_NAMES[zone]} (+5 XP)`);
      this.player.gainXp(5);
    }
  }

  // Footstep sounds while walking: splashes in water and rice paddies.
  footsteps(delta) {
    const p = this.player;
    if (p.body.velocity.lengthSq() < 100) { this.stepTimer = 0; return; }
    this.stepTimer -= delta;
    if (this.stepTimer > 0) return;
    this.stepTimer = 280; // ms between steps
    const tile = this.world.tiles[Math.floor((p.y + 16) / TILE)]?.[Math.floor(p.x / TILE)];
    sfx.step(tile === T.RICE || tile === T.FORD ? 'splash' : 'thud');
  }

  // What should the player do next? Shown under the HP/XP bars.
  currentQuest() {
    const L = this.player.level, f = this.flags;
    if (f.chestOpened) return 'You found the treasure! Keep exploring and levelling up.';
    if (!f.metElder) return 'Talk to Elder Rahim in the village (walk up to him, press E).';
    if (L < 2) return 'Chase the paddy frogs out of the rice fields (south-west). Reach level 2.';
    if (L < 4) return 'Train in the jungle (east, over the bridge) or the misty hills (north). Reach level 4.';
    if (!f.fordFound) return 'Find a way onto the island in the middle of the river.';
    if (!f.guardianDead) return 'Defeat the river guardian on the island.';
    return 'Open the treasure chest!';
  }

  // ---------------------------------------------------------------
  // Messages to the UIScene
  // ---------------------------------------------------------------
  pushStats() {
    const p = this.player;
    this.game.events.emit('stats', {
      level: p.level, xp: p.xp, xpNext: xpToNext(p.level),
      hp: p.hp, maxHp: p.maxHp, quest: this.currentQuest(),
    });
  }

  pushZone() {
    if (this.zone) this.game.events.emit('zone', ZONE_NAMES[this.zone]);
  }

  toast(msg) {
    this.game.events.emit('toast', msg);
  }

  // ---------------------------------------------------------------
  // Little visual effects
  // ---------------------------------------------------------------
  floatText(x, y, msg, color) {
    const t = this.add.text(x, y, msg, {
      fontFamily: FONT, fontSize: '12px', color, stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(1e5);
    this.tweens.add({ targets: t, y: y - 22, alpha: 0, duration: 800, onComplete: () => t.destroy() });
  }

  burst(x, y, tint, count) {
    const e = this.add.particles(x, y, 'spark', {
      speed: { min: 40, max: 140 }, lifespan: 500, scale: { start: 1.2, end: 0 }, tint, emitting: false,
    }).setDepth(1e5);
    e.explode(count);
    this.time.delayedCall(700, () => e.destroy());
  }

  // ---------------------------------------------------------------
  // Saving
  // ---------------------------------------------------------------
  save() {
    const p = this.player;
    writeSave({ x: Math.round(p.x), y: Math.round(p.y), level: p.level, xp: p.xp, hp: p.hp, ...this.flags });
  }
}
