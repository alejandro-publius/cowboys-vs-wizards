"""Replay the measured behavior and check the exact diff seen by both Kiro runs."""
import hashlib
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory


HERE = Path(__file__).resolve().parent


def git(directory, *arguments):
    return subprocess.check_output(["git", "-C", str(directory), *arguments])


def extract_source(repo, commit, destination):
    paths = ["package.json", "src/game", "scripts", "packages/frontier-kit",
             ".kiro/specs/night-shift-balance-contract/requirements.md"]
    with subprocess.Popen(
        ["git", "-C", str(repo), "archive", commit, "--", *paths],
        stdout=subprocess.PIPE,
    ) as archive:
        subprocess.run(["tar", "-x", "-C", str(destination)], stdin=archive.stdout, check=True)
        if archive.wait() != 0:
            raise RuntimeError("git could not export the pinned source")
    git(destination, "init", "-q")
    git(destination, "config", "core.autocrlf", "false")


def observe(directory, case_id):
    output = subprocess.check_output(
        ["node", str(HERE / "probe.mjs"), case_id],
        cwd=directory, text=True,
    )
    return json.loads(output)


def check_case(directory, case):
    relative = case["path"]
    path = (directory / relative).resolve()
    if directory not in path.parents:
        raise ValueError("case path must be inside the disposable checkout")
    original = path.read_bytes()
    before = case["before"].encode()
    after = case["after"].encode()
    if original.count(before) != 1:
        raise ValueError(f"{case['id']}: expected one source match in {relative}")
    git(directory, "add", "--", relative)
    try:
        baseline = observe(directory, case["id"])
        path.write_bytes(original.replace(before, after, 1))
        patch = git(directory, "diff", "--no-ext-diff", "--no-textconv", "--binary", "--", relative)
        actual_digest = hashlib.sha256(patch).hexdigest()
        if actual_digest != case["diffSha256"]:
            raise ValueError(f"{case['id']}: diff fingerprint mismatch ({actual_digest})")
        changed = observe(directory, case["id"])
    finally:
        path.write_bytes(original)
    observed = {"original": baseline, "change": changed}
    if observed != case["observed"]:
        raise ValueError(f"{case['id']}: behavior mismatch {observed!r}")
    print(f"{case['id']}  {relative}  {actual_digest[:12]}  verified")


def check_record(study):
    guide = (HERE / "guide.md").read_text()
    initial_digest = hashlib.sha256(guide.encode()).hexdigest()
    if initial_digest != study["initialProtocol"]["guideSha256"]:
        raise ValueError("initial guide fingerprint mismatch")
    boundary = "\n\n6. **Release"
    if guide.count(boundary) != 1:
        raise ValueError("expected the original evidence paragraph before item 6")
    transfer = study["transferProtocol"]
    additional = " " + transfer["paragraphAddedToItem5"]
    clarified = guide.replace(boundary, additional + boundary, 1)
    if hashlib.sha256(clarified.encode()).hexdigest() != transfer["clarifiedGuideSha256"]:
        raise ValueError("clarified guide fingerprint mismatch")

    reviews = [review for case in study["cases"] for review in case["reviews"]]
    ids = [review["reviewId"] for review in reviews]
    if len(ids) != 10 or len(set(ids)) != len(ids):
        raise ValueError("expected ten distinct native review IDs")


def main():
    study = json.loads((HERE / "study.json").read_text())
    check_record(study)
    repo = Path(git(HERE, "rev-parse", "--show-toplevel").decode().strip())
    with TemporaryDirectory(prefix="showdown-review-study-") as tmp:
        directory = Path(tmp).resolve()
        extract_source(repo, study["sourceCommit"], directory)
        for case in study["cases"]:
            check_case(directory, case)


if __name__ == "__main__":
    main()
