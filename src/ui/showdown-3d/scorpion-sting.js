import * as T from "three";
import { SCORPION_STING_TIMING as timing } from "./event-positions.js";
import { zone } from "./layout.js";

const { smoothstep: ease, lerp } = T.MathUtils;
const point = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const riseAndFall = (time, start, apex, end) => ease(time, start, apex) * (1 - ease(time, apex, end));
const up = point(0, 1, 0);

function marks({ from, targets: [to] }) {
  const origin = point(...zone(from.side, "troop", from.slot));
  const target = point(...zone(to.side, "troop", to.slot));
  const den = origin.clone().lerp(target, 0.135).add(point(0, 0.245, 0.81));
  return { origin, target, den };
}

export function scorpionStingShot(beat, time, closeup) {
  const age = time - timing.contact;
  const mix = ease(time, 50, 415) * (1 - ease(time, timing.duration - 640, timing.duration - 20));
  if (mix < 0.001) return null;
  const { origin, target, den } = marks(beat);
  const reveal = ease(time, timing.stomp, timing.charge - 90);
  const follow = ease(time, timing.charge + 110, timing.brace + 150);
  const atTarget = ease(time, timing.brace, timing.contact - 115);
  const stompJolt = riseAndFall(time, timing.stomp - 15, timing.stomp + 25, timing.stomp + 210);
  const strikeJolt = age < 0 ? 0 : Math.sin(age * 0.063) * (1 - ease(age, 0, 280));
  const focus = origin.clone().lerp(den, reveal * 0.91).lerp(target, follow * (0.82 + 0.11 * atTarget));
  focus.y = lerp(1.51, 1.00, reveal) + atTarget * 0.44 - stompJolt * 0.09;
  focus.x += 0.18 + strikeJolt * 0.21;
  focus.z += 0.24;
  return {
    focus,
    yaw: lerp(0.67, 0.24, reveal) - 0.38 * atTarget,
    tilt: lerp(0.27, 0.17, reveal) + 0.10 * atTarget,
    span: 7.7 - 1.35 * reveal + 1.5 * riseAndFall(time, timing.charge, 2140, timing.brace + 90) + 0.72 * atTarget,
    minSpread: 1.73,
    mix: mix * (closeup ? 1 : 0.94),
  };
}

const facets = new T.DodecahedronGeometry(0.5);
const link = new T.CylinderGeometry(0.41, 0.50, 1, 5);
const horn = new T.ConeGeometry(0.5, 1, 5);
const paint = color => new T.MeshStandardMaterial({ color, roughness: 0.89, flatShading: true });
const shell = paint(0x914e34);
const trim = paint(0xc28c58);
const joints = paint(0x49313c);
const tipPaint = paint(0x5b2635);
const eyes = new T.MeshBasicMaterial({ color: 0xffb15f });

function piece(root, shape, ink, x, y, z, width, height, depth) {
  const mesh = new T.Mesh(shape, ink);
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  mesh.castShadow = mesh.receiveShadow = !ink.isMeshBasicMaterial;
  root.add(mesh);
  return mesh;
}

function fit(mesh, a, b, overlap = 0) {
  const direction = b.clone().sub(a);
  mesh.position.copy(a).lerp(b, 0.5);
  mesh.scale.y = direction.length() + overlap;
  mesh.quaternion.setFromUnitVectors(up, direction.normalize());
}

