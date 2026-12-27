"""Audit matched runs and publish synthetic measurements only. See docs/river-food."""
import csv
from collections import Counter
import json
import random
import statistics
import sys
from pathlib import Path

root = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / "docs/river-food"
historical = [r for r in map(json.loads, (out / "recovery-hourly.jsonl").read_text().splitlines()) if r["arm"] == "B"]
seeds = list(dict.fromkeys(r["seed"] for r in historical))
assert len(seeds) == 12 and len(historical) == 144
header = (root / "0A.csv").read_text().splitlines()[0].split(",")
annual, snapshots, deaths, risks, checks, effort, closure, families = ([] for _ in range(8))


def write(name, rows):
    with (out / ("access" + name + ".csv")).open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=rows[0].keys(), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def yearly(key, start):
    lines = (root / (key + ".csv")).read_text().splitlines()
    rows = list(csv.DictReader(lines[int(key.startswith("0A")):], fieldnames=header))
    assert [int(r["year"]) for r in rows] == list(range(start, 201))
    for before, after in zip(rows, rows[1:]):
        assert all(float(before[k]) <= float(after[k]) for k in ("births","deaths","hungerDeaths","kg"))
    for r in rows:
        assert int(r["seed"]) == seed and r["arm"] == arm
        assert int(r["people"]) == 72 + int(r["births"]) + int(r["arrivals"]) - int(r["deaths"])
        assert min(float(v) for k, v in r.items() if k != "arm") >= 0
    return rows


