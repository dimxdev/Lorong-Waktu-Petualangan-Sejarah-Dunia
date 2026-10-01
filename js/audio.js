// Tiny synthesized sound effects (no audio files needed).
// Browsers only allow audio after a user gesture, so call Sfx.unlock() from an input handler.

const Sfx = (() => {
  let ac = null;
  let muted = false;
  try { muted = localStorage.getItem('lorong-waktu-muted') === '1'; } catch (e) { /* storage blocked */ }

  function unlock() {
    if (!ac) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      try { ac = new Ctor(); } catch (e) { return; }
    }
    if (ac.state === 'suspended') ac.resume();
  }

  // one note: frequency (optionally gliding to `to`), after `delay` seconds
  function tone(freq, dur, { type = 'square', vol = 0.07, to = null, delay = 0 } = {}) {
    if (!ac || muted) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem('lorong-waktu-muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      return muted;
    },
    jump() { tone(340, 0.13, { to: 700 }); },
    land() { tone(120, 0.06, { type: 'triangle', vol: 0.05, to: 80 }); },
    stomp() { tone(220, 0.1, { to: 90, vol: 0.09 }); tone(440, 0.08, { delay: 0.05, vol: 0.05 }); },
    hurt() { tone(300, 0.3, { type: 'sawtooth', to: 70, vol: 0.09 }); },
    collect() { [660, 880, 1320].forEach((f, i) => tone(f, 0.12, { type: 'triangle', delay: i * 0.07, vol: 0.08 })); },
    checkpoint() { [523, 659, 784].forEach((f, i) => tone(f, 0.14, { type: 'sine', delay: i * 0.08, vol: 0.09 })); },
    right() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, { type: 'triangle', delay: i * 0.09, vol: 0.09 })); },
    wrong() { tone(180, 0.28, { type: 'sawtooth', to: 120, vol: 0.08 }); },
    win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, { type: 'triangle', delay: i * 0.11, vol: 0.09 })); },
    over() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, { type: 'sawtooth', delay: i * 0.16, vol: 0.07 })); },
  };
})();
