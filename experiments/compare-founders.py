"""Reproduce the paired founder comparisons with Python 3 and Node.js."""
import argparse
import csv
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from itertools import product
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/founders"
PILOT = [307, 731, 6648]
SEEDS = PILOT + [101, 202, 303, 404, 505, 606]
ARMS = ["shared", "nuclear", "neutral", "generations"]
HORIZONS = {365: 10, 48: 60}


def launch(seed, arm, days, *extra):
    result = subprocess.check_output(
        ["node", "experiments/founders.mjs", str(seed), arm, str(days), *extra],
        cwd=ROOT, text=True)
    return list(map(json.loads, result.splitlines()))


def save(name, rows):
    with (OUT / f"{name}.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=rows[0].keys(), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def pedigree():
    rows = []
    for seed in SEEDS:
        people = launch(seed, "generations", 365, "--pedigree")
        assert people == launch(seed, "generations", 48, "--pedigree")
        assert len(people) == 72
        assert sum(p["ageMonths"] < 15 * 12 for p in people) == 30
        assert sum(p["generation"] == 3 for p in people) == 14
        rows.extend(people)
    print("Founders", len(rows), "aged >60", sum(p["ageMonths"] > 720 for p in rows))
    save("pedigree", rows)


def summary(ends, days, arm):
    group = [ends[seed, arm, days] for seed in SEEDS]

    def count(k):
        return sum(r[k] for r in group)

    def percent(a, b):
        return round(count(a) * 100 / count(b), 2)

    return dict(days=days, arm=arm, worlds=len(group),
                medianAlive=median(r['alive'] for r in group),
                **{k: count(k) for k in ("alive", "births", "deaths", "minor", "under3",
                                          "grandmothers", "helpers", "grandLessons")},
                minorRate=round(1000 * count("minor") * days * 24 / count("under18"), 2),
                infantToddlerRate=round(1000 * count("under3") * days * 24 / count("under3Hours"), 2),
                residentPct=percent("residentDays", "childDays"),
                helperPct=percent("grandmothers", "helpers"))


def compare(args):
    with (ROOT / "docs/households/worlds.csv").open() as stream:
        prior = {(int(r["seed"]), int(r["days"])): r for r in csv.DictReader(stream)
                 if r["group"] in ("generations", "noMagic") and r["arm"] == "shared"}

    def fetch(key):
        seed, arm, days = key
        if args.read:
            lines = (args.read / f"{seed}-{arm}-{days}.jsonl").read_text().splitlines()
            rows = list(map(json.loads, lines))
        else:
            rows = launch(seed, arm, days)
        assert [r["year"] for r in rows] == list(range(HORIZONS[days] + 1)), key
        for r in rows:
            assert (r["seed"], r["arm"], r["days"]) == key
            assert r["alive"] == 72 + r["births"] - r["deaths"]
            assert r["residentDays"] <= r["grandDays"] <= r["childDays"]
            assert r["under3"] <= r["minor"] <= r["hunger"] <= r["deaths"]
            assert r["cost"] == 1.25 * r["milk"]
        first = rows[0]
        if arm != "shared":
            assert first["u15"] == 30 and first["pairs"] == 126
            assert first["firstDegree"] == (0 if arm == "nuclear" else 18)
            assert first["third"] == (0 if arm == "nuclear" else 14)
        elif seed in PILOT:
            old = prior[seed, days]
            for k in ("alive", "births", "under18", "minor", "under3", "hunger", "milk",
                      "helpers", "grandmothers", "grandLessons"):
                assert int(old[k]) == rows[-1][k], (key, k, old[k], rows[-1][k])
        return rows

    annual, ends = [], {}
    keys = list(product(SEEDS, ARMS, HORIZONS))
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        for key, rows in zip(keys, pool.map(fetch, keys)):
            annual.extend(rows)
            ends[key] = rows[-1]
    save("annual", annual)
    save("worlds", list(ends.values()))
    summaries = [summary(ends, days, arm) for days in HORIZONS for arm in ARMS]
    save("summary", summaries)
    # Keep the downloadable and server versions of the study on the same data.
    curves = {days: {seed: {arm: [] for arm in ARMS} for seed in SEEDS} for days in HORIZONS}
    for r in annual:
        curves[r["days"]][r["seed"]][r["arm"]].append(r["alive"])
    report = {"curves": curves, "summaries": summaries}
    (OUT / "series.js").write_text("const observations = " + json.dumps(report) + "\n")
    for days in HORIZONS:
        for control in ARMS[:-1]:
            for field in ("alive", "minor"):
                delta = [ends[s, "generations", days][field] - ends[s, control, days][field]
                         for s in SEEDS]
                print(days, "generations minus", control, field, delta, "median", median(delta))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--read", type=Path, help="Reuse individual JSONL runs")
    parser.add_argument("--jobs", type=int, default=4)
    parser.add_argument("--pedigree-only", action="store_true")
    args = parser.parse_args()
    pedigree()
    if not args.pedigree_only:
        compare(args)
