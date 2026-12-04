// One low-resolution print keeps the rim, moon and diffraction on the same pixel grid.
const WIDTH = 156;
const HEIGHT = 218;
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SPECTRUM = [
  [115, 91, 251], [79, 174, 255], [64, 244, 247], [35, 255, 158],
  [171, 255, 69], [255, 242, 93], [255, 164, 71], [255, 101, 160], [213, 124, 253],
];
const EDGE_GLINTS = [[5, 44], [5, 166], [47, 4], [104, 213], [150, 66], [150, 171]];
const SKY_GLINTS = [[20, 36], [21, 126], [37, 146], [121, 50], [138, 76], [130, 135]];
const clamp = (value) => Math.max(0, Math.min(1, value));
const mix = (a, b, amount) => a + (b - a) * amount;

let restingPrint;

function diffraction(u, v, shift, bend) {
  return (u - .5) * .94 + (v - .5) * .68 + .16 * Math.sin(v * 8.2 + bend) - shift;
}

function paintGlints(context, points, shift, bend, exposure) {
  for (const [x, y] of points) {
    const ridge = diffraction(x / WIDTH, y / HEIGHT, shift, bend);
    const light = clamp(1 - Math.abs(ridge) * 5) * exposure;
    if (light < .20) continue;
    const reach = light > .64 ? 3 : 2;
    context.globalAlpha = light;
    context.fillStyle = "#ceebff";
    context.fillRect(x - reach, y, reach * 2 + 1, 1);
    context.fillRect(x, y - reach, 1, reach * 2 + 1);
    context.fillStyle = "#fffde4";
    context.fillRect(x, y, 1, 1);
  }
  context.globalAlpha = 1;
}

function paintPrint(context, pixels, aimX, aimY, exposure) {
  const {data} = pixels;
  const shift = (aimX - .5) * .74 - (aimY - .5) * .49;
  const bend = (aimX - aimY) * 2.7;
  const colorShift = aimX * .69 + aimY * .54;
  data.fill(0);
  for (let y = 0; y < HEIGHT; y++) {
    const v = y / (HEIGHT - 1);
    const sky = v > .121 && v < .728;
    for (let x = 0; x < WIDTH; x++) {
      const edgeX = Math.min(x, WIDTH - 1 - x);
      const edgeY = Math.min(y, HEIGHT - 1 - y);
      const depth = Math.min(edgeX, edgeY);
      const rim = depth < 3 && edgeX + edgeY >= 3;
      if (!rim && (!sky || edgeX < 5)) continue;

      const u = x / (WIDTH - 1);
      const offset = 4 * (y * WIDTH + x);
      const hash = Math.imul(x + 19, 0x45d9f3b) ^ Math.imul(y + 31, 0x119de1f3);
      const grain = ((hash ^ (hash >>> 16)) & 255) / 255;
      const threshold = (DITHER[(y & 3) * 4 + (x & 3)] + grain) / 16;
      const ridge = diffraction(u, v, shift, bend);
      const strongBand = clamp(1 - Math.abs(ridge) * 3.5);
      const echoBand = clamp(1 - Math.abs(ridge + .43) * 5.9) * .70;
      const patch = .50 + .50 * Math.sin(u * 7.4 - v * 11.1 + bend) ** 2;
      const light = Math.max(strongBand, echoBand) * patch;
      const phase = ridge * 1.45 + (u - v) * .31 + colorShift + grain * .06;
      const color = SPECTRUM[Math.floor((phase - Math.floor(phase)) * SPECTRUM.length)];

      if (rim) {
        const silver = (depth === 1 ? 212 : 149) + 52 * grain;
        const shine = clamp(light * 1.75 - .17) * exposure;
        data[offset] = mix(silver, color[0], shine);
        data[offset + 1] = mix(silver + 5, color[1], shine);
        data[offset + 2] = mix(silver + 18, color[2], shine);
        data[offset + 3] = 255;
      } else {
        // A crescent in the foil stock shows through the clear space beside the Wraith's hat.
        const moon = (x - 46) ** 2 + (y - 58) ** 2 < 21 ** 2
          && (x - 55) ** 2 + (y - 52) ** 2 > 18 ** 2;
        const scatteredStar = grain > .996;
        const coverage = light * exposure;
        if (moon) {
          const shade = 192 + 27 * grain;
          const tint = threshold < coverage ? .20 + coverage * .54 : .05;
          data[offset] = mix(shade, color[0], tint);
          data[offset + 1] = mix(shade - 5, color[1], tint);
          data[offset + 2] = mix(shade + 27, color[2], tint);
          data[offset + 3] = 255;
        } else if (threshold < coverage && coverage > .11) {
          data[offset] = color[0];
          data[offset + 1] = color[1];
          data[offset + 2] = color[2];
          data[offset + 3] = 55 + 190 * coverage;
        } else if (scatteredStar) {
          data[offset] = 176;
          data[offset + 1] = 157;
          data[offset + 2] = 215;
          data[offset + 3] = 65 + 85 * grain;
        }
      }
    }
  }
  context.putImageData(pixels, 0, 0);
  paintGlints(context, SKY_GLINTS, shift, bend, exposure);
  paintGlints(context, EDGE_GLINTS, shift, bend, exposure);
}

export function mountCardFoil(face, frame) {
  const foil = document.createElement("canvas");
  foil.className = "card-foil";
  foil.width = WIDTH;
  foil.height = HEIGHT;
  const context = foil.getContext?.("2d");
  if (!context) return;
  if (!restingPrint) {
    paintPrint(context, context.createImageData(WIDTH, HEIGHT), .45, .45, .37);
    restingPrint = context.getImageData(0, 0, WIDTH, HEIGHT);
  } else context.putImageData(restingPrint, 0, 0);
  face.prepend(foil);
  if (!frame) return;

  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const forcedColors = matchMedia("(forced-colors: active)");
  let pending = 0;
  let pixels;
  let aimX;
  let aimY;
  frame.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || !motion.matches || forcedColors.matches) return;
    const {left, top, width, height} = frame.getBoundingClientRect();
    if (!width || !height) return;
    aimX = clamp((event.clientX - left) / width);
    aimY = clamp((event.clientY - top) / height);
    if (pending) return;
    pending = requestAnimationFrame(() => {
      pending = 0;
      pixels ??= context.createImageData(WIDTH, HEIGHT);
      paintPrint(context, pixels, aimX, aimY, 1);
      face.style.setProperty("--foil-x", aimX.toFixed(3));
      face.style.setProperty("--foil-y", aimY.toFixed(3));
      face.classList.add("is-catching-light");
    });
  });
  const reset = () => {
    cancelAnimationFrame(pending);
    pending = 0;
    if (!face.classList.contains("is-catching-light")) return;
    context.putImageData(restingPrint, 0, 0);
    face.style.removeProperty("--foil-x");
    face.style.removeProperty("--foil-y");
    face.classList.remove("is-catching-light");
  };
  frame.addEventListener("pointerleave", reset);
  frame.addEventListener("pointercancel", reset);
}
