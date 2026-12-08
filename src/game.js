(() => {
  "use strict";

  const { CANVAS_WIDTH, CANVAS_HEIGHT, MAX_DT, COLORS } = window.RR.CONSTANTS;
  const STATES = window.RR.STATES;
  const Sprites = window.RR.Sprites;
  const SoundEngine = window.RR.Audio;
  const Player = window.RR.Player;
  const { ProjectileManager } = window.RR.Projectiles;
  const { PatrolBot, AutomatedTurret, checkProjectileHits } = window.RR.Enemies;
  const { SwitchNode } = window.RR.Interactables;
  const { spritesOverlap } = window.RR.Collision;

  class RogueRobotGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.ctx = this.canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;

      this.sound = new SoundEngine();
      this.atlas = Sprites.createAtlas();
      this.state = STATES.PLAYING;
      this.elapsedTime = 0;
      this.keys = new Set();
      this.justPressed = new Set();

      this.player = new Player(120, CANVAS_HEIGHT * 0.5);
      this.projectiles = new ProjectileManager();
      this.switches = [new SwitchNode("SW-A", 280, 160, { label: "SW-A" })];
      this.enemies = [
        new PatrolBot([
          { x: 480, y: 180 },
          { x: 480, y: 420 },
        ]),
        new AutomatedTurret(720, 200),
      ];
      this.walls = [];

      this.bindInput();
      this.lastTimestamp = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    bindInput() {
      window.addEventListener("keydown", (e) => {
        this.sound.init();
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
          e.preventDefault();
        }
        if (!this.keys.has(e.code)) {
          this.justPressed.add(e.code);
        }
        this.keys.add(e.code);
      });

      const soundBtn = document.getElementById("btn-sound");
      if (soundBtn) {
        soundBtn.addEventListener("click", () => {
          this.sound.init();
          const muted = this.sound.toggleMute();
          soundBtn.textContent = muted ? "🔇" : "🔊";
        });
      }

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
      if (this.state === STATES.PLAYING) {
        this.player.update(dt, this.keys, this.walls);
        if (this.keys.has("Space") && this.player.canShoot()) {
          this.player.consumeShot();
          this.sound.playerShoot();
          const muzzleX = this.player.x + Math.cos(this.player.angle) * 18;
          const muzzleY = this.player.y + Math.sin(this.player.angle) * 18;
          this.projectiles.spawn(muzzleX, muzzleY, this.player.angle, 480, {
            owner: "player",
            damage: 25,
            color: COLORS.CYAN,
          });
        }
        this.projectiles.update(dt, this.walls);
        for (let i = 0; i < this.enemies.length; i++) {
          const enemy = this.enemies[i];
          enemy.update(dt, this.player, this.walls, this.projectiles, this.sound);
          if (enemy.alive && spritesOverlap(this.player, enemy)) {
            if (this.player.takeDamage(enemy.contactDamage)) {
              this.sound.hit();
            }
          }
        }
        for (let i = 0; i < this.switches.length; i++) {
          this.switches[i].update(dt);
        }
        if (this.justPressed.has("KeyE")) {
          this.handleInteract();
        }
        checkProjectileHits(
          this.projectiles,
          this.enemies,
          this.player,
          () => this.sound.explosion(),
          () => this.sound.hit()
        );
      }
      this.justPressed.clear();
    }

    handleInteract() {
      for (let i = 0; i < this.switches.length; i++) {
        const sw = this.switches[i];
        if (!sw.activated && sw.isPlayerInRange(this.player)) {
          if (sw.activate()) {
            this.sound.switchActivate();
          }
          return;
        }
      }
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

      for (let i = 0; i < this.switches.length; i++) {
        this.switches[i].render(ctx, this.atlas, this.player);
      }
      for (let i = 0; i < this.enemies.length; i++) {
        this.enemies[i].render(ctx, this.atlas);
      }
      this.projectiles.render(ctx);
      this.player.render(ctx, this.atlas);
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.game = new RogueRobotGame();
  });
})();
