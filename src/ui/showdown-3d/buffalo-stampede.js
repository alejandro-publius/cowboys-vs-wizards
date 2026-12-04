import * as T from "three";
import { smokeTexture } from "./graphics/smoke-texture.js";
import { BUFFALO_STAMPEDE_TIMING as timing } from "./event-positions.js";
import { zone } from "./layout.js";

const { smoothstep: ease, lerp } = T.MathUtils;
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = vec(0, 1, 0);
const pulse = (t, a, b, c) => ease(t, a, b) * (1 - ease(t, b, c));

function lanes({ from, targets }) {
  return {
    rider: vec(...zone(from.side, "troop", from.slot)),
    foes: targets.map(mark => vec(...zone(mark.side, "troop", mark.slot))),
  };
}

export function buffaloStampedeShot(beat, time, closeup) {
  const age = time - timing.contact;
  const mix = ease(time, 30, 550) * (1 - ease(time, timing.duration - 670, timing.duration - 40));
  if (mix < 0.001) return null;
  const { rider, foes } = lanes(beat);
  const middle = foes[1];
  const open = ease(time, timing.release - 175, timing.release + 525);
  const track = ease(time, timing.release + 320, timing.contact + 175);
  const stomp = age < 0 ? 0 : Math.sin(age * 0.061) * (1 - ease(age, 0, 310));
  const focus = rider.clone().lerp(middle, 0.045 + 0.31 * open + 0.31 * track);
  focus.add(vec(stomp * 0.19, lerp(1.94, 1.45, open) + stomp * 0.12, 0.14));
  return {
    focus,
    yaw: lerp(0.65, 0.34, open) - 0.16 * track,
    tilt: lerp(0.21, 0.49, open) + 0.07 * track,
    span: lerp(8.8, 17.85, open) - 2.45 * track,
    minSpread: 2.12,
    mix: mix * (closeup ? 1 : 0.94),
  };
}

const stone = new T.DodecahedronGeometry(0.5);
const block = new T.BoxGeometry(1, 1, 1);
const bone = new T.CylinderGeometry(0.28, 0.52, 1, 5);
const ink = color => new T.MeshStandardMaterial({ color, roughness: 0.94, flatShading: true });
const hides = [0x855a45, 0x614039, 0x9c674b].map(ink);
const mane = ink(0x533930);
const fur = ink(0x654039);
const hooves = ink(0x302631);
const nose = ink(0x584139);
const horns = ink(0xe5c695);
const cuff = ink(0xd8c3a0);
const skin = ink(0xcf936a);
const eyes = new T.MeshBasicMaterial({ color: 0xffb777 });
for (const resource of [stone, block, bone, ...hides, mane, fur, hooves, nose, horns, cuff, skin, eyes]) {
  resource.userData.showdownShared = true;
}

