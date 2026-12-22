/**
 * Background music & subtle foley for Danah's Museum.
 * Supports ANY custom MP3/M4A/WAV/OGG track (uploaded in Customize or placed in
 * assets/media/ and set via config.musicSrc), with a gentle built-in music box fallback.
 */

class GalleryAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.loopTimer = null;
    this.step = 0;

    // Custom audio track support
    this.audioEl = null;
    this.customSrc = null;
    this.customName = null;
    this.volume = 0.45;
    this.fadeTimer = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setCustomTrack(src, name = 'Custom song') {
    this.customSrc = src || null;
    this.customName = src ? name : null;

    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.removeAttribute('src');
      this.audioEl = null;
    }
    if (!this.customSrc) {
      if (this.enabled) this.startAmbient();
      return;
    }

    const el = new Audio(this.customSrc);
    el.loop = true;
    el.preload = 'auto';
    el.volume = 0;
    this.audioEl = el;

    if (this.enabled) {
      this.stopAmbient();
      this.playCustomWithFade();
    }
  }

  clearCustomTrack() {
    this.setCustomTrack(null, null);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    if (this.audioEl && this.enabled) {
      this.audioEl.volume = this.volume;
    }
  }

  /** Lower the song while a memory video is talking */
  duck(on) {
    clearInterval(this.fadeTimer);
    if (this.audioEl) this.audioEl.volume = on ? this.volume * 0.12 : this.volume;
  }

  playCustomWithFade() {
    if (!this.audioEl) return;
    clearInterval(this.fadeTimer);
    this.audioEl.volume = 0;
    this.audioEl.play().then(() => {
      this.stopAmbient();
      const target = this.volume;
      let cur = 0;
      const step = Math.max(0.015, target / 18);
      this.fadeTimer = setInterval(() => {
        cur = Math.min(target, cur + step);
        if (this.audioEl) this.audioEl.volume = cur;
        if (cur >= target) clearInterval(this.fadeTimer);
      }, 60);
    }).catch(() => {
      // The phone refused to start the song: try again on the next tap
      const retry = () => {
        if (this.enabled) this.playCustomWithFade();
      };
      document.addEventListener('pointerup', retry, { once: true });
    });
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.ensureContext();
      if (this.audioEl) {
        this.stopAmbient();
        this.playCustomWithFade();
      } else {
        this.startAmbient();
        this.playChime(523.25, 0.08, 0.9);
      }
    } else {
      clearInterval(this.fadeTimer);
      if (this.audioEl) this.audioEl.pause();
      this.stopAmbient();
    }
    return this.enabled;
  }

  hasCustomTrack() {
    return Boolean(this.customSrc);
  }

  getTrackLabel() {
    return this.customName || 'Built-in music box';
  }

  startAmbient() {
    this.stopAmbient();
    // Warm romantic progression: Fmaj7 -> Dm7 -> Bbmaj7 -> C6
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [233.08, 293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0, 440.0],
    ];
    const playBar = () => {
      if (!this.enabled || !this.ctx) return;
      const chord = chords[this.step % chords.length];
      this.step++;
      const now = this.ctx.currentTime;
      chord.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.24);
        gain.gain.setValueAtTime(0.0001, now + i * 0.24);
        gain.gain.exponentialRampToValueAtTime(0.018 / (i * 0.35 + 1), now + i * 0.24 + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.24 + 2.8);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.24);
        osc.stop(now + i * 0.24 + 2.9);
      });
    };
    playBar();
    this.loopTimer = setInterval(playBar, 3400);
  }

  stopAmbient() {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  playChime(freq = 659.25, volume = 0.045, duration = 0.7) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  playNoPop() {
    if (!this.enabled) return;
    this.playChime(290, 0.045, 0.22);
  }

  playCelebrate() {
    if (!this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      setTimeout(() => this.playChime(f, 0.05, 1.3), i * 110);
    });
  }
}

export const galleryAudio = new GalleryAudio();
