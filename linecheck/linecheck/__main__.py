"""python -m linecheck: score every scripted attempt and print what the checks caught."""

from .harness import run, summarize
from .pages import format_amount


def main() -> None:
    results = run()
    for r in results:
        outcome, answer, tries = r.decision
        print(f"\n{r.question.id}  (correct answer {format_amount(r.question.gold)})")
        for i, (a, v) in enumerate(zip(r.attempts, r.verdicts), 1):
            mark = {"accept": "PASS", "reject": "FAIL", "abstain": "SKIP"}[v.status]
            print(f"  {i}. {format_amount(a.answer):>10}  {mark}  {v.reason}")
        if outcome == "routed":
            print(f"  -> no attempt passed; routed to a preparer")
        else:
            print(f"  -> answered {format_amount(answer)} on try {tries} ({outcome})")

    s = summarize(results)
    print(
        f"\nModel alone:     {s['raw_wrong']}/{s['attempts']} wrong numbers sent on, "
        f"pass@1 {s['raw_pass_at_1']}/{s['questions']}, pass^{s['k']} {s['raw_pass_hat_k']}/{s['questions']}"
    )
    print(
        f"Behind LineCheck: {s['accepted_wrong']}/{s['attempts']} wrong numbers sent on, "
        f"{s['decided_right']}/{s['questions']} answered correctly, {s['routed']}/{s['questions']} routed to a preparer, "
        f"{s['rejected_right_ungrounded']} right-but-unsourced attempts held back"
    )
    other = s["rejected_right"] - s["rejected_right_ungrounded"]
    if other:
        print(f"                  {other} other right attempts held back for failing a check")


if __name__ == "__main__":
    main()
