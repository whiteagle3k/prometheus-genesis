"""Private, one-shot EvoSim adapter for the Prometheus Decisions client."""
import asyncio
import json
import os
import sys

from core.decisions import Decisions

LABELS = {
    "person": {
        "fish": "Fish in the shallows", "hunt": "Pursue visible prey",
        "forage": "Gather edible plants", "wood": "Collect firewood",
        "care": "Help an injured person", "invent": "Experiment with a tool",
        "study": "Study a nearby mineral", "explore": "Explore a known route",
    },
    "scout": {
        "strike": "Close for a hunt now. An attempt can fail or injure the hunter.",
        "track": "Keep a safe distance, watch the prey and reassess in a few hours.",
        "retreat": "Break contact and move away from the animal.",
    },
    "camp": {
        "provision": "Prioritize food gathering", "shelter": "Prioritize care and fuel",
        "discover": "Prioritize exploration and learning",
    },
}


SCOUT_GUIDE = (
    "Decide for one hunter-gatherer encountering a wild animal. Only the observations "
    "for this individual are known. Compare the risk and energy cost of a failed hunt "
    "with the need for food, daylight left and the cost of carrying meat home. "
    "Range is distance to prey. ReturnDistance is distance home. Daylight is time left. "
    "Allies counts visible potential helpers, not guaranteed participants. RequiredAllies "
    "is the minimum number of other hunters for an attempt. A scout has other work. "
    "All numeric levels range from 0 to 4, with higher values meaning more. "
    "Select only one available option."
)


def allowed_options(role, options):
    return (role in LABELS and isinstance(options, list) and
            len(options) in ((2, 3) if role == "scout" else (2,)) and
            len(set(options)) == len(options) and set(options) <= LABELS[role].keys())


async def choose(client, rows, metrics=None):
    if not isinstance(rows, list) or not 1 <= len(rows) <= 16:
        return None
    questions, data = {}, {}
    for i, row in enumerate(rows):
        role, options = row["role"], row["options"]
        if not allowed_options(role, options):
            return None
        key = f"q{i}"
        data[key] = row["facts"]
        questions[key] = {
            "type": "choice",
            "instructions": (f"Use only observation {key}. " + SCOUT_GUIDE) if role == "scout" else (
                f"Choose a plausible short-term priority for this hunter-gatherer {role}. "
                f"Use only observation {key}. Other observations are unknown to this actor. "
                "Levels range from 0 (absent) to 4 (very high). Both options are feasible. "
                "Reasons are ordered by option. Plan means community priority, purpose means "
                "personal goal, practice means recent experience, kin means close ties. "
                "Alarm means remembered danger at that location and counts against it. "
                "Respect individual temperament and current needs. No future information."
            ),
            "criteria": {k: LABELS[role][k] for k in options},
        }
    result = await client.choose(data, questions)
    if result is None:
        return None
    if metrics is not None:
        metrics.update(input_tokens=result.input_tokens, elapsed_ms=round(result.elapsed_ms))
    return [{"pick": result.choices[k], "confidence": result.confidence[k]} for k in questions]


async def main():
    key = os.environ.get("EVOSIM_GEMINI_KEY")
    if not key:
        return None
    client = Decisions(key, proxy=os.environ.get("EVOSIM_DECISION_PROXY") or None, timeout=3.0)
    metrics = {}
    try:
        rows = json.loads(sys.stdin.buffer.read(24001))
        answers = await choose(client, rows, metrics)
        return {"answers": answers, "metrics": metrics} if answers else None
    finally:
        await client.aclose()


if __name__ == "__main__":
    try:
        print(json.dumps(asyncio.run(main())))
    except Exception:
        print("null")
