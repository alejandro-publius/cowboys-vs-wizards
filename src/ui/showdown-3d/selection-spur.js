import * as T from "three";
import { EFFECT_COLOR_ALPHA } from "./graphics/pixel-renderer.js";

const CENTER = 20;
const SIZE = CENTER * 2 + 1;
const INK = [83, 44, 37, 255];
const COPPER = [183, 110, 55, 255];
const BRASS = [244, 185, 91, 255];
const GLINT = [255, 227, 165, 255];

function spurTexture() {
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  const paint = (x, y, color) => pixels.set(color, ((y + CENTER) * SIZE + x + CENTER) * 4);
  for (let y = -CENTER; y <= CENTER; y++) {
    for (let x = -CENTER; x <= CENTER; x++) {
      const radius = Math.hypot(x, y);
      const toothAngle = Math.atan2(y, x) / (Math.PI / 4);
      const tooth = Math.max(0, 1 - Math.abs(toothAngle - Math.round(toothAngle)) / 0.27);
      const rim = 14.5 + 4.5 * tooth - radius;
      if (radius < 10.25 || rim < 0) continue;
      // A hollow spur wheel with eight stepped teeth and a warm, lit bevel.
      const bevel = x + y > 5 ? COPPER : GLINT;
      paint(x, y, radius < 11.2 || rim < 0.75 ? INK : rim < 1.9 ? bevel : BRASS);
    }
  }
  for (const [x, y] of [[-17, 11], [17, -11]]) {
    paint(x - 1, y, COPPER);
    paint(x + 1, y, COPPER);
    paint(x, y - 1, BRASS);
    paint(x, y + 1, BRASS);
    paint(x, y, GLINT);
  }
  const map = new T.DataTexture(pixels, SIZE, SIZE);
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

let shared;
export function makeSelectionSpur() {
  if (!shared) {
    const geometry = new T.PlaneGeometry(2.92, 2.08);
    const material = new T.MeshBasicMaterial({ map: spurTexture(), alphaTest: 0.5 });
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
        `#include <opaque_fragment>\ngl_FragColor.a = ${EFFECT_COLOR_ALPHA};`);
    };
    geometry.userData.showdownShared = material.userData.showdownShared = true;
    shared = { geometry, material };
  }
  const spur = new T.Mesh(shared.geometry, shared.material);
  spur.rotation.x = -Math.PI / 2;
  spur.position.set(0, 0.134, -0.07);
  spur.visible = false;
  return spur;
}
