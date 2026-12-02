/* Science Situation Room · imatin.dev
   Static site. Live data comes from CORS-friendly APIs in the browser (ISS, USGS, NOAA)
   and from data/feeds.json, which a GitHub Action refreshes (arXiv, PubMed, bioRxiv, launches, NASA). */
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const D = Math.PI / 180;
const wrap = x => (((x % 360) + 540) % 360) - 180;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const safeUrl = u => /^https:\/\//i.test(u || "") ? u : "";

/* ---------- static knowledge ---------- */
const LAYERS = {
  space:{n:"Astronomy",c:"--space"}, physics:{n:"Physics & fusion",c:"--physics"}, life:{n:"Brain & smell",c:"--life"},
  earth:{n:"Earth & climate",c:"--earth"}, launch:{n:"Spaceports",c:"--launch"},
  rocket:{n:"Launches",c:"--rocket",live:1}, quake:{n:"Quakes 24h",c:"--quake",live:1}, iss:{n:"ISS",c:"--acc",live:1}
};
// id, name, layer, lat, lon, place, since, key figure, what it does
const S = [
["cern","CERN · Large Hadron Collider","physics",46.234,6.055,"Geneva, Switzerland/France","1954 (LHC 2008)","27 km collider ring","Where the Higgs boson was found in 2012. Now in Run 3, with the High-Luminosity LHC upgrade next."],
["iter","ITER","physics",43.708,5.776,"Saint-Paul-lès-Durance, France","Construction since 2010","35 partner nations","The largest fusion experiment ever attempted: a tokamak designed to make ten times more fusion power than it takes in heating power."],
["nif","National Ignition Facility","physics",37.690,-121.70,"Livermore, California, USA","2009","192 laser beams","On 5 December 2022 it became the first lab to reach fusion ignition, getting more energy out of a target than the lasers put in."],
["w7x","Wendelstein 7-X","physics",54.073,13.424,"Greifswald, Germany","2015","Twisted stellarator coils","The world's largest stellarator. Its twisted magnets confine plasma without the large current a tokamak needs."],
["east","EAST tokamak","physics",31.82,117.15,"Hefei, China","2006","Fully superconducting","A superconducting tokamak that keeps setting records for long-pulse, high-confinement plasma."],
["fnal","Fermilab · DUNE","physics",41.832,-88.257,"Batavia, Illinois, USA","1967","1,300 km neutrino beam","The source end of DUNE. It will fire neutrinos through the Earth to detectors deep underground in South Dakota."],
["surf","SURF · DUNE far site","physics",44.352,-103.75,"Lead, South Dakota, USA","2007","1.5 km underground","A former gold mine that now houses giant liquid-argon neutrino detectors."],
["superk","Super-K / Hyper-K","physics",36.426,137.31,"Kamioka, Japan","1996","50,000 t of ultra-pure water","Super-K discovered neutrino oscillation in 1998, showing that neutrinos have mass. Hyper-Kamiokande, about 8× larger, is under construction."],
["icecube","IceCube · South Pole","physics",-89.99,0,"Amundsen–Scott Station, Antarctica","Completed 2010","1 km³ of instrumented ice","A neutrino telescope frozen into the ice. The South Pole Telescope here is also part of the Event Horizon Telescope."],
["ligoh","LIGO Hanford","space",46.455,-119.408,"Washington, USA","2002","4 km laser arms","One of the two LIGO detectors that recorded the first gravitational wave on 14 September 2015."],
["ligol","LIGO Livingston","space",30.563,-90.774,"Louisiana, USA","2002","4 km laser arms","LIGO's twin site, about 3,000 km from Hanford. Its signal arrived 7 ms before Hanford's in the first detection."],
["virgo","Virgo","space",43.631,10.505,"Cascina, Italy","2003","3 km laser arms","The European detector. Joining LIGO made it possible to pinpoint where gravitational waves come from."],
["kagra","KAGRA","space",36.41,137.30,"Kamioka, Japan","2020","Cryogenic, underground","The first km-scale gravitational-wave detector built underground with mirrors cooled to cryogenic temperatures."],
["alma","ALMA","space",-23.029,-67.755,"Chajnantor plateau, Chile","2013","66 antennas at 5,000 m","A millimetre and submillimetre array. It anchored the Event Horizon Telescope's black-hole images."],
["rubin","Vera C. Rubin Observatory","space",-30.244,-70.749,"Cerro Pachón, Chile","First images 2025","3.2-gigapixel camera","A telescope that will image the whole southern sky every few nights for 10 years in the Legacy Survey of Space and Time."],
["elt","Extremely Large Telescope","space",-24.589,-70.192,"Cerro Armazones, Chile","Under construction","39 m primary mirror","ESO's giant optical telescope, which will be able to take spectra of the atmospheres of Earth-sized exoplanets."],
["mk","Maunakea observatories","space",19.82,-155.47,"Hawaiʻi, USA","1970","4,200 m summit","Keck, Subaru, JCMT, SMA and others. Two of its dishes joined the Event Horizon Telescope."],
["fast","FAST","space",25.653,106.857,"Guizhou, China","2016","500 m dish","The world's largest single-dish radio telescope. It has found hundreds of new pulsars."],
["skal","SKA-Low","space",-26.70,116.63,"Murchison, Western Australia","Under construction","~131,000 antennas planned","The low-frequency half of the Square Kilometre Array, built to study the universe's first billion years."],
["skam","SKA-Mid","space",-30.71,21.44,"Karoo, South Africa","Under construction","Builds on MeerKAT","The mid-frequency SKA dish array, growing out of the MeerKAT telescope."],
["pico","IRAM 30 m","space",37.066,-3.393,"Pico Veleta, Spain","1984","30 m dish","A millimetre-wave telescope in the Sierra Nevada and a station of the Event Horizon Telescope."],
["kitt","Kitt Peak 12 m","space",31.958,-111.60,"Arizona, USA","2013 (as ARO)","12 m dish","An Arizona Radio Observatory dish that joined the Event Horizon Telescope array."],
["janelia","HHMI Janelia","life",39.072,-77.467,"Ashburn, Virginia, USA","2006","Hemibrain: ~25,000 neurons","Released the fly 'hemibrain' connectome in 2020, the largest synapse-level brain map of its time."],
["flywire","FlyWire · Princeton","life",40.343,-74.651,"Princeton, New Jersey, USA","2019","~140,000 neurons mapped","Led the first complete wiring diagram of an adult fruit-fly brain, published in Nature in October 2024."],
["allen","Allen Institute","life",47.623,-122.336,"Seattle, Washington, USA","2003","MICrONS: 1 mm³ of cortex","Part of the MICrONS team that mapped the structure and activity of a cubic millimetre of mouse visual cortex (2025)."],
["sanger","Wellcome Sanger Institute","life",52.08,0.186,"Hinxton, UK","1993","Major Human Genome Project contributor","Sequenced about a third of the reference human genome. Now runs the Darwin Tree of Life project."],
["broad","Broad Institute","life",42.363,-71.087,"Cambridge, Massachusetts, USA","2004","Genomics at scale","A large genomics centre that helped develop CRISPR gene-editing tools and population-scale genetics."],
["crick","Francis Crick Institute","life",51.531,-0.129,"London, UK","2016","~1,500 scientists","Europe's largest biomedical research institute under a single roof."],
["monell","Monell Chemical Senses Center","life",39.955,-75.197,"Philadelphia, USA","1968","Taste & smell only","One of the few research institutes devoted entirely to taste and smell."],
["columbia","Columbia · Zuckerman Institute","life",40.8176,-73.9583,"New York, USA","Axel lab","Odorant receptor genes, 1991","Richard Axel's lab, where he and Linda Buck found the large gene family that codes for odorant receptors. They shared the 2004 Nobel Prize for it."],
["fredhutch","Fred Hutch","life",47.6275,-122.3305,"Seattle, USA","1975","Linda Buck's lab","Where Nobel laureate Linda Buck studies how odorant receptor signals are organized in the nose and brain."],
["ucsf","UCSF Mission Bay","life",37.768,-122.392,"San Francisco, USA","2003 (campus)","First human odorant receptor structure","UCSF scientists solved the first 3D structure of a human odorant receptor, OR51E2, bound to its odorant (Nature, 2023)."],
["medipol","Istanbul Medipol University","life",41.0937,29.0925,"Kavacık, Istanbul, Türkiye","Home base","This site's author","Where the author of this site, Matin Hassanloo, works on olfactory neural interfaces and signal processing. You are here, sort of."],
["maunaloa","Mauna Loa Observatory","earth",19.536,-155.576,"Hawaiʻi, USA","1958","The Keeling Curve","Home of the longest continuous record of atmospheric CO₂. Daily readings first passed 400 ppm here in 2013."],
["concordia","Concordia · Dome C","earth",-75.10,123.33,"East Antarctica","2005","800,000-year ice core","EPICA drilled the ice core here that gives an 800,000-year record of climate and greenhouse gases."],
["seed","Svalbard Global Seed Vault","earth",78.238,15.491,"Svalbard, Norway","2008","Over 1 million seed samples","A backup copy of the world's crop diversity, stored inside an Arctic mountain."],
["ksc","Kennedy Space Center","launch",28.573,-80.649,"Florida, USA","1962","Pad 39A: Apollo to Falcon","Launched the Apollo Moon missions and the Space Shuttle, and now launches commercial crew flights and Artemis."],
["starbase","Starbase","launch",25.997,-97.157,"Texas, USA","2019","Starship test site","SpaceX's site for test flights of Starship, the largest rocket ever flown."],
["baikonur","Baikonur Cosmodrome","launch",45.965,63.305,"Kazakhstan","1955","Sputnik & Gagarin","Launched the first satellite (1957) and the first human (1961). Soyuz crews still launch from here."],
["kourou","Guiana Space Centre","launch",5.236,-52.769,"Kourou, French Guiana","1968","5° from the equator","Europe's spaceport. JWST launched from here on 25 December 2021."],
["wenchang","Wenchang","launch",19.614,110.951,"Hainan, China","2016","Heavy-lift pad","China's coastal spaceport for Long March 5 and its lunar and Mars missions."],
["shar","Satish Dhawan Space Centre","launch",13.733,80.235,"Sriharikota, India","1971","Chandrayaan launch site","Launched Chandrayaan-3, which made India the first country to land near the Moon's south pole (2023)."]
];
const F = [
{id:"gw",t:"Gravitational waves",l:"space",d:"2015-09-14",u:"days since the first detection",sites:["ligoh","ligol","virgo","kagra"],
 s:"Spacetime ripples from colliding black holes and neutron stars now get caught routinely. The next generation of detectors aims to hear almost every merger in the universe.",
 m:[[1,"2015","First detection: GW150914, two black holes merging"],[1,"2017","Neutron-star merger seen in both gravitational waves and light"],[0,"2030s","Third-generation detectors: Einstein Telescope, Cosmic Explorer"],[0,"2030s","LISA: a detector in space"]]},
{id:"fusion",t:"Fusion energy",l:"physics",d:"2022-12-05",u:"days since lab ignition",sites:["nif","iter","w7x","east"],
 s:"Ignition proved that the physics works. What's left is engineering: repeatable shots, materials that survive, and a plant that sends power to the grid.",
 m:[[1,"2022","Ignition at NIF: more energy out than the lasers put in"],[0,"2030s","ITER research operations begin"],[0,"—","Net electricity delivered to a grid"]]},
{id:"brain",t:"Mapping the brain",l:"life",d:"2024-10-02",u:"days since the whole fly brain was mapped",sites:["flywire","janelia","allen"],
 s:"Connectomics jumped from a 302-neuron worm to a 140,000-neuron fly. A whole mouse brain is next, at about 70 million neurons.",
 m:[[1,"1986","C. elegans: the first complete connectome"],[1,"2020","Fly hemibrain (Janelia)"],[1,"2024","Whole adult fly brain (FlyWire)"],[1,"2025","1 mm³ of mouse cortex (MICrONS)"],[0,"—","Whole mouse brain"]]},
{id:"smell",t:"Decoding smell",l:"life",d:"1991-04-05",u:"days since the odorant receptor genes were found",sites:["columbia","fredhutch","ucsf","monell","medipol"],
 s:"Humans use about 400 kinds of odorant receptor to tell apart a huge number of smells. Smell is still the only major sense without a digital standard: no RGB for odours.",
 m:[[1,"1991","Buck & Axel discover the odorant receptor gene family"],[1,"2004","Nobel Prize in Physiology or Medicine"],[1,"2023","First 3D structure of a human odorant receptor"],[1,"2023","Machine-learned 'principal odor map' predicts smell from molecular structure"],[0,"—","Reliable digital recording and playback of smell"]]},
{id:"nu",t:"Neutrino mysteries",l:"physics",d:"1998-06-05",u:"days since neutrinos were shown to have mass",sites:["superk","fnal","surf","icecube"],
 s:"Neutrinos have mass, but nobody yet knows their order or whether they treat matter and antimatter differently. That difference could explain why anything exists at all.",
 m:[[1,"1998","Super-K: neutrino oscillation discovered"],[1,"2013","IceCube: astrophysical neutrinos detected"],[0,"late 2020s","Hyper-K and DUNE start running"],[0,"—","Mass ordering and CP violation settled"]]},
{id:"bh",t:"Imaging black holes",l:"space",d:"2019-04-10",u:"days since the first black-hole image",sites:["alma","mk","pico","kitt","icecube"],
 s:"Dishes spread across the planet are linked into one Earth-sized telescope. Next comes a movie of a black hole, not just a still.",
 m:[[1,"2019","M87*: the first image of a black hole"],[1,"2022","Sgr A*, at the heart of our galaxy"],[0,"—","Time-lapse movies of black holes"]]},
{id:"earth",t:"Earth's vital signs",l:"earth",d:"1958-03-29",u:"days of the CO₂ record",sites:["maunaloa","concordia","seed"],
 s:"The longest instrument record of our atmosphere, the deepest ice archive, and a vault backing up our crops.",
 m:[[1,"2013","Daily CO₂ above 400 ppm at Mauna Loa"],[1,"2024","First calendar year above 1.5 °C of warming"],[0,"—","Global CO₂ emissions reach net zero"]]}
];
const MILE = [["1957","Sputnik 1 launches from Baikonur"],["1958","Keeling begins CO₂ measurements on Mauna Loa"],["1986","First complete connectome: C. elegans"],["1991","Buck & Axel find the odorant receptor genes"],["1998","Super-K shows neutrinos have mass"],["2012","CERN announces the Higgs boson"],["2015","LIGO hears two black holes merge"],["2017","Neutron-star merger seen in gravitational waves and light"],["2019","First image of a black hole, M87*"],["2021","JWST launches from Kourou"],["2022","NIF achieves fusion ignition"],["2023","First 3D structure of a human odorant receptor"],["2024","Whole adult fly brain connectome published"],["2025","Rubin Observatory releases first images"]];
const byId = Object.fromEntries(S.map(s => [s[0], s]));
const days = d => Math.floor((Date.now() - new Date(d + "T00:00:00Z")) / 864e5).toLocaleString("en-US");

