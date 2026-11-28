import * as T from "three";

const TAU = Math.PI * 2;
const { clamp, lerp, smoothstep: smooth } = T.MathUtils;
const up = new T.Vector3(0, 1, 0);
const forwardAxis = new T.Vector3(1, 0, 0);
const ember = 0xe85730, flame = 0xff9d43, hot = 0xffe2a0;
const char = 0x302028, soot = 0x582b30, cinder = 0xa44639, copper = 0xd3724d;
const bronze = 0xa36a3c, brass = 0xeeb65f, gold = 0xf9cc73, cream = 0xfff4ce;
const shale = 0x4d4957, slate = 0x72788a;
const deepCyan = 0x279aab, cyan = 0x60e6e1, ice = 0xcefff4;

function polar(center, radius, a, height = 0) {
  return new T.Vector3(center.x + radius * Math.cos(a), center.y + height,
    center.z + radius * Math.sin(a));
}

function sample(count, fn) {
  return Array.from({ length: count + 1 }, (_, i) => fn(i / count));
}

function tip(b, color, from, to, width) {
  const axis = to.clone().sub(from);
  const length = axis.length();
  if (length < 0.004 || width < 0.004) return;
  const rotation = new T.Quaternion().setFromUnitVectors(up, axis.divideScalar(length));
  b.mesh("crystal", color, from.clone().lerp(to, 0.5), [width, length, width], rotation);
}

function plate(brush, color, base, tip, across, width) {
  const axis = tip.clone().sub(base);
  const length = axis.length();
  if (length < 0.004 || width < 0.004) return;
  axis.divideScalar(length);
  const side = across.clone().addScaledVector(axis, -across.dot(axis)).normalize();
  const normal = axis.clone().cross(side);
  const rotation = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(axis, side, normal));
  brush.mesh("triangle", color, base.clone().lerp(tip, 1 / 3),
    [length * 2 / 3, width / Math.sqrt(3), 1], rotation);
}

function apparition(b, point, rotation, size, gape) {
  const shape = (kind, color, x, y, z, w, h, d) => {
    b.mesh(kind, color, point(x, y, z), [w * size, h * size, d * size], rotation);
  };
  shape("shard", char, -0.68, -0.28, 0, 1.27, 1.42, 0.88);
  shape("sphere", soot, -0.29, 0.04, 0, 1.31, 0.84, 0.94);
  shape("shard", cinder, 0.32, 0.12, 0, 1.53, 0.64, 0.91);
  shape("sphere", soot, 0.68, -0.032, 0, 1.03, 0.39, 0.68);
  shape("box", copper, 1.01, 0.047, 0, 0.31, 0.14, 0.57);
  shape("shard", cinder, 0.50 - 0.10 * gape, -0.28 - 0.43 * gape, 0, 1.38, 0.26, 0.67);
  for (const side of [-1, 1]) {
    const z = side * 0.43;
    shape("shard", char, 0.07, 0.19, z, 0.55, 0.35, 0.21);
    b.bar(point(-0.12, 0.25, z * 1.12), point(0.24, 0.16, z * 1.06), hot, 0.092 * size);
    b.bar(point(-0.21, 0.33, z * 1.05), point(0.32, 0.25, z * 0.99), cinder, 0.106 * size);
    shape("shard", char, 1.055, 0.10, side * 0.237, 0.15, 0.09, 0.12);
    b.bar(point(-0.19, -0.32 - 0.24 * gape, z * 0.65),
      point(0.95 - 0.15 * gape, -0.26 - 0.56 * gape, z * 0.63), copper, 0.089 * size);
    for (let j = 0; j < 3; j++) {
      const x = 0.45 + j * 0.21;
      tip(b, j % 2 ? flame : hot, point(x, -0.15, z * 0.69),
        point(x - 0.04, -0.25 - 0.15 * gape, z * 0.68), 0.083 * size);
    }
    for (const [x, y, depth] of [[-0.36, 0.42, 0.69], [-0.61, 0.24, 0.95], [-0.72, -0.07, 0.83]]) {
      const root = point(x, y, side * 0.30);
      const end = point(x - 0.65, y + 0.23, side * depth);
      tip(b, y > 0.4 ? copper : cinder, root, end, 0.26 * size);
      b.bar(root, end, soot, 0.038 * size);
    }
  }
  tip(b, soot, point(-0.51, 0.26, 0), point(-1.30, 0.87, 0), 0.44 * size);
  tip(b, copper, point(-0.70, 0.41, 0), point(-1.32, 0.88, 0), 0.17 * size);
}

