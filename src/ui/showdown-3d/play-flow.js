import {TRAIL} from "../../game/showdown/trail.js";
import {attackSprite} from "./attack-gallery.js";
import {EVEN_FIGHT_MODES} from "../../match/showdown-even-fight.js";

const PAGE_SIZE = 3;

export function mountPlayFlow(board, {titleLaunch, getTrail, onCampaign, onEvenFight, onAttackCharge, onCamp}) {
  const launch = document.createElement("button");
  launch.type = "button";
  launch.className = "frontier-play-launch";
  launch.textContent = "Play";
  board.querySelector("header").prepend(launch);

  const room = document.createElement("dialog");
  room.id = "frontier-play";
  room.className = "frontier-play";
  room.setAttribute("aria-labelledby", "frontier-play-title");
  room.innerHTML = `
    <header class="play-flow-header">
      <button type="button" data-flow="back" aria-label="Close Play">×</button>
      <h2 id="frontier-play-title">Play</h2>
    </header>
    <div class="play-flow-body"></div>`;
  document.body.append(room);
  const heading = room.querySelector("h2");
  const back = room.querySelector('[data-flow="back"]');
  const body = room.querySelector(".play-flow-body");
  let mode, rules, page;

  function showModes() {
    mode = null;
    heading.textContent = "Play";
    back.textContent = "×";
    back.setAttribute("aria-label", "Close Play");
    body.innerHTML = `
      <div class="play-flow-modes">
        <button type="button" data-mode="campaign">
          <strong>Campaign</strong><span>Ride the Trail and earn cards.</span>
        </button>
        <button type="button" data-mode="even">
          <strong>Even Fight</strong><span>Pick a field and play with fixed decks.</span>
        </button>
        <button type="button" data-mode="charge">
          <strong>Attack Charge trial</strong><span>Try moves that charge over your turns.</span>
        </button>
      </div>`;
    body.querySelector('[data-mode="campaign"]').prepend(attackSprite("cowboy-hat"));
    body.querySelector('[data-mode="even"]').prepend(attackSprite("wizard-hat"));
  }

  function showChargeSides() {
    heading.textContent = "Attack Charge trial";
    back.textContent = "←";
    back.setAttribute("aria-label", "Back to modes");
    body.innerHTML = `<div class="play-flow-modes">
      <button type="button" data-charge-side="cowboy"><strong>Cowboys</strong></button>
      <button type="button" data-charge-side="wizard"><strong>Wizards</strong></button>
    </div>`;
    for (const button of body.querySelectorAll("[data-charge-side]")) {
      button.prepend(attackSprite(`${button.dataset.chargeSide}-hat`));
    }
    body.querySelector("button").focus();
  }

  function showStages(focus) {
    const campaign = mode === "campaign";
    const {wins, duel, offer} = getTrail();
    const stages = TRAIL.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    heading.textContent = campaign ? "Campaign" : "Even Fight";
    back.textContent = "←";
    back.setAttribute("aria-label", "Back to modes");
    const tiles = stages.map(({id, name}, i) => {
      const index = page * PAGE_SIZE + i;
      const state = !campaign ? "open" : index < wins ? "cleared" : index > wins ? "locked" : duel ? "current" : "reward";
      const label = {open: "Play", current: "Play", cleared: "Cleared", locked: "Locked", reward: "Claim reward"}[state];
      return `<button type="button" class="play-flow-stage" data-stage="${id}" data-state="${state}"
          style="--stage-art:var(--frontier-${id})" ${["open", "current"].includes(state) ? "" : "disabled"}
          aria-label="${name}, ${label}">
        <span class="play-flow-picture" aria-hidden="true"></span>
        <span class="play-flow-ticket"><strong>${name}</strong><small>${label}</small></span>
      </button>`;
    }).join("");
    body.innerHTML = `
      ${campaign ? "" : `<label class="play-flow-rules">Match
        <select aria-label="Even Fight match type">${Object.entries(EVEN_FIGHT_MODES).map(([id, option]) =>
          `<option value="${id}" ${rules === id ? "selected" : ""}>${option.label}</option>`).join("")}</select>
      </label>`}
      <div class="play-flow-stages" role="group" aria-label="Battlefields">${tiles}</div>
      <footer class="play-flow-pager">
        <button type="button" data-flow="prev" aria-label="Previous battlefields" ${page === 0 ? "disabled" : ""}>←</button>
        <span role="status">${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, TRAIL.length)} / ${TRAIL.length}</span>
        <button type="button" data-flow="next" aria-label="Next battlefields"
          ${(page + 1) * PAGE_SIZE >= TRAIL.length ? "disabled" : ""}>→</button>
      </footer>${campaign && !duel ? `<button class="play-flow-camp" type="button" data-flow="camp">${offer ? "Claim reward in Camp" : "Open Camp"}</button>` : ""}`;
    (body.querySelector(focus) ?? back).focus();
  }

  function goBack() {
    if (!mode) return room.close();
    const previous = mode;
    showModes();
    body.querySelector(`[data-mode="${previous}"]`).focus();
  }

  function openModes(opener) {
    room.toggleAttribute("data-title-flow", opener !== launch);
    showModes();
    rules = "1";
    room.showModal();
    body.querySelector("button").focus();
  }
  for (const opener of [launch, titleLaunch].filter(Boolean)) {
    opener.setAttribute("aria-haspopup", "dialog");
    opener.setAttribute("aria-controls", room.id);
    opener.addEventListener("click", () => openModes(opener));
  }
  back.addEventListener("click", goBack);
  room.addEventListener("cancel", (event) => {
    event.preventDefault();
    goBack();
  });
  body.addEventListener("change", (event) => {
    if (event.target.matches("select")) rules = event.target.value;
  });
  body.addEventListener("click", (event) => {
    const button = event.target.closest("button:not(:disabled)");
    if (!button) return;
    const {mode: selected, stage, flow, chargeSide} = button.dataset;
    if (selected) {
      mode = selected;
      if (mode === "charge") return showChargeSides();
      const wins = selected === "campaign" ? Math.min(getTrail().wins, TRAIL.length - 1) : 0;
      page = Math.floor(wins / PAGE_SIZE);
      showStages(".play-flow-stage:not(:disabled)");
    } else if (chargeSide) {
      room.close();
      onAttackCharge(chargeSide, event.detail === 0);
    } else if (flow === "prev" || flow === "next") {
      const direction = flow === "prev" ? -1 : 1;
      page += direction;
      showStages(`[data-flow="${flow}"]:not(:disabled), .play-flow-stage:not(:disabled), [data-flow="${direction < 0 ? "next" : "prev"}"]:not(:disabled)`);
    } else if (flow === "camp") {
      room.close();
      onCamp();
    } else if (stage) {
      room.close();
      const keyboard = event.detail === 0;
      if (mode === "campaign") onCampaign(stage, keyboard);
      else onEvenFight(rules, stage, keyboard);
    }
  });
  return openModes;
}
