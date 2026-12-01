import * as T from "three";

const up = new T.Vector3(0, 1, 0);
const down = new T.Vector3(0, -1, 0);
const smooth = T.MathUtils.smoothstep;
const turn = Math.PI * 2;
const goldenAngle = 2.399963;

function axisFrame(axis, toward) {
  const side = new T.Vector3().crossVectors(toward, axis).normalize();
  const front = new T.Vector3().crossVectors(axis, side).normalize();
  const rotation = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(axis, side, front));
  return { side, front, rotation };
}

function offset(point, x, y, z) {
  return new T.Vector3(point.x + x, point.y + y, point.z + z);
}

function circle(point, radius, angle, height = 0) {
  return offset(point, Math.cos(angle) * radius, height, Math.sin(angle) * radius);
}

function alongBoard(caster, ground, cameraRight) {
  const axis = ground.clone().sub(caster).setY(0);
  if (axis.lengthSq() < 0.0001) axis.copy(cameraRight).setY(0);
  return axis.normalize();
}

function staffMotes(b, source, t, strength, colors) {
  if (strength < 0.012) return;
  for (let i = 0; i < 7; i++) {
    const angle = t * 3.3 + i * goldenAngle;
    const point = source.clone().addScaledVector(b.cameraRight, Math.cos(angle) * (0.23 + i * 0.028) * strength)
      .addScaledVector(b.cameraUp, Math.sin(angle) * (0.18 + i * 0.025) * strength);
    b.mesh("shard", colors[i % colors.length], point, [0.09 * strength, 0.17 * strength, 0.075 * strength], [0, 0, angle]);
  }
}

function goldSword(b, tip, axis, size, bright) {
  const { side, front, rotation } = axisFrame(axis, b.toward);
  const bladeLength = 0.96 * size;
  const bladeWidth = 0.26 * size;
  const bevel = 0.28 * size;
  const guard = tip.clone().addScaledVector(axis, -bladeLength);
  const bladeCenter = tip.clone().addScaledVector(axis, -(bladeLength + bevel) * 0.5);
  const face = bright ? 0xffe9a3 : 0xf0ae4e;
  b.mesh("box", face, bladeCenter, [bladeLength - bevel, bladeWidth, 0.07 * size], rotation);
  b.mesh("triangle", face, tip.clone().addScaledVector(axis, -bevel * 2 / 3),
    [bevel * 2 / 3, bladeWidth / Math.sqrt(3), 1], rotation);
  const ridge = guard.clone().addScaledVector(front, 0.049 * size).addScaledVector(side, -bladeWidth * 0.16);
  b.bar(ridge, ridge.clone().lerp(tip, 0.83), 0xfff0ad, 0.053 * size);
  b.bar(guard.clone().addScaledVector(side, -0.27 * size), guard.clone().addScaledVector(side, 0.27 * size),
    0xee8c35, 0.11 * size);
  const grip = guard.clone().addScaledVector(axis, -0.24 * size);
  b.bar(guard, grip, 0xbb632a, 0.09 * size);
  b.mesh("shard", 0xffcc68, grip, [0.14 * size, 0.10 * size, 0.10 * size], rotation);
}

