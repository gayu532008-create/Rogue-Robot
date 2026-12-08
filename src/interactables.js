window.RR = window.RR || {};

window.RR.Interactables = (() => {
  "use strict";

  const { COLORS, PLAYER } = window.RR.CONSTANTS;
  const { dist, pointToSegmentDist } = window.RR.Collision;

  class SwitchNode {
    constructor(id, x, y, options = {}) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.label = options.label ?? id;
      this.targetIds = options.targetIds ?? [];
      this.activated = false;
      this.pulse = 0;
    }

    isPlayerInRange(player) {
      return dist(this.x, this.y, player.x, player.y) <= PLAYER.INTERACT_RADIUS;
    }

    activate() {
      if (this.activated) return false;
      this.activated = true;
      return true;
    }

    update(dt) {
      this.pulse += dt * 4;
    }

    render(ctx, atlas, player) {
      const sprite = this.activated ? atlas.switchOn : atlas.switchOff;
      ctx.save();
      ctx.translate(Math.round(this.x), Math.round(this.y));

      // Neon floor pad
      const glow = 0.25 + 0.15 * Math.sin(this.pulse);
      ctx.fillStyle = this.activated
        ? `rgba(52, 211, 153, ${glow})`
        : `rgba(251, 191, 36, ${glow})`;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);

      ctx.font = "bold 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = this.activated ? COLORS.GREEN : COLORS.AMBER;
      ctx.fillText(this.label, 0, 24);

      if (!this.activated && player && this.isPlayerInRange(player)) {
        ctx.fillStyle = "rgba(6, 11, 23, 0.9)";
        ctx.fillRect(-44, -36, 88, 16);
        ctx.strokeStyle = COLORS.AMBER;
        ctx.strokeRect(-44, -36, 88, 16);
        ctx.fillStyle = "#ffffff";
        ctx.fillText("[E] ACTIVATE", 0, -24);
      }
      ctx.restore();
    }
  }

  class SecurityDoor {
    constructor(id, x, y, w, h, options = {}) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.requiredSwitches = options.requiredSwitches ?? [];
      this.label = options.label ?? "LOCKED";
      this.unlocked = false;
      this.openProgress = 0; // 0 = closed, 1 = open
    }

    isSolid() {
      return !this.unlocked || this.openProgress < 0.7;
    }

    update(dt, switches, sound) {
      if (!this.unlocked && this.requiredSwitches.length > 0) {
        const allActive = this.requiredSwitches.every((reqId) => {
          const sw = switches.find((s) => s.id === reqId);
          return sw && sw.activated;
        });
        if (allActive) {
          this.unlocked = true;
          if (sound) sound.doorUnlock();
        }
      }

      if (this.unlocked && this.openProgress < 1) {
        this.openProgress = Math.min(1, this.openProgress + dt * 2.5);
      }
    }

    render(ctx) {
      if (this.openProgress >= 1) {
        // Subtle open floor threshold
        ctx.fillStyle = "rgba(52, 211, 153, 0.14)";
        ctx.fillRect(this.x, this.y, this.w, this.h);
        return;
      }

      const shrink = this.openProgress * 0.5;
      const horizontal = this.w >= this.h;
      ctx.save();
      if (horizontal) {
        const half = this.w * (0.5 - shrink);
        ctx.fillStyle = "#1a1026";
        ctx.strokeStyle = this.unlocked ? COLORS.GREEN : COLORS.RED;
        ctx.lineWidth = 2;
        ctx.fillRect(this.x, this.y, half, this.h);
        ctx.strokeRect(this.x, this.y, half, this.h);
        ctx.fillRect(this.x + this.w - half, this.y, half, this.h);
        ctx.strokeRect(this.x + this.w - half, this.y, half, this.h);
      } else {
        const half = this.h * (0.5 - shrink);
        ctx.fillStyle = "#1a1026";
        ctx.strokeStyle = this.unlocked ? COLORS.GREEN : COLORS.RED;
        ctx.lineWidth = 2;
        ctx.fillRect(this.x, this.y, this.w, half);
        ctx.strokeRect(this.x, this.y, this.w, half);
        ctx.fillRect(this.x, this.y + this.h - half, this.w, half);
        ctx.strokeRect(this.x, this.y + this.h - half, this.w, half);
      }

      if (!this.unlocked) {
        ctx.fillStyle = COLORS.RED;
        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(this.label, this.x + this.w * 0.5, this.y + this.h * 0.5 + 3);
      }
      ctx.restore();
    }
  }

  class LaserBarrier {
    constructor(x1, y1, x2, y2, options = {}) {
      this.x1 = x1;
      this.y1 = y1;
      this.x2 = x2;
      this.y2 = y2;
      this.cycle = options.cycle ?? 3.2;
      this.activeRatio = options.activeRatio ?? 0.55;
      this.timer = options.offset ?? 0;
      this.disabledBySwitch = options.disabledBySwitch ?? null;
      this.damage = options.damage ?? 20;
      this.permanentlyOff = false;
      this.active = true;
    }

    update(dt, switches) {
      if (this.disabledBySwitch && !this.permanentlyOff) {
        const sw = switches.find((s) => s.id === this.disabledBySwitch);
        if (sw && sw.activated) {
          this.permanentlyOff = true;
          this.active = false;
          return;
        }
      }
      if (this.permanentlyOff) {
        this.active = false;
        return;
      }

      if (this.cycle <= 0) {
        this.active = true;
        return;
      }
      this.timer = (this.timer + dt) % this.cycle;
      this.active = this.timer < this.cycle * this.activeRatio;
    }

    hitsPlayer(player) {
      if (!this.active) return false;
      const d = pointToSegmentDist(player.x, player.y, this.x1, this.y1, this.x2, this.y2);
      return d <= player.width * 0.45 + 3;
    }

    render(ctx) {
      ctx.save();
      // Emitter pylons
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = this.permanentlyOff ? COLORS.GREEN : COLORS.RED;
      ctx.lineWidth = 2;
      ctx.fillRect(this.x1 - 5, this.y1 - 5, 10, 10);
      ctx.strokeRect(this.x1 - 5, this.y1 - 5, 10, 10);
      ctx.fillRect(this.x2 - 5, this.y2 - 5, 10, 10);
      ctx.strokeRect(this.x2 - 5, this.y2 - 5, 10, 10);

      if (this.permanentlyOff) {
        ctx.restore();
        return;
      }

      if (this.active) {
        ctx.strokeStyle = "rgba(255, 42, 95, 0.35)";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);
        ctx.stroke();

        ctx.strokeStyle = COLORS.RED;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);
        ctx.stroke();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);
        ctx.stroke();
      } else {
        // Faint warning dotted preview
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = "rgba(255, 42, 95, 0.25)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  return {
    SwitchNode,
    SecurityDoor,
    LaserBarrier,
  };
})();
