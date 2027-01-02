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
  rocket:{n:"Launches",c:"--rocket",live:1}, quake:{n:"Quakes 24h",c:"--quake",live:1}, aurora:{n:"Aurora",c:"--aurora",live:1}, iss:{n:"ISS",c:"--acc",live:1}, moon:{n:"Moon",c:"--acc",live:1}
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
const L = { feeds:null, quakes:[], kp:[], launches:[], iss:null, issTrack:[], issLive:false, aurora:[], auroraT:null, xray:null, wind:null, mag:null, news:[], apod:null };

/* ---------- astro helpers ---------- */
const jd = t => t / 864e5 + 2440587.5;
function sun(t){ // subsolar point, ~0.1° accuracy
  const n = jd(t) - 2451545, Lm = (280.460 + 0.9856474*n) % 360, g = (357.528 + 0.9856003*n) * D;
  const lam = (Lm + 1.915*Math.sin(g) + 0.020*Math.sin(2*g)) * D, eps = (23.439 - 4e-7*n) * D;
  const ra = Math.atan2(Math.cos(eps)*Math.sin(lam), Math.cos(lam)), dec = Math.asin(Math.sin(eps)*Math.sin(lam));
  const gmst = ((18.697374558 + 24.06570982441908*n) % 24 + 24) % 24;
  const lon = wrap(ra/D - gmst*15);
  return {lat: dec/D, lon, gmst, lamEcl: lam/D};
}
function moon(t){ // low-precision lunar position (~0.3°), Astronomical Almanac
  const T = (jd(t) - 2451545)/36525, Sn = x => Math.sin(x*D);
  const lm = 218.32 + 481267.881*T + 6.29*Sn(134.9+477198.85*T) - 1.27*Sn(259.2-413335.38*T) + 0.66*Sn(235.7+890534.23*T) + 0.21*Sn(269.9+954397.70*T) - 0.19*Sn(357.5+35999.05*T) - 0.11*Sn(186.6+966404.05*T);
  const bm = 5.13*Sn(93.3+483202.03*T) + 0.28*Sn(228.2+960400.87*T) - 0.28*Sn(318.3+6003.18*T) - 0.17*Sn(217.6-407332.20*T);
  const eps = 23.439*D, l = lm*D, b = bm*D;
  const ra = Math.atan2(Math.sin(l)*Math.cos(eps) - Math.tan(b)*Math.sin(eps), Math.cos(l));
  const dec = Math.asin(Math.sin(b)*Math.cos(eps) + Math.cos(b)*Math.sin(eps)*Math.sin(l));
  const s = sun(t), elong = (((lm - s.lamEcl) % 360) + 360) % 360;
  return {lat: dec/D, lon: wrap(ra/D - s.gmst*15), elong, k: (1 - Math.cos(elong*D))/2};
}
function nextPhase(target){ // first time after now the Moon's elongation crosses target (0 new, 180 full)
  let prev = null;
  for (let h = 0; h < 24*31; h += 1){ const t = Date.now() + h*36e5, d = ((moon(t).elong - target + 540) % 360) - 180; if (prev !== null && prev < 0 && d >= 0) return t; prev = d; }
  return null;
}
const phaseName = e => { const p = e/360; return p < .034 ? "New moon" : p < .216 ? "Waxing crescent" : p < .284 ? "First quarter" : p < .466 ? "Waxing gibbous" : p < .534 ? "Full moon" : p < .716 ? "Waning gibbous" : p < .784 ? "Last quarter" : p < .966 ? "Waning crescent" : "New moon"; };
function moonSVG(m, sz = 120){
  const r = sz/2 - 4, c = sz/2, rx = (r*Math.abs(1 - 2*m.k)).toFixed(2), wax = m.elong < 180;
  const d = wax ? `M${c} ${c-r}A${r} ${r} 0 0 1 ${c} ${c+r}A${rx} ${r} 0 0 ${m.k < .5 ? 0 : 1} ${c} ${c-r}` : `M${c} ${c-r}A${r} ${r} 0 0 0 ${c} ${c+r}A${rx} ${r} 0 0 ${m.k < .5 ? 1 : 0} ${c} ${c-r}`;
  return `<svg viewBox="0 0 ${sz} ${sz}" role="img" aria-label="Moon, ${Math.round(m.k*100)}% illuminated"><defs><radialGradient id="mg${sz}" cx="42%" cy="38%"><stop offset="0" stop-color="#fffbea"/><stop offset="1" stop-color="#bfb89f"/></radialGradient></defs><circle cx="${c}" cy="${c}" r="${r}" fill="#182033"/><path d="${d}" fill="url(#mg${sz})"/><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="rgba(255,233,168,.3)"/></svg>`;
}
const utc = t => t ? new Date(t).toUTCString().slice(5, 22).replace(/ (\d{4}) /, " $1, ") + " UTC" : "—";
const utcShort = t => t ? new Date(t).toUTCString().slice(5, 11) + ", " + new Date(t).toISOString().slice(11, 16) : "—";
const hms = h => { const s = Math.floor(h*3600); return [s/3600|0, (s%3600)/60|0, s%60].map(x => String(x).padStart(2,"0")).join(":"); };
function tminus(t){
  let s = Math.round((t - Date.now())/1000); const sign = s >= 0 ? "T−" : "T+"; s = Math.abs(s);
  const d = s/86400|0, h = (s%86400)/3600|0, m = (s%3600)/60|0, x = s%60;
  return sign + (d ? d + "d " : "") + [h,m,x].map(v => String(v).padStart(2,"0")).join(":");
}
const ago = t => { const m = Math.round((Date.now()-t)/6e4); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 2880 ? Math.round(m/60) + " h ago" : Math.round(m/1440) + " d ago"; };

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
const STARS = Array.from({length: 420}, (_, i) => { const f = x => x - Math.floor(x); return [f(Math.sin(i*12.9898)*43758.5453), f(Math.sin(i*78.233)*12543.17), f(Math.sin(i*3.71)*9876.5)]; });
const cache = {}; const col = k => cache[k] || (cache[k] = css(LAYERS[k].c));
let last = performance.now(), fc = 0, ft = 0, fps = 0;