/* ---------- live state ---------- */
const L = { feeds:null, quakes:[], kp:[], launches:[], iss:null, issTrack:[], issLive:false };

/* ---------- astro helpers ---------- */
const jd = t => t / 864e5 + 2440587.5;
function sun(t){ // subsolar point, ~0.1° accuracy
  const n = jd(t) - 2451545, Lm = (280.460 + 0.9856474*n) % 360, g = (357.528 + 0.9856003*n) * D;
  const lam = (Lm + 1.915*Math.sin(g) + 0.020*Math.sin(2*g)) * D, eps = (23.439 - 4e-7*n) * D;
  const ra = Math.atan2(Math.cos(eps)*Math.sin(lam), Math.cos(lam)), dec = Math.asin(Math.sin(eps)*Math.sin(lam));
  const gmst = ((18.697374558 + 24.06570982441908*n) % 24 + 24) % 24;
  const lon = wrap(ra/D - gmst*15);
  return {lat: dec/D, lon, gmst};
}
const hms = h => { const s = Math.floor(h*3600); return [s/3600|0, (s%3600)/60|0, s%60].map(x => String(x).padStart(2,"0")).join(":"); };
function tminus(t){
  let s = Math.round((t - Date.now())/1000); const sign = s >= 0 ? "T−" : "T+"; s = Math.abs(s);
  const d = s/86400|0, h = (s%86400)/3600|0, m = (s%3600)/60|0, x = s%60;
  return sign + (d ? d + "d " : "") + [h,m,x].map(v => String(v).padStart(2,"0")).join(":");
}
const ago = t => { const m = Math.round((Date.now()-t)/6e4); return m < 60 ? m + " min ago" : Math.round(m/60) + " h ago"; };

