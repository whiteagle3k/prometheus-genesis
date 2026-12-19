"""Read a Genesis snapshot as isolated Prometheus emotional states and goals.

Run from Prometheus with python -m extensions.genesis.observer world.json.
No service startup, tool access, model inference, persistent memory or writes.
"""
import argparse
from datetime import datetime, timedelta
import json
from pathlib import Path

from core.affect import MoodState
from core.goal import Goal, GoalManager


def entities(snapshot):
    """Expose the current intention and recent episodes to a Python observer."""
    moment = datetime(1, 1, 1) + timedelta(hours=snapshot["time"])
    for person in snapshot["people"]:
        if person.get("died"):
            continue
        identity = f"genesis/{snapshot['origin']}/{person['id']}"
        goals = GoalManager()
        active = Goal(
            id=f"{identity}/{person['action']}",
            description=person["reason"],
            priority=min(1., max(person['hunger'], person['thirst'], 100-person['energy']) / 100),
            status="active",
            origin="reflex",
            created_at=moment,
            metadata={"action": person["action"], "source": "genesis", "hour": snapshot["time"]},
        )
        goals.add_goal(active)
        yield identity, MoodState(**person["mood"]), goals, tuple(person["memory"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    args = parser.parse_args()
    state = json.loads(args.snapshot.read_text(encoding="utf-8"))
    for key, mood, goals, episodes in entities(state):
        goal, = goals.get_active_goals()
        print(json.dumps(dict(id=key, mood=mood.get_state_dict(),
                              focus=goal.to_dict(), memory=episodes), ensure_ascii=False))
