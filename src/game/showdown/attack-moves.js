import {typeOf} from "./cards.js";

const basic = (label = "Attack", icon) => ({id: "attack", label, icon, turns: 1, bonus: 0});
const move = (id, label, turns, target = {}) => ({id, label, icon: id, turns, bonus: turns === 2 ? 1 : 0, ...target});

const kits = {
  "cowboy-sheriff": [basic("Revolver Shot"), move("last-call", "Last Call", 1, {foe: "wizard-wizard"})],
  "cowboy-billy": [basic("Twin Draw", "twin-draw"),
    move("boot-trick", "Boot Trick", 1, {foe: "wizard-wizard", finisher: true}),
    move("canteen-shootout", "Canteen Shootout", 2, {foe: "wizard-skeleton", finisher: true})],
  "cowboy-ranger": [basic("Ranger Shot", "ranger"),
    move("scorpion-sting", "Scorpion Sting", 2, {foe: "wizard-wizard", finisher: true})],
  "cowboy-gatling-crew": [basic("Gatling Sweep", "gatling"),
    move("buffalo-stampede", "Buffalo Stampede", 2, {stampede: true})],
  "cowboy-dynamiter": [basic("Powder Blast", "powder")],
  "cowboy-covered-wagon": [basic("Wagon Ram", "wagon")],
  "cowboy-captured-dragon": [basic("Ember Sweep", "ember")],
  "cowboy-captured-wraith": [basic("Shadow Skull Aura", "lantern")],
  "wizard-lantern-wraith": [basic("Shadow Skull Aura", "lantern")],
  "wizard-wizard": [basic("Rune Cannon", "rune-cannon"),
    move("scarlet", "Scarlet Crescent", 1),
    move("astral", "Astral Verdict", 2),
    move("frost", "Frostbreak", 1),
    move("tempest", "Tempest Crown", 2),
    move("chains", "Hex Chains", 1),
    move("prism", "Prism Shatter", 1),
    move("cage", "Green Pixel Cage", 1),
    move("clockwork", "Clockwork Rupture", 1),
    move("chimes", "Musical Pillars", 1),
    move("bloom", "Thorn Bloom", 1),
    move("banners", "Spectral Banners", 1),
    move("keeper", "Rune Charge", 1),
    move("ward", "Gold Shield Shatter", 1),
    move("wave", "Blue Water Wave", 1),
    move("void", "Dead Star", 2),
    move("swords", "Falling Gold Swords", 2),
    move("icegate", "Ice Guillotine", 2),
    move("dragonfire", "Dragon Fire Sweep", 2),
    move("faultline", "Ground Fissures", 2),
    move("dry-bones", "Dry Bones", 2, {foe: "cowboy-sheriff", finisher: true})],
};

const standard = [basic()];
export const attacksFor = cardId => kits[typeOf(cardId)] ?? standard;
export const ATTACK_LOADOUT_SIZE = 3;

export function equippedAttacksFor(cardId, loadouts) {
  const type = typeOf(cardId);
  const attacks = attacksFor(type);
  const equipped = loadouts?.[type];
  if (!Array.isArray(equipped)) return attacks.slice(0, ATTACK_LOADOUT_SIZE);
  const [base, ...charged] = attacks;
  return [base, ...charged.filter(attack => equipped.includes(attack.id)).slice(0, ATTACK_LOADOUT_SIZE - 1)];
}

export const CHARGED_ATTACKS = Object.freeze(Object.fromEntries(
  Object.values(kits).flatMap(([, ...moves]) => moves.map(each => [each.id, each])),
));

// Turns alternate. A tier gains one charge at the start of each subsequent turn of its owner.
// Variations at the same tier share a charge on this troop, so cycling moves can't skip a turn of recharge.
export function chargeLeft(turn, troop, move) {
  const since = troop.lastChargeUse?.[move.turns] ?? Math.max(1, troop.arrived);
  return Math.max(0, move.turns - Math.floor((turn - since) / 2));
}
