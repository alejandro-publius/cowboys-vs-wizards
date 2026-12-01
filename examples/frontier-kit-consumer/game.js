import {mulberry32} from "frontier-kit/seeded-rng";

// Six freight carts worth 1–6 are coupled in a random order. Crews take turns
// unloading one end of the train. A priority crew takes the more valuable
// exposed cart. A crew without priority must take the cheaper one.
export function playDraft(seed, first, priority) {
  const next = mulberry32(seed);
  const carts = [1, 2, 3, 4, 5, 6];
  for (let i = carts.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [carts[i], carts[j]] = [carts[j], carts[i]];
  }

  const score = {copper: 0, slate: 0};
  let active = first;
  let turn = 0;
  while (carts.length) {
    const hasPriority = priority === "both" || active === priority;
    const takeLeft = hasPriority ? carts[0] > carts.at(-1) : carts[0] < carts.at(-1);
    score[active] += takeLeft ? carts.shift() : carts.pop();
    active = active === "copper" ? "slate" : "copper";
    turn++;
  }
  // The values sum to 21, so exactly one crew finishes ahead.
  return {winner: score.copper > score.slate ? "copper" : "slate", endTurn: turn};
}