function swords(b, { source, target, ground, t, edge, duration }) {
  const age = t - edge;
  const recovery = duration - edge;
  const right = b.cameraRight.clone().setY(0).normalize();
  const back = b.toward.clone().setY(0).normalize().negate();
  const floor = offset(ground, 0, 0.035, 0);
  const charge = smooth(t, 0.10, 0.42) * (1 - smooth(t, edge - 1.04, edge - 0.57));
  staffMotes(b, source, t, charge, [0xffcd77, 0xc5743b, 0xffe8ad]);

  const seal = smooth(t, edge - 1.12, edge - 0.38) * (1 - smooth(age, 0.23, recovery * 0.84));
  if (seal > 0.012) {
    for (let i = 0; i < 5; i++) {
      const angle = i * turn / 5 + 0.22;
      b.arc(floor, 1.23 * seal, angle, angle + 0.67, 0xd88a3e, 0.105 * seal, "ground", 4);
      b.bar(circle(floor, 1.12 * seal, angle + 0.33), circle(floor, 0.87 * seal, angle + 0.33),
        0xffc971, 0.075 * seal);
    }
  }

  // Outside swords leave first. Their different trajectories finish on the same beat.
  for (let i = 0; i < 5; i++) {
    const lane = i - 2;
    const order = 2 - Math.abs(lane);
    const appearance = edge - 1.48 + i * 0.115;
    const release = edge - 0.69 + order * 0.12 + (i % 2) * 0.045;
    const size = smooth(t, appearance, appearance + 0.24) * (1 - smooth(age, 0.07, 0.31));
    if (size < 0.012) continue;
    const elapsed = T.MathUtils.clamp((t - release) / (edge - release), 0, 1);
    const flight = Math.pow(elapsed, 2.15);
    const strike = floor.clone().addScaledVector(right, lane * 0.42).addScaledVector(back, 0.42 + order * 0.23);
    const hover = strike.clone().addScaledVector(right, lane * 0.38).addScaledVector(back, 0.18 * Math.abs(lane));
    hover.y += 2.30 + order * 0.32 + 0.08 * Math.sin(t * 4.1 + i);
    const tip = hover.clone().lerp(strike, flight).addScaledVector(up, 0.29 * Math.sin(Math.PI * elapsed));
    const axis = down.clone().addScaledVector(right, -lane * (0.56 - 0.30 * elapsed))
      .addScaledVector(back, -0.14).normalize();
    goldSword(b, tip, axis, size * (0.92 + order * 0.06), age >= 0 || elapsed > 0.62);
    if (elapsed > 0.06 && age < 0.12) {
      const trail = tip.clone().addScaledVector(axis, -1.23 * size);
      b.ribbon([hover.clone().addScaledVector(axis, -1.31), hover.clone().lerp(tip, 0.59)
        .addScaledVector(axis, -1.31), trail], 0.115 * size * elapsed, 0xe28d3d);
    }
  }

  if (age < 0) return;
  const flash = 1 - smooth(age, 0.015, 0.23);
  const travel = smooth(age, 0, recovery * 0.66);
  const dust = 1 - smooth(age, recovery * 0.38, recovery);
  if (flash > 0.012) {
    b.light(target, 0xffbf60, 9 * flash, 5);
    b.ring(floor, 0.63 + 1.42 * (1 - flash), 0xffd67b, 0.10 * flash);
    b.mesh("disc", 0xffd07b, floor, [0.45 * flash, 0.33 * flash, 1], [-Math.PI / 2, 0, 0]);
  }
  for (let i = 0; i < 25 && dust > 0.012; i++) {
    const angle = i * goldenAngle;
    const tier = i % 5;
    const height = 0.035 + Math.sin(Math.PI * travel) * (0.23 + tier * 0.13);
    const radius = 0.35 + travel * (0.90 + tier * 0.26);
    const point = circle(floor, radius, angle, height);
    const size = (0.12 + (i % 3) * 0.025) * dust;
    b.mesh("shard", i % 4 ? 0xf2a747 : 0xffe8a1, point, [size, size * 1.45, size * 0.62], [angle, travel * 3.1, angle]);
  }
}

function icePillar(b, foot, height, width, side, right, front, glow) {
  const { rotation } = axisFrame(up, b.toward);
  const face = foot.clone().addScaledVector(front, width * 0.48);
  b.mesh("box", 0x203e65, offset(foot, 0, height * 0.37, 0), [height * 0.74, width, width * 0.77], rotation);
  b.mesh("box", 0x39769e, offset(face, 0, height * 0.39, 0), [height * 0.67, width * 0.78, width * 0.35], rotation);
  b.mesh("box", 0x30516f, offset(foot, 0, height * 0.085, 0), [height * 0.17, width * 1.45, width * 1.1], rotation);
  b.mesh("box", 0x65bad5, offset(foot, 0, height * 0.73, 0), [height * 0.11, width * 1.2, width * 0.91], rotation);
  b.mesh("crystal", 0x6cb9d2, offset(foot, 0, height * 0.865, 0), [width, height * 0.28, width * 0.85]);
  const rune = offset(face, 0, height * 0.38, 0).addScaledVector(front, width * 0.23);
  const top = rune.clone().addScaledVector(up, height * 0.19);
  const bottom = rune.clone().addScaledVector(up, height * -0.16);
  const ink = glow > 0.51 ? 0xcafaff : 0x7bd0e8;
  b.bar(bottom, top, ink, width * 0.145);
  const branch = rune.clone().addScaledVector(right, side * width * 0.23).addScaledVector(up, height * 0.09);
  b.bar(top, branch, ink, width * 0.13);
  b.bar(branch, rune, ink, width * 0.13);
  b.bar(rune.clone().addScaledVector(right, -side * width * 0.20), rune.clone().addScaledVector(up, -height * 0.06),
    ink, width * 0.12);
  b.bar(face.clone().addScaledVector(right, -side * width * 0.37).addScaledVector(up, height * 0.19),
    face.clone().addScaledVector(right, -side * width * 0.37).addScaledVector(up, height * 0.70),
    0x9ee3e9, width * 0.1);
}

