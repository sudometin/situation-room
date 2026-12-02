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
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "feeds.json")
EMAIL = os.environ.get("CONTACT_EMAIL", "hi@imatin.dev")
UA = f"imatin.dev-situation-room/1.0 (+https://imatin.dev; {EMAIL})"
NASA_KEY = os.environ.get("NASA_API_KEY") or "DEMO_KEY"
LL2_KEY = os.environ.get("LL2_API_KEY")
TODAY = dt.datetime.now(dt.timezone.utc).date()


def get(url, headers=None, timeout=30, tries=3, wait=8):
    """GET with retries on 429/5xx/timeouts (arXiv and APOD are flaky from cloud runners)."""
    last = None
    for i in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            last = e
            if e.code not in (429, 500, 502, 503, 504):
                raise
            ra = e.headers.get("Retry-After")
            time.sleep(int(ra) if ra and ra.isdigit() else wait * (i + 1))
        except (urllib.error.URLError, TimeoutError) as e:
            last = e
            time.sleep(wait * (i + 1))
    raise last


def get_json(url, **kw):
    return json.loads(get(url, **kw))


def authors(names, n=3):
    names = [x.strip() for x in names if x and x.strip()]
    return ", ".join(names[:n]) + (" et al." if len(names) > n else "")


# ---------------- arXiv (no CORS any more, so it lives here) ----------------
ATOM = {"a": "http://www.w3.org/2005/Atom"}
# Category feeds come from arXiv's RSS service (lighter, rarely rate-limited);
# the keyword search for olfaction needs the API.
ARXIV_RSS = {"neuro": "q-bio.NC", "astro": "astro-ph.GA+astro-ph.CO+astro-ph.HE", "quantum": "quant-ph"}
ARXIV_SEARCH = {"olfaction": "all:olfactory OR all:olfaction OR all:odorant OR abs:odor"}
DC = "{http://purl.org/dc/elements/1.1/}"


def arxiv_rss(cats, n=14):
    root = ET.fromstring(get(f"https://rss.arxiv.org/rss/{cats}", timeout=60))
    items = []
    for it in root.iter("item"):
        if (it.findtext("{http://arxiv.org/schemas/atom}announce_type") or "new") not in ("new", "cross"):
            continue
        link = (it.findtext("link") or "").strip()
        aid = link.rsplit("/abs/", 1)[-1]
        pub = it.findtext("pubDate") or ""
        try:
            d = dt.datetime.strptime(pub[:16], "%a, %d %b %Y").date().isoformat()
        except ValueError:
            d = pub[:16]
        items.append({"t": " ".join((it.findtext("title") or "").split()),
                      "a": authors((it.findtext(DC + "creator") or "").split(",")),
                      "d": d, "u": link, "id": "arXiv:" + aid, "s": "arXiv"})
        if len(items) >= n:
            break
    return items


def arxiv(query, n=14):
    qs = urllib.parse.urlencode({"search_query": query, "sortBy": "submittedDate",
                                 "sortOrder": "descending", "max_results": n})
    root = ET.fromstring(get("https://export.arxiv.org/api/query?" + qs, timeout=60, tries=4, wait=15))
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


