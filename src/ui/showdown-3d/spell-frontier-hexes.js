import * as T from "three";

const { smoothstep: smooth, lerp, clamp } = T.MathUtils;
const TAU = Math.PI * 2;
const UP = new T.Vector3(0, 1, 0);
const fern = 0x348358, jade = 0x52ce85, mint = 0xa7f8ba, frost = 0xe4ffe3;
const plum = 0x692478, lilac = 0xa052dd, orchid = 0xe19cff, quartz = 0xffe0ff;
const rust = 0x962e36, ember = 0xff733b, honey = 0xffc771;
const rose = 0xf25fa5, blush = 0xffc0e3, teal = 0x4bddd5, foam = 0xb8fff0;

function at(center, x, y, z) {
  return new T.Vector3(center.x + x, center.y + y, center.z + z);
}

function polar(center, radius, angle, y = 0) {
  return at(center, radius * Math.cos(angle), y, radius * Math.sin(angle));
}

function lanes(caster, ground) {
  const forward = new T.Vector3(ground.x - caster.x, 0, ground.z - caster.z);
  const distance = forward.length();
  if (distance < 0.001) forward.set(1, 0, 0);
  else forward.divideScalar(distance);
  const beside = new T.Vector3(-forward.z, 0, forward.x);
  const point = (along, across = 0, height = 0) => ground.clone()
    .addScaledVector(forward, along).addScaledVector(beside, across).addScaledVector(UP, height);
  return { distance, point };
}

function lob(source, landing, u, lift) {
  const tip = source.clone().lerp(landing, u);
  tip.y += 4 * u * (1 - u) * lift;
  return tip;
}

function seed(brush, source, landing, t, launch, land, lift, color, glint, chunky = true) {
  if (t < launch - 0.15 || t >= land + 0.09) return;
  const progress = smooth(t, launch, land);
  const size = smooth(t, launch - 0.15, launch + 0.12) * (1 - smooth(t, land - 0.02, land + 0.09));
  const tip = lob(source, landing, progress, lift);
  brush.mesh(chunky ? "box" : "shard", glint, tip,
    [0.24 * size, (chunky ? 0.23 : 0.44) * size, 0.21 * size], [t * 5, t * 7, t * 3]);
  for (let i = 1; i <= 4; i++) {
    const past = progress - 0.044 * i;
    if (past <= 0) break;
    brush.mesh("box", color, lob(source, landing, past, lift), (0.17 - 0.028 * i) * size,
      [i * 0.4, t * 4, -i * 0.6]);
  }
}

function fragments(brush, center, age, duration, spread, lift, count, palette, phase) {
  if (age < 0 || age >= duration) return;
  const u = age / duration;
  const rise = u * (1 - u);
  const fade = 1 - smooth(u, 0.27, 1);
  for (let i = 0; i < count; i++) {
    const a = phase + 2.39996 * i;
    const speed = 0.46 + ((i * 7) % 11) * 0.052;
    const position = polar(center, 0.14 + spread * speed * u, a,
      4 * rise * lift * (0.41 + (i % 5) * 0.12) - u * 0.42);
    const size = (0.095 + (i % 4) * 0.04) * fade;
    brush.mesh("box", palette[i % palette.length], position, [size, size * (0.7 + (i % 3) * 0.35), size],
      [a + 5 * u, (i % 7) * 0.41 + 4 * u, -a - 6 * u]);
  }
}

const CAGE_CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
export const CAGE_LAUNCH = 0.53;
const CAGE_LAND = 1.10;

function cageSealPoint(source, ground, time) {
  return lob(source, at(ground, 0, 0.14, 0), smooth(time, CAGE_LAUNCH, CAGE_LAND), 1.16);
}

