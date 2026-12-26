"""Rebuild the public bibliography offline, retaining reviewed bibliographic fields."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
INDEX = DOCS / "sources.json"
LIST = DOCS / "references.md"
TOPICS = {
    "Childcare": "care",
    "Household nutrition": "households night-rest",
    "Food and energy": "annual calories field-data seasons work hunting-research field-mobility annual-mobility survival provisioning island-diet seasonal-knowledge seasonal-storage seasonal-trials cache-trips stamina food-outlook resilience-trials range cooperation winter-access lean-years stewardship river-food winter-diet shortfalls food-access foraging-returns winter-balance field-trial passage recovery bottlenecks trophic chain habitat pressure",
    "Social networks": "networks exchange settlements founders island-visitors camp-support community bands",
    "Island communities": "islands communities",
    "Wildlife": "wolves wildlands herds ecology ecology-controls food-web access annual-wolves island-herds island-hunting wolf-resilience pack-diagnosis",
    "Human evolution": "inventions history inheritance spotlight evolutionPanel fieldLab art",
    "Geography": "earth seasonal-climate",
    "Modelling": "calibration literature foragers",
    "Game design": "nature",
    "Software and assets": "evosim",
}
LABELS = {
    "Another study": "Upper-body strength and hunting reputation among Hadza men",
    "remains disputed": "Division of labour among Neanderthals",
    "periodically corrects discrepancies": "Energy accounting in the Unity prototype",
    "subsequent reanalysis": "Hadza butchery and transport revisited",
    "reassessment of its dating": "Reassessment of the archaeological chronology",
}
LINK = re.compile(r'\[([^\]]+)\]\((https?://[^\s]+?)\)(?=[\s.,;:)\]|?!]|$)')
URL = re.compile(r"""https?://[^\s'"<>]+""")
MUSEUM = "https://humanorigins.si.edu/"


def citations():
    for path in [ROOT / "README.md", *sorted(DOCS.rglob("*.md"))]:
        if path != LIST:
            for label, url in LINK.findall(path.read_text()):
                yield path, label, url
    for path in [*sorted(DOCS.rglob("*.html")), *sorted((ROOT / "src").glob("*.js"))]:
        previous = ""
        for line in path.read_text().splitlines():
            line = line.replace("museum + '", "'" + MUSEUM)
            for url in URL.findall(line):
                if url != MUSEUM and not url.startswith("http://www.w3.org/"):
                    yield path, previous if path.stem == "spotlight" else "", url
            for doi in re.findall(r'doi:(10\.\d+/[\w.-]+)', line):
                yield path, "", "https://doi.org/" + doi
            previous = line.strip(" ',")


def build():
    old = json.loads(INDEX.read_text()) if INDEX.exists() else []
    by_url = {r["url"]: r for r in old}
    aliases = {"https://doi.org/" + r["doi"]: r["url"] for r in old if r.get("doi")}
    records = {}
    for path, label, url in citations():
        url = aliases.get(url, url)
        host = urlsplit(url).hostname
        if host in {"evosim.ai", "evosim.dev"}:
            continue
        key = path.parent.name if path.stem == "README" else path.stem
        topic = next((t for t, names in TOPICS.items() if key in names.split()), "Modelling")
        if host in {"github.com", "rlomax.itch.io"} and key != "earth":
            topic = "Software and assets"
        if url not in records:
            prior = by_url.get(url, {})
            info = {k: prior[k] for k in ("title", "author", "year", "doi") if prior.get(k)}
            records[url] = dict(url=url, **info, topics=[], usedIn=[])
        record = records[url]
        if label:
            record.setdefault("title", LABELS.get(label, label))
        for field, value in (("topics", topic), ("usedIn", path.relative_to(ROOT).as_posix())):
            if value not in record[field]:
                record[field].append(value)
    order = list(TOPICS)
    for record in records.values():
        record["topics"].sort(key=order.index)
        if not record.get("title"):
            raise ValueError(f"Add a source label for {record['url']}")
    return sorted(records.values(), key=lambda r: (order.index(r["topics"][0]), r["title"].casefold()))


def markdown(rows):
    lines = ["# EvoSim source register", "",
             "Links include publications, field data, museum records and implementation references. "
             "Each entry lists the files that cite it. Titles without publication metadata can be descriptive labels.", ""]
    for topic in TOPICS:
        lines.extend(["## " + topic, ""])
        for r in rows:
            if r["topics"][0] != topic:
                continue
            meta = " · ".join(str(r[k]) for k in ("author", "year", "doi") if r.get(k))
            uses = ", ".join(f'[`{f}`](../{f})' for f in r["usedIn"])
            lines.append(f'- [{r["title"]}](<{r["url"]}>)' + (f" · {meta}" if meta else "") + f" · {uses}")
        lines.append("")
    return "\n".join(lines)


if __name__ == "__main__":
    rows = build()
    for path, data in [(INDEX, json.dumps(rows, ensure_ascii=False, indent=2, sort_keys=True) + "\n"), (LIST, markdown(rows))]:
        if "--check" in sys.argv:
            if not path.exists() or path.read_text() != data:
                sys.exit("Stale bibliography. Run python3 tools/sources.py")
        else:
            path.write_text(data)
    print(len(rows), "external links")
