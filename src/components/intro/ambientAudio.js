/*
 * METROFLOW INTELLIGENCE LAB — Offline Procedural Ambient Audio
 * Pure Web Audio API synthesis (zero remote MP3s, zero external assets).
 * Default state is strictly OFF; only initialized upon explicit user toggle.
 */

export class IntroAmbientAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.rumbleGain = null;
    this.noiseFilter = null;
    this.noiseGain = null;
    this.chimePlayed = false;
    this.brandPlayed = false;
    this.enabled = false;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0;
    this.master.connect(this.ctx.destination);

    // 1. Sub-bass subterranean ambient drone
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.value = 46;
    osc2.frequency.value = 69.3;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 140;

    this.rumbleGain = this.ctx.createGain();
    this.rumbleGain.gain.value = 0.16;

    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(this.rumbleGain);
    this.rumbleGain.connect(this.master);
    osc1.start();
    osc2.start();

    // 2. Soft filtered noise bed for train air-rush / rail ambience
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseFilter.type = 'bandpass';
    this.noiseFilter.frequency.value = 180;
    this.noiseFilter.Q.value = 0.8;

    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.value = 0.05;

    noise.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.master);
    noise.start();
  }

  setEnabled(nextEnabled) {
    this.enabled = nextEnabled;
    if (nextEnabled) {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(0.32, this.ctx.currentTime, 0.25);
    } else if (this.ctx && this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.15);
    }
  }

  /**
   * Modulates ambient sound subtly with intro timeline seconds (0..11.2s).
   */
  update(elapsedSec) {
    if (!this.enabled || !this.ctx || !this.noiseFilter || !this.noiseGain) return;
    const now = this.ctx.currentTime;

    if (elapsedSec < 3.9) {
      // Quiet tunnel build
      this.noiseFilter.frequency.setTargetAtTime(160 + elapsedSec * 40, now, 0.15);
      this.noiseGain.gain.setTargetAtTime(0.05 + elapsedSec * 0.025, now, 0.2);
    } else if (elapsedSec < 7.2) {
      // Train arrival sweep decelerating smoothly into station
      const u = (elapsedSec - 3.9) / 3.3;
      const rush = Math.sin(u * Math.PI);
      this.noiseFilter.frequency.setTargetAtTime(220 + rush * 380, now, 0.12);
      this.noiseGain.gain.setTargetAtTime(0.06 + rush * 0.2, now, 0.12);
    } else {
      // Platform calm
      this.noiseFilter.frequency.setTargetAtTime(150, now, 0.4);
      this.noiseGain.gain.setTargetAtTime(0.03, now, 0.4);
    }

    // Subtle harmonic arrival chime at platform stop (~7.2s)
    if (elapsedSec >= 7.2 && !this.chimePlayed) {
      this.chimePlayed = true;
      this.playChord([523.25, 659.25], 0.09, 1.4);
    }

    // Soft glassy electric chord on METROFLOW brand reveal (~7.8s)
    if (elapsedSec >= 7.8 && !this.brandPlayed) {
      this.brandPlayed = true;
      this.playChord([261.63, 392.0, 587.33], 0.065, 2.2);
    }
  }

  playChord(freqs, peakGain, duration) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  }

  dispose() {
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {
        // Ignore close errors during unmount
      }
      this.ctx = null;
      this.master = null;
    }
  }
}