/* ---------- globe ---------- */
const raw = atob(window.LAND || ""), land = [];
for (let k = 0; k < raw.length*8 && k < 89*180; k++) if ((raw.charCodeAt(k>>3) >> (7-(k&7))) & 1) {
  const la = (-88 + 2*Math.floor(k/180))*D, lo = (-179 + 2*(k%180))*D; land.push([Math.cos(la), Math.sin(la), lo]);
}
const on = new Set(Object.keys(LAYERS));
let lam = -20, phi = 25, tl = null, tp = null, zoom = 1, sel = null, front = null, tourOn = false, tourI = 0, tourT = 0;
let drag = false, moved = 0, sx = 0, sy = 0, W = 0, H = 0, R = 0, pts = [];
const cv = $("#cv"), ctx = cv.getContext("2d"), stage = $("#stage");
const size = () => { const r = stage.getBoundingClientRect(), dp = Math.min(devicePixelRatio||1, 2); W = r.width; H = r.height; cv.width = W*dp; cv.height = H*dp; ctx.setTransform(dp,0,0,dp,0,0); };
const stageRO = new ResizeObserver(size); stageRO.observe(stage);
function proj(la, lo, lift = 1){
  const cl = Math.cos(la*D), sl = Math.sin(la*D), dl = (lo-lam)*D, cp = Math.cos(phi*D), sp = Math.sin(phi*D), cd = Math.cos(dl);
  return [W/2 + R*lift*cl*Math.sin(dl), H/2 - R*lift*(cp*sl - sp*cl*cd), sp*sl + cp*cl*cd];
}
function slerp(a, b, t){
  const v = (la, lo) => [Math.cos(la*D)*Math.cos(lo*D), Math.cos(la*D)*Math.sin(lo*D), Math.sin(la*D)];
  const p = v(a[0], a[1]), q = v(b[0], b[1]), w = Math.acos(Math.max(-1, Math.min(1, p[0]*q[0]+p[1]*q[1]+p[2]*q[2]))) || 1e-6;
  const k1 = Math.sin((1-t)*w)/Math.sin(w), k2 = Math.sin(t*w)/Math.sin(w), x = k1*p[0]+k2*q[0], y = k1*p[1]+k2*q[1], z = k1*p[2]+k2*q[2];
  return [Math.asin(z/Math.hypot(x,y,z))/D, Math.atan2(y,x)/D, w];
}
const flyTo = (la, lo) => { tl = lo; tp = Math.max(-55, Math.min(60, la)); };
const cache = {}; const col = k => cache[k] || (cache[k] = css(LAYERS[k].c));
let last = performance.now(), fc = 0, ft = 0, fps = 0;

