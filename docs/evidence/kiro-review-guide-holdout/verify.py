"""Recreate each proposed change in a throwaway local clone and run its behavioral probe."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
BASE = "7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b"
ARCHIVE = "eedab9385931e093e156fdb7885c470eb2ec64eb"
INPUTS = [
    "package.json", "scripts", "src/game", "src/review/billy-bot-duel.js",
    "src/ui/billy-replay.data.js", "src/ui/field-trial-replay.js", "src/ui/field-trial-data.js",
    "docs/evidence/night-shift-repair/fresh.json", "docs/evidence/night-shift-repair/witness.json",
    "proof/replays/billy-attack.json",
]

def git(root, *args):
    return subprocess.check_output(["git", "-C", str(root), *args])

def observe(root, probe):
    out = subprocess.check_output(["node", str(HERE/"probe.mjs"), probe], cwd=root, text=True)
    return json.loads(out)

def run(cases, destination=None):
    repo = Path(git(HERE, "rev-parse", "--show-toplevel").decode().strip())
    for ref in [BASE, ARCHIVE]:
        git(repo, "cat-file", "-e", ref+"^{commit}")
    with TemporaryDirectory(prefix="showdown-held-out-") as tmp:
        work = Path(tmp).resolve()/"checkout"
        subprocess.run(["git", "clone", "--quiet", "--shared", "--no-checkout", str(repo), str(work)], check=True)
        git(work, "config", "core.autocrlf", "false")
        git(work, "update-ref", "--no-deref", "HEAD", BASE)
        git(work, "checkout", BASE, "--", *INPUTS)
        baseline = {}
        for case in cases:
            if case["probe"] not in baseline:
                baseline[case["probe"]] = observe(work, case["probe"])
            original = baseline[case["probe"]]
            assert original == case["original"], (case["id"], "baseline", original, case["original"])
            path = (work/case["path"]).resolve()
            if work not in path.parents:
                raise ValueError("case path is outside the throwaway checkout")
            source = path.read_bytes()
            before = case["before"].encode()
            assert source.count(before) == 1, (case["id"], "replacement not unique")
            try:
                path.write_bytes(source.replace(before, case["after"].encode(), 1))
                diff = git(work, "diff", "--no-ext-diff", "--no-textconv", "--no-color", "--full-index",
                           "--src-prefix=a/", "--dst-prefix=b/", "--unified=3", "--", case["path"])
                changed = observe(work, case["probe"])
            finally:
                path.write_bytes(source)
            digest = sha256(diff).hexdigest()
            assert changed == case["changed"], (case["id"], "changed", changed, case["changed"])
            assert (original == changed) == (case["verdict"] == "clear"), case["id"]
            if "diffSha256" in case:
                assert digest == case["diffSha256"], (case["id"], "diff hash", digest)
            else:
                assert destination is not None, "missing registered diff hash"
            if destination:
                (destination/(case["id"]+".diff")).write_bytes(diff)
            print(f'{case["id"]} {case["probe"]:<8} {digest} '+json.dumps(changed, separators=(",",":")), flush=True)

if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--save-diffs", type=Path, help="also write the ten reconstructed patches to a directory")
    options = parser.parse_args()
    if options.save_diffs:
        options.save_diffs.mkdir(parents=True, exist_ok=True)
    run(json.loads((HERE/"cases.json").read_text()), options.save_diffs)
