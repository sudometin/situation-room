#!/usr/bin/env python3
"""Refresh data/feeds.json for the Science Situation Room.

Standard library only. Each source is independent: if one fails, the previous
data for that source is kept, so the site never goes blank.

Env:
  NASA_API_KEY   optional (falls back to DEMO_KEY, which is heavily rate limited)
  LL2_API_KEY    optional Launch Library 2 key (anonymous = 15 requests/hour)
  CONTACT_EMAIL  optional, sent to NCBI and in the User-Agent
"""
import datetime as dt
import json
import os
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "feeds.json")
EMAIL = os.environ.get("CONTACT_EMAIL", "hi@imatin.dev")
UA = f"imatin.dev-situation-room/1.0 (+https://imatin.dev; {EMAIL})"
NASA_KEY = os.environ.get("NASA_API_KEY") or "DEMO_KEY"
LL2_KEY = os.environ.get("LL2_API_KEY")
TODAY = dt.datetime.now(dt.timezone.utc).date()


def get(url, headers=None, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def get_json(url, **kw):
    return json.loads(get(url, **kw))


def authors(names, n=3):
    names = [x.strip() for x in names if x and x.strip()]
    return ", ".join(names[:n]) + (" et al." if len(names) > n else "")


# ---------------- arXiv (no CORS any more, so it lives here) ----------------
ATOM = {"a": "http://www.w3.org/2005/Atom"}
ARXIV_QUERIES = {
    "neuro": "cat:q-bio.NC",
    "olfaction": 'all:olfactory OR all:olfaction OR all:odor OR all:odour',
    "astro": "cat:astro-ph.GA OR cat:astro-ph.CO OR cat:astro-ph.HE",
    "quantum": "cat:quant-ph",
}


def arxiv(query, n=14):
    qs = urllib.parse.urlencode({"search_query": query, "sortBy": "submittedDate",
                                 "sortOrder": "descending", "max_results": n})
    root = ET.fromstring(get("https://export.arxiv.org/api/query?" + qs, timeout=60))
    items = []
    for e in root.findall("a:entry", ATOM):
        aid = e.findtext("a:id", "", ATOM).rsplit("/abs/", 1)[-1]
        items.append({
            "t": " ".join(e.findtext("a:title", "", ATOM).split()),
            "a": authors([x.findtext("a:name", "", ATOM) for x in e.findall("a:author", ATOM)]),
            "d": e.findtext("a:published", "", ATOM)[:10],
            "u": f"https://arxiv.org/abs/{aid}",
            "id": "arXiv:" + aid.rsplit("v", 1)[0] if aid[-1].isdigit() and "v" in aid else "arXiv:" + aid,
            "s": "arXiv",
        })
    return items


# ---------------- PubMed: olfaction ----------------
def pubmed(n=14):
    base = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
    term = "(olfaction[tiab] OR olfactory[tiab] OR odorant[tiab] OR odor[tiab] OR odour[tiab])"
    q = urllib.parse.urlencode({"db": "pubmed", "term": term, "sort": "pub_date", "retmax": n,
                                "retmode": "json", "tool": "imatin-situation-room", "email": EMAIL})
    ids = get_json(base + "esearch.fcgi?" + q)["esearchresult"]["idlist"]
    if not ids:
        return []
    time.sleep(0.5)
    q = urllib.parse.urlencode({"db": "pubmed", "id": ",".join(ids), "retmode": "json",
                                "tool": "imatin-situation-room", "email": EMAIL})
    res = get_json(base + "esummary.fcgi?" + q)["result"]
    out = []
    for i in ids:
        r = res.get(i) or {}
        out.append({"t": r.get("title", "").rstrip("."), "a": authors([a.get("name") for a in r.get("authors", [])]),
                    "d": r.get("pubdate", ""), "u": f"https://pubmed.ncbi.nlm.nih.gov/{i}/",
                    "id": r.get("source", "PubMed"), "s": "PubMed"})
    return out


# ---------------- bioRxiv: neuroscience ----------------
def biorxiv(n=14):
    start = TODAY - dt.timedelta(days=4)
    url = f"https://api.biorxiv.org/details/biorxiv/{start}/{TODAY}/0?category=neuroscience"
    coll = get_json(url, timeout=60).get("collection", [])
    coll = [c for c in coll if (c.get("category") or "").lower() == "neuroscience"] or coll
    coll.sort(key=lambda c: c.get("date", ""), reverse=True)
    seen, out = set(), []
    for c in coll:
        if c["doi"] in seen:
            continue
        seen.add(c["doi"])
        out.append({"t": " ".join(c.get("title", "").split()), "a": authors(c.get("authors", "").split(";")),
                    "d": c.get("date", ""), "u": f"https://www.biorxiv.org/content/{c['doi']}v{c.get('version', '1')}",
                    "id": "bioRxiv", "s": "bioRxiv"})
        if len(out) >= n:
            break
    return out


# ---------------- Launch Library 2 ----------------
def launches(n=15):
    url = f"https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit={n}&mode=normal"
    hdr = {"Authorization": f"Token {LL2_KEY}"} if LL2_KEY else None
    res = get_json(url, headers=hdr, timeout=60).get("results", [])
    out = []
    for r in res:
        pad = r.get("pad") or {}
        loc = pad.get("location") or {}
        mission = r.get("mission") or {}
        img = r.get("image")
        if isinstance(img, dict):
            img = img.get("image_url") or img.get("thumbnail_url")
        cfg = (r.get("rocket") or {}).get("configuration") or {}

        def f(x):
            try:
                return round(float(x), 4)
            except (TypeError, ValueError):
                return None
        out.append({
            "name": r.get("name", ""), "net": r.get("net"),
            "status": (r.get("status") or {}).get("abbrev") or (r.get("status") or {}).get("name"),
            "provider": (r.get("launch_service_provider") or {}).get("name"),
            "rocket": cfg.get("full_name") or cfg.get("name"),
            "pad": pad.get("name"), "loc": loc.get("name"),
            "lat": f(pad.get("latitude")), "lon": f(pad.get("longitude")),
            "mission": (mission.get("description") or "")[:600],
            "orbit": (mission.get("orbit") or {}).get("name"),
            "img": img if isinstance(img, str) and img.startswith("https://") else None,
        })
    return out


# ---------------- NASA ----------------
def apod():
    r = get_json(f"https://api.nasa.gov/planetary/apod?api_key={NASA_KEY}")
    return {"title": r.get("title"), "date": r.get("date"), "expl": r.get("explanation"), "url": r.get("url"),
            "hdurl": r.get("hdurl"), "media": r.get("media_type"), "copy": (r.get("copyright") or "").strip()}


def neo():
    d = TODAY.isoformat()
    r = get_json(f"https://api.nasa.gov/neo/rest/v1/feed?start_date={d}&end_date={d}&api_key={NASA_KEY}")
    out = []
    for day in r.get("near_earth_objects", {}).values():
        for o in day:
            ca = (o.get("close_approach_data") or [{}])[0]
            out.append({"name": o.get("name", "").strip("()"),
                        "dmax": o["estimated_diameter"]["meters"]["estimated_diameter_max"],
                        "hazard": o.get("is_potentially_hazardous_asteroid", False),
                        "ld": float(ca.get("miss_distance", {}).get("lunar", 0)),
                        "kms": float(ca.get("relative_velocity", {}).get("kilometers_per_second", 0)),
                        "when": ca.get("close_approach_date_full"), "url": o.get("nasa_jpl_url")})
    return sorted(out, key=lambda x: x["ld"])[:12]


# ---------------- snapshots of browser-live feeds (fallback only) ----------------
def quakes():
    j = get_json("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson")
    return [{"mag": f["properties"]["mag"], "place": f["properties"]["place"], "time": f["properties"]["time"],
             "url": f["properties"]["url"], "lon": f["geometry"]["coordinates"][0],
             "lat": f["geometry"]["coordinates"][1], "depth": f["geometry"]["coordinates"][2]}
            for f in j["features"] if f["properties"]["mag"] is not None]


def kp():
    j = get_json("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json")
    rows = []
    for r in j:
        if isinstance(r, list):
            if r and r[0] != "time_tag":
                rows.append([r[0].replace(" ", "T") + "Z", float(r[1])])
        elif isinstance(r, dict):
            v = r.get("Kp", r.get("kp", r.get("kp_index")))
            if v is not None:
                rows.append([r["time_tag"].replace(" ", "T").rstrip("Z") + "Z", float(v)])
    return rows[-80:]


def main():
    try:
        with open(OUT) as fh:
            data = json.load(fh)
    except (OSError, ValueError):
        data = {}
    data.setdefault("arxiv", {})
    ok, failed = [], []

    def run(name, fn, setter):
        try:
            v = fn()
            if v:
                setter(v)
                ok.append(name)
            else:
                failed.append(name + " (empty)")
        except Exception as e:  # keep the old data for this source
            failed.append(f"{name} ({e.__class__.__name__}: {e})")

    for k, q in ARXIV_QUERIES.items():
        run(f"arxiv.{k}", lambda q=q: arxiv(q), lambda v, k=k: data["arxiv"].__setitem__(k, v))
        time.sleep(3.5)  # arXiv asks for one request every 3 seconds
    run("pubmed", pubmed, lambda v: data.__setitem__("pubmed", v))
    run("biorxiv", biorxiv, lambda v: data.__setitem__("biorxiv", v))
    run("launches", launches, lambda v: data.__setitem__("launches", v))
    run("apod", apod, lambda v: data.__setitem__("apod", v))
    run("neo", neo, lambda v: data.__setitem__("neo", v))
    run("quakes", quakes, lambda v: data.__setitem__("quakes", v))
    run("kp", kp, lambda v: data.__setitem__("kp", v))

    if ok:
        data["generated"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as fh:
        json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
    print("ok:", ", ".join(ok) or "none")
    if failed:
        print("failed:", "; ".join(failed))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
