// A temporary display timeline derived from real action snapshots. No rule state is mutated.
// A killed piece stays in the contact snapshot at zero orbs, long enough to show the reaction.
import { attackOf, opponent, TRAP_SLOTS } from "../../game/showdown/rules.js";
import { cardOf, has, typeOf } from "../../game/showdown/cards.js";
import { SPELL_STUDIES } from "./spell-studies.js";

const wizardCasts = Object.keys(SPELL_STUDIES);
const zone = (side, at, slot) => ({ side, at, slot });
const source = (side, at) => zone(side, at);
export const LAST_CALL_TIMING = Object.freeze({
  duration: 2190,
  contact: 1570,
  release: 880,
  bounces: Object.freeze([1050, 1230, 1400]),
});
export const TWIN_DRAW_TIMING = Object.freeze({
  duration: 1670,
  contact: 1190,
  firstRelease: 660,
  firstHit: 838,
  secondRelease: 998,
});
export const DEADEYE_TIMING = Object.freeze({
  duration: 2180, contact: 1640, release: 1210, lock: 953,
});
export const GATLING_SWEEP_TIMING = Object.freeze({
  release: 705, shotInterval: 83,
  primaryDuration: 1130, primaryContact: 910,
  sweepDuration: 1110, sweepContact: 608,
});
export const POWDER_BLAST_TIMING = Object.freeze({
  duration: 2290, contact: 1535, release: 915,
});
export const LASSO_TIMING = Object.freeze({duration: 2075, contact: 1270, release: 730});
export const BEAR_TRAP_TIMING = Object.freeze({duration: 1840, contact: 1040, click: 957});
export const SHADOW_SKULL_TIMING = Object.freeze({duration: 3220, contact: 2450, release: 1690});

export const BOOT_TRICK_TIMING = Object.freeze({
  pop: 410,
  catch: 920,
  shake: 1040,
  scratch: 1620,
  grin: 2240,
  release: 2720,
  contact: 4060,
  duration: 5180,
});

export const SCORPION_STING_TIMING = Object.freeze({
  stomp: 535,
  emerge: 770,
  charge: 1510,
  brace: 3020,
  contact: 3700,
  duration: 4930,
});

export const CANTEEN_SHOOTOUT_TIMING = Object.freeze({
  smoke: 100,
  doors: 285,
  reveal: 1030,
  kick: 1510,
  shots: Object.freeze([1615, 1890]),
  contact: 2850,
  duration: 4340,
});

export const BUFFALO_STAMPEDE_TIMING = Object.freeze({
  gather: 560,
  release: 1480,
  contact: 3030,
  duration: 4520,
});

export const DRY_BONES_TIMING = Object.freeze({
  gather: 620,
  send: 1120,
  drain: 1570,
  contact: 2820,
  crumble: 3220,
  duration: 4430,
});

const timings = {
  "last-call": [LAST_CALL_TIMING.duration, LAST_CALL_TIMING.contact],
  "boot-trick": [BOOT_TRICK_TIMING.duration, BOOT_TRICK_TIMING.contact],
  "scorpion-sting": [SCORPION_STING_TIMING.duration, SCORPION_STING_TIMING.contact],
  "canteen-shootout": [CANTEEN_SHOOTOUT_TIMING.duration, CANTEEN_SHOOTOUT_TIMING.contact],
  "buffalo-stampede": [BUFFALO_STAMPEDE_TIMING.duration, BUFFALO_STAMPEDE_TIMING.contact],
  "dry-bones": [DRY_BONES_TIMING.duration, DRY_BONES_TIMING.contact],
  "twin-draw": [TWIN_DRAW_TIMING.duration, TWIN_DRAW_TIMING.contact],
  gun: [720, 300],
  blade: [710, 350],
  breath: [940, 540],
  ride: [1240, 770],
  sweep: [850, 535],
  laststand: [720, 470],
  trap: [1190, 660],
  lasso: [LASSO_TIMING.duration, LASSO_TIMING.contact],
  deadeye: [DEADEYE_TIMING.duration, DEADEYE_TIMING.contact],
  shell: [630, 380],
  hellfire: [1430, 870],
  ward: [1300, 1240],
  wardfade: [560, 120],
  vortex: [1790, 1150],
  "area-vortex": [2370, 1625],
  summon: [480, 215],
  raise: [490, 235],
  cover: [350, 165],
  set: [340, 160],
  fatigue: [420, 205],
  overflow: [390, 230],
  gear: [350, 190],
  location: [1050, 325],
  tribute: [340, 220],
  burn: [285, 160],
  draw: [640, 500],
  play: [570, 455],
  burial: [740, 622],
};

