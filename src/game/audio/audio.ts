/** All sound is synthesized with the Web Audio API — no audio files. */
import type { MusicTrack, SfxName } from '../types';

interface Tone {
  f: number;
  f2?: number;
  d: number;
  v: number;
  type?: OscillatorType;
  delay?: number;
}

interface Noise {
  d: number;
  v: number;
  f: number;
  f2?: number;
  filter?: BiquadFilterType;
  delay?: number;
}

type Step = { freq: number; len: number } | null;

const NOTE_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function noteFreq(token: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(token);
  if (!m) return 0;
  const midi = NOTE_INDEX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * 2 ** ((midi - 69) / 12);
}

function parsePattern(pattern: string | undefined): Step[] {
  const tokens = (pattern ?? '').trim().split(/\s+/).filter(Boolean);
  return tokens.map((tok, i) => {
    const freq = noteFreq(tok);
    if (!freq) return null;
    let len = 1;
    while (tokens[i + len] === '-') len++;
    return { freq, len };
  });
}

const MIN_GAP: Partial<Record<SfxName, number>> = {
  hit: 0.05, crit: 0.07, kill: 0.05, gem: 0.035, coin: 0.06, shoot: 0.07, enemyShot: 0.12, burn: 0.15,
  zap: 0.08, whip: 0.07, throw: 0.08, boomerang: 0.1, dodge: 0.1, meteor: 0.08, ward: 0.1, nova: 0.1, hurt: 0.18, break: 0.08,
};

class AudioEngine {
  private ctx: AudioContext | null = null;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private noiseBuffer!: AudioBuffer;
  private sfxOn = true;
  private musicOn = true;
  private lastPlayed = new Map<SfxName, number>();
  private track: MusicTrack | null = null;
  private bass: Step[] = [];
  private lead: Step[] = [];
  private arp: Step[] = [];
  private step = 0;
  private nextTime = 0;
  private timer: number | null = null;
  private tempo = 1;

