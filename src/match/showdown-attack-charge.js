import {equippedAttacksFor} from "../game/showdown/attack-moves.js";
import {DECKS, TYPES} from "../game/showdown/cards.js";
import {opponent} from "../game/showdown/rules.js";

export const ATTACK_CHARGE_SEED = 2;

const LOADOUT_KEY = "cvw-showdown-attack-loadouts-v1";

export function createAttackLoadouts(storage) {
  let current = {};
  function get() {
    if (storage) {
      try {
        const saved = JSON.parse(storage.getItem(LOADOUT_KEY));
        current = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
      } catch { /* Use the in-memory loadout. */ }
    }
    return current;
  }
  function set(type, moves) {
    const named = equippedAttacksFor(type, {[type]: moves}).slice(1).map(move => move.id);
    current = {...get(), [type]: named};
    try { storage?.setItem(LOADOUT_KEY, JSON.stringify(current)); }
    catch { storage = null; }
  }
  return {get, set};
}

export function attackChargeDuel(seat, loadouts = {}) {
  const opening = {
    cowboy: [{type: "cowboy-billy"}, {type: "cowboy-sheriff"}],
    wizard: [{type: "wizard-wizard"}, {type: "wizard-skeleton"}],
  };
  // Start with a Guard protecting the player's featured troop while its first moves charge.
  opening[seat].push({type: seat === "cowboy" ? "cowboy-covered-wagon" : "wizard-bone-wall"});
  const attackLoadouts = Object.fromEntries(Object.entries(loadouts).filter(([type]) => TYPES[type]?.side === seat));
  return {
    id: "attack-charge", kind: "turn", name: "Attack Charge trial", battlefield: "boot-hill", level: 1,
    lesson: "Select a troop to see its attacks. The badge number shows how many of your turns it takes to charge.",
    options: {
      first: opponent(seat), decks: DECKS, attackCharges: true, attackLoadouts, opening,
    },
  };
}
