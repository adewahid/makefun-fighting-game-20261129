// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Sunset dojo stage, two fighters
// drawn in distinct silhouettes and colours, health + meter bars, timer, round pips,
// hit sparks, damage numbers, banners and the title screen.
import { FIELD, FIGHTERS, FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const INK = '#f5efe4';
const MUTED = '#c9b8a3';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? weight + ' ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function rr(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawStage(state) {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, '#2b1740');
    sky.addColorStop(0.45, '#7a2e4d');
    sky.addColorStop(0.8, '#e2603f');
    sky.addColorStop(1, '#f2a65a');
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun.
    context.fillStyle = '#ffd98a';
    context.beginPath();
    context.arc(640, 470, 86, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 217, 138, 0.25)';
    context.beginPath();
    context.arc(640, 470, 130, 0, Math.PI * 2);
    context.fill();
    // Mountain ridges.
    context.fillStyle = '#4a2350';
    context.beginPath();
    context.moveTo(0, 520);
    context.lineTo(180, 380); context.lineTo(360, 500); context.lineTo(560, 360);
    context.lineTo(760, 510); context.lineTo(960, 390); context.lineTo(1140, 500); context.lineTo(1280, 430);
    context.lineTo(1280, 620); context.lineTo(0, 620); context.closePath(); context.fill();
    context.fillStyle = '#33203f';
    context.beginPath();
    context.moveTo(0, 560);
    context.lineTo(220, 460); context.lineTo(470, 560); context.lineTo(700, 470);
    context.lineTo(950, 560); context.lineTo(1150, 480); context.lineTo(1280, 540);
    context.lineTo(1280, 620); context.lineTo(0, 620); context.closePath(); context.fill();
    // Dojo floor.
    context.fillStyle = '#6b4423';
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = '#7d4f2a';
    for (let x = 0; x < FIELD.width; x += 80) context.fillRect(x, FIELD.groundY, 3, FIELD.height - FIELD.groundY);
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.fillRect(0, FIELD.groundY, FIELD.width, 6);
    // Torii gate posts.
    context.fillStyle = '#3d1f16';
    context.fillRect(60, 300, 26, 320);
    context.fillRect(1194, 300, 26, 320);
    context.fillStyle = '#a33327';
    context.fillRect(40, 288, 66, 18);
    context.fillRect(1174, 288, 66, 18);
    // Torches with flickering flames.
    const flick = Math.sin(state.elapsed * 9) * 3;
    for (const tx of [150, 1130]) {
      context.fillStyle = '#2c1a10';
      context.fillRect(tx - 3, 540, 6, 80);
      context.fillStyle = '#ff9d2e';
      context.beginPath();
      context.moveTo(tx, 512 + flick);
      context.quadraticCurveTo(tx + 12, 532, tx, 546);
      context.quadraticCurveTo(tx - 12, 532, tx, 512 + flick);
      context.fill();
      context.fillStyle = '#ffe9a8';
      context.beginPath();
      context.arc(tx, 534, 5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawFighter(f, state) {
    const cx = f.x + f.width / 2;
    const ground = FIELD.groundY;
    const t = f.stateT;
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.beginPath();
    context.ellipse(cx, ground + 8, 44, 9, 0, 0, Math.PI * 2);
    context.fill();
    context.save();
    context.translate(cx, f.y + f.height);
    context.scale(f.facing, 1);
    const flash = f.flash > 0;
    const body = flash ? '#ffffff' : f.color;
    const dark = flash ? '#ffffff' : f.dark;
    const bob = f.state === 'idle' ? Math.sin(t * 4 + f.index * 2) * 2 : 0;
    const lean = f.state === 'hit' ? -0.22 : f.state === 'block' ? 0.08 : f.state === 'walk' ? 0.06 : 0;
    context.rotate(lean);
    if (f.state === 'ko') {
      // Lying flat on the floor.
      context.rotate(-Math.PI / 2 * 0.94);
      context.translate(6, 30);
    }
    const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle) * 10 : 0;
    const airTuck = !f.onGround;
    // Back leg, front leg.
    context.fillStyle = dark;
    context.fillRect(-16 + (airTuck ? 8 : -walkSwing * 0.4), -52, 14, airTuck ? 34 : 52);
    context.fillStyle = body;
    context.fillRect(4 + (airTuck ? 10 : walkSwing * 0.4), -52, 14, airTuck ? 34 : 52);
    // Kicking leg extends forward.
    if (f.attack && f.attack.name === 'kick' && f.attack.t >= f.attack.move.startup) {
      context.fillStyle = body;
      context.fillRect(10, -58, 62, 13);
      context.fillStyle = f.skin;
      context.fillRect(68, -58, 14, 13);
    } else if (f.attack && f.attack.name === 'blaze' && f.attack.t >= f.attack.move.startup) {
      context.fillStyle = '#ffb020';
      context.fillRect(10, -60, 66, 15);
      context.fillStyle = f.skin;
      context.fillRect(72, -60, 15, 15);
    }
    // Torso.
    context.fillStyle = body;
    rr(-20, -108 + bob, 42, 60, 10);
    context.fill();
    // Belt.
    context.fillStyle = f.accent;
    context.fillRect(-20, -56 + bob, 42, 8);
    // Back arm, front arm.
    context.fillStyle = dark;
    context.fillRect(-26, -100 + bob, 12, 34);
    if (f.attack && f.attack.name === 'punch' && f.attack.t >= f.attack.move.startup) {
      context.fillStyle = body;
      context.fillRect(14, -96 + bob, 52, 12);
      context.fillStyle = f.skin;
      context.beginPath();
      context.arc(72, -90 + bob, 9, 0, Math.PI * 2);
      context.fill();
    } else if (f.state === 'block') {
      context.fillStyle = f.skin;
      context.fillRect(12, -104 + bob, 13, 30);
      context.fillRect(20, -100 + bob, 13, 30);
    } else {
      context.fillStyle = f.skin;
      context.beginPath();
      context.arc(20, -72 + bob, 8, 0, Math.PI * 2);
      context.fill();
    }
    // Head.
    context.fillStyle = f.skin;
    context.beginPath();
    context.arc(8, -122 + bob, 17, 0, Math.PI * 2);
    context.fill();
    // Distinct silhouette: Kira's headband + scarf, Bram's mohawk + shoulder pads.
    if (f.index === 0) {
      context.fillStyle = '#ffb020';
      context.fillRect(-10, -136 + bob, 38, 6);
      context.fillRect(-14, -132 + bob, 8, 22);
      context.fillStyle = '#e5484d';
      context.fillRect(-26, -104 + bob, 10, 26);
    } else {
      context.fillStyle = '#1f2937';
      context.fillRect(-2, -146 + bob, 20, 12);
      context.fillRect(2, -152 + bob, 6, 10);
      context.fillStyle = f.dark;
      context.beginPath();
      context.arc(-14, -104 + bob, 10, 0, Math.PI * 2);
      context.fill();
    }
    // Eyes.
    context.fillStyle = '#1f2937';
    context.fillRect(14, -126 + bob, 4, 4);
    context.restore();
    // Blaze aura when the meter is full.
    if (f.meter >= 100 && f.state !== 'ko') {
      context.strokeStyle = 'rgba(255, 176, 32, 0.85)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(cx, f.y + f.height / 2, 62 + Math.sin(state.elapsed * 6) * 4, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function healthBar(x, y, w, f, flip) {
    context.fillStyle = 'rgba(0,0,0,0.55)';
    rr(x - 3, y - 3, w + 6, 30, 6);
    context.fill();
    // Ghost (recent) damage drains slowly behind the red bar.
    const ghostW = (f.ghostHp / 100) * w;
    const hpW = (f.hp / 100) * w;
    context.fillStyle = '#fde68a';
    if (flip) context.fillRect(x + w - ghostW, y, ghostW, 24);
    else context.fillRect(x, y, ghostW, 24);
    context.fillStyle = f.hp > 25 ? '#e5484d' : '#f59e0b';
    if (flip) context.fillRect(x + w - hpW, y, hpW, 24);
    else context.fillRect(x, y, hpW, 24);
    context.strokeStyle = '#f5efe4';
    context.lineWidth = 2;
    rr(x - 3, y - 3, w + 6, 30, 6);
    context.stroke();
  }

  function drawHud(state) {
    const a = state.fighters[0];
    const b = state.fighters[1];
    text(FIGHTERS[0].name, 40, 58, 30, INK, 'left', 'bold');
    text(FIGHTERS[1].name, 1240, 58, 30, INK, 'right', 'bold');
    text('P1', 40, 84, 16, MUTED, 'left');
    text('P2', 1240, 84, 16, MUTED, 'right');
    healthBar(40, 92, 480, a, false);
    healthBar(760, 92, 480, b, true);
    // Meter bars.
    for (const [f, x] of [[a, 40], [b, 760]]) {
      context.fillStyle = 'rgba(0,0,0,0.55)';
      context.fillRect(x, 128, 480, 10);
      context.fillStyle = '#ffb020';
      context.fillRect(x, 128, (f.meter / 100) * 480, 10);
    }
    if (a.meter >= 100) text('BLAZE READY', 40, 158, 14, '#ffb020', 'left', 'bold');
    if (b.meter >= 100) text('BLAZE READY', 1240, 158, 14, '#ffb020', 'right', 'bold');
    // Timer.
    context.fillStyle = 'rgba(0,0,0,0.55)';
    context.beginPath();
    context.arc(640, 88, 40, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#f5efe4';
    context.lineWidth = 3;
    context.stroke();
    text(String(Math.max(0, Math.ceil(state.timer))), 640, 100, 34, INK, 'center', 'bold');
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      context.fillStyle = i < a.wins ? '#ffb020' : 'rgba(255,255,255,0.25)';
      context.beginPath(); context.arc(52 + i * 26, 176, 9, 0, Math.PI * 2); context.fill();
      context.fillStyle = i < b.wins ? '#ffb020' : 'rgba(255,255,255,0.25)';
      context.beginPath(); context.arc(1228 - i * 26, 176, 9, 0, Math.PI * 2); context.fill();
    }
    text(`ROUND ${state.round}`, 640, 176, 20, MUTED, 'center', 'bold');
  }

  function drawFx(state) {
    for (const p of state.fx) {
      const alpha = Math.max(0, p.life / p.max);
      if (p.kind === 'spark') {
        context.globalAlpha = alpha;
        context.fillStyle = p.color;
        context.save();
        context.translate(p.x, p.y);
        context.rotate(p.life * 12);
        context.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        context.restore();
        context.globalAlpha = 1;
      } else {
        context.globalAlpha = alpha;
        text(p.text, p.x, p.y, 26, p.color, 'center', 'bold');
        context.globalAlpha = 1;
      }
    }
  }

  function banner(main, sub) {
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.fillRect(0, 250, FIELD.width, 150);
    text(main, 640, 340, 84, '#ffb020', 'center', 'bold');
    if (sub) text(sub, 640, 388, 28, INK, 'center');
  }

  function drawTitle(state) {
    drawStage(state);
    for (const f of state.fighters) drawFighter(f, state);
    context.fillStyle = 'rgba(10,6,16,0.62)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('EMBER CLASH', 640, 150, 96, '#ffb020', 'center', 'bold');
    text('A TWO-PLAYER FIGHTING GAME', 640, 196, 26, INK, 'center');
    text('First to 2 rounds. Land hits to charge your BLAZE meter —', 640, 260, 22, MUTED, 'center');
    text('a full meter turns your next kick into a BLAZE KICK.', 640, 290, 22, MUTED, 'center');
    text('P1 — KIRA', 330, 380, 30, '#e5484d', 'center', 'bold');
    text('P2 — BRAM', 950, 380, 30, '#2dd4bf', 'center', 'bold');
    text('A / D move    W jump    S block', 330, 420, 20, INK, 'center');
    text('F punch    G kick (BLAZE when meter is full)', 330, 450, 20, INK, 'center');
    text('← / → move    ↑ jump    ↓ block', 950, 420, 20, INK, 'center');
    text(', punch    . kick (BLAZE when meter is full)', 950, 450, 20, INK, 'center');
    text('CLICK OR PRESS ENTER TO FIGHT', 640, 560, 28, '#ffb020', 'center', 'bold');
    text('No network. No build step. Just two fighters, one arena.', 640, 610, 18, MUTED, 'center');
  }

  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#1a0f1e';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    if (screen === SCREEN_TITLE) { drawTitle(state); return; }
    drawStage(state);
    for (const f of state.fighters) drawFighter(f, state);
    drawFx(state);
    drawHud(state);
    if (state.phase === 'intro' && screen === SCREEN_PLAY) banner(`ROUND ${state.round}`, 'First to 2 rounds takes the match');
    else if (state.phase === 'fight' && state.phaseT < 0.6) banner('FIGHT!', null);
    else if (state.phase === 'roundEnd') {
      if (state.roundWinner === null) banner('DRAW', 'No one takes this round');
      else banner('K.O.!', `${state.fighters[state.roundWinner].name} takes round ${state.round}`);
    } else if (state.phase === 'matchEnd' && screen === SCREEN_OVER) {
      banner(`${state.fighters[state.winner].name} WINS!`, 'Click or press Enter to fight again');
    }
  }

  resize();
  addEventListener('resize', resize);
  return { draw };
}
