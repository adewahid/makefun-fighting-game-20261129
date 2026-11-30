// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between three screens: title, play and match over.
//
// ?seed=N fixes the fight's randomness. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_HIT, EVENT_KO, EVENT_ROUND } from './world.js';
import { endFrameInput, installInput, readPlayerInput, startPressed } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { ensureAudio, playBlock, playHit, playKo, playRound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  // Paint synchronously first: a headless screenshot may fire before rAF runs.
  renderer.draw(world.state, scene.screen);
  window.__shotReady = true;
  requestAnimationFrame(() => renderer.draw(world.state, scene.screen));
}

function runGame() {
  installInput();
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    ensureAudio();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    playRound();
    announce('Playing. Kira versus Bram, first to 2 rounds.');
  }

  function handleEvents(events) {
    if (events & EVENT_HIT) playHit(false);
    if (events & EVENT_BLOCK) playBlock();
    if (events & EVENT_KO) {
      playKo();
      const w = world.state.roundWinner;
      announce(w === null ? 'Draw round.' : `${world.state.fighters[w].name} takes the round.`);
    }
    if (events & EVENT_ROUND) playRound();
    if (world.state.phase === 'matchEnd' && screen !== SCREEN_OVER) {
      screen = SCREEN_OVER;
      announce(`${world.state.fighters[world.state.winner].name} wins the match.`);
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { left: false, right: false, jump: false, block: false, punch: false, kick: false }, { left: false, right: false, jump: false, block: false, punch: false, kick: false });
      return;
    }
    const events = world.step(STEP, readPlayerInput(0), readPlayerInput(1));
    handleEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (startPressed() && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_OVER) {
      while (accumulator >= STEP && screen !== SCREEN_OVER) {
        step();
        accumulator -= STEP;
        if (world.state.phase === 'matchEnd') break;
      }
      if (world.state.phase === 'matchEnd' && screen !== SCREEN_OVER) {
        screen = SCREEN_OVER;
        announce(`${world.state.fighters[world.state.winner].name} wins the match.`);
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen);
    endFrameInput();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) accumulator = 0;
  });

  announce('Ember Clash. Press Enter or click to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
