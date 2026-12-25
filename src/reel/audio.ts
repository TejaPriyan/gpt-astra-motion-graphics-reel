import { BOUNDARY_TIMES, TOTAL } from './scenes';

/** Procedural 120 BPM soundtrack + whoosh/impact SFX, scheduled on the WebAudio clock. */
export class ReelAudio {
  ctx: AudioContext;
  speaker: GainNode;
  dest: MediaStreamAudioDestinationNode;
  private master: GainNode;
  private noise: AudioBuffer;
  startAt = 0;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const comp = this.ctx.createDynamicsCompressor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.8;
    this.speaker = this.ctx.createGain();
    this.dest = this.ctx.createMediaStreamDestination();
    this.master.connect(comp);
    comp.connect(this.speaker);
    this.speaker.connect(this.ctx.destination);
    comp.connect(this.dest);

    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  private env(g: GainNode, t: number, peak: number, dur: number, attack = 0.005) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  private kick(t: number) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(170, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    this.env(g, t, 1.0, 0.38);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.4);
  }

  private noiseHit(t: number, type: BiquadFilterType, freq: number, peak: number, dur: number, q = 1) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    this.env(g, t, peak, dur, 0.002);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }

  private tone(t: number, freq: number, dur: number, type: OscillatorType, peak: number, cutoff: number) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    const g = this.ctx.createGain();
    this.env(g, t, peak, dur, 0.01);
    o.connect(f).connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private whoosh(t: number, dur: number) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(250, t);
    f.frequency.exponentialRampToValueAtTime(6000, t + dur * 0.55);
    f.frequency.exponentialRampToValueAtTime(500, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.7, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, 0);
    s.stop(t + dur + 0.05);
  }

  private boom(t: number) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(30, t + 0.5);
    this.env(g, t, 1.0, 0.6);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.65);
  }

  start() {
    const c = this.ctx;
    if (c.state === 'suspended') c.resume();
    const t0 = c.currentTime + 0.2;
    this.startAt = t0;
    const beat = 0.5;
    const bars = Math.ceil(TOTAL / (beat * 4));

    const bass = [55, 43.65, 65.41, 49];
    const chords = [
      [220, 261.63, 329.63],
      [174.61, 220, 261.63],
      [261.63, 329.63, 392],
      [196, 246.94, 293.66],
    ];
    const pattern = [0, 1, 2, 1, 0, 2, 1, 2];

    for (let b = 0; b < bars; b++) {
      const bt = t0 + b * beat * 4;
      const ch = b % 4;
      for (let k = 0; k < 4; k++) {
        const t = bt + k * beat;
        this.kick(t);
        this.noiseHit(t + beat / 2, 'highpass', 7500, 0.18, 0.05);
        if (k % 2 === 1) this.noiseHit(t, 'bandpass', 1900, 0.5, 0.16, 0.8);
        // off-beat bass
        this.tone(t + beat / 2, bass[ch], beat * 0.45, 'sawtooth', 0.28, 380);
      }
      for (let e = 0; e < 8; e++) {
        const t = bt + e * (beat / 2);
        this.tone(t, chords[ch][pattern[e]] * (e % 4 === 3 ? 2 : 1), 0.2, 'square', 0.05, 2600);
      }
    }

    BOUNDARY_TIMES.forEach((bt) => {
      const t = t0 + bt;
      if (bt > 0) this.whoosh(Math.max(t0, t - 0.4), 0.5);
      if (bt < TOTAL) this.boom(t);
    });

    // gentle fade at end
    this.master.gain.setValueAtTime(0.8, t0 + TOTAL - 0.25);
    this.master.gain.linearRampToValueAtTime(0.0001, t0 + TOTAL);
  }

  get time() {
    return this.ctx.currentTime - this.startAt;
  }

  close() {
    try {
      this.ctx.close();
    } catch {
      /* ignore */
    }
  }
}
