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
      timeLimit: 100,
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
    const walls = [
      // West wing baffles
      { x: 22, y: 192, w: 158, h: 22 },
      { x: 22, y: 386, w: 158, h: 22 },

      // Security Wall 1 (Door A at y: 245..355)
      { x: 270, y: 22, w: 24, h: 223 },
      { x: 270, y: 355, w: 24, h: 223 },

      // Central hall cover pillars
      { x: 445, y: 150, w: 30, h: 95 },
      { x: 445, y: 355, w: 30, h: 95 },

      // Security Wall 2 / Core Vault (Door B at y: 245..355)
      { x: 695, y: 22, w: 24, h: 223 },
      { x: 695, y: 355, w: 24, h: 223 },
    ];

    const switches = [
      new SwitchNode("SW-1", 85, 95, { label: "GATE-A SW-1", targetIds: ["DOOR-A"] }),
      new SwitchNode("SW-2", 625, 85, { label: "VAULT SW-2", targetIds: ["DOOR-B"] }),
      new SwitchNode("SW-3", 625, 515, { label: "VAULT SW-3", targetIds: ["DOOR-B"] }),
    ];

    const doors = [
      new SecurityDoor("DOOR-A", 270, 245, 24, 110, {
        requiredSwitches: ["SW-1"],
        label: "SW-1",
      }),
      new SecurityDoor("DOOR-B", 695, 245, 24, 110, {
        requiredSwitches: ["SW-2", "SW-3"],
        label: "SW2+3",
      }),
    ];

    const lasers = [
      new LaserBarrier(555, 26, 555, 165, {
        cycle: 2.6,
        activeRatio: 0.58,
        disabledBySwitch: "SW-2",
        damage: 22,
      }),
      new LaserBarrier(555, 435, 555, 574, {
        cycle: 2.6,
        activeRatio: 0.58,
        offset: 1.3,
        disabledBySwitch: "SW-3",
        damage: 22,
      }),
    ];

    const enemies = [
      new PatrolBot(
        [
          { x: 215, y: 95 },
          { x: 215, y: 495 },
        ],
        { patrolSpeed: 88, alertSpeed: 135, detectRange: 215, hp: 55 }
      ),
      new PatrolBot(
        [
          { x: 355, y: 95 },
          { x: 515, y: 95 },
          { x: 515, y: 280 },
          { x: 355, y: 280 },
        ],
        { patrolSpeed: 94, alertSpeed: 142, detectRange: 225, hp: 60 }
      ),
      new HunterBot(
        [
          { x: 355, y: 500 },
          { x: 520, y: 500 },
          { x: 520, y: 330 },
        ],
        { patrolSpeed: 98, chaseSpeed: 158, detectRange: 270, hp: 75 }
      ),
      new AutomatedTurret(610, 300, {
        range: 255,
        fireInterval: 1.15,
        projSpeed: 315,
        damage: 16,
        hp: 80,
      }),
      new AutomatedTurret(795, 130, {
        range: 265,
        fireInterval: 1.1,
        projSpeed: 325,
        damage: 18,
        hp: 85,
      }),
      new AutomatedTurret(795, 470, {
        range: 265,
        fireInterval: 1.1,
        projSpeed: 325,
        damage: 18,
        hp: 85,
      }),
      new HunterBot(
        [
          { x: 845, y: 175 },
          { x: 845, y: 425 },
        ],
        { patrolSpeed: 102, chaseSpeed: 162, detectRange: 250, hp: 75 }
      ),
    ];

    // Finite scarce resources with strict cap enforcement
    const pickups = [
      new Pickup("ammo", 85, 505, 6, { respawnDelay: 0 }),
      new Pickup("ammo", 365, 85, 6, { respawnDelay: 0 }),
      new Pickup("health", 365, 515, 25, { respawnDelay: 0 }),
      new Pickup("energy", 395, 300, 28, { respawnDelay: 0 }),
      new Pickup("ammo", 515, 515, 6, { respawnDelay: 0 }),
      new Pickup("health", 770, 75, 25, { respawnDelay: 0 }),
      new Pickup("energy", 770, 525, 28, { respawnDelay: 0 }),
      new Pickup("ammo", 760, 300, 6, { respawnDelay: 0 }),
    ];

    const core = new ControlCore(910, 300, {
      requiredSwitches: ["SW-1", "SW-2", "SW-3"],
      label: "G0167 CORE",
    });

    return {
      number: 2,
      title: "LEVEL 2: CORE VAULT LOCKDOWN",
      subtitle: "Strict Resource Cap // Limited Ammo",
      timeLimit: 120,
      spawn: { x: 80, y: 300 },
      playerConfig: {
        maxHp: 100,
        startHp: 100,
        maxEnergy: 80, // Strict cap
        startEnergy: 80,
        maxAmmo: 18, // Strict limited ammo cap
        startAmmo: 15,
        strictCap: true,
      },
      energyDrainPerSec: 1.0,
      walls,
      switches,
      doors,
      lasers,
      enemies,
      pickups,
      core,
      hints: [],
      conduits: [
        [
          { x: 85, y: 95 },
          { x: 282, y: 95 },
          { x: 282, y: 245 },
        ],
        [
          { x: 625, y: 85 },
          { x: 707, y: 85 },
          { x: 707, y: 245 },
        ],
        [
          { x: 625, y: 515 },
          { x: 707, y: 515 },
          { x: 707, y: 355 },
        ],
        [
          { x: 719, y: 300 },
          { x: 910, y: 300 },
        ],
      ],
    };
  }

  return {
    buildLevel,
  };
})();