function scorch(b, ground, forward, side, age, recovery) {
  const crawl = smooth(age, -0.28, 0.22);
  const fade = 1 - smooth(age, recovery * 0.56, recovery);
  if (crawl * fade < 0.008) return;
  const center = ground.clone().addScaledVector(up, 0.035);
  for (let i = 0; i < 6; i++) {
    const hand = i % 2 ? 1 : -1;
    const head = center.clone().addScaledVector(forward, -2.75 + i * 0.53)
      .addScaledVector(side, hand * 0.13);
    const hinge = head.clone().addScaledVector(forward, 0.27 * crawl)
      .addScaledVector(side, hand * 0.52 * crawl);
    const end = hinge.clone().addScaledVector(forward, 0.48 * crawl)
      .addScaledVector(side, hand * (0.36 + (i % 3) * 0.24) * crawl);
    const fork = hinge.clone().addScaledVector(forward, -0.34 * crawl)
      .addScaledVector(side, hand * 0.34 * crawl);
    b.bar(head, hinge, char, 0.18 * fade);
    b.bar(hinge, end, soot, 0.13 * fade);
    b.bar(hinge, fork, char, 0.10 * fade);
    const glow = 1 - smooth(age, 0.11, recovery * 0.85);
    b.ribbon([head, hinge, end].map(p => p.clone().addScaledVector(up, 0.03)),
      0.044 * glow, i % 2 ? ember : cinder);
  }
  for (let i = 0; i < 26; i++) {
    const phase = (i * 0.167 + Math.max(0, age) * (0.57 + i % 3 * 0.14)) % 1;
    const height = 0.12 + phase * (0.52 + i % 4 * 0.28);
    const p = polar(center, 0.26 + (i % 8) * 0.22 + phase * 0.26, i * 2.4, height)
      .addScaledVector(forward, -1.06);
    const size = (0.053 + (i % 4) * 0.024) * fade * crawl * (1 - phase * 0.70);
    b.mesh("shard", i % 4 ? ember : hot, p, [size, size * 2.0, size], [0, i, 0.24]);
  }
}

