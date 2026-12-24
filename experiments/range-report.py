"""Build the food-access comparison and migration atlas from complete local runs."""
import csv
import json
import random
import sys
from pathlib import Path
from statistics import median

seeds = [6648,731,2089,3701,4943,5869,7949,8563,9437,10949,12011,13883]
names = ["spring","summer","autumn","winter"]
labels = {"A":"Original island","B":"Larger island + food rules","R":"Larger island only",
          6648:"Danube · Vienna",731:"Seine · Paris",2089:"Rhine · Mainz"}
hours = 8760
archive = Path(__file__).resolve().parents[1] / "docs/bands/census.csv"


def table(path, items):
    fields = list(dict.fromkeys(k for row in items for k in row))
    with path.open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields, lineterminator="\n")
        writer.writeheader()
        writer.writerows(items)


def lines(path):
    return [json.loads(line) for line in path.read_text().splitlines()]


def read(root, preview):
    with archive.open() as f:
        control={(int(r["seed"]),int(r["year"])):r for r in csv.DictReader(f) if r["arm"]=="G"}
    census, moves, losses = {}, [], []
    for arm in ("ABC" if preview else "ABCRDEFQSH"):
        limit=preview or (5 if arm=="R" else 10 if arm in "DEFQSH" else 200)
        for seed in seeds[:3] if arm=="C" else seeds:
            file = root/f"{arm}-{seed}"
            rows=lines(file.with_suffix(".ndjson"))[:limit+1]
            assert len(rows)==limit+1 or rows[-1]["people"]==0, (arm,seed,len(rows))
            for y in range(limit+1):
                r=dict(rows[min(y,len(rows)-1)])
                if y>=len(rows):
                    assert r["people"]==0
                    r.update(year=y,hash="")
                assert (r["arm"],r["seed"],r["year"])==(arm,seed,y)
                assert r["people"]==72+r["births"]-r["deaths"]
                assert sum(r["loss"])==r["hunger"]<=r["deaths"]
                assert sum(r["exposure"])==r["hours"]
                assert r["separatedWeeks"]<=r["emptyWeeks"]<=r["residentWeeks"]
                assert not r["people"] or r["elapsed"]==y*hours
                if arm=="A" and y<=50:
                    prev=control[seed,y]
                    for k in ("elapsed","people","children","births","deaths","hunger","hours","camps"):
                        assert r[k]==int(prev[k]),(arm,seed,y,k)
                    assert r["hash"]==prev["hash"],(arm,seed,y,"checkpoint")
                r.update(carried=int(y>=len(rows)), inhabited=int(r["people"]>0),
                         withChildren=int(r["children"]>0),personYears=round(r["hours"]/hours,6),
                         hungerPer100=round(100*r["hunger"]*hours/r["hours"],6) if r["hours"] else "")
                for key in ["loss","exposure"]:
                    for s,x in zip(names,r.pop(key)):
                        r[key+"_"+s]=x
                census[arm,seed,y]=r
            if arm in "ABQ" and not preview:
                deaths=json.loads(file.with_suffix(".loss").read_text())
                assert len(deaths)==census[arm,seed,10 if arm=="Q" else 5]["hunger"]
                assert all(x["seed"]==seed and x["arm"]==arm for x in deaths)
                losses.extend(deaths)
            before=len(moves)
            for m in lines(file.with_suffix(".moves")):
                if m["year"]>limit:
                    break
                assert (m["arm"],m["seed"])==(arm,seed) and m["kind"]=="seasonal"
                assert m["at"]>=m["start"] and m["km"]>0 and m["ids"]
                a,b=m["origin"],m["destination"]
                moves.append(dict(arm=arm,seed=seed,year=m["year"],season=names[m["s"]],
                    start=m["start"],arrival=m["at"],camp=m["from"],people=len(m["ids"]),
                    x=a["x"],z=a["z"],toX=b["x"],toZ=b["z"],km=round(m["km"],4)))
            assert len(moves)-before==rows[-1]["moves"],(arm,seed)
    return census,moves,losses


def contrasts(census):
    rng=random.Random(731)
    draws=[[rng.randrange(len(seeds)) for _ in seeds] for _ in range(10000)]
    for y in [1,5,10,20,50,100,150,200]:
        for a,b in ("AB","AR","RB","BD","BE","BF","DF","EF","BQ","EQ","AS","SQ","QH"):
            if (b,seeds[0],y) not in census or (a,seeds[0],y) not in census:
                continue
            for key in ("people","inhabited","withChildren","children","births","hunger","hungerPer100","personYears",
                        "moves","deliveries","emptyWeeks","separatedWeeks"):
                left,right=([census[arm,s,y][key] for s in seeds] for arm in [a,b])
                diff=[v-u for u,v in zip(left,right)]
                lo=hi=""
                if y in [5,10,50,200]:
                    dist=sorted(sum(diff[i] for i in d)/len(seeds) for d in draws)
                    lo,hi=round(dist[250],4),round(dist[9749],4)
                def aggregate(arm,values):
                    if key=="hungerPer100":
                        rows=[census[arm,s,y] for s in seeds]
                        return round(100*hours*sum(r["hunger"] for r in rows)/sum(r["hours"] for r in rows),4)
                    return round(sum(values),4)
                yield dict(year=y,contrast=b+"-"+a,metric=key,baseline=aggregate(a,left),
                    treatment=aggregate(b,right),mean=round(sum(diff)/len(seeds),4),
                    median=round(median(diff),4),higher=sum(x>0 for x in diff),equal=diff.count(0),
                    lower=sum(x<0 for x in diff),low=lo,high=hi)


