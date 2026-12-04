import * as T from "three";
import { createSpellBrush } from "./spell-brush.js";
import { drawGearsAndSeals } from "./spell-gears-and-seals.js";
import { drawFrostAndStorm } from "./spell-frost-and-storm.js";
import { drawVoidPrismChains } from "./spell-void-prism-chains.js";
import { CAGE_LAUNCH, drawFrontierHexes, greenPixelCageShot } from "./spell-frontier-hexes.js";
import { drawFrontierSteel } from "./spell-frontier-steel.js";
import { drawFrontierRunes } from "./spell-frontier-runes.js";

const smooth = T.MathUtils.smoothstep;
const pulse = (t, a, b, c) => smooth(t, a, b) * (1 - smooth(t, b, c));

const newMovements = {
  cage: { brace: 0.38, recoil: 0.40 },
  swords: { brace: 0.68, recoil: 0.48 },
  chimes: { lift: 0.13, recoil: 0.65 },
  bloom: { brace: 0.48, lift: 0.26, recoil: 0.43 },
  icegate: { brace: 0.72, recoil: 0.58 },
  banners: { lift: 0.15, recoil: 0.71 },
  dragonfire: { brace: 0.62, recoil: 0.94 },
  keeper: { casterLift: 0.28, lift: 0.22, recoil: 0.86 },
  ward: { brace: 0.42, recoil: 0.52 },
  wave: { lift: 0.30, recoil: 0.88 },
  faultline: { lift: 0.34, recoil: 0.60 },
};

export function createSpellStudyEffects(parent, camera, { at, feet, movePawn }) {
  const brush = createSpellBrush(parent, camera);
  let source, target, caster, ground;
  return {
    clear() {
      brush.clear();
      source = target = caster = ground = null;
    },
    cageShot(step, elapsed, closeup) {
      const start = source ?? at(step.from, "staff-tip", 1.85);
      const landing = ground ?? feet(step.targets[0]);
      return greenPixelCageShot(start, landing, elapsed / 1000, step.contact / 1000, step.duration / 1000, closeup);
    },
    draw(step, actor, victim, t) {
      const name = step.spellStudy;
      const edge = step.contact / 1000;
      const age = t - edge;
      const direction = step.from.side === "wizard" ? -1 : 1;
      source ??= at(step.from, "staff-tip", 1.85).clone();
      target ??= at(step.targets[0], "hit", 1.06).clone();
      caster ??= feet(step.from);
      ground ??= feet(step.targets[0]);
      const cage = name === "cage";
      const charge = cage ? pulse(t, 0.04, CAGE_LAUNCH - 0.06, CAGE_LAUNCH + 0.22)
        : pulse(t, 0.08, edge - 0.42, edge + 0.19);
      const release = cage ? pulse(t, CAGE_LAUNCH - 0.045, CAGE_LAUNCH + 0.12, CAGE_LAUNCH + 0.50)
        : pulse(age, -0.19, 0.025, 0.53);
      const motion = newMovements[name];
      movePawn(actor, -direction * 0.14 * charge + direction * 0.11 * release,
        ((motion?.casterLift ?? 0) - 0.065) * charge, 0, direction * (charge * 0.15 - release * 0.23));
      if (cage && t <= CAGE_LAUNCH) source = at(step.from, "staff-tip", 1.85).clone();
      brush.begin();
      const context = { source, target, caster, ground, t, edge, duration: step.duration / 1000 };
      switch (name) {
        case "clockwork":
        case "scarlet":
        case "astral":
          drawGearsAndSeals(brush, name, context);
          break;
        case "frost":
        case "tempest":
          drawFrostAndStorm(brush, name, context);
          break;
        case "void":
        case "prism":
        case "chains":
          drawVoidPrismChains(brush, name, context);
          break;
        case "cage":
        case "chimes":
        case "bloom":
        case "faultline":
          drawFrontierHexes(brush, name, context);
          break;
        case "swords":
        case "icegate":
        case "banners":
        case "wave":
          drawFrontierSteel(brush, name, context);
          break;
        case "dragonfire":
        case "keeper":
        case "ward":
          drawFrontierRunes(brush, name, context);
          break;
      }
      if (age < 0 && victim) {
        const brace = smooth(age, -0.52, -0.10);
        const pull = name === "void" ? smooth(t, edge - 1.10, edge - 0.19) : 0;
        const bind = name === "chains" ? smooth(age, -0.39, -0.06) : 0;
        movePawn(victim, -direction * pull * 0.56, pull * 0.67 - brace * 0.10,
          -pull * 0.18, -direction * pull * 0.32 + direction * bind * 0.22);
        victim.rig?.pose({ brace: Math.max(brace * (motion?.brace ?? 0.72), bind), aim: 0.12 * brace });
      }
    },
    react(name, victim, age, dir) {
      if (age < 0) return;
      const hit = pulse(age, -0.018, 0.075, 0.44);
      const settle = pulse(age, -0.014, 0.21, 0.90);
      const motion = newMovements[name];
      const suspended = (motion?.lift ?? (name === "void" ? 0.61 : name === "astral" ? 0.17 : 0.07)) *
        (1 - smooth(age, 0, 0.29));
      const distance = motion?.recoil ?? (name === "prism" ? 0.90 : name === "chains" ? 0.30 : 0.64);
      movePawn(victim, dir * settle * distance, suspended + hit * 0.11, -0.12 * hit, -dir * 0.42 * hit);
      victim.rig?.pose({ recoil: hit, brace: 0.77 * settle * (1 - hit) });
    },
  };
}
