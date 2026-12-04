import * as T from "three";
import { zone } from "./layout.js";

const { lerp, smoothstep: smooth } = T.MathUtils;
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const obsidian = 0x122f2c;
const bronze = 0x30544b;
const emerald = 0x47c980;
const lime = 0xa3f797;
const white = 0xe6ffd9;
const offset = (point, x, y, z) => point.clone().add(new T.Vector3(x, y, z));
const floor = mark => new T.Vector3(...zone(mark.side, mark.at ?? "troop", mark.slot));
const pulse = (t, start, peak, end) => smooth(t, start, peak) * (1 - smooth(t, peak, end));
export const CAGE_LAUNCH = 0.63;
const SIGNAL_LANDS = 1.03;

export function greenPixelCageShot(beat, elapsed, closeup = true) {
  const time = elapsed / 1000;
  const age = (elapsed - beat.contact) / 1000;
  const from = floor(beat.from);
  const target = floor(beat.targets[0]);
  const cross = smooth(time, CAGE_LAUNCH - .14, SIGNAL_LANDS + .32);
  const track = pulse(time, CAGE_LAUNCH - .20, CAGE_LAUNCH + .19, SIGNAL_LANDS + .32);
  const lock = pulse(age, -.31, -.015, .12);
  const slam = pulse(age, -.009, .035, .31);
  const focus = from.lerp(target, .06 + .91 * cross);
  focus.x += .19 * slam * Math.sin(age * 58);
  focus.y = lerp(1.63, 1.74, cross) + .10 * lock - .14 * slam;
  focus.z += .14 + .30 * cross;
  const mix = smooth(time, .02, .23) * (1 - smooth(time, beat.duration / 1000 - .72, beat.duration / 1000 - .07));
  if (mix < .001) return null;
  return {
    focus,
    yaw: lerp(.63, .23, cross) - .13 * lock,
    tilt: lerp(.24, .36, cross) - .035 * lock,
    span: lerp(7.5, 8.9, cross) + 4.8 * track - .45 * lock + .55 * slam,
    mix: mix * (closeup ? 1 : .9),
  };
}

function drawStaffSeal(brush, source, ground, t) {
  const charge = pulse(t, .05, .43, CAGE_LAUNCH + .08);
  if (charge > .005) {
    const seal = offset(source, -.08, .08, 0);
    const radius = lerp(.88, .43, smooth(t, .20, CAGE_LAUNCH));
    const frame = corners.map(([x, y]) => seal.clone()
      .addScaledVector(brush.cameraRight, radius * .66 * (x - y))
      .addScaledVector(brush.cameraUp, radius * .66 * (x + y)));
    for (const [i, point] of frame.entries()) {
      const end = frame[(i + 1) % 4];
      brush.bar(point, point.clone().lerp(end, charge), emerald, .067 * charge);
      brush.mesh("box", lime, point, .145 * charge, [0, .55, t * 4]);
      brush.bar(point.clone().lerp(seal, .32), point.clone().lerp(seal, .57), white, .038 * charge);
    }
    brush.light(seal, lime, 6.4 * charge, 4);
  }

  if (t < CAGE_LAUNCH || t > SIGNAL_LANDS + .08) return;
  const speed = smooth(t, CAGE_LAUNCH, SIGNAL_LANDS);
  for (let i = 0; i < 13; i++) {
    const u = speed - i * .035;
    if (u < 0) break;
    const tip = source.clone().lerp(ground, u);
    const lift = Math.sin(u * Math.PI);
    tip.y += .88 * lift;
    tip.z += .095 * lift * (i % 2 ? 1 : -1);
    const scale = (1 - i * .06) * (1 - smooth(t, SIGNAL_LANDS, SIGNAL_LANDS + .08));
    brush.mesh("box", i === 0 ? white : i % 3 === 0 ? lime : emerald, tip,
      [.40 * scale, .18 * scale, .18 * scale], [0, 0, -.24]);
  }
}

function drawFloorSeal(brush, ground, t, age) {
  const trace = smooth(t, SIGNAL_LANDS - .045, SIGNAL_LANDS + .40);
  const fade = 1 - smooth(age, .22, 1.18);
  if (trace * fade <= .005) return;
  for (let i = -3; i <= 3; i++) {
    const a = i * .48;
    const u = smooth(trace, (i + 3) * .095, .44 + (i + 3) * .092);
    brush.bar(offset(ground, a, .217, -1.83), offset(ground, a, .217, lerp(-1.83, 1.83, u)),
      i === 0 ? emerald : bronze, fade * .045);
    brush.bar(offset(ground, -1.88, .222, a), offset(ground, lerp(-1.88, 1.88, u), .222, a),
      i === 0 ? emerald : bronze, fade * .045);
  }
  for (const [i, [x, z]] of corners.entries()) {
    const point = offset(ground, x * 1.80, .235, z * 1.69);
    const spark = pulse(t, SIGNAL_LANDS + i * .13 - .04, SIGNAL_LANDS + i * .13 + .07, SIGNAL_LANDS + i * .13 + .21);
    brush.mesh("box", spark > .38 ? white : emerald, point, [(0.26 + spark * .21) * fade, .09, (0.26 + spark * .21) * fade]);
    brush.bar(point, offset(point, x * .36, 0, 0), lime, trace * fade * .08);
    brush.bar(point, offset(point, 0, 0, z * .36), lime, trace * fade * .08);
  }
}

