"""Validate each paired island against the published D control and write CSVs."""
import csv
import json
import random
import runpy
import sys
from pathlib import Path
from statistics import median

prior = runpy.run_path(str(Path(__file__).with_name("generations-report.py")))
seeds, hours, table = [prior[k] for k in ("SEEDS", "HOURS", "table")]
archive = Path(__file__).resolve().parents[1] / "docs/community/census.csv"
metrics = ("people", "children", "camps", "inhabited", "withChildren", "births", "deaths", "hunger", "crossBirths",
           "crossAlive", "visits", "settled", "fusionAttempts", "fusionReturns", "fusions", "fusionPeople",
           "noLocal", "noIsland", "noMatch", "women", "personYears")
years = [1, 5, 10, 20, 30, 40, 50]


def validate(root):
    with archive.open() as handle:
        control = {(int(r["seed"]), int(r["year"])): r
                   for r in csv.DictReader(handle) if r["arm"] == "D"}
    data = {}
    for seed in seeds:
        for arm in "DFG":
            rows = prior["rows"](root / f"{arm}-{seed}.ndjson")
            assert rows[-1]["year"] == 50 or rows[-1]["people"] == 0
            for y in range(51):
                r = dict(rows[min(y, len(rows) - 1)])
                if y >= len(rows):
                    assert r["people"] == 0
                    r.update(year=y, hash="")
                assert r["arm"] == arm and r["seed"] == seed and r["year"] == y
                assert r["people"] == 72 + r["births"] - r["deaths"]
                assert 0 <= r["crossAlive"] <= min(r["people"], r["crossBirths"])
                assert r["crossBirths"] <= r["births"]
                assert r["noIsland"] <= r["noLocal"]
                assert r["fusions"] + r["fusionReturns"] <= r["fusionAttempts"]
                if r["people"]:
                    assert r["elapsed"] == y * hours
                if arm == "D":
                    base = control[seed, y]
                    for key in ("elapsed", "hours", "people", "children", "births", "deaths",
                                "hunger", "camps", "women", "noMatch", "visits"):
                        assert r[key] == int(base[key]), (seed, y, key)
                    assert r["hash"] == base["hash"], (seed, y, "checkpoint")
                else:
                    assert r["mutualMoves"] == r["settled"]
                    assert r["prioritiesChanged"] <= r["proposals"]
                    assert r["successions"] <= r["appointments"]
                r["inhabited"] = int(r["people"] > 0)
                r["withChildren"] = int(r["children"] > 0)
                r["personYears"] = round(r["hours"] / hours, 6)
                r["carried"] = int(y >= len(rows))
                data[arm, seed, y] = r
    return data


def compare(data):
    rng = random.Random(731)
    draws = [[rng.randrange(12) for _ in seeds] for _ in range(20000)]
    pairs = []
    for y in years:
        for contrast in ("DF", "DG", "FG"):
            for k in metrics:
                baseline, treatment = ([data[a, s, y][k] for s in seeds] for a in contrast)
                diff = [b - a for a, b in zip(baseline, treatment)]
                lo = hi = ""
                if y == 50:
                    dist = sorted(sum(diff[i] for i in draw)/12 for draw in draws)
                    lo, hi = round(dist[500], 3), round(dist[19499], 3)
                pairs.append(dict(year=y, contrast=contrast[1] + "-" + contrast[0], metric=k,
                                  baseline=round(sum(baseline), 3), treatment=round(sum(treatment), 3),
                                  mean=round(sum(diff)/12, 3), median=round(median(diff), 3),
                                  higher=sum(x > 0 for x in diff), same=diff.count(0),
                                  lower=sum(x < 0 for x in diff), low=lo, high=hi))
    return pairs


if __name__ == "__main__":
    root, out = map(Path, sys.argv[1:])
    data = validate(root)
    pairs = compare(data)
    out.mkdir(exist_ok=True, parents=True)
    table(out / "census.csv", list(data.values()))
    table(out / "comparisons.csv", pairs)
    for arm in "DFG":
        for y in (10, 20, 50):
            print(arm, y, {k: round(sum(data[arm, s, y][k] for s in seeds), 3) for k in metrics})
        if arm != "D":
            print(arm, {k: sum(data[arm, s, 50][k] for s in seeds) for k in
                        ("appointments", "successions", "initiatives", "introductions", "mutualMoves",
                         "assemblies", "proposals", "prioritiesChanged")})