export function greenPixelCageShot(source, ground, time, contact, duration, closeup) {
  const age = time - contact;
  const weight = smooth(time, 0, 0.36) * (1 - smooth(time, contact + 0.53, duration - 0.08));
  if (weight < 0.001) return null;

  const track = smooth(time, CAGE_LAUNCH, CAGE_LAND);
  const reveal = smooth(time, CAGE_LAND - 0.12, CAGE_LAND + 0.26);
  const flight = smooth(time, CAGE_LAUNCH - 0.13, CAGE_LAUNCH + 0.15) * (1 - reveal);
  const kick = age < 0 ? 0 : 1 - smooth(age, 0, 0.22);
  const jolt = Math.sin(age * 72) * kick;
  const focus = cageSealPoint(source, ground, time);
  focus.y = lerp(Math.max(0.97, focus.y - 0.45), ground.y + 1.26, reveal) + 0.08 * jolt;
  focus.z += 0.16 + 0.13 * jolt;
  return {
    focus,
    yaw: lerp(0.41, -0.32, track) - 0.13 * reveal,
    tilt: lerp(0.25, 0.41, reveal),
    span: lerp(6.8, 7.6, reveal) + 1.75 * flight - 0.44 * kick,
    mix: weight * (closeup ? 1 : 0.82),
  };
}

function cageSeal(brush, source, ground, t) {
  const glow = smooth(t, 0.08, 0.39) * (1 - smooth(t, CAGE_LAND - 0.06, CAGE_LAND + 0.04));
  if (glow < 0.005) return;
  const tip = cageSealPoint(source, ground, t);
  const size = (0.34 + 0.045 * Math.sin(t * 22)) * glow;
  const corners = CAGE_CORNERS.map(([x, y]) => {
    const angle = t * 4;
    const across = x * Math.cos(angle) - y * Math.sin(angle);
    const vertical = x * Math.sin(angle) + y * Math.cos(angle);
    return tip.clone().addScaledVector(brush.cameraRight, across * size)
      .addScaledVector(brush.cameraUp, vertical * size);
  });
  for (let i = 0; i < corners.length; i++) {
    brush.bar(corners[i], corners[(i + 1) % corners.length], mint, 0.105 * glow);
    brush.mesh("box", jade, corners[i], 0.18 * glow, [0.24, t * 5, t * 4]);
  }
  brush.mesh("box", frost, tip, 0.27 * glow, [t * 5, t * 7, t * 4]);
  brush.light(tip, jade, 4.7 * glow, 4.2);
  for (let i = 1; i <= 6; i++) {
    const past = t - i * 0.026;
    if (past <= CAGE_LAUNCH) break;
    brush.mesh("box", i % 2 ? jade : fern, cageSealPoint(source, ground, past),
      (0.26 - 0.027 * i) * glow, [i * 0.35, t * 4, -i * 0.27]);
  }
}

