import * as T from "three";

const ease = T.MathUtils.smoothstep;

export function smokeTexture() {
  const size = 48;
  const bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size * 2 - 1, v = (y + 0.5) / size * 2 - 1;
    const body = 1 - Math.min(
      Math.hypot(u * 1.23, v * 1.09),
      Math.hypot((u - 0.36) * 1.58, (v + 0.15) * 1.58),
      Math.hypot((u + 0.37) * 1.62, (v - 0.19) * 1.67),
    );
    const grain = Math.sin(u * 21 + Math.sin(v * 37)) * Math.cos(v * 19 - u * 12);
    const alpha = ease(body + grain * 0.09, 0.12, 0.72) * (1 - ease(Math.hypot(u, v), 0.61, 0.98));
    bytes.set([255, 255, 255, Math.round(241 * alpha)], (y * size + x) * 4);
  }
  const texture = new T.DataTexture(bytes, size, size);
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