function frame(now){
  const dt = Math.min(50, now - last); last = now; fc++; ft += dt; if (ft > 1000){ fps = fc; fc = 0; ft = 0; }
  if (tl !== null){ const d = ((tl - lam + 540) % 360) - 180; lam += d*0.08; phi += (tp - phi)*0.08; if (Math.abs(d) < .05 && Math.abs(tp-phi) < .05) tl = null; }
  else if (!drag && !reduce) lam += dt*0.004;
  if (tourOn){ tourT += dt; if (tourT > 7000){ tourT = 0; tourI = (tourI+1) % F.length; showFront(F[tourI].id); } }
  R = Math.min(W, H)*0.42*zoom; ctx.clearRect(0, 0, W, H);
  for (let i = 0; i < STARS.length; i++){ const st = STARS[i], x = ((((st[0]*1000 - lam*1.4) % 1000) + 1000) % 1000)/1000*W, y = st[1]*H;
    ctx.fillStyle = `rgba(220,230,255,${(.18 + .55*st[2]*(reduce ? 1 : .65 + .35*Math.sin(now/900*(.4+st[2]) + i))).toFixed(2)})`; const z = st[2] > .92 ? 1.7 : 1; ctx.fillRect(x, y, z, z); }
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
  // atmosphere rim
  const rim = ctx.createRadialGradient(W/2, H/2, R*.9, W/2, H/2, R*1.04); rim.addColorStop(0, "rgba(120,170,255,0)"); rim.addColorStop(.7, "rgba(120,170,255,.22)"); rim.addColorStop(1, "rgba(120,170,255,0)");
  ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(W/2, H/2, R*1.04, 0, 7); ctx.fill();
  // instrument ring: longitude ticks that turn with the globe
  { const rr = R*1.1, acc = css("--acc"); ctx.save(); ctx.translate(W/2, H/2); ctx.strokeStyle = "rgba(143,184,255,.28)"; ctx.lineWidth = 1;
    ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.arc(0, 0, R*1.17, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = "500 10px 'Geist Mono', ui-monospace, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let d = 0; d < 360; d += 5){ const a = (d - lam)*D - Math.PI/2, big = d % 30 === 0, l = big ? 9 : 4;
      ctx.strokeStyle = big ? "rgba(255,233,168,.55)" : "rgba(143,184,255,.3)"; ctx.beginPath(); ctx.moveTo(Math.cos(a)*rr, Math.sin(a)*rr); ctx.lineTo(Math.cos(a)*(rr+l), Math.sin(a)*(rr+l)); ctx.stroke();
      if (big && R > 170){ ctx.fillStyle = "rgba(200,212,232,.55)"; const lab = String(((d+180)%360)-180); ctx.fillText(lab, Math.cos(a)*(rr+20), Math.sin(a)*(rr+20)); } }
    ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(0, -rr+2); ctx.lineTo(-5, -rr-8); ctx.lineTo(5, -rr-8); ctx.closePath(); ctx.fill();
    ctx.restore(); ctx.textAlign = "start"; ctx.textBaseline = "alphabetic"; }
  // aurora oval (NOAA OVATION nowcast)
  if (on.has("aurora")) for (const a of L.aurora){ const p = proj(a[0], a[1], 1.012); if (p[2] <= 0) continue;
    ctx.fillStyle = `rgba(93,255,168,${Math.min(.85, a[2]/45).toFixed(2)})`; const s = ds*1.9; ctx.fillRect(p[0]-s/2, p[1]-s/2, s, s); }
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
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.stroke();
    if (!reduce && Date.now() - q.time < 6*36e5){ const k = ((now + q.time) % 2400)/2400; ctx.globalAlpha = (1-k)*.8; ctx.beginPath(); ctx.arc(p[0], p[1], r + k*18, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1; pts.push([p[0], p[1], "quake", q]); }
  // sites
  for (const s of S){ if (!on.has(s[2])) continue; const p = proj(s[3], s[4]); if (p[2] <= .02) continue;
    const c = col(s[2]), dim = hot && !hot.has(s[0]); ctx.globalAlpha = dim ? .3 : 1; ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(p[0], p[1], s[0] === "medipol" ? 4.6 : 3.6, 0, 7); ctx.fill();
    if (!dim && !reduce){ ctx.strokeStyle = c; ctx.globalAlpha = 1 - pulse; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p[0], p[1], 4 + pulse*12, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1; pts.push([p[0], p[1], "site", s]); }
  // upcoming launches
  if (on.has("rocket")) for (const l of L.launches){ if (l.lat == null) continue; const p = proj(l.lat, l.lon); if (p[2] <= .02) continue;
    const tt = new Date(l.net) - Date.now();
    if (tt > -36e5 && tt < 48*36e5){ const g = ctx.createLinearGradient(p[0], p[1], p[0], p[1]-46); g.addColorStop(0, "rgba(126,240,255,.8)"); g.addColorStop(1, "rgba(126,240,255,0)");
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p[0], p[1]-6); ctx.lineTo(p[0], p[1]-46); ctx.stroke();
      ctx.fillStyle = col("rocket"); ctx.font = "600 10px 'Geist Mono', ui-monospace, monospace"; ctx.fillText(tminus(new Date(l.net)).replace(/:\d\d$/, ""), p[0]+6, p[1]-38); }
    ctx.fillStyle = col("rocket"); ctx.globalAlpha = hot ? .3 : 1; ctx.beginPath(); ctx.moveTo(p[0], p[1]-7); ctx.lineTo(p[0]+4.5, p[1]+3); ctx.lineTo(p[0]-4.5, p[1]+3); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; pts.push([p[0], p[1], "launch", l]); }
  // Moon sub-point
  if (on.has("moon")){ const mo = moon(Date.now()), p = proj(mo.lat, mo.lon); if (p[2] > 0){
    ctx.fillStyle = "#1a2234"; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.fill();
    ctx.fillStyle = "#efe8cf"; ctx.beginPath(); ctx.arc(p[0], p[1], 7, -Math.PI/2, Math.PI/2, mo.elong >= 180); ctx.ellipse(p[0], p[1], 7*Math.abs(1-2*mo.k), 7, 0, Math.PI/2, -Math.PI/2, (mo.k < .5) === (mo.elong < 180)); ctx.fill();
    ctx.strokeStyle = "rgba(255,233,168,.45)"; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.stroke();
    ctx.fillStyle = "rgba(239,232,207,.9)"; ctx.font = "600 11px 'Geist Mono', ui-monospace, monospace"; ctx.fillText("Moon", p[0]+11, p[1]+4); pts.push([p[0], p[1], "moon", null]); } }
  // ISS
  if (on.has("iss")) drawISS(now);
  // reticle
  const tgt = selTarget();
  if (tgt){ const p = proj(tgt[0], tgt[1], tgt[2] || 1); if (p[2] > 0){ const r = 13; ctx.strokeStyle = css("--acc"); ctx.lineWidth = 1.5;
    for (const [a, b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ ctx.beginPath(); ctx.moveTo(p[0]+a*r, p[1]+b*(r-6)); ctx.lineTo(p[0]+a*r, p[1]+b*r); ctx.lineTo(p[0]+a*(r-6), p[1]+b*r); ctx.stroke(); }
    const lab = `${Math.abs(tgt[0]).toFixed(2)}°${tgt[0] < 0 ? "S" : "N"} ${Math.abs(tgt[1]).toFixed(2)}°${tgt[1] < 0 ? "W" : "E"}`; ctx.font = "600 11px 'Geist Mono', ui-monospace, monospace";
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
  ctx.font = "600 11px 'Geist Mono', ui-monospace, monospace"; const il = L.issLive ? "ISS" : "ISS (approx.)", iw = ctx.measureText(il).width;
  ctx.fillText(il, h[0]+8+iw > W-6 ? h[0]-8-iw : h[0]+8, h[1]-6);
  pts.push([h[0], h[1], "iss", null]);
}
function selTarget(){
  if (!sel) return null;
  if (sel.k === "site") return [sel.v[3], sel.v[4]];
  if (sel.k === "quake" || sel.k === "launch") return [sel.v.lat, sel.v.lon];
  if (sel.k === "moon"){ const m = moon(Date.now()); return [m.lat, m.lon]; }
  if (sel.k === "iss"){ const [a, b] = issNow(); return [a, b, 1.07]; }
}

/* ---------- interaction ---------- */
const ptrs = new Map(); let pinch0 = 0, zoom0 = 1;
const setZoom = z => { zoom = Math.max(.7, Math.min(3.2, z)); };
stage.addEventListener("pointerdown", e => {
  if (e.target.closest("button,a")) return; // let the HUD buttons receive their own clicks
  ptrs.set(e.pointerId, [e.clientX, e.clientY]); stage.setPointerCapture(e.pointerId);
  if (ptrs.size === 2){ const [p, q] = [...ptrs.values()]; pinch0 = Math.hypot(p[0]-q[0], p[1]-q[1]); zoom0 = zoom; drag = false; moved = 99; return; }
  drag = true; moved = 0; sx = e.clientX; sy = e.clientY; tl = null;
});
stage.addEventListener("pointermove", e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2){ const [p, q] = [...ptrs.values()]; if (pinch0) setZoom(zoom0*Math.hypot(p[0]-q[0], p[1]-q[1])/pinch0); return; }
  if (!drag) return; const dx = e.clientX-sx, dy = e.clientY-sy; moved += Math.abs(dx)+Math.abs(dy); sx = e.clientX; sy = e.clientY;
  lam -= dx*90/R; phi = Math.max(-80, Math.min(80, phi + dy*90/R));
});
const endPtr = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; };
stage.addEventListener("pointercancel", e => { endPtr(e); drag = false; });
stage.addEventListener("pointerup", e => {
  const was = ptrs.has(e.pointerId); endPtr(e); if (!was) return; if (ptrs.size) return; drag = false; if (moved > 6) return;
  const r = stage.getBoundingClientRect(), x = e.clientX-r.left, y = e.clientY-r.top;
  let best = null, bd = 22; for (const p of pts){ const d = Math.hypot(p[0]-x, p[1]-y); if (d < bd){ bd = d; best = p; } }
  if (!best) return; stopTour();
  if (best[2] === "site") showSite(best[3][0]); else if (best[2] === "quake") showQuake(best[3]); else if (best[2] === "launch") showLaunch(best[3]); else if (best[2] === "moon") showMoon(); else showISS();
});
stage.addEventListener("wheel", e => { e.preventDefault(); setZoom(zoom*Math.exp(-e.deltaY*(e.ctrlKey ? .01 : .0015))); }, {passive:false});
stage.addEventListener("dblclick", e => { if (!e.target.closest("button")) setZoom(zoom < 1.6 ? 2 : 1); });
$("#zin").onclick = () => setZoom(zoom*1.3);
$("#zout").onclick = () => setZoom(zoom/1.3);
$("#zreset").onclick = () => { setZoom(1); phi = 25; };

/* ---------- panel ---------- */
const panel = $("#panel");
const fcard = f => { const done = f.m.filter(m => m[0]).length; return `<button class="fcard" style="--c:var(${LAYERS[f.l].c})" data-f="${f.id}"><h3>${esc(f.t)}</h3><span class="n">${days(f.d)}</span><p>${esc(f.u)}</p><span class="prog" style="--p:${(done/f.m.length*100).toFixed(0)}%"><i></i>${done}/${f.m.length} milestones</span></button>`; };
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
   <div class="stat" style="--c:var(--acc)"><b>${(L.feeds?.crew || []).length || "—"}</b><span>humans in space</span></div>
   <button class="stat" style="--c:#efe8cf;text-align:left" data-moon><b>${Math.round(moon(Date.now()).k*100)}%</b><span>${phaseName(moon(Date.now()).elong).toLowerCase()}</span></button>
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
function moonBlock(){
  const m = moon(Date.now());
  return `${moonSVG(m)}<div><div class="kicker">The Moon · ${(m.elong/360*29.53).toFixed(1)} days old</div><h3>${phaseName(m.elong)}</h3>
  <dl class="facts"><dt>Illuminated</dt><dd>${(m.k*100).toFixed(1)}%</dd><dt>Next full</dt><dd>≈ ${utcShort(nextPhase(180))} UTC</dd><dt>Next new</dt><dd>≈ ${utcShort(nextPhase(0))} UTC</dd><dt>Overhead at</dt><dd class="mono">${m.lat.toFixed(1)}°, ${m.lon.toFixed(1)}°</dd></dl></div>`;
}
function showMoon(){
  sel = {k:"moon"}; front = null; const m = moon(Date.now()); flyTo(m.lat, m.lon);
  panel.innerHTML = `${back}<div class="mooncard" style="margin-top:6px">${moonBlock()}</div><p class="note">The marker on the globe is the sub-lunar point: the place where the Moon is straight overhead right now.</p>`;
}
panel.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; stopTour();
  if (b.dataset.f) showFront(b.dataset.f); else if (b.dataset.s) showSite(b.dataset.s); else if ("home" in b.dataset){ home(); history.replaceState(null, "", location.pathname); }
  else if (b.dataset.launch) showLaunch(L.launches.filter(l => new Date(l.net) > Date.now())[+b.dataset.launch]); else if (b.dataset.quake) showQuake(L.quakes[+b.dataset.quake]); else if ("iss" in b.dataset) showISS(); else if ("moon" in b.dataset) showMoon(); });

