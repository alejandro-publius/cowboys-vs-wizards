import * as T from "three";
import { EFFECT_COLOR_ALPHA } from "./graphics/pixel-renderer.js";
import { zone } from "./layout.js";

const smooth = T.MathUtils.smoothstep;
const facets = 8;
const fractions = [0.23, 0.47, 0.71];
const beamSections = 24;
const normal = new T.Vector3(0, 0, 1);
const tau = Math.PI * 2;
const mix = T.MathUtils.lerp;
export const RUNE_CANNON_FLIGHT = 440;

export function runeCannonShot(beat, elapsed, closeup) {
  const launch = beat.contact - RUNE_CANNON_FLIGHT;
  const age = elapsed - beat.contact;
  const moveIn = smooth(elapsed, 55, launch * 0.48);
  const returnToBoard = smooth(elapsed, beat.contact + 470, beat.duration - 55);
  const weight = moveIn * (1 - returnToBoard) * (closeup ? 1 : 0.90);
  if (weight < 0.001) return null;

  const { from, targets: [target] } = beat;
  const source = zone(from.side, from.at ?? "troop", from.slot);
  const impact = zone(target.side, target.at ?? "troop", target.slot);
  const open = smooth(elapsed, launch - 125, launch + 55);
  const track = smooth(elapsed, launch + 175, beat.contact + 150);
  const impactClose = smooth(age, 25, 165) * (1 - smooth(age, 460, 815));
  const across = 0.09 + 0.41 * open + 0.115 * track + 0.23 * impactClose;
  const wideSpan = Math.max(16.2, Math.hypot(impact[0] - source[0], impact[2] - source[2]) + 5.6);
  const kick = age < 0 ? 0 : (1 - smooth(age, 0, 230));
  const jolt = Math.sin(age * 0.076) * kick;
  return {
    focus: new T.Vector3(
      mix(source[0], impact[0], across) + jolt * 0.21,
      mix(1.51, 1.43, open) + kick * 0.14 + 0.27 * impactClose,
      mix(source[2], impact[2], across) + 0.16 + jolt * 0.12,
    ),
    yaw: mix(0.61, 0.15, open) + 0.14 * track,
    tilt: mix(0.225, 0.31, open) + 0.06 * track - 0.075 * impactClose,
    span: mix(8.1, wideSpan, open) - 5.0 * impactClose,
    mix: weight,
  };
}

function ink(color, fade = false) {
  const material = new T.MeshBasicMaterial({ color, side: T.DoubleSide, alphaHash: fade, depthWrite: !fade });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "#include <opaque_fragment>\ngl_FragColor.a = " + EFFECT_COLOR_ALPHA + ";",
    );
  };
  return material;
}

function etchedRing(color, radius, tube, segments, arc = tau) {
  const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 4, segments, arc), ink(color, true));
  mesh.renderOrder = 1;
  mesh.visible = false;
  return mesh;
}

function showRing(mesh, scale, opacity) {
  mesh.visible = opacity > 0.015;
  mesh.scale.setScalar(scale);
  mesh.material.opacity = opacity;
}

