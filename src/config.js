// =============================================================
// config.js: every "magic number" of the game lives here.
// Change values in this file to tweak the game without hunting
// through the rest of the code.
// =============================================================

// Size of one map tile in pixels. Every terrain square is 32x32.
export const TILE = 32;

// The world is MAP_W x MAP_H tiles (80 x 60 = 2560 x 1920 pixels).
export const MAP_W = 80;
export const MAP_H = 60;

// The game canvas is drawn at 1280x720 and then scaled to fit the page.
// ZOOM = 2 means each sprite pixel is drawn as a 2x2 block, which keeps
// pixel art crisp (whole-number zoom levels avoid blurry pixels).
export const GAME_W = 1280;
export const GAME_H = 720;
export const ZOOM = 2;

// Font used by all text in the game (loaded from Google Fonts in index.html).
export const FONT = '"Pixelify Sans", monospace';

// -------------------------------------------------------------
// Terrain types. Each number is also the index of the tile in the
// generated "terrain" texture (see world/terrainTextures.js), so
// T.WATER = 3 means "the 4th 32x32 square in the tileset".
// -------------------------------------------------------------
export const T = {
  GRASS: 0,
  PATH: 1,    // dirt road
  RICE: 2,    // flooded rice paddy (walkable, you wade through it)
  WATER: 3,   // deep river water (blocks movement)
  FORD: 4,    // SECRET shallow water with stepping stones (walkable!)
  SAND: 5,    // river bank
  JUNGLE: 6,  // dark jungle floor
  ROCK: 7,    // mountain ground (walkable)
  CLIFF: 8,   // mountain peaks and boulders (blocks movement)
  BUND: 9,    // raised earth walkways between rice paddies
  BRIDGE: 10, // bamboo bridge over the river
};

// Which terrain types the player and enemies cannot walk through.
export const SOLID = [T.WATER, T.CLIFF];

// Display names for each region of the map (see zoneAt() in mapGen.js).
export const ZONE_NAMES = {
  village: 'Shapla village',
  rice: 'Golden rice paddies',
  jungle: 'Bamboo jungle',
  mountain: 'Misty hills',
  river: 'Padma river',
  island: 'Treasure island',
  countryside: 'Countryside',
};

// -------------------------------------------------------------
// Enemy types. We only generated ONE enemy sprite (a frog), so
// different enemies are made by tinting and scaling that sprite.
//   hp     health points
//   dmg    damage dealt to the player on contact
//   speed  movement speed in pixels per second while wandering
//   xp     experience given to the player when defeated
//   tint   colour multiplied onto the sprite (null = original colours)
//   scale  size multiplier
//   aggro  how close (px) the player must be before it starts chasing
//   leash  how far (px) it may stray from its spawn point
// -------------------------------------------------------------
export const ENEMY_TYPES = {
  rice:     { name: 'Paddy frog',     hp: 12,  dmg: 6,  speed: 45, xp: 6,   tint: null,     scale: 1,    aggro: 110, leash: 160 },
  jungle:   { name: 'Jungle toad',    hp: 28,  dmg: 10, speed: 55, xp: 14,  tint: 0xffb347, scale: 1.2,  aggro: 140, leash: 200 },
  mountain: { name: 'Rock toad',      hp: 48,  dmg: 15, speed: 60, xp: 28,  tint: 0xb59ce0, scale: 1.35, aggro: 160, leash: 220 },
  guardian: { name: 'River guardian', hp: 150, dmg: 20, speed: 55, xp: 120, tint: 0x6fd3ff, scale: 2.2,  aggro: 130, leash: 70 },
};

// How long (ms) before a defeated enemy comes back.
export const RESPAWN_MS = 15000;

// Player movement speed in pixels per second.
export const PLAYER_SPEED = 130;
