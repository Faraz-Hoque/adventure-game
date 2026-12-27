// =============================================================
// Villager.js: a friendly NPC you can talk to.
//
// Villagers have a STATIC physics body: they never move from
// physics, but the player still bumps into them. A gentle sway
// tween makes them feel alive.
// =============================================================

export class Villager extends Phaser.GameObjects.Sprite {
  constructor(scene, def) {
    super(scene, def.x, def.y, 'villager');
    scene.add.existing(this);
    scene.physics.add.existing(this, true); // true = static body

    this.def = def; // name, dialog lines, etc. from world/villagers.js
    if (def.tint) this.setTint(def.tint);

    // Collide only at the feet (static bodies: size first, then offset).
    this.body.setSize(18, 12).setOffset(15, 34);
    this.setDepth(this.y + 22);

    // Idle animation: lean left and right forever, each villager
    // starting at a different moment so they don't sway in sync.
    scene.tweens.add({
      targets: this, angle: { from: -3, to: 3 },
      duration: 1100 + Math.random() * 600, yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut', delay: Math.random() * 1000,
    });

    // A floating "!" shown when the player is close enough to talk.
    this.bubble = scene.add.text(this.x, this.y - 34, '!', {
      fontFamily: '"Pixelify Sans", monospace', fontSize: '14px', color: '#ffe066',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(1e5).setVisible(false);
    scene.tweens.add({ targets: this.bubble, y: this.y - 38, yoyo: true, repeat: -1, duration: 400 });
  }

  showBubble(on) {
    this.bubble.setVisible(on);
  }
}
