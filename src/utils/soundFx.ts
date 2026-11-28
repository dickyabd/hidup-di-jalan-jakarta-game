// Procedural Web Audio API sound effects, engine synthesizers, and multi-mode BGM
// Zero external audio files required. Activates on first user click/tap.

export type BgmContextMode = 'menu' | 'gameplay';
export type GameplayBgmTrack = 1 | 2;

// Track 1: Classic Upbeat Arcade (32 steps @ ~111 BPM)
const ARCADE_MELODY_HZ = [
  523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 659.25,
  523.25, 0, 440.0, 523.25, 587.33, 659.25, 587.33, 0,
  523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25,
  440.0, 523.25, 587.33, 659.25, 523.25, 0, 392.0, 0,
];

const ARCADE_BASS_HZ = [
  130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0,
  130.81, 0, 164.81, 0, 146.83, 0, 196.0, 0,
  130.81, 0, 196.0, 0, 174.61, 0, 164.81, 0,
  110.0, 0, 146.83, 0, 130.81, 0, 98.0, 0,
];

// Main Menu: Gran Turismo Lounge / Bossa-Jazz Fusion (64 steps @ 100 BPM)
// 4-bar ii9 -> V13 -> Imaj9 -> vi9/Valt progression in F major
const MENU_CHORD_MAP: Record<number, { notes: number[]; dur: number }> = {
  // Bar 1: Gm9
  0: { notes: [293.66, 349.23, 440.0, 466.16], dur: 0.72 },
  6: { notes: [293.66, 349.23, 440.0, 466.16], dur: 0.42 },
  10: { notes: [293.66, 349.23, 440.0, 466.16], dur: 0.56 },
  // Bar 2: C13 -> C9sus4
  16: { notes: [293.66, 329.63, 440.0, 466.16], dur: 0.68 },
  22: { notes: [293.66, 329.63, 392.0, 466.16], dur: 0.42 },
  26: { notes: [293.66, 329.63, 440.0, 466.16], dur: 0.56 },
  // Bar 3: Fmaj9
  32: { notes: [261.63, 329.63, 392.0, 440.0], dur: 0.74 },
  38: { notes: [261.63, 329.63, 392.0, 440.0], dur: 0.42 },
  42: { notes: [261.63, 329.63, 440.0, 523.25], dur: 0.54 },
  // Bar 4: Dm9 -> A7#9
  48: { notes: [261.63, 329.63, 349.23, 440.0], dur: 0.56 },
  54: { notes: [246.94, 311.13, 392.0, 466.16], dur: 0.42 },
  58: { notes: [261.63, 311.13, 392.0, 466.16], dur: 0.54 },
};

const MENU_BASS_HZ = [
  // Bar 1: Gm9 walking/bossa bass
  98.0, 0, 0, 146.83, 0, 0, 98.0, 0, 116.54, 0, 146.83, 0, 174.61, 0, 146.83, 0,
  // Bar 2: C13 bass
  130.81, 0, 0, 196.0, 0, 0, 130.81, 0, 164.81, 0, 196.0, 0, 146.83, 0, 116.54, 0,
  // Bar 3: Fmaj9 bass
  87.31, 0, 0, 130.81, 0, 0, 87.31, 0, 110.0, 0, 130.81, 0, 164.81, 0, 130.81, 0,
  // Bar 4: Dm9 -> A7 turnaround
  146.83, 0, 0, 110.0, 0, 0, 110.0, 0, 164.81, 0, 130.81, 0, 110.0, 0, 103.83, 0,
];

const MENU_LEAD_HZ = [
  // Sparse silky Rhodes jazz-fusion motif
  0, 0, 587.33, 0, 698.46, 0, 659.25, 0, 0, 587.33, 0, 0, 523.25, 0, 0, 0,
  0, 0, 523.25, 0, 587.33, 0, 659.25, 0, 0, 587.33, 0, 440.0, 0, 0, 0, 0,
  0, 0, 523.25, 0, 659.25, 0, 783.99, 0, 0, 698.46, 0, 659.25, 0, 587.33, 0, 0,
  0, 0, 587.33, 0, 523.25, 0, 466.16, 0, 440.0, 0, 0, 392.0, 0, 0, 0, 0,
];

// Track 2: High-Energy Synthwave / Fast Funk-Rock (64 steps @ 136 BPM)
// Am -> F -> G -> Em/E7 driving progression
const SYNTH_ARP_HZ = [
  // Bar 1: Am
  440.0, 523.25, 659.25, 880.0, 659.25, 523.25, 440.0, 659.25,
  440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 523.25, 659.25,
  // Bar 2: F
  349.23, 440.0, 523.25, 698.46, 523.25, 440.0, 349.23, 523.25,
  349.23, 440.0, 523.25, 698.46, 659.25, 523.25, 440.0, 523.25,
  // Bar 3: G
  392.0, 493.88, 587.33, 783.99, 587.33, 493.88, 392.0, 587.33,
  392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 587.33,
  // Bar 4: Em -> E7
  329.63, 392.0, 493.88, 659.25, 493.88, 392.0, 329.63, 493.88,
  329.63, 415.3, 493.88, 659.25, 783.99, 659.25, 587.33, 493.88,
];

const SYNTH_BASS_HZ = [
  // Punchy driving octave funk-rock / synthwave bass
  110.0, 110.0, 220.0, 110.0, 110.0, 0, 220.0, 110.0,
  110.0, 110.0, 220.0, 110.0, 130.81, 0, 146.83, 164.81,
  87.31, 87.31, 174.61, 87.31, 87.31, 0, 174.61, 87.31,
  87.31, 87.31, 174.61, 87.31, 98.0, 0, 110.0, 130.81,
  98.0, 98.0, 196.0, 98.0, 98.0, 0, 196.0, 98.0,
  98.0, 98.0, 196.0, 98.0, 110.0, 0, 123.47, 146.83,
  82.41, 82.41, 164.81, 82.41, 82.41, 0, 164.81, 82.41,
  82.41, 82.41, 164.81, 103.83, 123.47, 0, 146.83, 164.81,
];

