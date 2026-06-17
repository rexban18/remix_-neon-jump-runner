/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  constructor() {
    // Check if localStorage has mute settings
    try {
      const saved = localStorage.getItem('tower_stack_muted');
      if (saved !== null) {
        this.isMuted = JSON.parse(saved);
      }
    } catch {
      this.isMuted = false;
    }
  }

  private init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    // Resume context if it was suspended (browser autoplay restrictions)
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private createOscillator(
    type: OscillatorType,
    freq: number,
    duration: number,
    gainValues: number[],
    gainTimes: number[]
  ) {
    this.init();
    if (!this.ctx || this.isMuted) return null;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
    const startTime = this.ctx.currentTime;

    for (let i = 0; i < gainValues.length; i++) {
      const val = gainValues[i];
      const timeOffset = gainTimes[i];
      gainNode.gain.linearRampToValueAtTime(val, startTime + timeOffset);
    }

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    return { osc, gainNode, startTime };
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    try {
      localStorage.setItem('tower_stack_muted', JSON.stringify(this.isMuted));
    } catch {}
    return this.isMuted;
  }

  getMuteState() {
    return this.isMuted;
  }

  playClick() {
    const sound = this.createOscillator('sine', 600, 0.1, [0.15, 0], [0.01, 0.08]);
    if (!sound) return;
    sound.osc.frequency.exponentialRampToValueAtTime(1000, sound.startTime + 0.05);
    sound.osc.start(sound.startTime);
    sound.osc.stop(sound.startTime + 0.1);
  }

  playStack() {
    // Standard wood/brick knock sound
    const sound = this.createOscillator('triangle', 180, 0.15, [0.4, 0], [0.01, 0.15]);
    if (!sound) return;
    sound.osc.frequency.exponentialRampToValueAtTime(80, sound.startTime + 0.12);
    sound.osc.start(sound.startTime);
    sound.osc.stop(sound.startTime + 0.15);
  }

  playAttach() {
    this.init();
    if (!this.ctx || this.isMuted) return;

    try {
      const spawnTap = (timeOffset: number, baseFreq: number, toneVolume: number, clickVolume: number) => {
        const now = this.ctx!.currentTime + timeOffset;

        // 1. Solid thump frequency sweep (Triangle wave) representing the main body impact
        const osc = this.ctx!.createOscillator();
        const gainNode = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.08);

        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(toneVolume, now + 0.005);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

        osc.connect(gainNode);
        gainNode.connect(this.ctx!.destination);

        // 2. High-frequency click snap representing structural alignment locking/latching
        const clickOsc = this.ctx!.createOscillator();
        const clickGain = this.ctx!.createGain();
        clickOsc.type = 'sine';
        clickOsc.frequency.setValueAtTime(1400, now);
        clickOsc.frequency.exponentialRampToValueAtTime(320, now + 0.035);

        clickGain.gain.setValueAtTime(0, now);
        clickGain.gain.linearRampToValueAtTime(clickVolume, now + 0.002);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

        clickOsc.connect(clickGain);
        clickGain.connect(this.ctx!.destination);

        osc.start(now);
        clickOsc.start(now);

        osc.stop(now + 0.15);
        clickOsc.stop(now + 0.05);
      };

      // Real "dab-dab" double wood/cable click snap effect with perfect physical acoustics
      // First tap: Head-on massive structural impact contact
      spawnTap(0, 135, 0.45, 0.22);

      // Second tap: Settling rebound catch (approx 65ms delay, slightly higher bounce pitch, softer dynamics)
      spawnTap(0.065, 160, 0.32, 0.13);
    } catch (e) {
      // Fallback simple stack tap if multi-audio channel fails
      this.playStack();
    }
  }

  playSlice() {
    // Slicing "swish" noise using bandpass-filtered wave or rapid sweep
    const sound = this.createOscillator('triangle', 900, 0.2, [0.3, 0], [0.02, 0.2]);
    if (!sound) return;
    sound.osc.frequency.exponentialRampToValueAtTime(300, sound.startTime + 0.18);
    sound.osc.start(sound.startTime);
    sound.osc.stop(sound.startTime + 0.2);
  }

  playCombo(combo: number) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    // Major scale progression for combos
    const baseFreqs = [
      261.63, // C4 (Combo 1)
      293.66, // D4 (Combo 2)
      329.63, // E4 (Combo 3)
      349.23, // F4 (Combo 4)
      392.00, // G4 (Combo 5)
      440.00, // A4 (Combo 6)
      493.88, // B4 (Combo 7)
      523.25, // C5 (Combo 8)
      587.33, // D5 (Combo 9)
      659.25, // E5 (Combo 10+)
    ];

    const freqIdx = Math.min(combo - 1, baseFreqs.length - 1);
    const freq = baseFreqs[freqIdx >= 0 ? freqIdx : 0] * (freqIdx >= baseFreqs.length - 1 ? 1.2 : 1.0);

    // Play a bright synth chime
    const sound = this.createOscillator('sine', freq, 0.4, [0.4, 0.15, 0], [0.02, 0.1, 0.4]);
    if (!sound) return;

    // Add a beautiful sub-harmonic for richness
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq / 2, this.ctx.currentTime);
    subGain.gain.setValueAtTime(0, this.ctx.currentTime);
    subGain.gain.linearRampToValueAtTime(0.2, sound.startTime + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.001, sound.startTime + 0.3);

    subOsc.connect(subGain);
    subGain.connect(this.ctx.destination);

    sound.osc.start(sound.startTime);
    subOsc.start(sound.startTime);

    sound.osc.stop(sound.startTime + 0.4);
    subOsc.stop(sound.startTime + 0.4);
  }

  playMiss() {
    // Soft, rapid mellow drop to indicate a miss without being harsh
    const sound = this.createOscillator('triangle', 180, 0.25, [0.25, 0], [0.03, 0.25]);
    if (!sound) return;
    sound.osc.frequency.exponentialRampToValueAtTime(90, sound.startTime + 0.22);
    sound.osc.start(sound.startTime);
    sound.osc.stop(sound.startTime + 0.25);
  }

  playGameOver() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const startTime = this.ctx.currentTime;
      
      // Beautiful, mellow descending minor chord (C4, Ab3, F3) for a clean, premium retro arcade game over feeling
      const notes = [261.63, 207.65, 174.61];
      const times = [0, 0.12, 0.24];

      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        osc.type = 'triangle'; // Smooth, cinematic triangle wave
        osc.frequency.setValueAtTime(freq, startTime + times[idx]);

        gain.gain.setValueAtTime(0, startTime + times[idx]);
        gain.gain.linearRampToValueAtTime(0.2, startTime + times[idx] + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + times[idx] + 0.4);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(startTime + times[idx]);
        osc.stop(startTime + times[idx] + 0.45);
      });
    } catch (e) {
      // Fallback simple sad descending sweep
      const soundObj = this.createOscillator('triangle', 180, 0.35, [0.25, 0], [0.03, 0.35]);
      if (soundObj) {
        soundObj.osc.frequency.linearRampToValueAtTime(70, soundObj.startTime + 0.32);
        soundObj.osc.start(soundObj.startTime);
        soundObj.osc.stop(soundObj.startTime + 0.35);
      }
    }
  }

  playNewRecord() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    // Happy retro coin/fanfare sound
    const startTime = this.ctx.currentTime;
    const freqs = [329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // E4, G4, C5, E5, G5, C6 (very happy progression!)
    const delay = 0.06;

    freqs.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime + idx * delay);

      gain.gain.setValueAtTime(0, startTime + idx * delay);
      gain.gain.linearRampToValueAtTime(0.2, startTime + idx * delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + idx * delay + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.start(startTime + idx * delay);
      osc.stop(startTime + idx * delay + 0.2);
    });
  }
}

export const sound = new AudioEngine();
