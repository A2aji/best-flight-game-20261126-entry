// Synthesised sound for Sunreef Run — every sound is built with WebAudio,
// no audio files are loaded. Engine hum and wind follow throttle and speed;
// rings chime, hard landings thud, a clean landing plays a short jingle.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.windGain = null;
    this.muted = false;
    this.started = false;
  }

  // Must be called from a user gesture at least once; afterwards it is safe
  // to call again (it becomes a no-op).
  ensure() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);

      // Engine: a sawtooth plus a sub sine an octave down, through a
      // low-pass so it hums instead of buzzing.
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 70;
      this.engineSub = this.ctx.createOscillator();
      this.engineSub.type = 'sine';
      this.engineSub.frequency.value = 35;
      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.6;
      this.engineOsc.connect(filter);
      this.engineSub.connect(subGain);
      subGain.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc.start();
      this.engineSub.start();

      // Wind: looped noise through a band-pass, gain follows airspeed.
      const noiseLen = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, noiseLen, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 500;
      windFilter.Q.value = 0.6;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      noise.connect(windFilter);
      windFilter.connect(this.windGain);
      this.windGain.connect(this.master);
      noise.start();
      this.started = true;
    } catch (err) {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  // Called every frame while flying; throttle and speed are 0..1-ish.
  updateEngine(throttle, speedNorm) {
    if (!this.ctx || !this.started) return;
    const t = this.ctx.currentTime;
    const freq = 55 + throttle * 75;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.08);
    this.engineSub.frequency.setTargetAtTime(freq / 2, t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.05 + throttle * 0.1, t, 0.1);
    this.windGain.gain.setTargetAtTime(speedNorm * 0.16, t, 0.15);
  }

  stopEngine() {
    if (!this.ctx || !this.started) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(0, t, 0.1);
    this.windGain.gain.setTargetAtTime(0, t, 0.1);
  }

  tone(freq, startAt, duration, type, volume) {
    if (!this.ctx || !this.started) return;
    const t = this.ctx.currentTime + startAt;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  playRingChime() {
    this.tone(880, 0, 0.35, 'sine', 0.35);
    this.tone(1318, 0.09, 0.4, 'sine', 0.3);
    this.tone(1760, 0.18, 0.5, 'sine', 0.22);
  }

  playClick() {
    this.tone(660, 0, 0.08, 'square', 0.12);
  }

  playCrashThud() {
    if (!this.ctx || !this.started) return;
    const t = this.ctx.currentTime;
    const len = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.5;
    src.connect(gain);
    gain.connect(this.master);
    src.start(t);
    this.tone(70, 0, 0.5, 'sine', 0.5);
    this.tone(45, 0.05, 0.6, 'sine', 0.5);
  }

  playLandingJingle() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => this.tone(freq, i * 0.12, 0.45, 'triangle', 0.3));
  }

  playWarning() {
    this.tone(440, 0, 0.15, 'square', 0.15);
    this.tone(440, 0.2, 0.15, 'square', 0.15);
  }
}
