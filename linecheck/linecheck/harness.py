"""Run the eval set: score each attempt as the model alone, then again behind LineCheck.

The model alone hands every number it produces to a preparer. Behind LineCheck, an attempt only
gets through if every check passes; the policy retries until one does (up to k tries) and routes
the question to a preparer if none does.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

from .pages import Page, load_folder
from .verify import Attempt, Citation, Question, Target, Verdict, verify

ROOT = Path(__file__).resolve().parent.parent
FIXTURES = ROOT / "fixtures"


def load_questions(path: Path) -> list[Question]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return [
        Question(
            id=q["id"],
            client=q["client"],
            prompt=q["prompt"],
            year=q["year"],
            targets=tuple(Target(**t) for t in q["targets"]),
            combine=q["combine"],
            invariant=q.get("invariant"),
            gold=q.get("gold"),
            explain=q.get("explain", ""),
        )
        for q in raw
    ]


def load_attempts(path: Path) -> dict[str, list[Attempt]]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return {
        qid: [
            Attempt(
                answer=a["answer"],
                citations=tuple(Citation(c["doc"], c["page"], str(c["line"]), c["value"]) for c in a.get("citations", [])),
                mode=a.get("mode", ""),
            )
            for a in attempts
        ]
        for qid, attempts in raw.items()
    }


@dataclass
class Result:
    question: Question
    pages: list[Page]
    attempts: list[Attempt]
    verdicts: list[Verdict]

    def right(self, attempt: Attempt) -> bool:
        return attempt.answer is not None and attempt.answer == self.question.gold

    def wrong(self, attempt: Attempt) -> bool:
        return attempt.answer is not None and attempt.answer != self.question.gold

    @property
    def first_accepted(self) -> int | None:
        """Retry until verified: the index of the first attempt LineCheck lets through."""
        return next((i for i, v in enumerate(self.verdicts) if v.accepted), None)

    @property
    def decision(self) -> tuple[str, int | None, int]:
        """(outcome, answer, tries): outcome is 'right', 'wrong' or 'routed' to a preparer."""
        i = self.first_accepted
        if i is None:
            return "routed", None, len(self.attempts)
        a = self.attempts[i]
        return ("right" if self.right(a) else "wrong"), a.answer, i + 1


def client_folder(fixtures: Path, client: str) -> Path:
    """The client's folder, which has to sit inside fixtures/clients: "../" can't reach anything else."""
    clients = (fixtures / "clients").resolve()
    folder = (clients / client).resolve()
    if folder == clients or not folder.is_relative_to(clients):
        raise ValueError(f"client {client!r} isn't a folder inside {clients}")
    return folder


def run(fixtures: Path = FIXTURES) -> list[Result]:
    questions = load_questions(fixtures / "questions.json")
    attempts = load_attempts(fixtures / "attempts.json")
    folders: dict[str, list[Page]] = {}
    results = []
    for q in questions:
        if q.client not in folders:
            folders[q.client] = load_folder(client_folder(fixtures, q.client))
        pages = folders[q.client]
        tries = attempts[q.id]
        results.append(Result(q, pages, tries, [verify(q, a, pages) for a in tries]))
    return results


def _ungrounded(verdict: Verdict) -> bool:
    return any(c.name == "grounded" and not c.ok for c in verdict.checks)


def summarize(results: list[Result]) -> dict[str, int]:
    every = [(r, a, v) for r in results for a, v in zip(r.attempts, r.verdicts)]
    decisions = [r.decision[0] for r in results]
    return {
        "questions": len(results),
        "attempts": len(every),
        "k": max((len(r.attempts) for r in results), default=0),
        # The model alone. A question with no attempts counts as neither right first time nor right every time.
        "raw_pass_at_1": sum(bool(r.attempts) and r.right(r.attempts[0]) for r in results),
        "raw_pass_hat_k": sum(bool(r.attempts) and all(r.right(a) for a in r.attempts) for r in results),
        "raw_right": sum(r.right(a) for r, a, _ in every),
        "raw_wrong": sum(r.wrong(a) for r, a, _ in every),
        # Behind LineCheck, attempt by attempt
        "accepted_right": sum(v.accepted and r.right(a) for r, a, v in every),
        "accepted_wrong": sum(v.accepted and r.wrong(a) for r, a, v in every),
        "rejected_wrong": sum(not v.accepted and r.wrong(a) for r, a, v in every),
        "rejected_right": sum(not v.accepted and r.right(a) for r, a, v in every),
        "rejected_right_ungrounded": sum(not v.accepted and r.right(a) and _ungrounded(v) for r, a, v in every),
        # Behind LineCheck, retrying until an attempt passes
        "decided_right": decisions.count("right"),
        "decided_wrong": decisions.count("wrong"),
        "routed": decisions.count("routed"),
    }
