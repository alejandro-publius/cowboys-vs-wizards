import * as T from "three";
import { DEADEYE_TIMING } from "./event-positions.js";
import { zone } from "./layout.js";

const {smoothstep: smooth, lerp, clamp} = T.MathUtils;
const pulse = (time, first, crest, last) => smooth(time, first, crest) * (1 - smooth(time, crest, last));
const position = mark => new T.Vector3(...zone(mark.side, mark.at ?? "troop", mark.slot));
const shift = (point, x, y, z) => point.clone().add(new T.Vector3(x, y, z));
const brass = [0xffc17a, 0xfff0c2, 0xd28d59];

export function deadeyeShot(beat, time) {
  const {release, contact, duration} = DEADEYE_TIMING;
  const ranger = position(beat.from);
  const target = position(beat.targets[0]);
  const reveal = smooth(time, release - 95, release + 105);
  const follow = smooth(time, release, contact);
  const arrive = smooth(time, contact - 94, contact + 160);
  const close = shift(ranger, .45, 1.34, .12);
  const travel = shift(ranger.clone().lerp(target, .31 + .29 * follow), 0, 1.56, .19);
  const hit = shift(target, -.27, 1.22, .14);
  return {
    focus: close.lerp(travel, reveal).lerp(hit, arrive),
    yaw: lerp(lerp(.78, .11, reveal), -.40, arrive),
    tilt: lerp(lerp(.20, .37, reveal), .22, arrive),
    span: lerp(lerp(8.2, Math.max(14.9, ranger.distanceTo(target) + 4.2), reveal), 8.4, arrive),
    mix: smooth(time, 0, 205) * (1 - smooth(time, contact + 337, duration)),
  };
}

export function drawDeadeye(beat, actor, time, {at, drawGun, movePawn, bar, dot, gunFlash, impactSparks, flecks}) {
  const {from, targets: [target]} = beat;
  const {lock, release, contact, duration} = DEADEYE_TIMING;
  const origin = position(from);
  const targetPoint = position(target);
  const align = -Math.atan2(targetPoint.z - origin.z, targetPoint.x - origin.x);
  const ready = smooth(time, 126, lock - 105) * (1 - smooth(time, contact + 75, duration));
  const settle = pulse(time, 480, lock + 25, release);
  const kick = pulse(time, release, release + 66, release + 260);
  drawGun(actor, ready, .91 * kick);
  movePawn(actor, .16 * ready - .27 * kick, -.13 * ready, .055 * settle,
    -.21 * settle + .32 * kick, align * ready);
  const muzzle = at(from, "muzzle", 1.18);
  const impact = at(target, "hit", 1.24);

  const sightLight = pulse(time, lock - 108, lock + 13, release - 27);
  if (actor && sightLight > 0) {
    const sight = at(from, "sight-lens", 1.46);
    const width = .37 * sightLight;
    bar(shift(sight, -width, 0, 0), shift(sight, width, 0, 0), 0xfff1c4, .072 * sightLight);
    bar(shift(sight, 0, -width * .68, 0), shift(sight, 0, width * .68, 0), 0x95eee5, .059 * sightLight);
    dot("shard", 0xfff9dd, sight, .16 * sightLight, .20 * sightLight, .10 * sightLight);
  }
  if (time >= release - 175 && time < release) {
    const focus = pulse(time, release - 175, release - 44, release);
    const center = shift(impact, 0, .05, .34);
    const size = lerp(1.26, .84, focus);
    dot("ring", 0xcb8e62, center, size, size, focus, 0, .24);
    dot("shard", 0xffd4a0, center, .083 * focus, .11 * focus, .053 * focus);
  }
  if (time >= release) {
    gunFlash(muzzle, impact, (time - release) / 1000, 1.50);
    const progress = clamp((time - release) / (contact - release), 0, 1);
    const wake = 1 - smooth(time, contact + 35, contact + 190);
    const rear = muzzle.clone().lerp(impact, Math.max(0, progress - .29));
    const front = muzzle.clone().lerp(impact, progress);
    if (wake > .02) {
      bar(rear, front, 0xf2ab6c, .143 * wake);
      bar(shift(rear, 0, .055, .052), shift(front, 0, .055, .052), 0xfff6cd, .076 * wake);
      dot("shard", 0xfff7d9, front, .27 * wake, .123 * wake, .119 * wake, 0, 0, .3);
    }
  }

  const age = (time - contact) / 1000;
  impactSparks(impact, age, brass, 1.46);
  if (age >= 0 && age < .34) {
    const fade = 1 - age / .34;
    const size = .53 + 4.7 * age;
    dot("ring", 0xffe6a3, impact, size, size * .91, fade, .04, .96);
    dot("shard", 0xfff3d8, impact, .28 * fade, .43 * fade, .25 * fade, .31, .35, -.37);
  }
  if (actor) flecks(shift(origin, -.12, .23, .29), (time - release - 27) / 1000, [0xa47669, 0xc59a7b, 0xe0b18e], 6);
}