function drawCage(brush, ground, t, age) {
  const shell = 1 - smooth(age, .047, .185);
  if (shell <= .005) return;
  const crush = smooth(age, -.26, 0);
  const impact = pulse(age, -.015, .017, .15);
  const halfWidth = lerp(1.80, 1.23, crush);
  const halfDepth = lerp(1.69, 1.15, crush);
  const heights = corners.map((_, i) => lerp(3.12, 2.59, crush) *
    smooth(t, SIGNAL_LANDS + .06 + i * .13, SIGNAL_LANDS + .30 + i * .13));
  const base = corners.map(([x, z]) => offset(ground, x * halfWidth, .16, z * halfDepth));
  const caps = base.map((foot, i) => offset(foot, 0, heights[i], 0));
  for (const [i, foot] of base.entries()) {
    const height = heights[i];
    if (height < .006) continue;
    const cap = caps[i];
    const next = (i + 1) % 4;
    brush.mesh("box", obsidian, offset(foot, 0, .03, 0), [.53 * shell, .18, .53 * shell]);
    brush.bar(foot, cap, obsidian, .29 * shell);
    const [x, z] = corners[i];
    const strip = offset(foot, -x * .145, 0, -z * .145);
    brush.bar(strip, offset(strip, 0, height, 0), impact > .45 ? white : emerald, .084 * shell);
    for (const level of [.08, .53, .96]) {
      brush.mesh("box", level === .96 ? lime : bronze, offset(foot, 0, level * height, 0),
        [.39 * shell, .15 * shell, .39 * shell]);
    }
    const rail = smooth(t, 1.40 + i * .075, 1.76 + i * .075);
    if (rail < .005 || heights[next] < .02) continue;
    for (const level of [.16, 1]) {
      const start = foot.clone().lerp(cap, level);
      const end = base[next].clone().lerp(caps[next], level);
      const stop = start.clone().lerp(end, rail);
      brush.bar(start, stop, obsidian, .18 * shell);
      brush.bar(offset(start, 0, .083, 0), offset(stop, 0, .083, 0), impact > .45 ? white : lime, .060 * shell);
    }
    for (let j = 1; j <= 3; j++) {
      const form = smooth(t, 1.45 + i * .075 + j * .061, 1.68 + i * .075 + j * .061);
      if (form < .005) continue;
      const bottom = foot.clone().lerp(base[next], j / 4);
      const top = cap.clone().lerp(caps[next], j / 4);
      const end = bottom.clone().lerp(top, form);
      brush.bar(bottom, end, impact > .45 ? lime : emerald, (j === 2 ? .105 : .071) * shell);
      brush.mesh("box", lime, end, .135 * shell, [0, .78, 0]);
    }
  }
  const latch = smooth(t, 1.83, 2.13);
  if (latch > .005) {
    for (const i of [0, 1]) {
      const start = offset(caps[i], 0, .10, 0);
      const far = offset(caps[i + 2], 0, .10, 0);
      brush.bar(start, start.clone().lerp(far, latch * .51), lime, .11 * shell);
      brush.bar(far, far.clone().lerp(start, latch * .51), lime, .11 * shell);
    }
    brush.mesh("box", impact > .35 ? white : lime, offset(ground, 0, heights[0] + .28, 0),
      [.33 * latch * shell, .20 * shell, .33 * latch * shell], [0, Math.PI / 4, 0]);
  }
}

function drawBreak(brush, ground, target, age) {
  if (age < 0 || age >= 1.07) return;
  const wave = smooth(age, 0, .78);
  const radius = lerp(.80, 4.32, wave);
  const edge = corners.map(([x, z]) => offset(ground, x * radius, .25, z * radius * .86));
  for (const [i, point] of edge.entries()) {
    const end = edge[(i + 1) % 4];
    brush.bar(point, point.clone().lerp(end, .53), age < .10 ? white : lime, .117 * (1 - wave));
    brush.bar(point.clone().lerp(end, .63), end, emerald, .071 * (1 - wave));
  }
  for (let i = 0; i < 34; i++) {
    const angle = i * 2.39996;
    const reach = .64 + age * (2.50 + i % 6 * .56);
    const y = Math.max(.26, .45 + i % 5 * .34 + age * (3.3 + i % 4) - age * age * 6.8);
    const size = (.125 + (i % 4) * .055) * (1 - smooth(age, .29, 1.07));
    const point = offset(ground, reach * Math.cos(angle), y, reach * Math.sin(angle));
    brush.mesh("box", [white, lime, emerald, bronze][i % 4], point,
      [size, size * (1.2 + i % 3), size * .83], [angle + age * 7, age * 4 + angle, i + age * 9]);
  }
  brush.light(target, lime, 15 * (1 - smooth(age, 0, .39)), 6.5);
}

export function drawGreenPixelCage(brush, { source, target, ground, t, edge }) {
  const age = t - edge;
  drawStaffSeal(brush, source, offset(ground, 0, .27, 0), t);
  drawFloorSeal(brush, ground, t, age);
  drawCage(brush, ground, t, age);
  drawBreak(brush, ground, target, age);
  const lockLight = smooth(t, SIGNAL_LANDS - .04, SIGNAL_LANDS + .21) * (1 - smooth(age, -.06, .19));
  if (lockLight > .005) brush.light(offset(ground, 0, 1.18, 0), emerald, 4.4 * lockLight, 4.4);
}
