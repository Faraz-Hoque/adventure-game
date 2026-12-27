// =============================================================
// Player.js: the hero with the blue cap and orange scarf.
//
// It extends Phaser's Arcade Sprite, so it is both a picture on
// screen AND a physics body that can move and bump into things.
// The player owns its own stats (HP, XP, level) and movement.
// Attacking is started here, but the GameScene decides who gets hit.
// =============================================================

import { PLAYER_SPEED } from '../config.js';
import { statsForLevel, xpToNext } from '../systems/progression.js';
import { touch } from '../input/touch.js';
import { sfx } from '../systems/sound.js';

export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, save = {}) {
    super(scene, x, y, 'hero');
    scene.add.existing(this);         // show it
    scene.physics.add.existing(this); // give it a physics body

    // The sprite is 48x48, but only the FEET should collide, so the
    // hero can walk "behind" trees and huts. Body = 16x12 box at the feet.
    this.body.setSize(16, 12).setOffset(16, 34);
    this.setCollideWorldBounds(true);

    // ----- stats (restored from a save if there is one) -----
    this.level = save.level ?? 1;
    this.xp = save.xp ?? 0;
    this.applyLevelStats();
    this.hp = Math.min(save.hp ?? this.maxHp, this.maxHp);

    // ----- state -----
    this.facing = new Phaser.Math.Vector2(0, 1); // last direction moved (starts facing down)
    this.nextAttackAt = 0;   // time when the next swing is allowed
    this.invulnUntil = 0;    // brief invincibility after being hit
    this.knockUntil = 0;     // while knocked back, input is ignored
    this.walkClock = 0;      // drives the walking "waddle"
    this.swinging = false;
    this.frozen = false;     // true while reading dialog

    // Arrow keys AND WASD both work.
    this.keys = scene.input.keyboard.addKeys({
      up: 'W', down: 'S', left: 'A', right: 'D',
      up2: 'UP', down2: 'DOWN', left2: 'LEFT', right2: 'RIGHT',
    });
  }

  applyLevelStats() {
    const s = statsForLevel(this.level);
    this.maxHp = s.maxHp;
    this.damage = s.damage;
  }

  // Called every frame by GameScene.update().
  update(time, delta) {
    // Depth sorting: things lower on screen are drawn in front.
    this.setDepth(this.y + 22);

    if (time < this.knockUntil) return; // let the knockback velocity play out

    // 1. Read input into a direction vector (dx, dy).
    let dx = 0, dy = 0;
    if (!this.frozen && this.hp > 0) {
      const k = this.keys;
      if (k.left.isDown || k.left2.isDown || touch.left) dx -= 1;
      if (k.right.isDown || k.right2.isDown || touch.right) dx += 1;
      if (k.up.isDown || k.up2.isDown || touch.up) dy -= 1;
      if (k.down.isDown || k.down2.isDown || touch.down) dy += 1;
    }

    // 2. Normalise so diagonal movement isn't faster than straight.
    const dir = new Phaser.Math.Vector2(dx, dy);
    const moving = dir.lengthSq() > 0;
    if (moving) {
      dir.normalize();
      this.facing.copy(dir);
      if (dx !== 0) this.setFlipX(dx < 0); // mirror the sprite when walking left
    }
    this.setVelocity(dir.x * PLAYER_SPEED, dir.y * PLAYER_SPEED);

    // 3. A cheap walk animation: rock the sprite side to side.
    // (Rotation doesn't change the physics body, so it's safe.)
    if (!this.swinging) {
      if (moving) {
        this.walkClock += delta;
        this.angle = Math.sin(this.walkClock / 70) * 7;
      } else {
        this.angle = 0;
      }
    }
  }

  // Swing the stick. Returns a "hit circle" for the GameScene to
  // test against enemies, or null if we can't attack right now.
  tryAttack(time) {
    if (time < this.nextAttackAt || this.frozen || this.hp <= 0) return null;
    this.nextAttackAt = time + 380; // cooldown in ms
    sfx.swing();

    const scene = this.scene;
    const fx = this.facing.x, fy = this.facing.y;
    const cx = this.x, cy = this.y + 6;
    const ang = Math.atan2(fy, fx);

    // Draw a white swoosh arc in front of the hero, then fade it out.
    const g = scene.add.graphics().setDepth(this.depth + 1);
    g.lineStyle(5, 0xfff3b0, 0.95);
    g.beginPath(); g.arc(cx, cy, 26, ang - 1.1, ang + 1.1); g.strokePath();
    g.lineStyle(2, 0xffffff, 1);
    g.beginPath(); g.arc(cx, cy, 31, ang - 0.8, ang + 0.8); g.strokePath();
    scene.tweens.add({ targets: g, alpha: 0, duration: 180, onComplete: () => g.destroy() });

    // Twist the hero's body for a quick swing.
    this.swinging = true;
    const side = this.flipX ? -1 : 1;
    scene.tweens.add({
      targets: this, angle: { from: -25 * side, to: 25 * side }, duration: 140,
      onComplete: () => { this.swinging = false; this.angle = 0; },
    });

    return { x: cx + fx * 24, y: cy + fy * 24, radius: 26, damage: this.damage };
  }

  // Called when an enemy touches us.
  takeDamage(amount, fromX, fromY, time) {
    if (time < this.invulnUntil || this.hp <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnUntil = time + 900;
    this.knockUntil = time + 160;
    sfx.hurt();

    // Push the hero away from the attacker.
    const push = new Phaser.Math.Vector2(this.x - fromX, this.y - fromY).normalize().scale(260);
    this.setVelocity(push.x, push.y);

    // Red flash + blinking while invincible.
    this.setTint(0xff6666);
    this.scene.tweens.add({ targets: this, alpha: 0.4, yoyo: true, repeat: 3, duration: 100 });
    this.scene.time.delayedCall(900, () => { this.clearTint(); this.setAlpha(1); });
    this.scene.cameras.main.shake(100, 0.004);
    this.scene.floatText(this.x, this.y - 26, `-${amount}`, '#ff6b6b');
    this.scene.pushStats();
  }

  heal(amount = Infinity) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.scene.pushStats();
  }

  // Add XP and handle levelling up (possibly several levels at once).
  gainXp(amount) {
    this.xp += amount;
    let levelled = false;
    while (this.xp >= xpToNext(this.level)) {
      this.xp -= xpToNext(this.level);
      this.level++;
      levelled = true;
    }
    if (levelled) {
      this.applyLevelStats();
      this.hp = this.maxHp; // full heal as a reward
      this.scene.onLevelUp(this.level);
    }
    this.scene.pushStats();
  }
}