function frame(now){
  const dt = Math.min(50, now - last); last = now; fc++; ft += dt; if (ft > 1000){ fps = fc; fc = 0; ft = 0; }
  if (tl !== null){ const d = ((tl - lam + 540) % 360) - 180; lam += d*0.08; phi += (tp - phi)*0.08; if (Math.abs(d) < .05 && Math.abs(tp-phi) < .05) tl = null; }
  else if (!drag && !reduce) lam += dt*0.004;
  if (tourOn){ tourT += dt; if (tourT > 7000){ tourT = 0; tourI = (tourI+1) % F.length; showFront(F[tourI].id); } }
  R = Math.min(W, H)*0.42*zoom; ctx.clearRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W/2, H/2, R*.85, W/2, H/2, R*1.25); glow.addColorStop(0, "rgba(120,170,255,.18)"); glow.addColorStop(1, "rgba(120,170,255,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(W/2, H/2, R*1.25, 0, 7); ctx.fill();
  const disc = ctx.createRadialGradient(W/2-R*.35, H/2-R*.4, R*.1, W/2, H/2, R); disc.addColorStop(0, "#13213d"); disc.addColorStop(1, "#070d1a");
  ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(W/2, H/2, R, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(143,184,255,.35)"; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = "rgba(143,184,255,.14)";
  for (let la = -60; la <= 60; la += 30) for (let lo = -180; lo < 180; lo += 3){ const p = proj(la, lo); if (p[2] > 0) ctx.fillRect(p[0], p[1], 1, 1); }
  for (let lo = -180; lo < 180; lo += 30) for (let la = -87; la <= 87; la += 3){ const p = proj(la, lo); if (p[2] > 0) ctx.fillRect(p[0], p[1], 1, 1); }
  // land, lit by the real Sun
  const sn = sun(Date.now()), ssl = Math.sin(sn.lat*D), scl = Math.cos(sn.lat*D);
  const cp = Math.cos(phi*D), sp = Math.sin(phi*D), ds = Math.max(1, R/210);
  for (const [cl, sl, lo] of land){
    const dl = lo - lam*D, cd = Math.cos(dl), z = sp*sl + cp*cl*cd; if (z <= 0) continue;
    const day = sl*ssl + cl*scl*Math.cos(lo - sn.lon*D), a = (.22 + .6*z);
    ctx.fillStyle = day > 0.05 ? `rgba(226,234,248,${a.toFixed(2)})` : day > -0.1 ? `rgba(255,200,140,${(a*.75).toFixed(2)})` : `rgba(90,120,190,${(a*.6).toFixed(2)})`;
    const s = ds*(.6 + .6*z); ctx.fillRect(W/2 + R*cl*Math.sin(dl) - s/2, H/2 - R*(cp*sl - sp*cl*cd) - s/2, s, s);
  }
  // subsolar marker
  const sp0 = proj(sn.lat, sn.lon);
  if (sp0[2] > 0){ ctx.fillStyle = "rgba(255,233,168,.9)"; ctx.beginPath(); ctx.arc(sp0[0], sp0[1], 4, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,233,168,.5)"; for (let i = 0; i < 8; i++){ const a = i*Math.PI/4; ctx.beginPath(); ctx.moveTo(sp0[0]+Math.cos(a)*7, sp0[1]+Math.sin(a)*7); ctx.lineTo(sp0[0]+Math.cos(a)*10, sp0[1]+Math.sin(a)*10); ctx.stroke(); } }
  // frontier arcs
  if (front){
    const f = F.find(x => x.id === front), ss = f.sites.map(i => byId[i]); ctx.strokeStyle = col(f.l); ctx.lineWidth = 1.6; ctx.setLineDash([5,4]); ctx.lineDashOffset = -now/60;
    for (let i = 0; i < ss.length; i++) for (let j = i+1; j < ss.length; j++){
      const A = [ss[i][3], ss[i][4]], B = [ss[j][3], ss[j][4]], w = slerp(A, B, 0)[2]; ctx.beginPath(); let pen = false;
      for (let t = 0; t <= 1.001; t += .04){ const [a, b] = slerp(A, B, t), p = proj(a, b, 1 + Math.min(.12, w*.07)*Math.sin(Math.PI*t));
        if (p[2] > -.1){ pen ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); pen = true; } else pen = false; }
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  pts = [];
  const pulse = (now % 2000)/2000, hot = front ? new Set(F.find(x => x.id === front).sites) : null;
  // quakes
  if (on.has("quake")) for (const q of L.quakes){ const p = proj(q.lat, q.lon); if (p[2] <= .02) continue;
    const r = 2 + Math.max(0, q.mag - 2)*2.2; ctx.strokeStyle = col("quake"); ctx.globalAlpha = hot ? .25 : .85; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; pts.push([p[0], p[1], "quake", q]); }
  // sites
  for (const s of S){ if (!on.has(s[2])) continue; const p = proj(s[3], s[4]); if (p[2] <= .02) continue;
    const c = col(s[2]), dim = hot && !hot.has(s[0]); ctx.globalAlpha = dim ? .3 : 1; ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(p[0], p[1], s[0] === "medipol" ? 4.6 : 3.6, 0, 7); ctx.fill();
    if (!dim && !reduce){ ctx.strokeStyle = c; ctx.globalAlpha = 1 - pulse; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p[0], p[1], 4 + pulse*12, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1; pts.push([p[0], p[1], "site", s]); }
  // upcoming launches
  if (on.has("rocket")) for (const l of L.launches){ if (l.lat == null) continue; const p = proj(l.lat, l.lon); if (p[2] <= .02) continue;
    ctx.fillStyle = col("rocket"); ctx.globalAlpha = hot ? .3 : 1; ctx.beginPath(); ctx.moveTo(p[0], p[1]-7); ctx.lineTo(p[0]+4.5, p[1]+3); ctx.lineTo(p[0]-4.5, p[1]+3); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; pts.push([p[0], p[1], "launch", l]); }
  // ISS
  if (on.has("iss")) drawISS(now);
  // reticle
  const tgt = selTarget();
  if (tgt){ const p = proj(tgt[0], tgt[1], tgt[2] || 1); if (p[2] > 0){ const r = 13; ctx.strokeStyle = css("--acc"); ctx.lineWidth = 1.5;
    for (const [a, b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ ctx.beginPath(); ctx.moveTo(p[0]+a*r, p[1]+b*(r-6)); ctx.lineTo(p[0]+a*r, p[1]+b*r); ctx.lineTo(p[0]+a*(r-6), p[1]+b*r); ctx.stroke(); }
    const lab = `${Math.abs(tgt[0]).toFixed(2)}°${tgt[0] < 0 ? "S" : "N"} ${Math.abs(tgt[1]).toFixed(2)}°${tgt[1] < 0 ? "W" : "E"}`; ctx.font = "600 11px 'JetBrains Mono', monospace";
    const tw = ctx.measureText(lab).width, lx = Math.min(W - tw - 14, p[0] + r + 8); ctx.fillStyle = css("--acc"); ctx.fillRect(lx, p[1]-9, tw+10, 18); ctx.fillStyle = "#1a1400"; ctx.fillText(lab, lx+5, p[1]+4); } }
  requestAnimationFrame(frame);
}
function issNow(){
  if (L.issLive && L.iss){ // dead-reckon between polls along the fetched track
    const t = Date.now()/1000, tr = L.issTrack; for (let i = 0; i < tr.length-1; i++) if (tr[i].t <= t && tr[i+1].t > t){ const k = (t-tr[i].t)/(tr[i+1].t-tr[i].t), [la, lo] = slerp([tr[i].lat, tr[i].lon], [tr[i+1].lat, tr[i+1].lon], k); return [la, lo]; }
    return [L.iss.lat, L.iss.lon];
  }
  const inc = 51.6*D, u = Date.now()/(92.7*60e3)*2*Math.PI, node = -Date.now()/86164e3*2*Math.PI;
  return [Math.asin(Math.sin(inc)*Math.sin(u))/D, wrap((Math.atan2(Math.cos(inc)*Math.sin(u), Math.cos(u)) + node)/D)];
}
function drawISS(now){
  const lift = 1.07; ctx.strokeStyle = "rgba(255,233,168,.55)"; ctx.lineWidth = 1.2; ctx.setLineDash(L.issLive ? [] : [3,4]);
  const path = []; if (L.issLive && L.issTrack.length > 1){ for (let i = 0; i < L.issTrack.length-1; i++) for (let k = 0; k < 1; k += .2) path.push(slerp([L.issTrack[i].lat, L.issTrack[i].lon], [L.issTrack[i+1].lat, L.issTrack[i+1].lon], k)); }
  else { const inc = 51.6*D; for (let k = 0; k <= 60; k++){ const t = Date.now() + k*93e3, u = t/(92.7*60e3)*2*Math.PI, node = -t/86164e3*2*Math.PI;
    path.push([Math.asin(Math.sin(inc)*Math.sin(u))/D, (Math.atan2(Math.cos(inc)*Math.sin(u), Math.cos(u)) + node)/D]); } }
  ctx.beginPath(); let pen = false; for (const [la, lo] of path){ const p = proj(la, lo, lift); if (p[2] > 0){ pen ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); pen = true; } else pen = false; }
  ctx.stroke(); ctx.setLineDash([]);
  const [la, lo] = issNow(), h = proj(la, lo, lift); if (h[2] <= 0) return;
  if (L.issLive){ ctx.strokeStyle = "rgba(255,233,168,.25)"; ctx.beginPath(); const fr = 22; // ~2,200 km footprint
    for (let a = 0; a <= 360; a += 10){ const p = proj(la + fr*Math.cos(a*D), lo + fr*Math.sin(a*D)/Math.max(.2, Math.cos(la*D))); a ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); }
  ctx.fillStyle = css("--acc"); ctx.fillRect(h[0]-5, h[1]-1.5, 10, 3); ctx.fillRect(h[0]-1.5, h[1]-5, 3, 10);
  ctx.font = "600 11px 'JetBrains Mono', monospace"; ctx.fillText(L.issLive ? "ISS" : "ISS (approx.)", h[0]+8, h[1]-6);
  pts.push([h[0], h[1], "iss", null]);
}
function selTarget(){
  if (!sel) return null;
  if (sel.k === "site") return [sel.v[3], sel.v[4]];
  if (sel.k === "quake" || sel.k === "launch") return [sel.v.lat, sel.v.lon];
  if (sel.k === "iss"){ const [a, b] = issNow(); return [a, b, 1.07]; }
}

/* ---------- interaction ---------- */
stage.addEventListener("pointerdown", e => { drag = true; moved = 0; sx = e.clientX; sy = e.clientY; tl = null; stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX-sx, dy = e.clientY-sy; moved += Math.abs(dx)+Math.abs(dy); sx = e.clientX; sy = e.clientY;
  lam -= dx*90/R; phi = Math.max(-70, Math.min(70, phi + dy*90/R)); });
stage.addEventListener("pointerup", e => { drag = false; if (moved > 6) return; const r = stage.getBoundingClientRect(), x = e.clientX-r.left, y = e.clientY-r.top;
  let best = null, bd = 22; for (const p of pts){ const d = Math.hypot(p[0]-x, p[1]-y); if (d < bd){ bd = d; best = p; } }
  if (!best) return; stopTour();
  if (best[2] === "site") showSite(best[3][0]); else if (best[2] === "quake") showQuake(best[3]); else if (best[2] === "launch") showLaunch(best[3]); else showISS(); });
stage.addEventListener("wheel", e => { e.preventDefault(); zoom = Math.max(.7, Math.min(2.6, zoom*(e.deltaY < 0 ? 1.1 : .9))); }, {passive:false});
$("#zin").onclick = () => zoom = Math.min(2.6, zoom*1.2);
$("#zout").onclick = () => zoom = Math.max(.7, zoom/1.2);

/* ---------- panel ---------- */
const panel = $("#panel");
const fcard = f => `<button class="fcard" style="--c:var(${LAYERS[f.l].c})" data-f="${f.id}"><h3>${esc(f.t)}</h3><span class="n">${days(f.d)}</span><p>${esc(f.u)}</p></button>`;
const back = `<button class="back" data-home>← Overview</button>`;
function home(){
  sel = null; front = null;
  const nl = L.launches.find(l => new Date(l.net) > Date.now()), big = L.quakes[0], kp = L.kp.at(-1);
  panel.innerHTML = `<div class="kicker">Situation overview · ${new Date().toUTCString().slice(0,16)}</div><h2>${S.length} instruments, ${F.length} frontiers, one planet</h2>
  <div class="stats">
   <button class="stat" style="--c:var(--rocket);text-align:left" ${nl ? `data-launch="0"` : "disabled"}><b class="mono" data-cd="${nl ? esc(nl.net) : ""}">${nl ? tminus(new Date(nl.net)) : "—"}</b><span>${nl ? "next launch · " + esc(nl.name.split("|")[0]) : "launch feed offline"}</span></button>
   <button class="stat" style="--c:var(--quake);text-align:left" ${big ? `data-quake="0"` : "disabled"}><b>${big ? "M" + big.mag.toFixed(1) : "—"}</b><span>${big ? "strongest quake · 24 h" : "quake feed offline"}</span></button>
   <div class="stat" style="--c:${kp ? kpColor(kp[1]) : "var(--ink)"}"><b>${kp ? "Kp " + kp[1].toFixed(1) : "—"}</b><span>${kp ? kpLabel(kp[1]) : "space weather offline"}</span></div>
   <button class="stat" style="--c:var(--acc);text-align:left" data-iss><b>${L.issLive && L.iss ? Math.round(L.iss.alt) + " km" : "~420 km"}</b><span>ISS altitude${L.issLive ? " · live" : " · approx."}</span></button>
  </div>
  <div class="kicker">Frontier briefings</div><div class="fl">${F.map(fcard).join("")}</div>`;
}
function showFront(id){
  const f = F.find(x => x.id === id); if (!f) return; front = id; sel = null; const ss = f.sites.map(i => byId[i]);
  const la = ss.reduce((a, s) => a + s[3], 0)/ss.length, lo = Math.atan2(ss.reduce((a, s) => a + Math.sin(s[4]*D), 0), ss.reduce((a, s) => a + Math.cos(s[4]*D), 0))/D; flyTo(la, lo);
  panel.innerHTML = `${back}<div class="kicker">Frontier briefing</div><h2>${esc(f.t)}</h2><div class="big">${days(f.d)}<small>${esc(f.u)}</small></div><p>${esc(f.s)}</p>
  <ul class="steps" style="--c:var(${LAYERS[f.l].c})">${f.m.map(m => `<li><span class="dot ${m[0] ? "on" : ""}" aria-label="${m[0] ? "done" : "not yet"}"></span><b>${esc(m[1])}</b><span>${esc(m[2])}</span></li>`).join("")}</ul>
  <div class="kicker">Instruments in this network</div><div class="sites">${ss.map(s => `<button data-s="${s[0]}">${esc(s[1])}</button>`).join("")}</div>`;
  history.replaceState(null, "", "#" + id);
}
function showSite(id){
  const s = byId[id]; if (!s) return; sel = {k:"site", v:s}; front = null; flyTo(s[3], s[4]); const fs = F.filter(f => f.sites.includes(id));
  panel.innerHTML = `${back}<div class="kicker">${esc(s[5])}</div><h2>${esc(s[1])}</h2><span class="tag" style="--c:var(${LAYERS[s[2]].c})">${esc(LAYERS[s[2]].n)}</span><p>${esc(s[8])}</p>
  <dl class="facts"><dt>Key figure</dt><dd>${esc(s[7])}</dd><dt>Since</dt><dd>${esc(s[6])}</dd><dt>Coordinates</dt><dd class="mono">${s[3].toFixed(3)}, ${s[4].toFixed(3)}</dd></dl>
  ${fs.length ? `<div class="kicker">Part of</div><div class="fl">${fs.map(fcard).join("")}</div>` : ""}`;
}
function showQuake(q){
  sel = {k:"quake", v:q}; front = null; flyTo(q.lat, q.lon); const u = safeUrl(q.url);
  panel.innerHTML = `${back}<div class="kicker">Earthquake · ${ago(q.time)}</div><h2>${esc(q.place || "Unnamed region")}</h2><div class="big" style="color:var(--quake)">M${q.mag.toFixed(1)}</div>
  <dl class="facts"><dt>Time (UTC)</dt><dd class="mono">${new Date(q.time).toISOString().replace("T"," ").slice(0,19)}</dd><dt>Depth</dt><dd>${q.depth != null ? q.depth.toFixed(1) + " km" : "—"}</dd><dt>Coordinates</dt><dd class="mono">${q.lat.toFixed(3)}, ${q.lon.toFixed(3)}</dd></dl>
  <p class="note">Each step up in magnitude is about 32× more energy released.</p>${u ? `<p><a href="${esc(u)}" rel="noopener">USGS event page →</a></p>` : ""}`;
}
function showLaunch(l){
  sel = l.lat != null ? {k:"launch", v:l} : null; front = null; if (l.lat != null) flyTo(l.lat, l.lon); const img = safeUrl(l.img);
  panel.innerHTML = `${back}<div class="kicker">${esc(l.provider || "Launch")} · ${esc(l.rocket || "")}</div><h2>${esc(l.name)}</h2>
  <div class="big mono" style="color:var(--rocket);font-size:clamp(30px,4vw,44px)" data-cd="${esc(l.net)}">${tminus(new Date(l.net))}</div>
  <span class="tag" style="--c:var(--rocket)">${esc(l.status || "TBD")}</span>${l.orbit ? `<span class="tag" style="--c:var(--space)">${esc(l.orbit)}</span>` : ""}
  ${l.mission ? `<p>${esc(l.mission)}</p>` : ""}
  <dl class="facts"><dt>NET (UTC)</dt><dd class="mono">${esc(new Date(l.net).toISOString().replace("T"," ").slice(0,16))}</dd><dt>Pad</dt><dd>${esc(l.pad || "—")}</dd><dt>Location</dt><dd>${esc(l.loc || "—")}</dd></dl>
  ${img ? `<img src="${esc(img)}" alt="" loading="lazy" style="width:100%;border-radius:10px">` : ""}<p class="note">NET = no earlier than. Launch times move often.</p>`;
}
function showISS(){
  sel = {k:"iss"}; front = null; const [la, lo] = issNow(); flyTo(la, lo); const i = L.iss;
  panel.innerHTML = `${back}<div class="kicker">International Space Station · ${L.issLive ? "live position" : "approximate orbit"}</div><h2>ISS</h2>
  <div class="stats">
   <div class="stat" style="--c:var(--acc)"><b class="mono" id="isslat">${la.toFixed(2)}°</b><span>latitude</span></div>
   <div class="stat" style="--c:var(--acc)"><b class="mono" id="isslon">${lo.toFixed(2)}°</b><span>longitude</span></div>
   <div class="stat"><b>${i && L.issLive ? Math.round(i.alt) + " km" : "~420 km"}</b><span>altitude</span></div>
   <div class="stat"><b>${i && L.issLive ? Math.round(i.vel).toLocaleString("en-US") + " km/h" : "~27,600 km/h"}</b><span>speed</span></div>
  </div>
  <p>${i && L.issLive ? (i.vis === "daylight" ? "Currently in sunlight." : "Currently in Earth's shadow.") + " " : ""}It goes around the Earth about every 92 minutes, which gives the crew around 16 sunrises a day.</p>
  ${L.issLive ? "" : `<p class="note">Live position unavailable, so the track shown is a schematic 51.6° orbit.</p>`}`;
}
panel.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; stopTour();
  if (b.dataset.f) showFront(b.dataset.f); else if (b.dataset.s) showSite(b.dataset.s); else if ("home" in b.dataset){ home(); history.replaceState(null, "", location.pathname); }
  else if (b.dataset.launch) showLaunch(L.launches.filter(l => new Date(l.net) > Date.now())[+b.dataset.launch]); else if (b.dataset.quake) showQuake(L.quakes[+b.dataset.quake]); else if ("iss" in b.dataset) showISS(); });

/* ---------- chips, tour, keys ---------- */
const chips = $("#chips");
function renderChips(){
  const count = k => k === "rocket" ? L.launches.length : k === "quake" ? L.quakes.length : k === "iss" ? "" : S.filter(s => s[2] === k).length;
  chips.innerHTML = Object.entries(LAYERS).map(([k, v]) => `<button class="chip${v.live ? " live" : ""}" aria-pressed="${on.has(k)}" data-l="${k}" style="--c:var(${v.c})"><i></i>${esc(v.n)}${count(k) !== "" ? " · " + count(k) : ""}</button>`).join("");
}
chips.addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; const k = b.dataset.l; on.has(k) ? on.delete(k) : on.add(k); b.setAttribute("aria-pressed", on.has(k)); });
const tb = $("#tour");
function stopTour(){ tourOn = false; tb.setAttribute("aria-pressed", "false"); tb.textContent = "Live tour"; }
function startTour(){ tourOn = true; tourT = 0; tb.setAttribute("aria-pressed", "true"); tb.textContent = "Stop tour"; showFront(F[tourI].id); }
tb.onclick = () => tourOn ? stopTour() : startTour();
document.addEventListener("keydown", e => {
  if (e.target.matches("input,textarea")) { if (e.key === "Escape") closeTerm(); return; }
  if (e.key === "`" || (e.key === "k" && (e.metaKey || e.ctrlKey))){ e.preventDefault(); openTerm(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const n = +e.key; if (n >= 1 && n <= F.length){ stopTour(); showFront(F[n-1].id); }
  else if (e.key === "t") tourOn ? stopTour() : startTour(); else if (e.key === "i"){ stopTour(); showISS(); }
  else if (e.key === "Escape"){ stopTour(); home(); } else if (e.key === "+" || e.key === "=") zoom = Math.min(2.6, zoom*1.2); else if (e.key === "-") zoom = Math.max(.7, zoom/1.2);
});

/* ---------- clocks & readouts (1 Hz) ---------- */
function tick(){
  const t = Date.now(), J = jd(t), sn = sun(t), d = new Date(t);
  const doy = Math.floor((t - Date.UTC(d.getUTCFullYear(), 0, 0))/864e5);
  $("#clock").innerHTML = `<span>UTC<b>${d.toISOString().slice(11,19)}</b></span><span>JD<b>${J.toFixed(5)}</b></span><span>MJD<b>${(J-2400000.5).toFixed(5)}</b></span><span>GMST<b>${hms(sn.gmst)}</b></span><span class="x">Unix<b>${Math.floor(t/1000)}</b></span><span class="x">DOY<b>${doy}</b></span><span class="x">Subsolar<b>${sn.lat.toFixed(1)}°, ${sn.lon.toFixed(1)}°</b></span>`;
  const [ila, ilo] = issNow();
  $("#readout").innerHTML = `<span>${fps} fps · λ ${(((lam+540)%360)-180).toFixed(1)}° φ ${phi.toFixed(1)}°</span><span>ISS <b>${ila.toFixed(1)}°, ${ilo.toFixed(1)}°</b>${L.issLive ? "" : " (approx.)"}</span><span>Quakes 24h <b>${L.quakes.length}</b> · Kp <b>${L.kp.length ? L.kp.at(-1)[1].toFixed(1) : "—"}</b></span>`;
  document.querySelectorAll("[data-cd]").forEach(el => { if (el.dataset.cd) el.textContent = tminus(new Date(el.dataset.cd)); });
  const a = $("#isslat"), b = $("#isslon"); if (a){ a.textContent = ila.toFixed(2) + "°"; b.textContent = ilo.toFixed(2) + "°"; }
}

/* ---------- data loading ---------- */
const getJSON = async (u, ms = 12000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, {signal:c.signal, cache:"no-store"}); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } };
const num = x => { const v = parseFloat(x); return Number.isFinite(v) ? v : null; };
function setQuakes(list){ L.quakes = list.filter(q => q.lat != null && q.mag != null).sort((a, b) => b.mag - a.mag); }
function setKp(rows){ L.kp = rows.filter(r => r[1] != null).sort((a, b) => a[0] - b[0]); }
function setLaunches(list){ L.launches = (list || []).filter(l => l && l.net).sort((a, b) => new Date(a.net) - new Date(b.net)); }

