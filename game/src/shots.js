// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world, steered by a simple autopilot, so the frame is what a
// real fight looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_HIT, EVENT_KO } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_LIMIT_SECONDS = 20;
const END_LIMIT_SECONDS = 150;

/** One autopilot decision for `me` against `foe`. `skill` 0..1: how often it attacks. */
function autopilot(state, me, foe, random, skill) {
  const gap = Math.abs(foe.x - me.x) - me.width;
  const foeAttacking = foe.attack && foe.attack.t < foe.attack.move.startup + foe.attack.move.active;
  if (foeAttacking && gap < 220 && random() < 0.35) return { left: false, right: false, jump: false, block: true, punch: false, kick: false };
  const toward = foe.x > me.x;
  const input = { left: false, right: false, jump: false, block: false, punch: false, kick: false };
  // Close to punch range before swinging: a fighter standing at kick's max reach whiffs.
  if (gap > 70) {
    if (toward) input.right = true; else input.left = true;
    if (random() < 0.06) input.jump = true;
    return input;
  }
  const roll = random();
  if (roll < 0.12 * skill) {
    // Back off and reset.
    if (toward) input.left = true; else input.right = true;
  } else if (roll < 0.55 * skill + 0.12) {
    input.punch = true;
  } else if (roll < 0.9 * skill + 0.12) {
    input.kick = true;
  }
  return input;
}

function idleInput() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  const random = worldRandom(world);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < 1.2 / STEP; i += 1) world.step(STEP, idleInput(), idleInput());
    return { screen: SCREEN_TITLE };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_LIMIT_SECONDS;
  let sinceHit = Infinity;
  for (let i = 0; i < limit / STEP; i += 1) {
    const state = world.state;
    if (state.phase === 'matchEnd') break;
    const a = state.fighters[0];
    const b = state.fighters[1];
    const inputA = state.phase === 'fight' ? autopilot(state, a, b, random, name === 'end' ? 0.9 : 0.7) : idleInput();
    // In the end scene Bram barely fights back, so Kira takes the match for the camera.
    const inputB = state.phase === 'fight'
      ? (name === 'end' ? (random() < 0.2 ? autopilot(state, b, a, random, 0.15) : idleInput()) : autopilot(state, b, a, random, 0.7))
      : idleInput();
    const events = world.step(STEP, inputA, inputB);
    if (events & EVENT_HIT) sinceHit = 0;
    else sinceHit += STEP;
    if (name === 'play' && sinceHit < 0.12 && sinceHit > 0.03 && state.phase === 'fight') break;
    if (name === 'play' && state.phase === 'roundEnd') break;
    if (events & EVENT_KO && name === 'play') break;
  }
  return { screen: world.state.phase === 'matchEnd' ? SCREEN_OVER : SCREEN_PLAY };
}

/** The world's own random is closed over; stage from a fresh seeded one instead. */
function worldRandom(world) {
  return world.random;
}
