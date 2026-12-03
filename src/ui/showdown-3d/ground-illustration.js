import * as T from "three";

// Pixel clusters follow each field's landmarks. Extruded caps supply world-space UVs,
// so footpaths stop at the cut banks and both banks share the same scale.
const grounds = {
  "boot-hill": { colors: ["#966f59","#b19270","#81604e","#c8a77f"], motif: "sand",
    routes: [[[-18,4],[-12,1],[-9,-2],[-7,-5],[-4,-7]], [[-18,-6],[-13,-4],[-9,-2]]] },
  "wizard-court": { colors: ["#435856","#586b62","#354952","#77847b"], motif: "slate", routes: [] },
  "raven-roost": { colors: ["#375849","#547158","#344e47","#83936b"], motif: "reeds",
    routes: [[[-20,5],[-14,3],[-9,2],[-5,0],[0,0],[6,0],[11,-3],[16,-6]]] },
  "bone-fence": { colors: ["#514957","#716475","#483e50","#95848c"], motif: "slabs",
    routes: [[[-17,8],[-11,6],[-7,3],[-2,1],[1,-2],[2,-5],[2,-8]]] },
  "imp-hollow": { colors: ["#775241","#997353","#584544","#bd8f64"], motif: "cinder",
    routes: [[[-16,-8],[-12,-5],[-9,-3],[-6,-1],[-2,0],[3,3],[6,7],[8,10]]] },
  "hexed-mile": { colors: ["#516063","#748074","#494b61","#969d8e"], motif: "heather",
    routes: [[[16,8],[12,6],[7,3],[1,1],[-5,-2],[-9,-4],[-15,-7]]] },
  "dragons-roost": { colors: ["#606d79","#86908d","#4e5968","#acb1a1"], motif: "scree",
    routes: [[[-17,7],[-13,4],[-8,1],[-4,-1],[1,-3],[6,-5],[10,-8]]] },
};

const width = 512, height = 320, pixels = 10;
const px = x => Math.round(width / 2 + x * pixels);
const py = z => Math.round(height / 2 + z * pixels);

export function illustratedGround(id, base) {
  if (!Object.hasOwn(grounds, id)) throw new Error("Missing Showdown ground illustration: " + id);
  const { colors, motif, routes } = grounds[id];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  let seed = base;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function stamp(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  stamp(0, 0, width, height, "#" + base.toString(16).padStart(6, "0"));
  // Broken contours link patches of the same soil without repeating square tiles.
  for (let i = 0; i < 96; i++) {
    let x = random() * width, y = random() * height;
    const color = colors[i % 2], count = 7 + Math.floor(random() * 17);
    for (let j = 0; j < count; j++) {
      const span = 3 + Math.floor(random() * 10);
      stamp(x, y, span, 2 + Math.floor(random() * 3), color);
      x += span - 2;
      y += Math.floor(random() * 6) - 2;
    }
  }
  for (const route of routes) {
    for (let s = 1; s < route.length; s++) {
      const [x, z] = route[s - 1], [endX, endZ] = route[s];
      const dx = endX - x, dz = endZ - z, length = Math.hypot(dx, dz);
      for (let d = 0; d < length; d += 0.43) {
        const a = x + dx * d / length, b = z + dz * d / length;
        if (motif === "sand" || motif === "cinder") {
          for (const side of [-0.40, 0.40]) {
            stamp(px(a - side * dz / length), py(b + side * dx / length), 4, 2, colors[2]);
            stamp(px(a - side * dz / length), py(b + side * dx / length) + 2, 3, 1, colors[1]);
          }
        } else {
          const offset = (random() - 0.5) * 0.9;
          const left = px(a - offset * dz / length), top = py(b + offset * dx / length);
          const span = 3 + Math.floor(random() * 6);
          stamp(left, top + 1, span, 3, colors[2]);
          stamp(left + 1, top, span - 1, 2, colors[1]);
        }
      }
    }
  }
  for (let i = 0; i < 640; i++) {
    const cx = random() * width, cy = random() * height;
    for (let j = 0; j < 2 + i % 4; j++) {
      const x = cx + random() * 13, y = cy + random() * 8;
      if (motif === "reeds" || motif === "heather") {
        stamp(x, y, 5, 1, colors[2]);
        stamp(x + 1, y - 2, 1, 3, colors[1]);
        stamp(x + 3, y - 1, 1, 2, colors[j === 2 ? 3 : 1]);
      } else if (motif === "slabs" || motif === "slate" || motif === "scree") {
        const span = 3 + Math.floor(random() * 6);
        stamp(x, y, span, 2, colors[2]);
        stamp(x + 1, y - 1, span - 2, 2, colors[j === 0 ? 3 : 1]);
      } else {
        stamp(x, y, 2 + Math.floor(random() * 4), 1, colors[2]);
        stamp(x + 1, y - 1, 2, 1, colors[j === 0 ? 3 : 1]);
      }
    }
  }
  if (motif === "scree") {
    // Three-toed impressions climb between the ribs and the egg clutch.
    for (const [x, z] of [[-2, 2], [-2.7, 0.8], [-1.5, -0.7], [-2, -2.2],
      [-0.6, -3.7], [0.2, -4.9], [1.6, -6]]) {
      const u = px(x), v = py(z);
      stamp(u, v, 5, 4, colors[2]);
      for (const toe of [-1, 0, 1]) {
        stamp(u + 2 + toe * 3, v - 2, 2, 3, colors[2]);
        stamp(u + 2 + toe * 4, v - 4, 1, 2, colors[2]);
      }
      stamp(u + 1, v + 4, 4, 1, colors[1]);
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.NearestFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.repeat.set(pixels / width, pixels / height);
  map.offset.set(0.5, 0.5);
  return map;
}
