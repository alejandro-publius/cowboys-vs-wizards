import * as T from "three";
import { EFFECT_COLOR_ALPHA } from "./graphics/pixel-renderer.js";

// Golden Ward on one troop tile: a thin gold floor ring traces outward, a see-through honeycomb dome rises
// around the miniature, and when the ward stops a hit the struck cells flare before the shell folds back
// into its ring. Only cell outlines are drawn, so the troop and its orbs stay readable through the shell.
const smooth = T.MathUtils.smoothstep;
const tau = Math.PI * 2;
const SIZE = new T.Vector3(1.5, 2.3, 1.12); // dome radii over one troop tile: across, height, deep
const FLOOR = 0.275; // a pawn's tile top in world space (pawn y 0.14 + tile 0.125)
const MIDDLE_Z = -0.1; // the miniature stands a little behind the tile center
const QUIET_RING = 0.64; // the protected troop's quiet mark is the floor ring at this size, inside its tile
const PAWN_Y = 0.14; // scene.js makePawn
const ROWS = [[9, 12], [25, 11], [41, 9], [57, 7], [73, 4]]; // [elevation in degrees, cells], bottom row first
const STEP = (16 * Math.PI) / 180;
const up = new T.Vector3(0, 1, 0);
// The strokes write no depth (the troop stays readable and unoutlined behind them), so they draw after the
// opaque board: otherwise ground drawn later in the front-to-back sort would paint over them.
const AFTER_BOARD = 1;

function material(color) {
  const paint = new T.MeshBasicMaterial({ color, side: T.DoubleSide, depthWrite: false });
  paint.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
      `#include <opaque_fragment>\ngl_FragColor.a = ${EFFECT_COLOR_ALPHA};`);
  };
  return paint;
}

const onDome = (theta, phi) =>
  new T.Vector3(Math.cos(phi) * Math.cos(theta), Math.sin(phi), Math.cos(phi) * Math.sin(theta)).multiply(SIZE);

// A flat stroke from a to b, lying across `normal`.
function ribbon(out, a, b, width, normal) {
  const side = new T.Vector3().crossVectors(normal, b.clone().sub(a)).normalize().multiplyScalar(width / 2);
  const corners = [a.clone().sub(side), a.clone().add(side), b.clone().add(side), b.clone().sub(side)];
  for (const k of [0, 1, 2, 0, 2, 3]) out.push(corners[k].x, corners[k].y, corners[k].z);
}

// Pointy-topped hexagons in rows around the dome, plus one cap cell.
function cells() {
  const list = [];
  const tall = (STEP / 1.5) * 0.86;
  ROWS.forEach(([degrees, count], row) => {
    const phi = (degrees * Math.PI) / 180;
    const wide = ((tau * Math.cos(phi)) / count / Math.sqrt(3)) * 0.86;
    for (let i = 0; i < count; i++) {
      const theta = ((i + (row % 2) * 0.5) * tau) / count;
      const corners = Array.from({ length: 6 }, (_, k) => {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        return onDome(theta + (wide * Math.cos(a)) / Math.cos(phi), phi + tall * Math.sin(a));
      });
      list.push({ theta, phi, row, corners });
    }
  });
  const cap = tall * 0.8;
  list.push({ theta: 0, phi: Math.PI / 2, row: ROWS.length, corners: Array.from({ length: 6 }, (_, k) =>
    new T.Vector3(Math.sin(cap) * Math.cos((k * tau) / 6), Math.cos(cap), Math.sin(cap) * Math.sin((k * tau) / 6)).multiply(SIZE)) });
  return list;
}

// Built once and shared: the outlines (bottom row first, so a draw range raises the dome row by row),
// the filled cells a blow lights (centered on +x, turned toward the attacker) and the floor ring.
const DOME = [], FLARE = [], RING = [];
for (const { corners, theta, row, phi } of cells()) {
  for (let k = 0; k < 6; k++) {
    const a = corners[k], b = corners[(k + 1) % 6];
    ribbon(DOME, a, b, 0.052, a.clone().add(b).divide(SIZE).normalize());
  }
  if (row < 3 && Math.cos(theta) > 0.75) {
    const middle = onDome(theta, phi);
    for (let k = 0; k < 6; k++) for (const p of [middle, corners[k], corners[(k + 1) % 6]]) FLARE.push(p.x, p.y, p.z);
  }
}
const around = (j) => new T.Vector3(Math.cos((j * tau) / 64) * SIZE.x * 1.04, 0, Math.sin((j * tau) / 64) * SIZE.z * 1.04);
for (let i = 0; i < 64; i++) ribbon(RING, around(i), around(i + 1), 0.07, up);
const buffers = Object.fromEntries(Object.entries({ dome: DOME, flare: FLARE, ring: RING })
  .map(([name, list]) => [name, new T.Float32BufferAttribute(list, 3)]));
