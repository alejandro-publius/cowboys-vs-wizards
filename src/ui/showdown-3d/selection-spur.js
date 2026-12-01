import * as T from "three";
import { EFFECT_COLOR_ALPHA } from "./graphics/pixel-renderer.js";

const CENTER = 22;
const SIZE = CENTER * 2 + 1;
const INK = [60, 31, 31, 255];
const COPPER = [183, 97, 45, 255];
const BRASS = [255, 193, 89, 255];
const GLINT = [255, 235, 179, 255];

function spurTexture() {
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  const paint = (x, y, color) => pixels.set(color, ((y + CENTER) * SIZE + x + CENTER) * 4);
  for (let y = -CENTER; y <= CENTER; y++) {
    for (let x = -CENTER; x <= CENTER; x++) {
      const radius = Math.hypot(x, y);
      const angle = Math.atan2(y, x) / (Math.PI / 4);
      const spoke = Math.round(angle);
      const offset = Math.abs(angle - spoke);
      // Four broader points survive the board's pixel scale between the shorter diagonal teeth.
      const tooth = T.MathUtils.clamp((0.35 - offset) / 0.24, 0, 1);
      const reach = spoke % 2 === 0 ? 6.2 : 3.9;
      const rim = 15.25 + reach * tooth - radius;
      if (radius < 10.8 || rim < 0) continue;
      const bevel = x + y > 8 ? COPPER : GLINT;
      paint(x, y, radius < 11.75 || rim < 0.95 ? INK : rim < 2.8 ? bevel : BRASS);
    }
  }
  for (const [x, y] of [[-19, 11], [19, -11]]) {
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
    const geometry = new T.PlaneGeometry(3.18, 2.26);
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
