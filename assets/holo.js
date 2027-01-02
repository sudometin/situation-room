// HOLO//GLASS runtime: WebGL thin-film light field + foil sheen and tilt that follow the cursor.
// Drop <canvas id="holo-bg"></canvas> in the body (or let this create it). Elements with .h-foil get sheen, .h-tilt get tilt.
(() => {
  if (window.__holo) return; window.__holo = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cv = document.getElementById('holo-bg');
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'holo-bg'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv); }
  const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false, alpha: false });
  let mx = .5, my = .5, tmx = .5, tmy = .5;
  addEventListener('pointermove', (e) => { tmx = e.clientX / innerWidth; tmy = 1 - e.clientY / innerHeight; }, { passive: true });
  if (gl) {
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;uniform vec2 r;uniform float t;uniform vec2 m;uniform float s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 film(float x){return .55+.45*cos(6.2831*(x+vec3(0.,.33,.67)));}
void main(){vec2 p=(gl_FragCoord.xy-.5*r)/r.y;vec2 mm=(m-.5)*vec2(r.x/r.y,1.);
float q=fbm(p*1.3+vec2(t*.018,-t*.013)+s*.0004);float w=fbm(p*2.1+q*2.2-vec2(t*.03,0.));
float d=length(p-mm);float ribbon=smoothstep(.56,.86,w)*(.45+.9*exp(-d*d*2.2));
vec3 c=film(w*1.7+q+t*.015)*ribbon*.15;
c+=vec3(.55,.75,1.)*exp(-d*d*9.)*.06;
c*=1.-smoothstep(.55,1.25,length(p*vec2(.8,1.)));
c+=(h(gl_FragCoord.xy+fract(t))-.5)*.018;
gl_FragColor=vec4(max(c,0.),1.);}`;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'), uM = gl.getUniformLocation(pr, 'm'), uS = gl.getUniformLocation(pr, 's');
    const Q = .5; // render at half resolution: it is soft light, nobody can tell
    const size = () => { cv.width = Math.max(1, innerWidth * Q); cv.height = Math.max(1, innerHeight * Q); gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener('resize', size);
    let last = 0; const t0 = performance.now();
    const frame = (now) => {
      if (!document.hidden && now - last > 33) { last = now; mx += (tmx - mx) * .05; my += (tmy - my) * .05;
        gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, reduce ? 12 : (now - t0) / 1000); gl.uniform2f(uM, mx, my); gl.uniform1f(uS, scrollY); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      if (!reduce) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame); if (reduce) addEventListener('resize', () => requestAnimationFrame(frame));
  }
  // foil sheen + tilt
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (fine && !reduce) document.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('.h-foil,.h-tilt'); if (!el) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%'); el.style.setProperty('--mxn', x.toFixed(3));
    if (el.classList.contains('h-tilt')) { el.style.setProperty('--rx', ((.5 - y) * 3).toFixed(2) + 'deg'); el.style.setProperty('--ry', ((x - .5) * 4).toFixed(2) + 'deg'); }
  }, { passive: true });
  document.addEventListener('pointerout', (e) => { const el = e.target.closest?.('.h-tilt'); if (el && !el.contains(e.relatedTarget)) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); } });
})();

// ---------- cipher layer: decrypting headings, link flicker, selection decoder, Cipher Desk dial ----------
(() => {
  if (window.__holoCipher) return; window.__holoCipher = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const G = '01<>/\\[]{}=+*#$%&ABCDEF∆λΣΞΨΩ';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // headings no longer scramble: they rise into place (fade, lift, blur to sharp). Pure CSS transition, no text rewriting.
  function scrambleNode(el) { if (reduce || el.dataset.hcBusy) return; el.dataset.hcBusy = 1; el.classList.add('h-rev'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in'))); }
  window.holoScramble = scrambleNode;
  // headings decrypt the first time they enter view (pages that already scramble mark theirs data-scr)
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { threshold: .25, rootMargin: '0px 0px -8% 0px' });
  const arm = () => document.querySelectorAll('main h1:not([data-scr]):not([data-hc]), main h2:not([data-scr]):not([data-hc]), h2.mh-title:not([data-scr]):not([data-hc])').forEach((h) => { h.dataset.hc = 1; if (reduce || h.closest('[data-no-hc]') || h.getBoundingClientRect().top < innerHeight) return; h.classList.add('h-rev'); io.observe(h); });
  arm(); new MutationObserver(arm).observe(document.body, { childList: true, subtree: true });
  // nav links flicker-decrypt on hover

  const enc = new TextEncoder();
  const hex = (s) => [...enc.encode(s)].map((b) => b.toString(16).padStart(2, '0')).join(' ');
  const b64 = (s) => { try { return btoa(String.fromCharCode(...enc.encode(s))); } catch { return '—'; } };
  const bin = (s) => [...enc.encode(s)].map((b) => b.toString(2).padStart(8, '0')).join(' ');
  const rot = (s, n) => s.replace(/[a-z]/gi, (c) => { const a = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - a + n + 26) % 26 + a); });
  const sha = async (s) => { try { const d = await crypto.subtle.digest('SHA-256', enc.encode(s)); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join(''); } catch { return 'needs https'; } };


  // Cipher Desk: a two-ring Caesar dial that turns with scroll; click opens a live encoder
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const dial = document.createElement('button'); dial.type = 'button'; dial.className = 'hc-dial'; dial.setAttribute('aria-label', 'Open the Cipher Desk'); dial.dataset.label = 'cipher desk';
  const ring = (r, cls) => `<g class="${cls}">${[...A].map((c, i) => { const a = i / 26 * Math.PI * 2 - Math.PI / 2; return `<text x="${(50 + Math.cos(a) * r).toFixed(2)}" y="${(50 + Math.sin(a) * r).toFixed(2)}" transform="rotate(${(i / 26 * 360).toFixed(1)} ${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)})">${c}</text>`; }).join('')}</g>`;
  dial.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="hcg" x1="0" x2="1"><stop offset="0" stop-color="#DDF5FF"/><stop offset=".5" stop-color="#C9C0F5"/><stop offset="1" stop-color="#F2C6DC"/></linearGradient></defs><g id="hc-out">${ring(41, 'out')}</g>${ring(29, 'in')}<path class="mark" d="M50 3 L50 14"/><circle class="mark" cx="50" cy="50" r="18"/><text x="50" y="50" id="hc-n" style="font:600 10px var(--h-mono);fill:#EDEDF2;text-anchor:middle;dominant-baseline:central">0</text></svg>`;
  document.body.appendChild(dial);
  const desk = document.createElement('div'); desk.className = 'hc-desk h-glass'; desk.hidden = true; desk.setAttribute('role', 'dialog'); desk.setAttribute('aria-label', 'Cipher Desk');
  desk.innerHTML = `<h4><b>CIPHER DESK</b><span id="hc-k">ROT-0</span></h4><textarea id="hc-in" spellcheck="false" aria-label="Text to encode">hello from the other side of the glass</textarea>
  <div class="row"><button type="button" data-d="-1" aria-label="Shift left">−</button><button type="button" data-d="1" aria-label="Shift right">+</button><span style="color:var(--h-dim)">scroll or click to turn the wheel</span></div>
  <dl><dt>ROT-n</dt><dd class="hk" id="hc-rot"></dd><dt>HEX</dt><dd id="hc-hex"></dd><dt>BASE64</dt><dd id="hc-b64"></dd><dt>BINARY</dt><dd id="hc-bin"></dd><dt>SHA-256</dt><dd id="hc-sha"></dd></dl>`;
  document.body.appendChild(desk);
  let shift = 0, manual = 0;
  const upd = async () => {
    const n = ((shift % 26) + 26) % 26, s = desk.querySelector('#hc-in').value;
    document.getElementById('hc-out').setAttribute('transform', `rotate(${(-n / 26 * 360).toFixed(1)} 50 50)`);
    document.getElementById('hc-n').textContent = n; desk.querySelector('#hc-k').textContent = `ROT-${n}`;
    if (desk.hidden) return;
    desk.querySelector('#hc-rot').textContent = rot(s, n); desk.querySelector('#hc-hex').textContent = hex(s).slice(0, 180); desk.querySelector('#hc-b64').textContent = b64(s);
    desk.querySelector('#hc-bin').textContent = bin(s).slice(0, 107) + (s.length > 12 ? '…' : ''); desk.querySelector('#hc-sha').textContent = await sha(s);
  };
  addEventListener('scroll', () => { dial.classList.toggle('on', scrollY > innerHeight * .4 || !desk.hidden); const n = Math.floor(scrollY / 140) + manual; if (n !== shift) { shift = n; upd(); } }, { passive: true });
  dial.addEventListener('click', () => { desk.hidden = !desk.hidden; dial.classList.add('on'); upd(); if (!desk.hidden) desk.querySelector('#hc-in').focus(); });
  desk.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { manual += +b.dataset.d; shift += +b.dataset.d; upd(); } });
  desk.querySelector('#hc-in').addEventListener('input', upd);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !desk.hidden) { desk.hidden = true; } });
  upd();
})();

