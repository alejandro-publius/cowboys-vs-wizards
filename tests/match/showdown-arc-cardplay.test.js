import assert from "node:assert/strict";
import test from "node:test";
import {ARC_CARDS} from "../../src/game/showdown/arc-cardplay-cards.js";
import {cardOf, TYPES} from "../../src/game/showdown/cards.js";
import {applyAction, createShowdown, legalActions, playTurn, viewFor} from "../../src/game/showdown/rules.js";
import {ARC_PLANS, createArcDuel, trialDecks} from "../../src/match/showdown-arc-cardplay.js";

const fresh = (id,first="cowboy") => createArcDuel(id, 7, {first, prepared:true});
const move = (state, match) => {
  const action = legalActions(state).find(match);
  assert.ok(action, "expected legal action");
  return applyAction(state, action).state;
};
const summon = (s, type) => move(s, a=>a.type==="summon" && a.cardId.startsWith(type+"-"));
const pick = (s,id) => move(s, a=>a.type==="choose" && a.pick===id);
const end = s => move(s, a=>a.type==="end");
const id = type => type+"-1";
const body = (type, health=cardOf(type).health) => ({cardId:id(type), health, arrived:0, ready:true, stunned:false, cover:false, attacked:false, gear:[]});

test("the three drafts each register four troops and three utilities in sixteen-card faction decks", () => {
  assert.equal(Object.keys(ARC_CARDS).length,21);
  for(const arc of ARC_PLANS) {
    assert.equal(arc.cards.filter(c=>c.kind==="troop").length,4);
    assert.equal(arc.cards.filter(c=>c.addition).length,4);
    const decks=trialDecks(arc);
    for(const side of ["cowboy","wizard"]) assert.equal(Object.values(decks[side]).reduce((a,b)=>a+b,0),16);
    for(const row of arc.cards) {
      const card=cardOf(row.id);
      assert.equal(row.name,card.name); assert.equal(row.kind,card.kind); assert.equal(decks[card.side][row.id],1);
      if(row.addition) assert.equal(TYPES[row.id],undefined);
    }
  }
  assert.equal(createShowdown(7).arc,undefined);
});

test("Quartermaster lets its owner select Gear by type, preserves the deck and has a repeatable shuffle", () => {
  const start=fresh("sundown-mesa"), s=summon(start,"cowboy-express-quartermaster");
  const options=legalActions(s).map(a=>a.pick);
  assert.deepEqual(options,["cowboy-six-shooter","cowboy-survey-satchel",null]);
  assert.equal(viewFor(s,"wizard").sides.cowboy.hand,undefined);
  assert.equal(viewFor(s,"wizard").sides.cowboy.deck,undefined);
  const before=s.sides.cowboy;
  const chosen=pick(s,"cowboy-survey-satchel");
  assert.deepEqual(chosen,pick(s,"cowboy-survey-satchel"));
  assert.deepEqual([...before.deck,...before.hand].sort(),[...chosen.sides.cowboy.deck,...chosen.sides.cowboy.hand].sort());
  assert.equal(chosen.sides.cowboy.hand.at(-1),id("cowboy-survey-satchel"));
  assert.deepEqual(pick(s,null).sides.cowboy.deck,before.deck);
  assert.throws(()=>applyAction(s,{type:"choose",pick:"cowboy-billy"}));
  const equipped=move(chosen,a=>a.type==="gear");
  assert.equal(equipped.sides.cowboy.board[0].health,2);
  assert.equal(equipped.sides.cowboy.deck.length,chosen.sides.cowboy.deck.length-1);
});

test("Scribe discards the chosen card before two draws and Exchange permits one trade before fighting", () => {
  const s=summon(fresh("sundown-mesa","wizard"),"wizard-mirage-scribe");
  const before=s.sides.wizard;
  const keep=pick(s,null); assert.deepEqual(before.hand,keep.sides.wizard.hand);
  const after=pick(s,id("wizard-hex")); assert.equal(after.sides.wizard.hand.length,before.hand.length+1);
  assert.equal(after.sides.wizard.discard.at(-1),id("wizard-hex"));
  const market=move(after,a=>a.type==="location");
  const cooled=move(market,a=>a.type==="trade"); assert.equal(legalActions(cooled).some(a=>a.type==="trade"),false);
  assert.ok(legalActions(end(cooled)).some(a=>a.type==="trade"));
  const covered=move(market,a=>a.type==="cover"); assert.equal(legalActions(covered).some(a=>a.type==="trade"),false);
});

test("Bellkeeper can fuel either graveyard, Bottle retrieves a chosen Undead, and milling never deals fatigue itself", () => {
  const s=summon(fresh("veiled-coast","wizard"), "wizard-drowned-bellkeeper");
  const milled=pick(s,"wizard");
  assert.deepEqual(milled.sides.wizard.discard,[id("wizard-headless-horseman"),id("wizard-imp")]);
  const cast=move(milled,a=>a.type==="spell" && a.cardId===id("wizard-message-in-a-bottle"));
  assert.deepEqual(legalActions(cast),[{type:"choose",pick:id("wizard-headless-horseman")}]);
  assert.ok(pick(cast,id("wizard-headless-horseman")).sides.wizard.hand.includes(id("wizard-headless-horseman")));
  s.sides.cowboy.deck=[id("cowboy-foghorn")]; const base=s.sides.cowboy.base;
  const enemy=pick(s,"cowboy"); assert.equal(enemy.sides.cowboy.base,base);
  assert.deepEqual(enemy.sides.cowboy.discard,[id("cowboy-foghorn")]);
});

