window.RR = window.RR || {};

window.RR.Levels = (() => {
  "use strict";

  const { PatrolBot, HunterBot, AutomatedTurret } = window.RR.Enemies;
  const { SwitchNode, SecurityDoor, LaserBarrier, ControlCore, Pickup } = window.RR.Interactables;

  function buildLevel(levelNumber) {
    if (levelNumber === 1) {
      return buildLevel1();
    }
    return buildLevel2();
  }

  function buildLevel1() {
    const walls = [
      // Left bay dividers with wide central doorway
      { x: 230, y: 22, w: 24, h: 185 },
      { x: 230, y: 393, w: 24, h: 185 },
      // Mid-room tactical cover pillars
      { x: 430, y: 155, w: 30, h: 90 },
      { x: 430, y: 355, w: 30, h: 90 },
      // Core wing barrier wall (top & bottom passages remain open)
      { x: 675, y: 195, w: 24, h: 210 },
    ];

    const switches = [
      new SwitchNode("SW-1", 560, 100, {
        label: "OVERRIDE SW-1",
        targetIds: ["CORE-1"],
      }),
    ];

    const doors = [];

    const lasers = [
      new LaserBarrier(687, 26, 687, 192, {
        cycle: 3.4,
        activeRatio: 0.52,
        disabledBySwitch: "SW-1",
        damage: 16,
      }),
    ];

    const enemies = [
      new PatrolBot(
        [
          { x: 340, y: 100 },
          { x: 340, y: 500 },
          { x: 550, y: 500 },
          { x: 550, y: 100 },
        ],
        { patrolSpeed: 72, alertSpeed: 112, detectRange: 195, hp: 50 }
      ),
      new AutomatedTurret(765, 130, {
        range: 250,
        fireInterval: 1.55,
        projSpeed: 265,
        damage: 14,
        hp: 75,
      }),
      new AutomatedTurret(765, 470, {
        range: 250,
        fireInterval: 1.65,
        projSpeed: 265,
        damage: 14,
        hp: 75,
      }),
    ];

    const pickups = [
      new Pickup("ammo", 145, 140, 12, { respawnDelay: 12 }),
      new Pickup("health", 145, 460, 30, { respawnDelay: 14 }),
      new Pickup("energy", 345, 300, 30, { respawnDelay: 12 }),
      new Pickup("ammo", 560, 495, 12, { respawnDelay: 12 }),
      new Pickup("health", 845, 95, 30, { respawnDelay: 15 }),
    ];

    const core = new ControlCore(900, 300, {
      requiredSwitches: ["SW-1"],
      label: "G0167 CORE",
    });

    const hints = [
      { x: 120, y: 190, text: "MOVE: WASD / ARROWS" },
      { x: 120, y: 415, text: "SHOOT: SPACEBAR" },
      { x: 560, y: 55, text: "PRESS [E] TO DROP CORE SHIELD" },
      { x: 880, y: 235, text: "DISABLE G0167 CORE [E]" },
    ];

    return {
      number: 1,
      title: "LEVEL 1: STARTER SURVIVAL",
      subtitle: "Guided Facility Wing",
      timeLimit: 105,
      spawn: { x: 95, y: 300 },
      playerConfig: {
        maxHp: 100,
        startHp: 100,
        maxEnergy: 100,
        startEnergy: 100,
        maxAmmo: 36,
        startAmmo: 30,
        strictCap: false,
      },
      energyDrainPerSec: 0,
      walls,
      switches,
      doors,
      lasers,
      enemies,
      pickups,
      core,
      hints,
      conduits: [
        [
          { x: 560, y: 100 },
          { x: 687, y: 100 },
        ],
        [
          { x: 560, y: 100 },
          { x: 560, y: 300 },
          { x: 900, y: 300 },
        ],
      ],
    };
  }

  function buildLevel2() {
    // Placeholder until Commit 16 builds full Level 2
    return buildLevel1();
  }

  return {
    buildLevel,
  };
})();