for i, seed in enumerate(seeds):
    for arm in "AB":
        key = str(i) + arm
        short = yearly(key, 1)
        full = short[:1] + yearly(key + "2", 2)
        annual.extend(full)
        closed = yearly(key + "2closed", 2)
        assert closed[0] == full[1] and all(x["kg"] == full[1]["kg"] for x in closed)
        closure.extend(closed)
        family = json.loads((root / (key + "2.families")).read_text())
        assert family["people"] == int(full[-1]["people"])
        families.append(family)
        for t in (2, 5, 10, 25, 50, 100, 200):
            checks.append(short[t-1])
        bank = hunger = 0
        for year in (1, 2):
            stem = key if year == 1 else key + "2"
            days, losses, world = (json.loads((root / (stem + ext)).read_text()) for ext in (".days", ".loss", ""))
            assert len(days) == 366 and days[-1]["hunger"] == len(losses)
            if year == 2:
                for k in ("people", "grams", "camps", "trout", "grayling"):
                    assert days[0][k] == prev[k]
            elif arm == "A":
                for old in historical:
                    if old["seed"] == seed:
                        row = days[old["day"]]
                        assert [row["people"], row["bank"], row["grams"]/1000, row["trout"], row["grayling"]] == [
                            old["people"], old["bank"], old["kg"], old["fish"][0][0], old["fish"][1][0]]
            for d in (0, 1, 3, 7, 14, 30, 60, 90, 92, 120, 180, 184, 270, 275, 365):
                row = days[d]
                totals = [sum(col) for col in zip(*row["camps"])]
                snapshots.append(dict(seed=seed, arm=arm, year=year, day=d, people=row["people"],
                                      hunger=hunger+row["hunger"], bank=bank+row["bank"], kg=row["grams"]/1000,
                                      trout=row["trout"], grayling=row["grayling"], pantry=totals[1], cache=totals[2],
                                      plantsKcal=totals[3], meatKcal=totals[4], fishKcal=totals[5]))
            for r in losses:
                day = (r["hour"] - (year-1)*8760 - 1)//24
                assert 0 <= day < 365
                others = [c[1]+c[2] for j,c in enumerate(days[day]["camps"]) if j != r["camp"] and c[0]]
                surplus = [c[1]+c[2]-7200*c[0] for j,c in enumerate(days[day]["camps"]) if j != r["camp"] and c[0]]
                # Require the same donor to hold a reserve at both bounding censuses.
                pairs = zip(days[day]["camps"], days[day+1]["camps"])
                both = [min(x[1]+x[2]-7200*x[0], y[1]+y[2]-7200*y[0])
                        for j,(x,y) in enumerate(pairs) if j != r["camp"] and x[0] and y[0]]
                deaths.append(dict(r, otherCampMaxAtDayStart=max(others, default=0),
                                   otherCampBeyondThreeDays=max([0]+surplus),
                                   otherCampBothCensuses=max([0]+both)))
            prev = days[-1]
            hunger += len(losses)
            bank += prev["bank"]
            summary = full[year-1]
            assert [prev["people"], hunger, prev["grams"]/1000, prev["trout"], prev["grayling"]] == [
                float(summary[k]) for k in ("people","hungerDeaths","kg","troutAdults","graylingAdults")]
            activity = world.get("riverAccess", {})
            effort.append(dict(seed=seed, arm=arm, year=year, driveCatch=world["riverFood"]["stats"]["driveCatch"],
                               **{k:activity.get(k,0) for k in ("moved","returned","searches","switches","smoked","dried")}))
        projected = json.loads((root / (stem + ".risks")).read_text())
        assert len(projected) + hunger == int(full[-1]["hungerDeaths"])
        by_year = Counter((entry[2]+3)//4 for entry in projected)
        for previous, row in zip(full[1:], full[2:]):
            assert int(row["hungerDeaths"])-int(previous["hungerDeaths"]) == by_year[int(row["year"])]
        for entry in projected:
            assert entry[:2] == [seed, arm] and 9 <= entry[2] <= 800
            assert entry[-2] > 0 and 0 <= entry[-1] <= 1
            risks.append(dict(zip("seed arm quarter camp person need land fish stored gap risk".split(), entry, strict=True)))

validation = list(csv.DictReader((root / "validation.csv").open()))
assert len(validation) == 96
reference = {(r["seed"], r["arm"], r["day"]):r for r in snapshots if r["year"]==1}
for r in validation:
    key = int(r["seed"]), r["arm"], int(r["day"])
    assert (r["fold"] == "test") == (key[0] in seeds[8:])
    assert all(float(r[k]) == reference[key][k] for k in ("people","hunger","kg"))
for arm in "AB":
    held_out = [r for r in validation if r["arm"]==arm and r["fold"]=="test"]
    assert len(held_out) == 16
    for metric in ("People","Hunger","Kg"):
        print("MAE", arm, metric, *[round(statistics.mean(
            abs(float(r[prefix+metric])-float(r[metric.lower()])) for r in held_out), 2)
            for prefix in ("legacy","projected")])
for suffix, rows in [("",annual),("-hourly",snapshots),("-losses",deaths),("-risks",risks),
                     ("-effort",effort),("-closed",closure),("-families",families),("-sensitivity",checks),("-validation",validation)]:
    print(suffix, len(rows))
    write(suffix, rows)

for arm in "AB":
    losses = [r for r in deaths if r["arm"] == arm]
    print(arm, len(losses), "empty", sum(r["pantry"]+r["cache"] == 0 for r in losses),
          "other camp >= 24k", sum(r["otherCampMaxAtDayStart"] >= 24000 for r in losses))
    print("3 days plus", sum(x["otherCampBeyondThreeDays"] > 0 for x in losses))
    print("available", {k:sum(r[k] > 0 for r in losses) for k in ("plants","game","carried","nearbyAdults","dayTripAdults")})
    for year in (1,2):
        r = [x for x in snapshots if x["year"]==year and x["arm"]==arm]
        print(year, "increments", {k:round(sum(x[k] for x in r if x["day"]==365)-sum(x[k] for x in r if x["day"]==0),2)
                                   for k in ("bank","kg","plantsKcal","meatKcal","fishKcal")})
    print("effort", {k:sum(x[k] for x in effort if x["arm"]==arm and x["year"]==2) for k in list(effort[0])[3:]})
    print("year 2 MAE", statistics.mean(abs(int(a["people"])-int(b["people"])) for a,b in
          zip([x for x in annual if x["arm"]==arm and x["year"]=="2"], [x for x in checks if x["arm"]==arm and x["year"]=="2"])))
    for year in (1,2,10,50,100,200):
        group = [x for x in annual if x["arm"]==arm and int(x["year"])==year]
        print(arm,year,[round(sum(float(x[k]) for x in group),2) for k in header[3:]])
        if year==200:
            print("occupied",[(r["seed"],r["people"]) for r in group if int(r["people"])])
            print("basin loss", [r["seed"] for r in group if int(r["graylingLostRivers"])])
for year in (1,2,200):
    counts = [int(x["people"]) for x in annual if int(x["year"])==year]
    diffs = [b-a for a,b in zip(counts[::2],counts[1::2])]
    rng = random.Random(78)
    samples = sorted(sum(rng.choices(diffs,k=12))/12 for _ in range(10000))
    print(year, diffs, statistics.mean(diffs), samples[249], samples[9749])
