"""Collect details and covers from the public Goodreads book pages.

Usage: python3 tools/fetch-goodreads.py left-1 [--again]     (needs Pillow)
       python3 tools/fetch-goodreads.py unread     (every "Want to read" comic)
       python3 tools/fetch-goodreads.py saved      (pages saved from a browser, no download)
"saved" reads saved-pages/: book pages saved in Chrome as "Webpage, Complete".
Never run it twice at the same time.
Reads a few pages, then takes a long break, because Goodreads refuses visitors
who read faster. After a refusal it waits longer, and it stops at the second one. Results are
kept in data/goodreads/ and public/covers/; comics already there are skipped
unless --again is given.
"""
import gzip, io, json, re, sys, time, urllib.error, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PAUSE = 10  # seconds between requests
BATCH, BREAK = 4, 300  # comics in a row, then seconds of rest
REFUSED = 900  # seconds to wait after the first refusal


def get(url):
    time.sleep(PAUSE)
    request = urllib.request.Request(url, headers={"User-Agent": "comic-shelves/1.0 (personal collection)", "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(request, timeout=30) as r:
        body = r.read()
        return gzip.decompress(body) if r.headers.get("Content-Encoding") == "gzip" else body


def day(ms):
    """Goodreads stores dates as midnight in California."""
    if ms is None:
        return None
    moment = datetime(1970, 1, 1, tzinfo=timezone.utc) + timedelta(milliseconds=ms)
    return moment.astimezone(ZoneInfo("America/Los_Angeles")).date().isoformat()


def details(page, book_id):
    raw = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', page, re.S)
    state = json.loads(raw[1])["props"]["pageProps"]["apolloState"]
    book = next(v for k, v in state.items() if k.startswith("Book:") and v.get("legacyId") == int(book_id) and "title" in v)
    edges = [book.get("primaryContributorEdge"), *(book.get("secondaryContributorEdges") or [])]
    work = state[book["work"]["__ref"]]
    stats, original = work["stats"], work.get("details") or {}
    info = book.get("details") or {}
    return {
        "id": book_id,
        "description": (book.get('description({"stripped":true})') or "").strip() or None,
        "people": [{"name": re.sub(r"\s+", " ", state[e["node"]["__ref"]]["name"]), "role": e["role"]} for e in edges if e],
        "language": (info.get("language") or {}).get("name"),
        "format": info.get("format"),
        "genres": [g["genre"]["name"] for g in book.get("bookGenres") or []],
        "rating": stats.get("averageRating"),
        "ratings": stats.get("ratingsCount"),
        "reviews": stats.get("textReviewsCount"),
        "series": [{"name": state[s["series"]["__ref"]]["title"], "number": s.get("userPosition") or None} for s in book.get("bookSeries") or []],
        "originalTitle": original.get("originalTitle") or None,
        "firstPublished": day(original.get("publicationTime")),
        "published": day(info.get("publicationTime")),
        "publisher": info.get("publisher"),
        "pages": info.get("numPages"),
        "isbn13": info.get("isbn13"),
        "isbn10": info.get("isbn"),
        "asin": info.get("asin"),
        "cover": book.get("imageUrl"),
    }


def save_cover(image, cover):
    image = image.convert("RGB")
    image.thumbnail((480, 760), Image.Resampling.LANCZOS)
    image.save(cover, quality=84)


def read_saved(out, covers):
    """Read the pages in saved-pages/, each with the folder of images the browser saved beside it."""
    known = {c["id"]: c["title"] for c in json.loads((ROOT / "data/comics.json").read_text("utf-8"))}
    for path in sorted((ROOT / "saved-pages").glob("*.htm*")):
        page = path.read_text("utf-8", errors="replace")
        raw = re.search(r'"legacyId":(\d+)', page[page.find('"bookPageMetaData"'):]) if "__NEXT_DATA__" in page else None
        link = re.search(r'<link[^>]*rel="canonical"[^>]*/book/show/(\d+)', page) or re.search(r'"book_id":"(\d+)', page) or raw
        if not link or link[1] not in known:
            print("SKIPPED, not a page of a comic in the collection:", path.name)
            continue
        book_id = link[1]
        try:
            found = details(page, book_id)
        except (TypeError, KeyError, StopIteration) as e:
            print("SKIPPED, could not be read:", path.name, repr(e))
            continue
        cover = covers / f"{book_id}.webp"
        name = (found["cover"] or "").rsplit("/", 1)[-1]
        image = path.with_name(path.stem + "_files") / name
        if name and image.is_file():
            save_cover(Image.open(image), cover)
        if not cover.exists():
            found["cover"] = None
        (out / f"{book_id}.json").write_text(json.dumps(found, ensure_ascii=False, indent=1) + "\n", "utf-8")
        print(known[book_id], "-", "with cover" if cover.exists() else "NO COVER")


level = sys.argv[1]
done = refusals = 0
out, covers = ROOT / "data/goodreads", ROOT / "public/covers"
out.mkdir(parents=True, exist_ok=True)
covers.mkdir(parents=True, exist_ok=True)
if level == "saved":
    read_saved(out, covers)
    sys.exit()
if level == "unread":
    books = [c for c in json.loads((ROOT / "data/comics.json").read_text("utf-8")) if c["status"] == "Want to read"]
else:
    books = json.loads((ROOT / f"data/shelves/{level}.json").read_text("utf-8"))
for b in books:
    file, cover = out / f"{b['id']}.json", covers / f"{b['id']}.webp"
    if file.exists() and "asin" in json.loads(file.read_text("utf-8")) and "--again" not in sys.argv:
        continue
    if done and done % BATCH == 0:
        time.sleep(BREAK)
    url = f"https://www.goodreads.com/book/show/{b['id']}"
    try:
        try:
            page = get(url)
        except urllib.error.HTTPError as e:
            refusals += 1
            if refusals > 1:
                raise
            wait = max(REFUSED, int(e.headers.get("Retry-After") or 0))
            print(f"refused ({e.code}), waiting {wait} s", flush=True)
            time.sleep(wait)
            page = get(url)
        if b"__NEXT_DATA__" not in page:
            sys.exit(f"Stopped at {b['id']}: Goodreads sent a robot check instead of the page. Do not go on; save the pages in a browser.")
        found = details(page.decode("utf-8"), b["id"])
        if found["cover"] and (not cover.exists() or "--again" in sys.argv):
            save_cover(Image.open(io.BytesIO(get(found["cover"]))), cover)
    except urllib.error.HTTPError as e:
        sys.exit(f"Stopped at {b['id']}: Goodreads answered {e.code}")
    except (TypeError, KeyError, StopIteration) as e:
        print(b["id"], "could not be read:", repr(e))
        continue
    file.write_text(json.dumps(found, ensure_ascii=False, indent=1) + "\n", "utf-8")
    done += 1
    print(b["id"], found["rating"], found["language"], len(found["people"]), "people,", found["firstPublished"], found["published"], found["series"], "cover" if cover.exists() else "NO COVER", flush=True)
