import * as T from "three";
import { TWIN_DRAW_TIMING } from "./event-positions.js";
import { zone } from "./layout.js";

const {smoothstep: smooth, lerp} = T.MathUtils;
const pulse = (t, open, peak, end) => smooth(t, open, peak) * (1 - smooth(t, peak, end));
const point = mark => new T.Vector3(...zone(mark.side, mark.at ?? "troop", mark.slot));
const shots = [
  {muzzle: "muzzle", release: TWIN_DRAW_TIMING.firstRelease, hit: TWIN_DRAW_TIMING.firstHit, lane: -1,
    shell: 0xfcb163, flash: 0xffc063, sparks: [0xffbc6d, 0xffe3a6, 0xdc774d]},
  {muzzle: "offhand-muzzle", release: TWIN_DRAW_TIMING.secondRelease, hit: TWIN_DRAW_TIMING.contact, lane: 1,
    shell: 0xf9dc98, flash: 0xffe5ad, sparks: [0xffe3a1, 0xfff3c8, 0xf99761]},
];

export function twinDrawShot(beat, elapsed) {
  const {firstRelease, firstHit, secondRelease, contact, duration} = TWIN_DRAW_TIMING;
  const source = point(beat.from);
  const target = point(beat.targets[0]);
  const reveal = smooth(elapsed, firstRelease - 110, firstHit - 20);
  const reaction = smooth(elapsed, secondRelease + 42, contact + 135);
  const draw = source.clone().lerp(target, .047).add(new T.Vector3(0, 1.29, .08));
  const cross = source.clone().lerp(target, .53).add(new T.Vector3(0, 1.48, .19));
  const finish = target.clone().lerp(source, .047).add(new T.Vector3(0, 1.14, .22));
  const span = Math.max(15.3, source.distanceTo(target) + 4.4);
  return {
    focus: draw.lerp(cross, reveal).lerp(finish, reaction),
    yaw: lerp(lerp(.69, .10, reveal), -.40, reaction),
    tilt: lerp(lerp(.24, .45, reveal), .28, reaction),
    span: lerp(lerp(8.15, span, reveal), 8.8, reaction),
    mix: 1 - smooth(elapsed, contact + 252, duration),
  };
}

export function drawTwinDraw(step, actor, victim, elapsed, {at, movePawn, tracer, gunFlash, dot, impactSparks, flecks}) {
  const {from, targets: [target], duration} = step;
  const {firstRelease, firstHit, secondRelease, contact} = TWIN_DRAW_TIMING;
  const origin = point(from);
  const destination = point(target);
  const direction = destination.clone().sub(origin).normalize();
  const yaw = -Math.atan2(direction.z, direction.x);
  const ready = smooth(elapsed, 115, firstRelease - 135);
  const returnToRest = 1 - smooth(elapsed, contact + 150, duration);
  const rightAim = smooth(elapsed, firstRelease - 250, firstRelease - 30) * returnToRest;
  const leftAim = smooth(elapsed, secondRelease - 315, secondRelease - 38) * returnToRest;
  const rightKick = pulse(elapsed, firstRelease, firstRelease + 44, firstRelease + 205);
  const leftKick = pulse(elapsed, secondRelease, secondRelease + 51, secondRelease + 223);
  const kick = .70 * rightKick + leftKick;
  movePawn(actor, .22 * ready * returnToRest - .21 * kick, -.075 * ready * returnToRest, .105 * (rightKick - leftKick),
    -.10 * ready * returnToRest + .24 * kick, yaw * ready * returnToRest + .18 * (rightKick - leftKick));
  actor?.model.getObjectByName("draw-arm")?.rotation.set(.17 * rightAim, .04 * leftKick, -1.43 * rightAim + .42 * rightKick);
  if (actor) {
    const offhand = actor.model.getObjectByName("offhand-draw-arm");
    const idleArm = actor.model.getObjectByName("billy-idle-arm");
    if (offhand) {
      if (idleArm) idleArm.visible = false;
      offhand.visible = true;
      offhand.rotation.set(-.11 * leftAim, -.15 * leftAim, 1.46 * leftAim + .41 * leftKick);
    }
  }

  // The first impact sells the double draw. The engine's single damage beat lands with the second.
  const graze = pulse(elapsed, firstHit, firstHit + 60, contact);
  if (elapsed >= firstHit && elapsed < contact)
    movePawn(victim, .40 * graze, .065 * graze, -.13 * graze, -.25 * graze, -.24 * graze);

  for (const shot of shots) {
    const {muzzle, lane, release, hit, shell, flash, sparks} = shot;
    if (elapsed < release) continue;
    const start = at(from, muzzle, 1.25);
    const impact = at(target, "hit", 1.13).add(new T.Vector3(0, -.13 * lane, .25 * lane));
    const sinceRelease = (elapsed - release) / 1000;
    const sinceHit = (elapsed - hit) / 1000;
    const air = 1 - smooth(sinceRelease, .28, .48);
    tracer(start, impact, (elapsed - release) / (hit - release), .21, flash, .30);
    gunFlash(start, impact, sinceRelease, lane > 0 ? 1.62 : 1.31);
    if (air > 0 && sinceRelease >= .045) {
      const smoke = start.clone().lerp(origin, .13).add(new T.Vector3(-.45, 1.1, lane * .68).multiplyScalar(sinceRelease));
      const size = air * (.12 + .65 * sinceRelease);
      dot("chip", 0x987475, smoke, 1.44 * size, size, size, .38, lane, sinceRelease * 2.2);
      const brass = start.clone().add(new T.Vector3(-3.2 * sinceRelease, sinceRelease * (2.4 - 8.2 * sinceRelease), lane * 2.1 * sinceRelease));
      dot("chip", shell, brass, .19 * air, .075 * air, .08 * air, sinceRelease * 12, lane, -sinceRelease * 24);
    }
    impactSparks(impact, sinceHit, sparks, lane > 0 ? 1.61 : 1.04);
    if (sinceHit >= 0 && sinceHit < .29) {
      const glow = 1 - sinceHit / .29;
      const size = .35 + sinceHit * 5.4;
      dot("ring", flash, impact, size, size, glow, 0, 1.02, 0);
    }
  }
  const dust = origin.clone().add(new T.Vector3(.28, .24, .47));
  flecks(dust, (elapsed - firstRelease - 22) / 1000, [0xc99a6a, 0x94736e, 0xf2c38e], 7);
}
