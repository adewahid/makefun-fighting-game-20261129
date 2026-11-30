// Keyboard (and mouse click to start) for both players, with edge-triggered attacks.
// P1: A/D move, W jump, S block, F punch, G kick. P2: arrows move/jump/block, , punch, . kick.
const KEYS = new Set();
const PRESSED = new Set();
let clickQueued = false;

export function installInput() {
  addEventListener('keydown', (event) => {
    if (event.repeat) return;
    KEYS.add(event.code);
    PRESSED.add(event.code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
  });
  addEventListener('keyup', (event) => KEYS.delete(event.code));
  addEventListener('mousedown', () => { clickQueued = true; });
  addEventListener('blur', () => KEYS.clear());
}

/** True once for a key pressed since the last read. */
export function consumePress(code) {
  if (PRESSED.has(code)) { PRESSED.delete(code); return true; }
  return false;
}
export function consumeClick() {
  if (clickQueued) { clickQueued = false; return true; }
  return false;
}
export function endFrameInput() { PRESSED.clear(); clickQueued = false; }

function keysFor(player) {
  return player === 0
    ? { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG' }
    : { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'Comma', kick: 'Period' };
}

/** The held + just-pressed input for one player this frame. */
export function readPlayerInput(player) {
  const k = keysFor(player);
  return {
    left: KEYS.has(k.left),
    right: KEYS.has(k.right),
    jump: KEYS.has(k.jump),
    block: KEYS.has(k.block),
    punch: consumePress(k.punch),
    kick: consumePress(k.kick),
  };
}

export function startPressed() {
  return consumePress('Enter') || consumePress('Space') || consumeClick();
}
