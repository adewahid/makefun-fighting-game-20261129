// Tiny WebAudio synth: no audio files, no network — short bleeps for hits, blocks and KOs.
let audio = null;

export function ensureAudio() {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
  } catch { audio = null; }
}

function blip(freq, dur, type, gain, slide) {
  if (!audio) return;
  try {
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* sound is decoration; never break the game */ }
}

export function playHit(blaze) {
  if (blaze) { blip(160, 0.22, 'sawtooth', 0.25, 60); blip(880, 0.1, 'square', 0.12, 220); }
  else blip(200, 0.1, 'square', 0.2, 90);
}
export function playBlock() { blip(1200, 0.06, 'triangle', 0.15, 900); }
export function playKo() { blip(90, 0.5, 'sawtooth', 0.3, 40); blip(440, 0.3, 'square', 0.1, 110); }
export function playRound() { blip(660, 0.09, 'square', 0.12); setTimeout(() => blip(880, 0.12, 'square', 0.12), 90); }
