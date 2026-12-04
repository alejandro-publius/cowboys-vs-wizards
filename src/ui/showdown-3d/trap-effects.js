import { Vector3, MathUtils } from "three";
import { BEAR_TRAP_TIMING } from "./event-positions.js";
import { zone } from "./layout.js";

const { smoothstep: smooth, lerp } = MathUtils;
const pulse = (time, start, top, end) => smooth(time, start, top) * (1 - smooth(time, top, end));
const gold = [0xffeabd, 0xe8a558, 0xffce83];
const violet = [0xecd8ff, 0xb48aca, 0x765c91];
const shale = [0x66535a, 0x8b746b, 0xa79379];

export function bearTrapFloor(target) {
  const [x, , z] = zone(target.side, "troop", target.slot);
  return new Vector3(x + (target.side === "wizard" ? -1.07 : 1.07), 0.12, z + 0.28);
}

export function bearTrapShot(beat, time) {
  const foot = bearTrapFloor(beat.targets[0]);
  const close = smooth(time, 185, beat.contact - 112) * (1 - smooth(time, beat.contact + 150, beat.contact + 617));
  const jolt = pulse(time, beat.contact - 1, beat.contact + 19, beat.contact + 105);
  return {
    focus: foot.add(new Vector3(.39 * (1 - close) + .10 * jolt, lerp(1.07, .61, close) - .04 * jolt, .04)),
    yaw: lerp(.55, .71, close) + .025 * jolt,
    tilt: lerp(.42, .235, close),
    span: lerp(9.1, 4.8, close) + .19 * jolt,
    mix: smooth(time, 0, 136) * (1 - smooth(time, beat.duration - 214, beat.duration)),
  };
}

function stepIntoTrap(victim, plate, time, edge, stopped, movePawn) {
  const model = victim?.model;
  if (!model) return;
  const dir = victim.side === "wizard" ? -1 : 1;
  const approach = smooth(time, .12, edge - .05);
  const age = time - edge;
  const recoil = pulse(age, 0, .117, .52);
  const release = 1 - smooth(age, .34, .72);
  const fall = stopped ? smooth(age, .13, .64) : 0;
  const lift = pulse(time, .32, edge - .22, edge - .01);
  const stride = approach * (stopped ? 1 : release);
  const lead = model.getObjectByName("skeleton-lead-leg");
  // Other troop models keep their normal hit and fall pose after the jaws close.
  if (!lead) {
    if (age < 0) movePawn(victim, dir * .83 * approach, .04 * lift, .25 * approach, -dir * .11 * approach);
    else {
      model.position.x += dir * .83 * stride;
      model.position.z += .25 * stride;
    }
    return;
  }
  const other = model.getObjectByName("skeleton-rear-leg");
  const arm = model.getObjectByName("dagger-arm");
  const snapBack = recoil * (1 - .65 * fall);
  movePawn(victim, dir * (.82 * stride - .42 * snapBack), .085 * lift + .13 * snapBack - .35 * fall,
    .28 * stride - .12 * snapBack, dir * (-.15 * stride + .61 * snapBack + 1.22 * fall), -.22 * stride);
  lead.rotation.set(-.24 * lift, 0, dir * (.31 * stride + .53 * lift - .66 * snapBack));
  other.rotation.set(.28 * snapBack, 0, -dir * (.32 * lift + .56 * snapBack - .24 * fall));
  arm.rotation.set(-.70 * lift - .86 * snapBack, .25 * snapBack, .55 * lift + 1.25 * snapBack - .58 * fall);
  const pin = smooth(age, -.115, 0) * (1 - smooth(age, .17, stopped ? .49 : .58));
  if (pin > 0) {
    const toe = model.getObjectByName("trap-toe").getWorldPosition(new Vector3());
    const pan = plate.getWorldPosition(new Vector3()).add(new Vector3(0, .058, 0));
    // These pawns share the board's world axes. Keep the toe at the hinge during the recoil.
    model.position.addScaledVector(pan.sub(toe), pin);
  }
}

