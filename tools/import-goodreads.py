"""Turn a Goodreads library export into data/comics.json.

Usage: python3 tools/import-goodreads.py path/to/goodreads_library_export.csv
Only the fields listed in `comic` are kept: no ratings, reviews, notes or reading dates.
"""
import csv, json, re, sys
from pathlib import Path

STATUS = {"read": "Read", "to-read": "Want to read", "currently-reading": "Currently reading"}
PUBLISHERS = {}  # lower-case name -> first spelling seen


def clean(text):
    return re.sub(r"\s+", " ", text).strip()


def comic(row):
    full = clean(row["Title"])
    # "Title (Series, #3)"; a second series follows after ";"
    m = re.match(r"^(.*?)\s*\(([^()]*#[^()]*)\)$", full)
    title, series = (m[1], m[2]) if m else (full, "")
    first = re.match(r"^(.*?),?\s*#\s*([\d.\-–]+)", series.split(";")[0])
    publisher = clean(row["Publisher"])
    others = [clean(a) for a in row["Additional Authors"].split(",") if a.strip()]
    number = lambda k: int(row[k]) if row[k].strip().isdigit() else None
    return {
        "id": row["Book Id"],
        "title": title,
        "series": first[1].strip() if first else None,
        "number": first[2] if first else None,
        "authors": [clean(row["Author"]), *others],
        "publisher": PUBLISHERS.setdefault(publisher.lower(), publisher),
        "year": number("Year Published"),
        "pages": number("Number of Pages"),
        "binding": clean(row["Binding"]),
        "status": STATUS.get(row["Exclusive Shelf"], row["Exclusive Shelf"].replace("-", " ").capitalize()),
        "isbn": row["ISBN13"].strip('="') or None,
    }


with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
    comics = [comic(r) for r in csv.DictReader(f)]
comics.sort(key=lambda c: c["title"].casefold())
out = Path(__file__).resolve().parent.parent / "data" / "comics.json"
out.write_text("[\n" + ",\n".join(json.dumps(c, ensure_ascii=False) for c in comics) + "\n]\n", encoding="utf-8")
print(f"{len(comics)} comics written to {out}")