/* ---------- chips, tour, keys ---------- */
const chips = $("#chips");
function renderChips(){
  const count = k => k === "rocket" ? L.launches.length : k === "quake" ? L.quakes.length : (k === "iss" || k === "aurora" || k === "moon") ? "" : S.filter(s => s[2] === k).length;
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
  else if (e.key === "Escape"){ stopTour(); home(); } else if (e.key === "+" || e.key === "=") setZoom(zoom*1.3); else if (e.key === "-") setZoom(zoom/1.3); else if (e.key === "0") setZoom(1);
});

/* ---------- clocks & readouts (1 Hz) ---------- */
function ribbon(){
  const nl = L.launches.filter(l => new Date(l.net) > Date.now()), wk = nl.filter(l => new Date(l.net) - Date.now() < 7*864e5).length;
  const k = L.kp.at(-1), mo = moon(Date.now()), cr = (L.feeds?.crew || []).length, big = L.quakes[0];
  const cell = (v, lab, c) => `<div style="--c:${c}"><b>${v}</b><span>${lab}</span></div>`;
  const papers = Object.values(L.feeds?.arxiv || {}).flat().length + (L.feeds?.pubmed || []).length + (L.feeds?.biorxiv || []).length;
  $("#ribbon").innerHTML =
    cell(L.quakes.length || "—", "quakes ≥M2.5 · 24h", "var(--quake)") +
    cell(big ? "M" + big.mag.toFixed(1) : "—", "strongest", "var(--quake)") +
    cell(wk || "—", "launches this week", "var(--rocket)") +
    cell(cr || "—", "humans in orbit", "var(--acc)") +
    cell(L.xray ? flareClass(L.xray.flux) : "—", "X-ray flare level", L.xray ? flareCol(L.xray.flux) : "var(--dim)") +
    cell(L.wind ? Math.round(L.wind.speed) : "—", "km/s solar wind", "var(--space)") +
    cell(k ? k[1].toFixed(1) : "—", "Kp index", k ? kpColor(k[1]) : "var(--dim)") +
    cell(Math.round(mo.k*100) + "%", phaseName(mo.elong).toLowerCase(), "#efe8cf") +
    cell(papers || "—", "fresh papers tracked", "var(--life)");
}
function tick(){
  const t = Date.now(), J = jd(t), sn = sun(t), d = new Date(t);
  const doy = Math.floor((t - Date.UTC(d.getUTCFullYear(), 0, 0))/864e5);
  $("#clock").innerHTML = `<span>UTC<b>${d.toISOString().slice(11,19)}</b></span><span>JD<b>${J.toFixed(5)}</b></span><span>MJD<b>${(J-2400000.5).toFixed(5)}</b></span><span>GMST<b>${hms(sn.gmst)}</b></span><span class="x">Unix<b>${Math.floor(t/1000)}</b></span><span class="x">DOY<b>${doy}</b></span><span class="x">Subsolar<b>${sn.lat.toFixed(1)}°, ${sn.lon.toFixed(1)}°</b></span>`;
  const [ila, ilo] = issNow();
  $("#readout").innerHTML = `<span>${fps} fps · λ ${(((lam+540)%360)-180).toFixed(1)}° φ ${phi.toFixed(1)}°</span><span>ISS <b>${ila.toFixed(1)}°, ${ilo.toFixed(1)}°</b>${L.issLive ? "" : " (approx.)"}</span><span>Quakes 24h <b>${L.quakes.length}</b> · Kp <b>${L.kp.length ? L.kp.at(-1)[1].toFixed(1) : "—"}</b></span>`;
  document.querySelectorAll("[data-cd]").forEach(el => { if (!el.dataset.cd) return; const dt = new Date(el.dataset.cd) - t; el.textContent = tminus(new Date(el.dataset.cd)); el.classList.toggle("soon", dt > 0 && dt < 36e5); });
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
  loadApod();
  $("#gen").textContent = f.generated ? `Paper & launch feeds last refreshed ${new Date(f.generated).toUTCString().slice(5,22)} UTC.` : "Paper & launch feeds appear after the first scheduled refresh.";
  renderAll();
}
async function loadQuakes(){
  try { const j = await getJSON("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson");
    setQuakes(j.features.map(x => ({mag:num(x.properties.mag), place:x.properties.place, time:x.properties.time, url:x.properties.url, lon:x.geometry.coordinates[0], lat:x.geometry.coordinates[1], depth:x.geometry.coordinates[2]})));
    renderQuakes(); renderTicker(); renderChips(); } catch {}
}
async function loadKp(){
  try { const j = await getJSON("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json");
    const rows = j.map(r => Array.isArray(r) ? [r[0], r[1]] : [r.time_tag, r.Kp ?? r.kp ?? r.kp_index]).filter(r => r[0] && r[0] !== "time_tag");
    setKp(rows.map(r => [new Date(String(r[0]).replace(" ", "T") + (String(r[0]).endsWith("Z") ? "" : "Z")).getTime(), num(r[1])]));
    renderSun(); } catch {}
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

const rowsOf = j => Array.isArray(j) && Array.isArray(j[0]) ? j.slice(1).map(r => Object.fromEntries(j[0].map((h, i) => [h, r[i]]))) : (Array.isArray(j) ? j : []);
const lastWith = (rows, k) => { for (let i = rows.length-1; i >= 0; i--) if (num(rows[i][k]) != null) return rows[i]; return null; };
async function loadAurora(){
  try { const j = await getJSON("https://services.swpc.noaa.gov/json/ovation_aurora_latest.json", 25000);
    L.aurora = (j.coordinates || []).filter(c => c[2] >= 5 && c[0] % 2 === 0 && c[1] % 2 === 0).map(c => [c[1], c[0] > 180 ? c[0] - 360 : c[0], c[2]]);
    L.auroraT = j["Forecast Time"] || null; } catch {}
}
async function loadSpaceWeather(){
  try { const j = await getJSON("https://services.swpc.noaa.gov/json/goes/primary/xrays-6-hour.json");
    const r = j.filter(x => x.energy === "0.1-0.8nm" && x.flux > 0); if (r.length) L.xray = {flux: r.at(-1).flux, peak: Math.max(...r.map(x => x.flux)), t: r.at(-1).time_tag}; } catch {}
  try { const p = lastWith(rowsOf(await getJSON("https://services.swpc.noaa.gov/products/solar-wind/plasma-2-hour.json")), "speed"); if (p) L.wind = {speed: num(p.speed), density: num(p.density), t: p.time_tag}; } catch {}
  try { const m = lastWith(rowsOf(await getJSON("https://services.swpc.noaa.gov/products/solar-wind/mag-2-hour.json")), "bz_gsm"); if (m) L.mag = {bz: num(m.bz_gsm), bt: num(m.bt), t: m.time_tag}; } catch {}
  renderSun();
}
async function loadNews(){
  try { const j = await getJSON("https://api.spaceflightnewsapi.net/v4/articles/?limit=12&ordering=-published_at");
    L.news = (j.results || []).map(a => ({t: a.title, u: a.url, site: a.news_site, d: a.published_at})); renderNews(); renderTicker(); } catch {}
}
async function loadApod(){
  if (L.feeds?.apod?.title) return;
  try { const r = await getJSON("https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY&thumbs=true");
    L.apod = {title: r.title, date: r.date, expl: r.explanation, url: r.url, hdurl: r.hdurl, media: r.media_type, thumb: r.thumbnail_url, copy: (r.copyright || "").trim()}; } catch {}
  renderApod();
}

/* ---------- live desk ---------- */
const kpColor = k => k >= 7 ? "var(--life)" : k >= 5 ? "var(--quake)" : k >= 4 ? "var(--physics)" : "var(--earth)";
const kpLabel = k => k >= 9 ? "G5 extreme storm" : k >= 8 ? "G4 severe storm" : k >= 7 ? "G3 strong storm" : k >= 6 ? "G2 moderate storm" : k >= 5 ? "G1 minor storm" : k >= 4 ? "unsettled" : "quiet";
const flareClass = f => { if (!(f > 0)) return "—"; const c = f < 1e-7 ? ["A",1e-8] : f < 1e-6 ? ["B",1e-7] : f < 1e-5 ? ["C",1e-6] : f < 1e-4 ? ["M",1e-5] : ["X",1e-4]; return c[0] + (f/c[1]).toFixed(1); };
const flareCol = f => !(f > 0) ? "var(--dim)" : f >= 1e-4 ? "var(--life)" : f >= 1e-5 ? "var(--quake)" : f >= 1e-6 ? "var(--physics)" : "var(--earth)";
let upcoming = [], quakeTop = [];
function renderLaunches(){
  upcoming = L.launches.filter(l => new Date(l.net) > Date.now() - 36e5).slice(0, 8);
  const n = upcoming[0], st = l => `<span class="st ${/go/i.test(l.status || "") ? "go" : ""}">${esc(l.status || "TBD")}</span>`;
  $("#nextup").innerHTML = n ? `<div class="nextup"><span class="k">NEXT UP · ${esc(n.provider || "")}</span><span class="cd" data-cd="${esc(n.net)}">${tminus(new Date(n.net))}</span>
    <button data-li="0" style="all:unset;cursor:pointer"><b>${esc(n.name)}</b></button><small>${esc(n.rocket || "")} · ${esc(n.loc || n.pad || "")} ${st(n)}</small></div>` : "";
  $("#launchlist").innerHTML = upcoming.length > 1 ? upcoming.slice(1).map((l, i) => `<li><button data-li="${i+1}">${esc(l.name)}</button><span class="tminus" data-cd="${esc(l.net)}">${tminus(new Date(l.net))}</span><small>${esc(l.provider || "")} · ${esc(l.loc || l.pad || "")} ${st(l)}</small></li>`).join("")
    : n ? "" : `<li class="empty">Launch schedule loads after the next feed refresh.</li>`;
}
function renderQuakes(){
  quakeTop = L.quakes.slice(0, 6);
  $("#quakelist").innerHTML = quakeTop.length ? quakeTop.map((q, i) => `<li><span class="mag">${q.mag.toFixed(1)}</span><button data-qi="${i}">${esc(q.place || "Unnamed region")}</button><small>${ago(q.time)}${q.depth != null ? " · " + q.depth.toFixed(0) + " km deep" : ""}</small><span class="bar" style="width:${Math.max(6, Math.min(100, (q.mag-2.5)/5*100)).toFixed(0)}%"></span></li>`).join("")
    : `<li class="empty">USGS feed unreachable right now.</li>`;
}
function renderSun(){
  const x = L.xray, w = L.wind, m = L.mag, k = L.kp.at(-1);
  const tile = (v, label, c, pct) => `<div class="sw"><b style="color:${c}">${v}</b><span>${label}</span>${pct != null ? `<span class="m"><i style="width:${Math.max(3, Math.min(100, pct)).toFixed(0)}%;background:${c}"></i></span>` : ""}</div>`;
  $("#sw").innerHTML =
    tile(x ? flareClass(x.flux) : "—", x ? `X-ray flare level · 6 h peak ${flareClass(x.peak)}` : "GOES X-ray feed offline", flareCol(x?.flux), x ? (Math.log10(x.flux) + 8)/4.5*100 : null) +
    tile(w ? Math.round(w.speed) + " km/s" : "—", w ? `solar wind · ${(+w.density).toFixed(1)} protons/cm³` : "solar wind feed offline", w && w.speed > 600 ? "var(--quake)" : w && w.speed > 450 ? "var(--physics)" : "var(--space)", w ? (w.speed - 250)/650*100 : null) +
    tile(m ? (m.bz > 0 ? "+" : "") + (+m.bz).toFixed(1) + " nT" : "—", m ? (m.bz <= -5 ? "Bz southward · aurora-friendly" : m.bz < 0 ? "Bz slightly southward" : "Bz northward · quiet") : "magnetometer feed offline", m && m.bz <= -5 ? "var(--aurora)" : "var(--ink)", m ? 50 - m.bz/20*50 : null) +
    tile(k ? k[1].toFixed(2) : "—", k ? "Kp · " + kpLabel(k[1]) : "Kp feed offline", k ? kpColor(k[1]) : "var(--dim)", k ? k[1]/9*100 : null);
  $("#kpnow").innerHTML = k ? `<span class="kicker">updated ${ago(k[0])}</span>` : "";
  drawKp();
}
function renderCrew(){
  const c = L.feeds?.crew || [];
  $("#crew").innerHTML = c.length ? `<div class="crewn"><b>${c.length}</b><span>people off-planet right now</span></div>
    <ul class="crew">${c.map(p => `<li><i>${esc((p.name || "?").split(" ").map(w => w[0]).slice(0, 2).join(""))}</i><span>${esc(p.name)}</span><em>${esc(p.agency || "")}</em></li>`).join("")}</ul>`
    : `<p class="empty">The crew list loads after the next feed refresh.</p>`;
}
function renderNeo(){
  const neo = (L.feeds && L.feeds.neo) || [];
  $("#neolist").innerHTML = neo.length ? neo.slice(0, 6).map(n => `<li><span>${safeUrl(n.url) ? `<a href="${esc(n.url)}" rel="noopener">${esc(n.name)}</a>` : esc(n.name)}${n.hazard ? `<span class="haz">PHA</span>` : ""}</span><span class="ld">${(+n.ld).toFixed(1)} LD</span><small>~${Math.round(n.dmax)} m wide · ${(+n.kms).toFixed(1)} km/s</small></li>`).join("") : `<li class="empty">The asteroid list loads after the next feed refresh.</li>`;
}
function renderNews(){
  const nw = (L.news.length ? L.news : (L.feeds?.news || [])).slice(0, 8);
  $("#newslist").innerHTML = nw.length ? nw.map(n => `<li>${safeUrl(n.u) ? `<a href="${esc(n.u)}" rel="noopener">${esc(n.t)}</a>` : esc(n.t)}<small>${esc(n.site || "")}${n.d ? " · " + ago(new Date(n.d).getTime()) : ""}</small></li>`).join("") : `<li class="empty">Headlines unavailable right now.</li>`;
}
function renderApod(){
  const ap = (L.feeds?.apod?.title ? L.feeds.apod : null) || L.apod;
  if (!ap){ $("#apod").innerHTML = `<div class="chead"><h3>Astronomy Picture of the Day</h3></div><p class="empty">NASA's APOD service isn't answering right now.</p>`; return; }
  const img = ap.media === "image" ? safeUrl(ap.url) : safeUrl(ap.thumb), link = safeUrl(ap.hdurl) || safeUrl(ap.url) || "https://apod.nasa.gov/";
  $("#apod").innerHTML = `<div class="chead"><h3>Picture of the Day</h3><span class="pill">NASA APOD · ${esc(ap.date)}</span></div>
    ${img ? `<a href="${esc(link)}" rel="noopener"><img src="${esc(img)}" alt="${esc(ap.title)}" loading="lazy"></a>` : ap.media === "video" ? `<a href="${esc(link)}" rel="noopener">Watch today's video →</a>` : ""}
    <h4>${esc(ap.title)}</h4><p>${esc((ap.expl || "").slice(0, 300))}${(ap.expl || "").length > 300 ? "…" : ""}</p>${ap.copy ? `<p class="note">© ${esc(ap.copy)}</p>` : ""}`;
}
function renderMoon(){ $("#moon").innerHTML = moonBlock(); }
function renderDesk(){ renderLaunches(); renderQuakes(); renderSun(); renderCrew(); renderNeo(); renderNews(); renderApod(); renderMoon(); renderTicker(); }
$(".launchcard").addEventListener("click", e => { const b = e.target.closest("[data-li]"); if (b){ stopTour(); showLaunch(upcoming[+b.dataset.li]); $("#globe").scrollIntoView(); } });
$("#quakelist").addEventListener("click", e => { const b = e.target.closest("[data-qi]"); if (b){ stopTour(); showQuake(quakeTop[+b.dataset.qi]); $("#globe").scrollIntoView(); } });

/* ---------- the Sun, imaged by NASA SDO ---------- */
const SDO = [["0193","193 Å","corona and hot flare plasma, about 1.2 million K","#e8a54b"],["0171","171 Å","quiet corona and magnetic loops, about 600,000 K","#f2c14e"],["0304","304 Å","chromosphere and filaments, about 50,000 K","#ff6a3d"],["0131","131 Å","flaring regions, about 10 million K","#40c9c9"],["HMIIC","Visible","the photosphere and its sunspots","#f5b041"]];
let sdo = 0;
function renderSDO(){
  const [code, name, what, colr] = SDO[sdo], url = `https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_${code}.jpg?h=${Math.floor(Date.now()/9e5)}`;
  $("#sun").style.setProperty("--sdo", colr);
  $("#sdotabs").innerHTML = SDO.map((x, i) => `<button role="tab" aria-selected="${i === sdo}" data-w="${i}">${x[1]}</button>`).join("");
  $("#sdoimg").src = url; $("#sdocap").textContent = `SDO ${code === "HMIIC" ? "HMI" : "AIA"} ${name}: ${what}. Refreshes about every 15 minutes.`;
}
$("#sdotabs").addEventListener("click", e => { const b = e.target.closest("[data-w]"); if (b){ sdo = +b.dataset.w; renderSDO(); } });
$("#sdoimg").addEventListener("error", () => { $("#sdoimg").classList.add("off"); $("#sdocap").textContent = "SDO imagery is unavailable right now."; });
$("#sdoimg").addEventListener("load", () => $("#sdoimg").classList.remove("off"));

const kpfig = $("#kpfig"), kpsvg = $("#kpsvg");
function drawKp(){
  const w = kpfig.clientWidth, h = kpfig.clientHeight, rows = L.kp.slice(-56); if (!w || !rows.length){ kpsvg.innerHTML = ""; return; }
  const bw = w/rows.length, y = v => h - 16 - (v/9)*(h - 24);
  kpsvg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  kpsvg.innerHTML = `<line x1="0" x2="${w}" y1="${y(5)}" y2="${y(5)}" stroke="#ff7a45" stroke-dasharray="3 3" opacity=".6"/><text x="${w-2}" y="${y(5)-4}" fill="#ff7a45" font-size="11" text-anchor="end" font-family="Geist Mono, monospace">storm</text>` +
    rows.map((r, i) => `<rect x="${(i*bw+1).toFixed(1)}" y="${y(r[1]).toFixed(1)}" width="${Math.max(1, bw-2).toFixed(1)}" height="${(h-16-y(r[1])).toFixed(1)}" rx="1.5" fill="${kpColor(r[1]).replace(/var\((--[a-z]+)\)/, (_, v) => css(v))}"><title>${new Date(r[0]).toISOString().slice(0,16).replace("T"," ")} · Kp ${r[1]}</title></rect>`).join("") +
    `<text x="0" y="${h-2}" fill="#8a97ad" font-size="11" font-family="Geist Mono, monospace">${new Date(rows[0][0]).toISOString().slice(5,10)}</text><text x="${w}" y="${h-2}" fill="#8a97ad" font-size="11" text-anchor="end" font-family="Geist Mono, monospace">now</text>`;
}
const kpRO = new ResizeObserver(drawKp); kpRO.observe(kpfig);

/* ---------- paper radar ---------- */
const TABS = [
  {k:"neuro", n:"Neuro · arXiv", c:"--life", get:f => f.arxiv?.neuro},
  {k:"olf", n:"Olfaction · PubMed", c:"--life", get:f => f.pubmed},
  {k:"olfx", n:"Smell · preprints", c:"--life", get:f => f.arxiv?.olfaction},
  {k:"bio", n:"Neuro · bioRxiv", c:"--earth", get:f => f.biorxiv},
  {k:"astro", n:"Astro · arXiv", c:"--space", get:f => f.arxiv?.astro},
  {k:"quant", n:"Quantum · arXiv", c:"--physics", get:f => f.arxiv?.quantum}
];
let tab = "neuro";
function renderPapers(){
  $("#ptabs").innerHTML = TABS.map(t => `<button role="tab" aria-selected="${t.k === tab}" data-t="${t.k}" style="--c:var(${t.c})">${esc(t.n)}</button>`).join("");
  const T = TABS.find(t => t.k === tab), q = $("#pq").value.trim().toLowerCase();
  const items = ((L.feeds && T.get(L.feeds)) || []).filter(p => !q || (p.t + " " + p.a).toLowerCase().includes(q));
  $("#plist").style.setProperty("--c", `var(${T.c})`); renderRadar(items, T);
  $("#plist").innerHTML = items.length ? items.map(p => `<li>${safeUrl(p.u) ? `<a href="${esc(p.u)}" rel="noopener">${esc(p.t)}</a>` : `<b>${esc(p.t)}</b>`}<div class="meta"><span class="id">${esc(p.id || p.s)}</span><span>${esc(p.a)}</span><span>${esc(p.d)}</span></div></li>`).join("")
    : `<li class="empty">${L.feeds ? (q ? "No match. grep returned 1." : "Nothing in this feed yet.") : "Paper feeds appear after the first scheduled refresh (GitHub Action)."}</li>`;
}
const pdate = d => { let t = Date.parse(d); if (!isNaN(t)) return t; const m = String(d || "").match(/(\d{4})\s+([A-Za-z]{3})(?:\s+(\d{1,2}))?/); return m ? Date.parse(`${m[2]} ${m[3] || 15}, ${m[1]}`) : NaN; };
const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0)/4294967296; };
function renderRadar(items, T){
  const svg = $("#radar"), now = Date.now(), maxd = 14; // radius ∝ √age so recent papers spread out
  $(".radar").style.setProperty("--c", `var(${T.c})`);
  let g = `<g fill="none" stroke="rgba(143,184,255,.22)"><circle r="100"/><line x1="-104" x2="104"/><line y1="-104" y2="104"/></g>`;
  g += [[1,"1d"],[3.5,"3.5d"],[7,"7d"],[14,"14d"]].map(([d, t]) => `<circle r="${(10 + 90*Math.sqrt(d/maxd)).toFixed(1)}" fill="none" stroke="rgba(143,184,255,.14)" stroke-dasharray="1 3"/><text x="3" y="${-(10 + 90*Math.sqrt(d/maxd)) + 8}" fill="#8a97ad" font-size="6.5" font-family="Geist Mono, monospace">${t}</text>`).join("");
  g += items.map((p, i) => { const age = (now - pdate(p.d))/864e5, j = hash(p.t + "r"), a = hash(p.t)*Math.PI*2;
    const r = isNaN(age) ? 96 : 10 + 90*Math.sqrt(Math.max(0, Math.min(1, (Math.max(0, age) + j*.95)/maxd)));
    return `<circle class="blip" data-pi="${i}" cx="${(Math.cos(a)*r).toFixed(1)}" cy="${(Math.sin(a)*r).toFixed(1)}" r="3.2" fill="${css(T.c)}" opacity="${(1 - r/140).toFixed(2)}"><title>${esc(p.t)}</title></circle>`; }).join("");
  g += `<circle r="3" fill="${css("--acc")}"/>`;
  svg.innerHTML = g;
  const fresh = items.filter(p => (now - pdate(p.d))/864e5 < 2).length;
  $("#radarcap").textContent = `${items.length} contacts · ${fresh} in the last 48 h · centre = now, edge = ${maxd} days`;
  svg.onclick = e => { const b = e.target.closest("[data-pi]"); if (!b) return; const p = items[+b.dataset.pi]; if (safeUrl(p.u)) window.open(p.u, "_blank", "noopener"); };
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
  (L.news.length ? L.news : (L.feeds?.news || [])).slice(0, 4).forEach(n => live.push([n.site || "NEWS", n.t]));
  if (L.xray) live.push(["FLARE", `X-ray level ${flareClass(L.xray.flux)}`]);
  const mo = moon(Date.now()); live.push(["MOON", `${phaseName(mo.elong)} · ${Math.round(mo.k*100)}% lit`]);
  const html = [...live, ...MILE].map(t => `<span><b>${esc(t[0])}</b>${esc(t[1])}</span>`).join("");
  $("#tick").innerHTML = html + html;
}
function renderAll(){ ribbon(); renderChips(); renderDesk(); renderPapers(); if (!sel && !front) home(); }

/* ---------- cursor glow on cards ---------- */
document.addEventListener("pointermove", e => { const c = e.target.closest?.(".card,.fcard,.plist li"); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px"); }, {passive:true});

/* ---------- accent themes (terminal: theme amber|green|ice|default) ---------- */
const setAccent = a => { if (a && a !== "default") document.documentElement.dataset.accent = a; else delete document.documentElement.dataset.accent; for (const k in cache) delete cache[k]; try { localStorage.setItem("accent", a || "default"); } catch {} };
try { const a = localStorage.getItem("accent"); if (a && a !== "default") setAccent(a); } catch {}

/* ---------- terminal ---------- */
const term = $("#term"), tout = $("#tout"), tin = $("#tin"), hist = []; let hi = 0;
const out = (s, c = "") => { tout.insertAdjacentHTML("beforeend", `<div class="${c}">${s}</div>`); tout.scrollTop = tout.scrollHeight; };
function openTerm(){ term.hidden = false; if (!tout.childElementCount) out(`Science Situation Room v3 — type <span class="a">help</span>. Esc to close.`); tin.focus(); }
function closeTerm(){ term.hidden = true; }
$("#termbtn").onclick = openTerm; $("#tclose").onclick = closeTerm; term.addEventListener("click", e => { if (e.target === term) closeTerm(); });
const find = q => { q = q.toLowerCase(); return S.find(s => s[0] === q) || S.find(s => s[1].toLowerCase().includes(q)); };
const CMDS = {
  help: () => `commands:
  ls sites|frontiers|launches|layers   list things
  goto <site>          fly to a facility (try: goto cern)
  frontier <1-${F.length}|id>    open a briefing (smell, fusion, gw…)
  layer <name>         toggle a map layer
  iss | moon | sun     where things are, what the Sun is doing
  crew | news          who's in space, latest headlines
  aurora               toggle the aurora oval
  quakes [n]           strongest quakes, last 24 h
  kp                   geomagnetic activity
  launch               next launch + countdown
  papers [tab]         paper radar (${TABS.map(t => t.k).join(", ")})
  time                 every clock we have
  tour | stop          live tour
  neofetch | date | theme amber|green|ice
  whoami | clear | exit                (Tab completes)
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
  sun: () => `flare level ${L.xray ? flareClass(L.xray.flux) + " (6 h peak " + flareClass(L.xray.peak) + ")" : "n/a"}\nsolar wind ${L.wind ? Math.round(L.wind.speed) + " km/s, " + L.wind.density + " p/cm³" : "n/a"}\nBz ${L.mag ? L.mag.bz + " nT" : "n/a"}  ·  Kp ${L.kp.length ? L.kp.at(-1)[1] : "n/a"}`,
  moon: () => { const m = moon(Date.now()); showMoon(); return `${phaseName(m.elong)} · ${(m.k*100).toFixed(1)}% lit · ${(m.elong/360*29.53).toFixed(1)} d old\nnext full ${utc(nextPhase(180))}\noverhead at ${m.lat.toFixed(2)}°, ${m.lon.toFixed(2)}°`; },
  crew: () => (L.feeds?.crew || []).map(c => `${(c.agency || "").padEnd(10)} ${c.name}`).join("\n") || "no crew data yet",
  aurora: () => { on.has("aurora") ? on.delete("aurora") : on.add("aurora"); renderChips(); return `aurora layer ${on.has("aurora") ? "on" : "off"} · ${L.aurora.length} grid cells ≥5%${L.auroraT ? " · forecast for " + L.auroraT : ""}`; },
  news: a => (L.news.length ? L.news : (L.feeds?.news || [])).slice(0, +a[0] || 6).map(n => `• ${n.t}  [${n.site}]`).join("\n") || "no headlines",
  theme: a => { const t = (a[0] || "").toLowerCase(); if (!["amber","green","ice","default"].includes(t)) return ["usage: theme amber|green|ice|default", "e"]; setAccent(t); renderAll(); return `phosphor set to ${t}`; },
  date: () => new Date().toString(),
  neofetch: () => { const mo = moon(Date.now()), k = L.kp.at(-1);
    const art = ["      .-~~~-.     ", "    .' .:::. '.   ", "   / .:::::::. \\  ", "  | :::::::::::: | ", "  | '::::::::::' | ", "   \\  ':::::'  /  ", "    '.  ~~~  .'   ", "      '-...-'     "];
    const info = ["matin@situation", "---------------", "OS: Earth (rev. 4.54 Gyr)", "Host: situation.imatin.dev", `Uptime: ${days("1958-03-29")} days of CO₂ data`, `Orbit: ISS ${L.issLive ? "tracked" : "approx."} · crew ${(L.feeds?.crew || []).length}`, `Sun: Kp ${k ? k[1] : "?"} · flare ${L.xray ? flareClass(L.xray.flux) : "?"}`, `Moon: ${phaseName(mo.elong)} ${Math.round(mo.k*100)}%`];
    return art.map((l, i) => l + "  " + (info[i] || "")).join("\n"); },
  zoom: a => { setZoom(+a[0] || 1); return "zoom " + zoom.toFixed(2); },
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
tin.addEventListener("keydown", e => { if (e.key !== "Tab") return; e.preventDefault();
  const parts = tin.value.split(/\s+/), last = (parts.at(-1) || "").toLowerCase();
  const pool = parts.length === 1 ? Object.keys(CMDS) : parts[0] === "goto" ? S.map(x => x[0]) : parts[0] === "frontier" ? F.map(f => f.id) : parts[0] === "layer" ? Object.keys(LAYERS) : parts[0] === "papers" ? TABS.map(t => t.k) : parts[0] === "theme" ? ["amber","green","ice","default"] : [];
  const hits = pool.filter(x => x.startsWith(last)); if (hits.length === 1){ parts[parts.length-1] = hits[0]; tin.value = parts.join(" ") + " "; } else if (hits.length > 1) out(esc(hits.join("  ")), "c"); });
tin.addEventListener("keydown", e => { if (e.key === "ArrowUp" && hi > 0){ tin.value = hist[--hi]; e.preventDefault(); } else if (e.key === "ArrowDown"){ hi = Math.min(hist.length, hi+1); tin.value = hist[hi] || ""; } });

/* ---------- scroll experience ---------- */
// 1) altitude rail: page progress mapped from the ground to the Moon (log scale), with section ticks
const SECS = [["globe","GLOBE"],["live","LIVE DESK"],["sun","THE SUN"],["papers","PAPER RADAR"],["frontiers","FRONTIERS"]];
const ORBIT = [[0,"surface"],[100,"Kármán line"],[420,"ISS / LEO"],[2000,"LEO ceiling"],[20200,"GPS / MEO"],[35786,"GEO"],[384400,"the Moon"]];
const altAt = p => p <= 0 ? 0 : Math.round(Math.pow(10, p*Math.log10(384401)) - 1);
function layoutRail(){
  const H = document.documentElement.scrollHeight - innerHeight;
  $("#rticks").innerHTML = SECS.map(([id, n]) => { const el = document.getElementById(id); if (!el) return ""; const p = Math.min(1, Math.max(0, (el.getBoundingClientRect().top + scrollY - 60)/H));
    return `<a href="#${id}" data-warp style="top:${(p*100).toFixed(1)}%" aria-label="${n}"><span>${n} </span>—</a>`; }).join("");
}
function onScroll(){
  const H = document.documentElement.scrollHeight - innerHeight, p = H > 0 ? Math.min(1, scrollY/H) : 0;
  document.documentElement.style.setProperty("--sp", (p*100).toFixed(2) + "%");
  $("#rfill").style.setProperty("--p", (p*100).toFixed(2) + "%");
  const a = altAt(p), zone = [...ORBIT].reverse().find(o => a >= o[0]);
  $("#ralt").innerHTML = `ALT <b>${a.toLocaleString("en-US")} km</b><br>${zone ? zone[1] : ""}`;
  let cur = SECS[0][0]; for (const [id] of SECS){ const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < innerHeight*.45) cur = id; }
  document.querySelectorAll("#rticks a").forEach(x => x.classList.toggle("on", x.getAttribute("href") === "#" + cur));
}
addEventListener("scroll", onScroll, {passive:true});
const railRO = new ResizeObserver(() => { layoutRail(); onScroll(); }); railRO.observe(document.body);

// 2) warp jump: section links fire a hyperspace streak burst, then land on the section
const warp = $("#warp"), wctx = warp.getContext("2d");
function warpTo(id){
  const el = document.getElementById(id); if (!el) return;
  if (reduce){ el.scrollIntoView(); return; }
  const dp = Math.min(devicePixelRatio || 1, 2); warp.width = innerWidth*dp; warp.height = innerHeight*dp; wctx.setTransform(dp,0,0,dp,0,0);
  const cx = innerWidth/2, cy = innerHeight/2, N = 220, st = Array.from({length:N}, () => [Math.random()*Math.PI*2, Math.random()*.25, .4 + Math.random()]);
  const t0 = performance.now(), dur = 720; let jumped = false;
  const acc = css("--acc");
  (function f(now){
    const k = Math.min(1, (now - t0)/dur), e = k < .5 ? k*2 : (1-k)*2;
    warp.style.opacity = e.toFixed(2); wctx.clearRect(0, 0, innerWidth, innerHeight);
    wctx.fillStyle = `rgba(4,7,14,${(e*.85).toFixed(2)})`; wctx.fillRect(0, 0, innerWidth, innerHeight);
    for (const [a, r0, v] of st){ const r1 = (r0 + k*v*1.6)*Math.hypot(cx, cy), r2 = r1*(1 - .25*e*v);
      wctx.strokeStyle = Math.random() < .15 ? acc : "rgba(200,220,255,.75)"; wctx.lineWidth = 1 + v;
      wctx.beginPath(); wctx.moveTo(cx + Math.cos(a)*r2, cy + Math.sin(a)*r2); wctx.lineTo(cx + Math.cos(a)*r1, cy + Math.sin(a)*r1); wctx.stroke(); }
    if (k > .5 && !jumped){ jumped = true; document.documentElement.style.scrollBehavior = "auto"; el.scrollIntoView(); document.documentElement.style.scrollBehavior = ""; }
    if (k < 1) requestAnimationFrame(f); else { warp.style.opacity = 0; wctx.clearRect(0, 0, innerWidth, innerHeight); }
  })(t0);
}
document.addEventListener("click", e => { const a = e.target.closest(".secnav a, #rticks a"); if (!a) return; const id = a.getAttribute("href").slice(1); e.preventDefault(); warpTo(id); });

// 3) reveals: cards rise out of the dark with a stagger; section titles decode like a terminal
const revealIO = new IntersectionObserver(es => { for (const en of es) if (en.isIntersecting){ en.target.classList.add("in"); revealIO.unobserve(en.target); } }, {rootMargin:"0px 0px -8% 0px"});
function armReveals(root = document){
  root.querySelectorAll(".desk > .card, .desk > .stack, .fcard, .plist li, .radar").forEach((el, i) => { if (el.classList.contains("reveal")) return; el.classList.add("reveal"); el.style.setProperty("--d", (i % 4)*70 + "ms"); revealIO.observe(el); });
}
const GLYPHS = "!<>-_\\/[]{}=+*^?#01";
const scrambleIO = new IntersectionObserver(es => { for (const en of es) if (en.isIntersecting){ scrambleIO.unobserve(en.target); if (reduce) continue;
  const el = en.target, txt = el.textContent; let f = 0; const total = 26;
  const iv = setInterval(() => { f++; el.textContent = [...txt].map((ch, i) => ch === " " || i < (f/total)*txt.length ? ch : GLYPHS[(Math.random()*GLYPHS.length)|0]).join(""); if (f >= total){ clearInterval(iv); el.textContent = txt; } }, 28); } }, {threshold:.6});
document.querySelectorAll(".band h2").forEach(h => scrambleIO.observe(h));
const revealMO = new MutationObserver(() => armReveals()); revealMO.observe(document.querySelector(".desk").parentNode.parentNode, {childList:true, subtree:true});

/* ---------- boot ---------- */
(function boot(){
  let seen = false; try { seen = sessionStorage.getItem("booted") === "1"; sessionStorage.setItem("booted", "1"); } catch {}
  if (seen || reduce) return;
  const el = $("#boot"), log = $("#bootlog"); el.hidden = false;
  const lines = [], put = h => { lines.push(h); log.innerHTML = lines.join("\n"); };
  const done = () => { if (el.classList.contains("out")) return; el.classList.add("out"); setTimeout(() => el.hidden = true, 550); };
  addEventListener("keydown", done, {once:true}); el.addEventListener("click", done);
  put(`<span class="hl">SCIENCE SITUATION ROOM</span> v3 · situation.imatin.dev`);
  put(`<span class="wait">${new Date().toISOString()} · JD ${jd(Date.now()).toFixed(4)}</span>`);
  put(`[ <span class="ok">ok</span> ] land mask ........ ${land.length} cells`);
  put(`[ <span class="ok">ok</span> ] facilities ....... ${S.length} · frontiers ${F.length}`);
  put(`[ <span class="ok">ok</span> ] ephemeris ........ sun ${sun(Date.now()).lat.toFixed(1)}° · moon ${Math.round(moon(Date.now()).k*100)}%`);
  const checks = [["USGS seismic", () => L.quakes.length], ["NOAA SWPC", () => L.kp.length || L.xray], ["OVATION aurora", () => L.aurora.length], ["ISS telemetry", () => L.issLive], ["feed snapshot", () => L.feeds?.generated], ["spaceflight news", () => L.news.length]];
  const base = lines.length; checks.forEach(([n]) => put(`[ <span class="wait">..</span> ] ${n.padEnd(17, ".")} linking`));
  const t0 = Date.now(), iv = setInterval(() => {
    checks.forEach(([n, f], i) => { lines[base+i] = f() ? `[ <span class="ok">ok</span> ] ${n.padEnd(17, ".")} online` : Date.now()-t0 > 2200 ? `[<span class="bad">warn</span>] ${n.padEnd(17, ".")} no signal, using fallback` : lines[base+i]; });
    log.innerHTML = lines.join("\n");
    if (checks.every(([, f]) => f()) || Date.now()-t0 > 2600){ clearInterval(iv); log.innerHTML += `\n\n<span class="hl">&gt; monitoring the situation_</span>`; setTimeout(done, 650); }
  }, 120);
})();
renderChips(); renderDesk(); renderPapers(); home(); size(); tick(); ribbon(); armReveals(); layoutRail(); onScroll();
const h0 = location.hash.slice(1); if (F.some(f => f.id === h0)) showFront(h0);
setInterval(tick, 1000); setInterval(ribbon, 5000);
requestAnimationFrame(frame);
renderSDO(); loadFeeds(); loadQuakes(); loadKp(); loadISS(); loadAurora(); loadSpaceWeather(); loadNews();
setInterval(loadISS, 5000); setInterval(loadQuakes, 5*60e3); setInterval(loadKp, 15*60e3); setInterval(loadFeeds, 30*60e3);
setInterval(() => { if (!sel && !front && !tourOn) home(); renderMoon(); }, 60e3);
setInterval(loadAurora, 15*60e3); setInterval(loadSpaceWeather, 5*60e3); setInterval(loadNews, 15*60e3); setInterval(renderSDO, 15*60e3);
console.log("%c🛰 Science Situation Room — press ` for the terminal", "color:#ffe9a8;font:600 13px monospace");
}
