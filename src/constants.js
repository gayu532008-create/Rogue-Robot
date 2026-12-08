window.RR = window.RR || {};

window.RR.STATES = {
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  WIN: "WIN",
  GAMEOVER: "GAMEOVER",
};

window.RR.CONSTANTS = {
  CANVAS_WIDTH: 1000,
  CANVAS_HEIGHT: 600,
  WALL_THICKNESS: 22,
  TILE_SIZE: 32,
  MAX_DT: 0.05,
  COLORS: {
    BG: "#060b17",
    GRID_LINE: "rgba(0, 240, 255, 0.06)",
    WALL_FILL: "#121d36",
    WALL_BORDER: "#00f0ff",
    CYAN: "#00f0ff",
    RED: "#ff2a5f",
    PURPLE: "#b44cff",
    GREEN: "#34d399",
    AMBER: "#fbbf24",
  },
  PLAYER: {
    WIDTH: 28,
    HEIGHT: 28,
    SPEED: 225,
    ACCEL: 1800,
    FRICTION: 1400,
    MAX_HP: 100,
    MAX_ENERGY: 100,
    FIRE_COOLDOWN: 0.22,
    INTERACT_RADIUS: 52,
    INVULN_TIME: 0.75,
  },
};
