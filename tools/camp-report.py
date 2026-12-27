"""Publish paired camp-network statistics only. Run after camp-study.sh."""
import csv
import json
import random
import statistics
import sys
from collections import Counter
from pathlib import Path

root = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / "docs/river-food"


def read(path):
    with path.open() as stream:
        return list(csv.DictReader(stream))


reference = [x for x in read(out / "access.csv") if x["arm"] == "B"]
seeds = list(dict.fromkeys(int(r["seed"]) for r in reference))
assert len(seeds) == 12 and len(reference) == 2400
header = list(reference[0])
annual, hourly, activity, families, crossed, timing, deaths, risks = ([] for _ in range(8))


def series(key, first):
    lines = (root / (key + ".csv")).read_text().splitlines()
    rows = list(csv.DictReader(lines[int(key.startswith("0A")):], fieldnames=header))
    assert [int(r["year"]) for r in rows] == list(range(first, 201))
    for r in rows:
        assert int(r["seed"]) == seed and r["arm"] == arm
        assert int(r["people"]) == 72 + int(r["births"]) + int(r["arrivals"]) - int(r["deaths"])
        assert min(float(v) for k, v in r.items() if k != "arm") >= 0
    for a, b in zip(rows, rows[1:]):
        assert all(float(a[k]) <= float(b[k]) for k in ("births", "deaths", "hungerDeaths", "kg"))
    return rows


def load(name):
    return json.loads((root / name).read_text())


for i, seed in enumerate(seeds):
    for arm in "AB":
        key = str(i) + arm
        early = series(key, 1)
        full = early[:1] + series(key + "2", 2)
        cross = series(key + "2cross", 2)
        assert cross[0] == full[1]
        if arm == "A":
            assert [dict(x, arm="B") for x in full] == reference[i*200:(i+1)*200]
        annual.extend(full)
        crossed.extend(dict(x, projection="B" if arm == "A" else "A") for x in cross)
        timing.extend(early[y-1] for y in [2, 5, 10, 25, 50, 100, 200])
        family = load(key + "2.families")
        assert family["people"] == int(full[-1]["people"])
        families.append(family)
        for method in ("camps", "cross"):
            projected = load(key + "2." + method)
            assert len(projected) == 199
            for r in projected:
                if "sent" in r:
                    assert abs(r["sent"]-r["received"]) < 1e-6
                    activity.append(dict(r, projection="B"))
        losses = 0
        for y in (1, 2):
            stem = key if y == 1 else key+"2"
            w, data, lost = (load(stem + ext) for ext in ("", ".days", ".loss"))
            assert "balance 0" in (root / (stem + ".log")).read_text().splitlines()
            assert w["time"] == 8+y*8760 and w["origin"] == seed
            assert len(data) == 366 and len(lost) == data[365]["hunger"]
            assert bool(w.get("campNetwork")) == (arm == "B")
            if y == 2:
                for k in ("people","grams","trout","grayling","camps"):
                    assert data[0][k] == previous[k]
            previous = data[-1]
            losses += len(lost)
            assert [previous["people"], losses, previous["grams"]/1000, previous["trout"], previous["grayling"]] == [
                float(full[y-1][k]) for k in ("people", "hungerDeaths", "kg", "troutAdults", "graylingAdults")]
            for r in lost:
                day = (r["hour"]-(y-1)*8760-1)//24
                assert 0 <= day < 365
                pairs = zip(data[day]["camps"], data[day+1]["camps"])
                spare = [min(x[1]+x[2]-7200*x[0], z[1]+z[2]-7200*z[0])
                         for j,(x,z) in enumerate(pairs) if j != r["camp"] and x[0] and z[0]]
                deaths.append(dict(r, otherCampBothCensuses=max([0]+spare)))
            ex, net = w["exchange"]["stats"], w.get("campNetwork", {})
            if net:
                assert net["followed"] + sum(len(c.get("aidWindows", [])) for c in w["tribes"]) == net["donations"]
                assert net["fusions"] == w["bands"]["stats"]["fusions"]
            metrics = {k:ex[k] for k in ("trips","requests","kinRequests","missed","refused","unavailable",
                                         "deliveries","sent","delivered","lost","returnedGifts")}
            additions = {k:net.get(k,"") for k in ("scouts","lessons","recalls","invitations","early",
                                                   "donations","followed","donorRisk","relief")}
            marks = {f"{k}{d}":data[d][k] for d in (0,90,180,275,365) for k in ("people","hunger")}
            hourly.append(dict(seed=seed,arm=arm,year=y,camps=sum(c["size"]>0 for c in w["tribes"]),
                               moves=w["region"]["moves"],km=w["region"]["moveKm"],
                               mergers=w["bands"]["stats"]["fusions"],splits=len(w["tribes"])-6,
                               **metrics,**additions,**marks))
        by_year = Counter()
        for row in load(key + "2.risks"):
            assert row[:2] == [seed, arm] and 9 <= row[2] <= 800
            assert row[-2] > 0 and 0 <= row[-1] <= 1
            by_year[(row[2]+3)//4] += 1
            risks.append(dict(zip("seed arm quarter camp person need land fish stored gap risk".split(),row,strict=True)))
        for r in full[2:]:
            losses += by_year[int(r["year"])]
            assert losses == int(r["hungerDeaths"])

assert len(annual) == 4800 and len(activity) == len(crossed) == 4776
for name,rows in [("",annual),("-hourly",hourly),("-activity",activity),("-families",families),
                  ("-cross",crossed),("-timing",timing),("-losses",deaths),("-risks",risks)]:
    with (out / ("camps"+name+".csv")).open("w",newline="") as stream:
        writer=csv.DictWriter(stream,fieldnames=rows[0].keys(),lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print(name,len(rows))

for arm in "AB":
    events=[r for r in deaths if r["arm"]==arm]
    print(arm,"losses",len(events),"empty",sum(x["pantry"]+x["cache"]==0 for x in events),
          "elsewhere",sum(x["otherCampBothCensuses"]>0 for x in events))
    for y in (1,2):
        subset=[r for r in hourly if r["arm"]==arm and r["year"]==y]
        print(arm,y,{k:round(sum(x[k] or 0 for x in subset),2) for k in list(subset[0])[3:]})
    for series_name,rows in (("primary",annual),("cross",crossed),("early",timing)):
        for y in ([1,2,10,25,50,100,200] if series_name=="primary" else [2,200]):
            group=[x for x in rows if x["arm"]==arm and int(x["year"])==y]
            print(arm,series_name,y,sum(int(x["people"])>0 for x in group),
                  *[round(sum(float(x[k]) for x in group)) for k in header[3:]])
    compare=[abs(int(x["people"])-int(z["people"])) for x,z in zip(
        [r for r in annual if r["year"]=="2" and r["arm"]==arm],
        [r for r in timing if r["year"]=="2" and r["arm"]==arm])]
    print(arm,"next-year MAE",statistics.mean(compare),statistics.mean(compare[-4:]))
    print(arm,"activity",{k:round(sum(r[k] for r in activity if r["arm"]==arm and r["year"]==200),2)
                        for k in list(activity[0])[3:-1]})
for y in (1,2,200):
    counts=[int(x["people"]) for x in annual if int(x["year"])==y]
    delta=[b-a for a,b in zip(counts[::2],counts[1::2])]
    rng=random.Random(78)
    samples=sorted(statistics.mean(rng.choices(delta,k=12)) for _ in range(10000))
    print(y,delta,statistics.mean(delta),samples[249],samples[9749])
