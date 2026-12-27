# The Treasure of the Padma

A top-down pixel-art adventure set in a Bangladeshi village. You play a boy in a
blue cap and an orange gamchha scarf. Explore the village, rice paddies, jungle
and misty hills, defeat frogs and toads to earn XP and levels, and find the
secret treasure on the island in the middle of the river.

- **Engine:** [Phaser 3](https://phaser.io) (v3.80.1, loaded from a CDN, so there is no build step)
- **Art:** 6 sprites generated with SpriteCook (`assets/sprites/`, IDs in `spritecook-assets.json`).
  Terrain tiles are painted by code in `src/world/terrainTextures.js`.
- **Sound:** generated live with the Web Audio API in `src/systems/sound.js` (no audio files).
- **Language:** plain JavaScript ES modules: no bundler, no npm install.

## Run it locally

ES modules don't load from `file://`, so serve the folder with any static server:

```bash
# from this folder, pick one:
python -m http.server 8000      # then open http://localhost:8000
npx serve .                     # then open the URL it prints
```

In VS Code, the "Live Server" extension also works (right-click `index.html` and choose "Open with Live Server").

## Controls

| Action | Keyboard | Phone |
|---|---|---|
| Move | WASD or arrow keys | D-pad |
| Swing stick | Space (or J) | Hit |
| Talk / open chest | E | Talk |
| Start / close panels | Enter | tap |
| Mute / unmute | M | Sound button |
| New game (title screen) | N | |

## How to read the code (suggested order)

```
index.html                  page + touch buttons; loads Phaser, then src/main.js
src/
  main.js                   creates the Phaser.Game and lists the scenes
  config.js                 ALL tunable numbers: map size, enemy stats, speeds
  scenes/
    BootScene.js            loads images, builds generated textures
    TitleScene.js           start screen
    GameScene.js            the world + rules (the "conductor")
    UIScene.js              HUD: HP/XP bars, level, quest, dialog, minimap frame
  world/
    mapGen.js               builds the 80x60 tile grid (river, island, ford...)
    terrainTextures.js      paints the 32x32 terrain tiles with canvas
    villagers.js            villager names, positions and dialog (pure data)
  entities/
    Player.js               movement, attack, HP, XP and levelling
    Enemy.js                hop-based chase/wander AI, taking hits, respawn
    Villager.js             NPC with a static body and idle sway
  systems/
    progression.js          XP curve and stats per level
    save.js                 saving progress (localStorage + page hot reload)
    sound.js                all sound effects + background music, made with Web Audio (no files)
  input/
    touch.js                on-screen buttons -> same flags as the keyboard
```

## Key ideas to learn from this project

1. **Scenes.** Phaser games are split into scenes. `GameScene` and `UIScene` run
   *at the same time*: the UI has its own un-zoomed camera, so the HUD stays still.
2. **Events between scenes.** `GameScene` never draws the HUD. It emits events like
   `this.game.events.emit('stats', {...})` and `UIScene` listens with `.on('stats', ...)`.
3. **Tilemaps from data.** `mapGen.js` returns a 2D array of numbers; `GameScene.buildTerrain()`
   turns it into a tilemap. `setCollision(SOLID)` makes water and cliffs block movement.
4. **Arcade physics.** Sprites get small collision boxes *at their feet* so characters can
   walk behind trees and huts. Set `arcade: { debug: true }` in `main.js` to see every box.
5. **Depth sorting.** `setDepth(y)` draws things lower on screen in front: a simple trick
   that makes a top-down world feel 3D.
6. **Seeded randomness.** `makeRng(SEED)` gives the same "random" world every time.
7. **Reusing art.** One frog sprite becomes 4 enemy types through `setTint()` and `setScale()`.
8. **Two cameras.** The minimap is just a second camera, zoomed far out.
9. **Sound from code.** `sound.js` builds every sound from oscillators and noise with the
   Web Audio API. The music is a loop in Raga Bhupali (a five-note scale) on a "bamboo flute",
   with a tanpura drone and a dhol rhythm, scheduled slightly ahead so the beat stays steady.

## Things to try (exercises)

- Make the hero faster: change `PLAYER_SPEED` in `config.js`.
- Add a villager: copy an entry in `src/world/villagers.js`.
- Add a new enemy type in `ENEMY_TYPES` and spawn it in `mapGen.js` (`pick(...)`).
- Change the XP curve in `progression.js`.
- Write your own tune: edit the `MELODY` list in `sound.js` (MIDI note numbers, 62 = D).
- Change `SEED` in `mapGen.js` for a different arrangement of trees and boulders.
- Open the browser console (F12) and type `game.scene.getScene('Game').player.gainXp(100)`.

## The secret (spoiler)

<details><summary>Where is the way onto the island?</summary>

On the island's middle row, the water just west of it is a shallow ford
(`T.FORD`): slightly lighter, with faint stepping stones. Walk east across it
from the west bank. Defeat the river guardian, then open the chest.
</details>