const attackTimings = {
  "wizard-bone-armor": [3150, 780],
  "cowboy-sheriff": [1030, 474],
  "cowboy-billy": [1190, 735],
  "cowboy-mounted-billy": [1100, 640],
  "cowboy-dynamiter": [POWDER_BLAST_TIMING.duration, POWDER_BLAST_TIMING.contact],
  "cowboy-gatling-crew": [900, 460],
  "cowboy-outrider": [990, 510],
  "cowboy-ranger": [1100, 630],
  "cowboy-six-shooter": [790, 410],
  "cowboy-covered-wagon": [950, 520],
  "wizard-skeleton": [1140, 598],
  "wizard-wizard": [2490, 1440],
  "wizard-raven-familiar": [1080, 548],
  "wizard-headless-horseman": [1180, 690],
  "wizard-lantern-wraith": [SHADOW_SKULL_TIMING.duration, SHADOW_SKULL_TIMING.contact],
  "cowboy-captured-wraith": [SHADOW_SKULL_TIMING.duration, SHADOW_SKULL_TIMING.contact],
};

function attackKind(id, to, standing) {
  const type = id ? typeOf(id) : "";
  if (id && to.at === "base" && standing && has(id, "ride")) return "ride";
  if (type.endsWith("-dragon")) return "breath";
  if (type === "cowboy-covered-wagon") return "blade";
  if (type.startsWith("cowboy-") && !type.endsWith("-wraith")) return "gun";
  return "blade";
}

export function attackAnimation(event, to, standing, turn, { match, spellStudy, lastCall, bootTrick, scorpionSting, canteenShootout, dryBones } = {}) {
  if (Object.hasOwn(SPELL_STUDIES, event.move)) return {kind: "spell-study", spellStudy: event.move};
  if (event.move) return {kind: event.move};
  const exposed = !to.at && !event.covered;
  const type = typeOf(event.cardId);
  const round = Math.floor((turn - 1) / 2);
  const driesSheriff = match && round > 0 && event.targetLeft === 0 && typeOf(event.target) === "cowboy-sheriff";
  if (exposed && type === "wizard-wizard" && (dryBones || driesSheriff)) return { kind: "dry-bones" };
  // The opening uses Rune Cannon. Later casts depend on public turn and target slot.
  const cast = spellStudy ?? (match && exposed && round > 0
    ? wizardCasts[(round - 1 + to.slot * 7) % wizardCasts.length]
    : undefined);
  if (exposed && type === "wizard-wizard" && Object.hasOwn(SPELL_STUDIES, cast)) {
    return { kind: "spell-study", spellStudy: cast };
  }
  if (exposed && (match || lastCall) && type === "cowboy-sheriff" && typeOf(event.target) === "wizard-wizard") {
    return { kind: "last-call" };
  }
  const wizardFinisher = match && event.targetLeft === 0 && typeOf(event.target) === "wizard-wizard";
  if (exposed && type === "cowboy-billy" && (bootTrick || wizardFinisher)) return { kind: "boot-trick" };
  if (exposed && type === "cowboy-ranger" && (scorpionSting || wizardFinisher)) return { kind: "scorpion-sting" };
  const skeletonFinisher = match && event.targetLeft === 0 && typeOf(event.target) === "wizard-skeleton";
  if (exposed && type === "cowboy-billy" && (canteenShootout || skeletonFinisher)) return { kind: "canteen-shootout" };
  if (exposed && type === "cowboy-billy") return {kind: "twin-draw"};
  return { kind: attackKind(event.cardId, to, standing) };
}

// Only compare recipients present on both sides of the contact. A summon or burial isn't damage.
export function orbChangesAtContact({targets, pre, hit}) {
  const changes = [];
  for (const mark of targets) {
    const before = pre.sides[mark.side];
    const after = hit.sides[mark.side];
    let delta;
    if (mark.at === "base") delta = after.base - before.base;
    else if (mark.slot !== undefined && !mark.at) {
      const troop = before.board[mark.slot];
      const struck = after.board[mark.slot];
      if (troop && troop.cardId === struck?.cardId) delta = struck.health - troop.health;
    }
    if (delta) changes.push({mark, delta});
  }
  return changes;
}