export function drawBearTrap({prop, foot, victim, step, time, movePawn, dot, bar, impactSparks}) {
  const edge = step.contact / 1000;
  const t = time / 1000;
  const age = t - edge;
  const click = BEAR_TRAP_TIMING.click / 1000;
  const snap = smooth(t, click, edge);
  const pry = step.stopped ? 0 : smooth(age, .36, .63);
  const kick = pulse(age, 0, .045, .16) * Math.cos(age * 55);
  prop.position.y -= .16 * (1 - smooth(t, .28, click)) + .36 * smooth(age, .58, step.duration / 1000 - edge);
  prop.rotation.set(0, -.19, kick * .032);
  const plate = prop.getObjectByName("pressure-plate");
  plate.position.y = .19 - .10 * smooth(t, click - .06, click) + .07 * pry;
  for (const side of [-1, 1]) {
    prop.getObjectByName("iron-jaw-" + side).rotation.x = -side * (.10 + 1.35 * snap - .72 * pry - .12 * kick);
  }
  stepIntoTrap(victim, plate, t, edge, step.stopped, movePawn);

  const grit = 1 - smooth(age, .045, .52);
  if (grit > 0) {
    for (let i = 0; i < 14; i++) {
      const theta = i * 2.39996;
      const burst = Math.max(0, age);
      const reach = .62 + .20 * (i % 3) + burst * (1.21 + .11 * i);
      const dust = foot.clone().add(new Vector3(Math.cos(theta) * reach,
        .025 + Math.max(0, burst * (1.63 + i % 4 * .36) - 5.5 * burst * burst), Math.sin(theta) * reach * .74));
      const size = (.13 + .043 * (i % 3)) * grit;
      dot("chip", shale[i % 3], dust, 1.63 * size, .73 * size, size, t * i, theta, age * 7);
    }
  }
  if (age < 0 || age >= .22) return;
  const seam = foot.clone().add(new Vector3(0, .47, 0));
  impactSparks(seam, age * 1.45, gold, 1.30);
  const glow = 1 - smooth(age, 0, .17);
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.39996;
    const out = new Vector3(Math.cos(angle), .38 + .14 * (i % 3), Math.sin(angle));
    const start = seam.clone().addScaledVector(out, .18 + age * 2.95);
    const end = start.clone().addScaledVector(out, (.34 + .13 * (i % 3)) * glow);
    bar(start, end, gold[i % 3], .071 * glow);
  }
}

export function drawHex({ prop, foot, target, victim, muzzle, t, edge, dot, bar, movePawn }) {
  const age = t - edge;
  const dir = target.side === "cowboy" ? 1 : -1;
  const reach = smooth(t, 0.14, edge - 0.10);
  const recover = 1 - smooth(age, 0.20, 0.46);
  // Start a thrust, arrest it for a readable hold, then release the attacker back to rest.
  const hold = reach * recover;
  movePawn(victim, dir * 0.39 * hold, 0, 0, -dir * 0.18 * hold);
  prop.getObjectByName("cloth-charm").rotation.z = -dir * 1.03 * smooth(age, -0.13, 0.07);
  for (let i = 0; i < 5; i++) {
    const flame = prop.getObjectByName("candle-flame-" + i);
    const lit = 1 - smooth(age, -0.22 + i * 0.016, i * 0.012);
    flame.scale.set(lit, lit * (1 + 0.11 * Math.sin(t * 25 + i)), lit);
    flame.visible = lit > 0.03;
  }
  // Two broken chalk crescents tighten against the shadow. Leave the Wraith its five-point seal.
  const chalk = smooth(t, 0.21, edge - 0.06) * (1 - smooth(age, 0.13, 0.42));
  if (chalk > 0) {
    const radius = 1.42 - 0.35 * smooth(age, -0.15, 0.055);
    const point = (a) => foot.clone().add(new Vector3(Math.cos(a) * radius, 0.16, Math.sin(a) * radius * 0.83));
    for (const turn of [0, Math.PI]) {
      for (let i = 0; i < 6; i++) {
        const start = turn - 0.96 + i * 0.32;
        bar(point(start), point(start + 0.29 * chalk), violet[i % 3], 0.12 * chalk);
      }
    }
  }
  const length = 1.15 * smooth(t, edge - 0.30, edge - 0.035);
  const trail = 1 - smooth(age, -0.015, 0.15);
  if (length > 0 && trail > 0) {
    const end = muzzle.clone().add(new Vector3(dir * length, 0.05, 0));
    bar(end.clone().lerp(muzzle, trail), end, violet[0], 0.14 * trail);
    dot("shard", violet[1], end, 0.21 * trail);
  }
  if (age >= 0 && age < 0.29) {
    const f = 1 - smooth(age, 0.025, 0.29);
    for (let i = 0; i < 4; i++) {
      const ash = muzzle.clone().add(new Vector3(dir * (1.1 - i * 0.17), 0.13 - age * (0.6 + i), (i - 1.5) * age));
      dot("shard", violet[i % 3], ash, 0.11 * f, 0.18 * f, 0.11 * f, age * i, 0, i);
    }
  }
}
