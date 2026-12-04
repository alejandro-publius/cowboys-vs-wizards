import * as T from "three";
import { createCanteenSaloon } from "./canteen-saloon.js";
import { CANTEEN_SHOOTOUT_TIMING as timing } from "./event-positions.js";
import { zone } from "./layout.js";

const { smoothstep: ease, lerp } = T.MathUtils;
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = vec(0, 1, 0);
const forward = vec(0, 0, 1);
const pulse = (time, start, peak, end) => ease(time, start, peak) * (1 - ease(time, peak, end));

function marks({ from, targets: [to] }) {
  return {
    source: vec(...zone(from.side, "troop", from.slot)),
    target: vec(...zone(to.side, "troop", to.slot)),
  };
}

export function canteenShootoutShot(beat, time, closeup) {
  const age = time - timing.contact;
  const mix = ease(time, 30, 500) * (1 - ease(time, timing.duration - 630, timing.duration - 40));
  if (mix < 0.001) return null;
  const { source, target } = marks(beat);
  const doors = ease(time, timing.kick - 120, timing.shots[1] + 125);
  const follow = ease(time, timing.shots[1] + 480, timing.contact + 125);
  const kick = pulse(time, timing.kick - 18, timing.kick + 34, timing.kick + 212);
  const jolt = age < 0 ? 0 : Math.sin(age * 0.074) * (1 - ease(age, 0, 210));
  const focus = source.clone().lerp(target, -0.032 + 0.165 * doors + 0.805 * follow);
  focus.add(vec(jolt * 0.17, lerp(2.05 - 0.22 * doors, 1.31, follow) - 0.10 * kick, 0.22 + jolt * 0.10));
  return {
    focus,
    yaw: lerp(0.91, 0.56, doors) - 0.74 * follow,
    tilt: lerp(0.22, 0.19, doors) + 0.09 * follow,
    span: lerp(10.6 - 0.87 * doors + 2.2 * pulse(time, timing.shots[0], timing.shots[1] + 440, timing.contact + 190), 7.95, follow),
    minSpread: 1.76,
    mix: mix * (closeup ? 1 : 0.94),
  };
}