function makeScorpion(root) {
  piece(root, facets, joints, 0, 0.28, -0.08, 0.91, 0.44, 1.28);
  for (let i = 0; i < 4; i++) {
    const width = 0.97 - Math.abs(i - 1.0) * 0.16;
    piece(root, facets, i % 2 ? trim : shell, 0, 0.43, 0.15 - i * 0.225, width, 0.35, 0.39);
  }
  piece(root, facets, shell, 0, 0.32, 0.40, 0.73, 0.38, 0.57);
  const legs = [], claws = [];
  for (const side of [-1, 1]) {
    piece(root, facets, eyes, side * 0.165, 0.39, 0.625, 0.105, 0.078, 0.078);
    for (let index = 0; index < 4; index++) {
      legs.push({ side, index,
        upper: piece(root, link, shell, 0, 0, 0, 0.155, 1, 0.155),
        shin: piece(root, link, joints, 0, 0, 0, 0.108, 1, 0.108),
        knee: piece(root, facets, trim, 0, 0, 0, 0.155, 0.155, 0.15),
      });
    }
    const arm = piece(root, link, shell, 0, 0, 0, 0.26, 1, 0.25);
    const pincer = new T.Group();
    root.add(pincer);
    piece(pincer, facets, shell, 0, 0, 0.05, 0.55, 0.31, 0.46);
    piece(pincer, facets, trim, 0, 0.105, 0.03, 0.42, 0.14, 0.33);
    const fingers = [-1, 1].map(sign => {
      const pivot = new T.Group();
      pivot.position.set(sign * 0.13, 0, 0.17);
      pincer.add(pivot);
      const jaw = piece(pivot, facets, shell, sign * 0.055, 0, 0.19, 0.21, 0.23, 0.48);
      jaw.rotation.y = -0.31 * sign;
      const tooth = piece(pivot, horn, tipPaint, sign * 0.010, -0.025, 0.39, 0.13, 0.23, 0.15);
      tooth.rotation.x = Math.PI / 2;
      return pivot;
    });
    claws.push({ side, arm, pincer, fingers });
  }
  const tail = Array.from({ length: 7 }, (_, i) => {
    const width = 0.36 - 0.027 * i;
    const part = piece(root, link, i % 2 ? trim : shell, 0, 0, 0, width, 1, width);
    const seam = piece(root, facets, joints, 0, 0, 0, width * 0.84, width * 0.84, width * 0.84);
    return { part, seam };
  });
  const barb = piece(root, horn, tipPaint, 0, 0, 0, 0.28, 1, 0.24);
  const curve = new T.CubicBezierCurve3(point(0, 0.31, -0.51), point(), point(), point());

  return function pose(time, stride, brace, grip, strike, target) {
    for (const { side, index, upper, shin, knee } of legs) {
      const phase = time * 0.022 + index * Math.PI * 0.76 + (side < 0 ? Math.PI : 0);
      const z = 0.39 - index * 0.28;
      const gait = Math.cos(phase);
      const hip = point(side * 0.35, 0.29, z);
      const elbow = point(side * (0.68 + 0.042 * gait * stride), 0.46, z - 0.06 + gait * 0.065 * stride);
      const toe = point(side * (1.04 + 0.10 * brace), 0.022 + Math.max(0, Math.sin(phase)) * stride * 0.22,
        z + (1.5 - index) * 0.21 + gait * 0.21 * stride);
      fit(upper, hip, elbow, 0.07);
      fit(shin, elbow, toe, 0.035);
      knee.position.copy(elbow);
    }
    for (const { side, arm, pincer, fingers } of claws) {
      const reach = 0.23 * brace + 0.11 * strike;
      const scuttle = 0.086 * stride * Math.sin(time * 0.022 + side);
      const shoulder = point(side * 0.32, 0.32, 0.39);
      pincer.position.set(side * (0.51 + 0.09 * brace), 0.30 + scuttle, 0.77 + reach);
      pincer.rotation.y = side * (0.21 - 0.36 * brace);
      fit(arm, shoulder, pincer.position, 0.20);
      const open = 0.29 + 0.30 * brace + 0.14 * stride - 0.63 * grip - 0.09 * strike;
      fingers[0].rotation.y = -open;
      fingers[1].rotation.y = open;
    }
    curve.v1.set(0, 0.74 + 0.38 * brace, -1.40 - 0.14 * brace);
    curve.v2.set(0.08 * Math.sin(time * 0.014), 2.28 + 0.68 * brace - 0.45 * strike, -0.68 + 0.78 * strike);
    curve.v3.set(0, 1.17 + 0.39 * brace, 0.09 + 0.14 * brace).lerp(target, strike);
    tail.forEach(({ part, seam }, index) => {
      const a = curve.getPoint(index / (tail.length + 1));
      const b = curve.getPoint((index + 1) / (tail.length + 1));
      fit(part, a, b, 0.10);
      seam.position.copy(b);
    });
    fit(barb, curve.getPoint(tail.length / (tail.length + 1)), curve.v3);
  };
}

