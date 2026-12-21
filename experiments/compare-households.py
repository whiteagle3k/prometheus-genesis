"""Audit matched runs before publishing any results. See docs/households/README.md."""
import csv
import json
import sys
from pathlib import Path

raw = Path(sys.argv[1])
docs = Path(__file__).resolve().parents[1] / "docs"
arms = "control care energy stores local open family packed".split()
seeds = [307, 731, 6648, 6908]
previous = {(int(r["days"]), int(r["seed"])): r
            for r in csv.DictReader((docs / "persistence/worlds.csv").open())
            if r["arm"] == "control" and r["group"] in ("screen", "pilot")}
annual, worlds, losses, lineage = [], [], [], []


def read_rows(path):
    return [json.loads(line) for line in path.read_text().splitlines()]


def flatten(row):
    fields = {}
    for key, value in row.items():
        if isinstance(value, list):
            labels = ("Plant", "Meat", "Fish") if len(value) == 3 else ("M", "F")
            for label, amount in zip(labels, value):
                fields[key + label] = amount
        elif key == "stats":
            fields.update(value)
        else:
            fields["under3" if key == "infant" else key] = value
    return fields


def collect(group, days, seed, arm, horizon):
    folder = raw / "historical" if group == "noMagic" else raw / group if group == "generations" else raw
    name = folder / f"{seed}-{arm}-{days}"
    series = read_rows(name.with_suffix(".jsonl"))
    events = read_rows(name.with_suffix(".loss"))
    assert series, name
    last = series[-1]
    assert len(series) == horizon or last["alive"] == 0, name
    assert last["minor"] == len(events) and last["infant"] == sum(e["age"] < 3 for e in events)
    for i, row in enumerate(series, 1):
        assert [row[k] for k in ("seed", "arm", "days", "horizon", "year")] == [seed, arm, days, horizon, i]
        assert row["alive"] or i == len(series)
        if arm != "control":
            assert row["stats"]["cost"] == 1.25 * row["stats"]["milk"]
        if arm != "open":
            assert not row["outside"]
        annual.append(dict(group=group, **flatten(row)))
    for e in events:
        assert (e["days"], e["seed"], e["arm"]) == (days, seed, arm)
        assert e["stock"] <= e["local"] and 0 <= e["age"] < 18
        losses.append(dict(group=group, **e))
    if arm == "control" and group != "noMagic":
        prior = previous[days, seed]
        for old, new in zip(("observed", "births", "hunger", "childHunger", "personHours"),
                            ("year", "births", "hunger", "minor", "exposure")):
            assert int(prior[old]) == last[new], (name, old)
    if arm == "open" and days == 48:
        arrivals = list(csv.reader((raw / "recheck" / f"{seed}.csv").open()))
        assert len(arrivals) == last["outside"]
        for values in arrivals:
            assert int(values[0]) == seed and int(values[1]) == days
            lineage.append(dict(zip(("seed", "days", "immigrant", "origin", "sex", "children", "reached18"), values)))
    counts = {f"n{t}": series[t-1]["alive"] if t <= last["year"] else 0
              for t in (10, 25, 50, 100, 200) if t <= horizon}
    worlds.append(dict(group=group, **flatten(last), **counts,
                       rate=round(1000 * last["minor"] * days * 24 / last["under18"], 4),
                       kcalPerWorkHour=round(sum(last["delivered"]) / sum(last["work"]), 2),
                       empty=sum(e["local"] == 0 for e in events),
                       elsewhere=sum(e["other"] > 0 for e in events),
                       nearStock=sum(e["near"] and e["stock"] > 0 for e in events)))


for arm in arms:
    for seed in seeds:
        collect("screen", 48, seed, arm, 5000 if arm == "control" else 200)
    collect("pilot", 365, 6648, arm, 25)
for seed in seeds[:3]:
    for arm in ("control", "packed", "foster", "protected", "shared"):
        collect("noMagic", 365, seed, arm, 10)
    for arm in ("protected", "shared"):
        collect("generations", 48, seed, arm, 60)

# Compare the same observation window in the original and revised nursing trials.
feeding = []
for arm in ("foster", "protected"):
    trace = list(csv.DictReader((raw / (arm + ".csv")).open()))[:855]
    assert trace and int(trace[0]["hour"]) == 33979
    for i, row in enumerate(trace, 1):
        assert int(row["ageHours"]) == i
        assert int(row["motherMilk"]) <= 30
        feeding.append(dict(seed=307, arm=arm, child=95, **row))
    if arm == "foster":
        assert int(trace[-1]["hour"]) == 34833 and float(trace[-1]["hp"]) == 0

for name, data in (("annual", annual), ("worlds", worlds), ("losses", losses),
                   ("lineage", lineage), ("feeding", feeding)):
    with (docs / "households" / (name + ".csv")).open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=dict.fromkeys(k for row in data for k in row), lineterminator="\n")
        writer.writeheader()
        writer.writerows(data)
    print(name, len(data))
