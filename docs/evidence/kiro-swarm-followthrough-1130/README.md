# Kiro capability checks

Verified November 30, 2026 PT. The project audit workers were separate Kiro CLI
3.8.0 V3 sessions using Opus 5.5 and pinned to
[732bf6a](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/732bf6a63ef2d621f47dda56b147961ef769c77f).
All runtime experiments used disposable files.

## Bounded goal

Kiro CLI 3.8.0 on the V2 harness fixed the derived cross-session audit fixture:
an observation-only row incorrectly named a writer. The independent assertion
required `writer: null` and the two other fields unchanged. It failed before
the prompt and passed after the native tool edit. The terminal showed
**Iteration 1/2**, **Goal complete** and **0.58 credits**. [Result](bounded-goal.json)
· [Earlier guided compaction receipt](../kiro-resource-closeout-1130/guided-compaction.json)

## External-editor ACP bridge

Vim 9.0 sent the prompt from a real editor buffer to Kiro CLI 3.8.0 over ACP.
The V3 session selected Opus 5.5 and began one prompt. Kiro called back to the
client for the disposable file, completed that read, and returned the contents
to a new Vim buffer. An independent comparison matched the returned file
byte-for-byte. The specimen’s digest stayed the same. [Result](vim-acp.json)
· [Protocol documentation](https://kiro.dev/docs/cli/acp/)

To reproduce with signed-in Kiro CLI and Python 3, copy the adapter and three
editor fixture files from this directory to a temporary directory. The adapter
permits one named file read and rejects other client operations.

```sh
scratch=$(mktemp -d)
mkdir "$scratch/editor"
cp acp_probe.py "$scratch/"
cp editor-prompt.txt receipt-specimen.txt run.vim "$scratch/editor/"
vim -Nu NONE -U NONE -i NONE -n -es "$scratch/editor/editor-prompt.txt" \
  -S "$scratch/editor/run.vim"
cmp "$scratch/editor/receipt-specimen.txt" "$scratch/editor/editor-result.txt"
```

## Preview-spec provenance

The [audit](preview-spec-provenance.md) separates Kiro’s acceptance contracts
and property checks from Rachel and Fable’s historical implementation. It
also records when the old preview paths were retired.

## Two-game Frontier Kit verification

The native Kiro worker ran 39 strict tests on the pinned main revision,
including the archived Showdown replay. The coordinator independently
reproduced all 39 with zero skips. On the same revision, Poker’s standard
discard policy passed the gate and the stand-pat control failed it. The
proof covers the shared seeded generator and paired-cohort audit. Each
game retains its own rules. [Results](frontier-kit-verified.json)
· [Category-specific reuse evidence](../frontier-kit-two-games.md)

## Built-in Guide

The CLI V2 `/guide` mode ran one documentation introspection and identified
`kiro-cli agent list` to locate Showdown reviewers. The coordinator checked
the command against the installed CLI help. [Result](guide-agent.json)
· [Guide documentation](https://kiro.dev/docs/cli/chat/guide/)

## Crew browser recovery and contributor handoffs

Kiro reproduced a Chrome disconnect and made the Crew probe reject it promptly.
The coordinator ran the original two-revision trial locally. It held the
stale candidate, retried only that item, kept the baseline receipt byte-for-byte,
and verified the corrected candidate. A Crew Conductor run and its scheduled
repeat still require native ledger receipts. [Review and local report](crew-selective-retry-review.json)

A separate worker reviewed the Rachel and Fable handoffs and ran 37 Showdown
tests. The [handoff reconciliation](handoff-reconciliation.md) records the
shipped outcomes and remaining owner decisions.
