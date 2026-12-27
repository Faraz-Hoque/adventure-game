// =============================================================
// Enemy.js: the small creatures (frogs and toads) and the boss.
//
// A very small "AI" with three behaviours, decided once per hop:
//   CHASE   if the player is close and we're not too far from home
//   RETURN  if we've wandered too far from our spawn point
//   WANDER  otherwise, hop in a random direction
// Enemies move in short HOPS: a burst of speed, then a pause.
// =============================================================

import { ENEMY_TYPES } from '../config.js';
import { sfx } from '../systems/sound.js';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, typeKey) {
    super(scene, x, y, 'enemy');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.typeKey = typeKey;
    this.stats = ENEMY_TYPES[typeKey];
    this.setScale(this.stats.scale);
    if (this.stats.tint) this.setTint(this.stats.tint);

    // Collision box near the bottom of the 32x32 frog. Values are in
    // sprite pixels; Phaser multiplies them by the scale for us.
    this.body.setSize(20, 14).setOffset(6, 16);

    this.maxHp = this.stats.hp;
    this.hp = this.maxHp;
    this.home = new Phaser.Math.Vector2(x, y);
    this.dead = false;
    this.hopEnd = 0;     // when the current hop finishes
    this.nextHop = 0;    // when the next hop may start
    this.knockUntil = 0;

    this.hpBar = scene.add.graphics(); // small health bar drawn above it
  }

  // Called every frame by GameScene.
  think(time, player) {
    if (this.dead) return;
    this.setDepth(this.y + 14 * this.scale);
    this.drawHpBar();

    if (time < this.knockUntil || time < this.hopEnd) return; // mid-knockback or mid-hop

    // Between hops: stand still.
    this.setVelocity(0, 0);
    this.angle = 0;
    if (time < this.nextHop) return;

    // Decide where to hop next.
    const s = this.stats;
    const toPlayer = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    const fromHome = Phaser.Math.Distance.Between(this.x, this.y, this.home.x, this.home.y);
    let tx, ty, chasing = false;

    if (player.hp > 0 && toPlayer < s.aggro && fromHome < s.leash) {
      tx = player.x; ty = player.y; chasing = true;          // CHASE
    } else if (fromHome > s.leash * 0.6) {
      tx = this.home.x; ty = this.home.y;                    // RETURN
    } else {
      const a = Math.random() * Math.PI * 2;                 // WANDER
      tx = this.x + Math.cos(a) * 50; ty = this.y + Math.sin(a) * 50;
    }

    const dir = new Phaser.Math.Vector2(tx - this.x, ty - this.y).normalize();
    const speed = s.speed * (chasing ? 1.7 : 1);
    this.setVelocity(dir.x * speed, dir.y * speed);
    this.angle = dir.x * 14; // lean into the hop

    this.hopEnd = time + 260;
    this.nextHop = time + (chasing ? 380 : 900 + Math.random() * 900);
  }

  drawHpBar() {
    const g = this.hpBar;
    g.clear();
    if (this.hp >= this.maxHp) return; // only show once damaged
    const w = 24 * this.scale, h = 4;
    const x = this.x - w / 2, y = this.y - 18 * this.scale;
    g.setDepth(this.depth + 1);
    g.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(0xe0413a, 1).fillRect(x, y, w * (this.hp / this.maxHp), h);
  }

  // Hit by the player's stick.
  takeHit(damage, fromX, fromY, time) {
    if (this.dead) return;
    this.hp -= damage;
    sfx.hit();
    this.scene.floatText(this.x, this.y - 16 * this.scale, `${damage}`, '#ffffff');

    // Flash white for a moment.
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => {
      this.clearTint();
      if (this.stats.tint) this.setTint(this.stats.tint);
    });

    // Knock back (the boss barely moves).
    const force = this.typeKey === 'guardian' ? 60 : 220;
    const push = new Phaser.Math.Vector2(this.x - fromX, this.y - fromY).normalize().scale(force);
    this.setVelocity(push.x, push.y);
    this.knockUntil = time + 150;

    if (this.hp <= 0) this.die();
  }

  die() {
    this.dead = true;
    this.hpBar.clear();
    if (this.typeKey === 'guardian') sfx.bossDown();
    else sfx.enemyDie();
    this.disableBody(false, false); // stop colliding, but keep it visible for the death animation
    this.scene.onEnemyKilled(this);
    this.scene.tweens.add({
      targets: this, scale: 0, alpha: 0, angle: 180, duration: 260,
      onComplete: () => this.setVisible(false),
    });
  }

  // Bring a defeated enemy back at its home spot.
  respawn() {
    this.hp = this.maxHp;
    this.dead = false;
    this.enableBody(true, this.home.x, this.home.y, true, true);
    this.setScale(this.stats.scale).setAlpha(0).setAngle(0);
    this.scene.tweens.add({ targets: this, alpha: 1, duration: 400 });
  }
}
