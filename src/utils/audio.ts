// 100% procedural Web Audio API seismic sound engine (zero external audio files).
// Generates realistic layered earthquake rumbles, brown-noise ground roar, structural rattle,
// and concrete frame flexing groans synchronized with live simulation duration & acceleration.

export interface QuakeAudioOptions {
  pgaG: number;
  freqHz: number;
  durationSec: number;
  mode: 'admin' | 'simulator';
}

interface ActiveQuakeSession {
  masterGain: GainNode;
  rumbleFilter: BiquadFilterNode;
  rattleGain: GainNode;
  groanGain: GainNode | null;
  stopTimer: number;
  nodes: AudioScheduledSourceNode[];
  basePeak: number;
  endTime: number;
  mode: 'admin' | 'simulator' | 'burst';
}

class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;
  private crackleNoiseBuffer: AudioBuffer | null = null;
  private activeQuake: ActiveQuakeSession | null = null;
  private burstSession: ActiveQuakeSession | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.brownNoiseBuffer) return this.brownNoiseBuffer;
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.032 * white) / 1.032;
      data[i] = Math.max(-1, Math.min(1, last * 4.2));
    }
    this.brownNoiseBuffer = buf;
    return buf;
  }

  private getCrackleNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.crackleNoiseBuffer) return this.crackleNoiseBuffer;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      // Sparse impulse bursts mixed with soft grit to evoke glass/masonry rattle
      const white = Math.random() * 2 - 1;
      const grit = Math.random() > 0.996 ? white * 2.2 : white * 0.25;
      data[i] = Math.max(-1, Math.min(1, grit));
    }
    this.crackleNoiseBuffer = buf;
    return buf;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureContext();
    } else {
      this.stopQuakeAudio(0.12);
      this.stopSession(this.burstSession, 0.1);
      this.burstSession = null;
    }
  }

  public playTransition(direction: 1 | -1 = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startFreq = direction === 1 ? 185 : 270;
    const endFreq = direction === 1 ? 295 : 165;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.2);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  private stopSession(session: ActiveQuakeSession | null, fadeSec = 0.3): void {
    if (!session || !this.ctx) return;
    window.clearTimeout(session.stopTimer);
    const now = this.ctx.currentTime;
    try {
      session.masterGain.gain.cancelScheduledValues(now);
      const currentVal = Math.max(0.0001, session.masterGain.gain.value);
      session.masterGain.gain.setValueAtTime(currentVal, now);
      session.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      session.nodes.forEach((n) => {
        try {
          n.stop(now + fadeSec + 0.05);
        } catch {
          // Already stopped
        }
      });
    } catch {
      // Ignore already torn down nodes
    }
  }

  /**
   * Starts a full continuous multi-layered earthquake soundscape that lasts the exact duration
   * of the simulation (Admin Building RC frame or Historical/Custom Earthquake Simulator).
   */
  public startQuakeAudio(opts: QuakeAudioOptions): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopQuakeAudio(0.15);

    const intensity = Math.max(0.08, Math.min(1, opts.pgaG / 0.85));
    const dur = Math.max(2, opts.durationSec);
    const now = ctx.currentTime;
    const nodes: AudioScheduledSourceNode[] = [];

    // Master output bus with gentle limiter curve to prevent clipping
    const masterGain = ctx.createGain();
    const basePeak = Math.min(0.42, 0.14 + intensity * 0.26);
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(basePeak * 0.65, now + 0.35);
    masterGain.gain.linearRampToValueAtTime(basePeak, now + dur * 0.36);
    masterGain.gain.exponentialRampToValueAtTime(basePeak * 0.45, now + dur * 0.78);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, now);
    compressor.knee.setValueAtTime(12, now);
    compressor.ratio.setValueAtTime(4, now);
    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    // 1) Deep brown-noise tectonic ground roar
    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = this.getBrownNoiseBuffer(ctx);
    brownSrc.loop = true;

    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.Q.setValueAtTime(2.6, now);
    rumbleFilter.frequency.setValueAtTime(68 + intensity * 85, now);
    rumbleFilter.frequency.linearRampToValueAtTime(95 + intensity * 140, now + dur * 0.4);
    rumbleFilter.frequency.linearRampToValueAtTime(55 + intensity * 60, now + dur);

    const brownGain = ctx.createGain();
    brownGain.gain.setValueAtTime(0.75 + intensity * 0.25, now);
    brownSrc.connect(rumbleFilter);
    rumbleFilter.connect(brownGain);
    brownGain.connect(masterGain);
    brownSrc.start(now);
    nodes.push(brownSrc);

    // 2) Dual detuned sub-bass oscillators for visceral ground shake feel
    const subA = ctx.createOscillator();
    const subB = ctx.createOscillator();
    subA.type = 'sine';
    subB.type = 'triangle';
    subA.frequency.setValueAtTime(30 + intensity * 8, now);
    subB.frequency.setValueAtTime(42 + intensity * 14, now);
    subB.frequency.linearRampToValueAtTime(26 + intensity * 8, now + dur);

    // LFO modulates the rumble cutoff in sync with the seismic frequency
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(Math.max(1.1, Math.min(4.8, opts.freqHz)), now);
    lfoGain.gain.setValueAtTime(18 + intensity * 38, now);
    lfo.connect(lfoGain);
    lfoGain.connect(rumbleFilter.frequency);
    lfo.start(now);
    nodes.push(lfo);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.26 + intensity * 0.24, now);
    subA.connect(subGain);
    subB.connect(subGain);
    subGain.connect(rumbleFilter);
    subA.start(now);
    subB.start(now);
    nodes.push(subA, subB);

    // 3) Structural rattle / window & debris vibration layer
    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = this.getCrackleNoiseBuffer(ctx);
    crackleSrc.loop = true;

    const rattleBand = ctx.createBiquadFilter();
    rattleBand.type = 'bandpass';
    rattleBand.frequency.setValueAtTime(260 + opts.freqHz * 75, now);
    rattleBand.Q.setValueAtTime(1.5, now);

    const rattleGain = ctx.createGain();
    rattleGain.gain.setValueAtTime(0.08 + intensity * 0.34, now);

    // Tremolo pulses the rattle to feel like rhythmic shaking
    const rattleLfo = ctx.createOscillator();
    const rattleLfoGain = ctx.createGain();
    rattleLfo.type = 'triangle';
    rattleLfo.frequency.setValueAtTime(Math.max(1.8, opts.freqHz * 2.1), now);
    rattleLfoGain.gain.setValueAtTime(0.06 + intensity * 0.14, now);
    rattleLfo.connect(rattleLfoGain);
    rattleLfoGain.connect(rattleGain.gain);
    rattleLfo.start(now);
    nodes.push(rattleLfo);

    crackleSrc.connect(rattleBand);
    rattleBand.connect(rattleGain);
    rattleGain.connect(masterGain);
    crackleSrc.start(now);
    nodes.push(crackleSrc);

    // 4) Reinforced-concrete frame groan (SIT Administration Building mode)
    let groanGain: GainNode | null = null;
    if (opts.mode === 'admin' && intensity >= 0.25) {
      const groanOsc = ctx.createOscillator();
      groanOsc.type = 'sawtooth';
      groanOsc.frequency.setValueAtTime(58 + intensity * 18, now);
      groanOsc.frequency.linearRampToValueAtTime(48 + intensity * 24, now + dur * 0.5);
      groanOsc.frequency.linearRampToValueAtTime(42, now + dur);

      const groanFilter = ctx.createBiquadFilter();
      groanFilter.type = 'bandpass';
      groanFilter.frequency.setValueAtTime(115 + intensity * 90, now);
      groanFilter.Q.setValueAtTime(5.2, now);

      groanGain = ctx.createGain();
      groanGain.gain.setValueAtTime(0.03 + intensity * 0.11, now);

      const groanLfo = ctx.createOscillator();
      const groanLfoGain = ctx.createGain();
      groanLfo.frequency.setValueAtTime(1.82, now); // Building fundamental mode f1 ≈ 1.82 Hz!
      groanLfoGain.gain.setValueAtTime(22 + intensity * 35, now);
      groanLfo.connect(groanLfoGain);
      groanLfoGain.connect(groanFilter.frequency);
      groanLfo.start(now);
      nodes.push(groanLfo);

      groanOsc.connect(groanFilter);
      groanFilter.connect(groanGain);
      groanGain.connect(masterGain);
      groanOsc.start(now);
      nodes.push(groanOsc);
    }

    const stopTimer = window.setTimeout(() => {
      if (this.activeQuake?.stopTimer === stopTimer) {
        this.activeQuake = null;
      }
    }, (dur + 0.2) * 1000);

    // Hard-stop safety at duration end
    nodes.forEach((n) => {
      try {
        n.stop(now + dur + 0.08);
      } catch {
        // Ignore
      }
    });

    this.activeQuake = {
      masterGain,
      rumbleFilter,
      rattleGain,
      groanGain,
      stopTimer,
      nodes,
      basePeak,
      endTime: now + dur,
      mode: opts.mode,
    };
  }

  /**
   * Smoothly adjusts the live earthquake rumble & concrete groan in real time
   * to match instantaneous ground acceleration telemetry.
   */
  public modulateActiveQuake(accelG: number): void {
    const q = this.activeQuake;
    const ctx = this.ctx;
    if (!q || !ctx || !this.enabled || q.mode !== 'admin') return;
    const now = ctx.currentTime;
    if (now >= q.endTime - 0.2) return;
    const norm = Math.max(0.05, Math.min(1, accelG / 0.75));
    q.rumbleFilter.frequency.setTargetAtTime(62 + norm * 165, now, 0.08);
    q.rattleGain.gain.setTargetAtTime(0.06 + norm * 0.36, now, 0.07);
    if (q.groanGain) {
      q.groanGain.gain.setTargetAtTime(0.02 + norm * 0.14, now, 0.08);
    }
  }

  public stopQuakeAudio(fadeSec = 0.35): void {
    if (!this.activeQuake) return;
    this.stopSession(this.activeQuake, fadeSec);
    this.activeQuake = null;
  }

  /**
   * Crisp shake-table rumble burst for MMI intensity tiers (Slide 8 city buildings)
   * and smaller vibration interactions.
   */
  public playShakeBurst(pgaG: number, durationSec = 1.9): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopSession(this.burstSession, 0.08);
    const intensity = Math.max(0.08, Math.min(1, pgaG / 0.5));
    const now = ctx.currentTime;
    const nodes: AudioScheduledSourceNode[] = [];

    const masterGain = ctx.createGain();
    const peak = Math.min(0.32, 0.06 + intensity * 0.24);
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(peak, now + 0.14);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    masterGain.connect(ctx.destination);

    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = this.getBrownNoiseBuffer(ctx);
    brownSrc.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(85 + intensity * 160, now);
    filter.Q.setValueAtTime(2.0, now);

    brownSrc.connect(filter);
    filter.connect(masterGain);
    brownSrc.start(now);
    brownSrc.stop(now + durationSec + 0.05);
    nodes.push(brownSrc);

    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = this.getCrackleNoiseBuffer(ctx);
    crackleSrc.loop = true;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(280 + intensity * 240, now);
    band.Q.setValueAtTime(1.8, now);

    const rattleGain = ctx.createGain();
    rattleGain.gain.setValueAtTime(0.05 + intensity * 0.28, now);

    crackleSrc.connect(band);
    band.connect(rattleGain);
    rattleGain.connect(masterGain);
    crackleSrc.start(now);
    crackleSrc.stop(now + durationSec + 0.05);
    nodes.push(crackleSrc);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(34 + intensity * 10, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + durationSec);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.28, now);
    sub.connect(subGain);
    subGain.connect(filter);
    sub.start(now);
    sub.stop(now + durationSec + 0.05);
    nodes.push(sub);

    const stopTimer = window.setTimeout(() => {
      if (this.burstSession?.stopTimer === stopTimer) {
        this.burstSession = null;
      }
    }, (durationSec + 0.1) * 1000);

    this.burstSession = {
      masterGain,
      rumbleFilter: filter,
      rattleGain,
      groanGain: null,
      stopTimer,
      nodes,
      basePeak: peak,
      endTime: now + durationSec,
      mode: 'burst',
    };
  }

  /**
   * Subtle mechanical hum / pulse when switching Gravity Filter views (Raw / Gravity / Isolated).
   */
  public playFilterPulse(mode: 'raw' | 'gravity' | 'isolated'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.55;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = mode === 'raw' ? 'triangle' : 'sine';
    const base = mode === 'raw' ? 92 : mode === 'gravity' ? 58 : 148;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(mode === 'isolated' ? 210 : base * 0.82, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }
}

export const soundEngine = new ProceduralAudio();
