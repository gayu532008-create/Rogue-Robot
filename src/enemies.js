window.RR = window.RR || {};

window.RR.Enemies = (() => {
  "use strict";

  const { COLORS } = window.RR.CONSTANTS;
  const {
    dist,
    lerpAngle,
    hasLineOfSight,
    resolveSpriteRect,
    getSpriteBox,
    rectsOverlap,
  } = window.RR.Collision;

  class PatrolBot {
    constructor(waypoints, options = {}) {
      this.type = "patrol";
      this.waypoints = waypoints;
      this.wpIndex = 0;
      this.x = waypoints[0].x;
      this.y = waypoints[0].y;
      this.width = 26;
      this.height = 26;
      this.angle = 0;

      this.patrolSpeed = options.patrolSpeed ?? 78;
      this.alertSpeed = options.alertSpeed ?? 120;
      this.detectRange = options.detectRange ?? 210;
      this.fovAngle = options.fovAngle ?? Math.PI * 0.65;
      this.hp = options.hp ?? 50;
      this.maxHp = this.hp;
      this.contactDamage = options.contactDamage ?? 18;
      this.scoreValue = 120;

      this.alerted = false;
      this.alertTimer = 0;
      this.hitFlash = 0;
      this.alive = true;
    }

    canDetectPlayer(player, obstacles) {
      const d = dist(this.x, this.y, player.x, player.y);
      if (d > this.detectRange) return false;

      // Close proximity 360-degree sensor + forward vision cone
      if (d > 68) {
        const toPlayer = Math.atan2(player.y - this.y, player.x - this.x);
        let diff = ((toPlayer - this.angle + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > this.fovAngle * 0.5) return false;
      }

      return hasLineOfSight(this.x, this.y, player.x, player.y, obstacles);
    }

    takeDamage(amount) {
      this.hp -= amount;
      this.hitFlash = 0.12;
      this.alerted = true;
      this.alertTimer = 3.0;
      if (this.hp <= 0) {
        this.alive = false;
        return true;
      }
      return false;
    }

    update(dt, player, obstacles, _projectiles, sound) {
      if (!this.alive) return;
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

      const seesPlayer = this.canDetectPlayer(player, obstacles);
      if (seesPlayer) {
        if (!this.alerted && sound) sound.enemyAlert();
        this.alerted = true;
        this.alertTimer = 2.2;
      } else if (this.alertTimer > 0) {
        this.alertTimer = Math.max(0, this.alertTimer - dt);
        if (this.alertTimer === 0) this.alerted = false;
      }

      let targetX;
      let targetY;
      let speed;

      if (this.alerted) {
        targetX = player.x;
        targetY = player.y;
        speed = this.alertSpeed;
      } else {
        const wp = this.waypoints[this.wpIndex];
        targetX = wp.x;
        targetY = wp.y;
        speed = this.patrolSpeed;
        if (dist(this.x, this.y, wp.x, wp.y) < 10) {
          this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
        }
      }

      const dx = targetX - this.x;
      const dy = targetY - this.y;
      const d = Math.hypot(dx, dy);
      if (d > 1) {
        const desired = Math.atan2(dy, dx);
        this.angle = lerpAngle(this.angle, desired, 9 * dt);
        this.x += (dx / d) * speed * dt;
        for (let i = 0; i < obstacles.length; i++) resolveSpriteRect(this, obstacles[i]);
        this.y += (dy / d) * speed * dt;
        for (let i = 0; i < obstacles.length; i++) resolveSpriteRect(this, obstacles[i]);
      }
    }

    render(ctx, atlas) {
      if (!this.alive) return;

      // Detection vision cone
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, this.detectRange, -this.fovAngle * 0.5, this.fovAngle * 0.5);
      ctx.closePath();
      ctx.fillStyle = this.alerted ? "rgba(255, 42, 95, 0.14)" : "rgba(251, 191, 36, 0.08)";
      ctx.fill();
      ctx.strokeStyle = this.alerted ? "rgba(255, 42, 95, 0.35)" : "rgba(251, 191, 36, 0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const sprite = this.alerted ? atlas.patrol[1] : atlas.patrol[0];
      if (this.hitFlash > 0) ctx.filter = "brightness(2.2)";
      ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);
      ctx.restore();

      if (this.alerted) {
        ctx.fillStyle = COLORS.RED;
        ctx.font = "bold 12px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("!", this.x, this.y - 20);
      }

      if (this.hp < this.maxHp) {
        const bw = 26;
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(this.x - bw * 0.5, this.y + 18, bw, 4);
        ctx.fillStyle = COLORS.RED;
        ctx.fillRect(this.x - bw * 0.5, this.y + 18, bw * (this.hp / this.maxHp), 4);
      }
    }
  }

  return {
    PatrolBot,
    checkProjectileHits(projectiles, enemies, onEnemyKilled) {
      for (let i = projectiles.list.length - 1; i >= 0; i--) {
        const p = projectiles.list[i];
        if (p.owner !== "player") continue;
        const pBox = getSpriteBox(p);
        for (let j = 0; j < enemies.length; j++) {
          const e = enemies[j];
          if (!e.alive) continue;
          if (rectsOverlap(pBox, getSpriteBox(e))) {
            p.alive = false;
            projectiles.list.splice(i, 1);
            const killed = e.takeDamage(p.damage);
            if (killed && onEnemyKilled) onEnemyKilled(e);
            break;
          }
        }
      }
    },
  };
})();
