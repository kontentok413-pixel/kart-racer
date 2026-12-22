// Procedural WebAudio sound engine (zero external audio files, muteable).

export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineSub = null;
  let engineGain = null;
  let engineFilter = null;
  let driftGain = null;
  let driftSource = null;
  let enabled = true;
  let muted = false;

  function ensureContext() {
    if (ctx || !enabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.42;
    master.connect(ctx.destination);

    // Dual-oscillator kart engine hum
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 380;

    engineGain = ctx.createGain();
    engineGain.gain.value = 0;

    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 72;

    engineSub = ctx.createOscillator();
    engineSub.type = 'triangle';
    engineSub.frequency.value = 36;

    engineOsc.connect(engineFilter);
    engineSub.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);

    engineOsc.start();
    engineSub.start();

    // Filtered white noise for drift tire hiss
    const bufSize = ctx.sampleRate * 1.2;
    const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let seed = 0x12345678;
    for (let i = 0; i < bufSize; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 2147483648) - 1;
    }
    driftSource = ctx.createBufferSource();
    driftSource.buffer = noiseBuf;
    driftSource.loop = true;

    const driftFilter = ctx.createBiquadFilter();
    driftFilter.type = 'bandpass';
    driftFilter.frequency.value = 1350;
    driftFilter.Q.value = 1.6;

    driftGain = ctx.createGain();
    driftGain.gain.value = 0;

    driftSource.connect(driftFilter);
    driftFilter.connect(driftGain);
    driftGain.connect(master);
    driftSource.start();
  }

  function unlock() {
    ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.42, ctx.currentTime, 0.04);
    }
  }

  function updateEngine(speedRatio, drifting, boosting, active) {
    if (!ctx || !engineGain || !engineOsc || !engineSub || !engineFilter || !driftGain) return;
    const now = ctx.currentTime;
    if (!active || muted) {
      engineGain.gain.setTargetAtTime(0, now, 0.08);
      driftGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }
    const clamped = Math.max(0, Math.min(1.5, speedRatio));
    const baseFreq = 62 + clamped * 118 + (boosting ? 34 : 0);
    engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
    engineSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
    engineFilter.frequency.setTargetAtTime(280 + clamped * 900 + (boosting ? 420 : 0), now, 0.06);
    engineGain.gain.setTargetAtTime(0.08 + clamped * 0.09, now, 0.06);
    driftGain.gain.setTargetAtTime(drifting ? 0.11 : 0, now, 0.05);
  }

  function playTone(freq, endFreq, duration, type = 'triangle', volume = 0.22, delay = 0) {
    if (!ctx || muted) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playCountdown(go = false) {
    unlock();
    if (go) {
      playTone(587.33, 880, 0.32, 'sawtooth', 0.2);
      playTone(880, 1174.66, 0.36, 'triangle', 0.22, 0.04);
    } else {
      playTone(392, 392, 0.18, 'triangle', 0.18);
    }
  }

  function playPickup() {
    playTone(523.25, 659.25, 0.09, 'triangle', 0.22, 0);
    playTone(659.25, 783.99, 0.09, 'triangle', 0.22, 0.065);
    playTone(783.99, 1046.5, 0.14, 'sine', 0.24, 0.13);
  }

  function playBoost() {
    playTone(180, 740, 0.28, 'sawtooth', 0.16, 0);
    playTone(360, 1120, 0.24, 'triangle', 0.14, 0.02);
  }

  function playSpin() {
    playTone(540, 150, 0.38, 'sawtooth', 0.18, 0);
    playTone(420, 120, 0.32, 'square', 0.1, 0.05);
  }

  function playShieldBreak() {
    playTone(980, 260, 0.22, 'triangle', 0.22, 0);
  }

  function playBump() {
    playTone(145, 72, 0.08, 'triangle', 0.14, 0);
  }

  function playLap() {
    playTone(523.25, 523.25, 0.11, 'triangle', 0.22, 0);
    playTone(659.25, 659.25, 0.11, 'triangle', 0.22, 0.1);
    playTone(783.99, 783.99, 0.22, 'triangle', 0.24, 0.2);
  }

  function playVictory(won = true) {
    const notes = won
      ? [523.25, 659.25, 783.99, 1046.5]
      : [440, 523.25, 493.88, 392];
    notes.forEach((f, idx) => {
      playTone(f, f, idx === notes.length - 1 ? 0.45 : 0.15, 'triangle', 0.22, idx * 0.12);
    });
  }

  return {
    unlock,
    setMuted,
    isMuted: () => muted,
    updateEngine,
    playCountdown,
    playPickup,
    playBoost,
    playSpin,
    playShieldBreak,
    playBump,
    playLap,
    playVictory,
  };
}
