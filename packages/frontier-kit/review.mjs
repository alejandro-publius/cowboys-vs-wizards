import {resolve} from "node:path";
import {fieldMixReview} from "./field-mix.mjs";

// All values displayed in a job summary come from a submitted study. Keep labels on one
// line, as literal text, even when the game has punctuation in its deck or map names.
function label(value, field) {
  if (typeof value !== "string" || !value.trim() || /[\x00-\x1f\x7f]/u.test(value)) {
    throw new Error(`${field} must be non-empty, single-line text`);
  }
  return value.trim().replace(/[&<>\\"'`*_~[\]()|!#@]/gu, c => `&#${c.codePointAt(0)};`);
}

const percent = (n, total) => 100 * n / total;
const pct = value => `${value.toFixed(2)}%`;
function delta(before, after) {
  const change = after - before;
  return `${change > 0 ? "+" : ""}${change.toFixed(2)} pp`;
}
const transition = (before, after, format = String) => `${format(before)} → ${format(after)}`;

function median(values) {
  values.sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
}

function pairedShift(rows, firstSide) {
  // The two opening seats share a seed. Count one independent observation per deal.
  let sum = 0, squares = 0;
  const seats = [{before: 0, after: 0}, {before: 0, after: 0}];
  for (let i = 0; i < rows.length; i += 2) {
    let difference = 0;
    for (let seat = 0; seat < 2; seat++) {
      const row = rows[i + seat];
      const before = Number(row.baseline.winner === firstSide);
      const after = Number(row.candidate.winner === firstSide);
      seats[seat].before += before;
      seats[seat].after += after;
      difference += (after - before) / 2;
    }
    sum += difference;
    squares += difference * difference;
  }
  const deals = rows.length / 2;
  const change = 100 * sum / deals;
  const residual = Math.max(0, squares - sum * sum / deals);
  let interval = "Too few deals for an approximation";
  if (deals >= 30 && residual === 0) interval = "No variation in the observed seed effects";
  if (deals >= 30 && residual > 0) {
    const margin = 196 * Math.sqrt(residual / (deals - 1) / deals);
    interval = `${Math.max(-100, change - margin).toFixed(2)} to ${Math.min(100, change + margin).toFixed(2)} pp`;
  }
  return {seats, deals, interval};
}

function environment(group) {
  if (!group || !Array.isArray(group.decks) || group.decks.length !== 2) {
    throw new Error("Each environment needs two deck names in the same order as its plan.sides");
  }
  const decks = group.decks.map(value => label(value, "deck"));
  const map = label(group.map, "map");
  const name = `${decks[0]} vs ${decks[1]} · ${map}`;
  return {name, key: JSON.stringify([decks, map])};
}

function scope(group, folder, evaluate) {
  const {name, key} = environment(group);
  try {
    const {report, rows} = evaluate(resolve(folder, group.plan), resolve(folder, group.evidence));
    const pace = ["baseline", "candidate"].map(arm => median(rows.map(row => row[arm].endTurn)));
    // The gate has already validated both seats of every seed and normalized null/draw.
    const flip = rows.find(row => (row.baseline.winner ?? "draw") !== (row.candidate.winner ?? "draw"));
    return {name, key, report, pace, flip, shift: pairedShift(rows, report.sides[0])};
  } catch (error) {
    throw new Error(`${name}: ${error.message}`);
  }
}

function factionCheck(cohort, sides) {
  const shares = sides.map(side => `${side} ${pct(cohort.candidate.winSharePct[side])}`).join(", ");
  return `${cohort.checks["NSB-1"] ? "PASS" : "FAIL"} · ${shares}`;
}

function seatCheck(cohort) {
  const growth = cohort.seatSkewGrowthPp;
  return `${cohort.checks["NSB-2"] ? "PASS" : "FAIL"} · ${growth > 0 ? "+" : ""}${growth.toFixed(2)} pp`;
}

function rate(hits, total, name) {
  if (!Number.isSafeInteger(hits) || !Number.isSafeInteger(total) || hits < 0 || hits > total) {
    throw new Error(`Invalid event counts for ${name}`);
  }
  return {hits, total, value: total ? percent(hits, total) : null};
}

function counted(sample) {
  if (!sample) return "Unmeasured";
  return sample.total ? `${sample.hits}/${sample.total} (${pct(sample.value)})` : "No observations";
}

function changeInRate(before, after) {
  if (before?.value == null || after?.value == null) return "Unmeasured";
  return delta(before.value, after.value);
}

function fieldShare(field) {
  if (field === undefined) return ["**Field share:** Unmeasured. These scheduled matchups do not record which decks players chose."];
  const source = label(field?.source, "field.source");
  const beforeWindow = label(field.beforeWindow, "field.beforeWindow");
  const afterWindow = label(field.afterWindow, "field.afterWindow");
  if (!Array.isArray(field.decks) || !field.decks.length) throw new Error("field.decks must include all observed deck selections");
  const names = new Set();
  let before = 0, after = 0;
  const decks = field.decks.map(entry => {
    const name = label(entry?.name, "field deck name");
    if (names.has(name)) throw new Error("Duplicate deck in field counts");
    names.add(name);
    for (const count of [entry.before, entry.after]) {
      if (!Number.isSafeInteger(count) || count < 0) throw new Error("Field counts must be nonnegative whole selections");
    }
    before += entry.before;
    after += entry.after;
    let record;
    if (Object.hasOwn(entry, "afterWins")) {
      if (field.unit !== "human-chosen-deck-games") {
        throw new Error("field.decks[].afterWins requires a human-chosen-deck-games field from the same window");
      }
      record = rate(entry.afterWins, entry.after, `${name} field wins`);
    }
    return {name, before: entry.before, after: entry.after, record};
  });
  if (![before, after].every(n => Number.isSafeInteger(n) && n > 0)) throw new Error("Both observation windows need a positive, safe total");
  const lines = ["## Observed deck choices", "",
    `${source}. ${beforeWindow} (${before} selections) → ${afterWindow} (${after} selections).`, "",
    "| Deck | Before | After | Change |", "| --- | ---: | ---: | ---: |",
    ...decks.map(deck => {
      const a = percent(deck.before, before), b = percent(deck.after, after);
      return `| ${deck.name} | ${pct(a)} | ${pct(b)} | ${delta(a, b)} |`;
    })];
  if (field.unit === "human-chosen-deck-games") {
    lines.push("", "Deck watch in the later window. Review a named deck at 55% wins and 15% field share or higher.", "",
      "| Deck | Wins per deck game | Share of played deck seats | Deck watch |", "| --- | ---: | ---: | --- |");
    for (const deck of decks) {
      const share = rate(deck.after, after, "field share");
      let watch = "Unmeasured";
      if (deck.record?.value != null) {
        watch = deck.record.value >= 55 && share.value >= 15 ? "Review" : "Below joint benchmark";
      }
      lines.push(`| ${deck.name} | ${counted(deck.record)} | ${counted(share)} | ${watch} |`);
    }
  }
  return lines;
}

function cardRates(arm, card) {
  if (arm === undefined) return {};
  if (!arm || typeof arm !== "object" || Array.isArray(arm)) throw new Error(`Invalid observation window for ${card}`);
  const rates = {};
  for (const key of ["picks", "drawnWins"]) {
    if (Object.hasOwn(arm, key)) rates[key] = rate(arm[key]?.hits, arm[key]?.total, `${card} ${key}`);
  }
  if (Object.hasOwn(arm, "decks")) {
    const {total, wins, withCard, winsWithCard} = arm.decks ?? {};
    rates.all = rate(withCard, total, `${card} deck lists`);
    rates.winners = rate(winsWithCard, wins, `${card} winning lists`);
    // Winners and nonwinners must each fit inside the same pool of played lists.
    if (wins > total || winsWithCard > withCard || withCard - winsWithCard > total - wins) {
      throw new Error(`Inconsistent winning and total deck lists for ${card}`);
    }
  }
  return rates;
}

function cardChoices(cards) {
  if (cards === undefined) return [];
  if (!Array.isArray(cards)) throw new Error("cardEvidence must be an array");
  const lines = cards.length ? ["", "## Card choices and winning decks"] : [];
  for (const entry of cards) {
    const name = label(entry?.card, "cardEvidence.card");
    const scope = label(entry.scope, "cardEvidence.scope");
    const source = label(entry.source, "cardEvidence.source");
    const before = cardRates(entry.baseline, name), after = cardRates(entry.candidate, name);
    lines.push("", `### ${name}`, "", `${scope}. Observations from ${source}.`, "",
      "| Card measure | Before | After | Change |", "| --- | ---: | ---: | ---: |");
    for (const [key, title] of [
      ["picks", "Picked when offered"], ["winners", "Present in winning deck lists"],
      ["all", "Present in all deck lists"], ["drawnWins", "Owner wins when drawn"],
    ]) {
      lines.push(`| ${title} | ${counted(before[key])} | ${counted(after[key])} | ${changeInRate(before[key], after[key])} |`);
    }
    if (after.drawnWins?.value > 55) {
      lines.push("", "Card watch above 55% owner wins when drawn under the Showdown catalog rule. Compare the faction baseline and test a one-copy replacement.");
    }
  }
  return lines;
}

function signalsTable(signals, hasCardEvidence) {
  if (signals === undefined || (Array.isArray(signals) && signals.length === 0)) {
    if (hasCardEvidence) return ["Combos and opportunities to respond are unmeasured."];
    return ["Card use, combos and opportunities to respond are unmeasured. The paired results contain winners and ending turns."];
  }
  if (!Array.isArray(signals)) throw new Error("signals must be an array");
  const lines = ["## Card play and counterplay", "",
    "| Measured event | Eligible opportunities | Source | Before | After | Change |",
    "| --- | --- | --- | ---: | ---: | ---: |"];
  for (const signal of signals) {
    const title = label(signal?.name, "signal name");
    const eligible = label(signal.opportunities, "signal opportunities");
    const source = label(signal.source, "signal source");
    const [before, after] = [signal.baseline, signal.candidate].map(s => rate(s?.hits, s?.total, title));
    lines.push(`| ${title} | ${eligible} | ${source} | ${counted(before)} | ${counted(after)} | ${changeInRate(before, after)} |`);
  }
  return lines;
}

export function developerReview(study, folder, evaluate) {
  const change = label(study.change, "change");
  const baseline = label(study.baseline, "baseline");
  const candidate = label(study.candidate, "candidate");
  const pilots = label(study.pilots, "pilots");
  const matchups = study.matchups === undefined ? [] : study.matchups;
  if (!Array.isArray(matchups)) throw new Error("matchups must be an array");
  const reference = scope(study.reference, folder, evaluate);
  const groups = [reference, ...matchups.map(group => scope(group, folder, evaluate))];
  const {verdict, sides, policy, cohorts} = reference.report;
  const identities = new Set();
  for (const g of groups) {
    if (!sides.every((side, i) => g.report.sides[i] === side)) throw new Error("Use the same two side identifiers, in order, in every plan");
    if (identities.has(g.key)) throw new Error("Duplicate deck pairing and map");
    identities.add(g.key);
  }
  const expected = study.expectedMatchups === undefined ? [] : study.expectedMatchups;
  if (!Array.isArray(expected)) throw new Error("expectedMatchups must be an array");
  const missing = expected.map(environment).filter(group => !identities.has(group.key));
  const status = verdict === "REJECT" ? "REJECT" : missing.length ? "INCOMPLETE" : "PASS";
  const recommendation = {
    PASS: "**Decision: ready for designer review.**",
    REJECT: "**Decision: hold this change.**",
    INCOMPLETE: "**Decision: wait for the missing matchups.**",
  };
  const [first, second] = sides;
  // Absent `expansionEvidence` adds nothing, so older studies print exactly what they did before.
  const mixReview = fieldMixReview(study, folder, groups, sides, label);
  const lines = [`# Balance review · ${change}`, "", `${baseline} → **${candidate}**. Pilots: ${pilots}.`, "",
    recommendation[status],
    `Reference environment: ${reference.name}.`, "",
    "| Release check | Tuning | Holdout |", "| --- | --- | --- |",
    `| Each faction wins ${policy.band.join("–")}% | ${factionCheck(cohorts.tune, sides)} | ${factionCheck(cohorts.holdout, sides)} |`,
    `| Growth in opening-seat bias ≤ ${policy.seatTolerancePp} pp | ${seatCheck(cohorts.tune)} | ${seatCheck(cohorts.holdout)} |`,
    ...(missing.length ? ["", `**Missing planned evidence:** ${missing.map(group => group.name).join("; ")}.`] : []),
    "", "## Held-out matchups", "",
    `| Decks · map | Games per version | ${first} wins | Change | ${second} wins | Draws |`,
    "| --- | ---: | ---: | ---: | ---: | ---: |"];
  for (const g of groups) {
    const {gamesPerArm, baseline: a, candidate: b} = g.report.cohorts.holdout;
    lines.push(`| ${g.name} | ${gamesPerArm} | ${transition(a.winSharePct[first], b.winSharePct[first], pct)} | ${delta(a.winSharePct[first], b.winSharePct[first])} | ${transition(a.winSharePct[second], b.winSharePct[second], pct)} | ${transition(a.draws, b.draws)} |`);
  }
  lines.push("", "| Decks · map | Opening player wins | Median turns | Changed outcomes | First changed deal (seed / opener) |",
    "| --- | ---: | ---: | ---: | --- |");
  for (const g of groups) {
    const h = g.report.cohorts.holdout;
    const witness = g.flip ? `${g.flip.seed} / ${g.flip.first}: ${transition(g.flip.baseline.winner ?? "draw", g.flip.candidate.winner ?? "draw")}` : "None";
    lines.push(`| ${g.name} | ${transition(h.baseline.firstSharePct, h.candidate.firstSharePct, pct)} | ${transition(...g.pace)} | ${h.switchedWinners} / ${h.gamesPerArm} | ${witness} |`);
  }
  if (groups.length > 1) {
    const swing = g => {
      const h = g.report.cohorts.holdout;
      return Math.abs(h.candidate.winSharePct[first] - h.baseline.winSharePct[first]);
    };
    const largest = groups.slice(1).reduce((best, g) => swing(g) > swing(best) ? g : best);
    const h = largest.report.cohorts.holdout;
    lines.push("", `Largest observed change in ${first} wins among the additional matchups: **${largest.name}**, ${transition(h.baseline.winSharePct[first], h.candidate.winSharePct[first], pct)} (${delta(h.baseline.winSharePct[first], h.candidate.winSharePct[first])}).`);
  }
  lines.push("", groups.length === 1
    ? "Only the reference pairing was recorded. Other decks and map effects remain unmeasured."
    : "The reference controls the verdict. The other rows show individual matchups, including natural counters. Compare the same decks across maps to isolate a map effect.",
  "", ...fieldShare(study.field), ...(mixReview ? mixReview.lines : []), "",
  ...signalsTable(study.signals, study.cardEvidence?.length), ...cardChoices(study.cardEvidence),
  "", "<details><summary>Opening seats, uncertainty and input receipts</summary>", "",
  `Held-out ${first} wins, separated by who opened. The interval estimates the ${first} win-share change across seeds for these pilots. It uses the paired difference for each seed averaged over both opening orders (normal approximation, 95%).`, "",
  `| Decks · map | ${first} opens | ${second} opens | Change interval |`, "| --- | ---: | ---: | --- |");
  for (const g of groups) {
    const {seats, deals, interval} = g.shift;
    const rates = seats.map(seat => transition(percent(seat.before, deals), percent(seat.after, deals), pct));
    lines.push(`| ${g.name} | ${rates[0]} | ${rates[1]} | ${interval} |`);
  }
  lines.push("",
  "| Decks · map | Tune / holdout seeds | Plan SHA-256 | Paired evidence SHA-256 |",
  "| --- | --- | --- | --- |");
  for (const g of groups) {
    const ranges = ["tune", "holdout"].map(k => {
      const c = g.report.cohorts[k];
      return `${c.firstSeed}–${c.firstSeed + (c.deals - 1)}`;
    });
    lines.push(`| ${g.name} | ${ranges.join(" / ")} | ${g.report.receipt.planSha256} | ${g.report.receipt.evidenceSha256} |`);
  }
  lines.push("", `Balance policy SHA-256: ${reference.report.receipt.policySha256}`);
  if (mixReview) lines.push("", mixReview.receipt);
  lines.push("", "</details>");
  return {markdown: lines.join("\n"), verdict: status};
}
