window.RR = window.RR || {};

window.RR.StateManager = (() => {
  "use strict";

  const STATES = window.RR.STATES;

  class StateManager {
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.currentState = STATES.MENU;

      this.screens = {
        [STATES.MENU]: document.getElementById("screen-menu"),
        [STATES.LEVEL_COMPLETE]: document.getElementById("screen-level1-complete"),
        [STATES.PAUSED]: document.getElementById("screen-pause"),
        [STATES.WIN]: document.getElementById("screen-win"),
        [STATES.GAMEOVER]: document.getElementById("screen-gameover"),
      };

      this.l1StatsEl = document.getElementById("l1-stats");
      this.winStatsEl = document.getElementById("win-stats");
      this.gameoverStatsEl = document.getElementById("gameover-stats");
      this.gameoverReasonEl = document.getElementById("gameover-reason");
      this.pauseLevelInfoEl = document.getElementById("pause-level-info");

      this.bindButtons();
      this.setState(STATES.MENU);
    }

    bindButtons() {
      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el && fn) el.addEventListener("click", fn);
      };

      bind("btn-start", () => this.callbacks.onStartCampaign());
      bind("btn-next-level", () => this.callbacks.onNextLevel());
      bind("btn-replay-l1", () => this.callbacks.onRestartCampaign());
      bind("btn-l1-menu", () => this.callbacks.onMainMenu());
      bind("btn-resume", () => this.callbacks.onResume());
      bind("btn-restart-pause", () => this.callbacks.onRestartLevel());
      bind("btn-pause-menu", () => this.callbacks.onMainMenu());
      bind("btn-play-again", () => this.callbacks.onRestartCampaign());
      bind("btn-win-menu", () => this.callbacks.onMainMenu());
      bind("btn-retry", () => this.callbacks.onRestartLevel());
      bind("btn-retry-l1", () => this.callbacks.onRestartCampaign());
      bind("btn-gameover-menu", () => this.callbacks.onMainMenu());
    }

    setState(nextState, details = {}) {
      this.currentState = nextState;

      Object.values(this.screens).forEach((el) => {
        if (el) el.classList.remove("active");
      });

      const activeScreen = this.screens[nextState];
      if (activeScreen) {
        activeScreen.classList.add("active");
      }

      if (nextState === STATES.PAUSED && this.pauseLevelInfoEl) {
        this.pauseLevelInfoEl.textContent = `Current Sector: Level ${details.levelNumber ?? 1}`;
      }

      if (nextState === STATES.LEVEL_COMPLETE && this.l1StatsEl) {
        this.renderStats(this.l1StatsEl, details.stats);
      }

      if (nextState === STATES.WIN && this.winStatsEl) {
        this.renderStats(this.winStatsEl, details.stats);
      }

      if (nextState === STATES.GAMEOVER) {
        if (this.gameoverReasonEl && details.reason) {
          this.gameoverReasonEl.textContent = details.reason;
        }
        if (this.gameoverStatsEl) {
          this.renderStats(this.gameoverStatsEl, details.stats);
        }
      }
    }

    renderStats(container, stats = {}) {
      const items = [
        { label: "SCORE", value: String(Math.floor(stats.score ?? 0)).padStart(4, "0") },
        { label: "DEFENSES DESTROYED", value: String(stats.kills ?? 0) },
        { label: "SWITCHES TRIPPED", value: String(stats.switches ?? 0) },
        { label: "TIME SURVIVED", value: `${Math.round(stats.timeSurvived ?? 0)}s` },
      ];
      container.innerHTML = items
        .map(
          (item) => `
          <div class="stat-summary-card">
            <span class="label">${item.label}</span>
            <span class="value">${item.value}</span>
          </div>`
        )
        .join("");
    }
  }

  return StateManager;
})();