async function loadFeeds(){
  try { L.feeds = await getJSON("data/feeds.json"); } catch { L.feeds = null; }
  const f = L.feeds || {};
  setLaunches(f.launches);
  if (!L.quakes.length && f.quakes) setQuakes(f.quakes);
  if (!L.kp.length && f.kp) setKp(f.kp.map(r => [new Date(r[0]).getTime(), num(r[1])]));
  $("#gen").textContent = f.generated ? `Paper & launch feeds last refreshed ${new Date(f.generated).toUTCString().slice(5,22)} UTC.` : "Paper & launch feeds appear after the first scheduled refresh.";
  renderAll();
}
async function loadQuakes(){
  try { const j = await getJSON("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson");
    setQuakes(j.features.map(x => ({mag:num(x.properties.mag), place:x.properties.place, time:x.properties.time, url:x.properties.url, lon:x.geometry.coordinates[0], lat:x.geometry.coordinates[1], depth:x.geometry.coordinates[2]})));
    renderDesk(); renderChips(); } catch {}
}
async function loadKp(){
  try { const j = await getJSON("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json");
    const rows = j.map(r => Array.isArray(r) ? [r[0], r[1]] : [r.time_tag, r.Kp ?? r.kp ?? r.kp_index]).filter(r => r[0] && r[0] !== "time_tag");
    setKp(rows.map(r => [new Date(String(r[0]).replace(" ", "T") + (String(r[0]).endsWith("Z") ? "" : "Z")).getTime(), num(r[1])]));
    renderDesk(); } catch {}
}
async function loadISS(){
  try { const j = await getJSON("https://api.wheretheiss.at/v1/satellites/25544", 8000);
    L.iss = {lat:j.latitude, lon:j.longitude, alt:j.altitude, vel:j.velocity, vis:j.visibility, t:j.timestamp}; L.issLive = true;
    if (!L.issTrack.length || L.issTrack.at(-1).t - j.timestamp < 1800){
      const ts = Array.from({length:10}, (_, k) => j.timestamp + k*600).join(",");
      const tr = await getJSON("https://api.wheretheiss.at/v1/satellites/25544/positions?timestamps=" + ts, 8000);
      L.issTrack = tr.map(p => ({t:p.timestamp, lat:p.latitude, lon:p.longitude}));
    }
  } catch { if (!L.iss) L.issLive = false; }
}

