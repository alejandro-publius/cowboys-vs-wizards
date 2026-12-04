import * as T from "three";
import { DRY_BONES_TIMING as timing } from "./event-positions.js";
import { zone } from "./layout.js";

const { smoothstep: ease, lerp } = T.MathUtils;
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = vec(0, 1, 0);
const pulse = (t, rise, peak, end) => ease(t, rise, peak) * (1 - ease(t, peak, end));

export function dryBonesShot(beat, time, closeup) {
  const age = time - timing.contact;
  const mix = ease(time, 35, 450) * (1 - ease(time, timing.duration - 590, timing.duration - 35));
  if (mix < 0.001) return null;
  const { from, targets: [to] } = beat;
  const a = vec(...zone(from.side, "troop", from.slot));
  const b = vec(...zone(to.side, "troop", to.slot));
  const track = ease(time, timing.send + 20, timing.drain + 430);
  const inspect = ease(time, timing.drain + 350, timing.contact - 190);
  const fall = ease(time, timing.crumble - 80, timing.crumble + 590);
  const jolt = age < 0 ? 0 : Math.sin(age * 0.067) * (1 - ease(age, 0, 200));
  const focus = a.lerp(b, 0.045 + 0.90 * track);
  focus.add(vec(jolt * 0.13, lerp(1.74, 1.42, track) - 0.45 * fall, 0.18));
  return {
    focus,
    yaw: lerp(0.51, 0.73, track) - 0.22 * fall,
    tilt: lerp(0.22, 0.18, track) + 0.25 * fall,
    span: 8.3 + 6.1 * pulse(time, timing.send - 60, timing.drain - 80, timing.drain + 490) - 1.98 * inspect + 0.73 * fall,
    minSpread: 1.71,
    mix: mix * (closeup ? 1 : 0.91),
  };
}

const facets = new T.DodecahedronGeometry(0.5);
const box = new T.BoxGeometry(1, 1, 1);
const shaft = new T.CylinderGeometry(0.41, 0.50, 1, 7);
const rib = new T.TorusGeometry(0.47, 0.056, 5, 11).rotateX(Math.PI * 0.5);
const stone = color => new T.MeshStandardMaterial({ color, roughness: 0.90, flatShading: true });
const ivory = stone(0xe6cc9e);
const ageBone = stone(0xb6a381);
const chalk = stone(0xf4dfb7);
const shade = stone(0x3f3041);
const dustTint = new T.Color(0xbeb19b);
const gritPalette = [0xb99b82, 0xe1cba2, 0xd1add4, 0x876f87];

function piece(root, geometry, ink, position, size) {
  const mesh = new T.Mesh(geometry, ink);
  mesh.position.set(...position);
  mesh.scale.set(...size);
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  return mesh;
}

function bone(root, a, b, width) {
  const middle = a.clone().lerp(b, 0.5);
  const direction = b.clone().sub(a);
  const bar = piece(root, shaft, ivory, middle.toArray(), [width, direction.length() + width * 0.24, width]);
  bar.quaternion.setFromUnitVectors(up, direction.normalize());
  for (const end of [a, b]) {
    piece(root, facets, chalk, end.toArray(), [width * 1.24, width * 1.19, width]);
  }
}

