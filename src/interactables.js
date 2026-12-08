window.RR = window.RR || {};

window.RR.Interactables = (() => {
  "use strict";

  const { COLORS, PLAYER } = window.RR.CONSTANTS;
  const { dist, pointToSegmentDist, spritesOverlap } = window.RR.Collision;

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

  class ControlCore {
    constructor(x, y, options = {}) {
      this.x = x;
      this.y = y;
      this.width = 40;
      this.height = 40;
      this.requiredSwitches = options.requiredSwitches ?? [];
      this.label = options.label ?? "G0167 CORE";
      this.shielded = this.requiredSwitches.length > 0;
      this.disabled = false;
      this.pulse = 0;
    }

    isPlayerInRange(player) {
      return dist(this.x, this.y, player.x, player.y) <= PLAYER.INTERACT_RADIUS + 12;
    }

    update(dt, switches) {
      this.pulse += dt * 3.5;
      if (this.disabled) return;

      if (this.requiredSwitches.length === 0) {
        this.shielded = false;
      } else {
        this.shielded = !this.requiredSwitches.every((reqId) => {
          const sw = switches.find((s) => s.id === reqId);
          return sw && sw.activated;
        });
      }
    }

    tryDisable(player) {
      if (this.disabled || this.shielded) return false;
      if (!this.isPlayerInRange(player)) return false;
      this.disabled = true;
      return true;
    }

    render(ctx, atlas, player) {
      ctx.save();
      ctx.translate(Math.round(this.x), Math.round(this.y));

      const ringR = 30 + Math.sin(this.pulse) * 3;
      if (!this.disabled) {
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = this.shielded ? "rgba(180, 76, 255, 0.55)" : "rgba(255, 42, 95, 0.7)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      const sprite = this.disabled
        ? atlas.coreDisabled
        : this.shielded
        ? atlas.coreShielded
        : atlas.coreVulnerable;
      ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);

      ctx.font = "bold 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = this.disabled
        ? COLORS.GREEN
        : this.shielded
        ? COLORS.PURPLE
        : COLORS.RED;
      ctx.fillText(
        this.disabled ? "CORE OFFLINE" : this.shielded ? "SHIELDED" : this.label,
        0,
        32
      );

      if (!this.disabled && player && this.isPlayerInRange(player)) {
        const msg = this.shielded ? "TRIP SWITCHES FIRST" : "[E] DISABLE CORE";
        const boxW = this.shielded ? 128 : 114;
        ctx.fillStyle = "rgba(6, 11, 23, 0.92)";
        ctx.fillRect(-boxW * 0.5, -44, boxW, 17);
        ctx.strokeStyle = this.shielded ? COLORS.PURPLE : COLORS.CYAN;
        ctx.strokeRect(-boxW * 0.5, -44, boxW, 17);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(msg, 0, -32);
      }
      ctx.restore();
    }
  }

  class Pickup {
    constructor(type, x, y, amount, options = {}) {
      this.type = type; // "health" | "energy" | "ammo"
      this.x = x;
      this.y = y;
      this.width = 20;
      this.height = 20;
      this.amount = amount;
      this.respawnDelay = options.respawnDelay ?? 0;
      this.respawnTimer = 0;
      this.active = true;
      this.bobPhase = Math.random() * Math.PI * 2;
    }

    update(dt) {
      this.bobPhase += dt * 4;
      if (!this.active && this.respawnDelay > 0) {
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) {
          this.active = true;
        }
      }
    }

    tryCollect(player) {
      if (!this.active) return { collected: false, reason: null };
      if (!spritesOverlap(this, player)) return { collected: false, reason: null };

      const gained = player.addResource(this.type, this.amount);
      if (gained <= 0) {
        return { collected: false, reason: "CAP" };
      }

      this.active = false;
      this.respawnTimer = this.respawnDelay;
      return { collected: true, gained, type: this.type };
    }

    render(ctx, atlas) {
      if (!this.active) return;

      const bobY = Math.sin(this.bobPhase) * 2.5;
      const sprite =
        this.type === "health"
          ? atlas.pickupHealth
          : this.type === "energy"
          ? atlas.pickupEnergy
          : atlas.pickupAmmo;

      const glowColor =
        this.type === "health"
          ? "rgba(52, 211, 153, 0.28)"
          : this.type === "energy"
          ? "rgba(0, 240, 255, 0.28)"
          : "rgba(251, 191, 36, 0.28)";

      ctx.save();
      ctx.translate(Math.round(this.x), Math.round(this.y + bobY));
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);
      ctx.restore();
    }
  }

  return {
    SwitchNode,
    SecurityDoor,
    LaserBarrier,
    ControlCore,
    Pickup,
  };
})();
