window.RR = window.RR || {};

window.RR.Player = (() => {
  "use strict";

  const { PLAYER, COLORS, CANVAS_WIDTH, CANVAS_HEIGHT, WALL_THICKNESS } = window.RR.CONSTANTS;
  const { clamp, lerpAngle, resolveSpriteRect } = window.RR.Collision;

  class Player {
    constructor(x, y, config = {}) {
      this.x = x;
      this.y = y;
      this.width = PLAYER.WIDTH;
      this.height = PLAYER.HEIGHT;
      this.vx = 0;
      this.vy = 0;
      this.angle = 0;

      this.maxHp = config.maxHp ?? PLAYER.MAX_HP;
      this.hp = config.startHp ?? this.maxHp;

      this.maxEnergy = config.maxEnergy ?? PLAYER.MAX_ENERGY;
      this.energy = config.startEnergy ?? this.maxEnergy;

      this.maxAmmo = config.maxAmmo ?? 30;
      this.ammo = config.startAmmo ?? this.maxAmmo;
      this.strictCap = Boolean(config.strictCap);

      this.fireCooldown = 0;
      this.invulnTimer = 0;
      this.hitFlashTimer = 0;
      this.animTimer = 0;
      this.isMoving = false;
      this.muzzleFlashTimer = 0;
    }

    update(dt, keys, solidRects) {
      let ix = 0;
      let iy = 0;
      if (keys.has("KeyW") || keys.has("ArrowUp")) iy -= 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) iy += 1;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;

      const moving = ix !== 0 || iy !== 0;
      this.isMoving = moving;

      const sprinting = (keys.has("ShiftLeft") || keys.has("ShiftRight")) && this.energy > 5 && moving;
      const maxSpeed = sprinting ? PLAYER.SPEED * 1.28 : PLAYER.SPEED;
      if (sprinting) {
        this.energy = Math.max(0, this.energy - 14 * dt);
      }

      if (moving) {
        const len = Math.hypot(ix, iy);
        const nx = ix / len;
        const ny = iy / len;
        this.vx += nx * PLAYER.ACCEL * dt;
        this.vy += ny * PLAYER.ACCEL * dt;

        const speed = Math.hypot(this.vx, this.vy);
        if (speed > maxSpeed) {
          this.vx = (this.vx / speed) * maxSpeed;
          this.vy = (this.vy / speed) * maxSpeed;
        }

        const targetAngle = Math.atan2(ny, nx);
        this.angle = lerpAngle(this.angle, targetAngle, 14 * dt);
        this.animTimer += dt * 10;
      } else {
        const speed = Math.hypot(this.vx, this.vy);
        if (speed > 0) {
          const drop = PLAYER.FRICTION * dt;
          const nextSpeed = Math.max(0, speed - drop);
          const ratio = nextSpeed / speed;
          this.vx *= ratio;
          this.vy *= ratio;
        }
        this.animTimer += dt * 2;
      }

      // Separate axis movement for smooth wall sliding
      this.x += this.vx * dt;
      for (let i = 0; i < solidRects.length; i++) {
        if (resolveSpriteRect(this, solidRects[i])) {
          this.vx = 0;
        }
      }

      this.y += this.vy * dt;
      for (let i = 0; i < solidRects.length; i++) {
        if (resolveSpriteRect(this, solidRects[i])) {
          this.vy = 0;
        }
      }

      // Clamp inside outer containment walls
      const halfW = this.width * 0.5;
      const halfH = this.height * 0.5;
      this.x = clamp(this.x, WALL_THICKNESS + halfW, CANVAS_WIDTH - WALL_THICKNESS - halfW);
      this.y = clamp(this.y, WALL_THICKNESS + halfH, CANVAS_HEIGHT - WALL_THICKNESS - halfH);

      if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    }

    canShoot() {
      return this.fireCooldown <= 0 && this.ammo > 0;
    }

    consumeShot() {
      this.fireCooldown = PLAYER.FIRE_COOLDOWN;
      this.ammo = Math.max(0, this.ammo - 1);
      this.muzzleFlashTimer = 0.08;
    }

    takeDamage(amount) {
      if (this.invulnTimer > 0) return false;
      this.hp = Math.max(0, this.hp - amount);
      this.invulnTimer = PLAYER.INVULN_TIME;
      this.hitFlashTimer = 0.18;
      return true;
    }

    addResource(type, amount) {
      if (type === "health") {
        if (this.strictCap && this.hp >= this.maxHp) return 0;
        const before = this.hp;
        this.hp = Math.min(this.maxHp, this.hp + amount);
        return this.hp - before;
      }
      if (type === "energy") {
        if (this.strictCap && this.energy >= this.maxEnergy) return 0;
        const before = this.energy;
        this.energy = Math.min(this.maxEnergy, this.energy + amount);
        return this.energy - before;
      }
      if (type === "ammo") {
        if (this.strictCap && this.ammo >= this.maxAmmo) return 0;
        const before = this.ammo;
        this.ammo = Math.min(this.maxAmmo, this.ammo + amount);
        return this.ammo - before;
      }
      return 0;
    }

    render(ctx, atlas) {
      ctx.save();
      ctx.translate(Math.round(this.x), Math.round(this.y));

      // Blink when invulnerable
      if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Soft neon aura beneath robot
      const auraGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 24);
      auraGrad.addColorStop(0, this.hitFlashTimer > 0 ? "rgba(255,42,95,0.45)" : "rgba(0,240,255,0.28)");
      auraGrad.addColorStop(1, "rgba(0,240,255,0)");
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(this.angle);

      const frames = atlas.player;
      let frameIdx = 0;
      if (this.isMoving) {
        frameIdx = (Math.floor(this.animTimer) % 2) + 1;
      }
      const sprite = frames[frameIdx];
      ctx.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);

      if (this.muzzleFlashTimer > 0) {
        ctx.fillStyle = COLORS.CYAN;
        ctx.fillRect(14, -4, 8, 8);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(16, -2, 5, 4);
      }

      ctx.restore();
    }
  }

  return Player;
})();
