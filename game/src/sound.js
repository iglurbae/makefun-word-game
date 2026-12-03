// sound.js — tiny WebAudio feedback: forge clinks, error buzz, card chime. No audio files.
let ctx = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, seconds, type, gainValue, delay = 0) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, ac.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + delay + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + delay);
  osc.stop(ac.currentTime + delay + seconds);
}

export function playGood() {
  tone(880, 0.09, "triangle", 0.12);
  tone(1320, 0.12, "triangle", 0.08, 0.05);
}

export function playBad() {
  tone(160, 0.18, "sawtooth", 0.1);
}

export function playBonus() {
  tone(660, 0.1, "sine", 0.12);
  tone(990, 0.1, "sine", 0.12, 0.08);
  tone(1480, 0.16, "sine", 0.1, 0.16);
}

export function playEnd() {
  tone(523, 0.16, "triangle", 0.12);
  tone(392, 0.16, "triangle", 0.12, 0.14);
  tone(262, 0.3, "triangle", 0.12, 0.28);
}
