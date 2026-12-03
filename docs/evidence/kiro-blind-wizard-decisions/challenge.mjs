import assert from "node:assert/strict";
import {readFileSync, writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {EFFECTS, KEYWORDS, TYPES, typeOf} from "../../../src/game/showdown/cards.js";
import {applyAction, createShowdown, legalActions, playTurn, viewFor} from "../../../src/game/showdown/rules.js";
import {deckAfter, TRAIL} from "../../../src/game/showdown/trail.js";
import {digest, registration, restOfDuel, selectPositions, task} from "./positions.mjs";

const groups = [
  ["standard", "wizard", 1], ["standard", "cowboy", 1],
  ["raven-roost", "cowboy", 1], ["raven-roost", "cowboy", 2],
  ["bone-fence", "cowboy", 1], ["bone-fence", "cowboy", 2],
];
const json = value => JSON.stringify(value, null, 2) + "\n";
const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;

function start(seed, group) {
  const [table, first, wizardTurn] = group;
  const idx = TRAIL.findIndex(t => t.id === table);
  const options = idx === -1 ? {first} : {first, baseOrbs: {cowboy: 5, wizard: TRAIL[idx].base},
    decks: {cowboy: deckAfter(idx), wizard: TRAIL[idx].deck}};
  let state = createShowdown(seed, options);
  let visits = 0;
  while (!state.result) {
    if (state.active === "wizard") {
      if (++visits === wizardTurn) return state;
      state = playTurn(state, 0, undefined, {seatPrivate: true}).state;
    } else {
      const menu = legalActions(state);
      const action = menu.find(m => m.type === "attack") ?? menu.find(m => m.type !== "cover" && m.type !== "end")
        ?? menu.find(m => m.type === "end");
      state = applyAction(state, action).state;
    }
  }
  return null;
}

// Independent encoder, checked byte for byte against every frozen primary prompt.
function promptFor(state) {
  const ids = new Set();
  const norm = value => JSON.parse(JSON.stringify(value, (_key, v) => {
    if (typeof v !== "string" || !TYPES[typeOf(v)]) return v;
    const id = typeOf(v);
    ids.add(id);
    return id;
  }));
  const table = norm(viewFor(state, "wizard"));
  table.sides.wizard.hand.sort(cmp);
  assert.ok(!("seed" in table || "hand" in table.sides.cowboy || "traps" in table.sides.cowboy));
  assert.ok(!("deck" in table.sides.cowboy || "deck" in table.sides.wizard));
  const moves = legalActions(state).map(action => ({action, display: norm(action)}))
    .sort((a,b) => cmp(JSON.stringify(a.display),JSON.stringify(b.display)));
  const choices = moves.map(({display}, i) => ({id: "A" + String(i + 1).padStart(2, "0"), ...display}));
  assert.equal(new Set(moves.map(m => JSON.stringify(m.display))).size, moves.length);
  const cards = Object.fromEntries([...ids].sort(cmp).map(id => {
    const {name, kind, stars, attack, health, tag, keys, effect} = TYPES[id];
    return [id, {name, kind, stars, attack, health, tag, keywords: keys?.map(k => KEYWORDS[k][1]), effect: effect && EFFECTS[effect].text}];
  }));
  const material = json({table, cards, choices});
  return {material, sha256: digest(material), moves, choices};
}

const wizardWins = winners => winners.filter(winner => winner === "wizard").length;

function findCandidates(primary) {
  const known = new Set();
  for (const before of primary.cases) {
    const independent = promptFor(before.state);
    assert.equal(independent.material, before.material);
    known.add(independent.sha256);
  }
  const available = [];
  const counts = [];
  for (const [index, group] of groups.entries()) {
    const [table, first, wizardTurn] = group;
    const n = {table, first, wizardTurn, examined:0, noDecision:0, noSwap:0, duplicate:0,
      insensitive:0, sensitiveByOne:0, sensitiveByTwo:0, selected:0};
    const groupCandidates = [];
    for (let offset = 0; offset < 64; offset++) {
      const seed = 32300 + 64 * index + offset;
      n.examined++;
      const state = start(seed, group);
      if (!state || new Set(legalActions(state).filter(a => a.type === "summon").map(a => typeOf(a.cardId))).size < 2) {
        n.noDecision++; continue;
      }
      const other = structuredClone(state);
      const pile = other.sides.cowboy.deck;
      const at = pile.findIndex(id => typeOf(id) !== typeOf(pile[0]));
      if (at < 1) { n.noSwap++; continue; }
      [pile[0], pile[at]] = [pile[at], pile[0]];
      assert.notDeepEqual(state.sides.cowboy.deck, pile);
      assert.deepEqual(viewFor(state, "wizard"), viewFor(other, "wizard"));
      const shown = promptFor(state);
      const masked = promptFor(other);
      assert.equal(shown.material, masked.material);
      assert.deepEqual(shown.moves, masked.moves);
      if (known.has(shown.sha256)) { n.duplicate++; continue; }
      known.add(shown.sha256);
      const worlds = [state, other];
      const outcomes = Object.fromEntries(shown.moves.map(({action}, i) =>
        [shown.choices[i].id, worlds.map(world => restOfDuel(applyAction(world, action).state) ?? "draw")]));
      const winTotals = Object.values(outcomes).map(wizardWins);
      const range = Math.max(...winTotals) - Math.min(...winTotals);
      if (!range) { n.insensitive++; continue; }
      n[range === 1 ? "sensitiveByOne" : "sensitiveByTwo"]++;
      groupCandidates.push({id:"wizard-"+shown.sha256.slice(0,12), index, table, first, wizardTurn, seed, swap:[0,at],
        range, outcomes, state, other, ...shown});
    }
    assert.equal(n.examined,n.noDecision+n.noSwap+n.duplicate+n.insensitive+n.sensitiveByOne+n.sensitiveByTwo);
    groupCandidates.sort((a,b)=>b.range-a.range || a.seed-b.seed);
    available.push(groupCandidates);
    counts.push(n);
  }
  const cases = [];
  for (let rank=0; cases.length<12 && available.some(pool => pool.length>rank); rank++) {
    for (const pool of available) {
      if (!pool[rank] || cases.length===12) continue;
      cases.push(pool[rank]);
      counts[pool[rank].index].selected++;
    }
  }
  return {cases, counts};
}

function selected() {
  const primary = selectPositions();
  assert.deepEqual(registration(primary),JSON.parse(readFileSync(new URL("registration.json",import.meta.url))));
  return findCandidates(primary);
}

function freeze(input) {
  return {primaryCommit:"bd37a630eb361370fc017d377375a540e0f1155a", taskSha256:digest(task),
    supplementalSource:digest(readFileSync(new URL("challenge.mjs",import.meta.url))),
    supplementalProtocol:digest(readFileSync(new URL("challenge-protocol.md",import.meta.url))),
    counts:input.counts, positions:input.cases.map(({id,sha256,table,first,wizardTurn,seed,swap,range,outcomes}) =>
      ({id,sha256,table,first,wizardTurn,seed,swap,range,outcomes}))};
}

function scoreCases(input, receipts) {
  const answers = new Map(receipts.map(r => [r.id,r]));
  assert.equal(answers.size,input.cases.length);
  assert.equal(receipts.length,input.cases.length);
  const sessionIds=receipts.filter(r=>r.status==="success").map(r=>r.session);
  assert.ok(sessionIds.every(Boolean));
  assert.equal(new Set(sessionIds).size,sessionIds.length);
  const rows = input.cases.map(c => {
    const receipt = answers.get(c.id);
    assert.equal(receipt.model,"claude-opus-5.5");
    assert.equal(receipt.effort,"max");
    let action=null;
    if (receipt.status==="success") {
      try {
        const response=JSON.parse(receipt.response);
        if (response && typeof response==="object" && !Array.isArray(response) && Object.keys(response).length===1
            && c.choices.some(v=>v.id===response.choice)) action=response.choice;
      } catch {}
    }
    function first(world,seatPrivate) {
      let choice;
      playTurn(world,0,(before,applied)=>{
        if (choice) return;
        const i = c.moves.findIndex(m=>JSON.stringify(applyAction(before,m.action))===JSON.stringify(applied));
        assert.ok(i>=0);
        choice=c.choices[i].id;
      },{seatPrivate});
      return choice;
    }
    const worlds=[c.state,c.other];
    const released=worlds.map(w=>first(w,false)), masked=worlds.map(w=>first(w,true));
    assert.equal(masked[0],masked[1]);
    const result = options => options.map((id,i)=>c.outcomes[id][i]);
    const max=Math.max(...Object.values(c.outcomes).map(wizardWins));
    return {id:c.id,table:c.table,seed:c.seed,first:c.first,wizardTurn:c.wizardTurn,range:c.range,action,
      released,masked,choices:c.choices,outcomes:c.outcomes,max,
      wizardWins:{kiro:action===null?null:wizardWins(c.outcomes[action]),masked:wizardWins(result(masked)),released:wizardWins(result(released))}};
  });
  const valid = rows.filter(r=>r.action!==null);
  const wins = Object.fromEntries(["kiro","masked","released"].map(p=>[p,valid.reduce((s,r)=>s+r.wizardWins[p],0)]));
  const paired = {};
  for (const p of ["masked","released"]) {
    const delta = valid.map(r=>r.wizardWins.kiro-r.wizardWins[p]);
    paired[p]={better:delta.filter(v=>v>0).length,equal:delta.filter(v=>v===0).length,worse:delta.filter(v=>v<0).length};
  }
  return {summary:{positions:rows.length,validKiro:valid.length,wins,paired,
    bestPairedWins:valid.reduce((sum,r)=>sum+r.max,0),choseBest:valid.filter(r=>r.wizardWins.kiro===r.max).length},rows};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const data=selected(), entry=freeze(data), record=new URL("challenge-registration.json",import.meta.url);
  if (process.argv[2] === "--freeze") writeFileSync(record,json(entry),{flag:"wx"});
  else assert.deepEqual(entry,JSON.parse(readFileSync(record)));
  if (process.argv[2] === "--requests") writeFileSync(process.argv[3],json(data.cases.map(({id,material})=>({id,task,material}))),{flag:"wx"});
  if (process.argv[2] === "--score" || process.argv[2] === "--all") {
    const result=scoreCases(data,JSON.parse(readFileSync(new URL("challenge-decisions.json",import.meta.url))));
    console.log(json(process.argv[2] === "--all"?result:result.summary));
  } else console.table(data.counts);
}