function dragonfire(b, { source, target, caster, ground, t, edge, duration }, forward, side) {
  const age = t - edge;
  const rise = smooth(t, 0.25, 1.12);
  const inhale = smooth(t, 0.94, edge - 0.50) * (1 - smooth(age, -0.52, -0.36));
  const thrust = smooth(age, -0.43, -0.22) * (1 - smooth(age, 0.09, 0.36));
  const size = rise * (1 - smooth(age, 0.15, 0.66)) * (0.92 + 0.11 * inhale + 0.06 * thrust);
  const origin = caster.clone().lerp(source, 0.42)
    .addScaledVector(forward, 0.33 - 0.49 * inhale + 0.91 * thrust)
    .addScaledVector(up, 2.05 + 0.63 * rise + 0.21 * inhale - 0.19 * thrust)
    .addScaledVector(side, 0.25 + 0.15 * Math.sin(2.1 * t));
  const point = (x, y, z) => origin.clone().addScaledVector(forward, x * size)
    .addScaledVector(up, y * size).addScaledVector(side, z * size);
  const gape = 0.08 + 0.30 * inhale + 0.80 * thrust;
  const mouth = point(1.04, -0.24 - 0.26 * gape, 0);

  const kindling = smooth(t, 0.07, 0.39) * (1 - smooth(age, -0.17, 0.24));
  if (kindling > 0.01) {
    const between = u => source.clone().lerp(point(-0.87, -0.42, 0), u);
    for (let i = 0; i < 3; i++) {
      const trail = sample(18, u => polar(between(u), 0.19 + 0.41 * Math.sin(Math.PI * u),
        1.4 * t + i * TAU / 3 + u * 4.6));
      b.ribbon(trail, kindling * (i % 2 ? 0.047 : 0.085), i ? cinder : flame);
    }
    b.light(source, ember, 3.0 * kindling, 4.2);
  }
  if (size > 0.018) {
    apparition(b, point, new T.Quaternion().setFromUnitVectors(forwardAxis, forward), size, gape);
  }
  if (inhale > 0.008) {
    for (let i = 0; i < 25; i++) {
      const u = (0.87 * t + i / 25) % 1;
      const a = i * 2.4 + u * 3.7;
      const r = 0.13 + 1.00 * (1 - u);
      const p = mouth.clone().addScaledVector(forward, 0.20 + (1 - u) * 1.64)
        .addScaledVector(side, r * Math.cos(a)).addScaledVector(up, r * 0.68 * Math.sin(a));
      const tail = p.clone().addScaledVector(forward, 0.11 + r * 0.19);
      b.bar(tail, p, i % 3 ? ember : hot, (0.044 + 0.048 * u) * inhale);
    }
  }

  const head = smooth(age, -0.45, 0), tail = smooth(age, 0.13, 0.52);
  const burn = smooth(age, -0.45, -0.30) * (1 - smooth(age, 0.12, 0.54));
  if (head - tail > 0.008 && burn > 0.008) {
    const flow = (u, a, r) => {
      const wave = 0.15 * Math.sin(u * 18 - t * 19 + a) * u;
      return mouth.clone().lerp(target, u).addScaledVector(side, r * Math.cos(a) + wave)
        .addScaledVector(up, r * 0.78 * Math.sin(a) + Math.sin(Math.PI * u) * 0.13);
    };
    for (let i = 0; i < 10; i++) {
      const a = i * TAU / 10 + age * 1.6;
      const r = i === 0 ? 0.15 : 0.67 + (i % 3) * 0.23;
      const start = Math.max(tail, 0.05 * (i % 3));
      const end = Math.max(start, head - 0.034 * (i % 4));
      const ribbon = sample(19, v => {
        const u = lerp(start, end, v);
        return flow(u, a + 0.39 * Math.sin(2.8 * u), (0.13 + u * 0.80) * r * burn);
      });
      b.ribbon(ribbon, (i === 0 ? 0.20 : 0.085 + (i % 3) * 0.033) * burn,
        i === 0 ? hot : i % 3 === 0 ? ember : flame);
    }
    for (let i = 0; i < 29; i++) {
      const u = lerp(tail, head, (i * 7 % 29) / 29);
      const p = flow(u, i * 2.4 + t * 6, (0.14 + u * 1.08) * (0.6 + (i % 3) * 0.38));
      const radius = burn * (0.079 + (i % 4) * 0.037);
      b.mesh("shard", i % 5 ? ember : hot, p, [radius * 1.7, radius, radius], [0, i + t, i]);
    }
    b.light(mouth, flame, 6.5 * burn, 5);
  }
  if (age >= 0 && age < 0.38) {
    const flash = 1 - smooth(age, 0.035, 0.38);
    b.light(target, flame, 8 * flash, 6);
    b.ring(ground.clone().addScaledVector(up, 0.07), 0.39 + 2.15 * (1 - flash),
      ember, 0.10 * flash);
  }
  scorch(b, ground, forward, side, age, duration - edge);
}