function icegate(b, { source, target, ground, t, edge, duration }) {
  const age = t - edge;
  const recovery = duration - edge;
  const floor = offset(ground, 0, 0.035, 0);
  const right = b.cameraRight.clone().setY(0).normalize();
  const front = b.toward.clone().setY(0).normalize();
  const charge = smooth(t, 0.12, 0.43) * (1 - smooth(t, edge - 1.06, edge - 0.68));
  staffMotes(b, source, t, charge, [0x8bcee9, 0xc6faff, 0x5594c7]);

  for (const side of [-1, 1]) {
    const delay = side === 1 ? 0.13 : 0;
    const rise = smooth(t, edge - 1.35 + delay, edge - 0.69 + delay);
    const fall = 1 - smooth(age, 0.09 + delay, recovery * 0.61 + delay * 0.42);
    const height = (2.60 + 0.10 * side) * rise * fall;
    if (height < 0.035) continue;
    const foot = floor.clone().addScaledVector(right, side * 1.18).addScaledVector(front, -0.37);
    icePillar(b, foot, height, 0.49 * Math.sqrt(rise * fall), side, right, front, smooth(t, edge - 0.70, edge - 0.34));
    const line = foot.clone().addScaledVector(front, 0.45).addScaledVector(right, side * 0.11);
    b.bar(line.clone().addScaledVector(front, -0.39), line.clone().addScaledVector(front, 0.65),
      0x6fc4de, 0.064 * rise * fall);
    b.ring(foot, 0.53 * rise * fall, 0x6197c4, 0.05 * rise * fall);
  }

  const strike = floor.clone().addScaledVector(front, -0.30).addScaledVector(right, 0.10);
  const reveal = smooth(t, edge - 0.92, edge - 0.65);
  const intact = reveal * (1 - smooth(age, 0.018, 0.135));
  if (intact > 0.015) {
    const drop = Math.pow(smooth(t, edge - 0.49, edge), 1.35);
    const tip = strike.clone().addScaledVector(up, (1 - drop) * 2.66)
      .addScaledVector(right, (1 - drop) * 0.23);
    const axis = down.clone().addScaledVector(right, -0.10).normalize();
    const frame = axisFrame(axis, b.toward);
    const length = 2.10 * intact;
    const core = tip.clone().addScaledVector(axis, -length * 0.60);
    const pointRotation = new T.Quaternion().setFromUnitVectors(up, axis);
    b.mesh("crystal", age >= 0 ? 0xb8eeff : 0x72c8e5, tip.clone().addScaledVector(axis, -length * 0.33),
      [0.84 * intact, length * 0.66, 0.45 * intact], pointRotation);
    b.mesh("box", 0x4e9fc9, core, [length * 0.55, 0.69 * intact, 0.39 * intact], frame.rotation);
    b.mesh("shard", 0xa5e3ef, tip.clone().addScaledVector(axis, -length * 0.85),
      [length * 0.44, 0.80 * intact, 0.44 * intact], frame.rotation);
    const ridge = core.clone().addScaledVector(frame.front, 0.22 * intact).addScaledVector(frame.side, 0.12 * intact);
    b.bar(ridge.clone().addScaledVector(axis, -length * 0.36), ridge.clone().addScaledVector(axis, length * 0.42),
      0xe4faff, 0.13 * intact);
    if (drop > 0.14) {
      const trail = tip.clone().addScaledVector(axis, -length * 1.07);
      b.ribbon([trail, trail.clone().addScaledVector(up, 0.62), trail.clone().addScaledVector(up, 1.06)],
        0.23 * drop * intact, 0x7fccec);
    }
  }

  if (age < 0) return;
  const flash = 1 - smooth(age, 0.01, 0.21);
  if (flash > 0.012) {
    b.light(target, 0xb7ecff, flash * 10, 5);
    b.ring(floor, 0.46 + (1 - flash) * 1.71, 0xc2f4ff, 0.11 * flash);
    b.ring(floor, 0.25 + (1 - flash) * 1.38, 0x72cbe6, 0.075 * flash);
  }
  for (let i = 0; i < 30; i++) {
    const flight = (age - i % 5 * 0.035) / (recovery * 0.78);
    if (flight < 0 || flight > 1) continue;
    const tier = i % 4;
    const angle = i * goldenAngle;
    const height = (1 - flight * flight) * (0.22 + tier * 0.31) + Math.sin(Math.PI * flight) * (0.33 + tier * 0.19);
    const point = circle(strike, 0.18 + flight * (0.88 + tier * 0.33), angle, height);
    const size = (0.12 + tier * 0.055) * (1 - smooth(flight, 0.46, 1));
    b.mesh("shard", [0x7fd0e9, 0x306fa6, 0xdafaff][i % 3], point, [size, size * 1.66, size * 0.76],
      [angle + flight * 2.3, angle - flight * 3.1, angle]);
  }
  const mist = smooth(age, 0.04, 0.26) * (1 - smooth(age, recovery * 0.43, recovery));
  if (mist > 0.015) {
    const spread = smooth(age, 0, recovery);
    for (let i = 0; i < 8; i++) {
      const angle = i * turn / 8 + 0.15;
      const point = circle(floor, 0.62 + spread * (0.78 + i % 3 * 0.15), angle, 0.15 + 0.10 * Math.sin(i + age * 3.7));
      const tail = circle(floor, 0.40 + spread * 0.90, angle - 0.22, 0.09);
      const head = circle(floor, 0.83 + spread * 1.21, angle + 0.19, 0.11);
      b.ribbon([tail, point, head], (0.20 + i % 3 * 0.065) * mist, i % 3 ? 0x5895af : 0xa0d8e3);
    }
  }
}

