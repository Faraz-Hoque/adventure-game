// =============================================================
// UIScene.js: the HUD (heads-up display) drawn on top of the game.
//
// It runs at the same time as GameScene but has its own camera
// with no zoom, so the HUD stays fixed while the world scrolls.
// It only LISTENS to events from GameScene and draws them:
//   'stats'      HP, XP, level, current quest
//   'zone'       the region name under the minimap
//   'toast'      a short message in the middle of the screen
//   'prompt'     "E: talk to ..." hint at the bottom
//   'dialog'     a villager's speech box / 'dialog-close'
//   'level-up'   big "LEVEL UP" banner
//   'victory'    the treasure screen / 'victory-close'
// =============================================================

import { GAME_W, GAME_H, FONT } from '../config.js';

const GOLD = 0xf2c14e;
const PANEL = 0x0b2a20;

// Shorthand for text styles.
const style = (size, color = '#ffffff', extra = {}) => ({
  fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#08201a', strokeThickness: 4, ...extra,
});

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UI');
  }

  create() {
    // ----- top-left: level, HP bar, XP bar, quest -----
    this.hud = this.add.graphics();
    this.levelText = this.add.text(32, 26, '', style(26, '#ffe066'));
    this.hpText = this.add.text(196, 69, '', style(15)).setOrigin(0.5);
    this.xpText = this.add.text(196, 103, '', style(14)).setOrigin(0.5);
    this.questText = this.add.text(32, 124, '', style(16, '#ffffff', { wordWrap: { width: 330 }, lineSpacing: 2 }));

    // ----- top-right: frame around the minimap camera, zone name -----
    const mm = this.add.graphics();
    mm.lineStyle(4, GOLD, 1).strokeRect(GAME_W - 218, 14, 204, 154);
    this.zoneText = this.add.text(GAME_W - 116, 184, '', style(20)).setOrigin(0.5, 0);

    // ----- middle: toast + zone banner + level up -----
    this.toastText = this.add.text(GAME_W / 2, 230, '', style(26, '#ffffff', { align: 'center', wordWrap: { width: 800 } }))
      .setOrigin(0.5).setAlpha(0);
    this.bannerText = this.add.text(GAME_W / 2, 150, '', style(44, '#ffe066', { strokeThickness: 8 })).setOrigin(0.5).setAlpha(0);

    // ----- bottom: "E: talk" prompt -----
    this.promptText = this.add.text(GAME_W / 2, GAME_H - 40, '', style(22, '#ffffff', {
      backgroundColor: '#0b2a20cc', padding: { x: 14, y: 6 }, strokeThickness: 0,
    })).setOrigin(0.5).setVisible(false);

    this.buildDialogBox();
    this.buildVictoryPanel();

    // ----- subscribe to game events -----
    const handlers = {
      stats: this.drawStats,
      zone: this.showZone,
      toast: this.showToast,
      prompt: this.showPrompt,
      dialog: this.showDialog,
      'dialog-close': () => this.dialogBox.setVisible(false),
      'level-up': this.showLevelUp,
      victory: this.showVictory,
      'victory-close': () => this.victory.setVisible(false),
    };
    for (const [name, fn] of Object.entries(handlers)) this.game.events.on(name, fn, this);
    // Always unsubscribe when the scene stops, or handlers pile up.
    this.events.once('shutdown', () => {
      for (const [name, fn] of Object.entries(handlers)) this.game.events.off(name, fn, this);
    });

    // Ask the game for the current state so the HUD isn't empty at first.
    const game = this.scene.get('Game');
    game.pushStats();
    game.pushZone();
  }

  // A horizontal bar: dark background, coloured fill, thin outline.
  bar(g, x, y, w, h, fraction, color, back) {
    g.fillStyle(back, 1).fillRect(x, y, w, h);
    g.fillStyle(color, 1).fillRect(x, y, Math.max(0, Math.min(1, fraction)) * w, h);
    g.lineStyle(2, 0x000000, 1).strokeRect(x, y, w, h);
  }

  drawStats(s) {
    const g = this.hud;
    g.clear();
    g.fillStyle(PANEL, 0.85).fillRoundedRect(16, 16, 360, 186, 10);
    g.lineStyle(3, GOLD, 1).strokeRoundedRect(16, 16, 360, 186, 10);

    this.bar(g, 32, 60, 328, 20, s.hp / s.maxHp, 0xe0413a, 0x4a1512); // HP (red)
    this.bar(g, 32, 95, 328, 16, s.xp / s.xpNext, GOLD, 0x3d3210);    // XP (gold)

    this.levelText.setText(`Level ${s.level}`);
    this.hpText.setText(`HP ${s.hp} / ${s.maxHp}`);
    this.xpText.setText(`XP ${s.xp} / ${s.xpNext}`);
    this.questText.setText(s.quest);
  }

  showZone(name) {
    this.zoneText.setText(name);
    // Also flash the name big in the middle of the screen.
    this.bannerText.setText(name).setAlpha(1).setY(150);
    this.tweens.killTweensOf(this.bannerText);
    this.tweens.add({ targets: this.bannerText, alpha: 0, y: 130, delay: 1300, duration: 600 });
  }

  showToast(msg) {
    this.toastText.setText(msg).setAlpha(1);
    this.tweens.killTweensOf(this.toastText);
    this.tweens.add({ targets: this.toastText, alpha: 0, delay: 2600, duration: 500 });
  }

  showPrompt(text) {
    this.promptText.setVisible(!!text);
    if (text) this.promptText.setText(text);
  }

  showLevelUp(level) {
    this.bannerText.setText(`LEVEL UP!  Level ${level}`).setAlpha(1).setY(150).setScale(0.5);
    this.tweens.killTweensOf(this.bannerText);
    this.tweens.add({ targets: this.bannerText, scale: 1, duration: 250, ease: 'Back.easeOut' });
    this.tweens.add({ targets: this.bannerText, alpha: 0, delay: 1800, duration: 600 });
  }

  // ----- dialog box -----
  buildDialogBox() {
    const x = 190, y = GAME_H - 200, w = 900, h = 170;
    const box = this.add.graphics();
    box.fillStyle(PANEL, 0.94).fillRoundedRect(x, y, w, h, 12);
    box.lineStyle(4, GOLD, 1).strokeRoundedRect(x, y, w, h, 12);
    this.dialogName = this.add.text(x + 24, y + 16, '', style(24, '#ffe066'));
    this.dialogBody = this.add.text(x + 24, y + 54, '', style(21, '#ffffff', { wordWrap: { width: w - 48 }, lineSpacing: 4 }));
    this.dialogHint = this.add.text(x + w - 20, y + h - 14, '', style(16, '#cfe8d8')).setOrigin(1, 1);
    this.dialogBox = this.add.container(0, 0, [box, this.dialogName, this.dialogBody, this.dialogHint]).setVisible(false);
  }

  showDialog({ name, text, last }) {
    this.dialogName.setText(name);
    this.dialogBody.setText(text);
    this.dialogHint.setText(last ? 'E / Space: close' : 'E / Space: next');
    this.dialogBox.setVisible(true);
  }

  // ----- victory screen -----
  buildVictoryPanel() {
    const dim = this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.6).setOrigin(0);
    const box = this.add.graphics();
    box.fillStyle(PANEL, 0.97).fillRoundedRect(240, 160, 800, 400, 16);
    box.lineStyle(5, GOLD, 1).strokeRoundedRect(240, 160, 800, 400, 16);
    const chest = this.add.image(GAME_W / 2, 270, 'chest').setScale(4);
    const title = this.add.text(GAME_W / 2, 370, 'You found the lost treasure of the Padma!', style(34, '#ffe066')).setOrigin(0.5);
    this.victoryStats = this.add.text(GAME_W / 2, 430, '', style(22, '#ffffff', { align: 'center' })).setOrigin(0.5);
    const hint = this.add.text(GAME_W / 2, 510, 'Press Enter to keep exploring', style(20, '#cfe8d8')).setOrigin(0.5);
    this.victory = this.add.container(0, 0, [dim, box, chest, title, this.victoryStats, hint]).setVisible(false);
    this.victoryChest = chest;
  }

  showVictory({ level, kills }) {
    this.victoryStats.setText(`Hero level ${level}  ·  ${kills} creatures defeated\nThe villagers will sing about you for years.`);
    this.victory.setVisible(true);
    this.tweens.add({ targets: this.victoryChest, scale: { from: 2, to: 4 }, duration: 500, ease: 'Back.easeOut' });
  }
}