// ================= MH//OS v6 · shared footer: network switcher + dot-matrix wordmark =================
(() => {
  const foot = document.querySelector('[data-mh-foot]'); if (!foot || foot.dataset.built) return; foot.dataset.built = 1;
  const site = foot.dataset.mhFoot || 'home';
  const SITES = [
    ['home', 'https://imatin.dev', 'imatin.dev', 'home · neural interfaces & ml'],
    ['lab', 'https://lab.imatin.dev', 'lab.imatin.dev', 'notebook · notes & instruments'],
    ['situation', 'https://situation.imatin.dev', 'situation.imatin.dev', 'mission control for science'],
  ];
  const extra = foot.innerHTML.trim();
  foot.classList.add('mh-foot'); foot.setAttribute('data-no-hc', ''); foot.innerHTML = '';
  const net = document.createElement('nav'); net.className = 'mh-net'; net.setAttribute('aria-label', 'MH//OS network');
  SITES.forEach(([k, href, name, desc], i) => { const a = document.createElement('a'); a.href = href; if (k === site) a.setAttribute('aria-current', 'page');
    a.innerHTML = `<small>0${i + 1} · node</small><b></b><span></span>`; a.querySelector('b').textContent = name; a.querySelector('span').textContent = desc; net.appendChild(a); });
  const word = document.createElement('canvas'); word.className = 'mh-word'; word.setAttribute('role', 'img');
  const WORD = foot.dataset.word || ({ home: 'IMATIN', lab: 'MH//LAB', situation: 'SITUATION' })[site] || 'MH//OS';
  word.setAttribute('aria-label', WORD);
  const meta = document.createElement('div'); meta.className = 'mh-meta';
  meta.innerHTML = `<span>© ${new Date().getFullYear()} Matin Hassanloo</span><span>MH//OS v6 · one design language, three nodes</span><span><a href="https://github.com/sudometin">github</a> · <a href="mailto:hi@imatin.dev">hi@imatin.dev</a></span>`;
  foot.append(net, word, meta);
  if (extra) { const x = document.createElement('div'); x.className = 'mh-extra'; x.innerHTML = extra; foot.appendChild(x); }

  // dot matrix: sample the word from an offscreen canvas, draw each lit cell as a dot that shies from the cursor
  const ctx = word.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLO = [[190, 236, 255], [206, 196, 246], [242, 198, 220], [244, 226, 188]];
  let pts = [], W = 0, H = 0, DPR = 1, mx = -1e4, my = -1e4, vis = false, raf = 0;
  const build = () => {
    DPR = Math.min(devicePixelRatio || 1, 2); W = word.clientWidth; H = word.clientHeight; if (!W || !H) return;
    word.width = W * DPR; word.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const o = document.createElement('canvas'), gap = W < 600 ? 5 : 7; o.width = Math.ceil(W / gap); o.height = Math.ceil(H / gap);
    const g = o.getContext('2d'); let fs = o.height * .95; g.font = `700 ${fs}px Geist, system-ui, sans-serif`;
    const tw = g.measureText(WORD).width; if (tw > o.width * .98) { fs *= o.width * .98 / tw; g.font = `700 ${fs}px Geist, system-ui, sans-serif`; }
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(WORD, o.width / 2, o.height * .54);
    const d = g.getImageData(0, 0, o.width, o.height).data; pts = [];
    for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) if (d[(y * o.width + x) * 4 + 3] > 110) pts.push({ x: x * gap + gap / 2, y: y * gap + gap / 2, ox: 0, oy: 0, r: gap * .3 });
    draw(performance.now());
  };
  const draw = (now) => {
    ctx.clearRect(0, 0, W, H); const t = now / 1000, R = 90;
    for (const p of pts) {
      const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy);
      if (d < R && !reduce) { const f = (1 - d / R) * 14; p.ox += (dx / (d || 1) * f - p.ox) * .2; p.oy += (dy / (d || 1) * f - p.oy) * .2; } else { p.ox *= .9; p.oy *= .9; }
      const near = Math.max(0, 1 - d / (R * 1.6)), k = ((p.x / W) * 3 + t * .12) % 4, c = HOLO[(k | 0) % 4];
      const base = .16 + .1 * Math.sin(p.x * .02 + p.y * .03 + t * 1.2);
      ctx.fillStyle = near > .02 ? `rgba(${c[0]},${c[1]},${c[2]},${Math.min(1, base + near * 1.1)})` : `rgba(236,238,244,${base})`;
      ctx.beginPath(); ctx.arc(p.x + p.ox, p.y + p.oy, p.r * (1 + near * .6), 0, 6.283); ctx.fill();
    }
  };
  const loop = (now) => { draw(now); raf = vis && !reduce ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf && !reduce) raf = requestAnimationFrame(loop); }).observe(word);
  word.addEventListener('pointermove', (e) => { const r = word.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
  word.addEventListener('pointerleave', () => { mx = my = -1e4; });
  (document.fonts?.ready || Promise.resolve()).then(build); new ResizeObserver(build).observe(word);
})();