function pennantTip(b, root, tip, width, color) {
  const axis = tip.clone().sub(root);
  const length = axis.length();
  if (length < 0.022) return;
  const { rotation } = axisFrame(axis.normalize(), b.toward);
  b.mesh("triangle", color, root.clone().lerp(tip, 1 / 3), [length * 2 / 3, width / Math.sqrt(3), 1], rotation);
}

function spiritPennant(b, head, direction, t, lane, size) {
  const side = new T.Vector3().crossVectors(b.toward, direction).normalize();
  const length = (1.64 + lane * 0.13) * size;
  const width = (0.53 - lane * 0.045) * size;
  const points = [];
  for (let i = 0; i <= 12; i++) {
    const part = i / 12;
    const furl = Math.sin(part * Math.PI * 1.65 - t * 7.2 + lane * 2) * (0.07 + part * 0.17);
    points.push(head.clone().addScaledVector(direction, -part * length).addScaledVector(side, furl * size)
      .addScaledVector(b.toward, Math.sin(part * 7.2 + t * 4.8) * 0.10 * size));
  }
  const face = [0xa9ded0, 0x68b8a7, 0xd0e4db][lane];
  const color = [0x397c70, 0x31655e, 0x567e75][lane];
  b.ribbon(points.slice(2, 9), width, color);
  b.ribbon(points.slice(2, 9).map(point => point.clone().addScaledVector(side, width * 0.19)
    .addScaledVector(b.toward, 0.034)), width * 0.51, face);
  b.ribbon(points.slice(1, 9).map(point => point.clone().addScaledVector(side, -width * 0.33)
    .addScaledVector(b.toward, 0.052)), width * 0.095, 0xdaf7e7);
  pennantTip(b, points[2], points[0], width * 0.82, face);
  for (const fork of [-1, 1]) {
    const root = points[8].clone().addScaledVector(side, fork * width * 0.23);
    const point = points[12].clone().addScaledVector(side, fork * width * (fork > 0 ? 0.62 : 0.49));
    if (fork < 0) point.lerp(root, 0.28);
    pennantTip(b, root, point, width * 0.49, fork > 0 ? face : 0x5f9f8e);
  }
}