function makeRemains(root) {
  const skeleton = new T.Group();
  skeleton.name = "dry-bones-remains";
  skeleton.visible = false;
  root.add(skeleton);
  const fragments = [];
  function fragment(name, x, y, z, floor) {
    const mesh = new T.Group();
    mesh.name = name;
    const home = vec(x, y, z);
    mesh.position.copy(home);
    skeleton.add(mesh);
    fragments.push({ mesh, home, floor });
    return mesh;
  }
  for (const side of [-1, 1]) {
    const upper = fragment("thigh", side * 0.162, 0.86, -0.025, 0.11);
    bone(upper, vec(-side * 0.027, 0.24, -0.023), vec(side * 0.031, -0.23, 0.034), 0.138);
    const shin = fragment("shin", side * 0.195, 0.40, 0.067, 0.105);
    bone(shin, vec(0, 0.234, -0.022), vec(side * 0.029, -0.254, 0.025), 0.11);
    piece(shin, box, ageBone, [side * 0.023, -0.293, 0.108], [0.17, 0.12, 0.26]);
    const arm = fragment("upper-arm", side * 0.50, 1.40, 0.012, 0.10);
    bone(arm, vec(-side * 0.105, 0.18, -0.036), vec(side * 0.134, -0.23, 0.065), 0.115);
    const wrist = fragment("forearm", side * 0.69, 0.985, 0.159, 0.092);
    bone(wrist, vec(-side * 0.073, 0.186, -0.089), vec(side * 0.022, -0.176, 0.082), 0.092);
    piece(wrist, facets, chalk, [side * 0.024, -0.239, 0.089], [0.152, 0.143, 0.129]);
  }
  const hips = fragment("pelvis", 0, 1.038, 0.037, 0.12);
  piece(hips, facets, ageBone, [0, 0.024, 0], [0.53, 0.22, 0.29]);
  for (const s of [-1, 1]) piece(hips, facets, ivory, [s * 0.185, 0.075, 0], [0.252, 0.23, 0.26]);
  const chest = fragment("rib cage", 0, 1.42, 0.032, 0.16);
  piece(chest, shaft, ageBone, [0, 0.015, -0.143], [0.107, 0.72, 0.099]);
  for (let i = 0; i < 5; i++) {
    piece(chest, rib, i % 2 ? ivory : chalk, [0, -0.236 + i * 0.117, 0.016], [0.72 - Math.abs(i - 2) * 0.066, 0.61, 0.47]);
    piece(chest, box, ivory, [0, -0.23 + i * 0.115, 0.214], [0.075, 0.132, 0.062]);
  }
  bone(chest, vec(-0.34, 0.23, -0.012), vec(0.34, 0.23, -0.012), 0.090);
  piece(chest, shaft, ivory, [0, 0.348, -0.033], [0.126, 0.216, 0.116]);
  const skull = fragment("skull", 0, 1.995, 0.073, 0.27);
  piece(skull, facets, chalk, [0, 0.074, -0.032], [0.56, 0.63, 0.52]);
  piece(skull, facets, ivory, [0, -0.113, 0.065], [0.443, 0.343, 0.382]);
  for (const side of [-1, 1]) {
    piece(skull, facets, shade, [side * 0.11, 0.047, 0.203], [0.155, 0.164, 0.072]);
    piece(skull, facets, chalk, [side * 0.151, -0.075, 0.169], [0.184, 0.144, 0.21]);
  }
  piece(skull, facets, shade, [0, -0.061, 0.248], [0.075, 0.099, 0.044]);
  piece(skull, box, shade, [0, -0.162, 0.218], [0.237, 0.069, 0.053]);
  for (let i = -2; i <= 2; i++) {
    piece(skull, box, chalk, [i * 0.051, -0.169 + Math.abs(i) * 0.009, 0.246], [0.041, 0.044, 0.037]);
  }
  return { skeleton, fragments, skull };
}

function prepareDissolve(model) {
  const bounds = new T.Box3().setFromObject(model);
  const height = Math.max(0.01, bounds.max.y - bounds.min.y);
  const originals = [];
  const layers = new Map();
  const center = vec();
  model.traverse(node => {
    const source = node.material;
    if (!node.isMesh || !source?.color) return;
    const band = Math.round(T.MathUtils.clamp((node.getWorldPosition(center).y - bounds.min.y) / height, 0, 1) * 5);
    const key = source.uuid + "/" + band;
    if (!layers.has(key)) {
      const target = source.clone();
      target.alphaHash = true;
      target.userData.showdownShared = false;
      layers.set(key, { target, source, band });
    }
    originals.push({ node, source });
    node.material = layers.get(key).target;
  });
  return {
    frame(time) {
      for (const { target, source, band } of layers.values()) {
        const start = timing.drain + 292 + band * 116;
        const bleach = ease(time, start - 306, start + 63);
        const sand = ease(time, start + 110, start + 372);
        target.color.copy(source.color).lerp(dustTint, bleach * 0.92);
        target.opacity = (1 - sand) * source.opacity;
      }
      model.visible = time < timing.contact;
    },
    restore() {
      model.visible = true;
      for (const { node, source } of originals) node.material = source;
      for (const { target } of layers.values()) target.dispose();
    },
  };
}