def olfaction_preprints(n=14):
    """Olfaction preprints from all servers (bioRxiv, arXiv, medRxiv, Research Square…) via Europe PMC.
    Used when arXiv's search API refuses the GitHub runner."""
    q = urllib.parse.urlencode({"query": '(TITLE:olfact* OR TITLE:odor* OR TITLE:odour* OR TITLE:smell OR ABSTRACT:"olfactory bulb") AND SRC:PPR',
                                "format": "json", "pageSize": n, "sort": "P_PDATE_D desc", "resultType": "lite"})
    res = get_json("https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + q, timeout=45)
    out = []
    for r in res.get("resultList", {}).get("result", []):
        pub = (r.get("bookOrReportDetails") or {}).get("publisher") or "preprint"
        doi = r.get("doi")
        out.append({"t": (r.get("title") or "").rstrip("."), "a": authors((r.get("authorString") or "").split(",")),
                    "d": r.get("firstPublicationDate", ""), "u": f"https://doi.org/{doi}" if doi else f"https://europepmc.org/article/PPR/{r.get('id')}",
                    "id": pub, "s": "Europe PMC"})
    return out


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


def crew():
    url = "https://ll.thespacedevs.com/2.3.0/astronauts/?in_space=true&limit=40&mode=normal"
    hdr = {"Authorization": f"Token {LL2_KEY}"} if LL2_KEY else None
    out = []
    for a in get_json(url, headers=hdr, timeout=60).get("results", []):
        kind = ((a.get("type") or {}).get("name") or "") if isinstance(a.get("type"), dict) else str(a.get("type") or "")
        status = ((a.get("status") or {}).get("name") or "") if isinstance(a.get("status"), dict) else str(a.get("status") or "")
        if "non-human" in kind.lower() or "deceased" in status.lower() or a.get("date_of_death"):
            continue  # e.g. Laika is still flagged in_space in the database
        ag = a.get("agency") or {}
        nat = a.get("nationality")
        if isinstance(nat, list):
            nat = ", ".join(x.get("nationality_name") or x.get("name", "") for x in nat if isinstance(x, dict))
        out.append({"name": a.get("name"), "agency": ag.get("abbrev") or ag.get("name"), "nat": nat or ""})
    return sorted(out, key=lambda x: (x["agency"] or "", x["name"] or ""))


def news(n=12):
    r = get_json(f"https://api.spaceflightnewsapi.net/v4/articles/?limit={n}&ordering=-published_at")
    return [{"t": a.get("title"), "u": a.get("url"), "site": a.get("news_site"), "d": a.get("published_at")}
            for a in r.get("results", []) if a.get("url", "").startswith("https://")]


# ---------------- NASA ----------------
def apod_page():
    """Fallback: read the APOD page on science.nasa.gov (APOD moved there in 2026).
    Its og: tags are stale and the page is wrapped in site navigation, so anchor
    everything on the position of the APOD image in the page body."""
    import html as H
    import re
    page = get("https://science.nasa.gov/apod/", timeout=45).decode("utf-8", "replace")
    strip = lambda x: re.sub(r"\s+([,.;:])", r"\1", " ".join(H.unescape(re.sub(r"<[^>]+>", " ", x)).split()))
    m_img = None
    for m in re.finditer(r'(?:src|srcset|data-src)="([^"]*?/cds/apod/apod/[^"\s]+?\.(?:jpe?g|png|gif|webp)[^"\s]*)', page, re.I):
        if "dynamicimage" in m.group(1) or m_img is None:
            m_img = m
            if "dynamicimage" in m.group(1):
                break
    if not m_img:
        raise ValueError("no APOD image on page")
    img = H.unescape(m_img.group(1))
    img = img if img.startswith("http") else "https://science.nasa.gov" + img
    pos = m_img.start()
    nav = re.compile(r"suggested searches|explore search|astronomy picture of the day|^apod\b|nasa science|news & events", re.I)
    heads = [(h.start(), strip(h.group(1))) for h in re.finditer(r"<h[1-3][^>]*>(.*?)</h[1-3]>", page, re.S | re.I)]
    heads = [(p_, t) for p_, t in heads if t and not nav.search(t) and len(t) < 160]
    # the image's alt text is the most reliable title; otherwise the heading nearest the APOD date
    tag = page[page.rfind("<", 0, pos):page.find(">", pos) + 1]
    am = re.search(r'alt="([^"]{6,200})"', tag)
    alt = strip(am.group(1)) if am else ""
    dm = re.search(r"(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}", page[max(0, pos - 20000):pos + 20000])
    dpos = (max(0, pos - 20000) + dm.start()) if dm else pos
    near = sorted(heads, key=lambda h: abs(h[0] - dpos))
    title = alt if alt and not re.search(r"\.(jpe?g|png)$|^image", alt, re.I) else (near[0][1] if near else None)
    m = re.search(r"(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}", page)
    date = dt.datetime.strptime(m.group(0), "%B %d, %Y").date().isoformat() if m else TODAY.isoformat()
    paras = [strip(x.group(1)) for x in re.finditer(r"<p[^>]*>(.*?)</p>", page[pos:], re.S | re.I)]
    expl = next((t for t in paras if len(t) > 120 and not nav.search(t[:60])), "")
    expl = re.sub(r"^Explanation:\s*", "", expl)
    cm = re.search(r"Credit[^<]{0,40}</[^>]+>\s*(?:<[^>]+>\s*)*(.{3,300}?)</(?:td|p|div|span)>", page, re.S | re.I)
    if not title:
        raise ValueError("APOD title not found")
    return {"title": title, "date": date, "expl": expl, "url": img, "hdurl": "https://science.nasa.gov/apod/",
            "media": "image", "thumb": None, "copy": strip(cm.group(1))[:120] if cm else ""}


def apod():
    try:
        r = get_json(f"https://api.nasa.gov/planetary/apod?api_key={NASA_KEY}&thumbs=true", timeout=45, tries=2)
    except Exception:  # the API has been erroring since APOD moved to science.nasa.gov
        return apod_page()
    return {"title": r.get("title"), "date": r.get("date"), "expl": r.get("explanation"), "url": r.get("url"),
            "hdurl": r.get("hdurl"), "media": r.get("media_type"), "thumb": r.get("thumbnail_url"),
            "copy": " ".join((r.get("copyright") or "").split())}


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

    for k, c in ARXIV_RSS.items():
        run(f"arxiv.{k}", lambda c=c: arxiv_rss(c), lambda v, k=k: data["arxiv"].__setitem__(k, v))
        time.sleep(3.5)  # arXiv asks for one request every 3 seconds
    for k, q in ARXIV_SEARCH.items():
        def search(q=q):
            try:
                return arxiv(q)
            except Exception:
                return olfaction_preprints()
        run(f"arxiv.{k}", search, lambda v, k=k: data["arxiv"].__setitem__(k, v))
    run("pubmed", pubmed, lambda v: data.__setitem__("pubmed", v))
    run("biorxiv", biorxiv, lambda v: data.__setitem__("biorxiv", v))
    run("launches", launches, lambda v: data.__setitem__("launches", v))
    run("crew", crew, lambda v: data.__setitem__("crew", v))
    run("news", news, lambda v: data.__setitem__("news", v))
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
