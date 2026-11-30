// The fight's rules and state, with no drawing and no browser in it: two fighters,
// movement, attacks with startup/active/recovery, blocking, hitstun, knockback, a
// super meter, rounds (best of 3), a 60-second timer and a winner. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react (sound,
// announcements) without the world knowing about screens or sound.
import { FIELD, FIGHTER, FIGHTERS, MOVES, ROUND_TIME, ROUNDS_TO_WIN } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;

function makeFighter(index, def) {
  return {
    index, name: def.name, color: def.color, dark: def.dark, skin: def.skin, accent: def.accent, tag: def.tag,
    x: 0, y: FIELD.groundY - FIGHTER.height, vx: 0, vy: 0,
    width: FIGHTER.width, height: FIGHTER.height,
    facing: index === 0 ? 1 : -1, onGround: true,
    hp: FIGHTER.maxHp, ghostHp: FIGHTER.maxHp, meter: 0, wins: 0,
    state: 'idle', stateT: 0, attack: null, attackHasHit: false,
    hitstun: 0, blockstun: 0, walkCycle: 0, flash: 0,
  };
}

export function createWorld(random) {
  const fighters = [makeFighter(0, FIGHTERS[0]), makeFighter(1, FIGHTERS[1])];
  const state = {
    fighters, fx: [], phase: 'intro', phaseT: 0, round: 1, timer: ROUND_TIME,
    winner: null, roundWinner: null, hitstop: 0, shake: 0, elapsed: 0,
  };

  function resetPositions() {
    fighters[0].x = 380;
    fighters[1].x = 836;
    for (const f of fighters) {
      f.y = FIELD.groundY - FIGHTER.height;
      f.vx = 0; f.vy = 0; f.onGround = true;
      f.hp = FIGHTER.maxHp; f.ghostHp = FIGHTER.maxHp;
      f.state = 'idle'; f.stateT = 0; f.attack = null; f.attackHasHit = false;
      f.hitstun = 0; f.blockstun = 0; f.flash = 0;
      f.facing = f.index === 0 ? 1 : -1;
    }
    state.fx.length = 0;
    state.timer = ROUND_TIME;
  }

  function reset() {
    for (const f of fighters) { f.wins = 0; f.meter = 0; }
    state.round = 1;
    state.winner = null;
    state.roundWinner = null;
    state.phase = 'intro';
    state.phaseT = 0;
    state.elapsed = 0;
    resetPositions();
  }

  function spawnSparks(x, y, color, count, big) {
    for (let i = 0; i < count; i += 1) {
      const a = random() * Math.PI * 2;
      const sp = (big ? 420 : 260) * (0.4 + random() * 0.8);
      state.fx.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: 0.28 + random() * 0.2, max: 0.45, color, size: big ? 5 + random() * 4 : 3 + random() * 3 });
    }
  }

  function spawnText(x, y, text, color) {
    state.fx.push({ kind: 'text', x, y, vy: -90, life: 0.7, max: 0.7, text, color });
  }

  function startAttack(f, moveName) {
    const move = MOVES[moveName];
    f.attack = { name: moveName, move, t: 0, total: move.startup + move.active + move.recovery };
    f.attackHasHit = false;
    f.state = 'attack';
    f.stateT = 0;
  }

  function resolveHit(att, def, move, moveName) {
    const defFront = def.facing === 1 ? def.x : def.x + def.width;
    const attFront = att.facing === 1 ? att.x + att.width : att.x;
    const reach = att.facing === 1 ? attFront + move.range : attFront - move.range;
    // 1px of slack: floating-point walk steps can sit a hair past a move's max reach.
    const inRange = att.facing === 1 ? reach >= def.x - 1 && attFront <= def.x + def.width + 1 : reach <= def.x + def.width + 1 && attFront >= def.x - 1;
    const vertical = att.y < def.y + def.height && att.y + att.height > def.y;
    if (!inRange || !vertical) return 0;
    const midX = (Math.min(attFront + (att.facing === 1 ? move.range : -move.range), def.x + def.width) + Math.max(attFront, def.x)) / 2;
    const midY = att.y + att.height * 0.45;
    const blocking = def.state === 'block' && def.onGround && ((def.facing === 1 && att.x > def.x) || (def.facing === -1 && att.x < def.x));
    if (blocking) {
      def.hp = Math.max(1, def.hp - 1);
      def.blockstun = 0.22;
      def.vx = att.facing * 90;
      def.meter = Math.min(100, def.meter + 4);
      spawnSparks(midX, midY, '#9adcff', 6, false);
      return EVENT_BLOCK;
    }
    def.hp = Math.max(0, def.hp - move.damage);
    def.hitstun = move.hitstun;
    def.vx = att.facing * move.knockback;
    def.vy = moveName === 'blaze' ? -220 : 0;
    if (moveName === 'blaze') def.onGround = false;
    def.state = 'hit';
    def.stateT = 0;
    def.flash = 0.12;
    att.meter = Math.min(100, att.meter + move.meter);
    def.meter = Math.min(100, def.meter + 6);
    state.hitstop = move.hitstop;
    state.shake = moveName === 'blaze' ? 10 : 5;
    spawnSparks(midX, midY, moveName === 'blaze' ? '#ffb020' : '#ffe9a8', moveName === 'blaze' ? 18 : 10, moveName === 'blaze');
    spawnText(def.x + def.width / 2, def.y - 12, `-${move.damage}`, '#ffffff');
    return EVENT_HIT;
  }

  function stepFighter(f, foe, input, dt) {
    let events = 0;
    f.stateT += dt;
    if (f.flash > 0) f.flash -= dt;
    if (f.hitstun > 0) {
      f.hitstun -= dt;
      f.state = 'hit';
    } else if (f.blockstun > 0) {
      f.blockstun -= dt;
      f.state = 'block';
    } else if (f.attack) {
      const a = f.attack;
      a.t += dt;
      if (!f.attackHasHit && a.t >= a.move.startup && a.t <= a.move.startup + a.move.active) {
        const ev = resolveHit(f, foe, a.move, a.name);
        if (ev) { f.attackHasHit = true; events |= ev; }
      }
      if (a.t >= a.total) { f.attack = null; f.state = 'idle'; f.stateT = 0; }
    } else {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (input.block && f.onGround) {
        f.state = 'block';
        f.vx = 0;
      } else {
        if (dir !== 0) {
          f.state = 'walk';
          f.walkCycle += dt * 11;
          f.vx = dir * FIGHTER.walkSpeed;
        } else {
          f.state = 'idle';
          f.vx = 0;
        }
        if (input.jump && f.onGround) {
          f.vy = -FIGHTER.jumpSpeed;
          f.onGround = false;
          f.state = 'jump';
        }
        if (input.punch) startAttack(f, 'punch');
        else if (input.kick) {
          if (f.meter >= 100) { f.meter = 0; startAttack(f, 'blaze'); }
          else startAttack(f, 'kick');
        }
      }
    }
    // Physics: gravity, floor, walls, and never walking through the opponent.
    f.vy += FIGHTER.gravity * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.y >= FIELD.groundY - FIGHTER.height) {
      f.y = FIELD.groundY - FIGHTER.height;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
    f.x = Math.max(24, Math.min(FIELD.width - 24 - f.width, f.x));
    const overlap = f.x < foe.x + foe.width && f.x + f.width > foe.x && Math.abs(f.y - foe.y) < 80;
    if (overlap) {
      const push = ((f.x + f.width / 2) - (foe.x + foe.width / 2)) >= 0 ? 1 : -1;
      f.x = foe.x + (push === 1 ? foe.width : -f.width);
      f.x = Math.max(24, Math.min(FIELD.width - 24 - f.width, f.x));
    }
    // Knockback slides and decays; grounded fighters otherwise stop dead.
    if (f.state === 'hit' || !f.onGround) f.vx *= 0.88;
    else f.vx = 0;
    // Face the opponent whenever free to act.
    if (!f.attack && f.hitstun <= 0) f.facing = foe.x + foe.width / 2 > f.x + f.width / 2 ? 1 : -1;
    if (f.ghostHp > f.hp) f.ghostHp = Math.max(f.hp, f.ghostHp - 22 * dt);
    return events;
  }

  function endRound(winnerIndex) {
    state.roundWinner = winnerIndex;
    state.phase = 'roundEnd';
    state.phaseT = 0;
    if (winnerIndex !== null) {
      fighters[winnerIndex].wins += 1;
      fighters[winnerIndex].state = 'idle';
    }
    return EVENT_ROUND;
  }

  function step(dt, input0, input1) {
    let events = 0;
    state.elapsed += dt;
    state.phaseT += dt;
    if (state.hitstop > 0) {
      state.hitstop -= dt;
      updateFx(dt);
      return events;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 30 * dt);
    if (state.phase === 'intro') {
      if (state.phaseT >= 1.4) { state.phase = 'fight'; state.phaseT = 0; }
      idlePose(dt);
    } else if (state.phase === 'fight') {
      state.timer -= dt;
      events |= stepFighter(fighters[0], fighters[1], input0, dt);
      events |= stepFighter(fighters[1], fighters[0], input1, dt);
      const a = fighters[0];
      const b = fighters[1];
      if (a.hp <= 0 || b.hp <= 0) {
        events |= EVENT_KO;
        const loser = a.hp <= 0 ? a : b;
        loser.state = 'ko';
        events |= endRound(a.hp <= 0 ? (b.hp <= 0 ? null : 1) : 0);
      } else if (state.timer <= 0) {
        events |= EVENT_KO;
        if (a.hp === b.hp) events |= endRound(null);
        else events |= endRound(a.hp > b.hp ? 0 : 1);
      }
    } else if (state.phase === 'roundEnd') {
      idlePose(dt);
      if (state.phaseT >= 2.0) {
        if (state.roundWinner !== null && fighters[state.roundWinner].wins >= ROUNDS_TO_WIN) {
          state.winner = state.roundWinner;
          state.phase = 'matchEnd';
          state.phaseT = 0;
        } else {
          state.round += 1;
          state.phase = 'intro';
          state.phaseT = 0;
          resetPositions();
        }
      }
    }
    updateFx(dt);
    return events;
  }

  function idlePose(dt) {
    for (const f of fighters) {
      f.stateT += dt;
      if (f.state === 'ko') continue;
      if (f.state !== 'idle' && f.state !== 'walk') { f.state = 'idle'; f.stateT = 0; }
      f.attack = null;
    }
  }

  function updateFx(dt) {
    for (let i = state.fx.length - 1; i >= 0; i -= 1) {
      const p = state.fx[i];
      p.life -= dt;
      if (p.life <= 0) { state.fx.splice(i, 1); continue; }
      if (p.kind === 'spark') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; }
      else p.y += p.vy * dt;
    }
  }

  reset();
  return { state, reset, step, random };
}
