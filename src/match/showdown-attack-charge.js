import {DECKS} from "../game/showdown/cards.js";
import {opponent} from "../game/showdown/rules.js";

export const ATTACK_CHARGE_SEED = 2;

export function attackChargeDuel(seat) {
  const opening = {
    cowboy: [{type: "cowboy-billy"}, {type: "cowboy-sheriff"}],
    wizard: [{type: "wizard-wizard"}, {type: "wizard-skeleton"}],
  };
  // Start with a Guard protecting the player's featured troop while its first moves charge.
  opening[seat].push({type: seat === "cowboy" ? "cowboy-covered-wagon" : "wizard-bone-wall"});
  return {
    id: "attack-charge", kind: "turn", name: "Attack Charge trial", battlefield: "boot-hill", level: 1,
    lesson: "Select a troop to see its moves. Power moves share a two-turn charge.",
    options: {
      first: opponent(seat), decks: DECKS, attackCharges: true, opening,
    },
  };
}