// ================= MH//OS · interface sound: a soft synthesized tick on clicks (toggle in the footer) =================
(() => {
  if (window.__mhSound) return; window.__mhSound = true;
  let on = true; try { on = localStorage.getItem('mh.sound') !== '0'; } catch {}
  let ac = null;
  const tick = (kind = 'click') => {
    if (!on) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = 'sine'; const hi = kind === 'toggle' ? 1320 : 1900, lo = kind === 'toggle' ? 660 : 880;
      o.frequency.setValueAtTime(hi, t); o.frequency.exponentialRampToValueAtTime(lo, t + .05);
      f.type = 'lowpass'; f.frequency.value = 3200;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kind === 'toggle' ? .05 : .035, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
      o.connect(f); f.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .1);
      // a breath of filtered noise for the "key" texture
      const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * .03, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const ng = ac.createGain(), nf = ac.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 2400; ng.gain.value = .02;
      n.buffer = b; n.connect(nf); nf.connect(ng); ng.connect(ac.destination); n.start(t);
    } catch {}
  };
  window.mhTick = tick;
  document.addEventListener('pointerdown', (e) => { if (e.button === 0 && e.target.closest?.('a,button,[role=tab],[data-i],.mail,summary,label')) tick(); }, { passive: true });
  // footer toggle
  const mount = () => {
    const meta = document.querySelector('.mh-meta'); if (!meta || meta.querySelector('.mh-snd')) return;
    const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'mh-snd';
    const paint = () => { bt.textContent = `sound ${on ? 'on' : 'off'}`; bt.setAttribute('aria-pressed', String(on)); };
    bt.addEventListener('click', () => { on = !on; try { localStorage.setItem('mh.sound', on ? '1' : '0'); } catch {} paint(); if (on) tick('toggle'); });
    paint(); meta.appendChild(bt);
  };
  mount(); if (!document.querySelector('.mh-snd')) { const mo = new MutationObserver(() => { mount(); if (document.querySelector('.mh-snd')) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); }
})();

// ================= MH//OS · smooth rise: cards fade and lift in as they enter view, staggered per row =================
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const SEL = '.nc, .ncard, .build, .pub, .opscell, .tile, main .card, main .cell, .fcard, .lead, .pg, .mh-net a';
  const io = new IntersectionObserver((es) => {
    const vis = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
    vis.forEach((e, i) => { e.target.style.transitionDelay = `${Math.min(i, 6) * 70}ms`; e.target.classList.add('mh-up'); io.unobserve(e.target); setTimeout(() => { e.target.style.transitionDelay = ''; e.target.classList.remove('mh-rise', 'mh-up'); }, 1700); });
  }, { rootMargin: '0px 0px -6% 0px', threshold: .08 });
  const arm = () => document.querySelectorAll(SEL).forEach((el) => { if (el.dataset.rise) return; el.dataset.rise = 1; if (el.getBoundingClientRect().top < innerHeight * .92) return; el.classList.add('mh-rise'); io.observe(el); });
  arm(); setTimeout(arm, 600);
})();
