import * as T from "three";
import { GATLING_SWEEP_TIMING } from "./event-positions.js";
import { zone } from "./layout.js";

const {smoothstep: smooth, lerp, clamp} = T.MathUtils;
const {release, primaryContact, primaryDuration, sweepContact, sweepDuration, shotInterval} = GATLING_SWEEP_TIMING;
const closingHit = primaryDuration + sweepContact;
const end = primaryDuration + sweepDuration;
const metal = [0xffc383, 0xffedb2, 0xd28051];
const grit = [0x896271, 0xb88170, 0xdbc39a];
const elapsed = (beat, time) => time + (beat.kind === "sweep" ? primaryDuration : 0);
const ground = mark => new T.Vector3(...zone(mark.side, "troop", mark.slot));
const lift = (point, x, y, z) => point.clone().add(new T.Vector3(x, y, z));

function linePosition(lanes, fraction, at) {
  const index = Math.min(lanes.length - 2, Math.floor(fraction));
  return at(lanes[index], "hit", 1.10).lerp(at(lanes[index + 1], "hit", 1.10), fraction - index);
}

export function gatlingSweepShot(beat, time) {
  const progress = elapsed(beat, time);
  const {lanes} = beat.gatlingSweep;
  const crew = ground(beat.from);
  const front = ground(lanes[0]);
  const far = ground(lanes.at(-1));
  const pullback = smooth(progress, release - 125, primaryContact - 25);
  const follow = smooth(progress, primaryContact, closingHit + 80);
  const close = lift(crew, .35, .95, .16);
  const wide = lift(crew.clone().lerp(front.clone().lerp(far, follow * .70), .56), 0, 1.07, .48);
  const span = Math.max(17.4, crew.distanceTo(far) + 5.5);
  return {
    focus: close.lerp(wide, pullback),
    yaw: lerp(.68, lerp(.19, -.045, follow), pullback),
    tilt: lerp(.26, .59, pullback),
    span: lerp(9.3, span, pullback),
    mix: 1 - smooth(progress, closingHit + 387, end),
  };
}

export function drawGatlingSweep(beat, actor, time, {at, movePawn, tracer, gunFlash, dot, impactSparks, flecks}) {
  const t = elapsed(beat, time);
  const {lanes} = beat.gatlingSweep;
  const bearing = instant => smooth(instant, primaryContact - 15, closingHit - 126) * (lanes.length - 1);
  const aim = linePosition(lanes, bearing(t), at);
  const rev = smooth(t, 80, release);
  const fire = smooth(t, release - 44, release + 42) * (1 - smooth(t, closingHit - 67, closingHit + 333));
  const shake = Math.sin(t * .041) * fire;
  movePawn(actor, -.17 * fire - .06 * shake, .023 * Math.abs(shake), .040 * shake, .056 * shake);

  const model = actor?.model;
  const pivot = model?.getObjectByName("gatling-pivot");
  const spin = 3.65 * rev + .025 * clamp(t - release, 0, closingHit - release + 180);
  if (pivot) {
    const axis = aim.clone().sub(pivot.getWorldPosition(new T.Vector3()));
    pivot.rotation.y = -Math.atan2(axis.z, axis.x) * rev;
    pivot.rotation.z = .064 * shake;
  }
  const barrels = model?.getObjectByName("gatling-barrels");
  const crank = model?.getObjectByName("gatling-crank");
  const gunner = model?.getObjectByName("gatling-operator");
  if (barrels) barrels.rotation.x = spin;
  if (crank) crank.rotation.z = -spin * .72;
  if (gunner) gunner.rotation.z = -.16 * rev + .07 * shake;

  const muzzle = at(beat.from, "muzzle", 1.14);
  const origin = ground(beat.from);
  const rounds = Math.floor((closingHit - 128 - release) / shotInterval) + 1;
  for (let i = 0; i < rounds; i++) {
    const firedAt = release + i * shotInterval;
    const age = (t - firedAt) / 1000;
    if (age < 0 || age >= .64) continue;
    const flight = .001 * (primaryContact - release);
    const landing = linePosition(lanes, bearing(firedAt + 104), at);
    landing.y += .19 * Math.sin(i * 2.41);
    landing.z += .12 * Math.cos(i * 1.73);
    tracer(muzzle, landing, age / flight, .15, i % 3 === 0 ? 0xffe3a4 : 0xf8a25c, .35);
    if (age < .085) gunFlash(muzzle, landing, age, i % 3 === 0 ? 1.29 : .91);
    const fade = 1 - smooth(age, .34, .64);
    const casing = lift(muzzle, -.59 - 2.1 * age, age * (2.3 - 5.1 * age), .32 + age * 1.64);
    casing.y = Math.max(.22, casing.y);
    dot("chip", i % 3 === 0 ? 0xffcc77 : 0xbd8146, casing, .22 * fade, .088 * fade, .083 * fade, i, age * 17, age * -25);
    if (i % 3 === 0 && age > .085) {
      const cloud = lift(muzzle, -.15 + age * .66, age * 1.30, -.44 * age);
      const size = (.11 + age * .69) * fade;
      dot("chip", i % 2 ? 0x9f7a7d : 0xc69585, cloud, size * 1.55, size, size * 1.15, .19, i, age * 3);
    }
  }

  const hitAge = (time - beat.contact) / 1000;
  for (const mark of beat.targets) {
    const hit = at(mark, "hit", 1.10);
    impactSparks(hit, hitAge, metal, beat.kind === "gun" ? 1.65 : 1.24);
    if (hitAge >= 0 && hitAge < .27) {
      const width = .57 + 4.85 * hitAge;
      dot("ring", 0xeab775, hit, width, width * .76, 1 - hitAge / .27, .15, .86);
    }
    flecks(lift(ground(mark), .14, .16, .26), hitAge - .024, grit, 5);
  }
  flecks(lift(origin, -.20, .19, .48), (t - release - 23) / 1000, grit, 7);
}
