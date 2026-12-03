import {cardOf} from "./cards.js";

// The opponent scores visible targets and legal choices. It never reads either deck's order or its rival's hand.
export function chooseArcMove(view, actions, attackOf, attackOutcome) {
  const side = view.active, foe = side === "cowboy" ? "wizard" : "cowboy";
  const own = view.sides[side], enemy = view.sides[foe];
  function score(a) {
    if (a.type === "choose") {
      if (a.pick === null) return -1;
      switch (view.arc.choice) {
        case "sound": return a.pick === (own.deckCount > 5 && !own.discard.some(id => cardOf(id).tag === "Undead") ? side : foe) ? 2 : 0;
        case "outfit": return (own.handCount <= 3) === (cardOf(a.pick).effect === "satchel") ? 2 : 1;
        case "mend": return (own.board[a.pick].scorch || 0) + 1;
        case "rewrite": return 10 - (cardOf(a.pick).attack ?? 2);
        default: return (cardOf(a.pick).attack ?? 1) + 1;
      }
    }
    if (a.type === "attack") {
      const hit = attackOutcome(view, a.slot, a.target);
      if (hit.baseDamage >= enemy.base) return 150;
      return 20 + hit.baseDamage * 4 + (hit.targetLeft === 0 ? 5 : 0) - (hit.attackerLeft === 0 ? 3 : 0);
    }
    if (a.type === "cover") {
      const troop = own.board[a.slot];
      return troop.scorch && troop.health <= troop.scorch ? 32 : 0;
    }
    if (a.type === "end") return 1;
    if (a.type === "trade") return own.deckCount > 3 && own.handCount > 2 && !cardOf(a.cardId).ability ? 34 : 0;
    const card = cardOf(a.cardId);
    if (a.type === "summon") return 70 + (card.ability ? 3 : 0) + card.attack + card.health
      - a.tributes.reduce((cost, slot) => cost + own.board[slot].health, 0);
    if (a.type === "gear") return 58 + attackOf(view, own.board[a.slot]);
    if (a.type === "set") return 55;
    if (a.type === "location") return 42;
    if (card.effect === "witchfire" && enemy.board[a.target].scorch) return 0;
    if (a.type === "spell") return 50 + (a.target !== undefined && enemy.board[a.target].health === 1 ? 3 : 0);
    return 0;
  }
  let best = actions[0], value = -Infinity;
  for (const action of actions) {
    const next = score(action);
    if (next > value) { best = action; value = next; }
  }
  return best;
}