function cracks(den, age, bar, dot) {
  if (age < 0 || age > 1420) return;
  const spread = ease(age, 0, 370);
  const fade = 1 - ease(age, 930, 1410);
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.39996;
    const length = (0.52 + i % 3 * 0.31) * spread;
    const start = den.clone().add(point(Math.cos(angle + 0.4) * length * 0.26, 0.029, Math.sin(angle + 0.4) * length * 0.27));
    const end = den.clone().add(point(Math.cos(angle) * length, 0.031, Math.sin(angle) * length));
    const elbow = start.clone().lerp(end, 0.48).add(point(0.15 * Math.sin(i), 0, 0.17 * Math.cos(i)));
    bar(den.clone().add(point(0, 0.025, 0)), start, 0x2f2027, 0.092 * fade);
    bar(start, elbow, 0x36252c, 0.090 * fade);
    bar(elbow, end, 0x462d32, 0.057 * fade);
    const spark = 1 - ease(age, 165, 600);
    if (spark > 0.01) bar(start.clone().add(point(0, 0.023, 0)), elbow.clone().add(point(0, 0.024, 0)), 0xf0aa59, 0.046 * spark);
    const lift = riseAndFall(age, i * 14, 260 + i * 7, 790);
    if (lift > 0.01) {
      const shard = end.clone().add(point(Math.cos(angle) * lift * 0.52, 0.13 + lift * (0.51 + i % 4 * 0.13), Math.sin(angle) * lift * 0.39));
      const width = (0.16 + i % 3 * 0.068) * (1 - ease(age, 430, 790));
      dot("chip", i % 2 ? 0x9e6247 : 0xd5a174, shard, width * 1.4, width * 0.65, width, age * 0.008, angle, age * 0.012);
    }
  }
}