/* ---------- live desk ---------- */
const kpColor = k => k >= 7 ? "var(--life)" : k >= 5 ? "var(--quake)" : k >= 4 ? "var(--physics)" : "var(--earth)";
const kpLabel = k => k >= 9 ? "G5 extreme storm" : k >= 8 ? "G4 severe storm" : k >= 7 ? "G3 strong storm" : k >= 6 ? "G2 moderate storm" : k >= 5 ? "G1 minor storm" : k >= 4 ? "active" : "quiet";
function renderDesk(){
  const up = L.launches.filter(l => new Date(l.net) > Date.now() - 36e5).slice(0, 8);
  $("#launchlist").innerHTML = up.length ? up.map((l, i) => `<li><button data-li="${i}">${esc(l.name)}</button><span class="tminus" data-cd="${esc(l.net)}">${tminus(new Date(l.net))}</span><small>${esc(l.provider || "")} · ${esc(l.loc || l.pad || "")}<span class="st ${/go/i.test(l.status || "") ? "go" : ""}">${esc(l.status || "TBD")}</span></small></li>`).join("") : `<li class="empty">Launch schedule loads after the first feed refresh.</li>`;
  $("#launchlist").onclick = e => { const b = e.target.closest("[data-li]"); if (b){ stopTour(); showLaunch(up[+b.dataset.li]); stage.scrollIntoView({behavior: reduce ? "auto" : "smooth"}); } };
  const qs = L.quakes.slice(0, 7);
  $("#quakelist").innerHTML = qs.length ? qs.map((q, i) => `<li><span class="mag">${q.mag.toFixed(1)}</span><button data-qi="${i}">${esc(q.place || "Unnamed region")}</button><small>${ago(q.time)} · ${q.depth != null ? q.depth.toFixed(0) + " km deep" : ""}</small></li>`).join("") : `<li class="empty">USGS feed unreachable right now.</li>`;
  $("#quakelist").onclick = e => { const b = e.target.closest("[data-qi]"); if (b){ stopTour(); showQuake(qs[+b.dataset.qi]); stage.scrollIntoView({behavior: reduce ? "auto" : "smooth"}); } };
  const k = L.kp.at(-1);
  $("#kpnow").innerHTML = k ? `<b style="color:${kpColor(k[1])}">${k[1].toFixed(2)}</b><span>${kpLabel(k[1])} · ${ago(k[0])}</span>` : `<span>NOAA feed unreachable right now.</span>`;
  drawKp();
  const neo = (L.feeds && L.feeds.neo) || [];
  $("#neolist").innerHTML = neo.length ? neo.slice(0, 6).map(n => `<li><span>${safeUrl(n.url) ? `<a href="${esc(n.url)}" rel="noopener">${esc(n.name)}</a>` : esc(n.name)}${n.hazard ? `<span class="haz">PHA</span>` : ""}</span><span class="ld">${(+n.ld).toFixed(1)} LD</span><small>~${Math.round(n.dmax)} m wide · ${(+n.kms).toFixed(1)} km/s</small></li>`).join("") : `<li class="empty">Near-Earth object list loads after the first feed refresh.</li>`;
  const ap = L.feeds && L.feeds.apod;
  $("#apod").innerHTML = ap && ap.title ? `<div>${ap.media === "image" && safeUrl(ap.url) ? `<a href="${esc(safeUrl(ap.hdurl) || ap.url)}" rel="noopener"><img src="${esc(ap.url)}" alt="${esc(ap.title)}" loading="lazy"></a>` : ap.media === "video" && /^https:\/\/(www\.)?(youtube\.com|player\.vimeo\.com)\//.test(ap.url || "") ? `<iframe src="${esc(ap.url)}" title="${esc(ap.title)}" loading="lazy" allowfullscreen></iframe>` : ""}</div>
    <div><h3>Astronomy Picture of the Day</h3><div class="kicker">${esc(ap.date)}${ap.copy ? " · © " + esc(ap.copy) : ""}</div><h3 style="margin-top:8px">${esc(ap.title)}</h3><p>${esc((ap.expl || "").slice(0, 520))}${(ap.expl || "").length > 520 ? "…" : ""}</p></div>` : `<h3>Astronomy Picture of the Day</h3><p class="empty">Loads after the first feed refresh.</p>`;
  renderTicker();
}
const kpfig = $("#kpfig"), kpsvg = $("#kpsvg");
function drawKp(){
  const w = kpfig.clientWidth, h = kpfig.clientHeight, rows = L.kp.slice(-56); if (!w || !rows.length){ kpsvg.innerHTML = ""; return; }
  const bw = w/rows.length, y = v => h - 16 - (v/9)*(h - 24);
  kpsvg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  kpsvg.innerHTML = `<line x1="0" x2="${w}" y1="${y(5)}" y2="${y(5)}" stroke="#ff7a45" stroke-dasharray="3 3" opacity=".6"/><text x="${w-2}" y="${y(5)-4}" fill="#ff7a45" font-size="11" text-anchor="end" font-family="JetBrains Mono">storm</text>` +
    rows.map((r, i) => `<rect x="${(i*bw+1).toFixed(1)}" y="${y(r[1]).toFixed(1)}" width="${Math.max(1, bw-2).toFixed(1)}" height="${(h-16-y(r[1])).toFixed(1)}" rx="1.5" fill="${kpColor(r[1]).replace(/var\((--[a-z]+)\)/, (_, v) => css(v))}"><title>${new Date(r[0]).toISOString().slice(0,16).replace("T"," ")} · Kp ${r[1]}</title></rect>`).join("") +
    `<text x="0" y="${h-2}" fill="#8a97ad" font-size="11" font-family="JetBrains Mono">${new Date(rows[0][0]).toISOString().slice(5,10)}</text><text x="${w}" y="${h-2}" fill="#8a97ad" font-size="11" text-anchor="end" font-family="JetBrains Mono">now</text>`;
}
const kpRO = new ResizeObserver(drawKp); kpRO.observe(kpfig);

