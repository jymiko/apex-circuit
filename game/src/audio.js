export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let screechGain = null;
  let muted = false;

  function ensureStarted() {
    if (muted || ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();

      // Filtered noise buffer for tire drift screech
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1350;
      band.Q.value = 4;
      screechGain = ctx.createGain();
      screechGain.gain.value = 0;
      noise.connect(band);
      band.connect(screechGain);
      screechGain.connect(ctx.destination);
      noise.start();
    } catch {
      ctx = null;
    }
  }

  function beep(freq, dur, vol = 0.08, type = 'triangle') {
    if (muted || !ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // ignore audio context errors
    }
  }

  return {
    unlock: ensureStarted,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      if (muted && engineGain && screechGain && ctx) {
        engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
        screechGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      }
      return muted;
    },
    update(race) {
      if (muted || !ctx || !engineOsc || !engineGain || !screechGain) return;
      if (race.mode !== 'racing' && race.mode !== 'countdown') {
        engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
        screechGain.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
        return;
      }
      const p = race.player;
      const freq = 58 + p.rpm * 145 + (p.boosting ? 35 : 0);
      engineOsc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.04);
      engineGain.gain.setTargetAtTime(0.045, ctx.currentTime, 0.06);
      screechGain.gain.setTargetAtTime(p.drifting ? 0.04 : 0, ctx.currentTime, 0.05);

      for (let i = 0; i < race.events.length; i += 1) {
        const ev = race.events[i];
        if (ev === 'light') beep(440, 0.12, 0.07);
        else if (ev === 'go') beep(880, 0.28, 0.11);
        else if (ev === 'lap') beep(660, 0.18, 0.09);
        else if (ev === 'finish') beep(988, 0.42, 0.12);
      }
    },
  };
}
