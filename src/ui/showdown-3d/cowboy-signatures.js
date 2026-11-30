// All offsets are relative to the live anchors. Contact times come from the presentation beat.
import { MathUtils, Vector3 } from "three";

const { smoothstep: smooth } = MathUtils;
const soot = 0x302936, brass = 0xd89855, silver = 0xf1fbff;
const offset = (point, x, y, z) => point.clone().add(new Vector3(x, y, z));

export function cowboySignatures(bar, dot) {
  function brightStroke(start, end, width) {
    bar(start, end, soot, width);
    const rim = new Vector3(0, width * 0.48, width * 0.36);
    bar(start.clone().add(rim), end.clone().add(rim), silver, width * 0.47);
  }

  function reticle(muzzle, hit, time, contact) {
    const launch = contact - 0.18;
    if (time <= launch) {
      const lock = smooth(time, 0, launch - 0.07);
      const center = offset(hit, 0, 0.12, 0.25);
      for (let ring = 0; ring < 3; ring++) {
        const radius = 0.44 + ring * 0.23 + (1 - lock) * (0.67 + ring * 0.16);
        const spin = (ring % 2 ? -1 : 1) * (1 - lock) * 1.8;
        dot("ring", ring === 1 ? 0xab7144 : 0xefc985, center, 2 * radius, 2 * radius, 1);
        for (let tick = 0; tick < 6; tick++) {
          const angle = tick * Math.PI / 3 + spin + ring * 0.3;
          const x = Math.cos(angle), y = Math.sin(angle);
          bar(offset(center, radius*x, radius*y, 0), offset(center, (radius+0.14)*x, (radius+0.14)*y, 0), brass, 0.067);
        }
      }
      dot("shard", 0xac3544, center, 0.46, 0.6, 0.25);
      dot("shard", silver, offset(center, 0, 0, 0.14), 0.19, 0.26, 0.15);
      return;
    }
    const progress = smooth(time, launch, contact);
    const fade = 1 - smooth(time, contact, contact + 0.22);
    if (fade <= 0) return;
    brightStroke(muzzle, muzzle.clone().lerp(hit, progress), 0.18 * fade);
    for (let i = 1; i <= 3; i++) {
      if (progress < i / 4) continue;
      const point = muzzle.clone().lerp(hit, i / 4);
      const size = (0.55 + progress - i / 4) * fade;
      dot("ring", 0xb8efef, point, size * 1.4, size * 1.4, 0.75, 0, 1.04);
    }
  }

  function cyclone(muzzle, hit, time, contact, dir) {
    const hub = offset(muzzle, -dir * 0.83, 0.4, -0.48);
    const fade = smooth(time, 0, 0.14) * (1 - smooth(time, contact + 0.03, contact + 0.36));
    if (!fade) return;
    dot("ring", brass, hub, 2.35 * fade, 2.35 * fade, 1.9);
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI / 2 - i * Math.PI / 3 + 0.38 * smooth(time, 0, contact);
      const primer = offset(hub, 0.76 * Math.cos(angle) * fade, 0.76 * Math.sin(angle) * fade, 0.07);
      const age = time - (contact - 0.47 + i * 0.07);
      dot("ring", age >= 0 && age < 0.14 ? silver : brass, primer, 0.39*fade, 0.39*fade, 1);
      if (age < 0 || age > 0.46) continue;
      const end = offset(hit, 0, Math.sin(angle) * 0.3, Math.cos(angle) * 0.45);
      const tail = muzzle.clone().lerp(end, smooth(age, 0.08, 0.23));
      if (age < 0.23) brightStroke(tail, muzzle.clone().lerp(end, smooth(age, 0, 0.12)), 0.16);
      const shell = offset(muzzle, -dir * age * (2.8 + i * 0.17), age * (4.3 - 10 * age), 0.7 * age);
      dot("chip", 0xffcd76, shell, 0.21, 0.10, 0.10, i, 0.4, age*14);
    }
  }

  function brassStorm(muzzle, time, start) {
    for (let i = 0; i < 27; i++) {
      const age = time - start - i * 0.012;
      if (age < 0 || age > 0.60) continue;
      const y = Math.abs(age * (4.4 + i % 4 * 0.5 - age * 12));
      const pos = offset(muzzle, -0.9 - age * (2 + i % 5 * 0.33), y - 0.2, 0.1 + age * ((i % 7 - 2) * 0.65));
      dot("chip", i % 4 === 0 ? silver : 0xf7b85e, pos, 0.20, 0.10, 0.10, age * 10, i, age * 19);
    }
    const heat = smooth(time, start - 0.11, start + 0.15) * (1 - smooth(time, start + 0.41, start + 0.64));
    if (heat > 0) dot("ring", heat > 0.7 ? silver : 0xf48243, muzzle, 0.53*heat, 0.53*heat, 1.8, 0, 1.19);
  }

  function faultline(center, age) {
    if (age < 0 || age >= 0.55) return;
    const fade = 1 - smooth(age, 0.31, 0.55);
    const reach = 0.38 + 2.56 * smooth(age, 0, 0.21);
    const crater = offset(center, 0, 0.045, 0);
    dot("chip", 0x392d3d, crater, reach * fade, 0.12 * fade, 0.61 * reach * fade, 0, 0.38);
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.399;
      const length = reach * (0.71 + (i % 3) * 0.145);
      const bend = i % 2 ? 0.24 : -0.29;
      const elbow = offset(center, length * 0.52 * Math.cos(angle + bend), 0.13, length * 0.52 * Math.sin(angle + bend));
      const end = offset(center, length * Math.cos(angle), 0.13, length * Math.sin(angle));
      const tip = offset(end, length * 0.19 * Math.cos(angle - bend), 0, length * 0.19 * Math.sin(angle - bend));
      for (const [a, b, width] of [[center, elbow, 0.19], [elbow, end, 0.11], [end, tip, 0.055]]) {
        const size = width * fade;
        bar(a, b, soot, size);
        const rim = size * 0.62;
        bar(offset(a, 0, rim, 0), offset(b, 0, rim, 0), 0xff9d4c, size * 0.43);
      }
    }
    for (const delay of [0, 0.11]) {
      if (age < delay) continue;
      const size = 0.75 + (age-delay)*8;
      dot("ring", delay ? brass : 0xfbe5b4, center, size, size, fade, Math.PI/2);
    }
  }
  return { reticle, cyclone, brassStorm, faultline };
}