function cage(brush, { source, target, caster, ground, t, edge, duration }) {
  const age = t - edge;
  const { point } = lanes(caster, ground);
  cageSeal(brush, source, ground, t);

  const seal = smooth(t, CAGE_LAND - 0.03, CAGE_LAND + 0.29) * (1 - smooth(age, 0.12, 0.64));
  if (seal > 0.005) {
    const center = point(0, 0, 0.09);
    brush.sigil(center, 1.2, jade, seal, 4);
    const corners = CAGE_CORNERS.map(([x, z]) => point(x * 1.46 * seal, z * 1.34 * seal, 0.09));
    for (let i = 0; i < corners.length; i++) {
      brush.bar(corners[i], corners[(i + 1) % corners.length], fern, 0.13 * seal);
      brush.mesh("box", mint, corners[i], [0.28 * seal, 0.12, 0.28 * seal], [0, Math.PI / 4, 0]);
    }
  }

  const crush = smooth(age, -0.17, 0.052);
  const shell = 1 - smooth(age, 0.015, 0.14);
  if (shell > 0.005) {
    const foot = (x, z, h) => point(x * lerp(1.46, 0.38, crush), z * lerp(1.34, 0.34, crush), h);
    const height = i => 2.76 * smooth(t, 1.23 + i * 0.074, 1.63 + i * 0.074) * (1 - 0.66 * crush);
    for (let i = 0; i < CAGE_CORNERS.length; i++) {
      const [x, z] = CAGE_CORNERS[i];
      const nextCorner = (i + 1) % CAGE_CORNERS.length;
      const [nx, nz] = CAGE_CORNERS[nextCorner];
      const h = height(i), next = height(nextCorner);
      if (h < 0.005) continue;
      const home = foot(x, z, 0.11 + 0.37 * crush);
      const cap = at(home, 0, h, 0);
      brush.mesh("box", fern, home, [0.37 * shell, 0.22 * shell, 0.37 * shell]);
      brush.bar(home, cap, jade, 0.18 * shell);
      brush.mesh("box", mint, cap, [0.27 * shell, 0.25 * shell, 0.27 * shell], [0, 0.33, 0]);
      brush.mesh("box", frost, at(cap, 0, 0.15 * shell, 0), 0.11 * shell, [0, -0.35, 0]);

      if (next < 0.05) continue;
      const rail = smooth(t, 1.49 + i * 0.055, 1.81 + i * 0.055);
      const end = foot(nx, nz, home.y - ground.y + next);
      brush.bar(cap, cap.clone().lerp(end, rail), mint, 0.085 * shell);
      brush.bar(at(home, 0, 0.31, 0), foot(lerp(x, nx, rail), lerp(z, nz, rail), home.y - ground.y + 0.31), fern, 0.09 * shell);
      for (let j = 1; j <= 3; j++) {
        const along = j / 4;
        const wire = smooth(t, 1.45 + i * 0.045 + j * 0.036, 1.70 + i * 0.045 + j * 0.036);
        if (wire < 0.005) continue;
        const bottom = foot(lerp(x, nx, along), lerp(z, nz, along), home.y - ground.y);
        const top = at(bottom, 0, lerp(h, next, along) * wire, 0);
        brush.bar(bottom, top, j === 2 ? jade : fern, (j === 2 ? 0.074 : 0.052) * shell);
        if (j === 2) brush.mesh("box", mint, at(bottom, 0, lerp(h, next, along) * wire * 0.65, 0),
          0.15 * shell, [0, Math.PI / 4, Math.PI / 4]);
      }
    }
  }

  if (age >= 0 && age < 0.58) {
    const flash = 1 - smooth(age, 0.02, 0.58);
    brush.ring(point(0, 0, 0.10), 0.41 + 1.74 * (1 - flash), mint, 0.092 * flash);
    brush.mesh("box", frost, target, 0.42 * (1 - smooth(age, 0, 0.18)), [t * 3, t * 5, 0.26]);
    brush.light(target, jade, 7 * flash, 5.5);
  }
  fragments(brush, target, age, Math.min(0.91, duration - edge), 2.85, 1.19, 22, [jade, fern, mint, frost], 0.82);
}