  /** Must be called from a user gesture (browser autoplay rules). */
  unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      comp.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.sfxOn ? 0.55 : 0;
      this.sfxBus.connect(comp);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? 0.38 : 0;
      this.musicBus.connect(comp);
      const len = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) void this.ctx.suspend();
        else void this.ctx.resume();
      });
    }
    if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
    if (this.track && this.timer === null) this.startScheduler();
  }

  setEnabled(music: boolean, sfx: boolean) {
    this.musicOn = music;
    this.sfxOn = sfx;
    if (this.ctx) {
      this.musicBus.gain.value = music ? 0.38 : 0;
      this.sfxBus.gain.value = sfx ? 0.55 : 0;
    }
  }

  playMusic(track: MusicTrack) {
    if (this.track === track) return;
    this.track = track;
    this.bass = parsePattern(track.bass);
    this.lead = parsePattern(track.lead);
    this.arp = parsePattern(track.arp);
    this.step = 0;
    if (this.ctx) {
      this.nextTime = this.ctx.currentTime + 0.05;
      if (this.timer === null) this.startScheduler();
    }
  }

  /** Speeds the soundtrack up (Petra Overdrive); 1 = normal. */
  setTempo(rate: number) {
    this.tempo = rate;
  }

  private startScheduler() {
    if (!this.ctx) return;
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = window.setInterval(() => this.schedule(), 30);
  }

  private schedule() {
    const ctx = this.ctx;
    const t = this.track;
    if (!ctx || !t || ctx.state !== 'running') return;
    const stepDur = 60 / (t.bpm * this.tempo) / 4;
    if (this.nextTime < ctx.currentTime - 0.2) this.nextTime = ctx.currentTime + 0.02;
    while (this.nextTime < ctx.currentTime + 0.16) {
      if (this.musicOn) this.playStep(t, this.step, this.nextTime - ctx.currentTime, stepDur);
      this.nextTime += stepDur;
      this.step++;
    }
  }

  private playStep(t: MusicTrack, step: number, delay: number, stepDur: number) {
    const bus = this.musicBus;
    const bass = this.bass.length ? this.bass[step % this.bass.length] : null;
    if (bass) this.tone({ f: bass.freq, d: bass.len * stepDur * 0.92, v: 0.26, type: t.bassWave ?? 'triangle', delay }, bus);
    const lead = this.lead.length ? this.lead[step % this.lead.length] : null;
    if (lead) this.tone({ f: lead.freq, d: lead.len * stepDur * 0.9, v: 0.075, type: t.leadWave ?? 'square', delay }, bus);
    const arp = this.arp.length ? this.arp[step % this.arp.length] : null;
    if (arp) this.tone({ f: arp.freq, d: stepDur * 0.7, v: 0.028, type: 'square', delay }, bus);
    const hit = (p?: string) => !!p && p[step % p.length] === 'x';
    if (hit(t.kick)) this.tone({ f: 132, f2: 58, d: 0.17, v: 0.42, type: 'sine', delay }, bus); // darbuka "dum"
    if (hit(t.snare)) {
      // darbuka "tek": a short skin slap with a pitched ring
      this.noise({ d: 0.05, v: 0.2, f: 3200, filter: 'bandpass', delay }, bus);
      this.tone({ f: 620, f2: 430, d: 0.05, v: 0.07, type: 'triangle', delay }, bus);
    }
    if (hit(t.hat)) this.noise({ d: 0.03, v: 0.05, f: 7000, filter: 'highpass', delay }, bus);
  }

  private tone(o: Tone, bus: GainNode) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + (o.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = o.type ?? 'square';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + o.d);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(o.v, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + o.d + 0.02);
  }

  private noise(o: Noise, bus: GainNode) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + (o.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = o.filter ?? 'lowpass';
    filter.frequency.setValueAtTime(o.f, t);
    if (o.f2) filter.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(o.v, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    src.connect(filter).connect(gain).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + o.d + 0.02);
  }

  play(name: SfxName, pitch = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxOn || ctx.state !== 'running') return;
    const gap = MIN_GAP[name] ?? 0;
    const now = ctx.currentTime;
    if (gap && now - (this.lastPlayed.get(name) ?? -1) < gap) return;
    this.lastPlayed.set(name, now);
    const bus = this.sfxBus;
    const tone = (o: Tone) => this.tone(o, bus);
    const noise = (o: Noise) => this.noise(o, bus);
    const arp = (notes: number[], step: number, d: number, v: number, type: OscillatorType = 'square') =>
      notes.forEach((f, i) => tone({ f, d, v, type, delay: i * step }));
    const semi = 2 ** (pitch / 12);

    switch (name) {
      case 'hit': noise({ d: 0.045, v: 0.12, f: 2200, filter: 'bandpass' }); break;
      case 'crit': tone({ f: 900, f2: 1500, d: 0.08, v: 0.1 }); break;
      case 'kill': tone({ f: 240, f2: 70, d: 0.09, v: 0.14, type: 'triangle' }); break;
      case 'gem': tone({ f: 620 * semi, d: 0.06, v: 0.08 }); tone({ f: 930 * semi, d: 0.08, v: 0.06, delay: 0.035 }); break;
      case 'coin': tone({ f: 988, d: 0.06, v: 0.09 }); tone({ f: 1319, d: 0.14, v: 0.09, delay: 0.06 }); break;
      case 'heal': arp([523, 659, 784, 1047], 0.05, 0.14, 0.14, 'triangle'); break;
      case 'hurt': tone({ f: 190, f2: 55, d: 0.2, v: 0.24, type: 'sawtooth' }); noise({ d: 0.12, v: 0.15, f: 700 }); break;
      case 'levelup': arp([587, 622, 740, 784, 880, 1175], 0.055, 0.16, 0.12); break;
      case 'select': tone({ f: 660, d: 0.05, v: 0.08 }); break;
      case 'confirm': arp([660, 990], 0.05, 0.09, 0.1); break;
      case 'deny': tone({ f: 150, d: 0.16, v: 0.12 }); break;
      case 'chest': arp([392, 523, 659, 784, 1047], 0.07, 0.18, 0.12); break;
      case 'reel': tone({ f: 1100 + pitch * 40, d: 0.03, v: 0.05 }); break;
      case 'fanfare':
        [[587, 0], [587, 0.11], [622, 0.22], [740, 0.33], [880, 0.5], [932, 0.62], [880, 0.72], [1175, 0.86]].forEach(([f, t]) => {
          tone({ f, d: 0.22, v: 0.12, delay: t });
          tone({ f: f / 2, d: 0.22, v: 0.16, type: 'triangle', delay: t });
        });
        break;
      case 'evolve':
        tone({ f: 110, f2: 880, d: 0.9, v: 0.16, type: 'sawtooth' });
        arp([440, 466, 587, 740, 880, 932, 1175, 1480], 0.09, 0.3, 0.11);
        noise({ d: 1.1, v: 0.12, f: 400, f2: 6000, filter: 'bandpass' });
        break;
      case 'bomb': noise({ d: 0.7, v: 0.5, f: 2500, f2: 80 }); tone({ f: 120, f2: 30, d: 0.6, v: 0.4, type: 'sine' }); break;
      case 'freeze': arp([2093, 1760, 2637, 2349], 0.07, 0.3, 0.08, 'sine'); break;
      case 'magnet': tone({ f: 250, f2: 1400, d: 0.45, v: 0.14, type: 'sine' }); break;
      case 'break': noise({ d: 0.12, v: 0.2, f: 1200 }); break;
      case 'revive': tone({ f: 200, f2: 1200, d: 0.8, v: 0.18, type: 'triangle' }); break;
      case 'whip': noise({ d: 0.1, v: 0.16, f: 3500, f2: 500, filter: 'bandpass' }); break;
      case 'shoot': tone({ f: 820, f2: 420, d: 0.06, v: 0.045 }); break;
      case 'throw': noise({ d: 0.09, v: 0.1, f: 900, filter: 'bandpass' }); break;
      case 'nova': tone({ f: 500, f2: 1500, d: 0.25, v: 0.07, type: 'sine' }); noise({ d: 0.2, v: 0.08, f: 5000, filter: 'highpass' }); break;
      case 'shatter': noise({ d: 0.35, v: 0.2, f: 3000, filter: 'highpass' }); arp([1568, 2093, 1319], 0.04, 0.12, 0.06); break;
      case 'burn': noise({ d: 0.28, v: 0.09, f: 900, f2: 300 }); break;
      case 'zap': tone({ f: 1500, f2: 180, d: 0.11, v: 0.07, type: 'sawtooth' }); noise({ d: 0.08, v: 0.12, f: 4000, filter: 'highpass' }); break;
      case 'boomerang': tone({ f: 320, f2: 640, d: 0.16, v: 0.08, type: 'triangle' }); break;
      case 'orbit': tone({ f: 440, f2: 880, d: 0.18, v: 0.07, type: 'sine' }); break;
      case 'boss':
        for (const f of [82, 87, 123]) tone({ f, d: 1.5, v: 0.14, type: 'sawtooth' });
        noise({ d: 1.4, v: 0.14, f: 300 });
        break;
      case 'warcry':
        for (const f of [146, 185, 220]) tone({ f, f2: f * 1.55, d: 0.5, v: 0.13, type: 'sawtooth' });
        noise({ d: 0.7, v: 0.32, f: 500, f2: 2400, filter: 'bandpass' });
        tone({ f: 110, f2: 45, d: 0.5, v: 0.35, type: 'sine', delay: 0.05 });
        break;
      case 'slam':
        tone({ f: 95, f2: 26, d: 0.75, v: 0.55, type: 'sine' });
        noise({ d: 0.6, v: 0.45, f: 900, f2: 90 });
        noise({ d: 0.9, v: 0.12, f: 2600, filter: 'bandpass', delay: 0.12 });
        break;
      case 'blink': tone({ f: 700 * semi, f2: 1900 * semi, d: 0.09, v: 0.1 }); noise({ d: 0.09, v: 0.14, f: 5000, filter: 'highpass' }); break;
      case 'scan':
        tone({ f: 1480, d: 0.09, v: 0.1, type: 'sine' });
        tone({ f: 1960, d: 0.5, v: 0.1, type: 'sine', delay: 0.1 });
        tone({ f: 300, f2: 1300, d: 0.55, v: 0.06, type: 'triangle' });
        break;
      case 'vortex': noise({ d: 1.5, v: 0.26, f: 380, f2: 2600, filter: 'bandpass' }); tone({ f: 180, f2: 620, d: 1.5, v: 0.08, type: 'triangle' }); break;
      case 'overdrive':
        arp([294, 311, 370, 440, 587, 622, 740, 880, 1175], 0.05, 0.3, 0.11);
        tone({ f: 73, f2: 147, d: 0.9, v: 0.3, type: 'sawtooth' });
        noise({ d: 0.9, v: 0.16, f: 700, f2: 6500, filter: 'bandpass' });
        break;
      case 'dash': noise({ d: 0.16, v: 0.2, f: 1400, f2: 4200, filter: 'bandpass' }); tone({ f: 300, f2: 720, d: 0.12, v: 0.07, type: 'triangle' }); break;
      case 'dodge': tone({ f: 880, f2: 1320, d: 0.08, v: 0.08, type: 'triangle' }); break;
      case 'ward': tone({ f: 990, d: 0.25, v: 0.09, type: 'triangle' }); tone({ f: 1485, d: 0.35, v: 0.07, type: 'sine', delay: 0.04 }); break;
      case 'meteor': tone({ f: 150, f2: 40, d: 0.32, v: 0.3, type: 'sine' }); noise({ d: 0.28, v: 0.22, f: 1100, f2: 160 }); break;
      case 'decoy': arp([740, 622, 880, 740], 0.05, 0.16, 0.06, 'sine'); break;
      case 'oasis': arp([440, 587, 740, 880, 1175], 0.08, 0.35, 0.07, 'sine'); break;
      case 'ready': tone({ f: 1175 * semi, d: 0.08, v: 0.06 }); tone({ f: 1480 * semi, d: 0.14, v: 0.06, delay: 0.07 }); break;
      case 'beam':
        tone({ f: 90, f2: 760, d: 0.85, v: 0.12, type: 'sawtooth' });
        tone({ f: 520, f2: 180, d: 1.4, v: 0.1, type: 'sawtooth', delay: 0.9 });
        noise({ d: 1.3, v: 0.1, f: 2600, filter: 'bandpass', delay: 0.9 });
        break;
      case 'enemyShot': tone({ f: 360, f2: 200, d: 0.07, v: 0.05 }); break;
      case 'death': tone({ f: 330, f2: 40, d: 1.2, v: 0.25, type: 'sawtooth' }); break;
      case 'victory':
        arp([587, 740, 880, 1175, 932, 880, 1175], 0.13, 0.35, 0.12);
        arp([294, 370, 440, 587, 466, 440, 587], 0.13, 0.35, 0.16, 'triangle');
        break;
    }
  }
}

export const audio = new AudioEngine();
