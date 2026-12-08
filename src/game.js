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

      this.keys = new Set();
      this.justPressed = new Set();
      this.elapsedTime = 0;

      this.currentLevelNum = 1;
      this.score = 0;
      this.levelStartScore = 0;
      this.kills = 0;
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

    startCampaign() {
      this.sound.init();
      this.score = 0;
      this.kills = 0;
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
      this.sound.init();
      this.currentLevelNum = levelNum;
      if (isRetry) {
        this.score = levelNum === 1 ? 0 : this.levelStartScore;
      } else {
        this.levelStartScore = this.score;
      }

      this.levelData = buildLevel(levelNum);
      this.player = new Player(
        this.levelData.spawn.x,
        this.levelData.spawn.y,
        this.levelData.playerConfig
      );
      this.projectiles.clear();
      this.timeLeft = this.levelData.timeLimit;
      this.hud.update(this.player, this.levelData, this.timeLeft, this.score);
      this.stateManager.setState(STATES.PLAYING);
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
        }
      }

      this.projectiles.update(dt, solids);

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
        }
      }

      for (let i = 0; i < this.levelData.enemies.length; i++) {
        const enemy = this.levelData.enemies[i];
        enemy.update(dt, this.player, solids, this.projectiles, this.sound);
        if (enemy.alive && spritesOverlap(this.player, enemy)) {
          if (this.player.takeDamage(enemy.contactDamage)) {
            this.sound.hit();
          }
        }
      }

      checkProjectileHits(
        this.projectiles,
        this.levelData.enemies,
        this.player,
        (killedEnemy) => {
          this.sound.explosion();
          this.kills += 1;
          this.score += killedEnemy.scoreValue ?? 100;
        },
        () => this.sound.hit()
      );

      for (let i = 0; i < this.levelData.pickups.length; i++) {
        const pickup = this.levelData.pickups[i];
        pickup.update(dt);
        const result = pickup.tryCollect(this.player);
        if (result.collected) {
          this.sound.pickup();
          this.score += 35;
        }
      }

      this.levelData.core.update(dt, this.levelData.switches);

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
            this.score += 150;
          }
          return;
        }
      }

      if (this.levelData.core.tryDisable(this.player)) {
        this.sound.coreDisabled();
        const timeBonus = Math.round(this.timeLeft * 10);
        this.score += 400 + timeBonus;
        this.hud.update(this.player, this.levelData, this.timeLeft, this.score);

        const stats = {
          score: this.score,
          kills: this.kills,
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
          timeSurvived: this.timeSurvived,
        },
      });
    }

    render() {
      const ctx = this.ctx;
      ctx.fillStyle = COLORS.BG;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.strokeStyle = COLORS.GRID_LINE;
      ctx.lineWidth = 1;
      for (let x = 0; x <= CANVAS_WIDTH; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, CANVAS_HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y <= CANVAS_HEIGHT; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(CANVAS_WIDTH, y + 0.5);
        ctx.stroke();
      }

      if (!this.levelData) return;

      // Outer containment border
      ctx.strokeStyle = COLORS.WALL_BORDER;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        WALL_THICKNESS,
        WALL_THICKNESS,
        CANVAS_WIDTH - WALL_THICKNESS * 2,
        CANVAS_HEIGHT - WALL_THICKNESS * 2
      );

      // Walls
      for (let i = 0; i < this.levelData.walls.length; i++) {
        const w = this.levelData.walls[i];
        ctx.fillStyle = COLORS.WALL_FILL;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = "rgba(0, 240, 255, 0.55)";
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

      this.hud.renderCanvasHints(ctx, this.levelData);
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.game = new RogueRobotGame();
  });
})();
