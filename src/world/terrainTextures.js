// =============================================================
// terrainTextures.js: paints the terrain tiles with code.
//
// Instead of loading a tileset image, we draw each 32x32 tile on an
// HTML canvas using simple rectangles and random speckles. All
// tiles sit side by side in ONE texture called 'terrain':
//
//   [grass][path][rice][water][ford][sand][jungle][rock][cliff][bund][bridge]
//      0     1     2     3      4     5      6      7     8      9     10
//
// The order matches the numbers in T (config.js), which is how the
// tilemap knows which square to draw for each grid number.
// =============================================================

import { TILE, T } from '../config.js';
import { makeRng } from './mapGen.js';

const TILE_COUNT = 11;

// ---------- small drawing helpers ----------
function fill(ctx, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, TILE, TILE);
}
// Scatter `count` little rectangles of one colour at random places.
function speckle(ctx, rng, color, count, w = 1, h = 1) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.fillRect(Math.floor(rng() * (TILE - w + 1)), Math.floor(rng() * (TILE - h + 1)), w, h);
  }
}

// ---------- one painter function per terrain type ----------
const painters = {
  [T.GRASS](ctx, rng) {
    fill(ctx, '#5aa83c');
    speckle(ctx, rng, '#4b9532', 40, 2, 2);
    speckle(ctx, rng, '#74c24f', 25, 1, 2);
    speckle(ctx, rng, '#3f8a2c', 10, 1, 3); // grass blades
  },
  [T.PATH](ctx, rng) {
    fill(ctx, '#c9a066');
    speckle(ctx, rng, '#b38a52', 30, 2, 2);
    speckle(ctx, rng, '#dcb880', 15, 2, 1);
    speckle(ctx, rng, '#968a7b', 4, 2, 2); // pebbles
  },
  [T.RICE](ctx, rng) {
    fill(ctx, '#5e9e86');                   // muddy paddy water
    speckle(ctx, rng, '#86c2ad', 12, 3, 1); // light reflections
    // Rows of young rice plants: three green strokes per clump.
    for (const y of [3, 11, 19, 27]) {
      for (let x = 1; x < TILE - 2; x += 5) {
        ctx.fillStyle = '#7cc93a'; ctx.fillRect(x, y, 1, 5);
        ctx.fillStyle = '#a5e356'; ctx.fillRect(x + 1, y - 1, 1, 5);
        ctx.fillStyle = '#5aa52a'; ctx.fillRect(x + 2, y + 1, 1, 4);
      }
    }
  },
  [T.WATER](ctx, rng) {
    fill(ctx, '#2b78bf');
    speckle(ctx, rng, '#23679f', 20, 2, 2);
    for (let i = 0; i < 5; i++) { // little wave crests
      const x = Math.floor(rng() * 24), y = 3 + Math.floor(rng() * 27);
      ctx.fillStyle = '#4f9be0'; ctx.fillRect(x, y, 7, 1);
      ctx.fillStyle = '#8cc4f0'; ctx.fillRect(x + 2, y - 1, 3, 1);
    }
  },
  [T.FORD](ctx, rng) {
    // Looks ALMOST like water, but a bit lighter with faint stones.
    // Observant players will spot it!
    fill(ctx, '#3584c4');
    speckle(ctx, rng, '#2d74b0', 14, 2, 2);
    for (const [x, y] of [[4, 6], [17, 3], [9, 18], [22, 20], [14, 27]]) {
      ctx.fillStyle = '#6b98b3'; ctx.fillRect(x, y, 6, 4);
      ctx.fillStyle = '#88b2c8'; ctx.fillRect(x + 1, y, 4, 1);
    }
    ctx.fillStyle = '#8cc4f0'; ctx.fillRect(2, 13, 6, 1); ctx.fillRect(20, 10, 5, 1);
  },
  [T.SAND](ctx, rng) {
    fill(ctx, '#e2cc8a');
    speckle(ctx, rng, '#cdb574', 30, 2, 1);
    speckle(ctx, rng, '#f0dea6', 15, 1, 1);
  },
  [T.JUNGLE](ctx, rng) {
    fill(ctx, '#2e6b2b');
    speckle(ctx, rng, '#24571f', 30, 3, 2); // shadows
    speckle(ctx, rng, '#3d8a36', 20, 3, 2); // leaves
    speckle(ctx, rng, '#57a646', 8, 2, 1);  // sunlit leaves
  },
  [T.ROCK](ctx, rng) {
    fill(ctx, '#8d8778');
    speckle(ctx, rng, '#7a7466', 30, 2, 2);
    speckle(ctx, rng, '#a39d8d', 20, 2, 1);
    ctx.fillStyle = '#6a6457'; // a couple of cracks
    ctx.fillRect(5, 9, 6, 1); ctx.fillRect(10, 10, 1, 4); ctx.fillRect(20, 22, 7, 1);
  },
  [T.CLIFF](ctx, rng) {
    // A little snow-capped mountain peak standing on rocky ground.
    painters[T.ROCK](ctx, rng);
    const tri = (color, x1, y1, x2, y2, x3, y3) => {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
    };
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(2, 28, 28, 3); // shadow at the base
    tri('#6b6558', 1, 30, 16, 2, 31, 30);   // dark (shaded) side
    tri('#8f8979', 1, 30, 16, 2, 16, 30);   // lit side
    tri('#f1f5f8', 10, 13, 16, 2, 22, 13);  // snow cap
    tri('#cfd8e0', 16, 2, 22, 13, 16, 11);  // snow in shadow
  },
  [T.BUND](ctx, rng) {
    fill(ctx, '#9a7a48');
    speckle(ctx, rng, '#86673a', 25, 2, 2);
    speckle(ctx, rng, '#6aa53e', 12, 1, 2); // tufts of grass on the walkway
  },
  [T.BRIDGE](ctx) {
    fill(ctx, '#2b78bf');                    // water peeking between planks
    for (let x = 0; x < TILE; x += 6) {
      ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x, 1, 5, 30); // bamboo planks
      ctx.fillStyle = '#b07a42'; ctx.fillRect(x, 1, 1, 30);
    }
    ctx.fillStyle = '#5a3a1a';               // rope rails
    ctx.fillRect(0, 0, TILE, 2); ctx.fillRect(0, TILE - 2, TILE, 2);
  },
};

// Builds the 'terrain' texture. Call once, in BootScene.
export function createTerrainTexture(scene) {
  const tex = scene.textures.createCanvas('terrain', TILE * TILE_COUNT, TILE);
  const ctx = tex.getContext();
  const rng = makeRng(7);
  for (let i = 0; i < TILE_COUNT; i++) {
    ctx.save();
    ctx.translate(i * TILE, 0); // move the "pen" to tile i
    painters[i](ctx, rng);
    ctx.restore();
  }
  tex.refresh(); // tell Phaser the canvas changed
}

// Small textures for effects: a square spark for particles.
export function createFxTextures(scene) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xffffff, 1).fillRect(0, 0, 4, 4);
  g.generateTexture('spark', 4, 4);
  g.destroy();
}
