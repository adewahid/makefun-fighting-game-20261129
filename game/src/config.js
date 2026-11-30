// Ember Clash tuning: one place for every number the fight runs on.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 620 };
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const FIGHTER = {
  width: 64,
  height: 132,
  walkSpeed: 280,
  jumpSpeed: 780,
  gravity: 2300,
  maxHp: 100,
};

/** Moves: distinct reach, damage, startup and recovery, so each one is a real choice. */
export const MOVES = {
  punch: { range: 82, damage: 6, startup: 0.06, active: 0.08, recovery: 0.14, knockback: 70, hitstun: 0.30, hitstop: 0.05, meter: 12 },
  kick: { range: 112, damage: 10, startup: 0.12, active: 0.10, recovery: 0.22, knockback: 180, hitstun: 0.42, hitstop: 0.08, meter: 16 },
  blaze: { range: 122, damage: 18, startup: 0.14, active: 0.12, recovery: 0.30, knockback: 340, hitstun: 0.55, hitstop: 0.12, meter: 0 },
};

export const FIGHTERS = [
  { name: 'KIRA', color: '#e5484d', dark: '#8f1d22', skin: '#f2c29b', accent: '#ffb020', tag: 'P1' },
  { name: 'BRAM', color: '#2dd4bf', dark: '#0f766e', skin: '#c98d5f', accent: '#fde047', tag: 'P2' },
];

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
