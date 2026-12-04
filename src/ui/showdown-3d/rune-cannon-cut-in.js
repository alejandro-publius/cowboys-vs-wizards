import { MathUtils } from "three";
import printRows from "../../../assets/cards/scroll-art.json" with {type: "json"};

const atlas = typeof __CVW_DIORAMA_ATLAS__ === "undefined" ? "" : __CVW_DIORAMA_ATLAS__;
const atlasGrid = 6;
const wizard = printRows.flat().indexOf("wizard-wizard");
const seam = [
  [0.72, 0], [0.97, 0.13], [0.85, 0.21], [1.03, 0.34], [0.94, 0.42],
  [1.13, 0.54], [1.02, 0.60], [1.20, 0.73], [1.10, 0.80], [1.22, 0.94], [1.15, 1],
];
let portrait;

function drawSigil(context, x, y, radius, elapsed) {
  context.save();
  context.translate(x, y);
  context.rotate(elapsed * 0.00046);
  context.strokeStyle = "#ebb17a66";
  context.lineWidth = 1;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.moveTo(radius * 0.84, 0);
  context.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
  context.stroke();
  for (let index = 0; index < 12; index++) {
    context.rotate(Math.PI / 6);
    context.beginPath();
    context.moveTo(radius * 0.87, 0);
    context.lineTo(radius * 0.92, -radius * 0.034);
    context.lineTo(radius * 0.97, 0);
    context.lineTo(radius * 0.92, radius * 0.034);
    context.closePath();
    context.stroke();
  }
  context.restore();
}

function drawPortrait(context, width, height, span, reveal, elapsed) {
  const cellWidth = portrait.naturalWidth / atlasGrid;
  const cellHeight = portrait.naturalHeight / atlasGrid;
  const size = Math.min(height * 1.48, span * 2.05) * (1 + elapsed * 0.00009);
  const right = width + size * 0.18 + (1 - reveal) * span * 0.36;
  const top = Math.max(0, (height - size) / 2) - size * 0.041;
  context.save();
  context.translate(right, top);
  context.scale(-1, 1);
  context.imageSmoothingEnabled = false;
  context.drawImage(portrait, (wizard % atlasGrid) * cellWidth, Math.floor(wizard / atlasGrid) * cellHeight,
    cellWidth, cellHeight, 0, 0, size, size);
  context.restore();
}

export function createRuneCannonCutIn(host) {
  const layer = document.createElement("canvas");
  layer.className = "sd-cannon-cut-in";
  layer.setAttribute("aria-hidden", "true");
  layer.hidden = true;
  host.append(layer);
  const context = layer.getContext("2d");
  if (!portrait && atlas) {
    portrait = new Image();
    portrait.src = "data:image/webp;base64," + atlas;
  }

  const clear = () => { layer.hidden = true; };
  function frame(elapsed, launch, width, height) {
    const opening = MathUtils.smoothstep(elapsed, launch - 825, launch - 632);
    const closing = MathUtils.smoothstep(elapsed, launch - 290, launch - 65);
    const reveal = opening * (1 - closing);
    if (reveal <= 0.01 || !width || !height || !context || !portrait?.naturalWidth) {
      clear();
      return;
    }

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (layer.width !== pixelWidth || layer.height !== pixelHeight) {
      layer.width = pixelWidth;
      layer.height = pixelHeight;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const span = Math.min(width * 0.43, height * 0.93);
    const points = seam.map(([x, y], index) => [
      width - span * x * reveal + Math.sin(index * 5 + elapsed / 48) * span * 0.016 * reveal,
      height * y,
    ]);
    const edge = new Path2D();
    edge.moveTo(...points[0]);
    for (const point of points.slice(1)) edge.lineTo(...point);
    const panel = new Path2D(edge);
    panel.lineTo(width, height);
    panel.lineTo(width, 0);
    panel.closePath();

    context.save();
    context.clip(panel);
    const backdrop = context.createRadialGradient(width - span * 0.45, height * 0.46, 0,
      width - span * 0.45, height * 0.46, Math.max(span, height * 0.53));
    backdrop.addColorStop(0, "#8d4db9");
    backdrop.addColorStop(0.62, "#391b59");
    backdrop.addColorStop(1, "#130c28");
    context.fillStyle = backdrop;
    context.fillRect(width - span * 1.24, 0, span * 1.24, height);
    drawSigil(context, width - span * 0.44, height * 0.55, Math.min(span * 0.64, height * 0.44), elapsed);
    drawPortrait(context, width, height, span, reveal, elapsed);
    context.restore();

    const forks = new Path2D(edge);
    for (const index of [2, 5, 8]) {
      const [x, y] = points[index];
      const branch = span * reveal * (0.11 + 0.055 * Math.sin(elapsed / 31 + index));
      forks.moveTo(x, y);
      forks.lineTo(x - branch * 0.56, y - height * 0.032);
      forks.lineTo(x - branch, y - height * 0.027);
      forks.lineTo(x - branch * 1.43, y - height * 0.08);
    }
    const glow = 0.42 + 0.34 * (1 - reveal) + 0.14 * Math.sin(elapsed / 27);
    context.lineJoin = "bevel";
    context.strokeStyle = "#8c40ef";
    context.globalAlpha = glow * 0.53;
    context.lineWidth = Math.max(10, span * 0.048);
    context.stroke(forks);
    context.globalAlpha = glow;
    context.strokeStyle = "#c788ff";
    context.lineWidth = Math.max(4, span * 0.018);
    context.stroke(forks);
    context.globalAlpha = Math.min(1, reveal * 2.8);
    context.strokeStyle = "#ffe7bd";
    context.lineWidth = Math.max(1.2, span * 0.0065);
    context.stroke(forks);

    for (const [index, [x, y]] of points.slice(1, -1).entries()) {
      const age = (elapsed / 185 + index * 0.37) % 1;
      const drift = span * reveal * age;
      context.globalAlpha = Math.sin(age * Math.PI) * reveal * 0.77;
      context.beginPath();
      context.moveTo(x - drift * 0.18, y - drift * 0.13);
      context.lineTo(x - drift * 0.18 - span * 0.025, y - drift * 0.13 + span * 0.006);
      context.stroke();
    }
    context.globalAlpha = 1;
    layer.hidden = false;
  }
  return { frame, clear };
}
