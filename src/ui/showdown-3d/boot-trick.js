import * as T from "three";
import { BOOT_TRICK_TIMING as timing } from "./event-positions.js";
import { zone } from "./layout.js";

const { smoothstep: ease, lerp } = T.MathUtils;
const pulse = (t, start, peak, end) => ease(t, start, peak) * (1 - ease(t, peak, end));
const point = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = point(0, 1, 0);
const forward = point(0, 0, 1);
const bootHip = point(0.118, 0.575, 0);
const bootAnkle = point(0.124, 0.11, 0.07);
const kickAngle = -1.17;

export function bootTrickShot(beat, time, closeup = true) {
  const age = time - timing.contact;
  const close = ease(time, 60, 455) * (1 - ease(time, timing.duration - 510, timing.duration - 45));
  if (close < 0.001) return null;
  const [x, , z] = zone(beat.from.side, "troop", beat.from.slot);
  const [target] = beat.targets;
  const [tx, , tz] = zone(target.side, "troop", target.slot);
  const reaction = pulse(time, timing.shake + 250, timing.scratch + 230, timing.release + 110);
  const track = ease(time, timing.release + 160, timing.contact - 75);
  const lunge = ease(time, timing.contact - 235, timing.contact + 115);
  const jolt = Math.sin(age * 0.055) * (age < 0 ? 0 : 1 - ease(age, 0, 220));
  const across = 0.04 + track * 0.84 + lunge * 0.08;
  return {
    focus: point(
      lerp(x, tx, across) + jolt * 0.16,
      lerp(1.51 + 0.47 * reaction, 0.88, track) + 0.36 * lunge,
      lerp(z, tz, across) + 0.22,
    ),
    yaw: lerp(0.68 + 0.11 * reaction, 0.14, track) - lunge * 0.36,
    tilt: lerp(0.20 - 0.076 * reaction, 0.23, track) + lunge * 0.07,
    span: 7.65 - 1.9 * reaction + 3.8 * pulse(time, timing.release, timing.release + 640, timing.contact + 100),
    minSpread: 1.62,
    mix: close * (closeup ? 1 : 0.96),
  };
}

const box = new T.BoxGeometry(1, 1, 1);
const facets = new T.DodecahedronGeometry(0.5);
const style = color => new T.MeshStandardMaterial({ color, roughness: 0.82, flatShading: true });
const canvas = style(0xe1c9a1);
const leather = style(0x87543e);
const knuckles = style(0xdb9b70);
const scales = style(0x9bb26b);
const belly = style(0xecd194);
const gold = style(0xc28e54);
const eye = new T.MeshBasicMaterial({ color: 0xffdc74 });
const pupil = new T.MeshBasicMaterial({ color: 0x281d27 });
for (const resource of [box, facets, canvas, leather, knuckles, scales, belly, gold, eye, pupil]) {
  resource.userData.showdownShared = true;
}

function piece(parent, shape, material, position, size) {
  const mesh = new T.Mesh(shape, material);
  mesh.position.set(...position);
  mesh.scale.set(...size);
  mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial;
  parent.add(mesh);
  return mesh;
}

function actingArm(body) {
  const sleeve = piece(body, box, canvas, [0, 0, 0], [0.153, 1, 0.167]);
  const forearm = piece(body, box, knuckles, [0, 0, 0], [0.111, 1, 0.115]);
  const cuff = piece(body, box, leather, [0, 0, 0], [0.137, 0.074, 0.147]);
  const hand = piece(body, facets, knuckles, [0, 0, 0], [0.158, 0.145, 0.16]);
  return { sleeve, forearm, cuff, hand };
}

function poseArm(arm, side, hand) {
  const shoulder = point(side * 0.213, 1.058, 0.013);
  const elbow = shoulder.clone().lerp(hand, 0.52).add(point(side * 0.092, -0.058, -0.045));
  const fit = (limb, a, b) => {
    const direction = b.clone().sub(a);
    limb.position.copy(a).lerp(b, 0.5);
    limb.scale.y = direction.length() + 0.045;
    limb.quaternion.setFromUnitVectors(up, direction.normalize());
  };
  fit(arm.sleeve, shoulder, elbow);
  fit(arm.forearm, elbow, hand);
  arm.cuff.position.copy(elbow).lerp(hand, 0.77);
  arm.cuff.quaternion.copy(arm.forearm.quaternion);
  arm.hand.position.copy(hand);
  arm.hand.quaternion.copy(arm.forearm.quaternion);
}

