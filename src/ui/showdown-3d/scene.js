import * as T from "three";
import { BOARD_SIZE, TRAP_SLOTS } from "../../game/showdown/rules.js";
import { cardOf, typeOf } from "../../game/showdown/cards.js";
import { PixelRenderer } from "./graphics/pixel-renderer.js";
import { disposeBoard, makeBoard, muteBoard } from "./board.js";
import { battlefield } from "./battlefields.js";
import { orbChangesAtContact, presentationBeats } from "./event-positions.js";
import { replayIntro, showdownPace } from "./pace.js";
import { createCombatEffects } from "./combat-effects.js";
import { runeCannonShot } from "./rune-cannon.js";
import { bootTrickShot } from "./boot-trick.js";
import { scorpionStingShot } from "./scorpion-sting.js";
import { canteenShootoutShot } from "./canteen-shootout.js";
import { buffaloStampedeShot } from "./buffalo-stampede.js";
import { dryBonesShot } from "./dry-bones.js";
import { greenPixelCageShot } from "./green-pixel-cage.js";
import { lastCallShot } from "./last-call.js";
import { twinDrawShot } from "./twin-draw.js";
import { deadeyeShot } from "./deadeye.js";
import { gatlingSweepShot } from "./gatling-sweep.js";
import { powderBlastShot } from "./powder-blast.js";
import { lassoShot } from "./lasso.js";
import { bearTrapShot } from "./trap-effects.js";
import { shadowSkullShot } from "./wraith-attack.js";
import { moveForBattleBeat } from "./attack-gallery-data.js";
import { attackSprite } from "./attack-gallery.js";
import { createCombatAudio } from "./combat-audio.js";
import { mountBattlefieldMusic } from "./battlefield-music.js";
import lastCallAudio from "../../../assets/audio/last-call.mp3";
import runeCannonAudio from "../../../assets/audio/rune-cannon.mp3";
import bootTrickAudio from "../../../assets/audio/boot-trick.mp3";
import scorpionStingAudio from "../../../assets/audio/scorpion-sting.mp3";
import canteenShootoutAudio from "../../../assets/audio/canteen-shootout.mp3";
import buffaloStampedeAudio from "../../../assets/audio/buffalo-stampede.mp3";
import dryBonesAudio from "../../../assets/audio/dry-bones.mp3";
import greenPixelCageAudio from "../../../assets/audio/green-pixel-cage.mp3";
import twinDrawAudio from "../../../assets/audio/twin-draw.mp3";
import deadeyeAudio from "../../../assets/audio/deadeye.mp3";
import gatlingSweepAudio from "../../../assets/audio/gatling-sweep.mp3";
import powderBlastAudio from "../../../assets/audio/powder-blast.mp3";
import lassoAudio from "../../../assets/audio/lasso.mp3";
import bearTrapAudio from "../../../assets/audio/bear-trap.mp3";
import shadowSkullAudio from "../../../assets/audio/shadow-skull.mp3";
import { locationBadge, locationTag, createLocationMist, tintLocation } from "./location-effects.js";
import { makeBases } from "./bases.js";
import { makeBoardCardModel, makeCardModel } from "./card-models.js";
import { bindTableUI, cardArtwork, paintedFace } from "./table-ui.js";
import { tableCamera } from "./table-camera.js";
import { createTableTransfers } from "./table-transfers.js";
import { dressTable } from "./table-dressing.js";
import { makeEmbers, makeFaeries } from "./embers.js";
import { makeQuietRing } from "./gold-ward.js";
import { makeSelectionSpur } from "./selection-spur.js";
import { mountCharacterBook } from "./character-book.js";
import { mountGallery as mountCardGallery } from "./gallery.js";
export { bookPractice } from "../../match/showdown-book-practice.js";
export { mountCampOutpost } from "./camp-outpost.js";
export { mountPlayFlow } from "./play-flow.js";
export { paintCardFaces, cardArtwork } from "./table-ui.js";
import { COLORS, SIDES, zone } from "./layout.js";

const FACEDOWN = 0x2a213b;
const BOOT_HILL_LIGHT = { hemi: [0xffefd6, 0x796b8e, 2.28], sun: [0xffd2a4, 2.34], moon: [0x9397de, 0.83] };
const BOOT_HILL_FOCUS = [0, 0.62, 1.3];
const GALLERY_FOCUS = [0, 1.05, -1.74];
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)");
const combatAudio = createCombatAudio({
  "last-call": lastCallAudio,
  "rune-cannon": runeCannonAudio,
  "boot-trick": bootTrickAudio,
  "scorpion-sting": scorpionStingAudio,
  "canteen-shootout": canteenShootoutAudio,
  "buffalo-stampede": buffaloStampedeAudio,
  "dry-bones": dryBonesAudio,
  "green-pixel-cage": greenPixelCageAudio,
  "twin-draw": twinDrawAudio, deadeye: deadeyeAudio, "gatling-sweep": gatlingSweepAudio,
  "powder-blast": powderBlastAudio, lasso: lassoAudio, "bear-trap": bearTrapAudio,
  "shadow-skull": shadowSkullAudio,
});

function soundToggle() {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "sd-combat-sound";
  button.textContent = "Sound";
  button.setAttribute("aria-label", "Combat sound");
  return combatAudio.bindToggle(button);
}