/* ---------- paper radar ---------- */
const TABS = [
  {k:"neuro", n:"Neuro · arXiv", c:"--life", get:f => f.arxiv?.neuro},
  {k:"olf", n:"Olfaction · PubMed", c:"--life", get:f => f.pubmed},
  {k:"olfx", n:"Smell · arXiv", c:"--life", get:f => f.arxiv?.olfaction},
  {k:"bio", n:"Neuro · bioRxiv", c:"--earth", get:f => f.biorxiv},
  {k:"astro", n:"Astro · arXiv", c:"--space", get:f => f.arxiv?.astro},
  {k:"quant", n:"Quantum · arXiv", c:"--physics", get:f => f.arxiv?.quantum}
];
let tab = "neuro";
function renderPapers(){
  $("#ptabs").innerHTML = TABS.map(t => `<button role="tab" aria-selected="${t.k === tab}" data-t="${t.k}" style="--c:var(${t.c})">${esc(t.n)}</button>`).join("");
  const T = TABS.find(t => t.k === tab), q = $("#pq").value.trim().toLowerCase();
  const items = ((L.feeds && T.get(L.feeds)) || []).filter(p => !q || (p.t + " " + p.a).toLowerCase().includes(q));
  $("#plist").style.setProperty("--c", `var(${T.c})`);
  $("#plist").innerHTML = items.length ? items.map(p => `<li>${safeUrl(p.u) ? `<a href="${esc(p.u)}" rel="noopener">${esc(p.t)}</a>` : `<b>${esc(p.t)}</b>`}<div class="meta"><span class="id">${esc(p.id || p.s)}</span><span>${esc(p.a)}</span><span>${esc(p.d)}</span></div></li>`).join("")
    : `<li class="empty">${L.feeds ? (q ? "No match. grep returned 1." : "Nothing in this feed yet.") : "Paper feeds appear after the first scheduled refresh (GitHub Action)."}</li>`;
}
$("#ptabs").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (b){ tab = b.dataset.t; renderPapers(); } });
$("#pq").addEventListener("input", renderPapers);

