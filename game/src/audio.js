// Synthesized WebAudio cues: no audio files, no network. A soft lantern
// chime for selection, a thud for hits, a bell for victory. Mutable.

let context = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(frequency, seconds, type, gainValue, delay = 0) {
  if (muted) return;
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') context.resume();
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds);
  } catch (err) {
    // Audio is decoration; a blocked context must never break a turn.
  }
}

export function cue(name) {
  if (name === 'select') tone(660, 0.08, 'sine', 0.05);
  else if (name === 'move') tone(330, 0.1, 'triangle', 0.05);
  else if (name === 'hit') { tone(140, 0.16, 'square', 0.06); tone(90, 0.2, 'sine', 0.08, 0.02); }
  else if (name === 'miss') tone(220, 0.12, 'sine', 0.04);
  else if (name === 'ability') { tone(520, 0.12, 'triangle', 0.06); tone(780, 0.14, 'triangle', 0.05, 0.07); }
  else if (name === 'hurt') tone(180, 0.18, 'sawtooth', 0.05);
  else if (name === 'victory') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'sine', 0.07, i * 0.13));
  else if (name === 'defeat') [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'sine', 0.07, i * 0.16));
  else if (name === 'turn') tone(440, 0.1, 'triangle', 0.05);
}