function returningWind(origin, staff, time, dot, bar) {
  const span = ease(time, timing.drain - 80, timing.drain + 285) * (1 - ease(time, timing.contact - 125, timing.crumble + 220));
  if (span < 0.005) return;
  for (let i = 0; i < 43; i++) {
    const u = (time * (0.00060 + (i % 3) * 0.000165) + i * 0.377965) % 1;
    const turn = u * 12 + time * 0.008 + i * 2.39996;
    const width = (0.31 + i % 4 * 0.14) * (1 - u) + 0.04;
    const ember = origin.clone().lerp(staff, u);
    ember.y += Math.sin(Math.PI * u) * 0.69 + Math.sin(turn) * width;
    ember.z += Math.cos(turn) * width * 0.89;
    const scale = (0.072 + i % 5 * 0.022) * span * (1 - 0.58 * u);
    dot("chip", gritPalette[i % 4], ember, scale, scale * 0.65, scale * 0.84, turn, i * 0.62, u * 2);
    if (i % 4 === 0) bar(ember.clone().lerp(origin, 0.09 + u * 0.05), ember, i % 3 ? 0xd8c3ad : 0xad8eca, 0.045 * span);
  }
}

function fissures(ground, time, bar, dot) {
  const age = time - timing.drain;
  if (age < 0 || age > 1930) return;
  const spread = ease(age, 0, 495), fade = 1 - ease(age, 1320, 1900);
  const base = ground.clone().add(vec(0, 0.287, 0));
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.39996;
    const reach = (0.57 + i % 4 * 0.27) * spread;
    const tip = base.clone().add(vec(Math.cos(angle) * reach, 0, Math.sin(angle) * reach));
    const bend = base.clone().lerp(tip, 0.59).add(vec(Math.sin(angle) * 0.19, 0.01, Math.cos(angle) * 0.21));
    bar(base.clone().lerp(bend, 0.29), bend, 0x59404b, 0.063 * fade);
    bar(bend, tip, 0xa37760, 0.041 * fade);
    const lift = pulse(age, i * 28, 290 + i * 28, 1040);
    if (lift <= 0.003) continue;
    const grit = tip.clone().add(vec(lift * Math.cos(angle) * 0.38, 0.09 + 0.55 * lift, Math.sin(angle) * lift * 0.35));
    dot("chip", gritPalette[i % 4], grit, 0.14 * lift, 0.081 * lift, 0.1 * lift, angle, age * 0.009, angle);
  }
}

