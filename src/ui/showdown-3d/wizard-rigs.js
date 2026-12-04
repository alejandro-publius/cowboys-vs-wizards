// Wizard faction rigs. Origin on ground (y=0), y up, +z faces camera.
const P = Math.PI;
const C = {
  bone: 0xe6dcc2,
  boneD: 0xb3a27e,
  dark: 0x16101c,
  violet: 0x5e2a8c,
  violetD: 0x3e1a5e,
  rust: 0xa4532a,
  steel: 0xc6ccd6,
  iron: 0x474c55,
  robe: 0x73528f,
  purple: 0x815597,
  gold: 0xe8b830,
  skin: 0xf0c8a0,
  beard: 0xf6f4ee,
  wood: 0x7a4a24,
  cyan: 0x78e797,
  pink: 0xff5cf0,
  magenta: 0xd8288e,
  magentaD: 0x8e1660,
  lime: 0xa8ff1e,
  twig: 0x6b4a2a,
  pump: 0xcb743b,
  pumpD: 0x9b4831,
  fire: 0x9dec79,
  spark: 0xfff070,
};

// glow falls back to a plain piece if the builder lacks b.glow
const glow = (b, ...a) => (b.glow ? b.glow(...a) : b.piece(...a));
// stick from (x1,y1) to (x2,y2) in the xy plane at depth z
const limb = (b, kind, hex, x1, y1, x2, y2, z, t, d = t) => {
  const dx = x2 - x1,
    dy = y2 - y1;
  b.piece(kind, hex, (x1 + x2) / 2, (y1 + y2) / 2, z, t, Math.hypot(dx, dy), d, 0, 0, Math.atan2(-dx, dy));
};
// polyline of sticks
const chain = (b, kind, hex, pts, z, t) => {
  for (let i = 1; i < pts.length; i++) limb(b, kind, hex, ...pts[i - 1], ...pts[i], z, t);
};
// pair of eyes, mirrored on x
const eyes = (b, kind, hex, y, z, s, gap, lit = false) => {
  for (const sx of [-1, 1])
    (lit ? glow : (bb, ...a) => bb.piece(...a))(b, kind, hex, sx * gap, y, z, s, s * 0.9, s * 0.6);
};
// small skull: cranium, sockets, jaw
const skull = (b, x, y, z, s, rz = 0) => {
  b.piece("orb", C.bone, x, y, z, s, s * 0.95, s * 0.9, 0, 0, rz);
  b.box(C.boneD, x, y - s * 0.48, z + s * 0.08, s * 0.6, s * 0.22, s * 0.6, 0, 0, rz);
  for (const sx of [-1, 1])
    b.piece("orb", C.dark, x + sx * s * 0.2, y + s * 0.02, z + s * 0.38, s * 0.24, s * 0.26, s * 0.16);
  b.piece("gem", C.dark, x, y - s * 0.2, z + s * 0.42, s * 0.1, s * 0.12, s * 0.08);
};

