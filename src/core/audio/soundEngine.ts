import type { StepPhase } from "../engine/types";

/**
 * Zero-dependency Web Audio API procedural sound synthesizer for DS-Lab.
 * Produces crisp, subtle, tactile studio tones with 0ms latency and zero asset bloat.
 */

// Soft major pentatonic frequencies (C5, D5, E5, G5, A5, C6, D6, E6)
const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

class StudioSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(next: boolean): void {
    this.enabled = next;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  /** Ultra-subtle tactile UI click (buttons, toggles, node selection). */
  public playClick(pitchMultiplier = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(640 * pitchMultiplier, now);
    osc.frequency.exponentialRampToValueAtTime(240 * pitchMultiplier, now + 0.032);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  /** Soft depth-pitched marimba tick when traversing/comparing nodes. */
  public playStepTick(depth = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const noteIndex = Math.min(Math.max(0, depth), PENTATONIC_HZ.length - 1);
    const baseHz = PENTATONIC_HZ[noteIndex];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(baseHz, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Warm harmonic chime when a node is inserted or found. */
  public playSuccess(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [523.25, 783.99]; // C5 + G5 fifth interval

    freqs.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.045;

      osc.type = "sine";
      osc.frequency.setValueAtTime(hz, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.065, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  /** Gentle amber double-pulse when AVL detects |BF| > 1. */
  public playImbalance(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [349.23, 311.13]; // F4 -> Eb4 subtle tension cue

    freqs.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.075;

      osc.type = "triangle";
      osc.frequency.setValueAtTime(hz, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }

  /** Silky pitch-glide chime when AVL rotates nodes into balance. */
  public playRotation(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(392.0, now); // G4
    osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.19); // -> E5 glide

    harmonic.type = "triangle";
    harmonic.frequency.setValueAtTime(587.33, now);
    harmonic.frequency.exponentialRampToValueAtTime(987.77, now + 0.19);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.28, now);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.28);
    harmonic.stop(now + 0.28);
  }

  /** Soft downward pluck when deleting or hitting not-found. */
  public playDelete(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.13);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** Ascending pentatonic chime wave celebrating a completed sort (Option B). */
  public playVictoryWave(barCount = 8): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const steps = Math.min(Math.max(4, barCount), PENTATONIC_HZ.length);
    const now = ctx.currentTime;

    for (let i = 0; i < steps; i++) {
      const hz = PENTATONIC_HZ[i];
      const start = now + i * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(hz, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    }
  }

  /** Maps any StepFrame phase to its semantic studio audio cue. */
  public playPhase(phase: StepPhase, depth = 0): void {
    switch (phase) {
      case "compare":
      case "traverse":
        this.playStepTick(depth);
        break;
      case "insert":
      case "found":
        this.playSuccess();
        break;
      case "imbalance":
      case "evict":
      case "extract":
        this.playImbalance();
        break;
      case "rotate-ll":
      case "rotate-rr":
      case "rotate-lr":
      case "rotate-rl":
      case "promote":
      case "swap":
        this.playRotation();
        break;
      case "delete":
      case "not-found":
        this.playDelete();
        break;
      case "idle":
      case "complete":
        break;
    }
  }
}

export const soundEngine = new StudioSoundEngine();
