window.RR = window.RR || {};

window.RR.Audio = (() => {
  "use strict";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playTone(startFreq, endFreq, duration, type = "sine", volume = 0.1) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playerShoot() {
      this.playTone(760, 220, 0.11, "sawtooth", 0.08);
      this.playTone(1120, 440, 0.08, "triangle", 0.05);
    }

    emptyClip() {
      this.playTone(190, 120, 0.06, "square", 0.05);
    }

    turretFire() {
      this.playTone(340, 120, 0.12, "sawtooth", 0.07);
    }

    enemyAlert() {
      this.playTone(620, 920, 0.12, "square", 0.06);
    }

    hit() {
      this.playTone(170, 52, 0.2, "sawtooth", 0.14);
    }

    explosion() {
      this.playTone(140, 38, 0.3, "sawtooth", 0.13);
      this.playTone(240, 65, 0.22, "square", 0.07);
    }

    pickup() {
      this.playTone(540, 960, 0.13, "sine", 0.1);
    }

    switchActivate() {
      this.playTone(400, 760, 0.1, "square", 0.07);
      setTimeout(() => this.playTone(760, 1140, 0.14, "triangle", 0.09), 75);
    }

    doorUnlock() {
      this.playTone(320, 640, 0.18, "triangle", 0.09);
    }

    coreDisabled() {
      this.playTone(523, 784, 0.16, "triangle", 0.11);
      setTimeout(() => this.playTone(784, 1046, 0.26, "sine", 0.12), 140);
    }

    coreShieldDown() {
      this.playTone(440, 660, 0.14, "sine", 0.09);
      setTimeout(() => this.playTone(660, 880, 0.18, "triangle", 0.09), 110);
    }

    gameOver() {
      this.playTone(250, 75, 0.45, "sawtooth", 0.13);
    }

    warningBeep() {
      this.playTone(880, 660, 0.08, "square", 0.05);
    }
  }

  return SoundEngine;
})();
