import { TYPES, typeOf } from "../../game/showdown/cards.js";
import { attackOutcome, forecastAttack, opponent } from "../../game/showdown/rules.js";
import { attackAnimation, stampedeRiderSlot } from "./event-positions.js";
import { NEW_SPELL_STUDIES, SPELL_STUDIES } from "./spell-studies.js";

const wizardClash = {
  cardId: "wizard-wizard",
  target: "Enemy troop",
  effect: "2 orb damage",
};

function wizardStudy(mode, tone, description) {
  return {
    ...wizardClash,
    id: mode,
    mode,
    label: SPELL_STUDIES[mode].label,
    tone,
    description,
  };
}

export const ATTACK_MOVES = [
  {
    id: "last-call", cardId: "cowboy-sheriff", mode: "last-call", label: "Last Call", tone: "warm",
    description: "A shot ricochets off a bell, a sign, and a horseshoe.",
    target: "Wizard",
    effect: "Wizard loses 1 orb and hits back for 2.",
  },
  {
    id: "twin-draw", cardId: "cowboy-billy", mode: "attack", label: "Twin Draw", tone: "warm",
    description: "Billy fires both revolvers in quick succession.",
    target: "Wizard",
    effect: "Wizard loses 2 orbs and hits back for 2.",
  },
  {
    id: "boot-trick", cardId: "cowboy-billy", mode: "boot-trick", label: "Boot Trick", tone: "warm",
    description: "Billy catches his boot, shakes it, and sends its surprise across the board.",
    target: "Wounded Wizard",
    effect: `Billy's ${TYPES["cowboy-billy"].attack}-orb hit defeats the Wizard.`,
  },
  {
    id: "canteen-shootout", cardId: "cowboy-billy", mode: "canteen-shootout", label: "Canteen Shootout", tone: "warm",
    description: "A saloon rises from the smoke. Billy kicks through both doors and fires as the posse fans out.",
    target: "Wounded Skeleton",
    effect: `Billy's ${TYPES["cowboy-billy"].attack}-orb hit defeats the Skeleton.`,
  },
  {
    id: "deadeye", cardId: "cowboy-deadeye", mode: "cast", label: "Deadeye", tone: "gold",
    description: "Ranger lines up a single rifle shot.",
    target: "Wizard",
    effect: "Wizard loses 1 orb.",
  },
  {
    id: "gatling", cardId: "cowboy-gatling-crew", mode: "attack", label: "Gatling Sweep", tone: "warm",
    description: "Gatling Crew rakes the enemy line with a burst.",
    target: "Wizard",
    effect: "Defeats Wizard. Each other enemy troop loses 1 orb.",
  },
  {
    id: "buffalo-stampede", cardId: "cowboy-gatling-crew", mode: "buffalo-stampede", label: "Buffalo Stampede", tone: "warm",
    description: "Mounted Billy turns a herd of buffalo across all three Wizard lanes.",
    target: "Full Wizard line",
    effect: "Wizard is defeated. Each other Wizard troop loses 1 orb.",
  },
  {
    id: "powder", cardId: "cowboy-dynamiter", mode: "attack", label: "Powder Blast", tone: "warm",
    description: "Dynamiter lobs a charge that bursts on impact.",
    target: "Skeleton",
    effect: "Defeats Skeleton.",
  },
  {
    id: "lasso", cardId: "cowboy-lasso", mode: "cast", label: "Lasso", tone: "gold",
    description: "Sheriff throws a loop of rope around Wizard.",
    target: "Wizard",
    effect: "Wizard cannot attack on its next turn.",
  },
  {
    id: "bear-trap", cardId: "cowboy-bear-trap", mode: "survive", label: "Bear Trap", tone: "steel",
    description: "A hidden trap snaps shut as Skeleton attacks.",
    target: "Attacking Skeleton",
    effect: "Skeleton loses 2 orbs and still hits the Base for 1.",
  },
  {
    id: "lantern", cardId: "wizard-lantern-wraith", mode: "attack", label: "Shadow Skull Aura", tone: "violet",
    description: "A ghostly skull rises from a rune circle and bites Sheriff.",
    target: "Sheriff",
    effect: "Sheriff loses 2 orbs and hits back for 1.",
  },
  {
    id: "ember", cardId: "cowboy-captured-dragon", mode: "attack", label: "Ember Sweep", tone: "warm",
    description: "Captured Dragon sweeps fire across the enemy line.",
    target: "Skeleton",
    effect: "Defeats Skeleton. The Base and each other enemy troop lose 1 orb.",
  },
  {
    ...wizardClash,
    id: "rune-cannon", mode: "attack", label: "Rune Cannon", tone: "violet",
    description: "A bolt passes through three rune gates.",
  },
  {
    id: "dry-bones", cardId: "wizard-wizard", mode: "dry-bones", label: "Dry Bones", tone: "violet",
    description: "The Wizard draws a dry wind through Sheriff until his bones fall to the board.",
    target: "Wounded Sheriff",
    effect: `The Wizard's ${TYPES["wizard-wizard"].attack}-orb strike defeats Sheriff.`,
  },
  {
    id: "hellfire", cardId: "wizard-hellfire", mode: "cast", label: "Hellfire", tone: "warm",
    description: "Pillars of fire erupt under the enemy line.",
    target: "All enemy troops",
    effect: "Each enemy troop loses 1 orb.",
  },
  {
    id: "singularity", cardId: "wizard-singularity", mode: "targeted", label: "Singularity", tone: "violet",
    description: "A dark vortex forms around a single troop.",
    target: "Sheriff",
    effect: "Sheriff loses 1 orb.",
  },
  wizardStudy("frost", "ice", "Ice spires rise around Sheriff and shatter."),
  wizardStudy("tempest", "ice", "A spinning storm gathers overhead and strikes Sheriff."),
  wizardStudy("prism", "violet", "A bolt passes through colored panes that shatter on impact."),
  wizardStudy("clockwork", "gold", "Brass gears turn around Sheriff before the final burst."),
  wizardStudy("void", "violet", "A dark star pulls Sheriff into a spiral of debris."),
  wizardStudy("chains", "green", "Green chains reach out from anchors around Sheriff."),
  wizardStudy("cage", "green", "Wizard stamps a green seal. Four pillars trap Sheriff as the bars lock and crush inward."),
  wizardStudy("swords", "gold", "Golden blades fall from above."),
  wizardStudy("chimes", "violet", "Colorful pillars rise and send pulses across the board."),
  wizardStudy("bloom", "green", "Thorny vines bloom around Sheriff."),
  wizardStudy("icegate", "ice", "A blade of ice drops between two frozen pillars."),
  wizardStudy("banners", "green", "Spectral pennants surge across the board."),
  wizardStudy("dragonfire", "warm", "A dragon made of flame sweeps past Sheriff."),
  wizardStudy("keeper", "ice", "Spinning runes release a blue burst from Wizard's staff."),
  wizardStudy("ward", "gold", "A golden shield forms and bursts into shards."),
  wizardStudy("wave", "ice", "A curling wave breaks over Sheriff."),
  wizardStudy("faultline", "warm", "Glowing cracks race across the ground and erupt under Sheriff."),
  wizardStudy("scarlet", "warm", "A scarlet crescent cuts across the board."),
  wizardStudy("astral", "gold", "Golden seals rise and flare around Sheriff."),
  {
    id: "hex", cardId: "wizard-hex", mode: "cancel", label: "Hex", tone: "violet",
    description: "A hidden hex springs as Sheriff begins an attack.",
    target: "Attacking Sheriff",
    effect: "Sheriff's attack is cancelled.",
  },
  {
    id: "ranger", cardId: "cowboy-ranger", mode: "attack", label: "Ranger Shot", tone: "gold",
    description: "Ranger takes aim and fires a measured shot.",
    target: "Skeleton",
    effect: "Skeleton loses 2 orbs and hits back for 1.",
  },
  {
    id: "scorpion-sting", cardId: "cowboy-ranger", mode: "scorpion-sting", label: "Scorpion Sting", tone: "gold",
    description: "Ranger stomps open a scorpion den. Its claws catch the Wizard's robes before the tail strikes.",
    target: "Wounded Wizard",
    effect: `Ranger's ${TYPES["cowboy-ranger"].attack}-orb hit defeats the Wizard.`,
  },
  {
    id: "wagon", cardId: "cowboy-covered-wagon", mode: "attack", label: "Wagon Ram", tone: "steel",
    description: "Covered Wagon rolls forward and rams Skeleton.",
    target: "Skeleton",
    effect: "Skeleton loses 1 orb and hits back for 1.",
  },
].map(move => {
  const { cardId, mode } = move;
  const { side, kind } = TYPES[cardId];
  const fresh = cardId === "wizard-wizard" && Object.hasOwn(NEW_SPELL_STUDIES, mode);
  return { ...move, side, kind, fresh };
});