function piece(root, shape, material, position, scale) {
  const mesh = new T.Mesh(shape, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial;
  root.add(mesh);
  return mesh;
}

function fit(mesh, a, b, seam = 0) {
  const axis = b.clone().sub(a);
  mesh.position.copy(a).lerp(b, 0.5);
  mesh.scale.y = axis.length() + seam;
  mesh.quaternion.setFromUnitVectors(up, axis.normalize());
}

function buffalo(parent, number) {
  const root = new T.Group();
  root.name = "buffalo-" + number;
  const hide = hides[number % hides.length];
  piece(root, stone, hide, [-0.25, 0.93, 0], [1.90, 1.02, 0.89]);
  piece(root, stone, hide, [-0.69, 0.83, 0], [0.99, 0.82, 0.78]);
  piece(root, stone, fur, [0.28, 1.14, 0], [1.35, 1.36, 1.11]);
  piece(root, stone, mane, [0.55, 1.01, 0], [1.10, 1.18, 1.06]);
  piece(root, stone, fur, [0.15, 1.52, 0], [1.12, 0.58, 0.85]);
  const head = new T.Group();
  head.position.set(0.67, 1.08, 0);
  root.add(head);
  piece(head, stone, mane, [0.17, 0.08, 0], [0.85, 0.66, 0.71]);
  piece(head, stone, fur, [0.24, 0.39, 0], [0.55, 0.36, 0.62]);
  piece(head, stone, nose, [0.50, -0.16, 0], [0.48, 0.37, 0.54]);
  piece(head, stone, mane, [0.28, -0.29, 0], [0.37, 0.51, 0.48]);
  const legs = [];
  for (const side of [-1, 1]) {
    piece(head, stone, fur, [0.01, 0.20, side * 0.40], [0.37, 0.24, 0.42]).rotation.x = side * 0.19;
    piece(head, stone, eyes, [0.31, 0.11, side * 0.307], [0.071, 0.083, 0.063]);
    const horn = [
      vec(0.13, 0.31, side * 0.28),
      vec(0.08, 0.36, side * 0.52),
      vec(0.12, 0.51, side * 0.70),
      vec(0.24, 0.66, side * 0.77),
    ];
    for (let h = 0; h + 1 < horn.length; h++) {
      const width = 0.21 - h * 0.063;
      fit(piece(head, bone, horns, [0, 0, 0], [width, 1, width]), horn[h], horn[h + 1], 0.041);
    }
    for (const front of [-1, 1]) {
      const hip = new T.Group();
      hip.position.set(front > 0 ? 0.54 : -0.66, 0.73, side * 0.295);
      root.add(hip);
      piece(hip, stone, front > 0 ? mane : hide, [-0.015, -0.18, 0], [0.34, 0.53, 0.34]);
      const knee = new T.Group();
      knee.position.set(0, -0.37, 0);
      hip.add(knee);
      piece(knee, block, fur, [0.023, -0.151, 0], [0.146, 0.35, 0.157]);
      for (const toe of [-1, 1]) {
        piece(knee, block, hooves, [0.048, -0.333, toe * 0.053], [0.23, 0.152, 0.097]);
      }
      legs.push({ hip, knee, side, front });
    }
  }
  const tail = new T.Group();
  tail.position.set(-0.94, 1.02, 0);
  root.add(tail);
  piece(tail, block, fur, [-0.13, -0.25, 0], [0.077, 0.56, 0.087]).rotation.z = -0.32;
  piece(tail, stone, mane, [-0.24, -0.55, 0], [0.22, 0.23, 0.22]);
  root.visible = false;
  parent.add(root);
  return { root, head, legs, tail };
}

function gallop(animal, time, stride, crouch) {
  const { root, head, legs, tail } = animal;
  const gait = time * 0.016;
  root.rotation.z = Math.sin(gait * 2) * 0.062 * stride - 0.10 * crouch;
  head.rotation.z = 0.10 * Math.cos(gait * 2 + 0.4) * stride - 0.19 * crouch;
  tail.rotation.x = Math.sin(gait * 1.2) * 0.55 * stride;
  for (const { hip, knee, side, front } of legs) {
    const phase = gait + (front < 0 ? Math.PI : 0) + side * 0.56;
    hip.rotation.z = Math.sin(phase) * 0.64 * stride;
    knee.rotation.z = Math.max(0, Math.cos(phase)) * (front > 0 ? -0.83 : 0.68) * stride;
  }
}

function dustTrail(root) {
  const map = smokeTexture();
  return Array.from({ length: 25 }, (_, index) => {
    const mat = new T.SpriteMaterial({ map, color: index % 3 ? 0xb79474 : 0x805d58, opacity: 0, depthWrite: false });
    const sprite = new T.Sprite(mat);
    sprite.visible = false;
    root.add(sprite);
    return sprite;
  });
}

function poseRope(arm, body, bar, time) {
  const throwOut = ease(time, timing.release - 130, timing.release + 340);
  const toss = pulse(time, 175, timing.gather, timing.release + 440);
  const phase = time * 0.0097;
  const hand = vec(0.15 + 0.21 * throwOut, 1.54 + 0.44 * toss, 0.30 + 0.068 * Math.sin(phase));
  const elbow = vec(0.19, 1.54 + 0.20 * toss, 0.24);
  fit(arm.sleeve, vec(0.095, 1.62, 0.04), elbow, 0.036);
  fit(arm.forearm, elbow, hand, 0.030);
  arm.wrist.position.copy(hand);
  if (toss < 0.03) return;
  const origin = body.localToWorld(hand.clone());
  const center = origin.clone().add(vec(throwOut * 0.91, 0.19 + 0.15 * toss, 0.18));
  const radius = (0.56 + throwOut * 0.32) * toss;
  let previous;
  for (let i = 0; i <= 15; i++) {
    const theta = i / 15 * Math.PI * 2 + phase;
    const next = center.clone().add(vec(Math.cos(theta) * radius, Math.sin(theta + phase) * radius * 0.32, Math.sin(theta) * radius));
    if (previous) bar(previous, next, i % 3 ? 0xb58254 : 0xdeaa6f, 0.053);
    else bar(origin, next, 0xc49565, 0.045);
    previous = next;
  }
}

export function createBuffaloStampede(parent, { movePawn, ridePose, dot, bar }) {
  const root = new T.Group();
  root.name = "buffalo-stampede";
  const herd = Array.from({ length: 5 }, (_, i) => buffalo(root, i));
  const dust = dustTrail(root);
  const backlight = new T.PointLight(0xffc581, 0, 9, 1.65);
  const impactLight = new T.PointLight(0xffd095, 0, 10.2, 1.55);
  root.add(backlight, impactLight);
  const armRoot = new T.Group();
  const arm = {
    sleeve: piece(armRoot, block, cuff, [0, 0, 0], [0.13, 1, 0.13]),
    forearm: piece(armRoot, block, skin, [0, 0, 0], [0.087, 1, 0.089]),
    wrist: piece(armRoot, stone, skin, [0, 0, 0], [0.12, 0.13, 0.12]),
  };
  root.visible = false;
  parent.add(root);
  let stage;

  function clear() {
    if (stage) {
      stage.gun.visible = true;
      ridePose(stage.actor, 0, 0, 0);
    }
    armRoot.removeFromParent();
    stage = null;
    root.visible = false;
    backlight.intensity = impactLight.intensity = 0;
  }

  function draw(beat, actor, time) {
    if (!actor) return;
    if (!stage) {
      const { rider, foes } = lanes(beat);
      const body = actor.model.getObjectByName("rider");
      stage = { rider, foes, body, actor, gun: body.getObjectByName("draw-arm") };
      body.add(armRoot);
    }
    const { rider, foes, body, gun } = stage;
    const age = time - timing.contact;
    const prepare = pulse(time, timing.gather - 320, timing.gather + 340, timing.release + 220);
    const run = ease(time, timing.release - 130, timing.contact + 160);
    const returnHome = ease(age, 300, timing.duration - timing.contact - 60);
    const pace = pulse(time, timing.release - 235, timing.release + 515, timing.contact + 470);
    const bank = Math.sin(run * Math.PI) * (1 - returnHome);
    movePawn(actor, (run * 6.1 - 0.11 * prepare) * (1 - returnHome),
      0.11 * prepare + Math.abs(Math.sin(time * 0.020)) * 0.083 * pace, (bank * 1.78 + 0.80 * run) * (1 - returnHome),
      0.15 * prepare + Math.sin(time * 0.020) * 0.048 * pace, -0.29 * bank);
    ridePose(actor, time / 1000, pace, 0.30 * bank - 0.23 * prepare);
    gun.visible = false;
    poseRope(arm, body, bar, time);
    root.visible = true;
    const dustiness = ease(time, timing.gather - 180, timing.release + 310) * (1 - ease(age, 400, 1020));
    const crush = pulse(age, -195, 0, 245);
    for (const [i, animal] of herd.entries()) {
      const inFront = i < 3;
      const target = foes[i % 3];
      const fan = ease(time, timing.release + 50 + i * 46, timing.contact - 125 + (inFront ? 0 : 135));
      const appear = ease(time, timing.gather + i * 94, timing.release + i * 66);
      const carry = ease(time, timing.release - 120 + i * 53, timing.contact);
      const overrun = ease(age, 0, 800 + i * 40);
      const stride = Math.max(0.20 * appear, pace) * (1 - ease(age, 575, 1000));
      const x = lerp(rider.x + 1.57 - (inFront ? 0 : 1.67), target.x - (inFront ? 1.16 : 2.06), carry) + overrun * 3.24;
      const z = lerp(rider.z + (i - 2) * 0.69, target.z + (inFront ? 0 : 0.91), fan)
        + overrun * (i === 1 ? -1.14 : i % 2 ? 0.88 : 0.68);
      animal.root.visible = appear > 0.018 && overrun < 0.996;
      if (animal.root.visible) {
        animal.root.position.set(x, 0.21 + Math.abs(Math.sin(time * 0.016 + i * 2)) * stride * 0.17 - 0.57 * overrun,
          z);
        animal.root.rotation.y = -0.27 * (target.z - rider.z) / 3.15 * Math.sin(carry * Math.PI);
        animal.root.scale.setScalar((inFront ? 1.06 : 0.93) * lerp(0.72, 1, appear) * (1 - 0.30 * overrun));
        gallop(animal, time + i * 124, stride, crush);
      }
      for (let j = 0; j < 5; j++) {
        const sprite = dust[i * 5 + j];
        const twirl = (time * 0.0012 + i * 0.27 + j * 0.19) % 1;
        const opacity = dustiness * (0.20 + j * 0.042) * (1 - ease(twirl, 0.63, 1)) * Math.max(appear, 0.51);
        sprite.visible = opacity > 0.02;
        if (!sprite.visible) continue;
        const puff = 0.72 + 0.73 * twirl + j * 0.12;
        sprite.position.set(x - 0.4 - j * 0.32 - 0.69 * twirl, 0.24 + twirl * (0.52 + j * 0.18),
          z + Math.sin(i * 5.1 + j * 2.3) * (0.37 + twirl * 0.54));
        sprite.scale.set(puff * 1.68, puff * 0.99, 1);
        sprite.material.opacity = opacity;
        sprite.material.rotation = i * 0.73 - twirl * 0.67;
      }
    }

    backlight.position.set(lerp(rider.x, foes[1].x, run) - 0.98, 3.4, rider.z + 2.88);
    backlight.intensity = 20 * dustiness;
    impactLight.position.copy(foes[1]).add(vec(-0.8, 2.2, 0.61));
    impactLight.intensity = 24 * pulse(age, -28, 21, 300);
    if (age >= 0 && age < 465) {
      const fade = 1 - ease(age, 64, 465);
      for (const ground of foes) for (let i = 0; i < 8; i++) {
        const angle = i * 2.39996;
        const reach = (0.32 + age * 0.00265) * (0.83 + i % 3 * 0.28);
        const shard = ground.clone().add(vec(Math.cos(angle) * reach, 0.33 + Math.sin(age / 465 * Math.PI) * (0.22 + i % 4 * 0.19),
          Math.sin(angle) * reach));
        const size = (0.125 + i % 3 * 0.050) * fade;
        dot("chip", i % 3 ? 0xa47a62 : 0xe5bd87, shard, size * 1.2, size * 0.55, size, angle, age * 0.018, angle);
        if (i % 2 && age < 190) {
          const dirt = ground.clone().add(vec(-0.19, 0.45, 0.07));
          bar(dirt.lerp(shard, 0.47), shard, 0xf2ba76, 0.070 * fade);
        }
      }
    }
  }

  return { clear, draw };
}
