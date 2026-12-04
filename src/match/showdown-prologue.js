import {DECKS, typeOf} from "../game/showdown/cards.js";
import {applyAction, legalActions} from "../game/showdown/rules.js";

export const PROLOGUE_SEED = 2;

export const saloonSiege = () => ({
  id: "prologue", kind: "prologue", name: "Boot Hill · The Saloon Siege", battlefield: "boot-hill",
  lesson: "The Wizards are down to two orbs. They tear open a Singularity and fire their last Rune Cannon.",
  options: {
    first: "cowboy", decks: DECKS, baseOrbs: {cowboy: 5, wizard: 2}, attackCharges: true,
    opening: {
      cowboy: [{type: "cowboy-gatling-crew"}, {type: "cowboy-billy"}, {type: "cowboy-mounted-billy"}],
      wizard: [{type: "wizard-wizard", health: 1}, {type: "wizard-bone-wall", health: 5}, {type: "wizard-skeleton", health: 2}],
    },
  },
});

// A prepared, already-charged position. These actions are still checked by the live engine.
export function playSiegeOpening(state, observe) {
  for (const action of [{type: "end"}, {type: "end"}, {type: "cover", slot: 2}, {type: "end"}]) {
    state = applyAction(state, action).state;
  }
  const singularity = legalActions(state).find((a) => a.type === "spell" && a.target === 2 && typeOf(a.cardId) === "wizard-singularity");
  const events = [];
  for (const action of [singularity, {type: "attack", slot: 0, target: 2}, {type: "end"}].filter(Boolean)) {
    const applied = applyAction(state, action);
    observe(state, applied);
    events.push(...applied.events);
    state = applied.state;
  }
  return {state, events};
}

// Sweep needs a full enemy line. The Posse takes the last Skeleton after the sweep.
export function siegeActions(state, actions) {
  const move = state.sides.wizard.board[1] ? "buffalo-stampede" : "canteen-shootout";
  return actions.filter((action) => action.move === move);
}
