// The recorded Billy experiment uses two level-2 bots and the pinned engine's starter decks.
export const BOT_LEVEL = 2;

export function play(engine, seed, first, observe) {
  let state = engine.createShowdown(seed, {first});
  while (!state.result) state = engine.playTurn(state, BOT_LEVEL, observe).state;
  return {winner: state.result.winner ?? "draw", endTurn: state.turn};
}
