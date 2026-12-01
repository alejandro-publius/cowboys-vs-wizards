export const DRAW: "draw";
export const MAX_DEALS: 1000000;
export class PairedCohortError extends Error {}

export interface Outcome<Side extends string> {
  winner: Side | typeof DRAW | null;
  endTurn: number;
}

export interface PairedRow<Side extends string> {
  readonly seed: number;
  readonly first: Side;
  readonly baseline: Readonly<{winner: Side | typeof DRAW; endTurn: number}>;
  readonly candidate: Readonly<{winner: Side | typeof DRAW; endTurn: number}>;
}

export interface ArmCounts<Side extends string> {
  wins: Record<Side, number>;
  draws: number;
  firstWins: number;
}

export function measurePairedCohort<Side extends string>(input: {
  firstSeed: number;
  deals: number;
  sides: readonly [Side, Side];
  playBaseline(seed: number, first: Side): Outcome<Side>;
  playCandidate(seed: number, first: Side): Outcome<Side>;
  onPair?(row: PairedRow<Side>): void;
}): {
  gamesPerArm: number;
  baseline: ArmCounts<Side>;
  candidate: ArmCounts<Side>;
  switchedWinners: number;
};
