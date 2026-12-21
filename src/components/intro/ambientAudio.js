/*
 * METROFLOW INTELLIGENCE LAB — Offline Procedural Ambient Audio
 * Pure Web Audio API synthesis (zero remote MP3s, zero external assets).
 * Default state is strictly OFF; only initialized upon explicit user toggle.
 */

const MASTER_ON_GAIN = 0.78;
const MOD_INTERVAL_SEC = 0.05;

export class IntroAmbientAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.rumbleGain = null;
    this.noiseFilter = null;
    this.noiseGain = null;
    this.chimePlayed = false;
    this.brandPlayed = false;
    this.enabled = false;
    this.lastElapsed = 0;
    this.lastModTime = -1;
  }

  init() {
    if (this.ctx && this.ctx.state !== 'closed') return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      this.ctx = new AudioCtx();
    } catch (err) {
      console.warn('IntroAmbientAudio: failed to create AudioContext.', err);
      this.ctx = null;
      return false;
    }

    // Master output with gentle limiter so layered chimes/drone never clip
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -8;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.01;
    this.compressor.release.value = 0.2;
    this.compressor.connect(this.ctx.destination);

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0;
    this.master.connect(this.compressor);

    // 1. Subterranean ambient drone with mid-bass harmonics audible on laptop speakers
    const oscSub = this.ctx.createOscillator();
    const oscBody = this.ctx.createOscillator();
    const oscFifth = this.ctx.createOscillator();
    oscSub.type = 'sine';
    oscBody.type = 'triangle';
    oscFifth.type = 'sine';
    oscSub.frequency.value = 55; // A1 sub-bass foundation
    oscBody.frequency.value = 110; // A2 audible warm body
    oscFifth.frequency.value = 164.81; // E3 subtle harmonic sheen

    const oscSubGain = this.ctx.createGain();
    const oscBodyGain = this.ctx.createGain();
    const oscFifthGain = this.ctx.createGain();
    oscSubGain.gain.value = 0.42;
    oscBodyGain.gain.value = 0.34;
    oscFifthGain.gain.value = 0.14;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.Q.value = 0.7;

    this.rumbleGain = this.ctx.createGain();
    this.rumbleGain.gain.value = 0.32;

    oscSub.connect(oscSubGain);
    oscBody.connect(oscBodyGain);
    oscFifth.connect(oscFifthGain);
    oscSubGain.connect(lp);
    oscBodyGain.connect(lp);
    oscFifthGain.connect(lp);
    lp.connect(this.rumbleGain);
    this.rumbleGain.connect(this.master);
    oscSub.start();
    oscBody.start();
    oscFifth.start();

    // 2. Normalized filtered noise bed for train air-rush / rail ambience
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    let peak = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.08 * white) / 1.08;
      data[i] = lastOut;
      const abs = Math.abs(lastOut);
      if (abs > peak) peak = abs;
    }
    const norm = peak > 0 ? 0.85 / peak : 1;
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] *= norm;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseFilter.type = 'bandpass';
    this.noiseFilter.frequency.value = 280;
    this.noiseFilter.Q.value = 0.65;

    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.value = 0.2;

    noise.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.master);
    noise.start();

    return true;
  }

  applyEnableRamp(playCue = false) {
    if (!this.ctx || !this.master || this.ctx.state === 'closed') return;
    const now = this.ctx.currentTime;
    const current = Number.isFinite(this.master.gain.value) ? this.master.gain.value : 0;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(current, now);
    this.master.gain.setTargetAtTime(MASTER_ON_GAIN, now, 0.12);
    this.lastModTime = -1;
    this.update(this.lastElapsed);
    if (playCue && this.ctx.state === 'running') {
      this.playToneSequence(
        [
          { freq: 329.63, delay: 0, peakGain: 0.11, duration: 0.36 },
          { freq: 440.0, delay: 0.07, peakGain: 0.09, duration: 0.42 },
        ],
        'sine',
      );
    }
  }

  /**
   * Enables or disables intro audio. Must be called from a user gesture when enabling.
   * Resolves to true when audio is active/running (or cleanly muted), false if blocked/unsupported.
   */
  async setEnabled(nextEnabled, { playCue = true } = {}) {
    this.enabled = Boolean(nextEnabled);

    if (this.enabled) {
      if (!this.init() || !this.ctx) {
        this.enabled = false;
        return false;
      }

      if (this.ctx.state === 'suspended') {
        try {
          await this.ctx.resume();
        } catch (err) {
          console.warn('IntroAmbientAudio: AudioContext resume blocked.', err);
        }
      }

      if (!this.ctx || this.ctx.state !== 'running') {
        this.enabled = false;
        return false;
      }

      // Guard in case user toggled OFF or unmounted while resume() was resolving
      if (!this.enabled) return true;

      this.applyEnableRamp(playCue);
      return true;
    }

    if (this.ctx && this.master && this.ctx.state !== 'closed') {
      const now = this.ctx.currentTime;
      const current = Number.isFinite(this.master.gain.value) ? this.master.gain.value : 0;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(current, now);
      this.master.gain.setTargetAtTime(0.0, now, 0.1);
    }
    return true;
  }

  /**
   * Modulates ambient sound with intro timeline seconds (0..11.2s).
   */
  update(elapsedSec) {
    this.lastElapsed = elapsedSec;
    if (
      !this.enabled ||
      !this.ctx ||
      this.ctx.state !== 'running' ||
      !this.noiseFilter ||
      !this.noiseGain
    ) {
      return;
    }

    const now = this.ctx.currentTime;

    if (this.lastModTime < 0 || now - this.lastModTime >= MOD_INTERVAL_SEC) {
      this.lastModTime = now;
      if (elapsedSec < 3.9) {
        // Dark corridor & approaching headlight build
        const u = Math.max(0, elapsedSec / 3.9);
        this.noiseFilter.frequency.setTargetAtTime(280 + u * 260, now, 0.15);
        this.noiseGain.gain.setTargetAtTime(0.18 + u * 0.16, now, 0.18);
        if (this.rumbleGain) {
          this.rumbleGain.gain.setTargetAtTime(0.32 + u * 0.1, now, 0.2);
        }
      } else if (elapsedSec < 7.2) {
        // Train arrival sweep decelerating smoothly into station
        const u = (elapsedSec - 3.9) / 3.3;
        const rush = Math.sin(u * Math.PI);
        this.noiseFilter.frequency.setTargetAtTime(360 + rush * 560, now, 0.1);
        this.noiseGain.gain.setTargetAtTime(0.24 + rush * 0.34, now, 0.1);
        if (this.rumbleGain) {
          this.rumbleGain.gain.setTargetAtTime(0.38 + rush * 0.16, now, 0.12);
        }
      } else {
        // Platform calm under brand reveal
        this.noiseFilter.frequency.setTargetAtTime(240, now, 0.35);
        this.noiseGain.gain.setTargetAtTime(0.14, now, 0.35);
        if (this.rumbleGain) {
          this.rumbleGain.gain.setTargetAtTime(0.26, now, 0.35);
        }
      }
    }

    // Metro station two-tone arrival chime at platform stop (~7.2s)
    if (elapsedSec >= 7.2 && elapsedSec < 7.8 && !this.chimePlayed) {
      this.chimePlayed = true;
      this.playToneSequence(
        [
          { freq: 523.25, delay: 0, peakGain: 0.22, duration: 1.1 },
          { freq: 659.25, delay: 0.18, peakGain: 0.22, duration: 1.35 },
          { freq: 1046.5, delay: 0.18, peakGain: 0.06, duration: 1.0 },
        ],
        'sine',
      );
    }

    // Warm glassy chord on METROFLOW brand reveal (~7.8s)
    if (elapsedSec >= 7.8 && !this.brandPlayed) {
      this.chimePlayed = true;
      this.brandPlayed = true;
      this.playChord([261.63, 392.0, 523.25, 659.25], 0.15, 2.5);
    }
  }

  playToneSequence(notes, type = 'sine') {
    if (!this.ctx || !this.master || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    notes.forEach(({ freq, delay = 0, peakGain, duration }) => {
      const start = now + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    });
  }

  playChord(freqs, peakGain, duration) {
    if (!this.ctx || !this.master || this.ctx.state !== 'running') return;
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
    this.enabled = false;
    this.chimePlayed = false;
    this.brandPlayed = false;
    this.lastElapsed = 0;
    this.lastModTime = -1;
    if (this.ctx) {
      try {
        if (this.ctx.state !== 'closed') {
          this.ctx.close();
        }
      } catch {
        // Ignore close errors during unmount
      }
      this.ctx = null;
      this.master = null;
      this.compressor = null;
      this.rumbleGain = null;
      this.noiseFilter = null;
      this.noiseGain = null;
    }
  }
}