function makeRideGuide() {
  const pixels = [
    "............##..........",
    "............#h#.........",
    "............#hh#........",
    "............#hgh#.......",
    "............#hgggh#.....",
    "............#hggggh#....",
    "#############hgggggh#...",
    "#hhhhhhhhhhhgggggggghh#.",
    "#gggggggggggggggggggggh#",
    "#gggggggggggmmmmmmmmmgh#",
    "#bbbbbbbbbbbmmmmmmmmmg#.",
    "#############bmmmmmb#...",
    "............#mmmbbb#....",
    "............#mbbbb#.....",
    "............#mbb#.......",
    "............#mb#........",
    "............#b#.........",
    "............##..........",
  ];
  const palette = { "#": "#21131a", h: "#fff0bf", g: "#ffc55d", m: "#db923d", b: "#99592d" };
  const arrow = document.createElement("canvas");
  arrow.width = pixels[0].length;
  arrow.height = pixels.length;
  const ink = arrow.getContext("2d");
  if (!ink) return null;
  for (const [y, row] of pixels.entries()) {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === ".") continue;
      ink.fillStyle = palette[row[x]];
      ink.fillRect(x, y, 1, 1);
    }
  }
  return arrow;
}

const solid = (color) => new T.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true });
const flat = (color) => new T.MeshBasicMaterial({ color });
const meshes = {
  box: new T.BoxGeometry(1, 1, 1),
  gem: new T.OctahedronGeometry(0.5),
  ring: new T.TorusGeometry(0.5, 0.037, 5, 22),
};
function mesh(parent, geometry, material, position, scale) {
  const node = new T.Mesh(meshes[geometry], material);
  node.position.set(...position);
  node.scale.set(...scale);
  parent.add(node);
  return node;
}

function cardPiece(parent, color, scale = 1) {
  mesh(parent, "box", solid(color), [0, 0.055, 0], [1.1 * scale, 0.105, 1.28 * scale]);
  mesh(parent, "box", solid(FACEDOWN), [0, 0.116, 0], [0.94 * scale, 0.018, 1.12 * scale]);
  const mark = mesh(parent, "box", solid(color), [0, 0.133, 0], [0.17, 0.012, 0.17]);
  mark.rotation.y = Math.PI / 4;
}

function pawn(side, id) {
  const group = new T.Group();
  const { tile, line, dark, orb } = COLORS[side];
  mesh(group, "box", solid(dark), [0, 0.052, 0], [2.8, 0.105, 1.87]);
  const tileMaterial = solid(tile);
  const tileColor = tileMaterial.color.clone();
  const availableColor = new T.Color(side === "cowboy" ? 0xffdc98 : 0xd9c6f4);
  mesh(group, "box", tileMaterial, [0, 0.112, 0], [2.61, 0.025, 1.7]);
  const { model: miniature, rig } = makeBoardCardModel(id);
  const restScale = miniature.scale.x;
  miniature.position.set(0, 0.146, -0.07);
  group.add(miniature);
  const gear = new T.Group();
  group.add(gear);
  const embers = makeEmbers(group, side, id);
  embers?.(0);
  let equipped = "";
  const pips = new T.Group();
  pips.position.set(0, 0.21, 0.76);
  group.add(pips);
  const pipsMaterial = flat(orb);
  const bonus = locationBadge(group, cardOf(id).tag);
  const cover = new T.Group(),
    left = side === "cowboy";
  cover.position.set(left ? 1.11 : -1.11, 0.12, 0.043);
  group.add(cover);
  if (left) {
    mesh(cover, "box", solid(0x775044), [0, 0.16, 0], [0.28, 0.31, 1.18]);
    for (const z of [-0.38, 0.38]) {
      const wood = mesh(cover, "box", solid(0xb0805b), [0.015, 0.35, z], [0.14, 0.57, 0.23]);
      wood.rotation.z = z * 0.67;
    }
  } else {
    const slab = mesh(cover, "box", solid(0x8a8299), [0, 0.27, 0], [0.24, 0.65, 0.93]);
    slab.rotation.z = 0.21;
  }
  const stun = mesh(group, "ring", flat(0xe4b57b), [0, 0.66, 0.14], [0.91, 0.91, 0.91]);
  stun.rotation.x = 0.85;
  stun.rotation.y = 0.12;
  const ward = makeQuietRing();
  group.add(ward);
  group.traverse((node) => {
    if (node.isMesh && !node.isInstancedMesh) node.castShadow = node.receiveShadow = true;
  });
  const spur = makeSelectionSpur();
  group.add(spur);
  const readyRing = mesh(group, "ring", flat(side === "cowboy" ? 0xffce7d : 0xa7ecdb), [0, 0.155, -0.06], [2.43, 1.55, 0.62]);
  readyRing.rotation.x = -Math.PI / 2;
  readyRing.visible = false;
  return {
    group,
    model: miniature,
    rig,
    embers,
    restScale,
    id,
    side,
    restY: 0.146,
    highlight(selected, available, ready) {
      spur.visible = selected;
      readyRing.visible = ready;
      tileMaterial.color.copy(tileColor).lerp(availableColor, available ? 0.30 : 0);
    },
    update(troop, fieldTag) {
      if (bonus) bonus.visible = fieldTag === cardOf(id).tag;
      this.restY = troop.cover ? 0.066 : 0.146;
      miniature.position.set(0, this.restY, -0.07);
      miniature.rotation.set(0, 0, 0);
      const rider = miniature.getObjectByName("rider");
      if (rider) {
        rider.visible = true;
        rider.rotation.set(0, 0, 0);
      }
      miniature.getObjectByName("draw-arm")?.rotation.set(0, 0, 0);
      miniature.getObjectByName("offhand-draw-arm")?.rotation.set(0, 0, 0);
      for (const side of [-1, 1]) {
        for (const front of [-1, 1]) {
          miniature.getObjectByName(`horse-leg-${front}-${side}`)?.rotation.set(0, 0, 0);
        }
      }
      if (typeOf(id) === "cowboy-covered-wagon")
        miniature.traverse(node => {
          if (node.name === "wagon-wheel") node.rotation.z = 0;
        });
      const skull = miniature.getObjectByName("skull");
      if (skull) {
        skull.position.set(0, 0, 0);
        skull.rotation.set(0, 0, 0);
      }
      miniature.getObjectByName("dagger-arm")?.rotation.set(0, 0, 0);
      miniature.getObjectByName("skeleton-lead-leg")?.rotation.set(0, 0, 0);
      miniature.getObjectByName("skeleton-rear-leg")?.rotation.set(0, 0, 0);
      const dynamite = miniature.getObjectByName("held-dynamite");
      if (dynamite) dynamite.visible = true;
      miniature.getObjectByName("dynamite-arm")?.rotation.set(0, 0, 0);
      miniature.getObjectByName("gatling-pivot")?.rotation.set(0, 0, 0);
      miniature.getObjectByName("gatling-barrels")?.rotation.set(0, 0, 0);
      miniature.getObjectByName("gatling-crank")?.rotation.set(0, 0, 0);
      miniature.getObjectByName("gatling-operator")?.rotation.set(0, 0, 0);
      miniature.scale.set(restScale, restScale * (troop.stunned ? 0.92 : troop.cover ? 0.9 : 1), restScale);
      if (rig) rig.pose({});
      miniature.visible = true;
      stun.visible = Boolean(troop.stunned);
      ward.visible = Boolean(troop.ward);
      while (pips.children.length > troop.health) pips.remove(pips.children.at(-1));
      while (pips.children.length < troop.health)
        mesh(pips, "gem", pipsMaterial, [0, 0, 0], [0.21, 0.21, 0.21]);
      pips.children.forEach((pip, i) => {
        pip.position.x = (i - (troop.health - 1) / 2) * 0.241;
      });
      cover.visible = troop.cover;
      if (troop.gear.join() !== equipped) {
        equipped = troop.gear.join();
        gear.clear();
        troop.gear.forEach((id, i) => {
          const object = makeCardModel(id, { width: 0.56, height: 0.53, depth: 0.47 });
          object.position.set((i % 2 ? -1 : 1) * 0.98, 0.135, 0.41 - Math.floor(i / 2) * 0.32);
          gear.add(object);
        });
      }
    },
  };
}

