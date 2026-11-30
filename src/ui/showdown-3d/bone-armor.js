import * as T from "three";

// Truncating an icosahedron turns its triangles into adjoining hexagons and
// pentagons. Clip each seam to the equator so the dome sits on the tile.
function domeSeams() {
  const solid = new T.IcosahedronGeometry(1);
  const points = solid.attributes.position;
  const edges = new Map();
  for (let i = 0; i < points.count; i += 3) {
    const corners = [0, 1, 2].map(j => new T.Vector3().fromBufferAttribute(points, i + j));
    const hex = [];
    for (let j = 0; j < 3; j++) {
      const a = corners[j], b = corners[(j + 1) % 3];
      for (const fraction of [1 / 3, 2 / 3]) hex.push(a.clone().lerp(b, fraction).normalize());
    }
    for (let j = 0; j < 6; j++) {
      const a = hex[j].clone(), b = hex[(j + 1) % 6].clone();
      if (Math.max(a.y, b.y) <= 0) continue;
      if (a.y < 0) a.lerp(b, -a.y / (b.y - a.y));
      if (b.y < 0) b.lerp(a, -b.y / (a.y - b.y));
      const key = [a,b].map(v => v.toArray().map(n => Math.round(n * 10000)).join(",")).sort().join("/");
      edges.set(key, [a,b]);
    }
  }
  solid.dispose();
  return [...edges.values()];
}

const seams = domeSeams();
const smooth = T.MathUtils.smoothstep;

export function drawBoneArmor(center, t, {bar, dot, impactSparks}) {
  const floor = center.clone();
  floor.y += 0.22;
  const radius = 1.76 * smooth(t, 0, 0.32) * (1 - smooth(t, 2.72, 3.15));
  if (radius < 0.015) return;
  for (const scale of [1, 0.82]) {
    dot("ring", scale === 1 ? 0xffcf55 : 0xc69745, floor, 2 * radius * scale, 2 * radius * scale, 0.75, Math.PI / 2);
  }
  const height = 2.45 * smooth(t, 0.24, 0.78) * (1 - smooth(t, 2.34, 2.82));
  const project = p => new T.Vector3(floor.x + radius * p.x, floor.y + height * p.y, floor.z + radius * p.z);
  const strikes = [[1.16, new T.Vector3(.78,.44,.44).normalize()], [1.95, new T.Vector3(-.64,.67,.39).normalize()]];
  if (height > 0.035) {
    for (const [a,b] of seams) {
      const middle = a.clone().lerp(b, .5);
      let glow = 0;
      for (const [time, point] of strikes) {
        const age = t - time - middle.distanceTo(point) * .22;
        if (age >= 0) glow = Math.max(glow, 1 - smooth(age, 0, .28));
      }
      bar(project(a), project(b), glow > .48 ? 0xfff8c3 : 0xffcf55, .029 + glow * .047);
    }
    for (const [time, point] of strikes) impactSparks(project(point), t - time, [0xfff7c4,0xffce52,0xffe99c], 1.35);
  }
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6 + t * .32;
    const mark = floor.clone().add(new T.Vector3(Math.cos(angle)*radius*.91, .02, Math.sin(angle)*radius*.91));
    dot("chip", 0xffe599, mark, .046, .032, .13, 0, -angle);
  }
}