/* ---------- briefs & ticker ---------- */
const briefs = $("#briefs"); briefs.innerHTML = F.map(fcard).join("");
briefs.addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (!b) return; stopTour(); showFront(b.dataset.f); stage.scrollIntoView({behavior: reduce ? "auto" : "smooth"}); });
function renderTicker(){
  const live = [];
  const nl = L.launches.find(l => new Date(l.net) > Date.now()); if (nl) live.push(["NEXT", `${nl.name} · ${new Date(nl.net).toISOString().slice(0,16).replace("T"," ")} UTC`]);
  if (L.quakes[0]) live.push(["QUAKE", `M${L.quakes[0].mag.toFixed(1)} · ${L.quakes[0].place || ""}`]);
  const k = L.kp.at(-1); if (k) live.push(["SUN", `Kp ${k[1].toFixed(1)} · ${kpLabel(k[1])}`]);
  const p = L.feeds?.arxiv?.neuro?.[0]; if (p) live.push(["arXiv", p.t]);
  const pm = L.feeds?.pubmed?.[0]; if (pm) live.push(["SMELL", pm.t]);
  const html = [...live, ...MILE].map(t => `<span><b>${esc(t[0])}</b>${esc(t[1])}</span>`).join("");
  $("#tick").innerHTML = html + html;
}
function renderAll(){ renderChips(); renderDesk(); renderPapers(); if (!sel && !front) home(); }

/* ---------- terminal ---------- */
const term = $("#term"), tout = $("#tout"), tin = $("#tin"), hist = []; let hi = 0;
const out = (s, c = "") => { tout.insertAdjacentHTML("beforeend", `<div class="${c}">${s}</div>`); tout.scrollTop = tout.scrollHeight; };
function openTerm(){ term.hidden = false; if (!tout.childElementCount) out(`Science Situation Room v1.0 — type <span class="a">help</span>. Esc to close.`); tin.focus(); }
function closeTerm(){ term.hidden = true; }
$("#termbtn").onclick = openTerm; $("#tclose").onclick = closeTerm; term.addEventListener("click", e => { if (e.target === term) closeTerm(); });
const find = q => { q = q.toLowerCase(); return S.find(s => s[0] === q) || S.find(s => s[1].toLowerCase().includes(q)); };
const CMDS = {
  help: () => `commands:
  ls sites|frontiers|launches|layers   list things
  goto <site>          fly to a facility (try: goto cern)
  frontier <1-${F.length}|id>    open a briefing (smell, fusion, gw…)
  layer <name>         toggle a map layer
  iss                  where is the ISS
  quakes [n]           strongest quakes, last 24 h
  kp                   geomagnetic activity
  launch               next launch + countdown
  papers [tab]         paper radar (${TABS.map(t => t.k).join(", ")})
  time                 every clock we have
  tour | stop          live tour
  whoami | clear | exit
keys: 1-${F.length} frontiers · t tour · i ISS · esc overview · +/- zoom`,
  ls: a => a[0] === "frontiers" ? F.map((f, i) => `${i+1}  ${f.id.padEnd(8)} ${f.t}`).join("\n") : a[0] === "launches" ? (L.launches.slice(0, 10).map(l => `${tminus(new Date(l.net)).padEnd(18)} ${l.name}`).join("\n") || "no launch data") :
        a[0] === "layers" ? Object.entries(LAYERS).map(([k, v]) => `${on.has(k) ? "[x]" : "[ ]"} ${k.padEnd(8)} ${v.n}`).join("\n") : S.map(s => `${s[0].padEnd(10)} ${s[1]}`).join("\n"),
  goto: a => { const s = find(a.join(" ")); if (!s) return ["no such site. try: ls sites", "e"]; showSite(s[0]); closeTerm(); return `→ ${s[1]}`; },
  frontier: a => { const f = F[+a[0]-1] || F.find(x => x.id === a[0]); if (!f) return ["usage: frontier <1-7|id>", "e"]; showFront(f.id); closeTerm(); return `→ ${f.t}`; },
  layer: a => { const k = Object.keys(LAYERS).find(k => k === a[0] || LAYERS[k].n.toLowerCase().startsWith((a[0] || "").toLowerCase())); if (!k) return ["unknown layer. try: ls layers", "e"]; on.has(k) ? on.delete(k) : on.add(k); renderChips(); return `${k}: ${on.has(k) ? "on" : "off"}`; },
  iss: () => { const [a, b] = issNow(); showISS(); return `ISS ${a.toFixed(3)}°, ${b.toFixed(3)}°${L.issLive && L.iss ? ` · ${Math.round(L.iss.alt)} km · ${Math.round(L.iss.vel)} km/h · ${L.iss.vis}` : " (approximate)"}`; },
  quakes: a => L.quakes.slice(0, +a[0] || 5).map(q => `M${q.mag.toFixed(1)}  ${ago(q.time).padEnd(11)} ${q.place}`).join("\n") || "no quake data",
  kp: () => { const k = L.kp.at(-1); return k ? `Kp ${k[1]} (${kpLabel(k[1])}) at ${new Date(k[0]).toISOString().slice(0,16)}Z` : "no space-weather data"; },
  launch: () => { const l = L.launches.find(l => new Date(l.net) > Date.now()); if (!l) return "no upcoming launch data"; showLaunch(l); return `${l.name}\n${tminus(new Date(l.net))} · ${l.provider} · ${l.loc}`; },
  papers: a => { if (a[0] && TABS.some(t => t.k === a[0])) tab = a[0]; renderPapers(); closeTerm(); $("#papers").scrollIntoView(); return "→ paper radar"; },
  time: () => $("#clock").innerText.replace(/\n/g, "  "),
  tour: () => { startTour(); closeTerm(); return "tour started"; }, stop: () => { stopTour(); return "tour stopped"; },
  whoami: () => `matin — instructor @ Istanbul Medipol, olfactory neural interfaces & signal processing.\nhome: https://imatin.dev · lab: https://lab.imatin.dev`,
  sudo: () => ["nice try. this incident has been reported to /dev/null", "e"],
  rm: () => ["rm: refusing to delete the universe", "e"],
  smell: () => "error: no olfactory output device found. (working on it.)",
  clear: () => { tout.innerHTML = ""; return null; }, exit: () => { closeTerm(); return null; }
};
$("#tform").addEventListener("submit", e => { e.preventDefault(); const line = tin.value.trim(); tin.value = ""; if (!line) return;
  hist.push(line); hi = hist.length; out(`<span class="c">$</span> ${esc(line)}`);
  const [cmd, ...args] = line.split(/\s+/), fn = CMDS[cmd.toLowerCase()];
  if (!fn) return out(`zsh: command not found: ${esc(cmd)}. try help`, "e");
  const r = fn(args); if (r == null) return; Array.isArray(r) ? out(esc(r[0]), r[1]) : out(esc(r)); });
tin.addEventListener("keydown", e => { if (e.key === "ArrowUp" && hi > 0){ tin.value = hist[--hi]; e.preventDefault(); } else if (e.key === "ArrowDown"){ hi = Math.min(hist.length, hi+1); tin.value = hist[hi] || ""; } });

/* ---------- boot ---------- */
renderChips(); renderDesk(); renderPapers(); home(); size(); tick();
const h0 = location.hash.slice(1); if (F.some(f => f.id === h0)) showFront(h0);
setInterval(tick, 1000);
requestAnimationFrame(frame);
loadFeeds(); loadQuakes(); loadKp(); loadISS();
setInterval(loadISS, 5000); setInterval(loadQuakes, 5*60e3); setInterval(loadKp, 15*60e3); setInterval(loadFeeds, 30*60e3);
setInterval(() => { if (!sel && !front && !tourOn) home(); }, 60e3);
console.log("%c🛰 Science Situation Room — press ` for the terminal", "color:#ffe9a8;font:600 13px monospace");
}