const movesByCast = new Map(ATTACK_MOVES.map(move => [`${move.cardId}/${move.mode}`, move]));
movesByCast.set("cowboy-captured-wraith/attack", movesByCast.get("wizard-lantern-wraith/attack"));
const replayMode = {
  "last-call": "last-call",
  "boot-trick": "boot-trick",
  "scorpion-sting": "scorpion-sting",
  "canteen-shootout": "canteen-shootout",
  "buffalo-stampede": "buffalo-stampede",
  "dry-bones": "dry-bones",
  "twin-draw": "attack",
  gun: "attack",
  blade: "attack",
  breath: "attack",
  sweep: "attack",
  deadeye: "cast",
  lasso: "cast",
  hellfire: "cast",
  vortex: "targeted",
  "area-vortex": "targeted",
};

export function moveForBattleBeat(beat) {
  if (!beat.cardId || beat.counter) return;
  const card = typeOf(beat.cardId);
  const mode = beat.kind === "spell-study" ? beat.spellStudy
    : beat.kind === "trap" ? (card === "wizard-hex" ? "cancel" : "survive")
    : replayMode[beat.kind];
  return movesByCast.get(`${card}/${mode}`);
}

export function moveForAttackTarget(view, slot, target, move) {
  const attacker = view.sides[view.active].board[slot];
  const foes = view.sides[opponent(view.active)].board;
  const defender = target === "base" ? null : foes[target];
  if (!attacker || (!defender && target !== "base")) return;
  if (view.attackCharges) return movesByCast.get(`${typeOf(attacker.cardId)}/${move ?? "attack"}`);
  if (defender && typeOf(attacker.cardId) === "cowboy-gatling-crew") {
    const { events: [attack, sweep] } = forecastAttack(view, slot, target);
    if (stampedeRiderSlot(view, attack, sweep) >= 0) return movesByCast.get("cowboy-gatling-crew/buffalo-stampede");
  }
  const to = defender ? { slot: target } : { at: "base" };
  const event = { cardId: attacker.cardId, target: defender?.cardId ?? "base", covered: defender?.cover };
  const actorType = typeOf(event.cardId);
  const targetType = typeOf(event.target);
  const wizardFinisher = targetType === "wizard-wizard" && ["cowboy-billy", "cowboy-ranger"].includes(actorType);
  const skeletonFinisher = targetType === "wizard-skeleton" && actorType === "cowboy-billy";
  const sheriffFinisher = actorType === "wizard-wizard" && targetType === "cowboy-sheriff";
  if (wizardFinisher || skeletonFinisher || sheriffFinisher) {
    event.targetLeft = attackOutcome(view, slot, target).targetLeft;
  }
  const animation = attackAnimation(event, to, foes.some(Boolean), view.turn, { match: true });
  return moveForBattleBeat({ ...event, ...animation });
}
