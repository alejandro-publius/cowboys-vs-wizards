// Local/CI rehearsal; the production rollback only verifies files and never executes archived code.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {cp, mkdtemp, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {BOSSES} from "../src/game/bounty-hunt.js";
import {OLD_SAVE_KEY, SAVE_KEY} from "../src/game/showdown/campaign-store.js";
import {INHERITED_KEY, INHERITED_SOURCE} from "../src/game/showdown/inherited.js";
import {createProfileStore} from "../src/profile/player-profile.js";
import {withCampBrowser} from "./pages-recovery-browser.mjs";
import {restoreRelease, treeManifest} from "./pages-release.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
function storageOf(data) {
  return {getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value))};
}

export function saveFixtures() {
  // The actual v2 save exported in docs/evidence/claude-campaign-save-restore.md.
  const modern = {v: 2, wins: 1, losses: {trail: 0},
    collection: {"cowboy-deadeye": 3, "cowboy-covered-wagon": 3},
    deck: {"cowboy-sheriff": 6, "cowboy-billy": 5, "cowboy-deadeye": 3, "cowboy-covered-wagon": 2},
    side: {}, rivals: [], hunts: {}, openWins: 0, packs: 0, rolls: 1, offer: null};
  // The v1 Trail fixture from the store tests. Two wins paid the Wagon and Outrider.
  const legacy = {...modern, wins: 2, losses: {trail: 2}, rolls: 2,
    collection: {"cowboy-deadeye": 3, "cowboy-covered-wagon": 2, "cowboy-outrider": 2},
    deck: {...modern.deck, "cowboy-sheriff": 4, "cowboy-outrider": 2}};
  // Use the trail browser harness's real, read-only lane profile fixture.
  const lane = new Map();
  const store = createProfileStore(storageOf(lane));
  for (const hunt of BOSSES.find(boss => boss.id === "graveyard-dragon").hunts) store.recordBounty(hunt);
  return [
    {name: "modern", entries: {[SAVE_KEY]: JSON.stringify(modern)}, expected: modern},
    {name: "legacy", entries: {[OLD_SAVE_KEY]: '{"wins":2,"losses":2}', [INHERITED_SOURCE]: lane.get(INHERITED_SOURCE)}, expected: legacy},
  ];
}

function editedDeck(save) {
  return {...save, deck: {...save.deck, "cowboy-sheriff": save.deck["cowboy-sheriff"] - 1, "cowboy-billy": save.deck["cowboy-billy"] + 1},
    side: {"cowboy-sheriff": 1}};
}

function checkSave(fixture, snapshot, edited) {
  const expected = edited ? editedDeck(fixture.expected) : fixture.expected;
  assert.deepEqual(snapshot.save, expected, "loaded Camp deck, side deck and all earned progress");
  if (edited || fixture.name === "modern" || snapshot.storage[SAVE_KEY] !== undefined) {
    assert.deepEqual(JSON.parse(snapshot.storage[SAVE_KEY]), expected, "persistent v2 save");
  }
  if (fixture.name === "legacy") {
    assert.equal(snapshot.storage[OLD_SAVE_KEY], fixture.entries[OLD_SAVE_KEY], "original Trail save bytes");
    assert.equal(snapshot.storage[INHERITED_SOURCE], fixture.entries[INHERITED_SOURCE], "original lane profile bytes");
    assert.deepEqual(JSON.parse(snapshot.storage[INHERITED_KEY]).cards, ["cowboy-captured-dragon"], "inherited ownership");
  }
}

// Explicit sandbox fallback: use each checkout's real Camp loader/writer with persistent Storage.
// The tar and both staged trees are still checked. No HTML or browser result is claimed in this mode.
async function headlessCamp(priorSource, priorCommit, candidateCommit) {
  const loaders = new Map();
  for (const [dir, commit] of [[priorSource, priorCommit], [root, candidateCommit]]) {
    assert.equal(execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], {encoding: "utf8"}).trim(), commit, "campaign source revision");
    const source = pathToFileURL(path.resolve(dir, "src/match/showdown-campaign.js"));
    loaders.set(commit, (await import(source)).createCampaign);
  }
  let data, campaign;
  return {
    seed(entries) { data = new Map(Object.entries(entries)); },
    load(_dir, manifest) {
      campaign = loaders.get(manifest.commit)(storageOf(data));
      return {save: campaign.progress(), storage: Object.fromEntries(data)};
    },
    editDeck() {
      const next = editedDeck(campaign.progress());
      campaign.withDeck(next.deck, next.side);
      assert.ok(campaign.saved(), "Camp persisted the edited deck");
    },
  };
}

export async function rehearse(receipt, priorCommit, candidateTree, candidateCommit, priorSource) {
  assert.notEqual(priorCommit, candidateCommit, "rehearse two distinct release commits");
  const work = await mkdtemp(path.join(tmpdir(), "showdown-recovery-"));
  try {
    const restore = dir => restoreRelease(path.join(receipt, "artifact.tar"), path.join(receipt, "manifest.json"), priorCommit, dir);
    const priorDir = path.join(work, "prior"), candidateDir = path.join(work, "candidate");
    const prior = await restore(priorDir);
    const candidate = await treeManifest(candidateTree, candidateCommit);
    await cp(candidateTree, candidateDir, {recursive: true});
    assert.deepEqual(await treeManifest(candidateDir, candidateCommit), candidate, "isolated candidate copy");
    const campDigest = manifest => manifest.files.find(file => file.path === "graybox/index.html").sha256;
    assert.notEqual(campDigest(prior), campDigest(candidate), "the two staged Camp applications must differ");
    const mode = priorSource ? "campaign modules" : "Chrome";
    const sequence = async app => {
      for (const fixture of saveFixtures()) {
        await app.seed(fixture.entries);
        const check = async (phase, dir, manifest, edited) => {
          checkSave(fixture, await app.load(dir, manifest), edited);
          console.log(`ok - ${mode}, ${fixture.name}, ${phase}: ${manifest.commit} Camp sha256 ${campDigest(manifest)}`);
        };
        await check("before upgrade", priorDir, prior, false);
        await check("candidate load", candidateDir, candidate, false);
        await app.editDeck();
        await check("candidate reload after deck save", candidateDir, candidate, true);
        const restoredDir = path.join(work, "restored-" + fixture.name);
        const restored = await restore(restoredDir);
        assert.deepEqual(restored, prior, "all restored files match the original release");
        await check("restored prior with candidate-written save", restoredDir, restored, true);
      }
    };
    if (priorSource) await sequence(await headlessCamp(priorSource, priorCommit, candidateCommit));
    else await withCampBrowser(path.join(work, "chrome-profile"), sequence);
  } finally { await rm(work, {recursive: true, force: true, maxRetries: 3}); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [receipt, prior, tree, candidate, flag, source] = process.argv.slice(2);
  if (process.argv.length !== 6 && !(process.argv.length === 8 && flag === "--campaign-only")) {
    throw new Error("Usage: rehearse-pages-recovery.mjs PRIOR_RECEIPT PRIOR_COMMIT CANDIDATE_TREE CANDIDATE_COMMIT [--campaign-only PRIOR_SOURCE]");
  }
  await rehearse(receipt, prior, tree, candidate, source);
}
