import * as T from "three";
import { LANTERN_RUSH_TIMING } from "./event-positions.js";
import { zone } from "./layout.js";

const {smoothstep: smooth, lerp} = T.MathUtils;
const {launch, contact, duration} = LANTERN_RUSH_TIMING;
const pulse = (t, lo, peak, hi) => smooth(t, lo, peak) * (1 - smooth(t, peak, hi));
const ground = mark => new T.Vector3(...zone(mark.side, mark.at ?? "troop", mark.slot));
const travelAt = t => smooth(t, launch, contact) * (1 - smooth(t, contact + 155, duration - 88));
const embers = [0xb85d43, 0xffad57, 0xffe1a0];

export function lanternRushShot(beat, time) {
  const from = ground(beat.from);
  const target = ground(beat.targets[0]);
  const charge = travelAt(time);
  const chase = pulse(time, launch - 65, launch + 247, contact + 85);
  const snap = pulse(time, contact - 3, contact + 28, contact + 111);
  return {
    focus: from.clone().lerp(target, .031 + .893 * charge)
      .add(new T.Vector3(-.15 * snap, 1.38 - .22 * chase + .05 * snap, .10 + .40 * chase)),
    yaw: lerp(.67, -.25, charge) + .035 * snap,
    tilt: lerp(.34, .25, chase),
    span: lerp(7.9, Math.max(12.4, from.distanceTo(target) + 2), chase) + .30 * snap,
    mix: smooth(time, 0, 145) * (1 - smooth(time, duration - 250, duration)),
  };
}

export function createLanternRush(parent, {bar, dot, movePawn, impactSparks, flecks}) {
  const flameLight = new T.PointLight(0xffa049, 0, 4.1, 2);
  flameLight.name = "lantern-rush-light";
  parent.add(flameLight);
  let actor, arms, chain, flame;
  const hit = new T.Vector3(), lamp = new T.Vector3(), previous = new T.Vector3(), end = new T.Vector3();
  const align = new T.Vector3();

  function clear() {
    arms?.rotation.set(0, 0, 0);
    chain?.rotation.set(0, 0, 0);
    flameLight.intensity = 0;
    actor = arms = chain = flame = null;
  }
  function draw(token, origin, target, time) {
    if (!token) return;
    if (actor !== token) {
      clear();
      actor = token;
      arms = token.model.getObjectByName("bound-arms");
      chain = arms?.getObjectByName("lantern-chain");
      flame = chain?.getObjectByName("lantern-flame");
      hit.copy(target);
    }
    if (!flame) return;
    const dx = hit.x - origin.x;
    const dz = hit.z - origin.z;
    const dir = Math.sign(dx) || 1;
    const heading = Math.atan2(dx, dz);

    function pose(at, point) {
      const gather = pulse(at, 43, 591, launch + 130);
      const glide = travelAt(at);
      const arc = Math.sin(glide * Math.PI);
      const swing = pulse(at, contact - 240, contact + 47, contact + 397);
      const settle = pulse(at, contact + 172, contact + 346, duration - 76);
      movePawn(actor, (dx - dir * .79) * glide - dir * .32 * gather,
        .63 * arc + .23 * gather + .06 * swing, dz * glide + .78 * arc,
        dir * (.25 * gather - .38 * glide + .13 * settle), heading * (.33 * gather + .59 * glide));
      arms.rotation.set(-.68 * gather - .54 * swing, dir * (-.36 * gather + .24 * glide), dir * (-.54 * gather + .55 * swing));
      chain.rotation.set(.58 * gather - .97 * swing + .46 * settle, 0, dir * (-.76 * gather + 1.11 * swing - .43 * settle));
      flame.getWorldPosition(point);
      const pin = smooth(at, contact - 127, contact) * (1 - smooth(at, contact + 82, contact + 320));
      align.copy(hit).add(new T.Vector3(-dir * .34, .145, .22)).sub(point).multiplyScalar(pin);
      actor.model.position.add(align);
      point.add(align);
    }

    const wake = smooth(time, 175, launch + 125) * (1 - smooth(time, contact + 145, contact + 523));
    if (wake > 0) {
      const span = lerp(210, 155, travelAt(time));
      pose(Math.max(0, time - span), previous);
      for (let i = 1; i <= 15; i++) {
        const fraction = i / 15;
        pose(Math.max(0, time - span * (1 - fraction)), end);
        const width = (.038 + .092 * fraction) * wake;
        bar(previous, end, embers[i < 8 ? 0 : i < 13 ? 1 : 2], width);
        const offset = new T.Vector3(0, -.23 * (1 - fraction), .14 * (1 - fraction));
        bar(previous.clone().add(offset), end.clone().add(offset), 0x925a66, width * .57);
        previous.copy(end);
        if (i % 3 === 0 && fraction < .98) {
          const spark = end.clone().add(new T.Vector3(-dir * (1 - fraction) * .38, (i % 4 - 1.5) * .104, .14));
          dot("chip", embers[i % 2], spark, .076 + .045 * fraction, .062, .056, fraction, 0, time / 98);
        }
      }
    }
    pose(time, lamp);
    const flare = pulse(time, launch - 115, contact, contact + 380);
    flameLight.position.copy(lamp);
    flameLight.intensity = (1.9 + 10.8 * flare) * (1 - smooth(time, duration - 230, duration));

    const age = (time - contact) / 1000;
    if (age < 0) return;
    const burst = 1 - smooth(age, .022, .32);
    impactSparks(hit, age * .95, embers, 1.38);
    flecks(hit, age - .035, [0x995a61, 0xc0785d, 0xfab985], 10);
    if (burst === 0) return;
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.39996;
      const scatter = new T.Vector3(dir * (.32 + .57 * Math.cos(angle)), .91 * Math.sin(angle), .68 * Math.cos(angle));
      const near = hit.clone().addScaledVector(scatter, .24 + age * (4.2 + .09 * i));
      const far = near.clone().addScaledVector(scatter, (.27 + .19 * (i % 3)) * burst);
      bar(near, far, embers[i % 3], .086 * burst);
    }
  }
  return {draw, clear};
}
