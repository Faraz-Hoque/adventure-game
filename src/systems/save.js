// =============================================================
// save.js: remembers your progress between visits.
//
// Two places are used:
//  1. window.claude.hot: when the hosted page is updated to a new
//     version, the page reloads; this hands the last state back so
//     you don't lose your game. (It only exists on the hosted page.)
//  2. localStorage: the browser's own small key/value store, so a
//     game in progress survives closing the tab.
// Both are wrapped in try/catch because either may be unavailable.
// =============================================================

const KEY = 'shapla-adventure-save-v1';
let current = null; // the latest save object kept in memory

// Called once at start-up with whatever claude.hot handed back.
export function initSave(hotData) {
  if (hotData && hotData.level) {
    current = hotData;
    return;
  }
  try {
    const raw = localStorage.getItem(KEY);
    current = raw ? JSON.parse(raw) : null;
  } catch {
    current = null;
  }
}

export function getSave() {
  return current;
}

export function writeSave(state) {
  current = state;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage may be full or blocked; the game still works without it.
  }
}

export function clearSave() {
  current = null;
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