export const ART = {
  "wizard-skeleton"(b) {
    // legs, feet, pelvis, spine
    for (const s of [-1, 1]) {
      b.group(s === -1 ? "skeleton-lead-leg" : "skeleton-rear-leg", () => {
        limb(b, "box", C.bone, s * 0.16, 0.06, s * 0.12, 0.62, 0, 0.08);
        b.box(C.boneD, s * 0.17, 0.04, 0.06, 0.12, 0.08, 0.2);
        if (s === -1) b.anchor("trap-toe", -0.17, 0.015, 0.065);
      }, [s * 0.12, 0.62, 0]);
    }
    b.box(C.boneD, 0, 0.66, 0, 0.36, 0.12, 0.18);
    b.piece("round", C.bone, 0, 0.92, -0.04, 0.07, 0.5, 0.07);
    // visible ribcage
    for (let i = 0; i < 4; i++)
      b.piece("ring", C.bone, 0, 0.8 + i * 0.09, 0, 0.44 - i * 0.03 + (i === 3 ? -0.06 : 0), 0.05, 0.3);
    b.box(C.bone, 0, 0.94, 0.14, 0.05, 0.28, 0.04);
    b.box(C.bone, 0, 1.13, 0, 0.56, 0.06, 0.1);
    // tattered violet hood with hanging strips
    b.group("skull", () => {
      b.piece("orb", C.violet, 0, 1.38, -0.08, 0.46, 0.5, 0.42);
      b.piece("cone", C.violet, 0, 1.6, -0.14, 0.32, 0.36, 0.3, -0.35);
      [
        [-0.22, 0.32, 0.1],
        [-0.12, 0.44, -0.08],
        [0.1, 0.26, 0.06],
        [0.22, 0.4, -0.12],
      ].forEach(([x, h, r]) => b.box(C.violetD, x, 1.18 - h / 2, -0.14, 0.09, h, 0.04, 0, 0, r));
      // cracked skull
      skull(b, 0, 1.36, 0.04, 0.3);
      limb(b, "box", C.dark, 0.02, 1.52, 0.06, 1.43, 0.18, 0.025, 0.03);
      limb(b, "box", C.dark, 0.06, 1.43, 0.03, 1.37, 0.18, 0.025, 0.03);
      const seam = 0x9d7998;
      chain(
        b,
        "box",
        seam,
        [
          [-0.16, 1.57],
          [-0.2, 1.47],
          [-0.18, 1.34],
        ],
        0.055,
        0.022,
      );
      chain(
        b,
        "box",
        seam,
        [
          [0.13, 1.51],
          [0.183, 1.42],
          [0.15, 1.29],
        ],
        0.06,
        0.021,
      );
      for (let i = 0; i < 5; i++)
        b.box(C.bone, (i - 2) * 0.035, 1.213, 0.192, 0.026, 0.043, 0.032, 0, 0, 0.07 * (i - 2));
      b.piece("rock", C.boneD, -0.093, 1.295, 0.147, 0.102, 0.077, 0.09, 0, 0, 0.31);
    });
    for (const [x, y, w, angle] of [
      [-0.25, 0.81, 0.3, 0.16],
      [-0.091, 0.71, 0.37, -0.11],
      [0.12, 0.84, 0.27, -0.24],
    ]) {
      b.box(C.violetD, x, y, -0.128, w, 0.56, 0.05, 0.21, 0, angle);
      b.box(0x765b87, x - 0.026, y - 0.11, -0.083, w * 0.48, 0.24, 0.037, 0.21, 0, angle);
    }
    // rust pauldron on left shoulder
    b.piece("orb", C.rust, -0.37, 1.17, 0, 0.42, 0.22, 0.3, 0, 0, 0.3);
    b.piece("ring", 0x6e3218, -0.37, 1.13, 0, 0.42, 0.06, 0.31, 0, 0, 0.3);
    for (const x of [-0.375, -0.308, -0.25]) b.piece("gem", 0xac7f61, x, 1.194, 0.131, 0.057, 0.057, 0.034);
    limb(b, "box", 0x766453, -0.241, 1.151, 0.029, 0.792, 0.181, 0.07, 0.037);
    b.box(C.iron, -0.085, 0.938, 0.205, 0.113, 0.086, 0.051, 0, 0, -0.41);
    // arms
    chain(
      b,
      "box",
      C.bone,
      [
        [-0.32, 1.12],
        [-0.38, 0.92],
        [-0.34, 0.72],
      ],
      0,
      0.07,
    );
    // Keep the notched dagger in the hand throughout the shoulder's swing.
    b.group(
      "dagger-arm",
      () => {
        chain(
          b,
          "box",
          C.bone,
          [
            [0.28, 1.12],
            [0.38, 0.95],
            [0.46, 0.82],
          ],
          0.04,
          0.07,
        );
        b.box(C.dark, 0.47, 0.8, 0.1, 0.06, 0.14, 0.06);
        b.box(C.iron, 0.47, 0.88, 0.1, 0.2, 0.04, 0.06);
        b.box(C.steel, 0.47, 1.06, 0.1, 0.08, 0.32, 0.02);
        b.piece("cone", C.steel, 0.47, 1.25, 0.1, 0.08, 0.08, 0.02);
        for (const y of [1.0, 1.1]) b.box(C.dark, 0.505, y, 0.1, 0.035, 0.04, 0.03, 0, 0, 0.6);
        b.group("dagger-tip", () => {}, [0.47, 1.29, 0.1]);
      },
      [0.28, 1.12, 0.04],
    );
  },

  "wizard-wizard"(b) {
    const shade = 0x2d1d4d, coat = 0x69469e, fold = 0x9870c1;
    const brass = 0xa5663e, gold = 0xffc77b, amethyst = 0xd59cfa;
    b.piece("cone", shade, 0, 0.53, -0.06, 0.91, 1.05, 0.73);
    b.piece("orb", coat, 0, 0.96, -0.01, 0.57, 0.43, 0.47);
    for (const side of [-1, 1]) {
      b.box(C.dark, side * 0.17, 0.063, 0.26, 0.20, 0.13, 0.30);
      b.box(coat, side * 0.19, 0.54, 0.255, 0.28, 0.92, 0.095, -0.16, 0, side * 0.18);
      limb(b, "box", brass, side * 0.085, 0.91, side * 0.26, 0.13, 0.31, 0.043);
      for (let i = 0; i < 3; i++) {
        b.piece("gem", gold, side * (0.19 + i * 0.034), 0.46 - i * 0.10, 0.324, 0.053, 0.064, 0.027);
      }
    }
    b.box(shade, 0, 0.77, 0.259, 0.49, 0.085, 0.10);
    b.piece("gem", brass, 0, 0.78, 0.325, 0.18, 0.15, 0.055);
    b.piece("gem", gold, 0, 0.78, 0.355, 0.092, 0.084, 0.038);
    b.group("wizard-mantle", () => {
      b.piece("cone", coat, 0, 0.65, -0.28, 0.97, 1.05, 0.37, 0.17);
      for (const side of [-1, 1]) {
        b.piece("orb", shade, side * 0.29, 1.07, -0.07, 0.43, 0.23, 0.47);
        b.box(fold, side * 0.27, 1.119, 0, 0.35, 0.078, 0.38, 0, 0, -side * 0.29);
        b.box(brass, side * 0.38, 1.074, 0.126, 0.10, 0.061, 0.20, 0, 0, -side * 0.29);
      }
    }, [0, 1.12, -0.13]);
    b.piece("orb", C.skin, 0, 1.29, 0.055, 0.29, 0.31, 0.26);
    b.piece("cone", C.boneD, 0.005, 1.027, 0.215, 0.34, 0.5, 0.187, P, 0, -0.10);
    b.piece("cone", C.beard, -0.038, 1.047, 0.276, 0.238, 0.43, 0.15, P, 0, 0.10);
    for (const side of [-1, 1]) {
      b.piece("orb", C.beard, side * 0.083, 1.216, 0.235, 0.15, 0.087, 0.11, 0, 0, side * 0.36);
      b.box(C.beard, side * 0.067, 1.343, 0.2, 0.092, 0.025, 0.027, 0, 0, -side * 0.24);
    }
    b.piece("orb", 0xe0a880, 0, 1.279, 0.204, 0.079, 0.078, 0.085);
    eyes(b, "box", C.dark, 1.318, 0.198, 0.041, 0.062);
    b.piece("round", shade, 0.018, 1.418, 0.014, 0.88, 0.087, 0.71, 0, 0, -0.10);
    b.piece("ring", brass, 0.023, 1.449, 0.014, 0.84, 0.27, 0.67, 0, 0, -0.10);
    b.piece("cone", coat, 0.038, 1.681, -0.008, 0.53, 0.57, 0.46, 0, 0, -0.30);
    b.piece("cone", fold, 0.173, 1.892, -0.016, 0.285, 0.34, 0.28, 0, 0, -0.92);
    b.piece("round", shade, 0.005, 1.474, 0.016, 0.535, 0.088, 0.475, 0, 0, -0.10);
    b.piece("gem", brass, 0.012, 1.487, 0.249, 0.161, 0.14, 0.04);
    glow(b, "gem", amethyst, 0.012, 1.49, 0.278, 0.086, 0.085, 0.064);

    b.group("wizard-staff-arm", () => {
      const z = 0.127;
      const crystal = [0.778, 1.765, z];
      limb(b, "cone", coat, 0.23, 1.066, 0.50, 0.87, z, 0.195);
      b.piece("round", brass, 0.48, 0.897, z, 0.19, 0.069, 0.18, 0, 0, 0.68);
      b.piece("orb", C.skin, 0.536, 0.87, z + 0.024, 0.136, 0.122, 0.135);
      chain(b, "round", C.wood, [[0.48, 0.03], [0.533, 0.87], [0.768, 1.523]], z, 0.095);
      for (const [x, y] of [[0.496, 0.21], [0.538, 0.77], [0.721, 1.39]]) {
        b.piece("round", brass, x, y, z, 0.148, 0.11, 0.145, 0, 0, -0.25);
      }
      for (const side of [-1, 1]) {
        chain(b, "box", brass, [[0.768, 1.523], [0.779 + side * 0.205, 1.65],
          [0.779 + side * 0.202, 1.88], [0.779 + side * 0.114, 1.984]], z, 0.090);
        b.piece("gem", gold, 0.779 + side * 0.114, 1.975, z, 0.092, 0.105, 0.098);
      }
      glow(b, "gem", amethyst, ...crystal, 0.232, 0.349, 0.177, 0, 0, -0.10);
      glow(b, "gem", 0xffedca, 0.767, 1.806, z + 0.082, 0.100, 0.19, 0.065, 0, 0, -0.10);
      b.anchor("staff-tip", ...crystal);
      b.anchor("staff-foot", 0.48, 0.03, z);
    }, [0.245, 1.073, 0.015]);
    b.group("wizard-free-arm", () => {
      limb(b, "cone", coat, -0.22, 1.065, -0.49, 0.87, 0.118, 0.21);
      b.piece("round", brass, -0.46, 0.89, 0.118, 0.19, 0.073, 0.18, 0, 0, -0.73);
      b.piece("orb", C.skin, -0.532, 0.88, 0.156, 0.153, 0.098, 0.13);
      b.piece("gem", gold, -0.558, 0.91, 0.205, 0.073, 0.053, 0.047);
    }, [-0.245, 1.073, 0.019]);
  },

  "wizard-imp"(b) {
    // wiry bent legs with dark hooves
    for (const s of [-1, 1]) {
      chain(
        b,
        "box",
        C.magenta,
        [
          [s * 0.1, 0.56],
          [s * 0.2, 0.32],
          [s * 0.14, 0.06],
        ],
        0,
        0.07,
      );
      b.piece("cone", C.dark, s * 0.14, 0.04, 0.03, 0.1, 0.08, 0.12);
    }
    b.piece("orb", C.magenta, 0, 0.72, 0, 0.3, 0.4, 0.24);
    // wiry arms with claws
    for (const s of [-1, 1]) {
      b.group(s < 0 ? "imp-left-claw" : "imp-right-claw", () => {
        chain(
          b,
          "box",
          C.magenta,
          [
            [s * 0.14, 0.86],
            [s * 0.36, 0.7],
            [s * 0.42, 0.5],
          ],
          0.04,
          0.06,
        );
        b.piece("cone", C.dark, s * 0.43, 0.44, 0.06, 0.06, 0.08, 0.06, P);
      }, [s * 0.14, 0.86, 0.04]);
    }
    // big head, large ears, horns, lime eyes, grin
    b.piece("orb", C.magenta, 0, 1.06, 0.02, 0.42, 0.36, 0.34);
    for (const s of [-1, 1]) {
      b.piece("cone", C.magenta, s * 0.42, 1.14, 0, 0.185, 0.53, 0.09, 0, 0, -s * 1.06);
      b.piece("cone", C.magentaD, s * 0.40, 1.14, 0.04, 0.1, 0.37, 0.05, 0, 0, -s * 1.06);
      b.piece("cone", C.dark, s * 0.1, 1.28, 0, 0.08, 0.22, 0.08, 0, 0, -s * 0.35);
    }
    for (const s of [-1, 1]) glow(b, "gem", C.lime, s * 0.09, 1.09, 0.17, 0.11, 0.08, 0.06);
    b.box(C.dark, 0, 0.96, 0.17, 0.18, 0.03, 0.03);
    // arrow-tipped tail curling out to the side
    chain(
      b,
      "box",
      C.magentaD,
      [
        [0.1, 0.56],
        [0.4, 0.42],
        [0.67, 0.56],
        [0.76, 0.84],
      ],
      -0.1,
      0.068,
    );
    b.piece("cone", C.magentaD, 0.78, 0.94, -0.1, 0.21, 0.21, 0.075, 0, 0, -0.2);
  },

  "wizard-bone-wall"(b) {
    // bone slabs, base and mid courses, tilted cap
    b.box(C.boneD, 0, 0.12, 0, 2.34, 0.24, 0.54);
    [
      [-0.6, 0.76, 1.0, 0.04],
      [0.55, 0.78, 1.1, -0.05],
    ].forEach(([x, y, w, r]) => b.box(C.bone, x, y, -0.02, w, 0.14, 0.46, 0, 0, r));
    b.group("bone-cap", () => {
      b.box(C.boneD, -0.2, 1.42, -0.04, 1.6, 0.12, 0.4, 0, 0, 0.06);
      // Crossed long bones rest on the capstone.
      limb(b, "round", C.bone, -0.9, 1.34, -0.2, 1.62, 0, 0.07);
      limb(b, "round", C.bone, -0.86, 1.62, -0.24, 1.36, 0.04, 0.07);
    }, [-0.2, 1.42, -0.04]);
    // irregular stacked skulls
    [
      [-0.88, 0.46, 0.36, 0.1],
      [-0.36, 0.44, 0.3, -0.12],
      [0.16, 0.48, 0.4, 0.05],
      [0.74, 0.44, 0.32, 0.18],
      [-0.66, 1.08, 0.38, -0.08],
      [-0.06, 1.12, 0.34, 0.14],
      [0.56, 1.06, 0.42, -0.1],
      [0.98, 1.22, 0.26, 0.3],
    ].forEach(([x, y, s, r]) => skull(b, x, y, 0.06, s, r));
    // rib arcs wedged in gaps
    for (const [x, y] of [
      [-0.62, 0.48],
      [0.46, 0.5],
      [0.26, 1.1],
    ])
      for (let i = 0; i < 3; i++) b.piece("ring", C.bone, x, y - 0.1 + i * 0.1, 0.12, 0.2, 0.03, 0.24, P / 2);
    // iron straps with rivets
    for (const y of [0.64, 0.92]) {
      b.box(C.iron, 0, y, 0.25, 2.3, 0.07, 0.05);
      for (const x of [-1.0, -0.4, 0.2, 0.8]) b.piece("orb", 0x8a9099, x, y, 0.28, 0.06, 0.06, 0.04);
    }
    for (const x of [-1.03, 1.03]) {
      b.box(C.iron, x, 0.83, 0, 0.15, 1.46, 0.58);
      b.piece("cone", C.bone, x, 1.66, 0, 0.34, 0.41, 0.36, 0, 0, -Math.sign(x) * 0.13);
    }
  },

  "wizard-jack-o-lantern"(b) {
    // twig scarecrow body
    chain(
      b,
      "box",
      C.twig,
      [
        [-0.24, 0],
        [0, 0.5],
        [0.24, 0],
      ],
      0,
      0.06,
    );
    b.piece("round", C.twig, 0, 0.78, 0, 0.08, 0.66, 0.08);
    for (const s of [-1, 0, 1]) limb(b, "box", C.twig, 0, 0.5, s * 0.14, 1.06, 0.04 * s, 0.04);
    limb(b, "box", C.twig, -0.62, 0.98, 0.63, 1.02, 0.02, 0.105);
    for (const s of [-1, 1]) {
      limb(b, "box", C.twig, s * 0.59, 1.0, s * 0.74, 1.19, 0.02, 0.082);
      for (const a of [-0.25, 0.25])
        limb(b, "box", C.twig, s * 0.74, 1.19, s * 0.87, 1.24 + a * 0.46, 0.02, 0.05);
    }
    // green carved pumpkin head with lobes
    b.piece("orb", C.pump, 0, 1.34, 0, 0.6, 0.44, 0.52);
    for (const s of [-1, 1]) b.piece("orb", C.pumpD, s * 0.17, 1.34, 0, 0.3, 0.42, 0.5);
    b.piece("orb", C.pump, 0, 1.34, 0.02, 0.3, 0.44, 0.52);
    // glowing carved face
    for (const s of [-1, 1]) glow(b, "cone", C.fire, s * 0.13, 1.4, 0.25, 0.12, 0.1, 0.04, 0, 0, s * 0.2);
    glow(b, "cone", C.fire, 0, 1.32, 0.26, 0.07, 0.06, 0.04);
    glow(b, "box", C.fire, 0, 1.22, 0.24, 0.3, 0.07, 0.04);
    for (const x of [-0.08, 0.08]) b.box(C.pump, x, 1.245, 0.26, 0.05, 0.035, 0.03);
    // stem with lit fuse
    b.piece("round", C.twig, 0, 1.6, 0, 0.08, 0.14, 0.08, 0, 0, -0.15);
    chain(
      b,
      "box",
      0x3a2a1a,
      [
        [0.02, 1.66],
        [0.1, 1.74],
        [0.08, 1.82],
      ],
      0,
      0.025,
    );
    glow(b, "orb", C.spark, 0.08, 1.86, 0, 0.1, 0.1, 0.1);
    [
      [0.0, 1.92],
      [0.16, 1.9],
    ].forEach(([x, y]) => glow(b, "gem", C.fire, x, y, 0, 0.04, 0.06, 0.04));
  },
};
