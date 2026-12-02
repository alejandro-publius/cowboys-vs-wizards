import tracks from "../../../assets/audio/battlefields/tracks.json" with {type: "json"};

const licenses = {
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC0 1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
};

function recordingUrl(id) {
  if (__CVW_FIELD_RECORDINGS__) return __CVW_FIELD_RECORDINGS__[id];
  const page = new URL(document.baseURI);
  const folder = /\/3d\/(index\.html)?$/.test(page.pathname) ? "../music/" : "./music/";
  return new URL(folder + id + ".mp3", page).href;
}

export function mountBattlefieldMusic(root) {
  const audio = document.createElement("audio");
  audio.preload = "none";
  audio.volume = 0.16;
  audio.hidden = true;

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "sd-battlefield-music";
  toggle.textContent = "Music";
  toggle.setAttribute("aria-label", "Battlefield music");
  root.querySelector("header").append(toggle);
  const credit = document.createElement("p");
  credit.id = "sd-music-credit";
  const source = document.createElement("a");
  const license = document.createElement("a");
  root.append(audio, credit);
  const preload = document.createElement("link");
  preload.rel = "prefetch";
  preload.as = "audio";

  const lastHeard = new Map();
  let field, track, loaded, enabled = false, playRequest = 0;

  function paint(error = "") {
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.title = error || (enabled ? "Mute " + track.title : "Play battlefield music");
    credit.hidden = !enabled && !error;
    if (error) credit.textContent = error;
    else if (enabled) {
      source.textContent = track.title + " · " + track.artist;
      source.href = track.source;
      license.textContent = track.license;
      license.href = licenses[track.license];
      credit.replaceChildren(source, " · ", license);
    }
    if (credit.hidden) toggle.removeAttribute("aria-describedby");
    else toggle.setAttribute("aria-describedby", credit.id);
  }

  function failed() {
    enabled = false;
    loaded = null;
    ++playRequest;
    audio.pause();
    paint("Music could not play. Press Music to retry.");
  }

  function sync() {
    const request = ++playRequest;
    if (!enabled || !track || root.hidden || document.hidden) {
      audio.pause();
      return;
    }
    if (loaded !== track) {
      loaded = track;
      audio.loop = !track.loop;
      audio.src = recordingUrl(track.id);
    }
    audio.play().then(() => {
      if (request === playRequest) lastHeard.set(field, track);
    }, () => {
      if (request === playRequest) failed();
    });
  }

  // Older static hosts cannot seek into the middle of a recording. The artist's
  // separate loop repeats natively on the same gesture-unlocked player.
  audio.addEventListener("timeupdate", () => {
    if (!__CVW_FIELD_RECORDINGS__ && enabled && loaded?.loop && !audio.loop &&
        !preload.isConnected && audio.duration - audio.currentTime < 15) {
      preload.href = recordingUrl(loaded.loop);
      document.head.append(preload);
    }
  });
  audio.addEventListener("ended", () => {
    if (!audio.ended || audio.loop || !loaded?.loop) return;
    audio.loop = true;
    audio.src = recordingUrl(loaded.loop);
    sync();
  });
  audio.addEventListener("error", () => { if (enabled && loaded && audio.error) failed(); });
  toggle.addEventListener("click", () => {
    if (!track) return;
    enabled = !enabled;
    paint();
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => { ++playRequest; audio.pause(); });
  window.addEventListener("pageshow", sync);
  // All Camp, book and side-deck exits go through the duel root's hidden state.
  new MutationObserver(sync).observe(root, {attributes: true, attributeFilter: ["hidden"]});
  paint();

  return function beginDeal(id) {
    field = Object.hasOwn(tracks, id) ? id : "boot-hill";
    const choices = tracks[field];
    track = choices[(choices.indexOf(lastHeard.get(field)) + 1) % choices.length];
    if (loaded === track && !audio.ended) {
      // On a field with one score, let the phrase carry across an immediate rematch.
      sync();
      return;
    }
    if (loaded) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      loaded = null;
    }
    preload.remove();
    paint();
    sync();
  };
}