function serpent(parent) {
  const rings = 29, sides = 8;
  const vertices = new Float32Array(rings * sides * 3);
  const colors = new Float32Array(vertices.length);
  const indices = [];
  const palette = [0x47644f, 0x9bb66c, 0xdabc74, 0xf0d9a2].map(color => new T.Color(color));
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const v = i * sides + j;
      const back = Math.cos(j * Math.PI * 2 / sides);
      const diamond = Math.abs(i % 7 - 3) < 2.1 + back;
      palette[back < -0.2 ? 3 : diamond ? 0 : back > 0.2 ? 1 : 2].toArray(colors, v * 3);
      if (i === rings - 1) continue;
      const next = i * sides + (j + 1) % sides;
      indices.push(v, next, v + sides, next, next + sides, v + sides);
    }
  }
  const shape = new T.BufferGeometry();
  shape.setAttribute("position", new T.BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage));
  shape.setAttribute("color", new T.BufferAttribute(colors, 3));
  shape.setIndex(indices);
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83, side: T.DoubleSide });
  const body = piece(parent, shape, material, [0, 0, 0], [1, 1, 1]);
  body.frustumCulled = false;
  const head = new T.Group();
  parent.add(head);
  piece(head, facets, scales, [0, 0.055, 0.045], [0.57, 0.26, 0.65]);
  piece(head, box, belly, [0, -0.071, 0.093], [0.37, 0.105, 0.432]);
  for (const side of [-1, 1]) {
    piece(head, facets, eye, [side * 0.192, 0.083, 0.138], [0.105, 0.097, 0.122]);
    piece(head, box, pupil, [side * 0.231, 0.083, 0.143], [0.027, 0.062, 0.039]);
    piece(head, facets, belly, [side * 0.117, -0.079, 0.256], [0.07, 0.133, 0.071]);
  }
  const rattle = new T.Group();
  parent.add(rattle);
  for (let i = 0; i < 3; i++) piece(rattle, facets, gold, [0, i * 0.094, 0], [0.148 - i * 0.023, 0.159 - i * 0.025, 0.146 - i * 0.02]);
  const cross = point(), along = point();
  function draw(path, progress, time) {
    const growth = ease(progress, 0, 0.075);
    for (let i = 0; i < rings; i++) {
      const tail = i / (rings - 1);
      const u = Math.max(0, progress - 0.25 * tail);
      const p = path(u);
      const before = path(Math.max(0, u - 0.008));
      const after = path(Math.min(1, u + 0.008));
      along.copy(after).sub(before);
      if (along.lengthSq() < 1e-7) along.set(1, 0, 0);
      cross.crossVectors(along, up).normalize();
      const radius = (0.16 * Math.pow(1 - tail, 0.66) + 0.035) * growth;
      for (let side = 0; side < sides; side++) {
        const a = side * Math.PI * 2 / sides;
        const v = (i * sides + side) * 3;
        vertices[v] = p.x + cross.x * Math.sin(a) * radius;
        vertices[v + 1] = p.y + Math.cos(a) * radius * 0.76;
        vertices[v + 2] = p.z + cross.z * Math.sin(a) * radius;
      }
    }
    shape.attributes.position.needsUpdate = true;
    shape.computeVertexNormals();
    head.position.copy(path(progress));
    along.copy(head.position).sub(path(Math.max(0, progress - 0.012)));
    if (along.lengthSq() > 1e-7) head.quaternion.setFromUnitVectors(forward, along.normalize());
    head.scale.setScalar(growth);
    rattle.position.copy(path(Math.max(0, progress - 0.25)));
    rattle.rotation.x = 0.36 * Math.sin(time * 0.067);
    rattle.visible = progress > 0.21;
  }
  return { draw };
}

