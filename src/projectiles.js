window.RR = window.RR || {};

window.RR.Projectiles = (() => {
  "use strict";

  const { CANVAS_WIDTH, CANVAS_HEIGHT, WALL_THICKNESS, COLORS } = window.RR.CONSTANTS;
  const { getSpriteBox, rectsOverlap, segmentIntersectsRect } = window.RR.Collision;

  class Projectile {
    constructor(x, y, vx, vy, options = {}) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.width = options.size ?? 8;
      this.height = options.size ?? 8;
      this.owner = options.owner ?? "player";
      this.damage = options.damage ?? 25;
      this.color = options.color ?? (this.owner === "player" ? COLORS.CYAN : COLORS.RED);
      this.life = options.life ?? 2.2;
      this.alive = true;
      this.angle = Math.atan2(vy, vx);
    }

    update(dt) {
      this.prevX = this.x;
      this.prevY = this.y;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.life -= dt;
      if (
        this.life <= 0 ||
        this.x < WALL_THICKNESS ||
        this.x > CANVAS_WIDTH - WALL_THICKNESS ||
        this.y < WALL_THICKNESS ||
        this.y > CANVAS_HEIGHT - WALL_THICKNESS
      ) {
        this.alive = false;
      }
    }

    render(ctx) {
      ctx.save();
      ctx.translate(Math.round(this.x), Math.round(this.y));
      ctx.rotate(this.angle);

      // Neon glow
      ctx.fillStyle = this.color;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(-8, -4, 16, 8);

      // Crisp pixel bolt
      ctx.globalAlpha = 1;
      ctx.fillStyle = this.color;
      ctx.fillRect(-5, -2, 10, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-2, -1, 6, 2);
      ctx.restore();
    }
  }

  class ProjectileManager {
    constructor() {
      this.list = [];
    }

    clear() {
      this.list.length = 0;
    }

    spawn(x, y, angle, speed, options = {}) {
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      this.list.push(new Projectile(x, y, vx, vy, options));
    }

    update(dt, solidRects, onWallHit) {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const proj = this.list[i];
        proj.update(dt);
        if (!proj.alive) {
          if (onWallHit) onWallHit(proj.x, proj.y, proj.color);
          this.list.splice(i, 1);
          continue;
        }

        const box = getSpriteBox(proj);
        for (let w = 0; w < solidRects.length; w++) {
          const rect = solidRects[w];
          if (
            rectsOverlap(box, rect) ||
            segmentIntersectsRect(proj.prevX, proj.prevY, proj.x, proj.y, rect)
          ) {
            proj.alive = false;
            if (onWallHit) onWallHit(proj.x, proj.y, proj.color);
            break;
          }
        }
        if (!proj.alive) {
          this.list.splice(i, 1);
        }
      }
    }

    render(ctx) {
      for (let i = 0; i < this.list.length; i++) {
        this.list[i].render(ctx);
      }
    }
  }

  return { Projectile, ProjectileManager };
})();
