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

  class AutomatedTurret {
    constructor(x, y, options = {}) {
      this.type = "turret";
      this.x = x;
      this.y = y;
      this.width = 30;
      this.height = 30;
      this.angle = options.startAngle ?? 0;
      this.sweepSpeed = options.sweepSpeed ?? 1.1;
      this.range = options.range ?? 285;
      this.fireInterval = options.fireInterval ?? 1.35;
      this.cooldown = options.initialDelay ?? 0.6;
      this.projSpeed = options.projSpeed ?? 290;
      this.damage = options.damage ?? 18;
      this.hp = options.hp ?? 75;
      this.maxHp = this.hp;
      this.contactDamage = 12;
      this.scoreValue = 160;

      this.lockedOn = false;
      this.hitFlash = 0;
      this.muzzleFlash = 0;
      this.alive = true;
    }

    takeDamage(amount) {
      this.hp -= amount;
      this.hitFlash = 0.12;
      if (this.hp <= 0) {
        this.alive = false;
        return true;
      }
      return false;
    }

    update(dt, player, obstacles, projectiles, sound) {
      if (!this.alive) return;
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
      if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);

      const d = dist(this.x, this.y, player.x, player.y);
      const seesPlayer = d <= this.range && hasLineOfSight(this.x, this.y, player.x, player.y, obstacles);

      if (seesPlayer) {
        this.lockedOn = true;
        const targetAngle = Math.atan2(player.y - this.y, player.x - this.x);
        this.angle = lerpAngle(this.angle, targetAngle, 5.2 * dt);

        this.cooldown -= dt;
        if (this.cooldown <= 0) {
          this.cooldown = this.fireInterval;
          this.muzzleFlash = 0.1;
          const mx = this.x + Math.cos(this.angle) * 18;
          const my = this.y + Math.sin(this.angle) * 18;
          projectiles.spawn(mx, my, this.angle, this.projSpeed, {
            owner: "turret",
            damage: this.damage,
            color: COLORS.RED,
            size: 9,
          });
          if (sound) sound.turretFire();
        }
      } else {
        this.lockedOn = false;
        this.angle += this.sweepSpeed * dt;
        this.cooldown = Math.min(this.cooldown, 0.4);
      }
    }

    render(ctx, atlas) {
      if (!this.alive) return;

      ctx.save();
      ctx.translate(this.x, this.y);

      // Subtle range / lock ring
      ctx.beginPath();
      ctx.arc(0, 0, this.range, 0, Math.PI * 2);
      ctx.strokeStyle = this.lockedOn ? "rgba(255, 42, 95, 0.16)" : "rgba(180, 76, 255, 0.08)";
      ctx.lineWidth = 1;
      ctx.stroke();

      if (this.hitFlash > 0) ctx.filter = "brightness(2.2)";
      ctx.drawImage(atlas.turretBase, -atlas.turretBase.width * 0.5, -atlas.turretBase.height * 0.5);

      ctx.rotate(this.angle);
      ctx.drawImage(atlas.turretBarrel, -atlas.turretBarrel.width * 0.5, -atlas.turretBarrel.height * 0.5);

      if (this.muzzleFlash > 0) {
        ctx.fillStyle = COLORS.RED;
        ctx.fillRect(14, -4, 7, 8);
      }
      ctx.restore();

      if (this.lockedOn) {
        ctx.fillStyle = COLORS.RED;
        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("LOCK", this.x, this.y - 20);
      }

      if (this.hp < this.maxHp) {
        const bw = 28;
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(this.x - bw * 0.5, this.y + 20, bw, 4);
        ctx.fillStyle = COLORS.RED;
        ctx.fillRect(this.x - bw * 0.5, this.y + 20, bw * (this.hp / this.maxHp), 4);
      }
    }
  }

  class HunterBot {
    constructor(waypoints, options = {}) {
      this.type = "hunter";
      this.waypoints = waypoints;
      this.wpIndex = 0;
      this.x = waypoints[0].x;
      this.y = waypoints[0].y;
      this.width = 28;
      this.height = 28;
      this.angle = 0;

      this.patrolSpeed = options.patrolSpeed ?? 96;
      this.chaseSpeed = options.chaseSpeed ?? 155;
      this.detectRange = options.detectRange ?? 275;
      this.hp = options.hp ?? 75;
      this.maxHp = this.hp;
      this.contactDamage = options.contactDamage ?? 24;
      this.fireCooldown = 0.8;
      this.fireInterval = options.fireInterval ?? 1.55;
      this.scoreValue = 200;

      this.alerted = false;
      this.lastSeen = null;
      this.alertTimer = 0;
      this.animTimer = 0;
      this.hitFlash = 0;
      this.alive = true;
    }

    takeDamage(amount) {
      this.hp -= amount;
      this.hitFlash = 0.12;
      this.alerted = true;
      this.alertTimer = 4.0;
      if (this.hp <= 0) {
        this.alive = false;
        return true;
      }
      return false;
    }

    update(dt, player, obstacles, projectiles, sound) {
      if (!this.alive) return;
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
      this.animTimer += dt * 9;

      const d = dist(this.x, this.y, player.x, player.y);
      const seesPlayer = d <= this.detectRange && hasLineOfSight(this.x, this.y, player.x, player.y, obstacles);

      if (seesPlayer) {
        if (!this.alerted && sound) sound.enemyAlert();
        this.alerted = true;
        this.alertTimer = 3.5;
        this.lastSeen = { x: player.x, y: player.y };

        this.fireCooldown -= dt;
        if (this.fireCooldown <= 0 && d < 245) {
          this.fireCooldown = this.fireInterval;
          const aim = Math.atan2(player.y - this.y, player.x - this.x);
          projectiles.spawn(this.x + Math.cos(aim) * 16, this.y + Math.sin(aim) * 16, aim, 320, {
            owner: "enemy",
            damage: 15,
            color: COLORS.PURPLE,
            size: 8,
          });
          if (sound) sound.turretFire();
        }
      } else if (this.alertTimer > 0) {
        this.alertTimer = Math.max(0, this.alertTimer - dt);
        if (this.alertTimer === 0) {
          this.alerted = false;
          this.lastSeen = null;
        }
      }

      let tx;
      let ty;
      let speed;

      if (this.alerted && this.lastSeen) {
        tx = seesPlayer ? player.x : this.lastSeen.x;
        ty = seesPlayer ? player.y : this.lastSeen.y;
        speed = this.chaseSpeed;
      } else {
        const wp = this.waypoints[this.wpIndex];
        tx = wp.x;
        ty = wp.y;
        speed = this.patrolSpeed;
        if (dist(this.x, this.y, wp.x, wp.y) < 10) {
          this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
        }
      }

      const dx = tx - this.x;
      const dy = ty - this.y;
      const len = Math.hypot(dx, dy);
      if (len > 4) {
        this.angle = lerpAngle(this.angle, Math.atan2(dy, dx), 10 * dt);
        this.x += (dx / len) * speed * dt;
        for (let i = 0; i < obstacles.length; i++) resolveSpriteRect(this, obstacles[i]);
        this.y += (dy / len) * speed * dt;
        for (let i = 0; i < obstacles.length; i++) resolveSpriteRect(this, obstacles[i]);
      }
    }

    render(ctx, atlas) {
      if (!this.alive) return;

      ctx.save();
      ctx.translate(this.x, this.y);

      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 24);
      aura.addColorStop(0, this.alerted ? "rgba(255,42,95,0.35)" : "rgba(180,76,255,0.22)");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(this.angle);
      if (this.hitFlash > 0) ctx.filter = "brightness(2.2)";
      const sprite = atlas.hunter[Math.floor(this.animTimer) % 2];
      ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);
      ctx.restore();

      if (this.alerted) {
        ctx.fillStyle = COLORS.PURPLE;
        ctx.font = "bold 12px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("ALERT", this.x, this.y - 20);
      }

      if (this.hp < this.maxHp) {
        const bw = 28;
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(this.x - bw * 0.5, this.y + 19, bw, 4);
        ctx.fillStyle = COLORS.PURPLE;
        ctx.fillRect(this.x - bw * 0.5, this.y + 19, bw * (this.hp / this.maxHp), 4);
      }
    }
  }

  return {
    PatrolBot,
    HunterBot,
    AutomatedTurret,
    checkProjectileHits(projectiles, enemies, player, onEnemyKilled, onPlayerHit) {
      for (let i = projectiles.list.length - 1; i >= 0; i--) {
        const p = projectiles.list[i];
        const pBox = getSpriteBox(p);
        if (p.owner === "player") {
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
        } else if (player && rectsOverlap(pBox, getSpriteBox(player))) {
          p.alive = false;
          projectiles.list.splice(i, 1);
          if (player.takeDamage(p.damage) && onPlayerHit) {
            onPlayerHit(p.damage);
          }
        }
      }
    },
  };
})();