function makeGate(metal, brass, light, glyph) {
  const gate = new T.Group();
  const disk = new T.Group();
  const ripple = etchedRing(0xffca83, 1.08, 0.037, facets);
  ripple.position.z = 0.17;
  gate.add(disk, ripple);
  const rims = [
    [0.96, 0.148, -0.064, metal],
    [0.993, 0.055, 0.084, brass],
    [0.865, 0.035, 0.11, light],
  ];
  const jaws = [];
  for (const [radius, lip, depth, material] of rims) {
    const rim = new T.Mesh(new T.TorusGeometry(radius, lip, 4, facets), material);
    rim.position.z = depth;
    disk.add(rim);
  }
  for (let i = 0; i < facets; i++) {
    const angle = (i + 0.5) * Math.PI * 2 / facets;
    const stamp = new T.Group();
    stamp.position.set(Math.cos(angle) * 0.921, Math.sin(angle) * 0.921, 0.127);
    stamp.rotation.z = angle;
    if (i % 2 === 0) {
      const shoe = new T.Mesh(glyph, brass);
      shoe.scale.set(0.32, 0.24, 0.31);
      const jaw = new T.Group();
      shoe.position.z = -0.034;
      jaw.add(shoe);
      const rivet = new T.Mesh(glyph, light);
      rivet.position.z = 0.125;
      rivet.scale.set(0.097, 0.079, 0.052);
      jaw.add(rivet);
      stamp.add(jaw);
      jaws.push(jaw);
    }
    const tooth = new T.Mesh(glyph, light);
    tooth.scale.set(i % 2 === 0 ? 0.152 : 0.216, 0.045, 0.048);
    tooth.position.z = 0.117;
    stamp.add(tooth);
    const serif = new T.Mesh(glyph, brass);
    serif.scale.set(0.039, 0.115, 0.047);
    serif.position.x = i % 2 === 0 ? -0.045 : 0.059;
    stamp.add(serif);
    disk.add(stamp);
  }
  return { gate, disk, light, ripple, jaws };
}

function makeRibbon(color, width, depth) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(6 * (beamSections + 1)), 3));
  const indices = [];
  for (let i = 0; i < beamSections * 2; i += 2) {
    indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }
  geometry.setIndex(indices);
  const mesh = new T.Mesh(geometry, ink(color));
  mesh.frustumCulled = false;
  return { mesh, width, depth };
}

function softLightTexture() {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot((x + 0.5) / size * 2 - 1, (y + 0.5) / size * 2 - 1);
      pixels.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - distance) ** 2.5)], 4 * (y * size + x));
    }
  }
  const texture = new T.DataTexture(pixels, size, size);
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function halo(map, color, additive = true) {
  const material = new T.SpriteMaterial({
    map, color, transparent: true, depthWrite: false, toneMapped: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
  });
  const sprite = new T.Sprite(material);
  sprite.renderOrder = additive ? 3 : 2;
  sprite.visible = false;
  return sprite;
}

function shine(sprite, position, width, height, opacity) {
  sprite.visible = opacity > 0.01;
  if (!sprite.visible) return;
  sprite.position.copy(position);
  sprite.scale.set(width, height, 1);
  sprite.material.opacity = opacity;
}

