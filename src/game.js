(() => {
  "use strict";

  const { CANVAS_WIDTH, CANVAS_HEIGHT } = window.RR.CONSTANTS;

  class RogueRobotGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.ctx = this.canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;
      this.renderBootstrapFrame();
    }

    renderBootstrapFrame() {
      this.ctx.fillStyle = "#060b17";
      this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.game = new RogueRobotGame();
  });
})();