function build(host, canvas, screen, closeup = false) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const pipeline = new PixelRenderer(renderer);
  const scene = new T.Scene();
  scene.background = new T.Color(0x17243a);
  const camera = new T.OrthographicCamera(-20, 20, 10, -10, 0.1, 120);
  const hemi = new T.HemisphereLight(...BOOT_HILL_LIGHT.hemi);
  const sun = new T.DirectionalLight(...BOOT_HILL_LIGHT.sun);
  sun.position.set(-19, 20, 13);
  const moon = new T.DirectionalLight(...BOOT_HILL_LIGHT.moon);
  moon.position.set(24, 17, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 18, bottom: -18, near: 0.1, far: 60 });
  sun.shadow.normalBias = 0.045;
  sun.shadow.bias = -0.00025;
  scene.add(hemi, sun, moon);
  let board;
  let lighting = BOOT_HILL_LIGHT;
  const bases = makeBases(scene);
  const dressing = dressTable(scene);
  const faeries = makeFaeries(scene);
  pipeline.configure({ pixelSize: 2, outlines: false, dither: false, exposure: 1.035 });
  const moves = new T.Group();
  scene.add(moves);
  const held = new Map();
  const labelLayer = host.querySelector(".sd-world-labels");
  const rideGuide = closeup ? null : makeRideGuide();
  if (rideGuide) {
    rideGuide.className = "table-ride-guide";
    rideGuide.hidden = true;
    rideGuide.setAttribute("aria-hidden", "true");
    labelLayer.before(rideGuide);
  }
  const moveBadge = closeup ? null : document.createElement("div");
  if (moveBadge) {
    moveBadge.className = "sd-move-badge";
    moveBadge.setAttribute("aria-hidden", "true");
    host.append(moveBadge);
  }
  const locationGroup = new T.Group();
  moves.add(locationGroup);
  const mistGroup = new T.Group();
  moves.add(mistGroup);
  mistGroup.visible = false;
  const driftMist = createLocationMist(mistGroup);
  const worldLabels = new Map();
  const sideMarks = new Map();
  let orbChanges = [];
  let orbTimeout;

  const projection = new T.Vector3();
  let view,
    display,
    epoch = 0,
    width = 0,
    height = 0,
    locationId = null,
    combatFramed = false;
  const pawnAt = (mark) => (mark?.slot === undefined || mark.at ? null : held.get(mark.side + mark.slot));
  const fx = createCombatEffects(moves, pawnAt, bases, camera);
  const audio = combatAudio.createPlayback();
  const cameraControl = tableCamera(
    canvas,
    camera,
    (angle) => {
      bases.cowboy.aim(angle, cameraControl.view().zoom);
      arrange();
      draw();
    },
    closeup ? 1.63 : 1,
    closeup ? GALLERY_FOCUS : BOOT_HILL_FOCUS,
    !closeup,
  );
  const transfers = createTableTransfers(
    moves,
    camera,
    () => view?.viewer,
    (id) => {
      screen.querySelectorAll("#sd-hand [data-card]").forEach((button) => {
        button.classList.toggle("table-card-flying", button.dataset.card === id);
      });
    },
  );
  document.addEventListener("keydown", (event) => {
    const dialog = document.querySelector("dialog[open]");
    if (
      view &&
      !screen.hidden &&
      (!dialog || (closeup && dialog === screen)) &&
      (!closeup || screen.open) &&
      !event.target.matches?.("input,textarea,select")
    ) {
      cameraControl.key(event);
    }
  });

  function label(key, [x, y, z], word) {
    if (!worldLabels.has(key)) {
      const text = document.createElement("span");
      labelLayer.append(text);
      worldLabels.set(key, text);
    }
    const text = worldLabels.get(key);
    text.hidden = !word;
    if (text.textContent !== word) text.textContent = word;
    place(text, x, y, z);
    return text;
  }
  function pieceAt(side, at, index = 0) {
    const key = side + at + index;
    if (!sideMarks.has(key)) {
      const group = new T.Group();
      group.position.set(...zone(side, at, index));
      group.position.y += 0.13;
      const { line } = COLORS[side] ?? COLORS.wizard;
      cardPiece(group, line, 0.88);
      sideMarks.set(key, group);
      moves.add(group);
    }
    return sideMarks.get(key);
  }

  function place(element, x, y, z) {
    if (!element) return;
    projection.set(x, y, z).project(camera);
    element.style.left = (projection.x * 0.5 + 0.5) * width + "px";
    element.style.top = (0.5 - projection.y * 0.5) * height + "px";
  }
  function placeOrbChanges() {
    for (const {node, mark} of orbChanges) {
      const [x, , z] = zone(mark.side, mark.at ?? "troop", mark.slot);
      place(node, x, mark.at === "base" ? 2.8 : 2.55, z + .35);
    }
  }
  function clearOrbChanges() {
    clearTimeout(orbTimeout);
    for (const {node} of orbChanges) node.remove();
    orbChanges = [];
  }
  function showOrbChanges(changes) {
    if (!changes.length) return;
    clearOrbChanges();
    orbChanges = changes.map(({mark, delta}) => {
      const node = document.createElement("span");
      node.dataset.orbChange = String(delta);
      node.textContent = (delta > 0 ? "+" : "−") + Math.abs(delta) + " ●";
      labelLayer.append(node);
      return {node, mark};
    });
    placeOrbChanges();
    orbTimeout = setTimeout(clearOrbChanges, 950);
  }
  function placeControl(selector, x, y, z, span = 2.37) {
    const button = host.querySelector(selector);
    if (!button) return null;
    place(button, x, y, z);
    button.style.setProperty("--hit-width", (width / 38) * span + "px");
    button.style.setProperty(
      "--hit-height",
      Math.min(width < 650 ? 28 : 80, (width / 38) * span * 0.91) + "px",
    );
    return button;
  }
  function showBaseHealth(side, x, z, health) {
    const key = side + "base";
    if (closeup) {
      label(key, [x, 0.37, z + 1.63], health === 0 ? "Base fallen" : health + " ●");
      return;
    }
    const previous = worldLabels.get(key)?.textContent;
    const marker = label(key, [x, 0.37, z + 1.63], String(health));
    marker.dataset.baseHealth = side;
    marker.dataset.baseName = side === "cowboy" ? "Cowboy Base" : "Wizard Base";
    marker.toggleAttribute("data-fallen", health === 0);
    // The displayed health changes at the same contact beat as the tokens. Mark the loss there.
    if (previous !== undefined && Number(previous) > health && !REDUCED.matches) {
      marker.animate([{scale: 1.18, filter: "brightness(1.55)"}, {scale: 1, filter: "brightness(1)"}],
        {duration: 210, easing: "ease-out"});
    }
    return marker;
  }
  function aimGuide(side, slot, target) {
    if (!rideGuide) return;
    rideGuide.hidden = !target;
    if (!target) return;
    const [x, , z] = zone(side, "troop", slot);
    const [oppositeX] = zone(side === "cowboy" ? "wizard" : "cowboy", "troop", slot);
    // Center the cue in the first space ahead of the selected troop, on the same row.
    place(rideGuide, T.MathUtils.lerp(x, oppositeX, 1 / 3), 0.165, z);
    const dx = parseFloat(target.style.left) - parseFloat(rideGuide.style.left);
    const dy = parseFloat(target.style.top) - parseFloat(rideGuide.style.top);
    rideGuide.style.rotate = Math.atan2(dy, dx) + "rad";
  }
  function arrange() {
    if (!display || canvas.hidden) return;
    placeOrbChanges();
    const opening = !closeup && screen.hasAttribute("data-opening-decision");
    const source = !closeup && host.querySelector("button.sd-pick[data-slot]");
    const [pickedSide, slotIndex] = source ? source.dataset.slot.split("-") : [];
    const pickedSlot = Number(slotIndex);
    const aimingRide = !closeup && screen.hasAttribute("data-ride-choice");
    const readinessVisible = !closeup && !canvas.dataset.motion && !view.result && display.turn === view.turn;
    if (!closeup && board) muteBoard(board, aimingRide);
    let rideTarget;
    // Exactly the same native buttons continue to receive clicks, focus and screen-reader text.
    for (const side of SIDES) {
      const s = display.sides[side];
      const [bx, , bz] = zone(side, "base");
      const base = placeControl(`[data-base="${side}"]`, bx, 0.76, bz + 0.61, 3.04);
      bases[side].update(s.base, s.baseMax);
      const health = showBaseHealth(side, bx, bz, s.base);
      if (aimingRide && base?.matches('button[data-enemy="base"]:enabled')) rideTarget = base;
      health?.toggleAttribute("data-ride-destination", base != null && base === rideTarget);
      for (let slot = 0; slot < BOARD_SIZE; slot++) {
        const [x, , z] = zone(side, "troop", slot);
        const selector = `[data-slot="${side}-${slot}"]`;
        const troop = s.board[slot];
        const actual = view.sides[side].board[slot];
        const btn = placeControl(selector, x, 0.28, z + 0.45);
        const temporary = troop?.cardId !== actual?.cardId;
        if (btn) btn.dataset.previewSwap = temporary ? "1" : "";
        const word = troop ? cardOf(troop.cardId).name : "";
        const text = label(side + "snapshot" + slot, [x, 0.08, z + 1.3], word);
        const selected = Boolean(btn?.matches(".sd-pick, .sd-chosen"));
        text.toggleAttribute("data-piece-selected", selected);
        text.toggleAttribute("data-rider-aiming", Boolean(aimingRide && btn === source));
        const canFight = aimingRide && btn?.matches("button[data-enemy]:enabled");
        text.toggleAttribute("data-fight-destination", Boolean(canFight));
        text.toggleAttribute("data-rider-ready", Boolean(opening && troop && typeOf(troop.cardId) === "cowboy-outrider" && btn?.matches("button[data-own]:enabled")));
        if (closeup) {
          const orbs = side + "orbs" + slot;
          const dragon = troop && typeOf(troop.cardId).endsWith("-dragon");
          const orbLabel = label(orbs, [x, dragon ? 2.66 : 3.06, z - 0.08],
            host.dataset.spell && troop?.health ? "●".repeat(troop.health) : "");
          orbLabel.dataset.vortexOrbs = side;
          orbLabel.dataset.health = troop?.health ?? "";
        }
        text.dataset.pieceLabel = "1";
        text.dataset.runeLabel = side === "wizard" ? "1" : "";
        const ready = readinessVisible && !temporary && Boolean(btn?.hasAttribute("data-attack-ready"));
        pawnAt({ side, slot })?.highlight(selected, btn?.classList.contains("sd-can"), ready);
      }
      for (const [at, count, title, glyph] of [
        ["deck", s.deckCount, "Deck", ""],
        ["discard", s.discard.length, "Graveyard", "✝ "],
      ]) {
        const [x, , z] = zone(side, at);
        const stack = pieceAt(side, at);
        stack.visible = count > 0;
        stack.scale.y = Math.min(4, 1 + count / 7);
        const node = label(side + at, [x, 0.071, z + 0.7], count > 0 ? glyph + count : "");
        node.dataset.zoneTitle = title;
        node.dataset.zoneCount = String(count);
        if (at === "discard") node.dataset.graveLabel = side;
      }
      const [x, , z] = zone(side, "trap", TRAP_SLOTS - 1);
      // A trap's identity never leaves Showdown's own seat-scoped controls.
      for (let slot = 0; slot < TRAP_SLOTS; slot++) pieceAt(side, "trap", slot).visible = s.trapCount > slot;
      const trapNode = label(
        side + "traps",
        [x + (side === "wizard" ? 1.04 : -0.28), 0.066, z + 0.81],
        s.trapCount > 0 ? "▲ " + s.trapCount : "",
      );
      trapNode.dataset.zoneTitle = "Traps";
      trapNode.dataset.zoneCount = String(s.trapCount);
      trapNode.dataset.zoneMax = String(TRAP_SLOTS);
    }
    const opposite = pickedSide === "cowboy" ? "wizard" : "cowboy";
    const forward = source && host.querySelector(`[data-slot="${opposite}-${pickedSlot}"]`);
    aimGuide(pickedSide, pickedSlot, rideTarget || forward);
    const location = display.location?.cardId;
    if ((location ?? null) !== locationId) {
      locationId = location ?? null;
      locationGroup.clear();
      const tag = locationTag(locationId);
      tintLocation(tag, lighting, hemi, sun);
      mistGroup.visible = tag === "Undead";
      if (locationId) {
        const prop = makeCardModel(locationId, { width: 2.38, height: 1.41, depth: 1.58 });
        prop.position.set(...zone(null, "location"));
        prop.position.y = 0.17;
        locationGroup.add(prop);
        if (tag === "Lawman") {
          const star = locationBadge(locationGroup, tag);
          star.position.set(prop.position.x, 1.95, prop.position.z + 0.24);
          star.scale.setScalar(1.63);
          star.visible = true;
        }
      }
    }
    label("location", [0, 0.08, 1.5], location ? cardOf(location).name : "");
  }

  function draw(flare) {
    if (width && height && view && !canvas.hidden) {
      const now = REDUCED.matches ? 0 : performance.now();
      bases.wizard.ambient(now);
      board?.userData.animateScenery?.(now);
      if (mistGroup.visible) driftMist(now);
      const frame = Math.floor(now / 78);
      faeries(frame);
      for (const [key, pawn] of held) {
        pawn.embers?.(frame, flare?.key === key ? flare.strength : 0);
      }
      pipeline.render(scene, camera);
    }
  }
  function size() {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    if (width === nextWidth && height === nextHeight) {
      arrange();
      draw();
      return;
    }
    width = nextWidth;
    height = nextHeight;
    if (!width || !height || canvas.hidden) return;
    cameraControl.resize(width, height);
    renderer.setSize(width, height, false);
    pipeline.setSize(width, height);
    arrange();
    draw();
  }

  function makePawn(mark, troop) {
    const token = pawn(mark.side, troop.cardId);
    token.group.position.set(...zone(mark.side, "troop", mark.slot));
    token.group.position.y = 0.14;
    token.update(troop);
    return token;
  }

  function synchronize(next) {
    display = next;
    const fieldTag = locationTag(next.location?.cardId);
    for (const side of SIDES)
      next.sides[side].board.forEach((troop, slot) => {
        const key = side + slot;
        let token = held.get(key);
        if (token?.id !== troop?.cardId) {
          if (token) {
            moves.remove(token.group);
            disposePawn(token.group);
            held.delete(key);
          }
          if (troop) {
            token = makePawn({ side, slot }, troop);
            moves.add(token.group);
            held.set(key, token);
          }
        }
        if (troop) token.update(troop, fieldTag);
      });
    size();
  }

  const eclipseSky = new T.Color(0x655ab7);
  const sunset = new T.Color(0xffa664);
  let eclipseLit = false;
  function spellDarkness(alpha, eclipse = false) {
    if (eclipse || eclipseLit) {
      tintLocation(locationTag(locationId), lighting, hemi, sun);
      if (eclipse) {
        hemi.color.lerp(eclipseSky, Math.min(1, alpha * 1.6));
        sun.color.lerp(sunset, alpha);
      }
      eclipseLit = eclipse && alpha > 0;
    }
    hemi.intensity = lighting.hemi[2] * (1 - alpha * 0.80);
    sun.intensity = lighting.sun[1] * (1 - alpha * 0.89);
    moon.intensity = lighting.moon[1] + alpha * 0.2;
    if (alpha > 0) host.style.setProperty("--spell-darkness", alpha.toFixed(3));
    else host.style.removeProperty("--spell-darkness");
  }
  function setBattlefield(id) {
    const venue = battlefield(id);
    const name = venue ? id : "boot-hill";
    if (board && host.dataset.battlefield === name) return;
    if (board) disposeBoard(board);
    board = makeBoard(scene, venue, name);
    host.dataset.battlefield = name;
    lighting = venue?.lighting ?? BOOT_HILL_LIGHT;
    const [sky, earth] = lighting.hemi;
    hemi.color.setHex(sky);
    hemi.groundColor.setHex(earth);
    tintLocation(locationTag(locationId), lighting, hemi, sun);
    moon.color.setHex(lighting.moon[0]);
    spellDarkness(0);
    cameraControl.frame(closeup ? 1.63 : venue ? 0.93 : 1, closeup ? GALLERY_FOCUS : venue?.focus ?? BOOT_HILL_FOCUS);
  }
  function stageCombatCamera(shot) {
    if (!shot && !combatFramed) return;
    cameraControl.stage(shot);
    combatFramed = Boolean(shot);
    arrange();
  }
  function stop() {
    epoch++;
    audio.clear();
    fx.clear();
    if (host.dataset.spell || host.style.getPropertyValue("--spell-darkness")) spellDarkness(0);
    moveBadge?.replaceChildren();
    transfers.clear();
    dressing.reset();
    bases.cowboy.swing(0);
    delete canvas.dataset.motion;
    stageCombatCamera(null);
  }
  function paint(next, start) {
    stop();
    clearOrbChanges();
    view = next;
    canvas.hidden = false;
    synchronize(start && !REDUCED.matches ? start : next);
  }
  function clear() {
    stop();
    clearOrbChanges();
    view = display = null;
    canvas.hidden = true;
    labelLayer.replaceChildren();
    worldLabels.clear();
    if (rideGuide) rideGuide.hidden = true;
  }
  function animate(trace, finished) {
    stop();
    if (!view) return;
    clearOrbChanges();
    const beats = presentationBeats(trace, { match: !closeup });
    if (!beats.length || REDUCED.matches) {
      synchronize(view);
      if (REDUCED.matches) {
        for (let i = beats.length - 1; i >= 0; i--) {
          const changes = orbChangesAtContact(beats[i]);
          if (changes.length) { showOrbChanges(changes); break; }
        }
      }
      finished?.();
      return;
    }
    const run = epoch;
    const initial = performance.now();
    const intro = closeup ? replayIntro(showdownPace(location.search, REDUCED.matches), beats) : 0;
    const focusBeat = closeup ? beats.find(beat => (beat.kind === "deadeye" || beat.kind === "lasso") && beat.from.slot !== undefined)
      ?? beats[0] : null;
    const lastCall = focusBeat?.kind === "last-call";
    const powderBlast = focusBeat?.kind === "gun" && typeOf(focusBeat.cardId) === "cowboy-dynamiter";
    const bearTrap = focusBeat?.kind === "trap" && typeOf(focusBeat.cardId) === "cowboy-bear-trap";
    const duelShot = lastCall ? lastCallShot : focusBeat?.kind === "twin-draw" ? twinDrawShot
      : focusBeat?.kind === "deadeye" ? deadeyeShot
      : focusBeat?.kind === "lasso" ? lassoShot
      : bearTrap ? bearTrapShot
      : focusBeat?.gatlingSweep ? gatlingSweepShot : powderBlast ? powderBlastShot : null;
    const dusk = duelShot ? 0.30 : 0;
    if (lastCall) fx.stageLastCall(beats[0]);
    if (duelShot) spellDarkness(dusk, true);
    let index = 0,
      edge = 0,
      phase = "";
    function frame(now) {
      if (run !== epoch) return;
      const elapsed = now - initial;
      const playTime = elapsed - intro;
      if (elapsed < intro) {
        if (lastCall) fx.frameLastCallSet(playTime);
        if (duelShot && focusBeat === beats[0]) stageCombatCamera(duelShot(focusBeat, playTime));
        draw();
        requestAnimationFrame(frame);
        return;
      }
      while (index < beats.length && playTime >= edge + beats[index].duration) {
        edge += beats[index].duration;
        index++;
      }
      const beat = beats[index];
      if (!beat) {
        stop();
        synchronize(view);
        finished?.();
        return;
      }
      const local = playTime - edge,
        hit = local >= beat.contact;
      const next = index + ":" + (hit ? "hit" : "pre");
      if (next !== phase) {
        const newBeat = !phase.startsWith(index + ":");
        phase = index + ":" + (hit ? "hit" : "pre");
        synchronize(hit ? beat.hit : beat.pre);
        if (hit) showOrbChanges(orbChangesAtContact(beat));
        if (newBeat) {
          if (moveBadge) {
            const move = moveForBattleBeat(beat);
            if (move) moveBadge.replaceChildren(attackSprite(move.id), move.label);
            else moveBadge.replaceChildren();
          }
          fx.begin(beat, makePawn, (token) => disposePawn(token.group), lastCall);
          transfers.begin(beat);
        }
      }
      canvas.dataset.motion = beat.kind;
      const vortex = beat.kind === "area-vortex" || beat.kind === "vortex";
      const shadowSkull = beat.kind === "blade" && typeOf(beat.cardId ?? "").endsWith("-wraith");
      const cannon = beat.kind === "blade" && typeOf(beat.cardId ?? "") === "wizard-wizard";
      const bootTrick = beat.kind === "boot-trick";
      const scorpionSting = beat.kind === "scorpion-sting";
      const canteenShootout = beat.kind === "canteen-shootout";
      const buffaloStampede = beat.kind === "buffalo-stampede";
      const dryBones = beat.kind === "dry-bones";
      const cage = beat.kind === "spell-study" && beat.spellStudy === "cage";
      const continuingSweep = focusBeat?.gatlingSweep && focusBeat.gatlingSweep === beat.gatlingSweep;
      const cameraShot = bootTrick ? bootTrickShot(beat, local, closeup)
        : scorpionSting ? scorpionStingShot(beat, local, closeup)
        : canteenShootout ? canteenShootoutShot(beat, local, closeup)
        : buffaloStampede ? buffaloStampedeShot(beat, local, closeup)
        : dryBones ? dryBonesShot(beat, local, closeup)
        : duelShot && (beat === focusBeat || continuingSweep) ? duelShot(beat, local)
        : cannon ? runeCannonShot(beat, local, closeup)
        : shadowSkull ? shadowSkullShot(beat, local, closeup)
        : cage ? greenPixelCageShot(beat, local, closeup) : null;
      stageCombatCamera(cameraShot);
      const cowboyGun = beat.kind === "gun" && ["cowboy-billy", "cowboy-dynamiter", "cowboy-gatling-crew"].includes(typeOf(beat.cardId ?? ""));
      const cowboySignature = cowboyGun || ["last-call", "twin-draw", "deadeye", "sweep"].includes(beat.kind);
      const shade = cannon ? 0.85 : shadowSkull ? 0.79 : cage ? 0.72
        : bootTrick ? 0.52 : scorpionSting ? 0.66 : canteenShootout ? 0.71 : dryBones ? 0.68
        : buffaloStampede || cowboySignature ? 0.55 : vortex ? 0.58
        : beat.kind === "spell-study" ? 0.51 : beat.kind === "hellfire" ? 0.49 : 0;
      if (shade || dusk || host.style.getPropertyValue("--spell-darkness")) {
        const shadeIn = bootTrick ? 970 : scorpionSting ? 1130 : canteenShootout ? 560
          : buffaloStampede ? 1020 : dryBones ? 890 : beat.contact * 0.60;
        const darkness = shade
          ? shade * T.MathUtils.smoothstep(local, 120, shadeIn) * (1 - T.MathUtils.smoothstep(local, beat.contact + 45, beat.duration))
          : 0;
        const evening = index === beats.length - 1
          ? dusk * (1 - T.MathUtils.smoothstep(local, beat.duration - 355, beat.duration))
          : dusk;
        spellDarkness(Math.max(darkness, evening), Boolean(duelShot) || cannon || shadowSkull || cage || dryBones || beat.kind === "last-call");
      }
      dressing.frame(beat, local);
      bases.cowboy.swing(
        beat.kind === "summon" && beat.from.side === "cowboy"
          ? 0.84 * Math.sin((Math.PI * local) / beat.duration)
          : 0,
      );
      transfers.frame(local);
      fx.frame(local);
      audio.frame(beat, local);
      const summon = beat.kind === "summon" && hit ? beat.targets[0] : null;
      draw(
        summon
          ? {
              key: summon.side + summon.slot,
              strength: 1 - Math.min(1, (local - beat.contact) / 210),
            }
          : null,
      );
      requestAnimationFrame(frame);
    }
    canvas.dataset.motion = beats[0].kind;
    arrange();
    requestAnimationFrame(frame);
  }

  if (closeup) setBattlefield("boot-hill");
  new ResizeObserver(size).observe(canvas);
  window.setInterval(() => {
    const visible = closeup ? screen.open : !screen.hidden && !document.querySelector("dialog[open]");
    if (view && visible && !canvas.hidden && !canvas.dataset.motion && !REDUCED.matches) draw();
  }, 145);
  return { paint, clear, animate, size, setBattlefield, frame: cameraControl.frame, lookAt: cameraControl.lookAt };
}

