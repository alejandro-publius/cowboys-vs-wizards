import * as T from "three";
import { POWDER_BLAST_TIMING } from "./event-positions.js";
import { zone } from "./layout.js";

const {smoothstep: smooth, lerp, clamp} = T.MathUtils;
const {release, contact, duration} = POWDER_BLAST_TIMING;
const pulse = (t, start, peak, end) => smooth(t, start, peak) * (1 - smooth(t, peak, end));
const floor = mark => new T.Vector3(...zone(mark.side, mark.at ?? "troop", mark.slot));
const shift = (point, x, y, z) => point.clone().add(new T.Vector3(x, y, z));
const fuseColors = [0xffd378, 0xffedbd, 0xe87d4a];
const soot = [0x53404a, 0x70505a, 0x956378];

function landing(from, target) {
  return shift(floor(target), from.side === "cowboy" ? -.78 : .78, target.at === "base" ? .50 : .29, 0);
}

function arc(start, end, progress) {
  const rise = Math.sin(Math.PI * progress);
  return start.clone().lerp(end, progress).add(new T.Vector3(0, 2.27 * rise, .25 * rise));
}

export function powderBlastShot(beat, time) {
  const {from, targets: [target]} = beat;
  const actor = floor(from);
  const impact = landing(from, target);
  const hold = shift(actor, .42, 1.48, .12);
  const progress = clamp((time - release) / (contact - release), 0, 1);
  const chase = shift(arc(shift(actor, .94, 1.72, .15), impact, progress), .04, -.23, .13);
  const hit = shift(impact, .12, 1.02, .22);
  const releasePull = smooth(time, release - 143, release + 139);
  const punch = smooth(time, contact - 125, contact + 136);
  const recoil = pulse(time, contact, contact + 53, contact + 273);
  const focus = hold.lerp(chase, releasePull).lerp(hit, punch);
  focus.x += .16 * recoil * Math.sin((time - contact) * .089);
  focus.y += .08 * recoil;
  return {
    focus,
    yaw: lerp(lerp(.69, .22, releasePull), -.27, punch),
    tilt: lerp(lerp(.25, .39, releasePull), .31, punch),
    span: lerp(lerp(8.1, 13.3, releasePull), 10.6, punch) + .48 * recoil,
    mix: 1 - smooth(time, duration - 270, duration),
  };
}

export function createPowderBlast({at, movePawn, bar, dot, flecks, impactSparks, faultline}) {
  let start;
  function pose(actor, from, target, time) {
    const pos = floor(from);
    const other = floor(target);
    const turn = -Math.atan2(other.z - pos.z, other.x - pos.x);
    const ready = pulse(time, 140, release - 154, release + 27);
    const toss = pulse(time, release - 105, release + 47, release + 281);
    movePawn(actor, -.24 * ready + .36 * toss, -.065 * ready + .041 * toss, .095 * ready,
      .27 * ready - .31 * toss, turn * (.55 * ready + .42 * toss));
    actor?.model.getObjectByName("dynamite-arm")?.rotation.set(.17 * ready, -.16 * toss, .76 * ready - .91 * toss);
    const held = actor?.model.getObjectByName("held-dynamite");
    if (held) held.visible = time < release;
  }
  function draw(beat, actor, time) {
    const {from, targets: [target]} = beat;
    if (time >= release && !start) {
      pose(actor, from, target, release);
      start = at(from, "throw", 1.52);
    }
    pose(actor, from, target, time);
    if (time < release) {
      const fuse = at(from, "fuse", 1.8);
      const spark = .17 + .067 * Math.sin(time * .059);
      dot("shard", 0xfff0bd, fuse, spark, spark * 1.23, spark);
      flecks(fuse, (time / 1000) % .30, fuseColors, 8);
      return;
    }
    const impact = landing(from, target);
    if (time < contact) {
      const p = (time - release) / (contact - release);
      const stick = arc(start, impact, p);
      const roll = -Math.PI * (.17 + 2.4 * p);
      const tip = shift(stick, -.39 * Math.sin(roll), .39 * Math.cos(roll), 0);
      for (const lane of [-1, 0, 1]) {
        const rod = shift(stick, .19 * lane * Math.cos(roll), .19 * lane * Math.sin(roll), 0);
        dot("chip", lane ? 0x9f302c : 0xd85439, rod, .183, .68, .22, 0, 0, roll);
      }
      dot("chip", 0xd8a15e, stick, .60, .14, .25, 0, 0, roll);
      bar(stick.clone().lerp(tip, .61), tip, 0xffba60, .085);
      dot("shard", 0xffecad, tip, .22, .25, .19);
      for (let i = 1; i <= 9 && i * .038 < p; i++) {
        const wake = arc(start, impact, p - i * .038);
        wake.z += .125 * Math.sin(time * .02 + i);
        const size = .22 - .013 * i;
        dot(i < 3 ? "shard" : "chip", i < 4 ? 0xffd38c : soot[i % 3], wake, size * 1.22, size, size, 0, 0, i * .28);
      }
      return;
    }

    const age = (time - contact) / 1000;
    faultline(impact, age);
    impactSparks(impact, age, fuseColors, 2.02);
    const flash = 1 - smooth(age, .065, .31);
    if (flash > .02) {
      const width = .48 + 4.3 * age;
      for (let i = 0; i < 11; i++) {
        const angle = i * 2.399;
        const fire = shift(impact, width * Math.cos(angle), .38 + i % 4 * .34, width * Math.sin(angle));
        dot("chip", [0xb64736, 0xed823c, 0xffca71, 0xffe3a0][i % 4], fire, .59 * flash,
          (.91 + i % 3 * .28) * flash, .63 * flash, .31, angle, i * .40);
      }
      dot("shard", 0xfff3bf, shift(impact, 0, .86, 0), 1.02 * flash, 1.81 * flash, .86 * flash);
    }
    for (let i = 0; i < 14; i++) {
      const drift = age - .075 - i % 4 * .028;
      if (drift < 0 || drift > .58) continue;
      const angle = i * 2.399;
      const reach = (.18 + drift * (2.2 + i % 4 * .6));
      const fade = 1 - smooth(drift, .34, .58);
      const pos = shift(impact, Math.cos(angle) * reach + .61 * drift, .25 + drift * (2.5 + i % 3), Math.sin(angle) * reach);
      const size = (.20 + .88 * drift) * fade;
      dot("chip", soot[i % 3], pos, 1.40 * size, size, 1.06 * size, .34, angle, drift * 2.15);
    }
    for (let i = 0; i < 21; i++) {
      const fade = 1 - smooth(age, .30, .65);
      if (fade <= 0) break;
      const angle = i * 2.399;
      const reach = .48 + age * (2.6 + i % 5 * .59);
      const pos = shift(impact, Math.cos(angle) * reach, Math.max(0, age * (2.5 + i % 5 * .65) - 7.2 * age * age),
        Math.sin(angle) * reach);
      const size = (.11 + i % 3 * .058) * fade;
      dot("chip", i % 4 === 0 ? 0xffba65 : soot[i % 3], pos, size, size * .88, size, age * 8, angle, age * 6);
    }
    const shock = 1 - smooth(age, .10, .37);
    if (shock > 0) {
      const ring = 1.28 + 12.0 * age;
      dot("ring", 0xecaa64, shift(impact, 0, .13, 0), ring, ring, shock, Math.PI / 2);
    }
  }
  return {draw, clear() { start = undefined; }};
}