function seal(b, center, radius, t, index, strength, charged) {
  const phase = t * (index % 2 ? -0.79 : 0.53) + index * 1.08;
  const tilt = index === 0 ? 0.025 : index === 1 ? 0.24 : -0.39;
  const tiltAxis = new T.Vector3(Math.cos(phase), 0, Math.sin(phase));
  const rotation = new T.Quaternion().setFromAxisAngle(tiltAxis, tilt);
  const normal = up.clone().applyQuaternion(rotation);
  const plane = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), normal);
  const point = (r, a) => new T.Vector3(r * radius * Math.cos(a), 0, r * radius * Math.sin(a))
    .applyQuaternion(rotation).add(center);
  const light = charged ? cyan : brass, metal = charged ? deepCyan : bronze;
  b.ring(center, radius, metal, 0.052 * strength, "custom")?.quaternion.copy(plane);
  b.ring(center, radius * 0.72, light, 0.039 * strength, "custom")?.quaternion.copy(plane);
  for (let i = 0; i < 8; i++) {
    const a = phase + i * TAU / 8;
    b.ribbon([point(0.82, a - 0.084), point(0.93, a), point(0.82, a + 0.084),
      point(0.82, a - 0.084)], 0.057 * strength, light);
    b.bar(point(0.82, a + (i % 2 ? -0.12 : 0.12)), point(0.94, a + (i % 2 ? -0.18 : 0.18)),
      charged && i % 2 ? ice : metal, 0.050 * strength);
  }
}

function keeper(b, { source, target, caster, ground, t, edge }, forward, side) {
  const age = t - edge;
  const release = smooth(age, -0.56, -0.25);
  const unwind = 1 - smooth(age, -0.28, 0.28);
  const gather = smooth(t, 0.14, 0.69);
  const spark = smooth(age, -1.11, -0.66);
  for (let i = 0; i < 3; i++) {
    const reveal = smooth(t, 0.16 + i * 0.24, 0.61 + i * 0.28) * unwind;
    if (reveal < 0.012) continue;
    const center = caster.clone().addScaledVector(up, 0.13 + (0.60 + release * 0.15) * i)
      .addScaledVector(forward, release * (0.19 + 0.43 * i));
    const radius = (2.05 - i * 0.25) * (0.38 + 0.62 * reveal) * (1 - release * 0.33);
    seal(b, center, radius, t, i, reveal, spark > 0.23 + i * 0.23);
  }
  for (let i = 0; i < 16; i++) {
    const entrance = smooth(t, 0.20 + (i % 5) * 0.11, 0.57 + (i % 5) * 0.11);
    const eject = smooth(age, -0.47 + (i % 4) * 0.062, 0.38 + (i % 4) * 0.105);
    const size = entrance * (1 - smooth(age, 0.36 + (i % 3) * 0.12, 0.88 + (i % 3) * 0.12));
    if (size < 0.009) continue;
    const angle = i * 2.4 + t * (1.04 + spark * 0.86) + i % 3 * 0.20;
    const orbit = polar(caster, 1.56 + (i % 5) * 0.18, angle,
      0.27 + (i % 7) * 0.23 + 0.15 * Math.sin(angle * 2));
    const end = polar(ground, 0.37 + (i % 5) * 0.38, i * 2.4, 0.17)
      .addScaledVector(forward, i % 3 * 0.51);
    const p = orbit.lerp(end, eject).addScaledVector(up, 1.16 * Math.sin(eject * Math.PI));
    const width = (0.11 + (i % 4) * 0.051) * size;
    b.mesh("shard", i % 3 ? shale : slate, p, [width * 1.58, width * 2.01, width], [i, t * 2.3, i + t]);
    if (spark > 0.08) {
      const glint = p.clone().addScaledVector(up, 0.47 * width).addScaledVector(b.toward, width * 0.39);
      b.bar(glint.clone().addScaledVector(side, width * -0.53), glint.addScaledVector(side, width * 0.53),
        i % 4 ? deepCyan : cyan, 0.052 * size * spark);
    }
  }

  if (gather > 0.008 && age < 0.32) {
    b.light(source, spark > 0.38 ? cyan : brass, (2.0 + spark * 4.5) * gather * unwind, 5.7);
  }
  const strength = smooth(age, -0.55, -0.30) * (1 - smooth(age, 0.075, 0.56));
  if (strength > 0.008) {
    const travel = smooth(age, -0.49, 0);
    const overrun = smooth(age, 0, 0.41);
    const origin = source.clone().addScaledVector(forward, 0.30).addScaledVector(up, -0.30);
    const center = origin.clone().lerp(target, travel).addScaledVector(forward, overrun * 1.31);
    for (let i = 0; i < 4; i++) {
      const radius = (0.40 + travel * 0.76 + overrun * 0.52) * (1 - i * 0.13);
      const arc = sample(25, u => {
        const a = (i % 2 ? -1 : 1) * Math.PI * (0.08 + u * 1.5) + i * 0.49;
        const back = (0.67 + i * 0.26) * Math.sin(Math.PI * u) ** 2;
        return center.clone().addScaledVector(forward, -back - i * 0.36)
          .addScaledVector(side, Math.cos(a) * radius)
          .addScaledVector(up, Math.sin(a) * radius * 0.76);
      });
      b.ribbon(arc, strength * (i % 2 ? 0.10 : 0.17), i === 0 ? ice : i === 3 ? deepCyan : cyan);
    }
    if (travel > 0.02) {
      b.ribbon([origin.clone().lerp(center, 0.29 + 0.64 * overrun), center],
        0.092 * strength, ice);
    }
  }
  if (age >= 0 && age < 0.64) {
    const burst = 1 - smooth(age, 0.05, 0.64);
    const drive = smooth(age, 0.0, 0.64);
    b.light(target, cyan, 8.1 * burst, 5.4);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const p = target.clone().addScaledVector(forward, drive * (0.80 + (i % 4) * 0.45))
        .addScaledVector(up, Math.sin(a) * (0.19 + drive * 0.84))
        .addScaledVector(side, Math.cos(a) * (0.28 + drive * 0.93));
      b.bar(p, p.clone().addScaledVector(forward, burst * (0.25 + (i % 3) * 0.19))
        .addScaledVector(side, Math.cos(a) * 0.24 * burst), i % 4 ? cyan : ice, 0.086 * burst);
    }
  }
}