export function createDryBones(parent, { movePawn, poseCannonWizard, bar, dot }) {
  const root = new T.Group();
  root.name = "dry-bones";
  root.visible = false;
  parent.add(root);
  const { skeleton, fragments, skull } = makeRemains(root);
  const castLight = new T.PointLight(0xc197e7, 0, 7.5, 1.58);
  const bonesLight = new T.PointLight(0xffd6a0, 0, 7.1, 1.58);
  root.add(castLight, bonesLight);
  let stage;

  function clear() {
    if (stage) {
      stage.dissolve.restore();
      stage.hat?.removeFromParent();
    }
    stage = null;
    root.visible = false;
    castLight.intensity = bonesLight.intensity = 0;
  }

  function draw(wizard, victim, ground, time) {
    if (!wizard || !victim) return;
    if (!stage) {
      const nativeHat = victim.model.getObjectByName("hat");
      const hat = nativeHat?.clone(true);
      if (hat) {
        nativeHat.getWorldScale(hat.scale);
        skull.add(hat);
      }
      stage = { hat, dissolve: prepareDissolve(victim.model) };
    }
    root.visible = true;
    const age = time - timing.contact;
    const gather = pulse(time, 185, timing.gather + 224, timing.send + 100);
    const drawDust = ease(time, timing.send - 99, timing.drain + 387) * (1 - ease(age, 197, 1260));
    const recoil = pulse(age, -18, 44, 256);
    const returnToRest = 1 - ease(age, 314, 1390);
    const facing = -1.02 * ease(time, 150, 422) * returnToRest;
    movePawn(wizard, 0.17 * gather - 0.16 * drawDust, 0.045 * gather, 0, 0.078 * gather - 0.117 * recoil, facing);
    poseCannonWizard(wizard, -1, gather, drawDust, recoil, drawDust * 0.57);
    const collapse = Math.max(0, (time - timing.crumble) / 1000);
    const soil = pulse(time, timing.drain - 120, timing.drain + 440, timing.contact - 50);
    movePawn(victim, 0.09 * soil, 0, -0.057 * soil, -0.15 * soil, -0.16 * soil);
    victim.rig?.pose({ brace: soil * 0.81, time: time / 1000, pull: soil * 0.33 });
    stage.dissolve.frame(time);

    const staff = wizard.model.getObjectByName("staff-tip").getWorldPosition(vec());
    const torso = ground.clone().add(vec(0.043, 1.47, 0.08));
    castLight.position.copy(staff).add(vec(0.17, 0.54, 0.69));
    castLight.intensity = 22 * gather + 11 * drawDust;
    bonesLight.position.copy(torso).add(vec(0.43, 1.35, 1.12));
    bonesLight.intensity = 11 * soil + 22 * pulse(age, -65, 30, 420) + 9 * pulse(age, -35, 270, 910);
    if (gather > 0.01) {
      for (let i = 0; i < 13; i++) {
        const a = i * 2.39996 + time * 0.010;
        const pos = staff.clone().add(vec(Math.cos(a) * 0.52 * gather, Math.sin(a * 0.73) * 0.44, Math.sin(a) * 0.51 * gather));
        const tip = pos.clone().lerp(staff, 0.33);
        bar(pos, tip, i % 3 ? 0xd7b6da : 0xfcdda1, 0.049 * gather);
      }
    }
    const sent = (time - timing.send) / (timing.drain - timing.send);
    if (sent > 0 && sent < 1) {
      const leading = staff.clone().lerp(torso, sent);
      leading.y += 0.58 * Math.sin(sent * Math.PI);
      for (let i = 0; i < 9; i++) {
        const curve = leading.clone().add(vec(0.27 * i, Math.sin(i * 2.5) * 0.10, Math.sin(i * 0.9) * 0.31));
        bar(curve, curve.clone().lerp(leading, 0.26), i % 3 ? 0xb8a2d2 : 0xddc8e5, 0.08 * (1 - i * 0.08));
      }
    }
    returningWind(torso, staff, time, dot, bar);
    fissures(ground, time, bar, dot);

    skeleton.visible = time > timing.drain + 570;
    skeleton.position.copy(ground).add(vec(0, 0.271, 0.046));
    skeleton.rotation.y = 0.62;
    for (const [i, fragment] of fragments.entries()) {
      const { mesh, home, floor } = fragment;
      const reveal = ease(time, timing.drain + 474 + home.y * 288, timing.drain + 632 + home.y * 288);
      mesh.visible = reveal > 0.02;
      if (!mesh.visible) continue;
      const s = Math.max(0, collapse - i % 3 * 0.021);
      const land = ease(s, 0, 0.75);
      const heading = i * 2.39996;
      const scatter = (0.42 + i % 4 * 0.20) * land;
      const height = Math.max(floor, home.y + s * (0.42 + i % 4 * 0.127) - s * s * 6.31);
      mesh.position.set(home.x + Math.cos(heading) * scatter, height,
        home.z + Math.sin(heading) * scatter * 0.76 + 0.27 * land);
      mesh.scale.setScalar(lerp(0.87, 1, reveal));
      mesh.rotation.set(0.071 * soil + land * (i % 3 - 1) * 1.46, land * Math.sin(heading) * 1.65,
        land * Math.cos(heading) * 1.42);
    }
    if (stage.hat) {
      const slip = ease(collapse, 0.05, 0.44);
      stage.hat.position.set(slip * 0.48, 0.32 - slip * 0.53, 0.015 + slip * 0.22);
      stage.hat.rotation.set(-0.10 + slip * 0.89, 0.20 + slip * 0.61, -0.09 - slip * 0.33);
    }
    if (collapse > 0 && collapse < 0.68) {
      const fade = 1 - ease(collapse, 0.17, 0.68);
      for (let i = 0; i < 17; i++) {
        const angle = 2.39996 * i;
        const reach = (0.35 + collapse * 1.81) * (0.78 + i % 4 * 0.14);
        const ash = ground.clone().add(vec(Math.cos(angle) * reach, 0.13 + collapse * (0.54 + i % 5 * 0.28), Math.sin(angle) * reach));
        dot("chip", gritPalette[i % 4], ash, 0.115 * fade, 0.062 * fade, 0.13 * fade, angle, collapse * 4, angle);
      }
    }
  }

  return { clear, draw };
}
