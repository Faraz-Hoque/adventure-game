// =============================================================
// touch.js: on-screen buttons for phones and tablets.
//
// The HTML buttons (see index.html) have data-dir="up" etc. or
// data-act="attack"/"interact". We keep their state in one plain
// object that the game reads every frame, exactly like a keyboard.
// =============================================================

export const touch = {
  up: false, down: false, left: false, right: false, // held buttons
  attack: false, interact: false,                     // one-shot taps
};

// Read a one-shot button and reset it, so one tap = one action.
export function consume(name) {
  const pressed = touch[name];
  touch[name] = false;
  return pressed;
}

export function bindTouchControls() {
  // Direction buttons: true while the finger is down.
  for (const btn of document.querySelectorAll('[data-dir]')) {
    const dir = btn.dataset.dir;
    const press = (e) => { e.preventDefault(); touch[dir] = true; };
    const release = (e) => { e.preventDefault(); touch[dir] = false; };
    btn.addEventListener('pointerdown', press);
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
      btn.addEventListener(type, release);
    }
  }
  // Action buttons: set a flag that the game consumes once.
  for (const btn of document.querySelectorAll('[data-act]')) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      touch[btn.dataset.act] = true;
    });
  }
}
