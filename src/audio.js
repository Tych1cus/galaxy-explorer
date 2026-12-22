// Soft, generated sound: an ambient pad, an engine hum and pickup chimes. No audio files needed.
export function createAudio() {
  let ctx = null, master = null, engineGain = null, engineFilter = null, muted = false;
  const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

  function start() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);

    // Ambient pad: a few slow, detuned tones through a drifting filter.
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 700;
    padFilter.Q.value = 0.6;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.05;
    padFilter.connect(padGain).connect(master);
    for (const [f, d] of [[110, -4], [164.81, 3], [220, 5], [277.18, -6], [329.63, 2]]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      o.detune.value = d;
      const g = ctx.createGain();
      g.gain.value = 0.2;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.03 + Math.random() * 0.05;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.15;
      lfo.connect(lfoGain).connect(g.gain);
      o.connect(g).connect(padFilter);
      o.start(); lfo.start();
    }
    const sweep = ctx.createOscillator();
    sweep.frequency.value = 0.02;
    const sweepGain = ctx.createGain();
    sweepGain.gain.value = 350;
    sweep.connect(sweepGain).connect(padFilter.frequency);
    sweep.start();

    // Engine: filtered brown noise.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[i] = last * 3.5; }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 200;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    noise.connect(engineFilter).connect(engineGain).connect(master);
    noise.start();
  }

  function chime(kind = 'dust') {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const base = notes[Math.floor(Math.random() * notes.length)];
    const freqs = kind === 'probe' ? [base / 2, base * 0.75, base] : kind === 'tech' ? [base * 0.75, base] : [base];
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = kind === 'tech' ? 'triangle' : 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      const at = t + i * 0.09;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(kind === 'dust' ? 0.05 : 0.08, at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, at + (kind === 'probe' ? 2.0 : 0.9));
      o.connect(g).connect(master);
      o.start(at);
      o.stop(at + 2.1);
    });
  }

  function engine(power, mode) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const target = mode === 'warp' ? 0.1 : 0.025 + power * 0.05 + (mode === 'boost' ? 0.04 : 0);
    engineGain.gain.setTargetAtTime(target, t, 0.3);
    engineFilter.frequency.setTargetAtTime(mode === 'warp' ? 900 : 160 + power * 380 + (mode === 'boost' ? 300 : 0), t, 0.3);
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.1);
    return muted;
  }

  return { start, chime, engine, toggleMute, get muted() { return muted; } };
}
