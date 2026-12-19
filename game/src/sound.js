// All sound is synthesised: a puttering engine, ring chimes, mail thuds,
// warning buzzes and a small victory fanfare. No audio files, no network.

export function createSound() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx || muted) return ctx;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    return ctx;
  }

  function tone(freq, seconds, type = 'sine', volume = 0.16, delay = 0, slideTo = null) {
    if (!ensure()) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setEngine(throttle, speed, running) {
      if (!ctx || !engineOsc) return;
      const target = running && !muted ? 0.028 + throttle * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engineOsc.frequency.setTargetAtTime(52 + throttle * 74 + speed * 0.35, ctx.currentTime, 0.1);
    },
    ring(centre) { tone(880, 0.22, 'sine', 0.18); tone(centre ? 1568 : 1175, 0.34, 'sine', 0.16, 0.07); },
    drop() { tone(420, 0.4, 'triangle', 0.14, 0, 140); },
    thud() { tone(96, 0.28, 'sine', 0.3, 0, 48); },
    hurt() { tone(180, 0.3, 'square', 0.12, 0, 90); },
    fuel() { tone(659, 0.16, 'triangle', 0.16); tone(988, 0.24, 'triangle', 0.16, 0.1); },
    warning() { tone(740, 0.14, 'square', 0.07); },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42, 'triangle', 0.18, i * 0.13)); },
    crash() { tone(140, 0.8, 'sawtooth', 0.22, 0, 38); tone(64, 0.9, 'sine', 0.3, 0.05, 30); },
    toggleMute() {
      muted = !muted;
      if (engineGain && ctx) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      return muted;
    },
    get muted() { return muted; },
  };
}