function chimes(brush, { source, target, caster, ground, t, edge, duration }) {
  const age = t - edge;
  const { distance, point } = lanes(caster, ground);
  const bell = smooth(t, 0.06, 0.36) * (1 - smooth(t, 0.64, 1.12));
  if (bell > 0.005) {
    for (const side of [-1, 1]) {
      const center = source.clone().addScaledVector(brush.cameraRight, side * (0.19 + 0.85 * (1 - bell)));
      brush.ring(center, 0.26 + 0.25 * (1 - bell), side === -1 ? rose : teal, 0.065 * bell, "screen");
      brush.mesh("shard", honey, center, [0.17 * bell, 0.56 * bell, 0.17 * bell], [0, t * 4, side * 0.36]);
    }
  }

  const reveal = smooth(t, 0.40, edge - 0.31);
  const forwardEdge = Math.min(1.78, Math.max(1.16, distance * 0.25));
  const start = -Math.max(1.3, distance) + 0.22;
  const rearTail = Math.min(0.86, duration - edge);
  for (const side of [-1, 1]) {
    const color = side === -1 ? rose : teal;
    const highlight = side === -1 ? blush : foam;
    const shadow = side === -1 ? 0x98476d : 0x267f80;
    for (let i = 0; i < 12; i++) {
      const route = i / 11;
      const along = lerp(start, forwardEdge, route);
      const stagger = side < 0 ? 0 : 0.078;
      const arrival = edge + (along < 0 ? along / -start * (edge - 0.55) : along / forwardEdge * 0.24) + stagger;
      const local = t - arrival;
      const show = smooth(local, -0.20, 0.025) * (1 - smooth(age, along < -0.5 ? -0.24 : 0.24, rearTail));
      if (show < 0.005) continue;
      const after = 1 - smooth(local, 0.15, 0.67);
      const accent = (i % 5 === (side < 0 ? 0 : 2) ? 0.48 : 0) + (i % 3) * 0.15;
      const h = show * (0.36 + accent + after * (0.75 + 0.53 * reveal));
      const across = side * (1.0 + 0.46 * Math.sin(route * Math.PI) + stagger);
      const base = point(along, across, 0.10);
      const cap = at(base, 0, h, 0);
      brush.mesh("box", shadow, at(base, 0, h * 0.24, 0), [0.26 * show, h * 0.53, 0.26 * show]);
      brush.bar(at(base, 0, h * 0.14, 0), cap, color, 0.16 * show);
      brush.mesh("box", highlight, cap, [0.23 * show, 0.12 * show, 0.23 * show], [0, side * 0.27, 0]);
      if (i % 3 === 0) {
        brush.mesh("box", honey, at(cap, 0, 0.24 * show * after, 0), 0.116 * show * after,
          [0, side * 0.51, 0.42]);
      }
      if (i > 0) brush.bar(base, point(lerp(start, forwardEdge, (i - 1) / 11), across, 0.10), shadow, 0.064 * show);
    }
  }

  for (let i = 0; i < 3; i++) {
    const local = age + 0.06 - i * 0.112;
    if (local < 0 || local >= 0.61) continue;
    const spread = smooth(local, 0, 0.61), fade = 1 - spread;
    const across = 0.41 + i * 0.16;
    const radius = 0.24 + 2.13 * spread;
    const center = point(0.91 * spread, i === 1 ? -across * spread : across * spread, 0.14 + (1 - spread) * (i === 0 ? 1.03 : 0.24));
    brush.ring(center, radius, i === 1 ? rose : teal, 0.091 * fade, i === 0 ? "screen" : "ground");
    for (let j = 0; j < 6; j++) {
      brush.mesh("box", i === 1 ? blush : foam, polar(center, radius, j * TAU / 6 + i * 0.32), 0.11 * fade,
        [0, j * 0.45, 0.31]);
    }
  }
  if (age >= 0 && age < 0.35) brush.light(target, 0xb0fbd7, 6 * (1 - smooth(age, 0, 0.35)), 5);
  fragments(brush, target, age, Math.min(0.57, rearTail), 1.99, 0.66, 11, [blush, teal, honey], 1.32);
}

