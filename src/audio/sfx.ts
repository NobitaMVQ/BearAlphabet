import { TUNING } from '../config';

/** All sound effects are synthesised with Web Audio: no files, no downloads, quiet by design. */
class Sfx {
  ctx?: AudioContext;
  private master?: GainNode;
  private noise?: AudioBuffer;
  private water?: { gain: GainNode; source: AudioBufferSourceNode };
  private sirenTimer?: number;

  /** Must be called from a tap: browsers keep audio locked until then. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = TUNING.volume;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume();
  }

  get output(): AudioNode | undefined {
    return this.master;
  }

  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    void this.ctx?.resume();
  }

  private tone(freq: number, start: number, length: number, type: OscillatorType, peak: number): void {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(this.master);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  /** Two-tone siren for a while, then it stops by itself. */
  siren(seconds: number): void {
    if (!this.ctx || !this.master) return;
    this.stopSiren();
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    gain.gain.value = 0.0001;
    osc.connect(gain).connect(this.master);
    const t0 = ctx.currentTime;
    for (let t = 0; t < seconds; t += 0.9) {
      osc.frequency.setValueAtTime(660, t0 + t);
      osc.frequency.setValueAtTime(880, t0 + t + 0.45);
    }
    gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.1);
    gain.gain.setValueAtTime(0.18, t0 + seconds - 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
    this.sirenTimer = window.setTimeout(() => osc.disconnect(), seconds * 1000 + 200);
  }

  stopSiren(): void {
    if (this.sirenTimer) window.clearTimeout(this.sirenTimer);
  }

  /** Friendly "tuut-tuut" when the truck stops. */
  horn(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone(330, t, 0.22, 'sawtooth', 0.12);
    this.tone(330, t + 0.3, 0.3, 'sawtooth', 0.12);
  }

  /** Looping hiss while water sprays. */
  waterOn(): void {
    if (!this.ctx || !this.master || !this.noise || this.water) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2200;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.exponentialRampToValueAtTime(0.22, this.ctx.currentTime + 0.08);
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    this.water = { gain, source };
  }

  waterOff(): void {
    if (!this.ctx || !this.water) return;
    const { gain, source } = this.water;
    this.water = undefined;
    gain.gain.cancelScheduledValues(this.ctx.currentTime);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.12);
    source.stop(this.ctx.currentTime + 0.15);
  }

  /** A flame went out. Each one is a higher note of a pentatonic scale, so putting out a letter plays a tune. */
  pop(step: number): void {
    if (!this.ctx) return;
    const scale = [0, 2, 4, 7, 9];
    const semitones = scale[step % 5] + 12 * Math.floor(step / 5 % 2);
    const freq = 523.25 * Math.pow(2, semitones / 12);
    const t = this.ctx.currentTime;
    this.tone(freq, t, 0.28, 'sine', 0.2);
    this.tone(freq * 2, t, 0.12, 'triangle', 0.06);
  }

  /** A star is earned: a higher, longer sparkle than the normal cheer. */
  star(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [783.99, 987.77, 1174.66, 1567.98, 1975.53].forEach((f, i) => this.tone(f, t + i * 0.09, 0.5, 'triangle', 0.16));
  }

  cheer(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, t + i * 0.11, 0.4, 'triangle', 0.18));
  }
}

export const sfx = new Sfx();