def mobility(maps,moves):
    for land in maps:
        arm=land['arm']
        for seed in seeds if arm!='C' else [land['seed']]:
            group=[m for m in moves if (m['arm'],m['seed'])==(arm,seed)]
            history={}
            destinations=set()
            paired=returns=quick=0
            far=0
            for m in group:
                start=(m['x'],m['z'])
                end=(m['toX'],m['toZ'])
                destinations.add(end)
                first,previous=history.get(m['camp'],(start,None))
                if previous and (previous['toX'],previous['toZ'])==start:
                    paired+=1
                    assert m['start']>=previous['arrival']
                    if (previous['x'],previous['z'])==end:
                        returns+=1
                        quick+=m['arrival']-previous['arrival']<=30*24
                history[m['camp']]=(first,m)
                far=max(far,land['km']*((end[0]-first[0])**2+(end[1]-first[1])**2)**.5)
            yield dict(arm=arm,seed=seed,moves=len(group),destinations=len(destinations),
                       consecutive=paired,reversals=returns,within30Days=quick,
                       medianLegKm=median(m['km'] for m in group) if group else '',
                       maxFromFirstDepartureKm=round(far,3),totalLegKm=round(sum(m['km'] for m in group),3))


def build(root,out,preview):
    data,moves,losses=read(root,preview)
    out.mkdir(exist_ok=True,parents=True)
    table(out/"annual.csv",list(data.values()))
    table(out/"routes.csv",moves)
    incidents=[]
    if losses:
        table(out/"losses.csv",losses)
        peers,field=[],[]
        for a in ('Q','H'):
            for seed in seeds:
                rows=json.loads((root/f"{a}-{seed}.peers").read_text())
                assert len(rows)==data[a,seed,10]["hunger"]
                assert all(x["arm"]==a and x["seed"]==seed and x["hungry"]<=x["others"] for x in rows)
                if a=='Q':
                    assert [x['person'] for x in rows]==[x['person'] for x in losses if x['arm']==a and x['seed']==seed]
                observed=json.loads((root/f"{a}-{seed}.field").read_text())
                assert [(r["elapsed"],r["person"],r["camp"]) for r in observed]==[(r["elapsed"],r["person"],r["camp"]) for r in rows]
                assert all(0<=r["emptyHours"]<=168 and 0<=r["feasibleNoons"]<=r["visibleNoons"]<=7 for r in observed)
                for person,week in zip(rows,observed):
                    assert person["pantry"]+person["cache"]==week["localKcal"]
                    assert 0<=week["kills"]<=week["attempts"]
                    assert 0<=week["workersLeft"]<=person["others"]
                    assert min(week["startPlants"],week["startGame"],week["startWorkers"])>=0
                    incidents.append({**week,**{k:person[k] for k in ("age","adults","others","hungry")}})
                peers.extend(rows)
                field.extend(observed)
        table(out/"peers.csv",peers)
        table(out/"field.csv",field)
    table(out/"paired.csv",list(contrasts(data)))
    terrain=json.loads((root/"maps.json").read_text())
    maps=terrain["maps"]
    table(out/"opening.csv",terrain["openingStock"])
    table(out/"access.csv",[{k:v for k,v in m.items() if k not in ("raster","sites")} for m in maps])
    table(out/"mobility.csv",list(mobility(maps,moves)))
    seasons=[]
    for arm in "ABCRDEFQSH":
        for y in [5,10,20,50,100,200]:
            rows=[r for (a,_,t),r in data.items() if a==arm and t==y]
            if not rows:
                continue
            total=lambda k:sum(r[k] for r in rows)
            print(arm,y,*[total(k) for k in ["people","inhabited","children","births","hunger","moves",
                                            "deliveries","emptyWeeks","separatedWeeks","residentWeeks"]],
                  round(total("hours")/hours))
            for s in names:
                n=total("loss_"+s)
                years=total("exposure_"+s)/hours
                seasons.append(dict(arm=arm,through=y,season=s,hunger=n,personYears=round(years,4),
                    per100PersonYears=round(100*n/years,4) if years else ""))
    table(out/"seasonal.csv",seasons)
    # Store only display fields in the offline map. The CSVs carry full precision.
    runs=[]
    for m in maps:
        arm=m["arm"]
        for seed in (seeds if arm!="C" else [m["seed"]]):
            rows=[r for (a,i,_),r in data.items() if a==arm and i==seed]
            home=[x for x in moves if x["arm"]==arm and x["seed"]==seed]
            runs.append(dict(arm=arm,seed=seed,name=labels[seed if arm=="C" else arm],
                opening=[s for s in terrain["openingStock"] if s["arm"]==arm and s["seed"]==seed],
                stats=[[r[k] for k in ["people","children","hunger","camps","moves","hours"]] for r in rows],
                moves=[[x[k] for k in ["year","camp","x","z","toX","toZ","people","arrival","start","km","season"]] for x in home]))
    blob=json.dumps(dict(maps=maps,runs=runs,incidents=incidents),ensure_ascii=False,separators=(",",":"),allow_nan=False)
    trials=[]
    for arm in "BDEFQSH":
        for y in (5,10):
            group=[r for (a,_,t),r in data.items() if a==arm and t==y]
            if not group:
                continue
            assert len(group)==len(seeds)
            hours_lived=sum(r["hours"] for r in group)
            trials.append(dict(arm=arm,year=y,
                people=sum(r["people"] for r in group),
                deaths=sum(r["deaths"] for r in group),
                hunger=sum(r["hunger"] for r in group),
                rate=round(100*hours*sum(r["hunger"] for r in group)/hours_lived,2)))
    (out/"series.js").write_text("const fieldStudy="+blob+";\nconst followUps="+json.dumps(trials)+";\n")


if __name__=="__main__":
    build(Path(sys.argv[1]),Path(sys.argv[2]),int(sys.argv[3]) if len(sys.argv)>3 else 0)