export function mountGallery(title, duel, ownedBySide, attackLoadouts) {
  const openReplay = mountCardGallery(title, duel, (host, canvas, dialog) => build(host, canvas, dialog, true), soundToggle);
  const openBook = mountCharacterBook(title, duel, {ownedBySide, attackLoadouts, openReplay, portrait: cardArtwork, handFace: paintedFace});
  const more = title.querySelector(".opening-more");
  const route = new URLSearchParams(location.search);
  more.open = route.get("book") === "1" || route.get("gallery") === "1";
  const shelf = title.querySelector(".book-shelf");
  more.append(shelf);
  const titleAttacks = document.body.hasAttribute("data-showdown-retro") ? title.querySelector("nav") : shelf;
  for (const anchor of [titleAttacks, duel.querySelector("header")]) {
    const attacks = document.createElement("button");
    attacks.type = "button";
    attacks.className = "sd-open-attacks";
    attacks.textContent = "Attacks";
    attacks.setAttribute("aria-haspopup", "dialog");
    attacks.onclick = () => openReplay.attacks(attacks);
    if (anchor === titleAttacks && titleAttacks !== shelf) anchor.append(attacks);
    else anchor.prepend(attacks);
  }
  return openBook;
}

function disposePawn(group) {
  const materials = new Set(),
    geometries = new Set();
  group.traverse((node) => {
    if (node.isSprite) {
      if (!node.material.userData.showdownShared) node.material.dispose();
      return;
    }
    if (!node.isMesh) return;
    if (node.isInstancedMesh) node.dispose();
    for (const material of [node.material].flat())
      if (!material.userData.showdownShared) materials.add(material);
    if (!node.geometry.userData.showdownShared && !Object.values(meshes).includes(node.geometry))
      geometries.add(node.geometry);
  });
  materials.forEach((material) => material.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}

export function mountDiorama(root) {
  const field = root.querySelector("#sd-field");
  const table = bindTableUI(root);
  const scoreDeal = mountBattlefieldMusic(root);
  const sound = soundToggle();
  if (sound) root.querySelector("#sd-home").before(sound);
  const canvas = document.createElement("canvas");
  canvas.className = "sd-world";
  canvas.setAttribute(
    "aria-label",
    "Three-dimensional board. Drag to rotate, scroll to zoom, zero to reset the view.",
  );
  canvas.tabIndex = 0;
  canvas.hidden = true;
  const labels = document.createElement("div");
  labels.className = "sd-world-labels";
  labels.setAttribute("aria-hidden", "true");
  field.prepend(canvas, labels);
  let game,
    venue,
    animationFinished,
    failed = false;
  function finishAnimation() {
    const finished = animationFinished;
    animationFinished = null;
    finished?.();
  }
  function fallback() {
    failed = true;
    game?.clear();
    canvas.hidden = true;
    root.classList.remove("sd-diorama");
    table.restoreBoard();
    finishAnimation();
  }
  canvas.addEventListener("webglcontextlost", fallback);
  return {
    setBattlefield(id) {
      venue = id;
      scoreDeal(id);
    },
    paint(view, start, selection) {
      animationFinished = null;
      if (!failed) {
        try {
          game ??= build(field, canvas, root);
          game.setBattlefield(venue);
          root.classList.add("sd-diorama");
        } catch (error) {
          console.warn("Showdown 3D unavailable.", error);
          fallback();
        }
      }
      table.paint(view, selection);
      if (!failed) game.paint(view, start);
    },
    clear() {
      animationFinished = null;
      game?.clear();
      table.clear();
      root.classList.remove("sd-diorama");
    },
    animate(trace, finished) {
      animationFinished = finished;
      if (!failed && game) game.animate(trace, finishAnimation);
      else finishAnimation();
    },
  };
}
