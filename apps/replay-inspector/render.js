import {cardOf} from "billy-baseline-public/cards.js";
import {presentEvent} from "billy-baseline-public/presenter.js";

const factions = {cowboy: "Cowboys", wizard: "Wizards"};
const names = {baseline: "Original rule", candidate: "Proposed rule"};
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
    panel.querySelector("h4").textContent = title;
    panel.querySelector(".variant").textContent = `Billy · ${attacks[side]} attack`;
    panel.querySelector("caption").textContent = `${title} board, Cowboy seat`;
  }
  document.getElementById("from-attack").textContent = attacks.baseline;
  document.getElementById("to-attack").textContent = attacks.candidate;
  const fields = document.getElementById("rule-sources");
  for (const [label, value] of [["Rules commit", source.commit], ["Original card SHA-256", source.cardHashes[0]],
    ["Proposed card SHA-256", source.cardHashes[1]]]) {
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
    const [title, detail] = cell.split("\n");
    td.textContent = title;
    if (detail) td.append(element("small", detail));
    if (title === "Empty") td.className = "empty";
    row.append(td);
  }
  return row;
}

const cardName = id => cardOf(id)?.name ?? id;

function troopText(troop, other) {
  if (!troop) return "Empty";
  const detail = [pieces(troop.health, "orb")];
  if (troop.cover) detail.push("In cover");
  if (troop.stunned) detail.push("Stunned");
  if (troop.gear.length) detail.push(troop.gear.map(cardName).join(", "));
  // Distinguish copies of the same card and less visible differences in their state.
  if (other && cardName(other.cardId) === cardName(troop.cardId)) {
    if (troop.cardId !== other.cardId) detail.push(troop.cardId);
    if (troop.attacked !== other.attacked) detail.push(troop.attacked ? "Has attacked" : "Has not attacked");
    if (troop.ready !== other.ready) detail.push(troop.ready ? "Ready on arrival" : "Waits on arrival");
    if (troop.arrived !== other.arrived) detail.push(`Arrived turn ${troop.arrived}`);
    if (troop.gear.join() !== other.gear.join() && troop.gear.map(cardName).join() === other.gear.map(cardName).join()) {
      detail.push(troop.gear.join(", "));
    }
  }
  return `${cardName(troop.cardId)}\n${detail.join(" · ")}`;
}

function atMove(replay, move) {
  const end = replay.steps.at(-1)?.view ?? replay.initialView;
  const finished = move > replay.steps.length;
  const step = replay.steps[move - 1];
  const view = step?.view ?? (finished ? end : replay.initialView);
  const winner = factions[replay.result?.winner];
  const outcome = !replay.result ? "Unfinished" : winner ? `${winner} win` : "Draw";
  let action = `Opening · Turn ${view.turn} · ${factions[view.active]}`;
  if (finished) {
    action = `Recording ended at move ${replay.steps.length} · Turn ${end.turn}`;
  } else if (step) {
    const actor = (replay.steps[move - 2]?.view ?? replay.initialView).active;
    const verb = step.actionType === "end" ? "End turn" : step.actionType;
    action = `Turn ${step.turn} · ${factions[actor]} · ${verb}`;
  }
  return {view, events: step?.events ?? [], finished, action, ending: `${outcome} · Turn ${end.turn}`};
}

function boardValues(view, peer) {
  const zones = [view.sides.cowboy, view.sides.wizard];
  const peers = [peer.sides.cowboy, peer.sides.wizard];
  return [
    ["Base orbs", zones.map(side => `${side.base} / ${side.baseMax}`)],
    ...zones[0].board.map((_, slot) => [`Slot ${slot + 1}`,
      zones.map((side, i) => troopText(side.board[slot], peers[i].board[slot]))]),
    ["Hand · traps", zones.map(side => `${side.handCount} · ${side.trapCount}`)],
  ];
}

function drawPanel(id, frame, peer, rows) {
  const {view, events, finished, action, ending} = frame;
  const panel = document.getElementById(id);
  panel.querySelector(".ending strong").textContent = ending;
  const actionNode = panel.querySelector(".action");
  actionNode.textContent = action;
  actionNode.classList.toggle("changed", action !== peer.action);
  panel.querySelector("tbody").replaceChildren(...rows);
  const lines = events.map(event => element("li", presentEvent(event)));
  if (!lines.length) {
    const empty = element("li", finished ? "No further recorded actions." : "No public events.");
    empty.className = "empty";
    lines.push(empty);
  }
  panel.querySelector(".events").replaceChildren(...lines);
  panel.querySelector("pre").textContent = JSON.stringify({events, view}, null, 2);
  return lines;
}

export function drawComparison(comparison, move, first) {
  const left = atMove(comparison.baseline, move), right = atMove(comparison.candidate, move);
  const boards = [boardValues(left.view, right.view), boardValues(right.view, left.view)];
  const rows = boards.map(board => board.map(([label, values]) => boardRow(label, values)));
  const changes = [];
  if (first && left.action !== right.action) changes.push(boardRow("Action", [left.action, right.action]));
  for (const [r, [label]] of boards[0].entries()) {
    for (const [i, faction] of Object.values(factions).entries()) {
      const values = boards.map(board => board[r][1][i]);
      if (values[0] === values[1]) continue;
      for (const panelRows of rows) panelRows[r].cells[i + 1].classList.add("changed");
      if (first) changes.push(boardRow(`${faction} · ${label}`, values));
    }
  }
  const lines = [drawPanel("baseline", left, right, rows[0]), drawPanel("candidate", right, left, rows[1])];
  for (let i = 0; i < Math.max(left.events.length, right.events.length); i++) {
    const events = [left.events[i], right.events[i]];
    if (JSON.stringify(events[0]) === JSON.stringify(events[1])) continue;
    const labels = lines.map((list, j) => events[j] ? list[i].textContent : "No event");
    // Two public events can read identically when only their instance IDs or counts differ.
    if (labels[0] === labels[1]) {
      const keys = [...new Set(events.flatMap(Object.keys))].filter(key => events[0][key] !== events[1][key]);
      events.forEach((event, j) => labels[j] += "\n" + keys.map(key => `${key}: ${event[key] ?? "—"}`).join(" · "));
    }
    for (const [j, list] of lines.entries()) {
      if (!events[j]) continue;
      list[i].classList.add("changed");
      list[i].textContent = labels[j];
    }
    if (first) {
      const [a, b] = events;
      const targetHealthOnly = a?.type === "attack" && b?.type === "attack" &&
        Number.isInteger(a.targetLeft) && Number.isInteger(b.targetLeft) && a.targetLeft !== b.targetLeft &&
        Object.keys({...a, ...b}).every(key => key === "targetLeft" || a[key] === b[key]);
      if (targetHealthOnly) {
        changes.push(boardRow(`${cardName(a.cardId)} attacked ${cardName(a.target)}`,
          events.map(event => `${pieces(event.targetLeft, "orb")} left`)));
      } else {
        changes.push(boardRow(`Public event ${i + 1}`, labels));
      }
    }
  }
  const sheet = document.getElementById("difference");
  sheet.hidden = !first;
  if (!first) return;
  sheet.querySelector("tbody").replaceChildren(...changes);
  sheet.querySelector("table").hidden = !changes.length;
  const note = sheet.querySelector("p");
  note.hidden = Boolean(changes.length);
  note.textContent = comparison.firstDivergence?.kind === "action"
    ? "Different actions produced matching board cells and public events."
    : "The displayed board cells and public events match at this move.";
}