test("Smuggler recovers a selected Gear or Trap and the Cove mills before each normal draw", () => {
  let s=fresh("veiled-coast");
  s.sides.cowboy.discard=[id("cowboy-foghorn"),id("cowboy-six-shooter"),id("cowboy-lasso")];
  s=summon(s,"cowboy-lantern-smuggler");
  assert.deepEqual(legalActions(s).map(a=>a.pick),[id("cowboy-foghorn"),id("cowboy-six-shooter"),null]);
  s=pick(s,id("cowboy-foghorn")); assert.ok(s.sides.cowboy.hand.includes(id("cowboy-foghorn")));
  s=move(s,a=>a.type==="location"); const top=s.sides.wizard.deck.slice(0,2);
  const next=end(s); assert.equal(next.sides.wizard.discard.at(-1),top[0]); assert.equal(next.sides.wizard.hand.at(-1),top[1]);
  next.sides.cowboy.deck=[id("cowboy-billy")]; const base=next.sides.cowboy.base;
  const back=end(next); assert.equal(back.sides.cowboy.base,base-1);
});

test("Scorch ticks only on two owner end turns, refreshes to two and disappears after cover", () => {
  const start=fresh("frostcrown-divide","wizard");
  const cast=move(start,a=>a.type==="spell" && a.cardId===id("wizard-witchfire-ticket"));
  const foe=cast.sides.cowboy.board[0]; assert.equal(foe.health,3); assert.equal(foe.scorch,2);
  const first=end(cast); assert.equal(first.sides.cowboy.board[0].health,3);
  const burnt=end(first); assert.equal(burnt.sides.cowboy.board[0].health,2); assert.equal(burnt.sides.cowboy.board[0].scorch,1);
  const last=end(end(burnt)); assert.equal(last.sides.cowboy.board[0].health,1); assert.equal(last.sides.cowboy.board[0].scorch,undefined);
  burnt.sides.wizard.hand=[id("wizard-witchfire-ticket")]; const refresh=move(burnt,a=>a.type==="spell");
  assert.equal(refresh.sides.cowboy.board[0].scorch,2);
  const safe=end(move(first,a=>a.type==="cover" && a.slot===0));
  assert.equal(safe.sides.cowboy.board[0].health,3); assert.equal(safe.sides.cowboy.board[0].scorch,undefined);
});

test("Stoker marks a surviving combat target, Foghorn waits for the Base, and Ward absorbs a tick", () => {
  let s=fresh("frostcrown-divide"); s.turn=2;
  s.sides.cowboy.board[0]=body("cowboy-cinder-stoker");
  s.sides.wizard.traps=[id("cowboy-foghorn"),id("wizard-hex")];
  const blocked=move(s,a=>a.type==="attack"); assert.equal(blocked.sides.wizard.board[0].scorch,undefined);
  assert.deepEqual(blocked.sides.wizard.traps,[id("cowboy-foghorn")]);
  s.sides.wizard.traps=[id("cowboy-foghorn")];
  const hit=move(s,a=>a.type==="attack"); assert.equal(hit.sides.wizard.board[0].scorch,2);
  assert.deepEqual(hit.sides.wizard.traps,[id("cowboy-foghorn")]);
  const turn=end(hit); turn.sides.wizard.board[0].ward=1; const tick=end(turn);
  assert.equal(tick.sides.wizard.board[0].health,2); assert.equal(tick.sides.wizard.board[0].ward,undefined);
  s.sides.wizard.board.fill(null); const base=s.sides.wizard.base;
  const sprung=move(s,a=>a.type==="attack" && a.target==="base"); assert.equal(sprung.sides.wizard.base,base); assert.deepEqual(sprung.sides.wizard.traps,[]);
});

test("Apothecary clears a mark and heals one, and the Roundhouse heals only the first cover of the turn", () => {
  let s=fresh("frostcrown-divide","wizard");
  s.sides.wizard.board[0].health=1; s.sides.wizard.board[0].scorch=2;
  const treated=pick(summon(s,"wizard-rime-apothecary"),0);
  assert.equal(treated.sides.wizard.board[0].health,2); assert.equal(treated.sides.wizard.board[0].scorch,undefined);
  s=fresh("frostcrown-divide"); s.sides.cowboy.board[0].health=2;
  s.sides.cowboy.board[1]=body("cowboy-cinder-stoker",1);
  s=move(s,a=>a.type==="location");
  s=move(s,a=>a.type==="cover" && a.slot===0); assert.equal(s.sides.cowboy.board[0].health,3);
  s=move(s,a=>a.type==="cover" && a.slot===1); assert.equal(s.sides.cowboy.board[1].health,1);
});

test("both seats can finish every prepared arc and public state keeps the rival hand and both deck orders private", () => {
  for(const arc of ARC_PLANS) for(const first of ["cowboy","wizard"]) {
    let s=createArcDuel(arc.id,7,{first,prepared:true});
    while(!s.result) {
      const viewer=s.active, rival=viewer==="cowboy"?"wizard":"cowboy", v=viewFor(s,viewer);
      assert.equal(v.sides[rival].hand,undefined); assert.equal(v.sides[rival].deck,undefined); assert.equal(v.sides[viewer].deck,undefined);
      s=playTurn(s).state;
    }
    assert.ok(s.turn<=81);
  }
});
