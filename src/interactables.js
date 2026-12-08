window.RR = window.RR || {};

window.RR.Interactables = (() => {
  "use strict";

  const { COLORS, PLAYER } = window.RR.CONSTANTS;
  const { dist } = window.RR.Collision;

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

  return {
    SwitchNode,
  };
})();
