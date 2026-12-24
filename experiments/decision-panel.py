"""One research request, with no free text or world identifiers from a player.
Run via the panel runner. A reservation is never silently replayed.
"""
import json
import os
import sys
import time
from pathlib import Path

import httpx
from core.decision_engine import MODEL, parse
from core.decisions import API
from tools.decision_bridge import LABELS, SCOUT_GUIDE, allowed_options

CONTEXT = """Independent decisions from a simulation of early hunter-gatherers.
For each question choose the more plausible short-term activity for that person
or the priority for that camp. Use only its own observations. No information
about future outcomes is available. The listed options are feasible. Respect needs,
temperament, available skills and local knowledge. Numerical levels run from 0
(absent) to 4 (very high). Reasons are ordered by the two options as shown.
Plan means the camp priority, purpose a personal goal, practice recent experience,
kin a close relationship. Alarm means danger there and counts against an option."""
LEVELS = set("hunger energy thirst caution curiosity empathy focus confidence fear spear gather illness foodShortage woodShortage".split())


def question(row):
    role, options = row["role"], row["options"]
    assert allowed_options(role, options)
    facts = row["facts"]
    for k, v in facts.items():
        if role == "scout" and k == "prey":
            assert v in ("Wild boar", "Moose", "European bison", "Straight-tusked elephant")
        elif role == "scout" and k in ("adult", "scouting"):
            assert type(v) is bool
        elif k in LEVELS or (role == "scout" and k in ("risk", "range", "allies", "requiredAllies",
                                                      "returnDistance", "stamina", "health", "daylight")):
            assert type(v) is int and 0 <= v <= 4
        elif k in ("child", "rain"):
            assert type(v) is bool
        else:
            assert k == "reasons" and len(v) == 2
            assert all(set(r) <= {"plan", "purpose", "practice", "kin", "alarm"} for r in v)
    detail = json.dumps(facts, separators=(",", ":"), allow_nan=False)
    guide = SCOUT_GUIDE + " " if role == "scout" else ""
    return {"type": "choice", "instructions": guide + f"Choose for this {role}. Options in order: "
            + ", ".join(options) + ". Observations: " + detail,
            "criteria": {k: LABELS[role][k] for k in options}}


def main():
    key = os.environ.get("EVOSIM_GEMINI_KEY")
    if not key:
        raise SystemExit("Missing EVOSIM_GEMINI_KEY")
    rows = json.load(sys.stdin)
    if not 1 <= len(rows) <= 1000:
        raise SystemExit("Invalid panel size")
    questions = {f"q{i}": question(row) for i, row in enumerate(rows)}
    body = {"model": MODEL, "input": CONTEXT, "questions": questions}
    reservation = Path(sys.argv[1])
    start = time.perf_counter()
    meta = {"model": MODEL, "count": len(rows)}
    with reservation.open("x") as f:
        print(json.dumps(meta), file=f, flush=True)
        os.fsync(f.fileno())
    try:
        with httpx.Client(timeout=100, trust_env=False, follow_redirects=False) as client:
            response = client.post(API, json=body, headers={"x-goog-api-key": key})
        meta["status"] = response.status_code
        if response.status_code != 200:
            try:
                err = response.json()["error"]
                meta["error"] = err.get("status", "rejected")
                meta["message"] = err.get("message", "")[:240].replace(key, "[redacted]")
            except Exception:
                pass
            return
        data = response.json()
        judge = parse(data, questions, start)
        if judge is None:
            meta["error"] = "Invalid answer batch"
            return
        meta.update(tokens=judge.input_tokens, ms=round(judge.elapsed_ms),
                    answers=[{"pick": judge.choices[k], "confidence": judge.confidence[k]}
                             for k in questions])
    except Exception as exc:
        meta["error"] = type(exc).__name__
    finally:
        with reservation.open("a") as f:
            print(json.dumps(meta, separators=(",", ":")), file=f)
        print(json.dumps({k: v for k, v in meta.items() if k != "answers"}))


if __name__ == "__main__":
    main()
