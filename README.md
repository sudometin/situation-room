# Science Situation Room

> POV: you are monitoring the situation, but it's science.

A live, nerdy dashboard for science, built around a dotted 3D globe:

- **Globe** with 42 research facilities and spaceports, a real-time day/night line, and the subsolar point.
- **Live layers:** ISS position and ground track, USGS earthquakes, and upcoming launches pinned to their pads.
- **Seven frontier briefings** (gravitational waves, fusion, connectomics, olfaction, neutrinos, black holes, Earth's vital signs), each with a day counter and a milestone checklist.
- **Live desk:** launch countdowns, NOAA Kp index, strongest quakes, near-Earth objects today, and NASA's Astronomy Picture of the Day.
- **Paper radar:** fresh arXiv (q-bio.NC, astro-ph, quant-ph, olfaction), PubMed olfaction, and bioRxiv neuroscience, all filterable.
- **Nerd bits:** UTC/JD/MJD/GMST/Unix clocks, a terminal (press `` ` `` or ⌘K), keyboard shortcuts, deep links like `#smell`.

No framework, no build step: just `index.html`, `assets/` and `data/feeds.json`.

## How data flows

| Source | Where it's fetched | Why |
|---|---|---|
| ISS (wheretheiss.at), USGS quakes, NOAA SWPC Kp | Browser, live | CORS-friendly, real-time |
| arXiv, PubMed, bioRxiv, Launch Library 2, NASA APOD/NeoWs | GitHub Action every 3 h → `data/feeds.json` | arXiv no longer allows browser requests; LL2 allows 15 req/h anonymously; keeps API keys secret |

If any live call fails, the page falls back to the last snapshot in `feeds.json`. If that's missing too, it shows an empty state; it never shows fake data.

## Deploy at situation.imatin.dev (Cloudflare Pages, recommended since DNS is on Cloudflare)

1. Create the repo: `gh repo create sudometin/situation-room --public --source . --push`
2. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → pick the repo.
   Build command: *(none)*. Output directory: `/`.
3. In the Pages project → Custom domains → add `situation.imatin.dev`. Cloudflare creates the DNS record.
4. GitHub repo → Settings → Secrets and variables → Actions → add `NASA_API_KEY` (free at api.nasa.gov).
   `LL2_API_KEY` is optional.
5. GitHub → Actions → "Refresh feeds" → **Run workflow** once to fill `data/feeds.json`. After that it runs every 3 hours, and each commit redeploys Pages (~240 deploys/month, inside the free 500).

**Alternative, GitHub Pages:** Settings → Pages → deploy from `main` / root. The `CNAME` file already says `situation.imatin.dev`. In Cloudflare DNS, add `CNAME situation → sudometin.github.io`, set to DNS-only (grey cloud) until the certificate is issued.

Want a different subdomain? Edit `CNAME`.

## Local dev

```bash
python3 scripts/fetch_feeds.py     # fills data/feeds.json (needs internet)
python3 -m http.server 8000        # open http://localhost:8000
```

## Editing content

Facilities, frontiers and milestones are plain arrays at the top of `assets/app.js` (`S`, `F`, `MILE`).
Each facility is `[id, name, layer, lat, lon, place, since, key figure, blurb]`.

## Credits

Data from USGS, NOAA SWPC, Where the ISS at?, Launch Library 2 by The Space Devs, NASA (APOD, NeoWs), NCBI PubMed, bioRxiv.
Thank you to arXiv for use of its open access interoperability.
Land mask from `global-land-mask` (GEBCO-derived). By [Matin Hassanloo](https://imatin.dev).
