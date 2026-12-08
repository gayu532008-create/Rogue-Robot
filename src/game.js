(() => {
  "use strict";

  const { CANVAS_WIDTH, CANVAS_HEIGHT, WALL_THICKNESS, MAX_DT, COLORS } = window.RR.CONSTANTS;
  const STATES = window.RR.STATES;
  const Sprites = window.RR.Sprites;
  const SoundEngine = window.RR.Audio;
  const Player = window.RR.Player;
  const { ProjectileManager } = window.RR.Projectiles;
  const { checkProjectileHits } = window.RR.Enemies;
  const { buildLevel } = window.RR.Levels;
  const HUD = window.RR.HUD;
  const StateManager = window.RR.StateManager;
  const { Pickup } = window.RR.Interactables;
  const { spritesOverlap } = window.RR.Collision;

  class RogueRobotGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.ctx = this.canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;

      this.sound = new SoundEngine();
      this.atlas = Sprites.createAtlas();
      this.hud = new HUD();
      this.projectiles = new ProjectileManager();

      this.floorCanvas = document.createElement("canvas");
      this.floorCanvas.width = CANVAS_WIDTH;
      this.floorCanvas.height = CANVAS_HEIGHT;
      this.buildFloorBuffer();

      this.keys = new Set();
      this.justPressed = new Set();
      this.elapsedTime = 0;

      this.particles = [];
      this.floatingTexts = [];
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.hitstopTimer = 0;
      this.capNoticeTimer = 0;
      this.lastWarningSec = -1;

      this.currentLevelNum = 1;
      this.score = 0;
      this.levelStartScore = 0;
      this.kills = 0;
      this.levelStartKills = 0;
      this.switchesTripped = 0;
      this.levelStartSwitches = 0;
      this.timeSurvived = 0;
      this.timeLeft = 90;
      this.levelData = null;
      this.player = null;

      this.stateManager = new StateManager({
        onStartCampaign: () => this.startCampaign(),
        onNextLevel: () => this.loadLevel(2, false),
        onRestartLevel: () => this.loadLevel(this.currentLevelNum, true),
        onRestartCampaign: () => this.startCampaign(),
        onResume: () => this.resumeGame(),
        onMainMenu: () => this.goToMenu(),
      });

      this.hud.bindActions({
        onToggleSound: () => {
          this.sound.init();
          return this.sound.toggleMute();
        },
        onPause: () => this.togglePause(),
        onRestart: () => this.loadLevel(this.currentLevelNum, true),
      });

      this.bindInput();
      this.loadLevel(1, true);
      this.stateManager.setState(STATES.MENU);

      this.lastTimestamp = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    buildFloorBuffer() {
      const fctx = this.floorCanvas.getContext("2d");
      fctx.imageSmoothingEnabled = false;
      fctx.fillStyle = COLORS.BG;
      fctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Subtle alternating pixel floor tiles
      const tile = 32;
      for (let y = WALL_THICKNESS; y < CANVAS_HEIGHT - WALL_THICKNESS; y += tile) {
        for (let x = WALL_THICKNESS; x < CANVAS_WIDTH - WALL_THICKNESS; x += tile) {
          const checker = ((x / tile + y / tile) | 0) % 2 === 0;
          fctx.fillStyle = checker ? "#091122" : "#070e1d";
          fctx.fillRect(x, y, tile, tile);
          // Corner pixel rivets
          fctx.fillStyle = "rgba(148, 163, 184, 0.12)";
          fctx.fillRect(x + 2, y + 2, 2, 2);
          fctx.fillRect(x + tile - 4, y + tile - 4, 2, 2);
        }
      }

      // Grid overlay
      fctx.strokeStyle = COLORS.GRID_LINE;
      fctx.lineWidth = 1;
      for (let x = 0; x <= CANVAS_WIDTH; x += tile) {
        fctx.beginPath();
        fctx.moveTo(x + 0.5, 0);
        fctx.lineTo(x + 0.5, CANVAS_HEIGHT);
        fctx.stroke();
      }
      for (let y = 0; y <= CANVAS_HEIGHT; y += tile) {
        fctx.beginPath();
        fctx.moveTo(0, y + 0.5);
        fctx.lineTo(CANVAS_WIDTH, y + 0.5);
        fctx.stroke();
      }

      // Outer containment wall frame
      fctx.fillStyle = "#0e172c";
      fctx.fillRect(0, 0, CANVAS_WIDTH, WALL_THICKNESS);
      fctx.fillRect(0, CANVAS_HEIGHT - WALL_THICKNESS, CANVAS_WIDTH, WALL_THICKNESS);
      fctx.fillRect(0, 0, WALL_THICKNESS, CANVAS_HEIGHT);
      fctx.fillRect(CANVAS_WIDTH - WALL_THICKNESS, 0, WALL_THICKNESS, CANVAS_HEIGHT);
    }

    startCampaign() {
      this.sound.init();
      this.score = 0;
      this.kills = 0;
      this.switchesTripped = 0;
      this.timeSurvived = 0;
      this.loadLevel(1, false);
    }

    goToMenu() {
      this.loadLevel(1, true);
      this.stateManager.setState(STATES.MENU);
    }

    togglePause() {
      if (this.stateManager.currentState === STATES.PLAYING) {
        this.stateManager.setState(STATES.PAUSED, { levelNumber: this.currentLevelNum });
      } else if (this.stateManager.currentState === STATES.PAUSED) {
        this.resumeGame();
      }
    }

    resumeGame() {
      if (this.stateManager.currentState === STATES.PAUSED) {
        this.stateManager.setState(STATES.PLAYING);
      }
    }

    loadLevel(levelNum, isRetry) {
      if (document.activeElement && typeof document.activeElement.blur === "function") {
        document.activeElement.blur();
      }
      this.sound.init();
      this.currentLevelNum = levelNum;
      if (isRetry) {
        this.score = levelNum === 1 ? 0 : this.levelStartScore;
        this.kills = levelNum === 1 ? 0 : this.levelStartKills;
        this.switchesTripped = levelNum === 1 ? 0 : this.levelStartSwitches;
      } else {
        this.levelStartScore = this.score;
        this.levelStartKills = this.kills;
        this.levelStartSwitches = this.switchesTripped;
      }

      this.levelData = buildLevel(levelNum);
      this.player = new Player(
        this.levelData.spawn.x,
        this.levelData.spawn.y,
        this.levelData.playerConfig
      );
      this.projectiles.clear();
      this.particles.length = 0;
      this.floatingTexts.length = 0;
      this.shakeTimer = 0;
      this.lastWarningSec = -1;
      this.timeLeft = this.levelData.timeLimit;
      this.hud.update(this.player, this.levelData, this.timeLeft, this.score);
      this.stateManager.setState(STATES.PLAYING);
    }

    spawnParticles(x, y, color, count = 12, speed = 130) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.35 + Math.random() * 0.85);
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.28 + Math.random() * 0.25,
          maxLife: 0.53,
          size: 2 + Math.floor(Math.random() * 3),
          color,
        });
      }
    }

    spawnFloatingText(x, y, text, color = COLORS.CYAN) {
      this.floatingTexts.push({
        x,
        y,
        text,
        color,
        life: 0.9,
      });
    }

    triggerShake(intensity = 5, duration = 0.16) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }

    updateVFX(dt) {
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        if (this.shakeTimer === 0) this.shakeIntensity = 0;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 26 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    getSolidObstacles() {
      const solids = this.levelData.walls.slice();
      for (let i = 0; i < this.levelData.doors.length; i++) {
        const door = this.levelData.doors[i];
        if (door.isSolid()) {
          solids.push(door);
        }
      }
      return solids;
    }

    bindInput() {
      window.addEventListener("keydown", (e) => {
        this.sound.init();
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
          e.preventDefault();
        }
        if (e.repeat) return;

        if (e.code === "KeyP" || e.code === "Escape") {
          this.togglePause();
          return;
        }

        if (e.code === "KeyR") {
          const st = this.stateManager.currentState;
          if (st === STATES.WIN) {
            this.startCampaign();
          } else if (st !== STATES.MENU) {
            this.loadLevel(this.currentLevelNum, true);
          }
          return;
        }

        if (!this.keys.has(e.code)) {
          this.justPressed.add(e.code);
        }
        this.keys.add(e.code);
      });

      window.addEventListener("keyup", (e) => {
        this.keys.delete(e.code);
      });
    }

    loop(timestamp) {
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), MAX_DT);

      this.update(dt);
      this.render();

      requestAnimationFrame((ts) => this.loop(ts));
    }

    update(dt) {
      this.elapsedTime += dt;

      if (this.stateManager.currentState !== STATES.PLAYING) {
        this.justPressed.clear();
        return;
      }

      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.updateVFX(dt);
        this.justPressed.clear();
        return;
      }

      if (this.capNoticeTimer > 0) {
        this.capNoticeTimer = Math.max(0, this.capNoticeTimer - dt);
      }
      this.timeSurvived += dt;
      this.timeLeft = Math.max(0, this.timeLeft - dt);

      if (this.levelData.energyDrainPerSec > 0) {
        this.player.energy = Math.max(0, this.player.energy - this.levelData.energyDrainPerSec * dt);
        if (this.player.energy <= 0) {
          this.triggerGameOver("Energy Core depleted in lockdown sector.");
          this.justPressed.clear();
          return;
        }
      }

      const solids = this.getSolidObstacles();
      this.player.update(dt, this.keys, solids);
      this.updateVFX(dt);

      if (this.player.isMoving && Math.random() < 0.35) {
        const bx = this.player.x - Math.cos(this.player.angle) * 14;
        const by = this.player.y - Math.sin(this.player.angle) * 14;
        this.particles.push({
          x: bx + (Math.random() - 0.5) * 4,
          y: by + (Math.random() - 0.5) * 4,
          vx: -Math.cos(this.player.angle) * 35,
          vy: -Math.sin(this.player.angle) * 35,
          life: 0.18,
          maxLife: 0.18,
          size: 3,
          color: COLORS.CYAN,
        });
      }

      if (this.keys.has("Space")) {
        if (this.player.canShoot()) {
          this.player.consumeShot();
          this.sound.playerShoot();
          const mx = this.player.x + Math.cos(this.player.angle) * 18;
          const my = this.player.y + Math.sin(this.player.angle) * 18;
          this.projectiles.spawn(mx, my, this.player.angle, 500, {
            owner: "player",
            damage: 25,
            color: COLORS.CYAN,
          });
        } else if (this.justPressed.has("Space") && this.player.ammo <= 0) {
          this.sound.emptyClip();
          this.spawnFloatingText(this.player.x, this.player.y - 18, "NO AMMO!", COLORS.AMBER);
        }
      }

      this.projectiles.update(dt, solids, (hx, hy, color) => {
        this.spawnParticles(hx, hy, color, 5, 80);
      });

      for (let i = 0; i < this.levelData.switches.length; i++) {
        this.levelData.switches[i].update(dt);
      }

      for (let i = 0; i < this.levelData.doors.length; i++) {
        this.levelData.doors[i].update(dt, this.levelData.switches, this.sound);
      }

      for (let i = 0; i < this.levelData.lasers.length; i++) {
        const laser = this.levelData.lasers[i];
        laser.update(dt, this.levelData.switches);
        if (laser.hitsPlayer(this.player) && this.player.takeDamage(laser.damage)) {
          this.sound.hit();
          this.triggerShake(6, 0.18);
          this.spawnParticles(this.player.x, this.player.y, COLORS.RED, 12, 140);
          this.spawnFloatingText(this.player.x, this.player.y - 16, `-${laser.damage} HP`, COLORS.RED);
        }
      }

      for (let i = 0; i < this.levelData.enemies.length; i++) {
        const enemy = this.levelData.enemies[i];
        enemy.update(dt, this.player, solids, this.projectiles, this.sound);
        if (enemy.alive && spritesOverlap(this.player, enemy)) {
          if (this.player.takeDamage(enemy.contactDamage)) {
            this.sound.hit();
            this.triggerShake(6, 0.18);
            this.spawnParticles(this.player.x, this.player.y, COLORS.RED, 12, 140);
            this.spawnFloatingText(this.player.x, this.player.y - 16, `-${enemy.contactDamage} HP`, COLORS.RED);
          }
        }
      }

      checkProjectileHits(
        this.projectiles,
        this.levelData.enemies,
        this.player,
        (killedEnemy) => {
          this.sound.explosion();
          this.triggerShake(4.5, 0.14);
          this.hitstopTimer = 0.03;
          this.spawnParticles(killedEnemy.x, killedEnemy.y, COLORS.AMBER, 18, 170);
          this.spawnParticles(killedEnemy.x, killedEnemy.y, COLORS.RED, 10, 110);
          const pts = killedEnemy.scoreValue ?? 100;
          this.kills += 1;
          this.score += pts;
          this.spawnFloatingText(killedEnemy.x, killedEnemy.y - 14, `+${pts}`, COLORS.GREEN);

          if (killedEnemy.type === "turret" || killedEnemy.type === "hunter") {
            const dropType = killedEnemy.type === "hunter" ? "ammo" : "energy";
            const dropAmount = dropType === "ammo" ? 3 : 16;
            this.levelData.pickups.push(
              new Pickup(dropType, killedEnemy.x, killedEnemy.y, dropAmount, { respawnDelay: 0 })
            );
          }
        },
        (dmg) => {
          this.sound.hit();
          this.triggerShake(5, 0.15);
          this.spawnParticles(this.player.x, this.player.y, COLORS.RED, 10, 120);
          this.spawnFloatingText(this.player.x, this.player.y - 16, `-${dmg} HP`, COLORS.RED);
        }
      );

      for (let i = 0; i < this.levelData.pickups.length; i++) {
        const pickup = this.levelData.pickups[i];
        pickup.update(dt);
        const result = pickup.tryCollect(this.player);
        if (result.collected) {
          this.sound.pickup();
          this.score += 35;
          const label =
            result.type === "health"
              ? `+${result.gained} HP`
              : result.type === "energy"
              ? `+${result.gained} EN`
              : `+${result.gained} AMMO`;
          const col =
            result.type === "health"
              ? COLORS.GREEN
              : result.type === "energy"
              ? COLORS.CYAN
              : COLORS.AMBER;
          this.spawnParticles(pickup.x, pickup.y, col, 10, 95);
          this.spawnFloatingText(pickup.x, pickup.y - 12, label, col);
        } else if (result.reason === "CAP" && this.capNoticeTimer <= 0) {
          this.capNoticeTimer = 0.9;
          this.spawnFloatingText(pickup.x, pickup.y - 12, "CAP FULL", COLORS.PURPLE);
        }
      }

      const wasShielded = this.levelData.core.shielded;
      this.levelData.core.update(dt, this.levelData.switches);
      if (wasShielded && !this.levelData.core.shielded) {
        this.sound.coreShieldDown();
        this.spawnFloatingText(this.levelData.core.x, this.levelData.core.y - 34, "CORE EXPOSED!", COLORS.CYAN);
      }

      if (this.timeLeft > 0 && this.timeLeft <= 10) {
        const sec = Math.ceil(this.timeLeft);
        if (sec !== this.lastWarningSec) {
          this.lastWarningSec = sec;
          this.sound.warningBeep();
        }
      }

      if (this.justPressed.has("KeyE")) {
        this.handleInteract();
      }

      this.hud.update(this.player, this.levelData, this.timeLeft, this.score);

      if (this.player.hp <= 0) {
        this.triggerGameOver("Hull integrity dropped to zero.");
      } else if (this.timeLeft <= 0) {
        this.triggerGameOver("Lockdown countdown expired.");
      }

      this.justPressed.clear();
    }

    handleInteract() {
      for (let i = 0; i < this.levelData.switches.length; i++) {
        const sw = this.levelData.switches[i];
        if (!sw.activated && sw.isPlayerInRange(this.player)) {
          if (sw.activate()) {
            this.sound.switchActivate();
            this.switchesTripped += 1;
            this.score += 150;
            this.spawnParticles(sw.x, sw.y, COLORS.GREEN, 14, 120);
            this.spawnFloatingText(sw.x, sw.y - 18, "SWITCH ON +150", COLORS.GREEN);
          }
          return;
        }
      }

      if (this.levelData.core.tryDisable(this.player)) {
        this.sound.coreDisabled();
        this.spawnParticles(this.levelData.core.x, this.levelData.core.y, COLORS.CYAN, 26, 180);
        const timeBonus = Math.round(this.timeLeft * 10);
        this.score += 400 + timeBonus;
        this.hud.update(this.player, this.levelData, this.timeLeft, this.score);

        const stats = {
          score: this.score,
          kills: this.kills,
          switches: this.switchesTripped,
          timeSurvived: this.timeSurvived,
        };

        if (this.currentLevelNum === 1) {
          this.stateManager.setState(STATES.LEVEL_COMPLETE, { stats });
        } else {
          this.stateManager.setState(STATES.WIN, { stats });
        }
      }
    }

    triggerGameOver(reason) {
      this.sound.gameOver();
      this.stateManager.setState(STATES.GAMEOVER, {
        reason,
        stats: {
          score: this.score,
          kills: this.kills,
          switches: this.switchesTripped,
          timeSurvived: this.timeSurvived,
        },
      });
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      if (this.shakeTimer > 0) {
        const sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
        const sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
        ctx.translate(Math.round(sx), Math.round(sy));
      }

      ctx.drawImage(this.floorCanvas, 0, 0);

      if (!this.levelData) {
        ctx.restore();
        return;
      }

      // Power conduits linking switches to doors and G0167 Core
      if (this.levelData.conduits) {
        const switchesDone = this.levelData.switches.filter((s) => s.activated).length;
        const allSwitches = switchesDone === this.levelData.switches.length;
        for (let i = 0; i < this.levelData.conduits.length; i++) {
          const pts = this.levelData.conduits[i];
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let p = 1; p < pts.length; p++) {
            ctx.lineTo(pts[p].x, pts[p].y);
          }
          ctx.strokeStyle = allSwitches ? "rgba(52, 211, 153, 0.35)" : "rgba(0, 240, 255, 0.16)";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }

      // Outer containment border
      ctx.strokeStyle = COLORS.WALL_BORDER;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        WALL_THICKNESS,
        WALL_THICKNESS,
        CANVAS_WIDTH - WALL_THICKNESS * 2,
        CANVAS_HEIGHT - WALL_THICKNESS * 2
      );

      // Walls with futuristic inner bevel & neon edge
      for (let i = 0; i < this.levelData.walls.length; i++) {
        const w = this.levelData.walls[i];
        ctx.fillStyle = COLORS.WALL_FILL;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.fillStyle = "rgba(0, 240, 255, 0.08)";
        ctx.fillRect(w.x + 3, w.y + 3, Math.max(0, w.w - 6), Math.max(0, w.h - 6));
        ctx.strokeStyle = "rgba(0, 240, 255, 0.6)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      }

      // Doors & Lasers
      for (let i = 0; i < this.levelData.doors.length; i++) {
        this.levelData.doors[i].render(ctx);
      }
      for (let i = 0; i < this.levelData.lasers.length; i++) {
        this.levelData.lasers[i].render(ctx);
      }

      // Switches, Pickups, Core
      for (let i = 0; i < this.levelData.switches.length; i++) {
        this.levelData.switches[i].render(ctx, this.atlas, this.player);
      }
      for (let i = 0; i < this.levelData.pickups.length; i++) {
        this.levelData.pickups[i].render(ctx, this.atlas);
      }
      this.levelData.core.render(ctx, this.atlas, this.player);

      // Enemies, Projectiles, Player
      for (let i = 0; i < this.levelData.enemies.length; i++) {
        this.levelData.enemies[i].render(ctx, this.atlas);
      }
      this.projectiles.render(ctx);
      this.player.render(ctx, this.atlas);

      // Particles
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size * 0.5), Math.round(p.y - p.size * 0.5), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Floating combat/pickup texts
      ctx.font = "bold 11px Consolas, monospace";
      ctx.textAlign = "center";
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const ft = this.floatingTexts[i];
        ctx.globalAlpha = Math.min(1, ft.life * 1.4);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      }
      ctx.globalAlpha = 1;

      this.hud.renderCanvasHints(ctx, this.levelData);
      ctx.restore();
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.game = new RogueRobotGame();
  });
})();
