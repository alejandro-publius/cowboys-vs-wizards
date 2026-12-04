import {DEALS, readSeed} from "./balance-range.js";

const github = "https://github.com/alejandro-publius/cowboys-vs-wizards/blob/main/docs/evidence/";
const games = {
  showdown: {
    question: "What changes if Billy loses one attack?",
    description: "Kiro proposed cutting Billy’s attack from two to one. Run the historical duel with both cards on shuffles you choose.",
    before: "Billy · 2 attack", after: "Billy · 1 attack", seed: 726421019,
    evidence: "billy-seat-audit/README.md", source: "Read the separate 100,000-duel Billy audit",
  },
  poker: {
    question: "What if the Cowboy stops keeping all five cards?",
    description: "Compare keeping every card with the standard discard strategy. The Wizard uses the standard strategy in both versions.",
    before: "Keep all five", after: "Standard discards", seed: 501,
    evidence: "frontier-kit-two-games.md", source: "Read the published Poker policy comparison",
  },
};
const byId = id => document.getElementById(id);
const names = {cowboy: "Cowboys", wizard: "Wizards", draw: "Draw"};
const seatName = first => first === "cowboy" ? "Cowboy" : "Wizard";

// Keep the engines and worker in the downloadable HTML. The worker is disposed after each request.
// https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers#embedded_workers
export async function runSimulation(request) {
  const script = new Blob([byId("simulation-worker").textContent], {type: "text/javascript"});
  const url = URL.createObjectURL(script);
  let worker;
  try {
    worker = new Worker(url);
    return await new Promise((resolve, reject) => {
      worker.onmessage = ({data}) => data.error ? reject(new Error(data.error)) : resolve(data.result);
      worker.onerror = event => reject(new Error(event.message || "The simulation could not run in this browser."));
      worker.postMessage(request);
    });
  } finally {
    worker?.terminate();
    URL.revokeObjectURL(url);
  }
}

function resultLink(game, row, text) {
  const link = document.createElement("a");
  if (game === "showdown") {
    link.href = `?deal=${row.seed}&first=${row.first}`;
  } else {
    const poker = location.protocol === "file:"
      ? "https://alejandro-publius.github.io/cowboys-vs-wizards/poker/" : "../poker/";
    link.href = `${poker}?seed=${row.seed}&first=${row.first}`;
  }
  link.textContent = text;
  return link;
}

function showResult(game, result) {
  const {gamesPerArm, baseline, candidate, switchedWinners, rows} = result;
  const config = games[game];
  byId("lab-before").textContent = config.before;
  byId("lab-after").textContent = config.after;
  byId("lab-finding").textContent = `${switchedWinners} of ${gamesPerArm} matchups changed winner`;
  byId("lab-scope").textContent = `Seeds ${rows[0].seed}–${rows.at(-1).seed} · ${gamesPerArm} bot games per version`;
  const totals = document.querySelector(".lab-totals tbody");
  totals.replaceChildren();
  for (const [label, original, proposed] of [
    ["Cowboy wins", baseline.wins.cowboy, candidate.wins.cowboy],
    ["Wizard wins", baseline.wins.wizard, candidate.wins.wizard],
    ["Draws", baseline.draws, candidate.draws],
    ["Opening player wins", baseline.firstWins, candidate.firstWins],
  ]) {
    const tr = totals.insertRow();
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = label;
    tr.append(heading);
    for (const wins of [original, proposed]) {
      tr.insertCell().textContent = `${wins}/${gamesPerArm} (${(100 * wins / gamesPerArm).toFixed(1)}%)`;
    }
  }
  const firstChange = rows.find(row => row.baseline.winner !== row.candidate.winner);
  const example = firstChange ?? rows[0];
  const exampleOutcome = firstChange
    ? `Winner changed from ${names[example.baseline.winner]} to ${names[example.candidate.winner]}.`
    : "Both versions gave the same outcome in every matchup.";
  byId("lab-example").replaceChildren(`${exampleOutcome} Seed ${example.seed}, ${seatName(example.first)} first. `,
    resultLink(game, example, game === "showdown" ? "Inspect this duel" : "Play this hand"));

  const pairs = document.querySelector(".lab-pairs tbody");
  pairs.replaceChildren();
  for (const row of rows) {
    const tr = pairs.insertRow();
    const link = resultLink(game, row, String(row.seed));
    link.setAttribute("aria-label", `${game === "showdown" ? "Inspect duel" : "Play hand"} ${row.seed}, ${seatName(row.first)} first`);
    tr.insertCell().append(link);
    tr.insertCell().textContent = seatName(row.first);
    tr.insertCell().textContent = names[row.baseline.winner];
    tr.insertCell().textContent = names[row.candidate.winner];
  }
  document.querySelector(".lab-pairs").open = false;
  byId("lab-result").hidden = false;
}

export function openBalanceLab(params) {
  const form = byId("lab-form"), gameInput = byId("lab-game"), seedInput = byId("lab-seed");
  const status = byId("lab-status");
  byId("inspector-view").hidden = true;
  byId("lab-view").hidden = false;
  byId("page-title").textContent = "Balance Lab";
  document.title = "Balance Lab · Frontier Kit";
  byId("replay-link").removeAttribute("aria-current");
  byId("lab-link").setAttribute("aria-current", "page");
  gameInput.value = params.get("lab") === "poker" ? "poker" : "showdown";
  seedInput.value = params.get("seed") ?? games[gameInput.value].seed;

  function reset() {
    byId("lab-result").hidden = true;
    status.textContent = "";
    const config = games[gameInput.value];
    byId("lab-question").textContent = config.question;
    byId("lab-description").textContent = config.description;
    if (gameInput.value === "showdown") {
      const shot = document.createElement("a");
      shot.href = byId("replay-link").href;
      shot.textContent = "See Billy’s shot at move 23";
      byId("lab-sample").replaceChildren(shot,
        ". The same shot drops Bone Wall at two attack and leaves it with one orb at one attack.");
    } else {
      byId("lab-sample").replaceChildren(resultLink("poker", {seed: 501, first: "cowboy"}, "Play the sample hand"),
        ". Seed 501, Cowboy first.");
    }
    byId("lab-evidence").href = github + config.evidence;
    byId("lab-evidence").textContent = config.source;
  }

  async function run() {
    const game = gameInput.value;
    reset();
    for (const field of form.elements) field.disabled = true;
    try {
      const seed = readSeed(seedInput.value, DEALS);
      status.textContent = "Playing 64 bot games…";
      const result = await runSimulation({type: "cohort", game, seed});
      showResult(game, result);
      status.textContent = "Comparison complete.";
      const url = new URL(location.href);
      url.search = new URLSearchParams({lab: game, seed: String(seed)});
      url.hash = "";
      // Some file viewers restrict history changes. The offline comparison still works.
      try { history.replaceState(null, "", url); } catch {}
    } catch (error) {
      status.textContent = error.message;
    } finally {
      for (const field of form.elements) field.disabled = false;
    }
  }
  form.addEventListener("input", reset);
  form.addEventListener("submit", event => { event.preventDefault(); void run(); });
  reset();
  if (params.has("seed")) void run();
}
