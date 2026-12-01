// Experimental cards can be dealt by the arc preview without entering the campaign catalog or reward pool.
const troop = (name, stars, attack, health, tag, keys = [], ability) =>
  ({name, kind: "troop", stars, attack, health, tag, keys, ability});
const utility = (name, kind, effect) => ({name, kind, effect});

const definitions = {
  "cowboy-mesa-scout": troop("Mesa Scout", 3, 1, 2, "Lawman", ["scout"]),
  "wizard-faultline-mason": troop("Faultline Mason", 4, 1, 4, "Mage", ["guard"]),
  "cowboy-canyon-hideout": utility("Canyon Hideout", "location", "hideout"),
  "cowboy-express-quartermaster": troop("Express Quartermaster", 3, 1, 1, "Lawman", [], "outfit"),
  "wizard-mirage-scribe": troop("Mirage Scribe", 3, 1, 3, "Mage", [], "rewrite"),
  "cowboy-survey-satchel": utility("Survey Satchel", "gear", "satchel"),
  "wizard-last-chance-exchange": utility("Last Chance Exchange", "location", "exchange"),

  "cowboy-wreck-diver": troop("Wreck Diver", 3, 1, 3, "Rig", ["laststand"]),
  "wizard-tidecaller": troop("Tidecaller", 5, 2, 3, "Mage", ["sweep"]),
  "cowboy-foghorn": utility("Foghorn", "trap", "foghorn"),
  "cowboy-lantern-smuggler": troop("Lantern Smuggler", 3, 1, 2, "Outlaw", [], "salvage"),
  "wizard-drowned-bellkeeper": troop("Drowned Bellkeeper", 3, 1, 2, "Undead", [], "sound"),
  "wizard-message-in-a-bottle": utility("Message in a Bottle", "spell", "bottle"),
  "cowboy-shipbreak-cove": utility("Shipbreak Cove", "location", "cove"),

  "cowboy-switchman": troop("Switchman", 3, 1, 2, "Lawman", ["quickdraw"]),
  "wizard-whiteout-conductor": troop("Whiteout Conductor", 4, 1, 3, "Mage", ["raise"]),
  "cowboy-boiler-plate": utility("Boiler Plate", "gear", "bonearmor"),
  "cowboy-cinder-stoker": troop("Cinder Stoker", 4, 1, 3, "Rig", [], "stoke"),
  "wizard-rime-apothecary": troop("Rime Apothecary", 3, 1, 2, "Mage", [], "mend"),
  "wizard-witchfire-ticket": utility("Witchfire Ticket", "spell", "witchfire"),
  "cowboy-switch-nine-roundhouse": utility("Switch Nine Roundhouse", "location", "roundhouse"),
};

export const ARC_CARDS = Object.freeze(Object.fromEntries(Object.entries(definitions).map(([id, card]) =>
  [id, {...card, side: id.split("-")[0], rarity: ["cowboy-switchman", "wizard-whiteout-conductor", "cowboy-boiler-plate"].includes(id) ? "legendary" : "rare"}])));

export const ARC_EFFECTS = {
  hideout: {tag: "Outlaw", text: "All Outlaws have +1 attack."},
  satchel: {attack: 0, orbs: 1, text: "Equip a troop. Give it one health orb and draw one card."},
  exchange: {text: "Once each turn, before acting with a troop, the active player may discard one card to draw one."},
  foghorn: {text: "Cancel the next attack aimed at your Base. Troop attacks leave this trap armed."},
  bottle: {target: false, text: "Return a chosen Undead troop from your graveyard to your hand."},
  cove: {text: "At the start of each player's turn, mill one card from their deck before the normal draw."},
  witchfire: {target: true, text: "Scorch an exposed enemy troop. It loses 1 orb at the end of each of its next two turns. Cover puts it out."},
  roundhouse: {text: "The first troop each player puts in cover on their turn restores one missing health orb."},
};
