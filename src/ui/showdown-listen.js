// Listen mode: opt-in speech of the duel's public combat lines through Web Speech (speechSynthesis).
// It speaks only an allowlist of engine events, worded by presentEvent, plus public status text the screen
// passes in (turn, whose turn, the verdict). Draws, burns, set traps, summons, gear and every hand or deck
// card are never spoken. Nothing is said until start() runs inside a user's click, and the screen cancels
// speech on a handoff curtain, a new deal, navigation and stop. It writes no ARIA region and leaves the
// screen reader alone: a listener using VoiceOver keeps the page's own live regions as they were.
import {presentEvent} from "../game/showdown/presenter.js";

// Public combat summaries only. Each of these names only cards already face up on the table or revealed by the
// rules (a cast spell, a sprung trap), never a card in a hand or deck.
export const SPOKEN_EVENTS = Object.freeze(["turn", "attack", "trap", "laststand", "sweep", "spell", "fatigue"]);

export function listenLines(events) {
  return (events ?? []).filter((event) => SPOKEN_EVENTS.includes(event?.type)).map((event) => presentEvent(event));
}

// The browser's speech, or null when Web Speech is missing or incomplete.
export function speechOf(env = globalThis) {
  const synth = env?.speechSynthesis;
  const Utterance = env?.SpeechSynthesisUtterance;
  return synth && typeof synth.speak === "function" && typeof synth.cancel === "function" && typeof Utterance === "function"
    ? {synth, Utterance} : null;
}

export function createListen({env = globalThis} = {}) {
  const speech = speechOf(env);
  let on = false;
  const cancel = () => { if (speech) speech.synth.cancel(); };
  const speak = (lines) => {
    for (const line of lines) if (line) speech.synth.speak(new speech.Utterance(line));
  };
  return {
    available: Boolean(speech),
    get on() { return on; },
    // Call only from a click handler, so the first utterance comes from the player's gesture.
    start(intro) {
      if (!speech) return false;
      on = true;
      cancel();
      speak([intro]);
      return true;
    },
    stop() {
      on = false;
      cancel();
    },
    cancel,
    // Speaks only when Listen is on and the screen says it may (shown, no curtain, tab visible).
    say(lines, allowed = true) {
      if (!on || !speech) return;
      if (!allowed) return cancel();
      speak(lines);
    },
  };
}
