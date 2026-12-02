<div align="center">

# 🛰️ Science Situation Room

**Monitoring the situation, but for science.**

A live mission-control dashboard for what's happening in science, on a spinning 3D globe.

[**situation.imatin.dev**](https://situation.imatin.dev) ·
[![Refresh feeds](https://github.com/sudometin/situation-room/actions/workflows/feeds.yml/badge.svg)](https://github.com/sudometin/situation-room/actions/workflows/feeds.yml)

</div>

---

## What's on the screen

**The globe.** 42 research facilities, from CERN and LIGO to ALMA and FAST, plus the world's major spaceports. The day/night line comes from the Sun's real position, and a marker shows the point on Earth directly under the Sun. Drag to spin it, and tap any light to read about that facility.

**Live layers.**
- The ISS: where it is now, plus its next 90 minutes of orbit
- Earthquakes from the last 24 hours
- Upcoming rocket launches, pinned to their launch pads

**Frontier briefings.** Seven scientific races, each tracked like a newsroom tracks a crisis: a day counter since the breakthrough, the instruments involved, and what's still left to do.

| | Frontier | Counting since |
|---|---|---|
| 🌊 | Gravitational waves | First detection, 2015 |
| ☀️ | Fusion energy | Lab ignition at NIF, 2022 |
| 🧠 | Mapping the brain | Whole fly-brain connectome, 2024 |
| 👃 | Decoding smell | Odorant receptor genes, 1991 |
| 👻 | Neutrino mysteries | Neutrino mass, 1998 |
| 🕳️ | Imaging black holes | First image of M87*, 2019 |
| 🌍 | Earth's vital signs | The Keeling CO₂ record, 1958 |

**Live desk.**
- Launch countdowns
- Geomagnetic storm level (the Kp index)
- The strongest earthquakes
- Asteroids passing Earth today
- NASA's Astronomy Picture of the Day

**Paper radar.** The newest papers in neuroscience and olfaction, plus some astrophysics and quantum physics. Sources are arXiv, PubMed and bioRxiv, and you can filter the list as you type.

## For nerds

- A clock strip with **UTC, Julian Date, MJD, sidereal time (GMST), Unix time** and the current subsolar point
- A built-in **terminal**: press <kbd>`</kbd> or <kbd>⌘</kbd><kbd>K</kbd>
  ```
  $ goto cern        $ iss            $ quakes 10
  $ frontier smell   $ launch         $ papers neuro
  $ ls layers        $ time           $ whoami
  ```
  (Try `sudo`.)
- **Keys:** <kbd>1</kbd>–<kbd>7</kbd> open the frontiers · <kbd>T</kbd> live tour · <kbd>I</kbd> ISS · <kbd>Esc</kbd> overview · <kbd>+</kbd>/<kbd>−</kbd> zoom
- **Deep links:** [`#smell`](https://situation.imatin.dev/#smell), [`#fusion`](https://situation.imatin.dev/#fusion), [`#gw`](https://situation.imatin.dev/#gw)…

## How it works

It's plain HTML, CSS and JavaScript, with no framework and no build step. The globe is drawn on a 2D canvas, and the land is a 2° grid of dots packed into a 2.6 KB string.

The page gets its data in two ways:

```
 browser ──live──▶  ISS · USGS earthquakes · NOAA space weather
    │
    └──reads──▶ data/feeds.json ◀──every 3 h── GitHub Action ──▶ arXiv · PubMed · bioRxiv
                                                               Launch Library 2 · NASA
```

- **Fetched live in the browser:** the ISS, earthquakes and space weather. These sources allow direct browser requests, so they're always up to date.
- **Fetched by a GitHub Action:** everything else.
  - arXiv blocks requests made straight from a browser.
  - Launch Library limits anonymous users to 15 requests an hour.
  - The NASA API key has to stay secret.

  So a scheduled Action collects these feeds and commits them as one JSON file. Each commit redeploys the site.

If a source is down, the page keeps the last good data or shows an empty state. It never makes data up.

## Run it locally

```bash
git clone https://github.com/sudometin/situation-room && cd situation-room
python3 scripts/fetch_feeds.py      # optional: fill data/feeds.json (stdlib only)
python3 -m http.server 8000         # → http://localhost:8000
```

## Host your own

1. Fork the repo. Then turn on **GitHub Pages**, or connect it to **Cloudflare Pages** with no build command and the repo root as the output folder.
2. Add a free [NASA API key](https://api.nasa.gov) as the repository secret `NASA_API_KEY`. A [Launch Library](https://thespacedevs.com/llapi) key (`LL2_API_KEY`) is optional.
3. Run the **Refresh feeds** workflow once. After that it runs every 3 hours.
4. Change `CNAME` to your own domain, or delete it.

To add a facility or a frontier, edit the arrays at the top of [`assets/app.js`](assets/app.js). A facility is one line:

```js
["cern", "CERN · Large Hadron Collider", "physics", 46.234, 6.055, "Geneva", "1954", "27 km ring", "Where the Higgs boson was found…"]
```

## Layout

```
index.html                 the page
assets/app.js              globe, panels, terminal, live data
assets/app.css             styles
assets/land.js             packed land mask
data/feeds.json            written by the Action
scripts/fetch_feeds.py     feed collector (Python, no dependencies)
.github/workflows/         schedule
```

## Data & thanks

[USGS Earthquake Hazards](https://earthquake.usgs.gov/earthquakes/feed/) ·
[NOAA SWPC](https://www.swpc.noaa.gov/) ·
[Where the ISS at?](https://wheretheiss.at/) ·
[Launch Library 2 by The Space Devs](https://thespacedevs.com/llapi) ·
[NASA APOD & NeoWs](https://api.nasa.gov/) ·
[PubMed](https://pubmed.ncbi.nlm.nih.gov/) ·
[bioRxiv](https://www.biorxiv.org/) ·
land mask from [`global-land-mask`](https://pypi.org/project/global-land-mask/).
Thank you to arXiv for use of its open access interoperability.

Facility facts and milestones are as of mid-2026. Planned dates are each project's own target and may slip.

---

<div align="center">

Built by [Matin Hassanloo](https://imatin.dev) · [lab.imatin.dev](https://lab.imatin.dev)

</div>