function bloom(brush, { source, target, caster, ground, t, edge, duration }) {
  const age = t - edge;
  const tail = duration - edge;
  const { point } = lanes(caster, ground);
  const roots = [point(-0.75, -0.83, 0.075), point(-0.14, 0.95, 0.075), point(0.88, -0.38, 0.075)];
  const rest = 1 - smooth(age, 0.25, Math.min(1.12, tail));
  for (let i = 0; i < roots.length; i++) {
    const launch = 0.30 + i * 0.16, land = launch + 0.57;
    seed(brush, source, roots[i], t, launch, land, 0.91 + i * 0.26, jade, mint, false);
    const sprout = smooth(t, land - 0.02, land + 0.25) * rest;
    if (sprout > 0.005) {
      const a = -2.1 + i * 2.24;
      brush.mesh("shard", jade, at(roots[i], 0, 0.24 * sprout, 0), [0.31 * sprout, 0.65 * sprout, 0.30 * sprout], [0.31, a, 0.40]);
      brush.bar(roots[i], polar(roots[i], 0.56 * sprout, a, 0.39 * sprout), mint, 0.076 * sprout);
      brush.arc(roots[i], 0.53 * sprout, a - 0.55, a - 0.55 + sprout * 2.2, fern, 0.075 * sprout, "ground", 5);
    }
  }

  const open = smooth(age, -0.40, 0.12);
  const recoil = smooth(age, -0.10, 0.20);
  const basis = Math.atan2(caster.z - ground.z, caster.x - ground.x);
  for (let i = 0; i < 2; i++) {
    const grow = smooth(t, 0.95 + i * 0.13, edge - 0.28 + i * 0.06);
    if (grow * rest < 0.005) continue;
    const coil = u => polar(ground, 1.22 + Math.sin(u * Math.PI) * 0.32 + open * u * 0.42,
      basis + i * Math.PI + u * (2.70 - open * 0.91),
      0.12 + u * (2.42 + i * 0.28 + open * 0.18) * (1 - 0.64 * recoil));
    for (let j = 0; j < 12; j++) {
      const u = j / 12 * grow, next = (j + 1) / 12 * grow;
      const from = coil(u), to = coil(next);
      brush.bar(from, to, i === 0 ? lilac : plum, (0.23 - u * 0.14) * rest);
      if (j % 3 === 1) {
        const direction = from.clone().sub(ground).setY(0).normalize();
        const tip = from.clone().addScaledVector(direction, (0.62 - u * 0.22) * grow * rest);
        tip.y += (0.25 + u * 0.09) * rest;
        brush.bar(from, tip, plum, 0.14 * rest);
        brush.mesh("shard", orchid, tip, [0.15 * rest, 0.29 * rest, 0.16 * rest], [0.37, u * TAU, i === 0 ? 0.55 : -0.55]);
      }
      if (j % 3 === 0) brush.mesh("shard", i === 0 ? orchid : lilac, to, 0.20 * rest, [u, i + t, u + 0.4]);
    }
  }

  for (let i = 0; i < 7; i++) {
    const start = edge - 0.85 + (i % 4) * 0.086;
    const show = smooth(t, start, start + 0.28) * rest;
    if (show < 0.005) continue;
    const a = basis + (i + 0.14) * TAU / 7 + (i % 3) * 0.11;
    const root = polar(ground, (0.75 + (i % 3) * 0.10) * show, a, 0.21);
    const low = i === 3 || i === 4;
    const reach = (0.77 + (i % 3) * 0.14 + 1.35 * open) * show;
    const tip = polar(root, reach, a, show * (low ? 0.81 - 0.43 * open : 1.64 - 0.89 * open));
    const spine = tip.clone().sub(root);
    const side = new T.Vector3(-Math.sin(a), 0, Math.cos(a));
    const up = spine.clone().normalize();
    const rotation = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side, up, side.clone().cross(up)));
    const center = root.clone().lerp(tip, 0.52);
    brush.mesh("shard", i % 3 === 0 ? orchid : lilac, center,
      [(0.62 + 0.36 * open) * show, spine.length() * 0.97, 0.37 * show], rotation);
    brush.bar(at(root, 0, 0.07, 0), at(tip, 0, 0.085, 0), i % 3 === 0 ? quartz : orchid, 0.082 * show);
    brush.bar(root, center.clone().addScaledVector(side, 0.37 * show), plum, 0.18 * show);
  }

  if (age >= 0 && age < 0.57) {
    const flash = 1 - smooth(age, 0, 0.57);
    brush.ring(point(0, 0, 0.12), 0.68 + 2.01 * (1 - flash), orchid, 0.102 * flash);
    brush.light(target, lilac, 9 * flash, 5.4);
  }
  fragments(brush, point(0, 0, 0.46), age, Math.min(0.93, tail), 3.35, 1.21, 23, [orchid, plum, mint, lilac], 2.18);
}

function split(brush, points, advance, width, shadow, core) {
  const length = points.length - 1;
  for (let i = 0; i < length; i++) {
    const progress = clamp(advance * length - i, 0, 1);
    if (progress <= 0) break;
    const from = points[i];
    const to = from.clone().lerp(points[i + 1], progress);
    brush.bar(from, to, shadow, width * (i % 3 === 1 ? 1.12 : 0.83));
    brush.bar(at(from, 0, width * 0.43, 0), at(to, 0, width * 0.43, 0), core, width * 0.34);
  }
}

const FRACTURE = [0, -0.28, 0.45, -0.44, 0.15, -0.15, 0.36, -0.53, 0.24, 0];