const SYNTH_LEAD_HZ = [
  880.0, 0, 0, 0, 783.99, 0, 880.0, 0, 0, 0, 1046.5, 0, 880.0, 0, 783.99, 0,
  698.46, 0, 0, 0, 659.25, 0, 698.46, 0, 0, 0, 880.0, 0, 783.99, 0, 698.46, 0,
  783.99, 0, 0, 0, 659.25, 0, 783.99, 0, 0, 0, 987.77, 0, 880.0, 0, 783.99, 0,
  659.25, 0, 0, 783.99, 880.0, 0, 987.77, 0, 1046.5, 0, 987.77, 0, 830.61, 0, 0, 0,
];

class SoundFxEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Engine continuous hum nodes (distinct timbres for player vs other traffic)
  private playerEngineOsc: OscillatorNode | null = null;
  private playerEngineSubOsc: OscillatorNode | null = null;
  private playerEngineFilter: BiquadFilterNode | null = null;
  private playerEngineGain: GainNode | null = null;

  private trafficEngineOsc: OscillatorNode | null = null;
  private trafficEngineFilter: BiquadFilterNode | null = null;
  private trafficEngineGain: GainNode | null = null;

  // Ambulance Hi-Lo (Wee-Woo) continuous siren nodes
  private ambulanceOscA: OscillatorNode | null = null;
  private ambulanceOscB: OscillatorNode | null = null;
  private ambulanceFilter: BiquadFilterNode | null = null;
  private ambulanceGain: GainNode | null = null;
  private ambulanceSirenTimerId: number | null = null;
  private ambulanceSirenActive = false;
  private ambulanceSirenHigh = true;

  // VVIP Escort Convoy authoritative Patwal chirp loop
  private vvipTimerId: number | null = null;
  private vvipActive = false;

  // Damkar Fire Brigade wail siren + rhythmic air-horn tetot-tetot loop
  private damkarOscA: OscillatorNode | null = null;
  private damkarOscB: OscillatorNode | null = null;
  private damkarFilter: BiquadFilterNode | null = null;
  private damkarGain: GainNode | null = null;
  private damkarWailTimerId: number | null = null;
  private damkarHornTimerId: number | null = null;
  private damkarActive = false;
  private damkarWailUp = true;

  // BGM state & crossfade scheduler
  private bgmTimerId: number | null = null;
  private bgmNextNoteTime = 0;
  private bgmStep = 0;
  private bgmMode: BgmContextMode = 'menu';
  private gameplayTrack: GameplayBgmTrack = 1;
  private bgmDucked = false;
  private bgmIntense = false;
  private bgmTension = 0;
  private bgmSwitchTimerId: number | null = null;

  // Cooldowns and interaction unlock state
  private unlocked = false;
  private listenersAttached = false;
  private lastHornAt = 0;
  private lastFrustratedHornAt = 0;
  private lastTetotAt = 0;

  public enabled = true;

  private getTargetBgmGain(): number {
    if (this.bgmMode === 'menu') return 0.34;
    if (this.bgmDucked) return 0.14;
    return 0.28 + this.bgmTension * 0.045;
  }

  public initInteractionListeners() {
    if (this.listenersAttached || typeof window === 'undefined') return;
    this.listenersAttached = true;

    const handleFirstInteraction = () => {
      this.unlock();
    };

    window.addEventListener('pointerdown', handleFirstInteraction, { passive: true });
    window.addEventListener('keydown', handleFirstInteraction, { passive: true });
  }

  public unlock() {
    this.unlocked = true;
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.startBgmLoop();
  }

  public setEnabled(nextEnabled: boolean) {
    this.enabled = nextEnabled;
    if (!this.ctx || !this.masterGain) {
      if (nextEnabled && this.unlocked) {
        this.unlock();
      }
      return;
    }

    const now = this.ctx.currentTime;
    if (!nextEnabled) {
      this.masterGain.gain.setTargetAtTime(0, now, 0.03);
      if (this.playerEngineGain) {
        this.playerEngineGain.gain.setTargetAtTime(0, now, 0.03);
      }
      if (this.trafficEngineGain) {
        this.trafficEngineGain.gain.setTargetAtTime(0, now, 0.03);
      }
      this.setAmbulanceSirenActive(false);
      this.setVvipConvoyActive(false);
      this.setDamkarSirenActive(false);
      this.stopBgmLoop();
    } else {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.masterGain.gain.setTargetAtTime(1, now, 0.04);
      if (this.unlocked) {
        this.startBgmLoop();
      }
    }
  }

  public setBgmDucked(ducked: boolean) {
    this.bgmDucked = ducked;
    if (!this.ctx || !this.bgmGain || !this.enabled) return;
    this.bgmGain.gain.setTargetAtTime(
      this.getTargetBgmGain(),
      this.ctx.currentTime,
      0.08
    );
  }

  public setBgmIntense(intense: boolean) {
    if (this.bgmIntense === intense) return;
    this.bgmIntense = intense;
    if (!intense && (!this.ctx || !this.enabled || this.bgmMode !== 'gameplay')) {
      this.bgmTension = 0;
    }
    if (this.ctx && this.bgmGain && this.enabled && this.bgmMode === 'gameplay') {
      this.bgmGain.gain.setTargetAtTime(
        this.getTargetBgmGain(),
        this.ctx.currentTime,
        0.15
      );
    }
  }

  public setBgmMode(mode: BgmContextMode) {
    if (mode === this.bgmMode) return;
    if (mode === 'menu') {
      this.bgmIntense = false;
      this.bgmTension = 0;
    }
    if (!this.ctx || !this.bgmGain || !this.unlocked || !this.enabled) {
      this.bgmMode = mode;
      this.bgmStep = 0;
      return;
    }

    // Smoothly crossfade out current BGM and fade in new state
    if (this.bgmSwitchTimerId !== null) {
      window.clearTimeout(this.bgmSwitchTimerId);
      this.bgmSwitchTimerId = null;
    }
    const now = this.ctx.currentTime;
    this.bgmGain.gain.setTargetAtTime(0.001, now, 0.045);

    this.bgmSwitchTimerId = window.setTimeout(() => {
      this.bgmSwitchTimerId = null;
      this.bgmMode = mode;
      this.bgmStep = 0;
      if (this.ctx && this.bgmGain && this.enabled) {
        this.bgmNextNoteTime = this.ctx.currentTime + 0.04;
        this.bgmGain.gain.setTargetAtTime(
          this.getTargetBgmGain(),
          this.ctx.currentTime,
          0.08
        );
      }
    }, 140);
  }

  public setGameplayTrack(track: GameplayBgmTrack) {
    if (track === this.gameplayTrack) return;
    if (!this.ctx || !this.bgmGain || !this.unlocked || !this.enabled || this.bgmMode !== 'gameplay') {
      this.gameplayTrack = track;
      if (this.bgmMode === 'gameplay') this.bgmStep = 0;
      return;
    }

    if (this.bgmSwitchTimerId !== null) {
      window.clearTimeout(this.bgmSwitchTimerId);
      this.bgmSwitchTimerId = null;
    }
    const now = this.ctx.currentTime;
    this.bgmGain.gain.setTargetAtTime(0.001, now, 0.035);

    this.bgmSwitchTimerId = window.setTimeout(() => {
      this.bgmSwitchTimerId = null;
      this.gameplayTrack = track;
      this.bgmStep = 0;
      if (this.ctx && this.bgmGain && this.enabled) {
        this.bgmNextNoteTime = this.ctx.currentTime + 0.035;
        this.bgmGain.gain.setTargetAtTime(
          this.getTargetBgmGain(),
          this.ctx.currentTime,
          0.06
        );
      }
    }, 110);
  }

  public getGameplayTrack(): GameplayBgmTrack {
    return this.gameplayTrack;
  }

  public getBgmMode(): BgmContextMode {
    return this.bgmMode;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 1 : 0;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.getTargetBgmGain();
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 1.0;
      this.sfxGain.connect(this.masterGain);

      // Prebuild short white-noise buffer for crash & percussion
      const bufSize = Math.floor(this.ctx.sampleRate * 0.4);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  private getActiveContext(): AudioContext | null {
    if (!this.enabled) return null;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  private getStepDurationSec(): number {
    if (this.bgmMode === 'menu') {
      return 0.15; // 100 BPM lounge jazz-fusion (16th notes)
    }
    const tension = this.bgmTension;
    if (this.gameplayTrack === 2) {
      // Smoothly ramp from ~136 BPM (0.1103s) up to ~167 BPM (0.0895s) when Sabar <= 25%
      return 0.1103 - 0.0208 * tension;
    }
    // Smoothly ramp Track 1 from ~111 BPM (0.135s) up to ~147 BPM (0.102s) when Sabar <= 25%
    return 0.135 - 0.033 * tension;
  }

  private startBgmLoop() {
    if (!this.enabled || !this.unlocked || this.bgmTimerId !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.bgmNextNoteTime = ctx.currentTime + 0.05;
    this.bgmTimerId = window.setInterval(() => {
      if (!this.enabled || !this.ctx || !this.bgmGain) return;
      if (this.ctx.state === 'suspended') return;
      if (typeof document !== 'undefined' && document.hidden) {
        this.bgmNextNoteTime = this.ctx.currentTime + 0.08;
        return;
      }

      const targetTension = this.bgmIntense && this.bgmMode === 'gameplay' ? 1 : 0;
      this.bgmTension += (targetTension - this.bgmTension) * 0.14;
      if (Math.abs(targetTension - this.bgmTension) < 0.01) {
        this.bgmTension = targetTension;
      }

      while (this.bgmNextNoteTime < this.ctx.currentTime + 0.24) {
        const stepDur = this.getStepDurationSec();
        if (this.bgmMode === 'menu') {
          this.scheduleMenuLoungeStep(this.bgmStep % 64, this.bgmNextNoteTime, stepDur);
        } else if (this.gameplayTrack === 2) {
          this.scheduleSynthwaveStep(
            this.bgmStep % 64,
            this.bgmNextNoteTime,
            stepDur,
            this.bgmTension
          );
        } else {
          this.scheduleArcadeStep(
            this.bgmStep % ARCADE_MELODY_HZ.length,
            this.bgmNextNoteTime,
            stepDur,
            this.bgmTension
          );
        }
        this.bgmNextNoteTime += stepDur;
        this.bgmStep = (this.bgmStep + 1) % 64;
      }
    }, 65);
  }

  private stopBgmLoop() {
    if (this.bgmTimerId !== null) {
      window.clearInterval(this.bgmTimerId);
      this.bgmTimerId = null;
    }
  }

  // Main Menu: Gran Turismo Lounge / Bossa-Jazz Fusion
  private scheduleMenuLoungeStep(step: number, time: number, dur: number) {
    if (!this.ctx || !this.bgmGain) return;

    // 1. Warm Rhodes Electric Piano Chords (maj7 / 9th / 13th voicings)
    const chordHit = MENU_CHORD_MAP[step];
    if (chordHit) {
      const chordFilter = this.ctx.createBiquadFilter();
      chordFilter.type = 'lowpass';
      chordFilter.frequency.setValueAtTime(1650, time);
      chordFilter.connect(this.bgmGain);

      chordHit.notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const bodyOsc = this.ctx.createOscillator();
        const bodyGain = this.ctx.createGain();
        bodyOsc.type = idx === 0 ? 'triangle' : 'sine';
        bodyOsc.frequency.setValueAtTime(freq, time);

        bodyGain.gain.setValueAtTime(0.001, time);
        bodyGain.gain.linearRampToValueAtTime(0.032, time + 0.022);
        bodyGain.gain.exponentialRampToValueAtTime(0.001, time + chordHit.dur);

        bodyOsc.connect(bodyGain);
        bodyGain.connect(chordFilter);
        bodyOsc.start(time);
        bodyOsc.stop(time + chordHit.dur + 0.03);

        // Subtle Fender Rhodes bell-tine shimmer on upper notes
        if (idx >= 2) {
          const tineOsc = this.ctx.createOscillator();
          const tineGain = this.ctx.createGain();
          tineOsc.type = 'sine';
          tineOsc.frequency.setValueAtTime(freq * 2, time);
          tineGain.gain.setValueAtTime(0.001, time);
          tineGain.gain.linearRampToValueAtTime(0.008, time + 0.006);
          tineGain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);

          tineOsc.connect(tineGain);
          tineGain.connect(chordFilter);
          tineOsc.start(time);
          tineOsc.stop(time + 0.1);
        }
      });
    }

    // 2. Groovy walking / syncopated electric bass
    const bassFreq = MENU_BASS_HZ[step];
    if (bassFreq > 0) {
      const bass = this.ctx.createOscillator();
      const bassFilter = this.ctx.createBiquadFilter();
      const bassGain = this.ctx.createGain();

      bass.type = 'triangle';
      bass.frequency.setValueAtTime(bassFreq, time);

      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(460, time);

      bassGain.gain.setValueAtTime(0.001, time);
      bassGain.gain.linearRampToValueAtTime(0.095, time + 0.015);
      bassGain.gain.exponentialRampToValueAtTime(0.001, time + dur * 2.1);

      bass.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(this.bgmGain);
      bass.start(time);
      bass.stop(time + dur * 2.2);
    }

    // 3. Soft silky Rhodes melody motif
    const leadFreq = MENU_LEAD_HZ[step];
    if (leadFreq > 0) {
      const lead = this.ctx.createOscillator();
      const leadGain = this.ctx.createGain();
      lead.type = 'sine';
      lead.frequency.setValueAtTime(leadFreq, time);
      leadGain.gain.setValueAtTime(0.001, time);
      leadGain.gain.linearRampToValueAtTime(0.028, time + 0.018);
      leadGain.gain.exponentialRampToValueAtTime(0.001, time + dur * 1.9);

      lead.connect(leadGain);
      leadGain.connect(this.bgmGain);
      lead.start(time);
      lead.stop(time + dur * 2.0);
    }

    // 4. Light brushed hi-hat & bossa clave/rimshot percussion
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(4600, time);
      bp.Q.setValueAtTime(1.2, time);

      const nGain = this.ctx.createGain();
      const vol = step % 2 === 0 ? 0.011 : 0.0055;
      nGain.gain.setValueAtTime(vol, time);
      nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.bgmGain);
      src.start(time);
      src.stop(time + 0.05);
    }

    // Soft rimshot / bossa clave accent
    const barStep = step % 16;
    if (barStep === 3 || barStep === 6 || barStep === 10 || barStep === 12) {
      const rim = this.ctx.createOscillator();
      const rimGain = this.ctx.createGain();
      rim.type = 'triangle';
      rim.frequency.setValueAtTime(840, time);
      rim.frequency.exponentialRampToValueAtTime(520, time + 0.028);
      rimGain.gain.setValueAtTime(0.018, time);
      rimGain.gain.exponentialRampToValueAtTime(0.001, time + 0.032);
      rim.connect(rimGain);
      rimGain.connect(this.bgmGain);
      rim.start(time);
      rim.stop(time + 0.036);
    }

    // Warm soft lounge kick
    if (barStep === 0 || barStep === 6 || barStep === 8) {
      const kick = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(92, time);
      kick.frequency.exponentialRampToValueAtTime(42, time + 0.085);
      kickGain.gain.setValueAtTime(0.052, time);
      kickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.095);
      kick.connect(kickGain);
      kickGain.connect(this.bgmGain);
      kick.start(time);
      kick.stop(time + 0.1);
    }
  }

  // Gameplay Track 1: Classic Upbeat Chiptune / Arcade (+ high-tension variant when Sabar <= 25%)
  private scheduleArcadeStep(step: number, time: number, dur: number, tension = 0) {
    if (!this.ctx || !this.bgmGain) return;

    const leadFreq = ARCADE_MELODY_HZ[step];
    if (leadFreq > 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(leadFreq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2100 + tension * 1250, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.055 + tension * 0.014, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.85);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + dur * 0.9);

      // Urgent upper-octave tension stab on strong pulses
      if (tension > 0.35 && step % 2 === 0) {
        const hiOsc = this.ctx.createOscillator();
        const hiGain = this.ctx.createGain();
        hiOsc.type = 'sawtooth';
        hiOsc.frequency.setValueAtTime(leadFreq * 2, time);
        hiGain.gain.setValueAtTime(0.001, time);
        hiGain.gain.linearRampToValueAtTime(0.018 * tension, time + 0.006);
        hiGain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.65);
        hiOsc.connect(filter);
        hiOsc.connect(hiGain);
        hiGain.connect(this.bgmGain);
        hiOsc.start(time);
        hiOsc.stop(time + dur * 0.7);
      }
    }

    const baseBass = ARCADE_BASS_HZ[step];
    const drivingBass =
      baseBass > 0
        ? baseBass
        : tension > 0.3
        ? ARCADE_BASS_HZ[(step - 1 + ARCADE_BASS_HZ.length) % ARCADE_BASS_HZ.length]
        : 0;
    if (drivingBass > 0) {
      const isOffbeatDrive = baseBass === 0;
      const bass = this.ctx.createOscillator();
      const bassFilter = this.ctx.createBiquadFilter();
      const bassGain = this.ctx.createGain();
      bass.type = tension > 0.35 ? 'sawtooth' : 'triangle';
      bass.frequency.setValueAtTime(
        isOffbeatDrive ? drivingBass * 2 : drivingBass,
        time
      );

      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(420 + tension * 520, time);

      const peakGain = isOffbeatDrive ? 0.048 * tension : 0.075 + tension * 0.018;
      bassGain.gain.setValueAtTime(0.001, time);
      bassGain.gain.linearRampToValueAtTime(peakGain, time + 0.008);
      bassGain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.92);

      bass.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(this.bgmGain);
      bass.start(time);
      bass.stop(time + dur);
    }

    // Urgent driving kick & snare pulse when Sabar is low (tension > 0.25)
    if (tension > 0.25 && step % 4 === 0) {
      const kick = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(140, time);
      kick.frequency.exponentialRampToValueAtTime(44, time + 0.085);
      kGain.gain.setValueAtTime(0.095 * tension, time);
      kGain.gain.exponentialRampToValueAtTime(0.001, time + 0.095);
      kick.connect(kGain);
      kGain.connect(this.bgmGain);
      kick.start(time);
      kick.stop(time + 0.1);
    }

    if (tension > 0.35 && step % 8 === 4 && this.noiseBuffer) {
      const sSrc = this.ctx.createBufferSource();
      sSrc.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, time);
      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.052 * tension, time);
      sGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      sSrc.connect(bp);
      bp.connect(sGain);
      sGain.connect(this.bgmGain);
      sSrc.start(time);
      sSrc.stop(time + 0.09);
    }

    if ((step % 2 === 1 || tension > 0.45) && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(5500 + tension * 1000, time);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(
        step % 2 === 1 ? 0.016 + tension * 0.01 : 0.01 * tension,
        time
      );
      nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.035);

      src.connect(hp);
      hp.connect(nGain);
      nGain.connect(this.bgmGain);
      src.start(time);
      src.stop(time + 0.04);
    }
  }

  // Gameplay Track 2: High-Energy Synthwave / Fast Funk-Rock (+ intense Sabar <= 25% variant)
  private scheduleSynthwaveStep(step: number, time: number, dur: number, tension = 0) {
    if (!this.ctx || !this.bgmGain) return;
    const barStep = step % 16;

    // 1. Driving 16th-note arpeggiated synth with sweeping resonant filter
    const arpFreq = SYNTH_ARP_HZ[step];
    if (arpFreq > 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(arpFreq, time);

      const sweepFreq = 1150 + tension * 780 + (barStep / 16) * 1650;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(sweepFreq, time);
      filter.Q.setValueAtTime(3.0 + tension * 2.4, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.038 + tension * 0.01, time + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.88);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + dur * 0.92);
    }

    // 2. Punchy funk-rock / synthwave octave bassline (fills rest gaps when intense)
    const rawBass = SYNTH_BASS_HZ[step];
    const bassFreq =
      rawBass > 0
        ? rawBass
        : tension > 0.3
        ? SYNTH_BASS_HZ[(step - 1 + SYNTH_BASS_HZ.length) % SYNTH_BASS_HZ.length] * 2
        : 0;
    if (bassFreq > 0) {
      const bassOsc = this.ctx.createOscillator();
      const subOsc = this.ctx.createOscillator();
      const bassFilter = this.ctx.createBiquadFilter();
      const bassGain = this.ctx.createGain();

      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(bassFreq, time);
      subOsc.type = 'square';
      subOsc.frequency.setValueAtTime(bassFreq * 0.5, time);

      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(820 + tension * 360, time);
      bassFilter.frequency.exponentialRampToValueAtTime(220 + tension * 80, time + dur * 0.85);

      const bPeak = rawBass === 0 ? 0.056 * tension : 0.075 + tension * 0.014;
      bassGain.gain.setValueAtTime(0.001, time);
      bassGain.gain.linearRampToValueAtTime(bPeak, time + 0.008);
      bassGain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.92);

      bassOsc.connect(bassFilter);
      subOsc.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(this.bgmGain);
      bassOsc.start(time);
      subOsc.start(time);
      bassOsc.stop(time + dur * 0.95);
      subOsc.stop(time + dur * 0.95);
    }

    // 3. Energetic synth-brass / funk-rock lead riff accents + high-tension urgency pulse
    const leadFreq = SYNTH_LEAD_HZ[step];
    if (leadFreq > 0) {
      const lOsc1 = this.ctx.createOscillator();
      const lOsc2 = this.ctx.createOscillator();
      const lFilter = this.ctx.createBiquadFilter();
      const lGain = this.ctx.createGain();

      lOsc1.type = 'sawtooth';
      lOsc2.type = 'square';
      lOsc1.frequency.setValueAtTime(leadFreq, time);
      lOsc2.frequency.setValueAtTime(leadFreq * 1.004, time); // subtle chorus width

      lFilter.type = 'lowpass';
      lFilter.frequency.setValueAtTime(2800 + tension * 900, time);

      lGain.gain.setValueAtTime(0.001, time);
      lGain.gain.linearRampToValueAtTime(0.036 + tension * 0.012, time + 0.01);
      lGain.gain.exponentialRampToValueAtTime(0.001, time + dur * 1.7);

      lOsc1.connect(lFilter);
      lOsc2.connect(lFilter);
      lFilter.connect(lGain);
      lGain.connect(this.bgmGain);
      lOsc1.start(time);
      lOsc2.start(time);
      lOsc1.stop(time + dur * 1.8);
      lOsc2.stop(time + dur * 1.8);
    }

    // Urgent high-tension octave pulse on downbeats when Sabar <= 25%
    if (tension > 0.4 && (barStep === 0 || barStep === 6 || barStep === 12) && arpFreq > 0) {
      const pOsc = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      pOsc.type = 'square';
      pOsc.frequency.setValueAtTime(arpFreq * 2, time);
      pGain.gain.setValueAtTime(0.001, time);
      pGain.gain.linearRampToValueAtTime(0.022 * tension, time + 0.006);
      pGain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.75);
      pOsc.connect(pGain);
      pGain.connect(this.bgmGain);
      pOsc.start(time);
      pOsc.stop(time + dur * 0.8);
    }

    // 4. Driving Drum Beat (Kick + Snare + Energetic Hats, intensified on low Sabar)
    const kickHit =
      barStep % 4 === 0 ||
      barStep === 10 ||
      barStep === 14 ||
      (tension > 0.35 && (barStep === 6 || barStep === 15));
    if (kickHit) {
      const kick = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(145 + tension * 15, time);
      kick.frequency.exponentialRampToValueAtTime(42, time + 0.095);
      kGain.gain.setValueAtTime(0.125 + tension * 0.025, time);
      kGain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
      kick.connect(kGain);
      kGain.connect(this.bgmGain);
      kick.start(time);
      kick.stop(time + 0.12);
    }

    const mainSnare = barStep === 4 || barStep === 12;
    const ghostSnare = tension > 0.45 && (barStep === 10 || barStep === 14);
    if ((mainSnare || ghostSnare) && this.noiseBuffer) {
      const sMult = mainSnare ? 1 : 0.48 * tension;
      // Snare body
      const sOsc = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sOsc.type = 'triangle';
      sOsc.frequency.setValueAtTime(200, time);
      sOsc.frequency.exponentialRampToValueAtTime(110, time + 0.075);
      sGain.gain.setValueAtTime(0.065 * sMult, time);
      sGain.gain.exponentialRampToValueAtTime(0.001, time + 0.085);
      sOsc.connect(sGain);
      sGain.connect(this.bgmGain);
      sOsc.start(time);
      sOsc.stop(time + 0.09);

      // Snare noise snap
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2100 + tension * 400, time);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.075 * sMult, time);
      nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
      nSrc.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.bgmGain);
      nSrc.start(time);
      nSrc.stop(time + 0.11);
    }

    if (this.noiseBuffer) {
      const hSrc = this.ctx.createBufferSource();
      hSrc.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6600, time);
      const hGain = this.ctx.createGain();
      const isOpenHat = barStep % 4 === 2;
      hGain.gain.setValueAtTime(
        (isOpenHat ? 0.025 : 0.011) * (1 + tension * 0.45),
        time
      );
      hGain.gain.exponentialRampToValueAtTime(0.001, time + (isOpenHat ? 0.065 : 0.025));
      hSrc.connect(hp);
      hp.connect(hGain);
      hGain.connect(this.bgmGain);
      hSrc.start(time);
      hSrc.stop(time + (isOpenHat ? 0.07 : 0.03));
    }
  }

  private ensureEngineNodes() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return null;

    if (!this.playerEngineOsc) {
      // Player car engine: warm, crisp cabin purr (triangle + octave sub)
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.value = 54;
      subOsc.type = 'sine';
      subOsc.frequency.value = 108;

      filter.type = 'lowpass';
      filter.frequency.value = 240;

      gain.gain.value = 0;

      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start();
      subOsc.start();

      this.playerEngineOsc = osc;
      this.playerEngineSubOsc = subOsc;
      this.playerEngineFilter = filter;
      this.playerEngineGain = gain;
    }

    if (!this.trafficEngineOsc) {
      // Other traffic vehicles: distinct deeper/throatier diesel-MPV bandpass rumble
      const tOsc = ctx.createOscillator();
      const tFilter = ctx.createBiquadFilter();
      const tGain = ctx.createGain();

      tOsc.type = 'sawtooth';
      tOsc.frequency.value = 84;

      tFilter.type = 'bandpass';
      tFilter.frequency.value = 185;
      tFilter.Q.value = 2.2;

      tGain.gain.value = 0;

      tOsc.connect(tFilter);
      tFilter.connect(tGain);
      tGain.connect(this.sfxGain);

      tOsc.start();

      this.trafficEngineOsc = tOsc;
      this.trafficEngineFilter = tFilter;
      this.trafficEngineGain = tGain;
    }

    return ctx;
  }

  public updateEngineAudio(
    isPlaying: boolean,
    playerSpeedKmh: number,
    nearestBotDistPx: number,
    nearestBotSpeedKmh: number
  ) {
    if (!this.enabled || !this.unlocked || !isPlaying) {
      if (this.ctx && this.playerEngineGain && this.trafficEngineGain) {
        const now = this.ctx.currentTime;
        this.playerEngineGain.gain.setTargetAtTime(0, now, 0.05);
        this.trafficEngineGain.gain.setTargetAtTime(0, now, 0.05);
      }
      return;
    }

    const ctx = this.ensureEngineNodes();
    if (
      !ctx ||
      !this.playerEngineOsc ||
      !this.playerEngineSubOsc ||
      !this.playerEngineFilter ||
      !this.playerEngineGain ||
      !this.trafficEngineOsc ||
      !this.trafficEngineFilter ||
      !this.trafficEngineGain
    ) {
      return;
    }

    const now = ctx.currentTime;
    const clampedPlayerSpd = Math.max(0, Math.min(180, playerSpeedKmh));
    const playerFreq = 46 + (clampedPlayerSpd / 140) * 70;
    const playerVol = clampedPlayerSpd <= 2 ? 0.012 : 0.016 + (clampedPlayerSpd / 140) * 0.016;

    this.playerEngineOsc.frequency.setTargetAtTime(playerFreq, now, 0.06);
    this.playerEngineSubOsc.frequency.setTargetAtTime(playerFreq * 2, now, 0.06);
    this.playerEngineFilter.frequency.setTargetAtTime(
      180 + (clampedPlayerSpd / 140) * 200,
      now,
      0.08
    );
    this.playerEngineGain.gain.setTargetAtTime(playerVol, now, 0.07);

    // Passing traffic engine hum (distinct timbre & proximity swell)
    const maxHearDist = 175;
    const proximity =
      nearestBotDistPx < maxHearDist ? 1 - nearestBotDistPx / maxHearDist : 0;
    const botAbsSpd = Math.min(180, Math.abs(nearestBotSpeedKmh));
    const trafficFreq = 72 + (botAbsSpd / 160) * 68;
    const trafficVol = proximity > 0 ? 0.008 + proximity * 0.026 : 0;

    this.trafficEngineOsc.frequency.setTargetAtTime(trafficFreq, now, 0.06);
    this.trafficEngineFilter.frequency.setTargetAtTime(160 + botAbsSpd * 1.1, now, 0.08);
    this.trafficEngineGain.gain.setTargetAtTime(trafficVol, now, 0.06);
  }

  // Crisp retro/voxel hop sound for lane switches & action moves
  public playLaneShift() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.setValueAtTime(510, now + 0.025);
    osc.frequency.setValueAtTime(640, now + 0.05);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playNearMiss(combo: number) {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 460 + Math.min(combo, 6) * 75;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.4, now + 0.12);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playCoin() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1174.66, now + 0.045);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, now);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  // Celebratory chime for distance/score milestones
  public playMilestoneChime() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  // Car horn honks (player & traffic shout-outs)
  public playHorn(variant: 'player' | 'bot' = 'player') {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHornAt < 340) return;
    this.lastHornAt = nowMs;

    const now = ctx.currentTime;
    const freqs = variant === 'player' ? [340, 428] : [392, 494];
    freqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);

      gain.gain.setValueAtTime(0.045, now);
      gain.gain.setValueAtTime(0.045, now + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.2);
    });
  }

  // Frustrated multi-blast angry horn honk when Sabar hits 0% (OUT OF CONTROL)
  public playFrustratedHorn() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const nowMs = performance.now();
    if (nowMs - this.lastFrustratedHornAt < 950) return;
    this.lastFrustratedHornAt = nowMs;

    const now = ctx.currentTime;
    const blasts = [
      { offset: 0.0, dur: 0.11 },
      { offset: 0.14, dur: 0.11 },
      { offset: 0.28, dur: 0.28 },
    ];
    const freqs = [311.13, 392.0, 315.5];

    blasts.forEach(({ offset, dur }) => {
      freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const t0 = now + offset;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t0);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1750, t0);

        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.058, t0 + 0.012);
        gain.gain.setValueAtTime(0.058, t0 + dur - 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      });
    });
  }

  // Iconic "tetot-tetot" horn blast for Supir Gila
  public playSupirGilaTetot() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTetotAt < 450) return;
    this.lastTetotAt = nowMs;

    const now = ctx.currentTime;
    const blasts = [
      { offset: 0.0, dur: 0.095, f1: 622.25, f2: 783.99 },
      { offset: 0.125, dur: 0.145, f1: 466.16, f2: 587.33 },
      { offset: 0.32, dur: 0.095, f1: 622.25, f2: 783.99 },
      { offset: 0.445, dur: 0.18, f1: 466.16, f2: 587.33 },
    ];

    blasts.forEach(({ offset, dur, f1, f2 }) => {
      [f1, f2].forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + offset);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150, now + offset);
        filter.Q.setValueAtTime(1.4, now + offset);

        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.07, now + offset + 0.012);
        gain.gain.setValueAtTime(0.07, now + offset + dur - 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.01);
      });
    });
  }

  public playPowerUp() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.22);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Brief Indonesian Patwal police siren / dual-chirp SFX on activation
  public playPatwalSiren() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const chirps = [
      { offset: 0.0, startHz: 680, peakHz: 1180, endHz: 760, dur: 0.22 },
      { offset: 0.24, startHz: 740, peakHz: 1260, endHz: 820, dur: 0.24 },
      { offset: 0.5, startHz: 840, peakHz: 1340, endHz: 640, dur: 0.18 },
    ];

    chirps.forEach(({ offset, startHz, peakHz, endHz, dur }) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      const t0 = now + offset;
      osc.frequency.setValueAtTime(startHz, t0);
      osc.frequency.exponentialRampToValueAtTime(peakHz, t0 + dur * 0.48);
      osc.frequency.exponentialRampToValueAtTime(endHz, t0 + dur);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1350, t0);
      filter.Q.setValueAtTime(1.6, t0);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.085, t0 + 0.025);
      gain.gain.setValueAtTime(0.085, t0 + dur * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }

  private ensureAmbulanceNodes(): AudioContext | null {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return null;

    if (!this.ambulanceOscA || !this.ambulanceOscB || !this.ambulanceGain) {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const mixB = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      oscA.type = 'triangle';
      oscA.frequency.value = 784;
      oscB.type = 'sawtooth';
      oscB.frequency.value = 784;
      mixB.gain.value = 0.28;

      filter.type = 'lowpass';
      filter.frequency.value = 1950;
      filter.Q.value = 1.2;

      gain.gain.value = 0;

      oscA.connect(filter);
      oscB.connect(mixB);
      mixB.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      oscA.start();
      oscB.start();

      this.ambulanceOscA = oscA;
      this.ambulanceOscB = oscB;
      this.ambulanceFilter = filter;
      this.ambulanceGain = gain;
    }

    return ctx;
  }

  // Two-tone Hi-Lo ("Wee-Woo") ambulance siren loop while active on screen
  public setAmbulanceSirenActive(active: boolean) {
    if (!active || !this.enabled || !this.unlocked) {
      if (this.ambulanceSirenTimerId !== null) {
        window.clearInterval(this.ambulanceSirenTimerId);
        this.ambulanceSirenTimerId = null;
      }
      this.ambulanceSirenActive = false;
      if (this.ctx && this.ambulanceGain) {
        this.ambulanceGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      }
      return;
    }

    if (this.ambulanceSirenActive && this.ambulanceSirenTimerId !== null) {
      return;
    }

    const ctx = this.ensureAmbulanceNodes();
    if (!ctx || !this.ambulanceOscA || !this.ambulanceOscB || !this.ambulanceGain) {
      return;
    }

    this.ambulanceSirenActive = true;
    this.ambulanceSirenHigh = true;

    const applyTone = () => {
      if (
        !this.ambulanceSirenActive ||
        !this.enabled ||
        !this.ctx ||
        !this.ambulanceOscA ||
        !this.ambulanceOscB ||
        !this.ambulanceGain
      ) {
        return;
      }
      const now = this.ctx.currentTime;
      const targetHz = this.ambulanceSirenHigh ? 784 : 587.33; // Classic European/ID Hi-Lo Wee-Woo
      this.ambulanceOscA.frequency.setTargetAtTime(targetHz, now, 0.016);
      this.ambulanceOscB.frequency.setTargetAtTime(targetHz, now, 0.016);
      this.ambulanceGain.gain.setTargetAtTime(0.052, now, 0.035);
      this.ambulanceSirenHigh = !this.ambulanceSirenHigh;
    };

    applyTone();
    this.ambulanceSirenTimerId = window.setInterval(applyTone, 420);
  }

  // Short authoritative Patwal siren/horn chirp for VVIP Escort Convoy
  public playVvipPatwalChirp() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const pulses = [
      { offset: 0.0, fStart: 640, fPeak: 1120, fEnd: 740, dur: 0.14 },
      { offset: 0.18, fStart: 720, fPeak: 1240, fEnd: 680, dur: 0.17 },
    ];
    pulses.forEach(({ offset, fStart, fPeak, fEnd, dur }) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const t0 = now + offset;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(fStart, t0);
      osc.frequency.exponentialRampToValueAtTime(fPeak, t0 + dur * 0.45);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, t0);
      filter.Q.setValueAtTime(1.5, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.068, t0 + 0.015);
      gain.gain.setValueAtTime(0.068, t0 + dur * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }

  public setVvipConvoyActive(active: boolean) {
    if (!active || !this.enabled || !this.unlocked) {
      if (this.vvipTimerId !== null) {
        window.clearInterval(this.vvipTimerId);
        this.vvipTimerId = null;
      }
      this.vvipActive = false;
      return;
    }
    if (this.vvipActive && this.vvipTimerId !== null) return;
    this.vvipActive = true;
    this.playVvipPatwalChirp();
    this.vvipTimerId = window.setInterval(() => {
      if (!this.vvipActive || !this.enabled) return;
      this.playVvipPatwalChirp();
    }, 1350);
  }

  private ensureDamkarNodes(): AudioContext | null {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return null;

    if (!this.damkarOscA || !this.damkarOscB || !this.damkarGain) {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const mixB = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      oscA.type = 'sawtooth';
      oscA.frequency.value = 480;
      oscB.type = 'triangle';
      oscB.frequency.value = 480;
      mixB.gain.value = 0.55;

      filter.type = 'lowpass';
      filter.frequency.value = 2100;
      filter.Q.value = 1.4;

      gain.gain.value = 0;

      oscA.connect(filter);
      oscB.connect(mixB);
      mixB.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      oscA.start();
      oscB.start();

      this.damkarOscA = oscA;
      this.damkarOscB = oscB;
      this.damkarFilter = filter;
      this.damkarGain = gain;
    }

    return ctx;
  }

  public playDamkarAirHornTetot() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const bursts = [
      { offset: 0.0, dur: 0.14 },
      { offset: 0.2, dur: 0.26 },
    ];
    const chordHz = [220.0, 277.18, 329.63];

    bursts.forEach(({ offset, dur }) => {
      chordHz.forEach((hz) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const t0 = now + offset;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(hz, t0);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.036, t0 + 0.015);
        gain.gain.setValueAtTime(0.036, t0 + dur - 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      });
    });
  }

  // Urgent Fire Engine wail siren mixed with rhythmic air-horn tetot-tetot blasts
  public setDamkarSirenActive(active: boolean) {
    if (!active || !this.enabled || !this.unlocked) {
      if (this.damkarWailTimerId !== null) {
        window.clearInterval(this.damkarWailTimerId);
        this.damkarWailTimerId = null;
      }
      if (this.damkarHornTimerId !== null) {
        window.clearInterval(this.damkarHornTimerId);
        this.damkarHornTimerId = null;
      }
      this.damkarActive = false;
      if (this.ctx && this.damkarGain) {
        this.damkarGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      }
      return;
    }

    if (this.damkarActive && this.damkarWailTimerId !== null) {
      return;
    }

    const ctx = this.ensureDamkarNodes();
    if (!ctx || !this.damkarOscA || !this.damkarOscB || !this.damkarGain) {
      return;
    }

    this.damkarActive = true;
    this.damkarWailUp = true;

    const triggerWailSweep = () => {
      if (
        !this.damkarActive ||
        !this.enabled ||
        !this.ctx ||
        !this.damkarOscA ||
        !this.damkarOscB ||
        !this.damkarGain
      ) {
        return;
      }
      const now = this.ctx.currentTime;
      const targetHz = this.damkarWailUp ? 920 : 460;
      this.damkarOscA.frequency.setTargetAtTime(targetHz, now, 0.24);
      this.damkarOscB.frequency.setTargetAtTime(targetHz * 1.004, now, 0.24);
      this.damkarGain.gain.setTargetAtTime(0.044, now, 0.04);
      this.damkarWailUp = !this.damkarWailUp;
    };

    triggerWailSweep();
    this.playDamkarAirHornTetot();
    this.damkarWailTimerId = window.setInterval(triggerWailSweep, 720);
    this.damkarHornTimerId = window.setInterval(() => {
      if (!this.damkarActive || !this.enabled) return;
      this.playDamkarAirHornTetot();
    }, 1680);
  }

  public playCrash() {
    const ctx = this.getActiveContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.32);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.35);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, now);
      lp.frequency.exponentialRampToValueAtTime(220, now + 0.26);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.14, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      src.connect(lp);
      lp.connect(nGain);
      nGain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.3);
    }
  }
}

export const soundFx = new SoundFxEngine();