export function createScorpionSting(parent, { movePawn, dot, bar }) {
  const root = new T.Group();
  root.name = "scorpion-sting";
  const creature = new T.Group();
  creature.name = "scorpion";
  const pose = makeScorpion(creature);
  const warm = new T.PointLight(0xff9c53, 0, 6.8, 1.45);
  const strikeLight = new T.PointLight(0xffd489, 0, 6.5, 1.7);
  root.add(creature, warm, strikeLight);
  root.visible = false;
  parent.add(root);
  let leg, weapon, stage;

  function clear() {
    if (leg) leg.rotation.x = 0;
    if (weapon) weapon.rotation.x = 0;
    leg = weapon = stage = null;
    root.visible = false;
    warm.intensity = strikeLight.intensity = 0;
  }

  function draw(beat, actor, victim, impact, time) {
    if (!actor) return;
    if (!stage) {
      leg = actor.model.getObjectByName("ranger-stomp-leg");
      weapon = actor.model.getObjectByName("draw-arm");
      const { den } = marks(beat);
      const direction = impact.clone().sub(den).setY(0).normalize();
      stage = { den, direction, end: impact.clone().addScaledVector(direction, -1.64).setY(0.20) };
    }
    const { den, direction, end } = stage;
    const age = time - timing.contact;
    const wind = riseAndFall(time, 110, 409, timing.stomp);
    const stomp = riseAndFall(time, timing.stomp - 20, timing.stomp + 38, timing.stomp + 270);
    const bodyTurn = riseAndFall(time, 30, 650, timing.duration - 120);
    movePawn(actor, 0.14 * stomp, 0.08 * wind - 0.044 * stomp, 0, wind * 0.12 - stomp * 0.16, 0.9 * bodyTurn);
    leg.rotation.x = -1.15 * wind + 0.095 * stomp;
    weapon.rotation.x = -0.32 * wind + 0.16 * stomp;
    root.visible = true;
    cracks(den, time - timing.stomp, bar, dot);
    const emerge = ease(time, timing.emerge, timing.charge - 92);
    const progress = ease(time, timing.charge, timing.brace + 120);
    const stride = riseAndFall(time, timing.charge - 90, 2075, timing.brace + 105);
    const brace = riseAndFall(time, timing.brace - 145, timing.contact - 150, timing.contact + 290);
    const grip = ease(time, timing.brace + 145, timing.brace + 310) * (1 - ease(age, 65, 370));
    const strike = riseAndFall(time, timing.contact - 115, timing.contact, timing.contact + 250);
    const turn = ease(age, 230, 620);
    const retreat = ease(age, 430, 970);
    creature.visible = time >= timing.emerge && retreat < 1;
    if (creature.visible) {
      const at = den.clone().lerp(end, progress);
      const side = point(direction.z, 0, -direction.x);
      at.addScaledVector(side, Math.sin(progress * Math.PI * 2) * 0.41);
      at.addScaledVector(direction, 0.13 * strike - 1.20 * retreat);
      at.y = lerp(-0.19, 0.205, emerge) + Math.abs(Math.sin(time * 0.022)) * stride * 0.045 - 0.57 * retreat;
      creature.position.copy(at);
      creature.rotation.y = Math.atan2(direction.x, direction.z) + 0.16 * Math.sin(progress * Math.PI * 2) - turn * Math.PI;
      creature.scale.setScalar(lerp(0.74, 1.0, emerge) * (1 - 0.34 * retreat));
      pose(time, Math.max(stride, 0.48 * turn * (1 - retreat)), brace, grip, strike, creature.worldToLocal(impact.clone()));
      warm.position.copy(at).add(point(0.27, 2.21, 1.22));
      warm.intensity = 21 * emerge * (1 - retreat);
      for (let i = 0; i < 6; i++) {
        const dust = Math.max(stride * 0.84, 0.48 * turn * (1 - retreat));
        const chip = at.clone().addScaledVector(direction, -0.56 - i * 0.23).addScaledVector(side, Math.sin(i * 2.4) * 0.56);
        chip.y = 0.25 + (i % 3) * 0.09;
        const size = (0.23 - i * 0.019) * dust;
        if (size > 0.02) dot("chip", i % 2 ? 0xa78572 : 0xd5a379, chip, size * 1.32, size * 0.73, size, i, 0, time * 0.005);
      }
    } else warm.intensity = 0;

    if (age < 0) movePawn(victim, -direction.x * 0.058 * grip, 0, -direction.z * 0.058 * grip, -0.09 * grip);
    strikeLight.position.copy(impact).add(point(-0.41, 1.10, 0.61));
    strikeLight.intensity = 38 * riseAndFall(age, -35, 19, 240);
    if (age >= 0 && age < 480) {
      const burst = 1 - ease(age, 40, 480);
      for (let i = 0; i < 13; i++) {
        const angle = i * 2.39996;
        const reach = (0.32 + age * 0.0028) * (0.95 + i % 4 * 0.19);
        const end = impact.clone().add(point(Math.cos(angle) * reach, Math.sin(angle) * reach, (i % 4 - 1) * 0.27));
        if (i % 2 === 0) bar(impact.clone().lerp(end, 0.38), end, i % 3 ? 0xffbd68 : 0xffedba, burst * 0.081);
        else dot("chip", i % 3 ? 0xbc8c76 : 0xc9ade9, end, 0.16 * burst, 0.21 * burst, 0.10 * burst, angle, age * 0.014, angle);
      }
    }
  }

  return { clear, draw };
}
