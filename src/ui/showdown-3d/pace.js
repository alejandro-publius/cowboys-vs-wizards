// Opt-in ?pace=fast for the illustrated Showdown (K-088). Only incidental waits around existing
// playback change: the still hold before a closeup replay and the gap between reel entries.
// Beat durations, contact times, event order, cue steps and match playback are untouched.
// Only "fast" is recognised; anything else, and reduced motion, keeps the defaults.
export const DEFAULT_PACE = Object.freeze({ replayIntro: 550, reelGap: 460 });
export const FAST_PACE = Object.freeze({ replayIntro: 150, reelGap: 120 });

export function showdownPace(search = "", reduced = false) {
  if (reduced) return DEFAULT_PACE;
  return new URLSearchParams(search).get("pace") === "fast" ? FAST_PACE : DEFAULT_PACE;
}

// Last Call's camera pullback is timed from the start of the intro (scene.js), so it keeps
// the default hold.
export function replayIntro(pace, beats) {
  return beats[0]?.kind === "last-call" ? DEFAULT_PACE.replayIntro : pace.replayIntro;
}