function ward(b, { source, target, ground, t, edge, duration }, forward, side) {
  const age = t - edge;
  const recovery = duration - edge;
  const base = ground.clone().addScaledVector(up, 0.07);
  const radius = 1.54, height = 2.51;
  const dome = (a, p) => polar(base, radius * Math.cos(p), a, height * Math.sin(p));
  const seam = smooth(t, 0.19, 0.83);
  const crack = smooth(age, -0.11, 0.16);
  const intact = 1 - smooth(age, 0.02, 0.24);
  const front = Math.atan2(-forward.z, -forward.x);

  if (seam * intact > 0.009) {
    b.ring(base, radius * (0.74 + 0.26 * seam), brass, 0.066 * seam * intact);
    for (let i = 0; i < 8; i++) {
      const a = front + i * TAU / 8;
      const raise = smooth(t, 0.30 + i * 0.046, 0.96 + i * 0.072);
      const arc = sample(14, u => {
        return dome(a + crack * (i % 2 ? 0.15 : -0.15), lerp(crack * 0.18, 1.49 * raise, u))
          .addScaledVector(forward, crack * u * 0.11 * Math.cos(a - front));
      });
      b.ribbon(arc, (i % 2 ? 0.045 : 0.075) * raise * intact, i % 2 ? bronze : gold);
    }
    for (let i = 0; i < 3; i++) {
      const raise = smooth(t, 0.46 + i * 0.22, 0.97 + i * 0.26);
      const tilt = 0.26 + i * 0.41;
      for (let j = 0; j < 4; j++) {
        const start = front + j * TAU / 4 + (i % 2) * 0.15;
        const arc = sample(10, u => dome(start + u * (Math.PI / 2 - 0.09 - 0.28 * crack), tilt));
        b.ribbon(arc, 0.064 * raise * intact, i % 2 ? brass : gold);
      }
    }
  }

  const flight = smooth(age, -0.57, 0);
  const hit = dome(front, 0.59);
  const glint = smooth(age, -0.65, -0.42) * (1 - smooth(age, 0.06, 0.23));
  const onPath = u => source.clone().lerp(hit, u).addScaledVector(up, 0.62 * Math.sin(Math.PI * u));
  if (glint > 0.009) {
    const p = onPath(flight);
    const tail = onPath(Math.max(0, flight - (0.09 + 0.18 * flight) * glint));
    b.ribbon([tail, onPath(lerp(flight, Math.max(0, flight - 0.16), 0.5)), p], 0.097 * glint, cream);
    b.mesh("shard", cream, p, [0.21 * glint, 0.39 * glint, 0.21 * glint], [0, 4 * t, 0.24]);
    b.ring(p, 0.22 * glint, gold, 0.040 * glint, "screen");
    b.light(p, gold, 6.4 * glint, 4);
  }

  for (let i = 0; i < 27; i++) {
    const row = i % 3;
    const a = front + Math.floor(i / 3) * TAU / 9 + 0.20 * row;
    const p = 0.21 + row * 0.39;
    const entry = smooth(t, 0.19 + row * 0.24 + (i % 5) * 0.064, 0.89 + row * 0.26 + (i % 5) * 0.064);
    const fade = 1 - smooth(age, recovery * (0.43 + (i % 3) * 0.08), recovery);
    if (entry * fade < 0.012) continue;
    const lock = dome(a, p);
    const drift = clamp((age - (i % 4) * 0.025) / (0.52 + (i % 6) * 0.082), 0, 1);
    const spill = polar(base, (2.05 + (i % 5) * 0.31), a + (i % 2 ? 0.26 : -0.25), 0.05)
      .addScaledVector(forward, 0.28 + (i % 3) * 0.30);
    const at = polar(base, radius * (1.52 + (i % 3) * 0.19), a - 0.62 + (i % 4) * 0.18, 0.13)
      .lerp(lock, entry).lerp(spill, drift)
      .addScaledVector(up, 0.58 * Math.sin(Math.PI * entry) + (0.38 + (i % 4) * 0.29) * Math.sin(Math.PI * drift));
    const rise = new T.Vector3(-Math.cos(a) * Math.sin(p), Math.cos(p), -Math.sin(a) * Math.sin(p));
    const cross = new T.Vector3(-Math.sin(a), 0, Math.cos(a));
    rise.applyAxisAngle(cross, drift * (i % 2 ? 5.8 : -4.7));
    cross.applyAxisAngle(forward, drift * (2.1 + i % 4 * 1.04));
    const size = entry * fade * (i % 4 === 0 ? 1.28 : 0.86);
    const bright = drift < 0.18 || i % 4 === 0;
    const color = bright ? (i % 5 ? gold : cream) : (i % 3 ? bronze : brass);
    plate(b, color, at.clone().addScaledVector(rise, -0.13 * size), at.clone().addScaledVector(rise, 0.24 * size),
      cross, (0.19 + row * 0.038) * size);
  }

  if (age >= -0.08 && age < 0.36) {
    const spread = smooth(age, -0.07, 0.13);
    const flash = (1 - smooth(age, 0.06, 0.36)) * smooth(age, -0.08, 0.012);
    for (const hand of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const points = sample(5, u => dome(front + hand * u * spread * (0.24 + i * 0.38),
          0.59 + (i % 2 ? 1 : -1) * u * (0.13 + i * 0.11) + Math.sin(u * Math.PI * 4) * 0.078 * u));
        b.ribbon(points, 0.087 * flash, i % 2 ? gold : cream);
      }
    }
    b.light(target, cream, 7.3 * flash, 5.5);
    b.ring(hit.clone().addScaledVector(side, 0.04), 0.13 + 1.07 * spread, cream, 0.083 * flash, "screen");
  }
}

export function drawFrontierRunes(brush, name, context) {
  const { caster, ground, t, duration } = context;
  if (t < 0 || t >= duration) return;
  const forward = ground.clone().sub(caster).setY(0);
  if (forward.lengthSq() < 0.001) forward.copy(forwardAxis);
  forward.normalize();
  const side = forward.clone().cross(up);
  switch (name) {
    case "dragonfire":
      dragonfire(brush, context, forward, side);
      break;
    case "keeper":
      keeper(brush, context, forward, side);
      break;
    case "ward":
      ward(brush, context, forward, side);
      break;
  }
}