const traced = (geometry, fraction, count) =>
  geometry.setDrawRange(0, 6 * Math.floor((count / 6) * T.MathUtils.clamp(fraction, 0, 1)));

let quiet;
// A warded troop's mark between beats, shown from its pawn's state: the floor ring settled to QUIET_RING.
export function makeQuietRing() {
  if (!quiet) {
    quiet = { geometry: new T.BufferGeometry(), paint: material(0xffdc7a) };
    quiet.geometry.setAttribute("position", buffers.ring);
    quiet.geometry.userData.showdownShared = quiet.paint.userData.showdownShared = true;
  }
  const ring = new T.Mesh(quiet.geometry, quiet.paint);
  ring.scale.setScalar(QUIET_RING);
  ring.position.set(0, FLOOR - PAWN_Y, MIDDLE_Z);
  ring.renderOrder = AFTER_BOARD;
  ring.visible = false;
  return ring;
}

export function createGoldWard(parent) {
  const paint = { dome: material(0xffcf5a), flare: material(0xfff4d0), ring: material(0xffdc7a) };
  const shells = [];
  function shell(lane, at) {
    if (!shells[lane]) {
      const group = new T.Group();
      const parts = { group };
      for (const name of ["dome", "flare", "ring"]) {
        const geometry = new T.BufferGeometry();
        geometry.setAttribute("position", buffers[name]); // each tile keeps its own draw range
        parts[name] = new T.Mesh(geometry, paint[name]);
        parts[name].frustumCulled = false;
        parts[name].renderOrder = AFTER_BOARD;
        group.add(parts[name]);
      }
      parent.add(group);
      shells[lane] = parts;
    }
    const s = shells[lane];
    s.group.visible = true;
    s.group.position.set(at.x, FLOOR, at.z + MIDDLE_Z);
    s.group.rotation.set(0, 0, 0);
    return s;
  }
  // ring: 0..1 traced around, size: ring scale, dome: 0..1 of the cells raised, fold: 0..1 flattened, flare: 0..1 lit.
  function pose(s, { ring = 1, size = 1, dome = 1, fold = 0, flare = 0 }) {
    s.ring.visible = ring > 0.01;
    s.ring.scale.setScalar(size);
    traced(s.ring.geometry, ring, buffers.ring.count);
    s.dome.visible = dome > 0.01 && fold < 0.97;
    traced(s.dome.geometry, dome, buffers.dome.count);
    s.dome.scale.set(1 + 0.08 * fold, Math.max(0.02, (0.6 + 0.4 * dome) * (1 - fold)), 1 + 0.08 * fold);
    s.flare.visible = flare > 0.02 && s.dome.visible;
    s.flare.scale.copy(s.dome.scale).multiplyScalar(1.01);
    paint.dome.color.setHex(flare > 0.5 ? 0xfff0b8 : 0xffcf5a);
  }
  return {
    clear() {
      for (const s of shells) if (s) s.group.visible = false;
    },
    // The cast, `time` seconds into a beat of `length` seconds; every recipient rises on the same beat.
    cast(lane, at, time, length) {
      const settle = smooth(time, length - 0.42, length - 0.06);
      pose(shell(lane, at), {
        ring: smooth(time, 0.04, 0.4),
        size: T.MathUtils.lerp(0.4 + 0.6 * smooth(time, 0.04, 0.4), QUIET_RING, settle),
        dome: smooth(time, 0.24, 0.84),
        fold: settle,
      });
    },
    // A prevented hit, `age` seconds after contact; `from` is where the blow came from.
    absorb(lane, at, from, age) {
      if (age < -0.06) return;
      const s = shell(lane, at);
      s.group.rotation.y = Math.atan2(-(from.z - at.z), from.x - at.x);
      pose(s, {
        ring: 1 - smooth(age, 0.34, 0.5),
        dome: smooth(age, -0.06, 0),
        fold: smooth(age, 0.16, 0.36),
        flare: 1 - smooth(age, 0.1, 0.24),
      });
    },
    // An unused ward fading at its caster's next turn: the quiet ring un-traces.
    fade(lane, at, age) {
      if (age < 0) return;
      pose(shell(lane, at), { ring: 1 - smooth(age, 0, 0.36), size: QUIET_RING, dome: 0 });
    },
  };
}