function banners(b, { source, target, caster, ground, t, edge, duration }) {
  const age = t - edge;
  const recovery = duration - edge;
  const axis = alongBoard(caster, ground, b.cameraRight);
  const across = new T.Vector3(-axis.z, 0, axis.x);
  const charge = smooth(t, 0.12, 0.48) * (1 - smooth(t, 0.58, 1.10));
  staffMotes(b, source, t, charge, [0x9bdac2, 0xe5fff0, 0x488e80]);

  for (let lane = 0; lane < 3; lane++) {
    const start = 0.44 + lane * 0.17;
    const contact = edge - 0.20 + lane * 0.10;
    const progress = smooth(t, start, contact);
    const drift = smooth(t, contact, edge + recovery * 0.77);
    const size = smooth(progress, 0, 0.27) * (1 - smooth(age, 0.17 + lane * 0.06, recovery * 0.86));
    if (size < 0.012) continue;
    const sweep = Math.sin(progress * Math.PI);
    const laneOffset = (lane - 1) * (0.23 + sweep * 0.57);
    const end = target.clone().addScaledVector(up, [0.48, -0.12, 0.16][lane]);
    const head = source.clone().lerp(end, progress).addScaledVector(up, sweep * (0.43 + lane * 0.16))
      .addScaledVector(across, laneOffset * progress + drift * (lane - 1) * 0.31)
      .addScaledVector(axis, drift * (1.12 + 0.19 * lane));
    const direction = axis.clone().addScaledVector(up, (0.25 + lane * 0.09) * Math.cos(progress * Math.PI) + drift * 0.2)
      .addScaledVector(across, (lane - 1) * sweep * 0.27).normalize();
    spiritPennant(b, head, direction, t, lane, size);
  }

  if (age < 0) return;
  const flash = 1 - smooth(age, 0, 0.26);
  if (flash > 0.012) b.light(target, 0xb1ffda, flash * 6, 4.3);
  for (let i = 0; i < 22; i++) {
    const delay = i % 6 * 0.04;
    const part = (age - delay) / ((recovery - delay) * 0.92);
    if (part <= 0 || part >= 1) continue;
    const angle = i * goldenAngle;
    const radius = (0.33 + 1.10 * part) * (0.73 + i % 4 * 0.13);
    const pos = target.clone().addScaledVector(axis, 0.12 + part * (0.66 + i % 5 * 0.20))
      .addScaledVector(across, Math.cos(angle) * radius).addScaledVector(up, Math.sin(angle) * radius + 0.55 * part);
    const size = (0.14 + i % 4 * 0.037) * (1 - smooth(part, 0.21, 1));
    b.mesh("shard", [0xcaf5e5, 0x86d3ba, 0x4e968c][i % 3], pos, [size * 1.5, size * 0.41, size * 0.55],
      [angle + part * 2.0, part * 3.6, angle]);
  }
}

function waveBand(center, axis, across, width, height, setback, time) {
  const points = [];
  for (let i = -8; i <= 8; i++) {
    const part = i / 8;
    const taper = 1 - Math.pow(Math.abs(part), 2.6) * 0.80;
    const rip = Math.sin(part * 10.2 + time * 10.4) * Math.sin(Math.PI * (part + 1) * 0.5);
    points.push(center.clone().addScaledVector(across, part * width).addScaledVector(up, height * (taper + rip * 0.077))
      .addScaledVector(axis, setback - part * part * width * 0.34 + rip * 0.07));
  }
  return points;
}