function faultline(brush, { source, target, caster, ground, t, edge, duration }) {
  const age = t - edge;
  const tail = duration - edge;
  const { distance, point } = lanes(caster, ground);
  const run = Math.max(distance, 1.12);
  const origin = point(-run, 0, 0.09);
  seed(brush, source, origin, t, 0.29, 0.75, 0.27, rust, honey, false);

  const advance = smooth(t, 0.64, edge - 0.18);
  const heat = 1 - smooth(age, 0.12, Math.min(0.97, tail));
  if (advance * heat > 0.005) {
    const cracks = FRACTURE.map((x, i) => point(-run + (run - 0.45) * i / (FRACTURE.length - 1), x, 0.08));
    split(brush, cracks, advance, 0.31 * heat, rust, ember);
    for (const [i, side] of [[2, -1], [4, 1], [6, -1], [8, 1]]) {
      const along = -run + (run - 0.45) * i / (FRACTURE.length - 1);
      const branch = clamp((advance * (FRACTURE.length - 1) - i) * 0.70, 0, 1);
      const across = FRACTURE[i];
      split(brush, [cracks[i], point(along + 0.22, across + side * 0.51, 0.08),
        point(along - 0.12, across + side * 0.94, 0.08), point(along + 0.54, across + side * 1.28, 0.08)],
      branch, 0.16 * heat, rust, honey);
      if (branch > 0.23) {
        const top = 0.22 + (1 - advance) * 0.57;
        brush.mesh("box", ember, point(along, across + side * 0.52, top * heat), 0.14 * heat, [t * 3, t + i, 0.27]);
      }
    }
    const head = point(lerp(-run, -0.45, advance), 0, 0.16);
    brush.light(head, ember, 3.5 * advance * heat, 4.2);
  }

  for (const side of [-1, 1]) {
    const progress = smooth(age, -0.40 + side * 0.05, 0.10 + side * 0.04);
    const decay = 1 - smooth(age, 0.23, Math.min(1.02, tail));
    if (progress * decay < 0.005) continue;
    const gap = side === -1 ? 1.19 : 1.35;
    const mouth = side === -1 ? -0.28 : 0.29;
    const cracks = [point(-0.45, 0, 0.08), point(-0.58, side * 0.46, 0.08),
      point(mouth, side * gap, 0.093), point(0.61, side * (gap + 0.24), 0.08),
      point(1.13, side * (gap + 0.06), 0.08), point(1.55, side * (gap + 0.53), 0.08)];
    split(brush, cracks, progress, 0.32 * decay, plum, lilac);
    const vent = smooth(age, -0.10 + side * 0.026, 0.055 + side * 0.03) * (1 - smooth(age, 0.15, 0.63));
    if (vent > 0.005) {
      const height = (side === -1 ? 2.59 : 2.12) * vent;
      const base = cracks[2];
      const middle = point(mouth + 0.29, side * (gap + 0.12), 0.57 * height);
      const tip = point(mouth + side * 0.31, side * (gap + 0.28), height);
      brush.ribbon([base, middle, tip], 0.45 * vent, lilac);
      brush.ribbon([at(base, 0, 0.07, 0), at(middle, 0, 0.07, 0.03), at(tip, 0, 0.07, 0.03)], 0.17 * vent, quartz);
      brush.bar(base, point(mouth - 0.48, side * (gap + 0.30), height * 0.63), orchid, 0.16 * vent);
      brush.bar(cracks[3], point(mouth + 0.84, side * (gap + 0.21), height * 0.38), lilac, 0.26 * vent);
    }
    fragments(brush, at(cracks[2], 0, 0.33, 0), age - (side === -1 ? 0 : 0.06),
      Math.min(0.78, tail - 0.06), 1.65, side === -1 ? 2.12 : 1.74, 12, [plum, orchid, ember, honey], side);
  }

  if (age >= 0 && age < 0.49) {
    const flash = 1 - smooth(age, 0, 0.49);
    brush.ring(point(0, 0, 0.11), 0.39 + (1 - flash) * 1.70, orchid, 0.09 * flash);
    brush.light(target, lilac, 8.3 * flash, 5.1);
  }
}

export function drawFrontierHexes(brush, name, context) {
  switch (name) {
    case "cage": cage(brush, context); break;
    case "chimes": chimes(brush, context); break;
    case "bloom": bloom(brush, context); break;
    case "faultline": faultline(brush, context); break;
  }
}