export function stampedeRiderSlot(view, attack, sweep) {
  if (attack?.type !== "attack" || attack.side !== "cowboy" || typeOf(attack.cardId) !== "cowboy-gatling-crew" ||
      attack.covered || attack.baseDamage || attack.hitBack || attack.targetLeft !== 0 ||
      sweep?.type !== "sweep" || sweep.cardId !== attack.cardId || sweep.count !== 2) return -1;
  return view.sides.cowboy.board.findIndex(troop =>
    troop?.health > 0 && typeOf(troop.cardId) === "cowboy-mounted-billy");
}

export function presentationBeats(trace, { match = false } = {}) {
  const beats = [];
  for (const { before, after, events, spellStudy, lastCall, bootTrick, scorpionSting, canteenShootout, buffaloStampede, dryBones } of trace) {
    const table = structuredClone(before);
    const fallen = new Map();
    const departures = [];
    const find = (side, id) => {
      const slot = table.sides[side].board.findIndex((t) => t?.cardId === id);
      return slot < 0 ? (fallen.get(id)?.mark ?? source(side, "row")) : { side, slot };
    };
    const get = (mark) => (mark.slot === undefined || mark.at ? null : table.sides[mark.side].board[mark.slot]);
    const hurt = (mark, hp) => {
      const t = get(mark);
      if (t) t.health = hp;
    };
    const clear = (mark, transfer = true) => {
      const t = get(mark);
      if (t) {
        fallen.set(t.cardId, { mark, troop: structuredClone(t) });
        if (transfer) {
          for (const cardId of [t.cardId, ...t.gear]) {
            departures.push({ from: mark, side: mark.side, cardId });
          }
        }
        table.sides[mark.side].board[mark.slot] = null;
      }
    };
    const spawn = (side, id, at, raised) => {
      if (at.slot === undefined) return;
      const known = after.sides[side].board[at.slot];
      table.sides[side].board[at.slot] =
        known?.cardId === id
          ? structuredClone(known)
          : { cardId: id, health: raised ? 1 : cardOf(id).health, gear: [], cover: false, stunned: false };
    };
    const add = (kind, from, targets, details, apply) => {
      const [duration, contact] =
        (kind === "spell-study" && SPELL_STUDIES[details.spellStudy]?.timing) ||
        (kind === "trap" && typeOf(details.cardId) === "cowboy-bear-trap" && [BEAR_TRAP_TIMING.duration, BEAR_TRAP_TIMING.contact]) ||
        ((kind === "gun" || kind === "blade" || kind === "gear") && details.cardId && attackTimings[typeOf(details.cardId)]) ||
        timings[kind];
      const pre = structuredClone(table);
      const receiver = targets.map((mark) => ({ mark, hp: get(mark)?.health ?? null }));
      const fromTroop = get(from) ?? (details.cardId ? fallen.get(details.cardId)?.troop : null);
      apply?.();
      const hit = structuredClone(table);
      beats.push({ kind, from, targets, receiver, duration, contact, pre, hit, fromTroop, ...details });
      for (const target of targets) if (get(target)?.health === 0) clear(target);
    };
    // A ward breaks on the blow just shown (the rules log the break right after its cause): that beat flashes
    // the dome at contact and every later snapshot of this action loses the ward.
    const first = beats.length;
    const breakWard = (e) => {
      const at = find(e.side, e.cardId);
      const struck = beats.findLastIndex((b, k) => k >= first && b.targets.some((m) => !m.at && m.side === at.side && m.slot === at.slot));
      if (struck < 0) return;
      const beat = beats[struck];
      (beat.wardbreaks ??= []).push(at);
      beat.duration = Math.max(beat.duration, beat.contact + 520);
      const unward = (snapshot) => delete snapshot?.sides[at.side].board[at.slot]?.ward;
      unward(beat.hit);
      for (const later of beats.slice(struck + 1)) {
        unward(later.pre);
        unward(later.hit);
      }
      unward(table);
    };
    let primary = null;
    for (let i = 0; i < events.length; i++) {
      const e = events[i],
        s = e.side,
        other = opponent(s),
        base = source(s, "base");
      const own = (id) => find(s, id),
        foe = (id) => find(other, id);
      switch (e.type) {
        case "turn":
          table.active = s;
          table.sides[s].board.forEach((t) => {
            if (t) t.cover = false;
          });
          table.sides[other].board.forEach((t) => {
            if (t) t.stunned = false;
          });
          break;
        case "draw":
          {
            const drawn = after.sides[s].hand?.find((id) => !table.sides[s].hand?.includes(id));
            add("draw", source(s, "deck"), [source(s, "hand")], { ...e, cardId: drawn }, () => {
              table.sides[s].deckCount = Math.max(0, table.sides[s].deckCount - 1);
              table.sides[s].handCount++;
              if (drawn) table.sides[s].hand?.push(drawn);
            });
          }
          break;
        case "burn":
          add("burn", source(s, "deck"), [source(s, "discard")], e, () => {
            table.sides[s].deckCount = after.sides[s].deckCount;
            table.sides[s].discard.push(e.cardId);
          });
          break;
        case "fatigue":
          add("fatigue", base, [base], e, () => {
            table.sides[s].base = after.sides[s].base;
          });
          break;
        case "set": {
          const at = zone(s, "trap", Math.min(table.sides[s].trapCount, TRAP_SLOTS - 1));
          add("set", source(s, "hand"), [at], e, () => {
            table.sides[s].trapCount = after.sides[s].trapCount;
          });
          break;
        }
        case "location":
          if (table.location)
            departures.push({
              from: source(null, "location"),
              side: table.location.side,
              cardId: table.location.cardId,
            });
          add("location", source(s, "hand"), [source(null, "location")], e, () => {
            table.location = after.location;
          });
          break;
        case "summon":
        case "raise": {
          const slot = table.sides[s].board.indexOf(null);
          const at = slot < 0 ? own(e.cardId) : { side: s, slot };
          add(e.type, e.type === "raise" ? source(s, "discard") : source(s, "hand"), [at], e, () =>
            spawn(s, e.cardId, at, e.type === "raise"),
          );
          break;
        }
        case "tribute": {
          const at = own(e.cardId);
          add("tribute", at, [source(s, "discard")], e, () => {
            clear(at, false);
            table.sides[s].discard.push(e.cardId);
          });
          break;
        }
        case "cover": {
          const at = own(e.cardId);
          add("cover", at, [at], e, () => {
            const t = get(at);
            if (t) t.cover = true;
          });
          break;
        }
        case "gear": {
          const at = own(e.target);
          add("gear", source(s, "hand"), [at], e, () => {
            const t = get(at);
            const actual = after.sides[s].board[at.slot];
            if (t && actual) {
              t.gear = actual.gear;
              t.health = actual.health;
            }
          });
          break;
        }
        case "trap": {
          const at = foe(e.target);
          add("trap", zone(s, "trap", 0), [at], e, () => {
            table.sides[s].trapCount = Math.max(0, table.sides[s].trapCount - 1);
            hurt(at, e.left);
          });
          departures.push({ from: zone(s, "trap", 0), side: s, cardId: e.cardId });
          break;
        }
        case "spell": {
          const spell = typeOf(e.cardId);
          const kind = e.areaVortex ? "area-vortex" :
            { "cowboy-deadeye": "deadeye", "wizard-singularity": "vortex" }[spell] ??
            { tie: "lasso", hellfire: "hellfire" }[cardOf(e.cardId).effect] ?? "shell";
          const hits = [e], broke = [];
          while (kind === "hellfire" || kind === "area-vortex") {
            let k = i + 1;
            while (events[k]?.type === "wardbreak") k++; // a ward stopped an earlier column of this cast
            if (events[k]?.type !== "spell" || events[k].cardId !== e.cardId) break;
            broke.push(...events.slice(i + 1, k));
            hits.push(events[k]);
            i = k;
          }
          const targets = hits.map((h) => foe(h.target));
          add("play", source(s, "hand"), [source(s, "row")], e);
          const casterType = { vortex: "wizard-wizard", lasso: "cowboy-sheriff", deadeye: "cowboy-ranger" }[kind];
          const caster = casterType && table.sides[s].board.find((troop) => typeOf(troop?.cardId ?? "") === casterType);
          add(kind, e.caster ? own(e.caster) : caster ? own(caster.cardId) : source(s, "row"), targets, e, () => {
            hits.forEach((h, j) => {
              hurt(targets[j], h.left);
              const t = get(targets[j]);
              if (t && h.stunned) t.stunned = true;
            });
          });
          broke.forEach(breakWard);
          departures.push({ from: source(s, "row"), side: s, cardId: e.cardId });
          break;
        }
        case "ward": {
          // Golden Ward: one shared beat raises a dome on every troop this cast warded.
          const hits = [e];
          while (events[i + 1]?.type === "ward" && events[i + 1].cardId === e.cardId) hits.push(events[++i]);
          const targets = hits.map((h) => own(h.target));
          add("play", source(s, "hand"), [source(s, "row")], e);
          add("ward", source(s, "row"), targets, e, () => {
            for (const at of targets) {
              const t = get(at);
              if (t) t.ward = 1;
            }
          });
          departures.push({ from: source(s, "row"), side: s, cardId: e.cardId });
          break;
        }
        case "wardbreak":
          breakWard(e);
          break;
        case "wardfade": {
          const hits = [e];
          while (events[i + 1]?.type === "wardfade") hits.push(events[++i]);
          const targets = hits.map((h) => own(h.cardId));
          add("wardfade", targets[0], targets, e, () => {
            for (const at of targets) delete get(at)?.ward;
          });
          break;
        }
        case "attack": {
          const enemyBase = source(other, "base");
          const from = own(e.cardId);
          const to = e.target === "base" ? enemyBase : foe(e.target);
          primary = to.slot;
          const auto = match && !before.attackCharges;
          const stampede = auto || buffaloStampede || e.move === "buffalo-stampede";
          const rider = stampede ? stampedeRiderSlot(table, e, events[i + 1]) : -1;
          if (rider >= 0) {
            // This exact attack followed immediately by Sweep has one board-wide contact in the cinematic.
            const targets = table.sides[other].board.flatMap((troop, slot) => troop ? [{ side: other, slot }] : []);
            add("buffalo-stampede", { side: s, slot: rider }, targets, e, () => {
              for (const at of targets) hurt(at, after.sides[other].board[at.slot]?.health ?? 0);
            });
            i++;
            break;
          }
          const standing = table.sides[other].board.some(Boolean);
          const { kind, spellStudy: study } = attackAnimation(e, to, standing, before.turn, {
            match: auto, spellStudy, lastCall, bootTrick, scorpionSting, canteenShootout, dryBones,
          });
          const damage = to.at === "base" ? e.baseDamage : Math.max(0, (get(to)?.health ?? 0) - e.targetLeft);
          const shooter = get(from);
          const blocked = shooter && e.covered ? Math.max(0, attackOf(before, shooter) - damage) : 0;
          add(kind, from, [to], { ...e, damage, blocked, ...(study ? { spellStudy: study } : {}) }, () => {
            if (e.target === "base")
              table.sides[other].base = Math.max(0, table.sides[other].base - e.baseDamage);
            else hurt(to, e.targetLeft);
          });
          if (e.hitBack) {
            add(
              attackKind(e.target, from, false),
              to,
              [from],
              {
                cardId: e.target,
                damage: e.hitBack,
                counter: true,
              },
              () => hurt(from, e.attackerLeft),
            );
          }
          if (e.baseDamage && e.target !== "base") {
            add("overflow", to, [enemyBase], { damage: e.baseDamage, cardId: e.cardId }, () => {
              table.sides[other].base = Math.max(0, table.sides[other].base - e.baseDamage);
            });
          }
          break;
        }
        case "laststand": {
          const to = foe(e.target);
          add("laststand", own(e.cardId), [to], e, () => hurt(to, e.left));
          break;
        }
        case "sweep": {
          const targets = table.sides[other].board.flatMap((t, slot) =>
            t && slot !== primary ? [{ side: other, slot }] : [],
          );
          // No summons can occur within one attack. The canonical after state tells us
          // which of these other occupied slots lost their last orb.
          if (targets.length === e.count) {
            const primaryBeat = beats.at(-1);
            let presentation = e;
            if (targets.length && typeOf(e.cardId) === "cowboy-gatling-crew" && beats.length > first &&
                primaryBeat.kind === "gun" && primaryBeat.cardId === e.cardId && !primaryBeat.counter &&
                !primaryBeat.covered && !primaryBeat.wardbreaks?.length && primaryBeat.targets[0]?.slot !== undefined) {
              const firstLane = primaryBeat.targets[0];
              const otherLanes = [...targets].sort((a, b) => Math.abs(a.slot - firstLane.slot) - Math.abs(b.slot - firstLane.slot));
              const gatlingSweep = {lanes: [firstLane, ...otherLanes]};
              primaryBeat.gatlingSweep = gatlingSweep;
              primaryBeat.duration = GATLING_SWEEP_TIMING.primaryDuration;
              primaryBeat.contact = GATLING_SWEEP_TIMING.primaryContact;
              presentation = {...e, gatlingSweep, duration: GATLING_SWEEP_TIMING.sweepDuration, contact: GATLING_SWEEP_TIMING.sweepContact};
            }
            add("sweep", own(e.cardId), targets, presentation, () => {
              for (const at of targets) hurt(at, after.sides[other].board[at.slot]?.health ?? 0);
            });
          }
          break;
        }
      }
    }
    for (const { from, side, cardId } of departures) {
      add("burial", from, [source(side, "discard")], { side, cardId }, () => {
        table.sides[side].discard.push(cardId);
      });
    }
  }
  return beats;
}