const block = new T.BoxGeometry(1, 1, 1);
const rock = new T.DodecahedronGeometry(0.5);
const matte = color => new T.MeshStandardMaterial({ color, roughness: 0.87, flatShading: true });
const wood = [0x8e4a35, 0xab5f3e, 0x9e583b, 0xc28151, 0x9b4c35].map(matte);
const beam = matte(0x623b32);
const edge = matte(0xc98d56);
const brass = matte(0xb98551);
const porcelain = new T.MeshBasicMaterial({ color: 0xffcb83 });
const jacket = matte(0xdcc6a0);
const hide = matte(0x8d5438);
const hands = matte(0xd59a71);
const nickel = matte(0x625164);
for (const resource of [block, rock, ...wood, beam, edge, brass, porcelain, jacket, hide, hands, nickel]) {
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

function makeDoors(set) {
  const panels = [];
  for (const side of [-1, 1]) {
    piece(set, block, beam, [side * 1.02, 1.24, 0], [0.22, 2.48, 0.29]);
    piece(set, block, edge, [side * 1.02, 2.46, 0], [0.31, 0.11, 0.35]);
    piece(set, block, beam, [side * 1.02, 0.075, 0.01], [0.34, 0.15, 0.37]);
    piece(set, block, brass, [side * 1.15, 1.97, 0.05], [0.18, 0.11, 0.18]);
    piece(set, block, porcelain, [side * 1.15, 1.80, 0.055], [0.12, 0.22, 0.13]);
    piece(set, block, brass, [side * 1.15, 1.665, 0.055], [0.18, 0.07, 0.19]);
    const panel = new T.Group();
    set.add(panel);
    panels.push({ side, panel });
    for (let i = 0; i < 5; i++) {
      const x = -side * (0.125 + i * 0.174);
      const height = [1.00, 1.08, 1.13, 1.08, 0.98][i];
      piece(panel, block, wood[i], [x, height / 2 + 0.035, 0.018], [0.169, height, 0.105]);
      piece(panel, block, edge, [x, height + 0.044, 0.018], [0.173, 0.030, 0.122]);
    }
    for (const y of [0.20, 0.83]) {
      piece(panel, block, beam, [-side * 0.445, y, 0.082], [0.89, 0.123, 0.063]);
      piece(panel, block, brass, [-side * 0.103, y, 0.132], [0.225, 0.084, 0.052]);
    }
    piece(panel, rock, brass, [-side * 0.76, 0.57, 0.122], [0.10, 0.10, 0.071]);
  }
  piece(set, block, beam, [0, 2.53, -0.012], [2.27, 0.16, 0.30]);
  piece(set, block, edge, [0, 2.634, -0.012], [2.39, 0.055, 0.36]);
  return panels;
}

function makeArms() {
  const root = new T.Group();
  const arms = [-1, 1].map(side => ({
    side,
    sleeve: piece(root, block, jacket, [0, 0, 0], [0.16, 1, 0.158]),
    forearm: piece(root, block, hands, [0, 0, 0], [0.115, 1, 0.117]),
    hand: piece(root, rock, hands, [0, 0, 0], [0.149, 0.142, 0.155]),
  }));
  const prop = new T.Group();
  root.add(prop);
  piece(prop, block, hide, [0, -0.047, -0.042], [0.082, 0.171, 0.097]);
  piece(prop, rock, nickel, [0, 0.026, 0.012], [0.125, 0.105, 0.171]);
  piece(prop, block, nickel, [0, 0.043, 0.167], [0.087, 0.083, 0.265]);
  piece(prop, block, brass, [0, 0.083, 0.260], [0.045, 0.045, 0.032]);
  const muzzle = new T.Object3D();
  muzzle.position.set(0, 0.045, 0.314);
  prop.add(muzzle);
  return { root, arms, prop, muzzle };
}

function poseLimb(mesh, a, b) {
  const direction = b.clone().sub(a);
  mesh.position.copy(a).lerp(b, 0.5);
  mesh.scale.y = direction.length() + 0.04;
  mesh.quaternion.setFromUnitVectors(up, direction.normalize());
}

export function createCanteenShootout(parent, { movePawn, dot, bar, gunFlash }) {
  const root = new T.Group();
  root.name = "canteen-shootout";
  const set = new T.Group();
  const room = new T.Group();
  set.add(room);
  const doors = makeDoors(room);
  const drawSaloon = createCanteenSaloon(set, room);
  const rig = makeArms();
  const lamp = new T.PointLight(0xffab64, 0, 7.0, 1.6);
  const flash = new T.PointLight(0xffdb8c, 0, 7.0, 1.35);
  const hitLight = new T.PointLight(0xffbd71, 0, 7.0, 1.6);
  root.add(set, lamp, flash, hitLight);
  root.visible = false;
  parent.add(root);
  let stage;
  const shots = [];

  function clear() {
    if (stage) {
      stage.draw.visible = stage.idle.visible = true;
      stage.leg.rotation.x = 0;
      stage.head.rotation.y = 0;
    }
    rig.root.removeFromParent();
    stage = null;
    shots.length = 0;
    root.visible = false;
    lamp.intensity = flash.intensity = hitLight.intensity = 0;
  }

  function draw(beat, actor, impact, time) {
    if (!actor) return;
    if (!stage) {
      const part = name => actor.model.getObjectByName(name);
      const { source, target } = marks(beat);
      const direction = target.sub(source).normalize();
      const across = vec(direction.z, 0, -direction.x);
      set.position.copy(source).addScaledVector(direction, 0.94).setY(0.23);
      set.rotation.y = Math.atan2(direction.x, direction.z);
      stage = { direction, across, body: part("billy-body"), draw: part("draw-arm"), idle: part("billy-idle-arm"),
        leg: part("billy-kick-leg"), head: part("billy-head") };
      stage.body.add(rig.root);
    }
    const { direction, across, body, leg, head } = stage;
    const age = time - timing.contact;
    const doorAge = time - timing.kick;
    const begin = ease(time, timing.doors, timing.reveal);
    const retire = ease(age, 430, 1020);
    const wind = pulse(time, timing.reveal - 175, timing.kick - 155, timing.kick);
    const kick = pulse(time, timing.kick - 128, timing.kick, timing.kick + 320);
    const step = ease(time, timing.kick - 136, timing.kick + 440);
    const drive = ease(time, timing.kick + 45, timing.shots[1] + 95);
    const home = ease(age, 240, timing.duration - timing.contact - 95);
    const rush = (-0.18 * wind + 0.27 * kick + 0.89 * step + 0.96 * drive) * (1 - home);
    const recoil = timing.shots.reduce((amount, shot) => amount + pulse(time, shot - 4, shot + 24, shot + 145), 0);
    const turn = ease(time, 135, 410) * (1 - home);
    movePawn(actor, direction.x * rush, 0.12 * kick - 0.052 * wind, direction.z * rush,
      wind * 0.14 - kick * 0.19 + recoil * 0.087, Math.atan2(direction.x, direction.z) * turn);
    leg.rotation.x = -1.27 * kick + 0.13 * wind + 0.15 * Math.sin(step * Math.PI * 2) * (1 - home);
    head.rotation.y = -0.13 * wind + 0.10 * recoil;
    stage.draw.visible = stage.idle.visible = false;
    root.visible = true;
    drawSaloon(time, retire);
    const swing = ease(doorAge, 0, 189);
    const tear = ease(doorAge, 119, 530);
    for (const { side, panel } of doors) {
      const wobble = Math.sin(doorAge * 0.032 + side) * swing * (1 - tear);
      panel.position.set(side * (0.91 + 1.25 * tear), 0.67 - 0.62 * tear * tear, 0.68 * tear);
      panel.rotation.set(-0.39 * tear, side * (1.76 * swing + 0.63 * tear + 0.13 * wobble), side * 1.02 * tear);
    }

    const hip = vec(-0.325 - kick * 0.044, 0.73 + 0.055 * recoil, 0.295 - 0.12 * recoil);
    for (const { side, sleeve, forearm, hand } of rig.arms) {
      const shoulder = vec(side * 0.213, 1.053, 0.017);
      const elbow = vec(side * (0.34 + 0.06 * kick), 0.86, -0.071);
      const wrist = side < 0 ? hip : vec(0.34 + 0.15 * kick, 0.76 + 0.11 * wind, 0.15 - 0.21 * kick);
      poseLimb(sleeve, shoulder, elbow);
      poseLimb(forearm, elbow, wrist);
      hand.position.copy(wrist);
    }
    rig.prop.position.copy(hip);
    const aim = body.worldToLocal(impact.clone()).sub(hip);
    aim.y += 0.17 * recoil;
    rig.prop.quaternion.setFromUnitVectors(forward, aim.normalize());
    const muzzle = rig.muzzle.getWorldPosition(vec());
    lamp.position.copy(set.position).add(vec(0.36, 2.69, 1.65));
    lamp.intensity = 24 * begin * (1 - retire);
    flash.position.copy(muzzle).add(vec(0.20, 0.35, 0.22));
    flash.intensity = 19 * recoil;

    if (doorAge >= 0 && doorAge < 900) {
      for (let i = 0; i < 22; i++) {
        const life = (doorAge - (i % 5) * 16) / 780;
        if (life < 0 || life >= 1) continue;
        const side = i % 2 ? 1 : -1;
        const x = side * (0.11 + life * (0.36 + (i % 4) * 0.24));
        const splinter = set.position.clone().addScaledVector(across, x).addScaledVector(direction, life * (1.54 + i % 4 * 0.31));
        splinter.y += Math.max(0.10, 0.77 + Math.sin(i * 2.4) * 0.28 + life * 1.77 - life * life * 2.60);
        const scale = (0.14 + i % 5 * 0.028) * (1 - ease(life, 0.67, 1));
        dot("chip", i % 4 === 0 ? 0xe7af70 : 0x9f6248, splinter,
          scale * (i % 2 ? 1.85 : 0.65), scale * 0.57, scale, life * 8, i * 0.73, life * 5);
      }
    }
    for (const [index, shot] of timing.shots.entries()) {
      if (time < shot) continue;
      shots[index] ??= muzzle.clone();
      const hit = timing.contact - (1 - index) * 116;
      const target = impact.clone().addScaledVector(across, (1 - index) * 0.29).add(vec(0, (1 - index) * 0.27, 0));
      const part = (time - shot) / (hit - shot);
      gunFlash(shots[index], target, (time - shot) / 1000, 0.88);
      if (part < 1) {
        const head = shots[index].clone().lerp(target, part);
        const tail = shots[index].clone().lerp(target, Math.max(0, part - 0.17));
        bar(tail, head, 0xcf744a, 0.15);
        bar(tail.clone().lerp(head, 0.30), head, 0xffd590, 0.080);
        bar(tail.clone().lerp(head, 0.65), head, 0xffefe1, 0.046);
      }
    }

    hitLight.position.copy(impact).add(vec(-0.32, 0.95, 0.64));
    hitLight.intensity = 37 * pulse(age, -29, 23, 245);
    if (age >= 0 && age < 460) {
      for (let i = 0; i < 14; i++) {
        const angle = i * 2.39996;
        const reach = (0.37 + age * 0.0029) * (1 + i % 4 * 0.19);
        const offset = vec(Math.cos(angle) * reach, Math.sin(angle) * reach, (i % 5 - 2) * 0.18);
        const tip = impact.clone().add(offset);
        const fade = 1 - ease(age, 30, 460);
        if (i % 2) bar(impact.clone().lerp(tip, 0.44), tip, i % 3 ? 0xffaf65 : 0xffdfac, 0.095 * fade);
        else dot("chip", i % 3 ? 0xcbad99 : 0xb28bba, tip, 0.17 * fade, 0.19 * fade, 0.11 * fade, angle, age * 0.016, age * 0.01);
      }
    }
  }

  return { clear, draw };
}