export function createBootTrick(parent, { movePawn, dot, bar }) {
  const root = new T.Group();
  root.name = "boot-trick";
  root.visible = false;
  const snakeRoot = new T.Group();
  const snake = serpent(snakeRoot);
  const key = new T.PointLight(0xffcc8c, 0, 6.4, 1.7);
  const spotlight = new T.PointLight(0xffc27b, 0, 7.2, 1.7);
  root.add(snakeRoot, key, spotlight);
  parent.add(root);
  const arms = new T.Group();
  const right = actingArm(arms), left = actingArm(arms);
  const tilt = new T.Quaternion(), rotation = new T.Quaternion(), carry = new T.Quaternion();
  const scale = point();
  const angle = new T.Euler();
  let rig, flyingBoot, launch;

  function clear() {
    if (rig) {
      rig.leg.rotation.set(0, 0, 0);
      rig.head.rotation.set(0, 0, 0);
      rig.boot.visible = rig.draw.visible = rig.idle.visible = rig.neutral.visible = true;
      rig.grin.visible = false;
    }
    arms.removeFromParent();
    flyingBoot?.removeFromParent();
    rig = flyingBoot = launch = null;
    root.visible = false;
    key.intensity = spotlight.intensity = 0;
  }

  function draw(actor, impact, time) {
    if (!actor) return;
    if (!rig) {
      const part = name => actor.model.getObjectByName(name);
      rig = { body: part("billy-body"), leg: part("billy-kick-leg"), boot: part("billy-boot"),
        head: part("billy-head"), idle: part("billy-idle-arm"), draw: part("draw-arm"),
        grin: part("billy-grin"), neutral: part("billy-neutral") };
      flyingBoot = rig.boot.clone(true);
      rig.body.add(arms);
      root.add(flyingBoot);
    }
    const { body, boot, head, leg, grin, neutral } = rig;
    const age = time - timing.contact;
    const kick = pulse(time, 155, timing.pop, 815);
    const scratch = pulse(time, timing.scratch, timing.scratch + 245, timing.grin - 35);
    const realize = ease(time, timing.grin - 45, timing.grin + 180);
    const recovery = ease(time, timing.contact + 250, timing.duration - 90);
    const showGrin = realize > 0.55 && recovery < 0.88;
    const shake = pulse(time, timing.shake, 1240, timing.scratch - 85) * Math.sin((time - timing.shake) * 0.039);
    const serve = ease(time, timing.grin + 70, timing.release - 10);
    const reach = ease(time, timing.pop + 125, timing.catch) * (1 - recovery);
    const aim = impact.clone().sub(actor.group.position);
    const face = ease(time, 0, 190) * (1 - recovery);
    movePawn(actor, 0.065 * kick + 0.16 * serve * (1 - recovery), 0.07 * kick, 0,
      -0.16 * kick + 0.075 * scratch, lerp(0.61, Math.atan2(aim.x, aim.z), serve) * face);
    leg.rotation.x = kickAngle * kick;
    head.rotation.set(
      0.29 * reach * (1 - realize) - 0.105 * scratch,
      0.34 * realize * (1 - serve) - 0.18 * scratch,
      0.29 * scratch,
    );
    rig.draw.visible = rig.idle.visible = false;
    grin.visible = showGrin;
    neutral.visible = !showGrin;
    const rightHand = point(0.29, lerp(0.79, 1.16, reach) + 0.135 * shake, lerp(0.15, 0.48 + 0.16 * serve, reach));
    const leftHand = point(-0.28 - 0.04 * kick, lerp(0.81 + 0.12 * kick, 1.426 + Math.sin(time * 0.061) * 0.038, scratch), lerp(0.09, 0.115, scratch));
    poseArm(right, 1, rightHand);
    poseArm(left, -1, leftHand);
    root.visible = true;
    key.position.copy(actor.group.position).add(point(1.4, 3.45, 2.05));
    key.intensity = 17 * pulse(time, 140, timing.catch, timing.contact - 520);
    boot.visible = time < timing.pop || recovery >= 0.999;
    flyingBoot.visible = !boot.visible;
    if (flyingBoot.visible) {
      boot.getWorldScale(scale);
      body.getWorldQuaternion(rotation);
      const pour = ease(time, timing.catch + 45, timing.shake + 150);
      tilt.setFromEuler(angle.set(lerp(0, 2.03 - 0.49 * serve, pour) + 0.39 * shake, 0, -0.31 * shake));
      carry.copy(rotation).multiply(tilt);
      const grip = flyingBoot.getObjectByName("billy-boot-grip").position.clone().multiply(scale).applyQuaternion(carry);
      const caught = body.localToWorld(rightHand.clone()).sub(grip);
      flyingBoot.scale.copy(scale);
      if (time < timing.catch) {
        const p = ease(time, timing.pop, timing.catch);
        const takeoff = bootAnkle.clone().sub(bootHip).applyAxisAngle(point(1, 0, 0), kickAngle).add(bootHip);
        const landing = body.localToWorld(point(0.29, 1.16, 0.48)).sub(grip);
        flyingBoot.position.copy(body.localToWorld(takeoff)).lerp(landing, p);
        flyingBoot.position.y += 0.83 * Math.sin(p * Math.PI);
        flyingBoot.quaternion.copy(rotation).multiply(tilt.setFromEuler(angle.set(kickAngle + p * (2 * Math.PI - kickAngle), 0, p * (1 - p) * 2.3)));
      } else {
        flyingBoot.position.copy(caught).lerp(boot.getWorldPosition(point()), recovery);
        flyingBoot.quaternion.copy(carry).slerp(boot.getWorldQuaternion(tilt), recovery);
      }
    }
    const muzzle = flyingBoot.getObjectByName("billy-boot-mouth").getWorldPosition(point());
    const present = time >= timing.release && age < 490;
    snakeRoot.visible = present;
    if (present) {
      launch ??= muzzle;
      const progress = ease(time, timing.release, timing.contact) - 0.20 * ease(age, 55, 490);
      const drop = launch.clone().lerp(impact, 0.18).setY(0.23);
      const path = (u) => {
        if (u < 0.20) {
          const fall = u / 0.20;
          const p = launch.clone().lerp(drop, fall);
          p.y += 0.33 * Math.sin(fall * Math.PI);
          return p;
        }
        const p = drop.clone().lerp(impact, (u - 0.20) / 0.80);
        const coil = Math.sin((u - 0.20) * 46) * 0.65 * (1 - ease(u, 0.77, 1));
        p.y = lerp(0.23, impact.y, ease(u, 0.84, 1));
        p.z += coil * ease(u, 0.20, 0.34);
        return p;
      };
      snake.draw(path, progress, time);
      snakeRoot.scale.y = 1 - 0.83 * ease(age, 110, 490);
      for (let i = 0; i < 9; i++) {
        const u = progress - i * 0.019;
        if (u < 0.22 || u > 0.9) continue;
        const dust = path(u);
        dust.y += 0.035 + i * 0.023;
        dust.z += (i % 2 === 0 ? 1 : -1) * (0.18 + i * 0.035);
        const width = (0.15 + i * 0.037) * (1 - i / 11) * (1 - ease(age, 0, 300));
        dot("chip", i % 2 === 0 ? 0xc59d73 : 0x9a806c, dust, width, width * 0.53, width * 1.16, 0, i, i * 0.71);
      }
    }
    const flash = pulse(age, -42, 16, 250);
    spotlight.position.copy(impact).add(point(-0.34, 1.21, 0.36));
    spotlight.intensity = flash * 24;
    if (age >= 0 && age < 450) {
      const drift = age / 450;
      for (let i = 0; i < 14; i++) {
        const a = i * Math.PI * 2 / 14;
        const salt = (i % 4) * 0.095;
        const p = impact.clone().add(point(Math.cos(a) * (0.35 + drift + salt), 0.19 + (1 + salt) * Math.sin(drift * Math.PI), Math.sin(a) * (0.27 + drift)));
        const size = (0.17 + salt * 0.32) * (1 - drift);
        dot("chip", i % 3 === 0 ? 0xffe5a2 : 0xb99268, p, size * 0.65, size, size * 0.52, a + drift * 4, drift, a);
        if (age < 155 && i % 2 === 0) {
          const fang = impact.clone().add(point(0, 0.16 - (i % 3) * 0.12, 0.22));
          bar(fang.clone().lerp(p, 0.30), p, i % 3 === 0 ? 0xf8dfa1 : 0xd7b9eb, 0.081 * (1 - age / 155));
        }
      }
    }
  }

  return { clear, draw };
}
