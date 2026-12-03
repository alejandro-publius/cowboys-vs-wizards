import {SAVE_KEY} from "../game/showdown/campaign-store.js";
import {leaderboard} from "../game/showdown/leaderboard.js";
import {PAGE_BUILD, PLAYTEST_KEY} from "../match/showdown-playtest.js";
import {bestChallenge, challengeLink, challengeProblem, personalChallengeBest, readChallenge} from "../match/showdown-leaderboard-challenge.js";

const PAGE_SIZE = 10;

// Both versions of Camp read the same finished duels. Opening a board never writes a score.
// A shared challenge starts only through the Camp's own onDuel, as a Trail tile would.
export function mountLeaderboard(board, playtest, {campaign, writeCamp, onDuel}) {
  if (typeof playtest?.entries !== "function") {
    board.hidden = true;
    return () => {};
  }
  board.insertAdjacentHTML("beforeend", `
    <p class="sd-note">Solo Cowboy wins on this device, ranked by fewest turns.</p>
    <section class="leaderboard-challenge" aria-labelledby="camp-challenge-title" hidden>
      <h3 id="camp-challenge-title">Shared challenge</h3>
      <p data-challenge-score></p><p data-challenge-comparison></p>
      <p data-challenge-start tabindex="-1" hidden></p>
      <button type="button" data-play-challenge hidden>Play this challenge</button>
      <small>Uses your campaign deck and bonuses.</small>
    </section>
    <p id="camp-leaderboard-empty">Win a campaign duel to post your first score.</p>
    <div id="camp-leaderboard-results" hidden>
      <label for="camp-leaderboard-group">Encounter and build</label>
      <select id="camp-leaderboard-group"></select>
      <table class="sd-ledger-table"><caption>Winning runs</caption>
        <thead><tr><th scope="col">Rank</th><th scope="col">Turns</th><th scope="col">Deal seed</th></tr></thead>
        <tbody id="camp-leaderboard-rows"></tbody>
      </table>
      <button type="button" aria-controls="camp-leaderboard-rows" aria-expanded="false" hidden></button>
      <button type="button" data-copy-challenge hidden>Copy challenge link</button>
      <span data-challenge-status role="status"></span>
      <input data-challenge-link aria-label="Challenge link" readonly hidden>
    </div>`);
  const select = board.querySelector("select");
  const rows = board.querySelector("tbody");
  const more = board.querySelector('[aria-controls="camp-leaderboard-rows"]');
  const results = board.querySelector("#camp-leaderboard-results");
  const empty = board.querySelector("#camp-leaderboard-empty");
  const copy = board.querySelector("[data-copy-challenge]");
  const linkInput = board.querySelector("[data-challenge-link]");
  const status = board.querySelector("[data-challenge-status]");
  const startNote = board.querySelector("[data-challenge-start]");
  const play = board.querySelector("[data-play-challenge]");
  let challengeAddress;
  let challenge;
  let displayedCareer;
  let groups = [];
  let expanded = false;

  function showRuns() {
    const scores = groups[select.selectedIndex]?.rows ?? [];
    const visible = expanded ? scores : scores.filter(score => score.rank <= PAGE_SIZE);
    const fragment = document.createDocumentFragment();
    for (const score of visible) {
      const row = document.createElement("tr");
      for (const value of [score.rank, score.turns, score.seed ?? "Unrecorded"]) {
        const cell = row.insertCell();
        cell.textContent = String(value);
      }
      fragment.append(row);
    }
    rows.replaceChildren(fragment);
    more.hidden = scores.length === 0 || scores.at(-1).rank <= PAGE_SIZE;
    more.setAttribute("aria-expanded", String(expanded));
    more.textContent = expanded ? "Show top 10" : `Show all ${scores.length} scores`;
    copy.hidden = !bestChallenge(groups[select.selectedIndex]);
    linkInput.hidden = true;
    status.textContent = "";
  }

  function refresh() {
    challengeAddress = window.location.href;
    challenge = readChallenge(new URL(challengeAddress));
    const previous = groups[select.selectedIndex];
    groups = leaderboard(playtest.entries());
    select.replaceChildren(...groups.map((group, index) => new Option(
      `${group.name} · ${group.build ? "Build " + group.build : "Build unrecorded"}${group.duel ? "" : " · Legacy log"}`, String(index)
    )));
    const preserved = previous ? groups.findIndex(group =>
      group.duel === previous.duel && group.name === previous.name && group.build === previous.build) : -1;
    if (preserved >= 0) select.selectedIndex = preserved;
    else expanded = false;
    empty.hidden = groups.length > 0;
    results.hidden = groups.length === 0;
    board.querySelector(".leaderboard-challenge").hidden = !challenge;
    if (challenge) {
      board.querySelector("[data-challenge-score]").textContent =
        `${challenge.name} · ${challenge.turns} ${challenge.turns === 1 ? "turn" : "turns"} reported · Seed ${challenge.seed} · Build ${challenge.build}`;
      const best = personalChallengeBest(groups, challenge);
      board.querySelector("[data-challenge-comparison]").textContent = best === null
        ? "Your board has no win for this encounter, build and seed yet."
        : `Your best on this seed is ${best} ${best === 1 ? "turn" : "turns"}.`;
      displayedCareer = campaign.readSnapshot();
      const problem = challengeProblem(challenge, PAGE_BUILD, displayedCareer.progress);
      startNote.textContent = problem ?? "";
      startNote.hidden = !problem;
      play.hidden = Boolean(problem);
    }
    showRuns();
  }

  select.addEventListener("change", () => { expanded = false; showRuns(); });
  more.addEventListener("click", () => { expanded = !expanded; showRuns(); });
  copy.addEventListener("click", async () => {
    const canonical = document.querySelector('link[rel="canonical"]')?.href ?? window.location.href;
    const link = challengeLink(canonical, bestChallenge(groups[select.selectedIndex]));
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      status.textContent = "Challenge link copied.";
    } catch {
      linkInput.value = link;
      linkInput.hidden = false;
      linkInput.focus();
      linkInput.select();
      status.textContent = "Copy the selected challenge link.";
    }
  });
  // The board can predate another tab's save: reload the career (a change skips this click, as any stale Camp action)
  // and recheck before the normal Camp start, which deals the link's seed from the page address.
  play.addEventListener("click", () => writeCamp(() => {
    if (!play.getClientRects().length) return; // the Camp was left while another tab held the save
    if (!challenge || window.location.href !== challengeAddress) return refresh();
    campaign.refresh(displayedCareer);
    if (challengeProblem(challenge, PAGE_BUILD, campaign.progress()) === null) return onDuel(challenge.duel, {});
    refresh();
    startNote.focus();
  }));
  window.addEventListener("hashchange", refresh);
  board.addEventListener("toggle", () => { if (board.open) refresh(); });
  window.addEventListener("storage", event => {
    if (board.open && (event.key === PLAYTEST_KEY || event.key === SAVE_KEY || event.key === null)) refresh();
  });
  return refresh;
}
