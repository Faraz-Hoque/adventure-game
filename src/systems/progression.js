// =============================================================
// progression.js: the XP and level formulas.
// Keeping these as tiny pure functions (no Phaser, no state) makes
// them easy to read, test and balance.
// =============================================================

// XP needed to go from `level` to `level + 1`.
// The exponent 1.5 makes each level a bit harder than the last:
//   L1 -> 20 XP, L2 -> 57, L3 -> 104, L4 -> 160, L5 -> 224 ...
export function xpToNext(level) {
  return Math.round(20 * Math.pow(level, 1.5));
}

// The player's stats at a given level.
export function statsForLevel(level) {
  return {
    maxHp: 80 + level * 20, // L1 = 100 HP, +20 every level
    damage: 6 + level * 3,  // L1 = 9 damage per stick hit, +3 every level
  };
}
