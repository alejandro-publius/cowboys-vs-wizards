import { typeOf } from "../../game/showdown/cards.js";

function clipFor(beat) {
  if (beat.kind === "last-call") return "last-call";
  if (beat.kind === "boot-trick") return "boot-trick";
  if (beat.kind === "scorpion-sting") return "scorpion-sting";
  if (beat.kind === "canteen-shootout") return "canteen-shootout";
  if (beat.kind === "buffalo-stampede") return "buffalo-stampede";
  if (beat.kind === "dry-bones") return "dry-bones";
  if (beat.kind === "blade" && typeOf(beat.cardId ?? "") === "wizard-wizard") return "rune-cannon";
  return null;
}

export function createCombatAudio(clips, Context = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  const toggles = new Set();
  let intent, context, loading, buffers, playing;

  function stop(source) {
    if (!source || playing !== source) return;
    playing = null;
    source.stop();
  }

  function paint(toggle) {
    toggle.setAttribute("aria-pressed", String(Boolean(intent)));
    toggle.title = intent ? "Mute combat sound" : "Enable combat sound";
  }

  async function toggleSound() {
    if (intent) {
      intent = null;
      stop(playing);
      toggles.forEach(paint);
      return;
    }

    const request = Symbol();
    intent = request;
    toggles.forEach(paint);
    try {
      context ??= new Context();
      const resumed = context.resume();
      loading ??= Promise.all(Object.entries(clips).map(async ([key, bytes]) => [
        key, await context.decodeAudioData(bytes.slice().buffer),
      ])).then(entries => {
        buffers = Object.fromEntries(entries);
      }, error => {
        loading = null;
        throw error;
      });
      await Promise.all([resumed, loading]);
    } catch {
      if (intent === request) {
        intent = null;
        stop(playing);
        toggles.forEach(paint);
      }
    }
  }

  globalThis.document?.addEventListener("visibilitychange", () => {
    if (document.hidden) stop(playing);
  });

  return {
    bindToggle(button) {
      if (!Context) return null;
      toggles.add(button);
      button.addEventListener("click", toggleSound);
      paint(button);
      return button;
    },

    createPlayback() {
      let beat, clip, startedWith, source;
      return {
        frame(nextBeat, elapsed) {
          if (beat !== nextBeat) {
            stop(source);
            beat = nextBeat;
            clip = intent ? clipFor(beat) : null;
            startedWith = intent;
          }
          if (!clip || startedWith !== intent || context?.state !== "running" || globalThis.document?.hidden) return;
          const buffer = buffers?.[clip];
          if (!buffer) return;
          clip = null;
          // A late frame or decode starts at the current visual beat, including after the gallery lead-in.
          const offset = elapsed / 1000;
          if (offset >= buffer.duration) return;

          stop(playing);
          const node = context.createBufferSource();
          node.buffer = buffer;
          node.connect(context.destination);
          node.onended = () => {
            if (playing === node) playing = null;
            node.disconnect();
          };
          node.start(0, offset);
          source = playing = node;
        },

        clear() {
          stop(source);
          beat = clip = source = null;
        },
      };
    },
  };
}
