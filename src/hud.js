window.RR = window.RR || {};

window.RR.HUD = (() => {
  "use strict";

  class HUD {
    constructor() {
      this.el = {
        healthText: document.getElementById("hud-health-text"),
        healthBar: document.getElementById("hud-health-bar"),
        energyText: document.getElementById("hud-energy-text"),
        energyBar: document.getElementById("hud-energy-bar"),
        ammoText: document.getElementById("hud-ammo-text"),
        ammoBar: document.getElementById("hud-ammo-bar"),
        level: document.getElementById("hud-level"),
        objective: document.getElementById("hud-objective"),
        objectiveBar: document.getElementById("hud-objective-bar"),
        timer: document.getElementById("hud-timer"),
        score: document.getElementById("hud-score"),
        btnSound: document.getElementById("btn-sound"),
        btnPause: document.getElementById("btn-pause"),
        btnRestart: document.getElementById("btn-hud-restart"),
      };
    }

    formatTime(seconds) {
      const s = Math.max(0, Math.ceil(seconds));
      const mins = Math.floor(s / 60);
      const secs = s % 60;
      return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    update(player, levelData, timeLeft, score) {
      if (!player || !levelData) return;

      const hpPct = Math.max(0, (player.hp / player.maxHp) * 100);
      this.el.healthText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
      this.el.healthBar.style.width = `${hpPct}%`;
      this.el.healthBar.classList.toggle("low", player.hp <= 30);

      const enPct = Math.max(0, (player.energy / player.maxEnergy) * 100);
      this.el.energyText.textContent = `${Math.ceil(player.energy)} / ${player.maxEnergy}`;
      this.el.energyBar.style.width = `${enPct}%`;
      this.el.energyBar.classList.toggle("low", player.energy <= 20);

      const amPct = Math.max(0, (player.ammo / player.maxAmmo) * 100);
      const capTag = player.strictCap ? " CAP" : "";
      this.el.ammoText.textContent = `${player.ammo}/${player.maxAmmo}${capTag}`;
      this.el.ammoBar.style.width = `${amPct}%`;
      this.el.ammoBar.classList.toggle("low", player.ammo <= 4);

      this.el.level.textContent = levelData.title;

      const totalSw = levelData.switches.length;
      const doneSw = levelData.switches.filter((s) => s.activated).length;
      const totalSteps = totalSw + 1;
      const doneSteps = doneSw + (levelData.core.disabled ? 1 : 0);
      if (this.el.objectiveBar) {
        this.el.objectiveBar.style.width = `${(doneSteps / totalSteps) * 100}%`;
      }

      if (levelData.core.disabled) {
        this.el.objective.textContent = "G0167 Core Disabled — Sector Clear!";
      } else if (doneSw < totalSw) {
        this.el.objective.textContent = `Activate Switches (${doneSw}/${totalSw}) to Unlock Core`;
      } else {
        this.el.objective.textContent = "Core Exposed — Press [E] at G0167 Core!";
      }

      this.el.timer.textContent = this.formatTime(timeLeft);
      this.el.timer.classList.toggle("urgent", timeLeft <= 15);
      this.el.score.textContent = String(Math.floor(score)).padStart(4, "0");
    }

    bindActions({ onToggleSound, onPause, onRestart }) {
      if (this.el.btnSound && onToggleSound) {
        this.el.btnSound.addEventListener("click", () => {
          const muted = onToggleSound();
          this.el.btnSound.textContent = muted ? "🔇" : "🔊";
        });
      }
      if (this.el.btnPause && onPause) {
        this.el.btnPause.addEventListener("click", onPause);
      }
      if (this.el.btnRestart && onRestart) {
        this.el.btnRestart.addEventListener("click", onRestart);
      }
    }

    renderCanvasHints(ctx, levelData) {
      if (!levelData || !levelData.hints || levelData.hints.length === 0) return;
      ctx.save();
      ctx.font = "bold 11px Consolas, monospace";
      ctx.textAlign = "center";
      for (let i = 0; i < levelData.hints.length; i++) {
        const hint = levelData.hints[i];
        const w = ctx.measureText(hint.text).width + 16;
        ctx.fillStyle = "rgba(8, 15, 32, 0.78)";
        ctx.fillRect(hint.x - w * 0.5, hint.y - 11, w, 18);
        ctx.strokeStyle = "rgba(0, 240, 255, 0.35)";
        ctx.lineWidth = 1;
        ctx.strokeRect(hint.x - w * 0.5, hint.y - 11, w, 18);
        ctx.fillStyle = "#7dd3fc";
        ctx.fillText(hint.text, hint.x, hint.y + 2);
      }
      ctx.restore();
    }
  }

  return HUD;
})();
