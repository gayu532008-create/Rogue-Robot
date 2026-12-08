window.RR = window.RR || {};

window.RR.Sprites = (() => {
  "use strict";

  const PALETTE = {
    ".": null,
    k: "#090f1d", // dark outline
    s: "#1e293b", // dark steel
    m: "#475569", // mid steel
    l: "#94a3b8", // light armor
    w: "#f8fafc", // white highlight
    c: "#00f0ff", // neon cyan
    b: "#0284c7", // deep cyan/blue
    r: "#ff2a5f", // neon red
    d: "#991b1b", // dark red
    p: "#b44cff", // neon purple
    v: "#6d28d9", // deep violet
    g: "#34d399", // neon green
    e: "#059669", // dark emerald
    y: "#fbbf24", // neon amber/yellow
    o: "#d97706", // dark orange
  };

  function buildFrame(rows, scale = 2) {
    const h = rows.length;
    const w = rows[0].length;
    const canvas = document.createElement("canvas");
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        const color = PALETTE[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    return canvas;
  }

  function createAtlas() {
    // Player Rogue Robot (16x16 facing +X)
    const playerIdle = buildFrame([
      ".....kkkkkk.....",
      "....kssllssk....",
      "...ksmmmmmmsk...",
      "..kksllcccllsk..",
      ".kccsmmwwccwcck.",
      ".kbbksmmmcccwck.",
      "..kkssmlcccclsk.",
      "..kssmmccccmlsk.",
      "..kssmmccccmlsk.",
      "..kkssmlcccclsk.",
      ".kbbksmmmcccwck.",
      ".kccsmmwwccwcck.",
      "..kksllcccllsk..",
      "...ksmmmmmmsk...",
      "....kssllssk....",
      ".....kkkkkk.....",
    ]);

    const playerStepA = buildFrame([
      ".....kkkkkk.....",
      "....ksllllsk....",
      "...ksmmmmmmsk...",
      ".kkksllcccllsk..",
      "kccbsmmwwccwcck.",
      "kccbksmmmcccwck.",
      ".kkkssmlcccclsk.",
      "..kssmmccccmlsk.",
      "..kssmmccccmlsk.",
      "..kkssmlcccclsk.",
      ".kbbksmmmcccwck.",
      ".kccsmmwwccwcck.",
      "..kksllcccllsk..",
      "...ksmmmmmmsk...",
      "....kssllssk....",
      ".....kkkkkk.....",
    ]);

    const playerStepB = buildFrame([
      ".....kkkkkk.....",
      "....kssllssk....",
      "...ksmmmmmmsk...",
      "..kksllcccllsk..",
      ".kccsmmwwccwcck.",
      ".kbbksmmmcccwck.",
      "..kkssmlcccclsk.",
      "..kssmmccccmlsk.",
      "..kssmmccccmlsk.",
      ".kkkssmlcccclsk.",
      "kccbksmmmcccwck.",
      "kccbsmmwwccwcck.",
      ".kkksllcccllsk..",
      "...ksmmmmmmsk...",
      "....ksllllsk....",
      ".....kkkkkk.....",
    ]);

    // Patrol Drone (14x14 facing +X)
    const patrolIdle = buildFrame([
      "....kkkkkk....",
      "..kksllllskk..",
      ".ksddddddddsk.",
      ".ksdmmmmmmmsk.",
      "ksdmmkkkkmmrsk",
      "ksmmkywwykmrrk",
      "ksmmkywwykmrrk",
      "ksdmmkkkkmmrsk",
      ".ksdmmmmmmmsk.",
      ".ksddddddddsk.",
      "..kksllllskk..",
      "....kkkkkk....",
      ".....kcck.....",
      "......kk......",
    ]);

    const patrolAlert = buildFrame([
      "....kkkkkk....",
      "..kksrrrrskk..",
      ".ksdrrrrrrrdsk",
      ".ksdmmmmmmmsk.",
      "ksdmmkkkkmmrwk",
      "ksmmkrwwrkmwwk",
      "ksmmkrwwrkmwwk",
      "ksdmmkkkkmmrwk",
      ".ksdmmmmmmmsk.",
      ".ksdrrrrrrrdsk",
      "..kksrrrrskk..",
      "....kkkkkk....",
      ".....krrk.....",
      "......kk......",
    ]);

    // Hunter Mech (16x16 facing +X)
    const hunterA = buildFrame([
      "...kkk....kkk...",
      "..kpppk..kpppk..",
      ".ksddskkkkssllk.",
      ".ksmmmmmmmmsrrk.",
      "kppmmkddddkrrwk.",
      "kssmmkrrrrkrrwk.",
      "kssmmkrwwrkrrwk.",
      "kssmmkrwwrkrrwk.",
      "kssmmkrrrrkrrwk.",
      "kppmmkddddkrrwk.",
      ".ksmmmmmmmmsrrk.",
      ".ksddskkkkssllk.",
      "..kpppk..kpppk..",
      "...kkk....kkk...",
      "................",
      "................",
    ]);

    const hunterB = buildFrame([
      "..kkk......kkk..",
      ".kpppk....kpppk.",
      ".ksddskkkkssllk.",
      ".ksmmmmmmmmsrrk.",
      "kppmmkddddkrrwk.",
      "kssmmkrrrrkrrwk.",
      "kssmmkrwwrkrrwk.",
      "kssmmkrwwrkrrwk.",
      "kssmmkrrrrkrrwk.",
      "kppmmkddddkrrwk.",
      ".ksmmmmmmmmsrrk.",
      ".ksddskkkkssllk.",
      ".kpppk....kpppk.",
      "..kkk......kkk..",
      "................",
      "................",
    ]);

    // Automated Turret Base & Barrel (16x16)
    const turretBase = buildFrame([
      "....kkkkkkkk....",
      "..kksllllllskk..",
      ".ksmmmmmmmmmmsk.",
      ".ksmsskkkkssmsk.",
      "ksmmskkkkkksmsmk",
      "ksmkssmmmmssksmk",
      "ksmksmppppmsksmk",
      "ksmksmpwwpmsksmk",
      "ksmksmpwwpmsksmk",
      "ksmksmppppmsksmk",
      "ksmkssmmmmssksmk",
      "ksmmskkkkkksmsmk",
      ".ksmsskkkkssmsk.",
      ".ksmmmmmmmmmmsk.",
      "..kksllllllskk..",
      "....kkkkkkkk....",
    ]);

    const turretBarrel = buildFrame([
      "................",
      "................",
      "................",
      "....kkkkkk......",
      "...ksmmmmkkkkkk.",
      "...ksmrrrrwwwwrk",
      "...ksmrrrrrrrrrk",
      "...ksmrrrrrrrrrk",
      "...ksmrrrrwwwwrk",
      "...ksmmmmkkkkkk.",
      "....kkkkkk......",
      "................",
      "................",
      "................",
      "................",
      "................",
    ]);

    // Switch Off / On (12x12)
    const switchOff = buildFrame([
      "..kkkkkkkk..",
      ".kssssssssk.",
      "ksmllllllmsk",
      "ksmyyyyyymsk",
      "ksmyoooooysk",
      "ksmyoooooysk",
      "ksmyyyyyymsk",
      "ksmrrrrrrmsk",
      "ksmddddddsSk".replace("S", "s"),
      "ksmllllllmsk",
      ".kssssssssk.",
      "..kkkkkkkk..",
    ]);

    const switchOn = buildFrame([
      "..kkkkkkkk..",
      ".kssssssssk.",
      "ksmllllllmsk",
      "ksmggggggmsk",
      "ksmgeeeeegsk",
      "ksmgwwwwggsk",
      "ksmggggggmsk",
      "ksmccccccmsk",
      "ksmbbbbbbmsk",
      "ksmllllllmsk",
      ".kssssssssk.",
      "..kkkkkkkk..",
    ]);

    // G0167 Central Control Core (20x20)
    const coreShielded = buildFrame([
      "......kkkkkkkk......",
      "....kkppppppppkk....",
      "...kppssssssssppk...",
      "..kpssllllllllsspk..",
      ".kppsmmbbbbbbmmsppk.",
      ".kpsmbbccccccbbmspk.",
      "kpsmbccwwwwwwccbmskp",
      "kpsmbcwccccccwcbmskp",
      "kpsmbcwcppppcwcbmskp",
      "kpsmbcwcpwwpcwcbmskp",
      "kpsmbcwcpwwpcwcbmskp",
      "kpsmbcwcppppcwcbmskp",
      "kpsmbcwccccccwcbmskp",
      "kpsmbccwwwwwwccbmskp",
      ".kpsmbbccccccbbmspk.",
      ".kppsmmbbbbbbmmsppk.",
      "..kpssllllllllsspk..",
      "...kppssssssssppk...",
      "....kkppppppppkk....",
      "......kkkkkkkk......",
    ]);

    const coreVulnerable = buildFrame([
      "......kkkkkkkk......",
      "....kkrrrrrrrrkk....",
      "...krrssssssssrrk...",
      "..krssllllllllssrk..",
      ".krrsmmddddddmmsrrk.",
      ".krsmddrrrrrrddmsrk.",
      "krsmddryyyyyyrddmsrk",
      "krsmddrywwwwyrddmsrk",
      "krsmddryrrrrryddmsrk",
      "krsmddryrwwryrddmsrk",
      "krsmddryrwwryrddmsrk",
      "krsmddryrrrrryddmsrk",
      "krsmddrywwwwyrddmsrk",
      "krsmddryyyyyyrddmsrk",
      ".krsmddrrrrrrddmsrk.",
      ".krrsmmddddddmmsrrk.",
      "..krssllllllllssrk..",
      "...krrssssssssrrk...",
      "....kkrrrrrrrrkk....",
      "......kkkkkkkk......",
    ]);

    const coreDisabled = buildFrame([
      "......kkkkkkkk......",
      "....kksssssssskk....",
      "...kssssssssssssk...",
      "..ksssmmmmmmmmsssk..",
      ".kssmmssssssssmmssk.",
      ".ksmsskkkkkkkkssmsk.",
      "ksmskksssssssskksmsk",
      "ksmskssmmmmmmssksmsk",
      "ksmsksmssssssmsksmsk",
      "ksmsksmsskkssmsksmsk",
      "ksmsksmsskkssmsksmsk",
      "ksmsksmssssssmsksmsk",
      "ksmskssmmmmmmssksmsk",
      "ksmskksssssssskksmsk",
      ".ksmsskkkkkkkkssmsk.",
      ".kssmmssssssssmmssk.",
      "..ksssmmmmmmmmsssk..",
      "...kssssssssssssk...",
      "....kksssssssskk....",
      "......kkkkkkkk......",
    ]);

    // Pickups (10x10)
    const pickupHealth = buildFrame([
      ".kkkkkkkk.",
      "kssssssssk",
      "kslwwwwlsk",
      "kslwggwlsk",
      "ksggggggsk",
      "ksggggggsk",
      "kslwggwlsk",
      "kslwwwwlsk",
      "kssssssssk",
      ".kkkkkkkk.",
    ]);

    const pickupEnergy = buildFrame([
      ".kkkkkkkk.",
      "kssssssssk",
      "ksbbbbbbdk".replace("d", "s"),
      "ksbccccbsk",
      "ksbcwwcbsk",
      "ksbcwwcbsk",
      "ksbccccbsk",
      "ksbbbbbbdk".replace("d", "s"),
      "kssssssssk",
      ".kkkkkkkk.",
    ]);

    const pickupAmmo = buildFrame([
      ".kkkkkkkk.",
      "kssssssssk",
      "ksoooooosk",
      "ksoyyyyosk",
      "ksoywyyosk",
      "ksoywyyosk",
      "ksoyyyyosk",
      "ksoooooosk",
      "kssssssssk",
      ".kkkkkkkk.",
    ]);

    return {
      player: [playerIdle, playerStepA, playerStepB],
      patrol: [patrolIdle, patrolAlert],
      hunter: [hunterA, hunterB],
      turretBase,
      turretBarrel,
      switchOff,
      switchOn,
      coreShielded,
      coreVulnerable,
      coreDisabled,
      pickupHealth,
      pickupEnergy,
      pickupAmmo,
    };
  }

  return {
    createAtlas,
  };
})();
