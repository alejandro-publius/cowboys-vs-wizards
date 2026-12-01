import {cardOf} from "billy-baseline-public/cards.js";
import {presentEvent} from "billy-baseline-public/presenter.js";

const factions = {cowboy: "Cowboys", wizard: "Wizards"};
const names = {baseline: "Baseline", candidate: "Candidate"};
const pieces = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const element = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};

export function preparePanels(attacks, source) {
  for (const [side, title] of Object.entries(names)) {
    const panel = document.getElementById(side);
    panel.append(document.getElementById("panel-template").content.cloneNode(true));
    const heading = panel.querySelector("h4");
    heading.id = `${side}-title`;
    heading.textContent = title;
    panel.querySelector(".variant").textContent = `Billy · ${attacks[side]} attack`;
    panel.querySelector("caption").textContent = `${title} board, Cowboy seat`;
  }
  document.getElementById("from-attack").textContent = attacks.baseline;
  document.getElementById("to-attack").textContent = attacks.candidate;
  const fields = document.getElementById("rule-sources");
  for (const [label, value] of [["Rules commit", source.commit], ["Baseline card SHA-256", source.cardHashes[0]],
    ["Candidate card SHA-256", source.cardHashes[1]]]) {
    fields.append(element("dt", label), element("dd", value));
  }
  document.getElementById("rules-link").href =
    `https://github.com/alejandro-publius/cowboys-vs-wizards/blob/${source.commit}/src/game/showdown/rules.js`;
}

function boardRow(label, cells) {
  const row = document.createElement("tr");
  const heading = element("th", label);
  heading.scope = "row";
  row.append(heading);
  for (const cell of cells) {
    const td = document.createElement("td");
    td.append(cell);
    row.append(td);
  }
  return row;
}

function troopCell(troop) {
  if (!troop) {
    const empty = element("span", "Empty");
    empty.className = "empty";
    return empty;
  }
  const troopName = element("span", cardOf(troop.cardId)?.name ?? troop.cardId);
  const detail = [pieces(troop.health, "orb")];
  if (troop.cover) detail.push("In cover");
  if (troop.stunned) detail.push("Stunned");
  troopName.append(element("small", detail.join(" · ")));
  return troopName;
}

export function drawPanel(id, replay, move) {
  const panel = document.getElementById(id);
  const end = replay.steps.at(-1)?.view ?? replay.initialView;
  const finished = move > replay.steps.length;
  const step = replay.steps[move - 1];
  const view = step?.view ?? (finished ? end : replay.initialView);
  const events = step?.events ?? [];
  const winner = factions[replay.result?.winner];
  const outcome = !replay.result ? "Unfinished" : winner ? `${winner} win` : "Draw";
  panel.querySelector(".ending strong").textContent = `${outcome} · Turn ${end.turn}`;
  let action = `Opening · Turn ${view.turn} · ${factions[view.active]}`;
  if (finished) {
    action = `Recording ended at move ${replay.steps.length} · Turn ${end.turn}`;
  } else if (step) {
    const actor = (replay.steps[move - 2]?.view ?? replay.initialView).active;
    const verb = step.actionType === "end" ? "End turn" : step.actionType;
    action = `Turn ${step.turn} · ${factions[actor]} · ${verb}`;
  }
  panel.querySelector(".action").textContent = action;
  const zones = [view.sides.cowboy, view.sides.wizard];
  const rows = [boardRow("Base orbs", zones.map(side => `${side.base} / ${side.baseMax}`))];
  for (let slot = 0; slot < zones[0].board.length; slot++) {
    rows.push(boardRow(`Slot ${slot + 1}`, zones.map(side => troopCell(side.board[slot]))));
  }
  rows.push(boardRow("Hand · traps", zones.map(side => `${side.handCount} · ${side.trapCount}`)));
  panel.querySelector("tbody").replaceChildren(...rows);
  const lines = events.map(event => element("li", presentEvent(event)));
  if (!lines.length) {
    const empty = element("li", finished ? "No further recorded actions." : "No public events.");
    empty.className = "empty";
    lines.push(empty);
  }
  panel.querySelector(".events").replaceChildren(...lines);
  panel.querySelector("pre").textContent = JSON.stringify({events, view}, null, 2);
}