function wave(b, { source, target, caster, ground, t, edge, duration }) {
  const age = t - edge;
  const recovery = duration - edge;
  const axis = alongBoard(caster, ground, b.cameraRight);
  const across = new T.Vector3(-axis.z, 0, axis.x);
  const floor = offset(ground, 0, 0.045, 0);
  const start = caster.clone().setY(floor.y).lerp(floor, 0.12);
  const launch = edge - 1.43;
  const charge = smooth(t, 0.12, 0.42) * (1 - smooth(t, launch - 0.12, launch + 0.26));
  staffMotes(b, source, t, charge, [0x93eadd, 0x4dbeb9, 0xd6fff4]);
  const streamHead = smooth(t, launch - 0.35, launch + 0.12);
  const streamTail = smooth(t, launch - 0.10, launch + 0.24);
  if (streamHead - streamTail > 0.015) {
    const points = [];
    for (let i = 0; i <= 9; i++) {
      const part = T.MathUtils.lerp(streamTail, streamHead, i / 9);
      points.push(source.clone().lerp(start, part).addScaledVector(up, 0.36 * Math.sin(part * Math.PI))
        .addScaledVector(across, 0.22 * Math.sin(part * turn)));
    }
    b.ribbon(points, 0.12 * (streamHead - streamTail), 0x9aeae2);
  }

  const roll = T.MathUtils.clamp((t - launch) / (edge - launch), 0, 1);
  const form = smooth(roll, 0, 0.30);
  const breakage = smooth(age, 0, 0.42);
  const crest = form * (1 - breakage);
  if (crest > 0.012) {
    // The outer edges trail the curling lip as the wave rolls down the board.
    const progress = roll * (0.87 + 0.13 * roll);
    const center = start.clone().lerp(floor, progress).addScaledVector(axis, -0.12 + breakage * 0.23);
    const width = (0.48 + form * 0.82 + breakage * 0.37);
    const height = crest * (0.65 + roll * 0.56);
    b.ribbon(waveBand(center, axis, across, width * 1.10, height * 0.17, -0.50, t), 0.40 * crest, 0x20575c);
    b.ribbon(waveBand(center, axis, across, width, height * 0.42, -0.38, t), 0.38 * crest, 0x287b80);
    b.ribbon(waveBand(center, axis, across, width * 0.96, height * 0.66, -0.33, t), 0.33 * crest, 0x3eaaa6);
    b.ribbon(waveBand(center, axis, across, width * 0.91, height * 0.87, -0.21, t), 0.29 * crest, 0x5dccc0);
    const lip = waveBand(center, axis, across, width * 0.84, height, 0.10, t);
    b.ribbon(lip, 0.18 * crest, 0xb6f4de);
    for (let i = 1; i < lip.length - 1; i++) {
      const bob = 0.5 + 0.5 * Math.sin(i * 2.28 + t * 19.1);
      const point = lip[i].clone().addScaledVector(up, bob * 0.23 * form).addScaledVector(axis, 0.13 * bob);
      const size = (0.075 + 0.11 * bob) * crest;
      b.mesh("sphere", i % 3 ? 0x8ae8d7 : 0xe4fff3, point, [size * 1.32, size, size * 0.83]);
    }
  }

  if (age < 0) return;
  const flash = 1 - smooth(age, 0, 0.27);
  if (flash > 0.012) b.light(target, 0x91ffdf, flash * 7, 4.8);
  const spread = smooth(age, 0, recovery * 0.62);
  const surface = smooth(age, 0, 0.19) * (1 - smooth(age, recovery * 0.51, recovery));
  if (surface > 0.012) {
    const pool = floor.clone().addScaledVector(axis, 0.23);
    const width = (0.81 + 0.78 * spread) * surface;
    const yaw = Math.atan2(-axis.z, axis.x);
    const rotation = new T.Quaternion().setFromAxisAngle(up, yaw)
      .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2));
    b.mesh("disc", 0x225d61, pool, [width * 1.29, width, 1], rotation);
    b.mesh("disc", 0x338780, offset(pool, 0, 0.009, 0), [width * 1.13, width * 0.82, 1], rotation);
    for (let i = 0; i < 5; i++) {
      const angle = i * turn / 5 + spread * 0.72;
      b.arc(offset(pool, 0, 0.046, 0), width * (0.82 + i % 2 * 0.11), angle,
        angle + 0.78, i % 2 ? 0x63baa9 : 0x91d9c4, 0.070 * surface, "ground", 5);
    }
  }
  for (let i = 0; i < 27; i++) {
    const fall = (age - i % 4 * 0.036) / (recovery * 0.73);
    if (fall < 0 || fall > 1) continue;
    const lane = (i % 11 - 5) / 5;
    const push = 0.67 + i % 6 * 0.24;
    const jump = (1 - fall) * (0.35 + i % 4 * 0.16) + Math.sin(Math.PI * fall) * (0.28 + i % 5 * 0.12);
    const point = floor.clone().addScaledVector(axis, fall * push).addScaledVector(across, lane * (0.87 + 0.85 * fall))
      .addScaledVector(up, 0.055 + jump);
    const size = (0.11 + i % 4 * 0.036) * (1 - smooth(fall, 0.39, 1));
    b.mesh("sphere", [0xa3ebd5, 0x58c3b5, 0xe4fff1][i % 3], point, [size * 1.44, size, size * 0.88]);
  }
}

export function drawFrontierSteel(brush, name, context) {
  switch (name) {
    case "swords": swords(brush, context); break;
    case "icegate": icegate(brush, context); break;
    case "banners": banners(brush, context); break;
    case "wave": wave(brush, context); break;
  }
}
