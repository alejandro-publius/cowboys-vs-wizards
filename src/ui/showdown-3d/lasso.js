import * as T from "three";
import { LASSO_TIMING } from "./event-positions.js";
import { zone } from "./layout.js";

const {smoothstep: smooth, lerp, clamp} = T.MathUtils;
const {release, contact, duration} = LASSO_TIMING;
const TAU = Math.PI * 2;
const pulse = (t, lo, peak, hi) => smooth(t, lo, peak) * (1 - smooth(t, peak, hi));
const ground = mark => new T.Vector3(...zone(mark.side, mark.at ?? "troop", mark.slot));
const lift = (point, x, y, z) => point.clone().add(new T.Vector3(x, y, z));
const braid = [0xb67949, 0xe7a877, 0xf6cf91];

export function lassoShot(beat, time) {
  const sheriff = ground(beat.from);
  const wizard = ground(beat.targets[0]);
  const releasePull = smooth(time, release - 136, release + 183);
  const crossed = smooth(time, release, contact);
  const close = smooth(time, contact - 53, contact + 169);
  const pull = pulse(time, contact, contact + 154, contact + 510);
  const gather = lift(sheriff, .41, 1.63, .08);
  const chase = lift(sheriff.clone().lerp(wizard, .39 + .24 * crossed), 0, 1.52, .13);
  const target = lift(wizard, -.49 - .36 * pull, 1.29, .19);
  return {
    focus: gather.lerp(chase, releasePull).lerp(target, close),
    yaw: lerp(lerp(.61, .18, releasePull), -.36, close),
    tilt: lerp(lerp(.34, .46, releasePull), .29, close),
    span: lerp(lerp(8.6, Math.max(14.5, sheriff.distanceTo(wizard) + 3.75), releasePull), 8.8, close),
    mix: smooth(time, 0, 160) * (1 - smooth(time, duration - 239, duration)),
  };
}

export function createLasso({at, movePawn, bar, dot, flecks}) {
  let leaveFrom;
  function raise(actor, time) {
    const liftRope = smooth(time, 30, release - 146) * (1 - smooth(time, release - 102, release + 13));
    const cast = pulse(time, release - 116, release + 24, release + 278);
    const tug = pulse(time, contact, contact + 156, contact + 567);
    movePawn(actor, .20 * cast - .30 * tug, -.055 * tug, .075 * liftRope, -.12 * cast + .19 * tug);
    actor?.rig?.pose({lasso: true, ropeRaise: liftRope, ropeCast: cast, pull: .64 * tug, brace: .28 * tug, time: time / 1000});
  }
  function braidPath(points, fade) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      bar(a, b, braid[i % 2], .096 * fade);
      bar(lift(a, 0, .035, .028), lift(b, 0, .035, .028), braid[2], .031 * fade);
    }
  }
  function loop(center, along, aside, reach, width, turn, fade, layers = true) {
    const points = [];
    for (let i = 0; i <= 28; i++) {
      const angle = turn + (i * TAU) / 28;
      points.push(center.clone().addScaledVector(along, Math.cos(angle) * reach)
        .addScaledVector(aside, Math.sin(angle) * width));
    }
    if (layers) braidPath(points, fade);
    else for (let i = 1; i < points.length; i++) bar(points[i - 1], points[i], braid[i % 3], .087 * fade);
    return points[0];
  }
  function draw(beat, actor, victim, time) {
    const {from, targets: [target]} = beat;
    const origin = ground(from);
    const wizard = ground(target);
    const forward = wizard.clone().sub(origin).setY(0).normalize();
    const side = new T.Vector3(-forward.z, 0, forward.x);
    const up = new T.Vector3(0, 1, 0);
    const throwCenter = grip => grip.clone().addScaledVector(forward, .24).addScaledVector(side, .16).addScaledVector(up, .39);

    if (time >= release && !leaveFrom) {
      raise(actor, release);
      leaveFrom = throwCenter(at(from, "rope-grip", 1.38));
    }
    raise(actor, time);
    const grip = at(from, "rope-grip", 1.38);
    const tug = pulse(time, contact, contact + 156, contact + 567);
    const recoil = forward.clone().multiplyScalar(-.66 * tug);
    movePawn(victim, recoil.x, .075 * tug, recoil.z, -.20 * tug, -.15 * tug);

    const progress = smooth(time, release, contact);
    const slip = smooth(time, contact - 54, contact + 190);
    const fade = 1 - smooth(time, duration - 239, duration - 21);
    const height = lift(wizard, 0, 1.35, 0).add(recoil);
    const center = (leaveFrom ?? throwCenter(grip)).clone().lerp(height, progress);
    center.y += 1.16 * Math.sin(Math.PI * progress);
    const wind = smooth(time, 24, release - 193);
    const widen = lerp(.32, 1.05, wind) + .30 * Math.sin(Math.PI * progress);
    const big = /dragon|mounted|horseman|wagon/.test(victim?.id ?? "");
    const wristTilt = .31 + .89 * Math.sin(Math.PI * progress);
    const pitch = lerp(wristTilt, .052, slip);
    const along = forward.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(up, Math.sin(pitch));
    const turn = lerp(time < release ? .014 * time : .014 * release, Math.PI, progress);
    const span = lerp(widen, big ? 1.04 : .74, slip);
    const waist = lerp(.84 * widen, big ? .93 : .63, slip);
    const knot = loop(center, along, side, span, waist, turn, fade);
    if (slip > .31) loop(lift(center, 0, -.22 * slip, .024), along, side, span * .98, waist * 1.04, turn + .09,
      fade * smooth(slip, .31, .62), false);
    const slack = (.21 + .63 * Math.sin(Math.PI * progress)) * (1 - .95 * slip);
    const rope = [];
    for (let i = 0; i <= 15; i++) {
      const fraction = i / 15;
      rope.push(grip.clone().lerp(knot, fraction).addScaledVector(up, -slack * Math.sin(Math.PI * fraction)));
    }
    braidPath(rope, fade);
    dot("chip", 0xeaba7f, knot, .17 * fade, .15 * fade, .16 * fade, .32, .25, turn);

    const snap = (time - contact) / 1000;
    flecks(lift(wizard, .22 * tug, .24, .35), snap - .067, [0xbe956e, 0xdcb28b, 0x946764], 7);
    if (snap >= 0 && snap < .18) {
      const heat = 1 - snap / .18;
      dot("shard", 0xffdf9d, knot, .25 * heat, .14 * heat, .23 * heat, 0, 0, .38);
    }
  }
  return {draw, clear() { leaveFrom = undefined; }};
}
