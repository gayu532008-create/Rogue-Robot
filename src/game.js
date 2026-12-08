(() => {
  "use strict";

  const { CANVAS_WIDTH, CANVAS_HEIGHT, MAX_DT, COLORS } = window.RR.CONSTANTS;
  const STATES = window.RR.STATES;

  class RogueRobotGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.ctx = this.canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;

      this.state = STATES.MENU;
      this.elapsedTime = 0;
      this.lastTimestamp = performance.now();

      requestAnimationFrame((ts) => this.loop(ts));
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
    }

    render() {
      const ctx = this.ctx;
      ctx.fillStyle = COLORS.BG;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Subtle animated pixel grid
      ctx.strokeStyle = COLORS.GRID_LINE;
      ctx.lineWidth = 1;
      const step = 32;
      for (let x = 0; x <= CANVAS_WIDTH; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, CANVAS_HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y <= CANVAS_HEIGHT; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(CANVAS_WIDTH, y + 0.5);
        ctx.stroke();
      }

      // Scanline sweep accent
      const scanY = (this.elapsedTime * 70) % CANVAS_HEIGHT;
      ctx.fillStyle = "rgba(0, 240, 255, 0.035)";
      ctx.fillRect(0, scanY, CANVAS_WIDTH, 3);
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.game = new RogueRobotGame();
  });
})();