export function createRuneCannon(parent, camera, { bar, dot }) {
  const aim = new T.Vector3();
  const toward = new T.Vector3();
  const gateNormal = new T.Vector3();
  const side = new T.Vector3();
  const up = new T.Vector3();
  const line = new T.Vector3();
  const staffOffset = new T.Vector3();
  const point = new T.Vector3();
  const flashColor = new T.Color(0xfff2bc);
  const root = new T.Group();
  const shotLight = new T.PointLight(0xffd692, 0, 6.6);
  const impactLight = new T.PointLight(0xff9c54, 0, 7.4);
  root.visible = false;
  root.add(shotLight, impactLight);
  parent.add(root);
  let gates, ribbons, sigil, brassSeal, burst, shockwave, groundFire;
  let chargeHalo, boltHalo, impactHalo, plumeHalo, flare, dust, socket, contact;

  function prepare() {
    const glyph = new T.BoxGeometry(1, 1, 1);
    const metal = ink(0x53324a);
    const brass = ink(0xe1a55c);
    gates = fractions.map(() => makeGate(metal, brass, ink(0xc68df2), glyph));
    sigil = etchedRing(0xc885f1, 1.08, 0.048, 12);
    sigil.rotation.x = -Math.PI / 2;
    brassSeal = etchedRing(0xffb867, 1.35, 0.035, 12, tau * 0.88);
    brassSeal.rotation.x = -Math.PI / 2;
    burst = etchedRing(0xffdb95, 0.63, 0.056, facets, tau * 0.89);
    shockwave = etchedRing(0xc88fe9, 0.88, 0.047, 14);
    shockwave.rotation.x = -Math.PI / 2;
    groundFire = etchedRing(0xf2a452, 0.88, 0.06, 14, tau * 0.94);
    groundFire.rotation.x = -Math.PI / 2;
    ribbons = [
      makeRibbon(0x9e4bbe, 0.59, 0),
      makeRibbon(0xea94c2, 0.42, 0.015),
      makeRibbon(0xffc275, 0.28, 0.03),
      makeRibbon(0xfff5cc, 0.14, 0.045),
    ];
    const light = softLightTexture();
    chargeHalo = halo(light, 0xc567f3);
    boltHalo = halo(light, 0xfaae5a);
    impactHalo = halo(light, 0xff8d41);
    plumeHalo = halo(light, 0xff6a34);
    flare = halo(light, 0xffe3a2);
    dust = Array.from({ length: 7 }, () => halo(light, 0x382635, false));
    root.add(...gates.map(({ gate }) => gate), ...ribbons.map(({ mesh }) => mesh),
      sigil, brassSeal, burst, shockwave, groundFire, chargeHalo, boltHalo, impactHalo, plumeHalo, flare, ...dust);
  }

  function pointOnShot(fraction) {
    // Follow the moving staff at release and meet the fixed center of the first gate.
    return point.copy(socket).addScaledVector(line, fraction)
      .addScaledVector(staffOffset, 1 - smooth(fraction, 0, fractions[0]));
  }

  return {
    clear() {
      root.visible = false;
      socket = contact = null;
    },
    draw(staff, hit, origin, destination, t, launch, edge) {
      if (!gates) prepare();
      socket ??= staff.clone();
      contact ??= hit.clone();
      root.visible = true;

      const flight = edge - launch;
      const age = t - edge;
      const progress = T.MathUtils.clamp((t - launch) / flight, 0, 1);
      const charge = smooth(t, 0.10, launch) * (1 - smooth(t, launch + 0.04, launch + 0.16));
      const bloom = age < 0 ? 0 : 1 - smooth(age, 0.025, 0.51);
      const ember = age < 0 ? 0 : smooth(age, 0.095, 0.185) * (1 - smooth(age, 0.31, 0.91));
      const eruption = smooth(age, 0.055, 0.18) * (1 - smooth(age, 0.20, 0.59));
      line.subVectors(contact, socket);
      staffOffset.subVectors(staff, socket);
      aim.copy(line).normalize();
      toward.setFromMatrixColumn(camera.matrixWorld, 2);
      side.crossVectors(toward, aim).normalize();
      up.crossVectors(aim, side).normalize();
      gateNormal.copy(aim).addScaledVector(toward, 0.73).normalize();

      const etched = smooth(t, 0.045, 0.44) * (1 - smooth(t, launch, launch + 0.40));
      sigil.position.set(origin.x, 0.32, origin.z);
      sigil.rotation.z = 0.65 * t;
      showRing(sigil, 0.59 + 0.50 * smooth(t, 0.045, 0.52), etched);
      brassSeal.position.set(origin.x, 0.34, origin.z);
      brassSeal.rotation.z = -0.9 * t;
      showRing(brassSeal, 0.63 + 0.55 * charge, etched * (0.32 + 0.68 * charge));

      gates.forEach(({ gate, disk, light, ripple, jaws }, i) => {
        const start = 0.17 + i * 0.19;
        const open = smooth(t, start, start + 0.24);
        const cross = (t - launch) - flight * fractions[i];
        const flash = progress < fractions[i] ? 0 : 1 - smooth(cross, 0.023, 0.105);
        const close = smooth(age, 0.22 + i * 0.08, 0.65 + i * 0.085);
        gate.visible = open * (1 - close) > 0.01;
        if (!gate.visible) return;
        gate.position.copy(socket).lerp(contact, fractions[i]);
        gate.quaternion.setFromUnitVectors(normal, gateNormal);
        disk.rotation.z = Math.PI / 8 + (i % 2 ? -1 : 1) * (1.08 * (1 - open) + close * 0.7 + flash * 0.17);
        const radius = (0.72 + i * 0.24) * open * (1 - close);
        gate.scale.set(radius * (1 + flash * 0.15), radius * (1 + flash * 0.15), 0.89);
        for (const jaw of jaws) jaw.position.x = 0.16 + 0.32 * (1 - open) + 0.16 * flash;
        light.color.setHex(charge > 0.70 ? 0xedbfff : 0xc899eb).lerp(flashColor, flash);
        const peel = cross < 0 ? 0 : 1 - smooth(cross, 0.022, 0.24);
        showRing(ripple, 0.96 + 0.66 * smooth(cross, 0, 0.26), peel);
        if (cross < 0 || cross > 0.31) return;
        const scatter = 1 - smooth(cross, 0.025, 0.31);
        for (let j = 0; j < 8; j++) {
          const angle = j * tau / 8 + i * 0.77;
          point.set(Math.cos(angle), Math.sin(angle), 0)
            .applyQuaternion(gate.quaternion)
            .multiplyScalar(radius * 0.62 + cross * (2 + j % 3))
            .add(gate.position)
            .addScaledVector(aim, cross * 2.9);
          bar(point, point.clone().addScaledVector(aim, scatter * 0.42), j % 3 ? 0xffd48b : 0xcf99ed, scatter * 0.070);
        }
      });

      point.copy(staff).addScaledVector(toward, 0.25);
      shine(chargeHalo, point, 3.4 + 1.55 * charge, 3.4 + 1.55 * charge, 0.74 * charge);
      if (charge > 0.025) {
        dot("shard", 0xe9acf9, staff, 0.53 * charge, 0.69 * charge, 0.47 * charge, t, t * 4, 0);
        point.copy(staff).addScaledVector(toward, 0.16);
        dot("shard", 0xffedd0, point, 0.28 * charge, 0.48 * charge, 0.25 * charge, t, t * 4, 0);
        for (let i = 0; i < 12; i++) {
          const angle = i * tau / 12 + t * (5.7 + i % 3);
          const radius = (0.40 + (1 - charge) * 0.66) * (0.82 + (i % 4) * 0.13);
          point.copy(staff).addScaledVector(side, radius * Math.sin(angle));
          point.addScaledVector(up, radius * Math.cos(angle));
          point.addScaledVector(aim, 0.30 + 0.13 * (i % 3));
          const streak = point.clone().lerp(staff, 0.35).addScaledVector(side, Math.cos(angle) * 0.12);
          bar(point, streak, i % 3 === 0 ? 0xffd998 : 0xc095df, 0.059 * charge);
        }
        for (let i = 0; i < 14; i++) {
          const angle = i * 2.39996;
          const rise = (t * (1.66 + (i % 4) * 0.36) + i * 0.37) % 1;
          const radius = 0.75 + (i % 3) * 0.24 + 0.16 * charge;
          point.set(origin.x + Math.cos(angle) * radius, 0.31 + rise * 2.14, origin.z + Math.sin(angle) * radius);
          const tip = point.clone().addScaledVector(up, (0.09 + 0.44 * charge) * (1 - rise));
          bar(point, tip, i % 3 ? 0xdb9be3 : 0xffbf79, (0.033 + i % 3 * 0.010) * etched);
        }
      }

      shotLight.position.copy(pointOnShot(Math.max(0, progress - 0.06)));
      shotLight.color.setHex(age < 0 && progress === 0 ? 0xe79fff : 0xffc780);
      shotLight.intensity = 27 * smooth(progress, 0, 0.12) * (1 - smooth(age, 0, 0.18)) + charge * 11.6;
      impactLight.position.copy(contact).addScaledVector(toward, 0.43);
      impactLight.intensity = 51 * bloom + 12 * ember;
      pointOnShot(progress).addScaledVector(toward, 0.34);
      shine(boltHalo, point, 3.8 + 1.2 * progress, 2.2 + 1.05 * progress, smooth(progress, 0, 0.15) * (1 - smooth(age, 0.02, 0.13)) * 0.91);
      const trail = 1 - smooth(age, 0.045, 0.36);
      const tail = Math.max(0, progress - T.MathUtils.lerp(0.27, 0.49, progress) * trail);
      const beamWidth = (0.54 + 0.46 * progress) * (0.35 + 0.65 * trail);
      for (const { mesh, width, depth } of ribbons) {
        mesh.visible = progress - tail > 0.008;
        if (!mesh.visible) continue;
        const position = mesh.geometry.attributes.position;
        for (let i = 0; i <= beamSections; i++) {
          const p = i / beamSections;
          const f = T.MathUtils.lerp(tail, progress, p);
          pointOnShot(f).addScaledVector(toward, depth);
          const taper = Math.min(1, 0.05 + p * 2.4, 0.26 + (1 - p) * 10);
          const ripple = 0.94 + 0.09 * Math.sin(f * 34 - t * 32) + 0.05 * Math.sin(f * 76 - t * 52);
          const spread = width * beamWidth * taper * ripple * (0.61 + f * 0.62);
          position.setXYZ(i * 2, point.x - side.x * spread, point.y - side.y * spread, point.z - side.z * spread);
          position.setXYZ(i * 2 + 1, point.x + side.x * spread, point.y + side.y * spread, point.z + side.z * spread);
        }
        position.needsUpdate = true;
      }

      if (progress > 0 && age < 0) {
        pointOnShot(progress);
        dot("shard", 0xffc983, point, 0.77 + progress * 0.24, 0.41 + progress * 0.28, 0.46);
        point.addScaledVector(toward, 0.12);
        dot("shard", 0xfff9db, point, 0.47 + progress * 0.18, 0.27 + progress * 0.18, 0.33);
        for (let i = 0; i < 9; i++) {
          const f = progress - 0.029 * (i + 1);
          if (f < 0) continue;
          const angle = f * 22 - t * 17 + i * 1.7;
          pointOnShot(f).addScaledVector(side, Math.cos(angle) * (0.21 + i * 0.03))
            .addScaledVector(up, Math.sin(angle) * (0.21 + i * 0.03));
          bar(point, point.clone().addScaledVector(aim, 0.33), i % 2 ? 0xd8a1f7 : 0xf1b265, 0.073 - i * 0.004);
        }
      }
      const afterglow = age < 0 ? 0 : 1 - smooth(age, 0.09, 0.41);
      burst.position.copy(contact).addScaledVector(toward, 0.24);
      burst.quaternion.copy(camera.quaternion);
      burst.rotateZ(-0.30 + age * 0.87);
      showRing(burst, 0.76 + 2.45 * smooth(age, 0, 0.32), afterglow);
      shockwave.position.set(destination.x, 0.32, destination.z);
      showRing(shockwave, 0.38 + 3.2 * smooth(age, 0, 0.53), age < 0 ? 0 : 1 - smooth(age, 0.14, 0.66));
      groundFire.position.set(destination.x, 0.36, destination.z);
      showRing(groundFire, 0.72 + 2.42 * smooth(age, 0.10, 0.65), ember);

      point.copy(contact).addScaledVector(toward, 0.54);
      shine(impactHalo, point, 7.6 + 2.3 * ember, 6.8 + 1.7 * ember, Math.min(1, bloom * 0.95 + ember * 0.43));
      point.addScaledVector(toward, 0.24);
      shine(flare, point, 12.5, 1.15 + 0.68 * bloom, bloom * 0.91);
      point.y += 1.25 * eruption;
      shine(plumeHalo, point, 4.7, 8.8, 0.74 * eruption);
      dust.forEach((cloud, i) => {
        const smoke = age - 0.08 - i * 0.023;
        const spread = 0.31 + smoke * (1.40 + i % 3 * 0.44);
        point.set(destination.x + Math.cos(i * 2.4) * spread, 0.42 + smoke * (1.39 + i % 2 * 0.53),
          destination.z + Math.sin(i * 2.4) * spread);
        shine(cloud, point, 1.8 + smoke * 1.8, 1.26 + smoke * 2.0,
          0.70 * smooth(smoke, 0.02, 0.23) * (1 - smooth(smoke, 0.38, 0.87)));
      });

      if (age < 0 || age > 0.97) return;
      const flash = 1 - smooth(age, 0.035, 0.175);
      const scatter = 1 - smooth(age, 0.26, 0.91);
      if (eruption > 0.02) {
        for (let i = 0; i < 9; i++) {
          const angle = i * 2.39996;
          const reach = 0.21 + (i % 4) * 0.22 + age;
          const height = (2.65 + (i % 4) * 0.47) * eruption;
          point.set(destination.x + Math.cos(angle) * reach, 0.38 + height * 0.48,
            destination.z + Math.sin(angle) * reach);
          const lean = (0.16 + (i % 3) * 0.19) * (0.82 + age);
          dot("flame", i % 2 ? 0xf7773a : 0xffb85f, point, eruption * 0.81, height, eruption * 0.71,
            Math.sin(angle) * lean, 0, Math.cos(angle) * lean);
          point.addScaledVector(toward, 0.20);
          point.y -= height * 0.16;
          dot("flame", i % 3 ? 0xffd58c : 0xfff8d7, point, eruption * 0.46, height * 0.63, eruption * 0.44,
            Math.sin(angle) * lean, 0, Math.cos(angle) * lean);
        }
      }
      if (flash > 0) {
        point.copy(contact).addScaledVector(toward, 0.14);
        dot("shard", 0xffe3a0, point, 2.22 * flash, 2.6 * flash, 0.77 * flash, 0, 0.25, -0.12);
        point.addScaledVector(toward, 0.31);
        dot("shard", 0xfff8d8, point, 1.39 * flash, 1.72 * flash, 0.4 * flash);
        for (let i = 0; i < 11; i++) {
          const angle = i * tau / 11 + 0.08;
          const reach = (1.84 + (i % 4) * 0.36) * flash;
          const ray = contact.clone().addScaledVector(side, Math.cos(angle) * reach)
            .addScaledVector(up, Math.sin(angle) * reach * 0.92);
          bar(point, ray, i % 2 ? 0xffe5a4 : 0xfb9d50, (0.09 + i % 3 * 0.035) * flash);
        }
      }
      for (let i = 0; i < 36; i++) {
        const angle = i * 2.39996;
        const speed = 2.2 + (i % 7) * 0.74;
        const spark = contact.clone().addScaledVector(aim, age * (1.3 + (i % 4) * 0.67))
          .addScaledVector(side, Math.cos(angle) * (0.22 + age * speed))
          .addScaledVector(up, (0.38 + Math.sin(angle)) * (0.26 + age * speed));
        spark.y = Math.max(0.34, spark.y - 3.3 * age * age);
        const tail = spark.clone().lerp(contact, scatter * (0.12 + i % 4 * 0.071));
        bar(spark, tail, i % 5 === 0 ? 0xcb86f6 : i % 3 ? 0xffca70 : 0xffedb8, (0.048 + i % 4 * 0.030) * scatter);
        if (ember > 0.05 && i % 3 === 0) {
          point.set(destination.x + Math.cos(angle) * (0.27 + age * 1.75), 0.41 + ember * (0.5 + i % 5 * 0.28),
            destination.z + Math.sin(angle) * (0.27 + age * 1.75));
          dot("flame", i % 2 ? 0xe7854a : 0xffc068, point, 0.48 * ember, (0.58 + i % 4 * 0.39) * ember, 0.42 * ember,
            0.15 * Math.sin(angle), 0, 0.3 * Math.cos(angle));
        }
      }
    },
  };
}
