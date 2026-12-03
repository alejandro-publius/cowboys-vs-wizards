"""Tabulate the preregistered decisions from the published final Kiro responses."""
from collections import Counter
from decimal import Decimal
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent

def tally(cases, reviews):
    answers = {c["id"]: c["verdict"] for c in cases}
    indexed = {(r["case"], r["arm"], r["repetition"]): r for r in reviews}
    expected = {(case,arm,rep) for case in answers for arm in ("baseline","production") for rep in (1,2)}
    if not set(indexed) <= expected or len(indexed) != len(reviews):
        raise ValueError("Duplicate or unregistered case, arm or repetition")
    sessions = [r["session"] for r in reviews if r["session"]]
    if len(set(sessions)) != len(sessions):
        raise ValueError("Two recorded reviews have the same Kiro session ID")

    summary = {"scheduled": len(expected), "returned": len(reviews),
               "unobservedSlots": len(expected)-len(reviews)}
    def verdict(review):
        answer = review.get("answer")
        return answer.get("verdict") if answer else None

    for arm in ("baseline", "production"):
        rows = [r for r in reviews if r["arm"]==arm]
        known = [Decimal(str(r["credits"])) for r in rows if r["credits"] is not None]
        bad = [r for r in rows if answers[r["case"]]=="block"]
        good = [r for r in rows if answers[r["case"]]=="clear"]
        summary[arm] = {
            "decisionCount": len(rows),
            "correct": sum(verdict(r)==answers[r["case"]] for r in rows),
            "detectedRegressions": sum(verdict(r)=="block" for r in bad),
            "clearedControls": sum(verdict(r)=="clear" for r in good),
            "falseAlarms": sum(verdict(r)=="block" for r in good),
            "missedRegressions": sum(verdict(r)=="clear" for r in bad),
            "abstentions": sum(verdict(r) is None for r in rows),
            "statedRegressionSeverities": dict(Counter((r["answer"] or {}).get("severity") for r in bad)),
            "credits": str(sum(known)), "meteredSessions": len(known),
        }
    pairs = Counter()
    for case, truth in answers.items():
        for rep in (1,2):
            if (case,"baseline",rep) not in indexed or (case,"production",rep) not in indexed:
                continue
            a = verdict(indexed[case,"baseline",rep]) == truth
            b = verdict(indexed[case,"production",rep]) == truth
            pairs["bothCorrect" if a and b else "baselineOnly" if a else "productionOnly" if b else "neitherCorrect"] += 1
    summary["pairedByCaseAndRepetition"] = dict(pairs)
    return summary

if __name__=="__main__":
    cases = json.loads((HERE/"cases.json").read_text())
    reviews = json.loads((HERE/"reviews.json").read_text())
    print(json.dumps(tally(cases,reviews), indent=2))
