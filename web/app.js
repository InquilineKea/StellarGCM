// Stellar Lab page: presets and sliders, the solver and flow workers, textures for the 3D view, tables and charts.
(function () {
  'use strict';
  const Msun = 1.989e33, Rsun = 6.957e10, Lsun = 3.828e33, $ = (id) => document.getElementById(id);
  const PRESETS = [
    ['sun', 'Sun', 'G2 dwarf. Radiative interior under a convective envelope, with the tachocline between them near 0.71 of the radius.'],
    ['sunevo', 'Sun, evolved from birth', 'A 1 solar mass star evolved from a uniform start for 4.57 billion years. Its starting helium and mixing length were chosen so that it has the Sun\'s radius and brightness at that age.'],
    ['alphacena', 'Alpha Centauri A', 'Measured mass (1.079 Suns), evolved from birth until it has the measured radius of 1.223 Suns, at 4.6 billion years with core hydrogen 0.14. Metals are at the low end of the measured range and the mixing length is lowered to 1.7; with the measured metals the core hydrogen would be gone. Hot enough at the centre for the CNO cycle to start taking over from the pp chain.'],
    ['upsand', 'Upsilon Andromedae A (at the Kraft break)', 'Sits where the outer convection zone thins to almost nothing (measured: 1.21 Suns, 6,208 K, [Fe/H] +0.08). Evolved from birth with the measured mass and metals until the core hydrogen runs out at 4.2 billion years: radius 1.55 Suns and 6,126 K, just short of the measured 1.58 Suns, so the real star is at or just past the end of its main sequence.'],
    ['cyg16a', '16 Cygni A', 'The best-measured Sun-like star after the Sun (Kepler). Measured mass (1.057 Suns) and metals ([Fe/H] +0.10), evolved from birth until it has the measured radius of 1.216 Suns.'],
    ['deltapav', 'Delta Pavonis', 'Classed as a G8 subgiant, but metal-rich ([Fe/H] +0.37). Measured mass (1.07 Suns), evolved from birth until it has the measured radius of 1.197 Suns: the model is then at the very end of core hydrogen burning, still compact like a dwarf.'],
    ['tauceti', 'Tau Ceti', 'Metal-poor G8 dwarf ([Fe/H] -0.55). Measured mass (0.80 Suns), evolved from birth until it has the measured radius of 0.80 Suns. The model comes out about 150 K hotter and 13% brighter than measured.'],
    ['proxima', 'Proxima Centauri', 'Red dwarf of 0.122 Suns: convective from centre to surface, so it has no tachocline. The model is about 13% too large and 650 K too cool: its gas physics is crude for stars this cool and dense.'],
    ['richdwarf', 'Metal-rich dwarf (0.9 Suns, 2.5× solar metals)', 'More metals make the gas more opaque, so the star is cooler and its convective envelope deeper.'],
    ['subdwarf', 'Metal-poor subdwarf (0.7 Suns, 1/30 solar metals)', 'Few metals make the gas transparent: hotter and smaller than a normal dwarf of its mass, with a shallow convective envelope.'],
    ['procyon', 'Procyon A', 'F5 star near the end of core hydrogen burning: small convective core, thin convective envelope.'],
    ['sirius', 'Sirius A', 'A1 dwarf: convective core, radiative envelope with only thin ionisation-driven convective shells near the surface.'],
    ['altair', 'Altair (fast-spinning Delta Scuti star)', 'A7 dwarf spinning at about 90% of break-up: flattened, with hot poles and a cool equator. It is also the brightest Delta Scuti pulsator, though this model comes out just hotter than the page\'s instability strip.'],
    ['deltascuti', 'Delta Scuti (slow rotator)', 'A 2.25 solar mass star near the end of core hydrogen burning, inside the instability strip. Modelled on Delta Scuti itself; the model is about 10% smaller and fainter than measured.'],
    ['vega', 'Vega', 'A0 dwarf seen nearly pole-on, spinning fast: convective core, radiative envelope.'],
    ['achernar', 'Achernar', 'B star spinning near break-up, among the most flattened stars known.'],
    ['ostar', 'O star (25 Suns)', 'Large convective core, radiative envelope held up partly by radiation pressure, a fast line-driven wind.'],
    ['subgiant', 'Subgiant (1.15 Suns)', 'Hydrogen is exhausted in the core and burns in a shell around it; the envelope is swelling and its convection deepening.'],
    ['kic11026764', 'KIC 11026764 (Kepler subgiant)', 'A subgiant measured by Kepler: radius about 2.05 Suns, about 5,680 K, large separation 50.8 microhertz. The model\'s mass is chosen to match the radius.'],
    ['lowrgb', 'Red giant, low on the branch', 'A 1.3 solar mass star early on the red giant branch (about 5.6 radii), like the red giants Kepler measured. Its dipole modes are mixed: sound waves in the envelope coupled to gravity waves in the core.'],
    ['redgiant', 'Red giant (1.1 Suns)', 'Envelope model: a small inert helium core, a hydrogen-burning shell and a convective envelope filling almost the whole star.'],
    ['rrlyrae', 'RR Lyrae star', 'Old metal-poor star burning helium in its core, inside the instability strip: it pulsates with a period near half a day.'],
    ['cepheid', 'Cepheid (Delta Cephei)', 'Yellow supergiant of 5.2 Suns in the instability strip. Envelope model with the measured radius (43 Suns) and brightness imposed; the core is inert and not realistic. The model\'s own fundamental mode has a period of 5.1 days (measured 5.37).'],
    ['agb', 'AGB star', 'Envelope model: carbon-oxygen core, helium and hydrogen shells and a huge convective envelope that pulsates slowly and blows a dusty wind.'],
    ['wolfrayet', 'Wolf-Rayet star (12 Suns)', 'A massive star stripped of its hydrogen: helium burning in a large convective core, and a dense fast wind.'],
  ];
  const SL = [
    ['M', 'Mass (Suns)', 0.1, 40, true], ['L', 'Brightness (Suns)', 10, 12000, true], ['Z', 'Metals (mass fraction)', 0.0001, 0.06, true], ['Xs', 'Surface hydrogen', 0, 0.76, false], ['Xc', 'Core hydrogen left', 0, 0.76, false],
    ['qc', 'Burnt core (fraction of mass)', 0, 0.85, false], ['alpha', 'Convective mixing length', 1, 2.6, false], ['rot', 'Rotation (fraction of break-up)', 0, 0.97, false]];
  const FSL = [['alpha', 'Dynamo (alpha effect)', 0, 3, 1], ['lambda', 'Convective angular-momentum transport', 0, 3, 1], ['flow', 'Meridional flow', 0, 3, 1], ['fossil', 'Fossil field in radiative zones', 0, 3, 1], ['maxwell', 'Magnetic force on rotation', 0, 3, 1], ['speed', 'Speed of the flow model', 0.005, 1, 0.04]];
  const FIELDS = [['zones', 'Layers and tachoclines'], ['T', 'Temperature'], ['eps', 'Nuclear burning'], ['comp', 'Composition'], ['grad', 'Stable or convective'], ['vconv', 'Convective speed'], ['omega', 'Rotation rate'], ['B', 'Toroidal magnetic field'], ['A', 'Poloidal magnetic field']];
  const PROFS = [['T', 'Temperature (K)', 1], ['rho', 'Density (g/cm³)', 1], ['P', 'Pressure (dyn/cm²)', 1], ['L', 'Energy flow (fraction of surface)', 0], ['eps', 'Energy release (erg/g/s)', 1], ['kap', 'Opacity (cm²/g)', 1], ['grads', 'Temperature gradients', 0],
    ['compo', 'Composition', 0], ['vconv', 'Convective speed (km/s)', 0], ['fconv', 'Share of energy carried by convection', 0], ['beta', 'Gas share of pressure', 0], ['mu', 'Mean particle mass', 0]];
  const LAYCOL = ['#39d98a', '#2bb3ff', '#ffffff', '#b06cff'];
  const cur = { key: 'sun', p: null, u: null, giant: false, star: null, Lgiant: 0 }, cache = {}, fpar = { alpha: 1, lambda: 1, flow: 1, fossil: 1, maxwell: 1 }, act = self.StarActivity.make();
  let snap = null, flowInfo = null, gen = 0, running = true, reqId = 0, pending = null, view = null, dirtyTex = true, dirtyCharts = true;
  const fmt = (v, n) => { if (!isFinite(v)) return '∞'; const a = Math.abs(v); if (a === 0) return '0'; if (a >= 1e5 || a < 1e-3) { const e = Math.floor(Math.log10(a)); return (v / Math.pow(10, e)).toFixed(1) + '×10' + String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); } return a >= 100 ? v.toFixed(0) : v.toPrecision(n || 3).replace(/\.?0+$/, (m) => m.indexOf('.') >= 0 ? '' : m); };
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function interp(xs, ys, x) { let lo = 0, hi = xs.length - 1; if (x <= xs[0]) return ys[0]; if (x >= xs[hi]) return ys[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; } return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo] + 1e-300); }
  function bb(T) { // approximate colour of a black body (after Tanner Helland's fit), values 0..1
    const t = clamp(T, 1000, 40000) / 100; let r, g, b;
    if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; } else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
    return [clamp(r, 0, 255) / 255, clamp(g, 0, 255) / 255, clamp(b, 0, 255) / 255];
  }
  function spType(T) { const c = [[30000, 'O'], [10000, 'B'], [7500, 'A'], [6000, 'F'], [5200, 'G'], [3700, 'K'], [0, 'M']]; for (const [t, s] of c) if (T >= t) return s; return 'M'; }
  const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  function ramp(stops, t) { t = clamp(t, 0, 1) * (stops.length - 1); const i = Math.min(stops.length - 2, Math.floor(t)), f = t - i, a = stops[i], b = stops[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
  const HOT = ['#000004', '#3b0f70', '#8c2981', '#de4968', '#fe9f6d', '#fcfdbf'].map(hex), DIV = ['#2166ac', '#67a9cf', '#1a1d26', '#ef8a62', '#b2182b'].map(hex), COOLWARM = ['#3b4cc0', '#8db0fe', '#dddddd', '#f49a7b', '#b40426'].map(hex);

  // ---- workers ---------------------------------------------------------------------------------------------------------------------
  const solver = new Worker('solver-worker.js'), seisW = new Worker('solver-worker.js'), flow = new Worker('flow-worker.js'), waiting = {};
  let seisId = 0; seisW.onmessage = (e) => { const m = e.data; if (m.shape !== undefined) { if (m.id === modeReq && m.ok) { view.modeFn = m.shape; const N = 256, d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { d[i * 4] = 127.5 + 127.5 * clamp(interp(m.shape.x, m.shape.er, (i + 0.5) / N), -1, 1); d[i * 4 + 3] = 255; } view.setMode(d, N); drawMode(); } return; } if (m.id !== seisId) return; cur.seis = m.ok ? m.seis : null; cur.seisErr = m.ok ? '' : (m.error || 'failed'); drawSeis(); dirtyCharts = true; };
  function ask(msg) { return new Promise((res) => { const id = ++reqId; waiting[id] = res; solver.postMessage(Object.assign({ id }, msg)); }); }
  solver.onmessage = (e) => { const m = e.data; if (m.evo) { evoTrack.push(m.evo); $('status').textContent = 'evolving… ' + fmt(m.evo.age / 1e9, 3) + ' billion years'; drawEvo(); return; } if (m.progress !== undefined) { $('status').textContent = (m.text || 'solving… ') + Math.round(m.progress * 100) + '%'; return; } const r = waiting[m.id]; delete waiting[m.id]; if (r) r(m); };
  flow.onmessage = (e) => { const m = e.data; if (m.gen !== gen) return; if (m.kind === 'ready') flowInfo = m; else if (m.kind === 'snap') { snap = m; dirtyTex = true; onSnap(); } else if (m.kind === 'blowup') $('status').textContent = 'The flow model became unstable; lower a flow slider and pick the star again.'; };
  function startFlow() { snap = null; flowInfo = null; bfly.reset(); act.reset(); slope.reset(); gen++; flow.postMessage({ cmd: 'init', gen, star: cur.star, params: fpar }); flow.postMessage({ cmd: 'run', run: running }); }

  // ---- star selection and solving -------------------------------------------------------------------------------------------------
  function adopt(m, key) { cur.p = m.p; cur.u = m.u; cur.giant = m.giant; cur.star = m.star; if (key) cur.key = key; try { sessionStorage.setItem('stellar-observatory-model-v1', JSON.stringify({ key: cur.key || 'sun', star: { M: m.star.M, L: m.star.L.at(-1), rot: m.star.rot } })); } catch(e) {} $('observe').href = 'observatory.html?current=1&star=' + encodeURIComponent(cur.key || 'sun'); $('transitOpen').href = 'transit.html?current=1&star=' + encodeURIComponent(cur.key || 'sun'); const n = m.star.L.length; cur.Lgiant = m.star.L[n - 1] / Lsun; syncSliders(); refreshStar(); startFlow();
    cur.seis = null; cur.seisErr = ''; view.modeSel = null; view.modeFn = null; drawMode(); seisId++; seisW.postMessage({ cmd: 'seismo', id: seisId, p: m.p, u: m.u, giant: m.giant }); drawSeis(); }
  // A run is shared as a link: the model's parameters and solution vector, the flow settings and the view, packed into the address after '#run='.
  function runLink() { const o = { k: cur.key, p: cur.p.xq ? Object.assign({}, cur.p, { xq: cur.p.xq.map((v) => +v.toFixed(4)) }) : cur.p, u: cur.u.map((v) => +v.toFixed(6)), g: cur.giant ? 1 : 0, f: fpar, fd: $('field').value, cut: $('cut').checked ? 1 : 0, st: $('stretch').checked ? 1 : 0 };
    return location.origin + location.pathname + '#run=' + btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function readLink() { const h = /#run=([\w-]+)/.exec(location.hash); if (!h) return null; try { const o = JSON.parse(atob(h[1].replace(/-/g, '+').replace(/_/g, '/'))); if (!o.p || !Array.isArray(o.u) || o.u.some((v) => !isFinite(v)) || !self.PRESET_DATA[o.k]) return null; for (const k in o.p) if (k === 'xq' ? !Array.isArray(o.p[k]) || o.p[k].some((v) => !isFinite(v)) : !isFinite(o.p[k])) return null; return o; } catch (e) { return null; } }
  async function share() { const url = runLink(), el = $('share'); history.replaceState(null, '', url); try { await navigator.clipboard.writeText(url); el.textContent = 'Link copied'; } catch (e) { el.textContent = 'Link is in the address bar'; } setTimeout(() => { el.textContent = 'Share this run'; }, 2500); }
  const fEl = {};
  async function pick(key) {
    $('status').textContent = 'loading…'; const d = self.PRESET_DATA[key]; if (!cache[key]) cache[key] = await ask({ cmd: 'load', p: d.p, u: d.u, giant: d.giant });
    adopt(cache[key], key); $('blurb').textContent = PRESETS.find((q) => q[0] === key)[2]; $('status').textContent = 'ready';
  }
  async function solveTo(target, L) {
    if (pending) return; pending = true; $('status').textContent = 'solving…';
    const m = await ask(cur.giant ? { cmd: 'solve', giant: true, target, L, u: cur.u } : { cmd: 'solve', p: cur.p, u: cur.u, target });
    pending = false;
    if (m.ok) { adopt(m); $('status').textContent = 'solved in ' + (m.ms / 1000).toFixed(1) + ' s'; } else { syncSliders(); $('status').textContent = 'No model found for those settings; went back to the last one.'; }
  }
  // ---- sliders ----------------------------------------------------------------------------------------------------------------------
  const sEl = {};
  function mkSlider(host, key, label, lo, hi, log, on) {
    const d = document.createElement('div'); d.className = 'sl'; d.innerHTML = '<div><span>' + label + '</span><b></b></div><input type="range" min="0" max="1000">'; host.appendChild(d);
    const inp = d.querySelector('input'), out = d.querySelector('b'), val = () => { const t = inp.value / 1000; return log ? lo * Math.pow(hi / lo, t) : lo + (hi - lo) * t; };
    const o = { d, set(v) { v = clamp(v, lo, hi); inp.value = Math.round(1000 * (log ? Math.log(v / lo) / Math.log(hi / lo) : (v - lo) / (hi - lo))); out.textContent = fmt(v); }, val };
    inp.addEventListener('input', () => { out.textContent = fmt(val()); if (on.input) on.input(val()); }); inp.addEventListener('change', () => on.change && on.change(val())); return o;
  }
  function syncSliders() {
    for (const [k] of SL) { const s = sEl[k]; if (k === 'L') { s.d.style.display = cur.giant ? '' : 'none'; s.set(cur.Lgiant); } else s.set(cur.p[k]); }
    sEl.Xc.d.classList.toggle('off', cur.giant); sEl.alpha.d.classList.toggle('off', false);
  }
  function onStruct(key, v) {
    if (key === 'L') { solveTo(cur.p, v); return; }
    const t = Object.assign({}, cur.p); t[key] = v; if (key !== 'alpha' && key !== 'rot') delete t.age; if (key === 'Xs' || key === 'Xc' || key === 'qc') { delete t.xq; } if (key === 'Xs') t.Xc = Math.min(t.Xc, v); if (key === 'Xc') t.Xc = Math.min(v, t.Xs);
    if (cur.giant && key === 'M') { t.qc = cur.p.qc * cur.p.M / v; t.qco = cur.p.qco * cur.p.M / v; if (t.qc > 0.9) { syncSliders(); return; } } // the core keeps its mass
    if (cur.giant && key === 'Xc') { syncSliders(); return; }
    solveTo(t, cur.Lgiant);
  }
  // ---- textures --------------------------------------------------------------------------------------------------------------------
  const TW = 1024, TH = 64, tex = new Uint8Array(TW * TH * 4), colX = new Float32Array(TW);
  function layerBands(st) { // [x0, x1, colour index, tach index] for every tachocline layer, each drawn at least 0.4% of the radius wide
    const out = []; st.tach.forEach((t, ti) => { let a = t.r; [0, 1, 3].forEach((li) => { const d = Math.max(t.layers[li].d, Math.min(0.004, 0.1 * t.r)), b = a + t.dir * d; out.push([Math.min(a, b), Math.max(a, b), li, ti]); a = b; });
      const sh = t.layers[2].d; if (sh > 0) out.push([t.r - 0.5 * sh, t.r + 0.5 * sh, 2, ti]); }); return out;
  }
  function fieldAt(F, i0, i1, fi, j0, j1, fj, NT) { return lerp(lerp(F[i0 * NT + j0], F[i0 * NT + j1], fj), lerp(F[i1 * NT + j0], F[i1 * NT + j1], fj), fi); }
  // ---- one grid cell, marked on the star and described ------------------------------------------------------------------------------
  // The flow model's cells are rings around the axis (it has no longitude), so the sector drawn on the surface is only a marker.
  let sel = null, lastCell = 0;
  function cellEdges() { if (!snap) return null; const NR = snap.NR, rc = snap.rc, re = new Float64Array(NR + 1); for (let i = 1; i < NR; i++) re[i] = 0.5 * (rc[i - 1] + rc[i]); re[0] = Math.max(0, 2 * rc[0] - re[1]); re[NR] = 1; return re; }
  function onPick(h) { const st = cur.star; if (!h || !st || !view.map) return; const NT = snap ? snap.NT : 40, n = st.x.length, re = cellEdges();
    const j = clamp(Math.floor(h.colat / Math.PI * NT), 0, NT - 1), k = Math.floor((((h.lon % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / NT)), x = h.face ? interp(view.map.s, view.map.x, h.s) : 1;
    let i = -1, is = 0; if (re && x >= re[0]) { i = 0; while (i < snap.NR - 1 && re[i + 1] <= x) i++; } else { while (is < n - 2 && st.x[is + 1] <= x) is++; }
    sel = { face: h.face, i, is, j, k }; lastCell = 0; }
  function cellFrame(now) { const S = view.S, st = cur.star, el = $('cellinfo'); if (!sel || !st || !view.map) { S.selP[2] = 0; el.hidden = true; return; }
    const NT = snap ? snap.NT : 40, n = st.x.length, re = cellEdges(), flowCell = sel.i >= 0 && re, i = flowCell ? Math.min(sel.i, snap.NR - 1) : -1, is = Math.min(sel.is, n - 2), j = Math.min(sel.j, NT - 1);
    const x0 = flowCell ? re[i] : st.x[is], x1 = flowCell ? re[i + 1] : st.x[is + 1], sm = (x) => interp(view.map.x, view.map.s, x); let s0 = sm(x0), s1 = sm(x1); if (s1 - s0 < 0.004) { const m = 0.5 * (s0 + s1); s0 = m - 0.002; s1 = m + 0.002; }
    S.sel = [s0, s1, j * Math.PI / NT, (j + 1) * Math.PI / NT]; S.selP[0] = (sel.k + 0.5) * Math.PI / NT; S.selP[1] = 0.5 * Math.PI / NT; S.selP[2] = sel.face ? 2 : 1;
    if (now - lastCell < 300) return; lastCell = now; el.hidden = false;
    const xm = 0.5 * (x0 + x1), q = (a) => interp(st.x, a, xm), la = 90 - (j + 1) * 180 / NT, lb = 90 - j * 180 / NT, lat = (v) => Math.abs(v) < 0.05 ? '0°' : Math.abs(v).toFixed(1) + '° ' + (v > 0 ? 'north' : 'south'), v = q(st.vconv), km = st.R / 1e5;
    let ii = 0; while (ii < n - 2 && st.x[ii + 1] <= xm) ii++; const conv = st.conv[ii] > 0;
    let h = '<b>' + (flowCell ? 'Flow-model cell ' + (i + 1) + ' of ' + snap.NR + ' in depth, ' + (j + 1) + ' of ' + NT + ' in latitude' : 'Structure shell ' + (is + 1) + ' of ' + (n - 1) + (snap ? ' (below the flow model\'s inner edge)' : '')) + '</b>' +
      '<br>Radius: ' + (x0 * 100).toFixed(2) + '% to ' + (x1 * 100).toFixed(2) + '% of the star\'s (' + fmt((x1 - x0) * km, 2) + ' km thick)' +
      '<br>Latitude: ' + lat(la) + ' to ' + lat(lb) + (sel.face ? '' : '; the cell is a ring around the axis, and the marked sector only shows where you clicked') +
      '<br>Temperature: ' + fmt(q(st.T), 3) + ' K; density: ' + fmt(q(st.rho), 2) + ' g/cm³' +
      '<br>' + (conv ? 'Convective, overturning at ' + fmt(v / 1e5, 2) + ' km/s' : 'Radiative (no overturning)');
    if (flowCell) { const Om = snap.Om[i * NT + j], B = snap.B[i * NT + j]; if (isFinite(st.rot.period)) h += '<br>Rotation: once in ' + fmt(st.rot.period / Om, 3) + ' days (' + fmt(1e9 * Om / (st.rot.period * 86400), 3) + ' nHz)';
      h += '<br>Field along the rotation: ' + (B >= 0 ? '+' : '−') + fmt(Math.abs(B), 2) + ' × the field in balance with convection'; }
    el.innerHTML = h; }
  function buildTextures() {
    const st = cur.star; if (!st || !view) return; const n = st.x.length, field = $('field').value, stretch = $('stretch').checked, M = st.M;
    const sOf = st.x.map((x, i) => stretch ? 0.5 * (x + Math.cbrt(st.m[i] / M)) : x); for (let c = 0; c < TW; c++) colX[c] = interp(sOf, st.x, (c + 0.5) / TW); view.map = { x: st.x, s: sOf };
    { const re = cellEdges(), gt = new Uint8Array(TW * 4); if (re) for (const e of re) { const c0 = interp(st.x, sOf, e) * TW - 0.5; for (let c = Math.max(0, Math.floor(c0 - 2)); c <= Math.min(TW - 1, Math.ceil(c0 + 2)); c++) gt[c * 4] = Math.max(gt[c * 4], 255 * clamp(1.6 - Math.abs(c - c0), 0, 1)); } view.setGrid(gt, TW); view.S.selP[3] = re ? interp(st.x, sOf, re[0]) : 2; view.S.grid[0] = snap ? snap.NT : 40; view.S.grid[1] = 2 * view.S.grid[0]; }
    const lT = st.T.map(Math.log10), lTmin = lT[n - 1], lTmax = lT[0], epsMax = Math.max(...st.eps, 1e-30), vmax = Math.max(...st.vconv, 1), bands = layerBands(st);
    let omin = 1e9, omax = -1e9, bmax = 1e-9, amax = 1e-9; if (snap) for (let k = 0; k < snap.Om.length; k++) { omin = Math.min(omin, snap.Om[k]); omax = Math.max(omax, snap.Om[k]); bmax = Math.max(bmax, Math.abs(snap.B[k])); amax = Math.max(amax, Math.abs(snap.A[k])); }
    const omid = 0.5 * (omin + omax), ohalf = Math.max(0.5 * (omax - omin), 0.005); view.range = { omin, omax, bmax, amax };
    for (let c = 0; c < TW; c++) {
      const x = colX[c]; let i = 0, hi = n - 1; while (hi - i > 1) { const m = (i + hi) >> 1; if (st.x[m] <= x) i = m; else hi = m; } const f = clamp((x - st.x[i]) / (st.x[hi] - st.x[i] + 1e-30), 0, 1), q = (a) => lerp(a[i], a[hi], f);
      const conv = (f < 0.5 ? st.conv[i] : st.conv[hi]) > 0; let base = null, alpha = conv ? 255 : 0, dyn = null;
      if (field === 'zones') { const t = (q(lT) - lTmin) / (lTmax - lTmin + 1e-9); base = conv ? ramp([[0.75, 0.16, 0.05], [1, 0.45, 0.1]], t) : ramp([[0.72, 0.5, 0.1], [1, 0.93, 0.6]], t);
        const X = q(st.X), co = q(st.co); if (co > 0.5) base = [0.2, 0.62, 0.68]; else if (X < 0.01) base = conv ? [0.85, 0.4, 0.75] : [0.62, 0.45, 0.85];
        const e = q(st.eps) / epsMax; if (e > 1e-3) { const w = 0.75 * Math.pow(e, 0.25); base = [lerp(base[0], 1, w), lerp(base[1], 1, w), lerp(base[2], 1, w)]; }
        for (const b of bands) if (x >= b[0] && x < b[1]) { const cc = hex(LAYCOL[b[2]]); base = b[2] === 2 ? [lerp(base[0], 1, 0.3), lerp(base[1], 1, 0.3), lerp(base[2], 1, 0.3)] : cc; if (b[2] !== 2) alpha = 0; } }
      else if (field === 'T') { base = ramp(HOT, (q(lT) - lTmin) / (lTmax - lTmin + 1e-9)); alpha = 0; }
      else if (field === 'eps') { const e = q(st.eps) / epsMax; base = ramp(HOT, e > 0 ? 1 + Math.log10(e) / 6 : 0); alpha = 0; }
      else if (field === 'comp') { const X = q(st.X), Y = q(st.Y), co = q(st.co); base = [0.9 * X + 0.95 * Y + 0.1 * co, 0.25 * X + 0.8 * Y + 0.6 * co, 0.2 * X + 0.15 * Y + 0.75 * co]; alpha = 0; }
      else if (field === 'grad') { const d = q(st.gradRad) - q(st.gradAd); base = ramp(COOLWARM, 0.5 + 0.5 * Math.tanh(d * 2)); }
      else if (field === 'vconv') { const v = q(st.vconv); base = ramp(HOT, v > 0 ? clamp(1 + Math.log10(v / vmax) / 4, 0.05, 1) : 0); }
      else dyn = field;
      let i0 = 0, i1 = 0, fi = 0, inside = false;
      if (dyn && snap) { const rc = snap.rc, NR = snap.NR; if (x <= rc[0]) inside = true; else if (x >= rc[NR - 1]) i0 = i1 = NR - 1; else { let a = 0, b = NR - 1; while (b - a > 1) { const m = (a + b) >> 1; if (rc[m] <= x) a = m; else b = m; } i0 = a; i1 = b; fi = (x - rc[a]) / (rc[b] - rc[a]); } }
      for (let r = 0; r < TH; r++) {
        let col = base;
        if (dyn) { if (!snap) col = [0.1, 0.1, 0.12]; else { const NT = snap.NT, tj = clamp((r + 0.5) / TH * NT - 0.5, 0, NT - 1), j0 = Math.floor(tj), j1 = Math.min(NT - 1, j0 + 1), fj = tj - j0;
          if (dyn === 'omega') col = ramp(COOLWARM, 0.5 + 0.5 * (fieldAt(snap.Om, i0, i1, fi, j0, j1, fj, NT) - omid) / ohalf);
          else if (inside) col = [0.1, 0.11, 0.15]; else { const F = dyn === 'B' ? snap.B : snap.A, m = dyn === 'B' ? bmax : amax, v = fieldAt(F, i0, i1, fi, j0, j1, fj, NT) / m; col = ramp(DIV, 0.5 + 0.5 * Math.sign(v) * Math.pow(Math.abs(v), 0.6)); } }
          alpha = 0; }
        const k = (r * TW + c) * 4; tex[k] = col[0] * 255; tex[k + 1] = col[1] * 255; tex[k + 2] = col[2] * 255; tex[k + 3] = alpha;
      }
    }
    view.setInterior(tex, TW, TH);
    // surface: colour and brightness by latitude (gravity darkening), and magnetic activity by latitude
    const NS = 64, sf = new Uint8Array(NS * 2 * 4), rot = st.rot, tmax = Math.max(...rot.teff), th = rot.th, env = outerEnvelope(st);
    let act = null; if (snap && env && flowInfo) { const NT = snap.NT, ib = nearestR(env.r0 + 0.02), a = new Float32Array(NT); let m = 0; for (let j = 0; j < NT; j++) { a[j] = Math.abs(snap.B[ib * NT + j]); m = Math.max(m, a[j]); } act = { a, NT, m }; }
    for (let j = 0; j < NS; j++) { const t = (j + 0.5) / NS * Math.PI, tt = t > Math.PI / 2 ? Math.PI - t : t, T = interp(th, rot.teff, tt) * view.tfac, c = bb(T), I = Math.pow(Math.pow(T / (tmax * view.tfac), 4), 0.3) * clamp(Math.pow(view.tfac, 4), 0.3, 1.8);
      sf[j * 4] = clamp(c[0] * I, 0, 1) * 255; sf[j * 4 + 1] = clamp(c[1] * I, 0, 1) * 255; sf[j * 4 + 2] = clamp(c[2] * I, 0, 1) * 255; sf[j * 4 + 3] = 255;
      let s = 0; if (act) { const tj = clamp((j + 0.5) / NS * act.NT - 0.5, 0, act.NT - 1), j0 = Math.floor(tj), j1 = Math.min(act.NT - 1, j0 + 1); s = lerp(act.a[j0], act.a[j1], tj - j0); s = s / (s + 0.8); }
      const k = (NS + j) * 4; sf[k] = s * 255; sf[k + 3] = 255; }
    view.setSurface(sf, NS);
  }
  function outerEnvelope(st) { let z = null; for (const q of st.zones) if (q.conv && q.r1 > 0.97 && q.r1 - q.r0 > 0.02 && q.fmax > 0.2) z = q; return z; }
  function nearestR(r) { let b = 0; for (let i = 0; i < snap.NR; i++) if (Math.abs(snap.rc[i] - r) < Math.abs(snap.rc[b] - r)) b = i; return b; }
  // ---- when the star changes ----------------------------------------------------------------------------------------------------------
  function refreshStar() {
    const st = cur.star, n = st.x.length, S = view.S, L = st.L[n - 1] / Lsun, env = outerEnvelope(st);
    S.w = st.rot.w; S.windAmp = st.wind.mdot > 0 ? clamp((Math.log10(st.wind.mdot) + 9.5) / 4.5, 0, 1) * 1.1 : 0; S.windCol = st.Teff > 10000 ? [0.55, 0.72, 1] : st.Teff < 4500 ? [1, 0.42, 0.18] : [1, 0.9, 0.7]; S.windSpeed = 0.25 + 0.25 * Math.log10(Math.max(st.wind.vinf, 1));
    const hps = interp(st.x, st.hp, 0.96); S.granReal = 700 / ((st.Teff / 5772) * (st.R / Rsun) / (st.M / Msun)); S.gran = clamp(S.granReal, 4, 170); // granules per radius, scaled from the Sun's (about 1,000 km) with the surface pressure scale height; drawn no finer than 170, so the Sun's are about 4 times too large
    S.granAmp = env || st.zones.some((z) => z.conv && z.r1 > 0.995 && z.fmax > 0.3) ? 0.14 + 0.5 * clamp(hps * 5, 0, 1) : 0.025; S.spot = env ? 1 : 0;
    view.phaseRate = [1, 0, 0]; view.tfac = 1; view.spinPeriod = isFinite(st.rot.period) ? clamp(8 + 9 * Math.log10(Math.max(st.rot.period, 0.2) / 0.3), 6, 40) : Infinity; view.pulsPeriod = st.puls ? (st.puls.kind === 'Mira type' ? 9 : 4) : 0;
    const g = (l, v) => '<div><span>' + l + '</span><b>' + v + '</b></div>', b = st.burn, src = [['hydrogen (pp chain)', b.pp], ['hydrogen (CNO cycle)', b.cno], ['helium', b.he]].filter((q) => q[1] > 0.005).map((q) => Math.round(q[1] * 100) + '% ' + q[0]).join(', ');
    $('stats').innerHTML = g('Mass', fmt(st.M / Msun) + ' Suns') + g('Radius', fmt(st.R / Rsun) + ' Suns') + g('Brightness', fmt(L) + ' Suns') + g('Surface temperature', fmt(st.Teff) + ' K (class ' + spType(st.Teff) + ')') +
      (cur.p.age !== undefined ? g('Age (computed)', ageText(cur.p.age)) + g('Core hydrogen left', fmt(cur.p.Xc, 3)) : '') + g('Centre temperature', fmt(st.Tc / 1e6) + ' million K') + g('Centre density', fmt(st.rhoc) + ' g/cm³') + g('Rotation period', isFinite(st.rot.period) ? fmt(st.rot.period) + ' days' : 'not rotating') + g('Equator speed', fmt(st.rot.veq) + ' km/s') +
      g('Flattening', (st.rot.flat * 100).toFixed(1) + '% (equator ' + fmt(st.rot.Req / Rsun) + ', pole ' + fmt(st.rot.Rp / Rsun) + ' Suns)') + g('Pole and equator', fmt(st.rot.Tpole) + ' K and ' + fmt(st.rot.Teq) + ' K') +
      g('Energy source', (cur.giant ? 'shell burning (brightness given): ' : '') + (src || 'none')) + g('Pulsation', st.puls ? st.puls.kind + ', ' + fmt(st.puls.period) + ' days' : 'stable') +
      g('Wind', st.wind.mdot > 0 ? fmt(st.wind.mdot) + ' Suns/yr at ' + fmt(st.wind.vinf) + ' km/s' : 'negligible') + g('Rotation against convection', 'Coriolis number ' + fmt(st.conv_.coriolis));
    const names = { core: 'Convective core', envelope: 'Convective envelope', 'iron opacity peak': 'Convective shell (iron opacity peak)', 'helium ionisation': 'Convective shell (helium ionisation)', 'hydrogen ionisation': 'Convective shell (hydrogen ionisation)' };
    let h = '<table><tr><th>Layer</th><th>Radius</th><th>Mass</th></tr>';
    for (const z of st.zones) { if (z.r1 - z.r0 < 1e-4) continue; const X = st.X[Math.min(z.i1, z.i0 + ((z.i1 - z.i0) >> 1))], co = st.co[z.i0];
      const nm = z.conv ? names[z.cause] + (z.fmax < 0.05 ? ', carries under 5% of the energy' : '') : 'Radiative ' + (z.i0 === 0 ? (co > 0.5 ? 'carbon-oxygen core' : X < 0.01 ? 'helium core' : 'core') : z.r1 > 0.999 ? 'atmosphere' : 'zone');
      h += '<tr><td><span class="sw" style="background:' + (z.conv ? '#e2581c' : '#e8c860') + '"></span>' + nm + '</td><td>' + (z.r0 * 100).toFixed(z.r0 < 0.02 && z.r0 > 0 ? 2 : 1) + '–' + (z.r1 * 100).toFixed(z.r1 < 0.02 ? 2 : 1) + '%</td><td>' + (z.m0 * 100).toFixed(1) + '–' + (z.m1 * 100).toFixed(1) + '%</td></tr>'; }
    $('zones').innerHTML = h + '</table>';
    const ts = $('tsel'); ts.innerHTML = ''; st.tach.forEach((t, i) => { const o = document.createElement('option'); o.value = i; o.textContent = 'at ' + (t.r * 100).toFixed(t.r < 0.02 ? 2 : 1) + '% of the radius'; ts.appendChild(o); });
    const best = st.tach.findIndex((t) => t.zone === 'envelope' && t.below); if (best >= 0) ts.value = best;
    $('lch').style.display = $('clight').style.display = st.puls ? '' : 'none';
    tachTable(); dirtyTex = true; dirtyCharts = true; legend();
  }
  function tachTable() {
    const st = cur.star; if (!st.tach.length) { $('tach').innerHTML = '<p class="note">No boundary between a convective and a radiative zone strong enough to form one.</p>'; return; }
    let h = ''; st.tach.forEach((t) => { h += '<table><tr><th colspan="2">At ' + (t.r * 100).toFixed(t.r < 0.02 ? 2 : 1) + '% of the radius, ' + (t.below ? 'under' : 'over') + ' the convective ' + (t.zone === 'core' || t.zone === 'envelope' ? t.zone : 'shell') + '</th><th>Thickness</th></tr>';
      t.layers.forEach((l, i) => { h += '<tr><td><span class="sw" style="background:' + LAYCOL[i] + '"></span>' + l.name + '</td><td class="note">' + l.what + '</td><td>' + (l.d > 0 ? fmt(l.d * 100, 2) + '%' : '…') + '</td></tr>'; });
      h += '</table><p class="note">Field in balance with the convection: ' + fmt(t.beq) + ' G. Field the storage layer can hold: ' + fmt(t.bstore) + ' G.</p>'; });
    $('tach').innerHTML = h;
  }
  function legend() {
    const f = $('field').value, bar = (stops) => '<div class="bar" style="background:linear-gradient(90deg,' + stops.map((c) => 'rgb(' + c.map((v) => Math.round(v * 255)).join(',') + ')').join(',') + ')"></div>', sw = (c, t) => '<div><span class="sw" style="background:' + c + '"></span>' + t + '</div>';
    let h = '';
    if (f === 'zones') h = sw('#e8c860', 'Radiative (paler where hotter)') + sw('#e2581c', 'Convective (moving cells)') + sw('#ffffff', 'Nuclear burning (white glow)') + sw('#9e73d9', 'Helium, no hydrogen left') + sw('#339eae', 'Carbon and oxygen') +
      sw(LAYCOL[0], 'Tachocline: penetration layer') + sw(LAYCOL[1], 'Tachocline: overshoot layer') + sw(LAYCOL[3], 'Tachocline: magnetic storage layer') + '<div class="note">The shear layer is the pale band over them. Thin layers are drawn at least 0.4% of the radius wide.</div>';
    else if (f === 'T') h = bar(HOT) + '<div class="note">Surface (dark) to centre (pale), logarithmic.</div>';
    else if (f === 'eps') h = bar(HOT) + '<div class="note">Energy released per gram, logarithmic over six decades.</div>';
    else if (f === 'comp') h = sw('#e6403a', 'Hydrogen') + sw('#f2cc26', 'Helium') + sw('#1a99bf', 'Carbon and oxygen');
    else if (f === 'grad') h = bar(COOLWARM) + '<div class="note">Blue: stable against convection. Red: unstable.</div>';
    else if (f === 'vconv') h = bar(HOT) + '<div class="note">Logarithmic over four decades below the fastest.</div>';
    else if (f === 'omega') h = bar(COOLWARM) + '<div class="note">Slower (blue) to faster (red) than the middle of the range.</div>';
    else h = bar(DIV) + '<div class="note">Blue and red are opposite directions; scaled to the strongest field now.</div>';
    $('legend').innerHTML = h;
  }
  // ---- charts ----------------------------------------------------------------------------------------------------------------------
  function plot(cv, o) {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W) return; if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); const L = 44, R = 8, T = 8, B = 20, tx = (v) => o.xlog ? Math.log10(Math.max(v, 1e-300)) : v, ty = (v) => o.ylog ? Math.log10(Math.max(v, 1e-300)) : v;
    let x0 = o.x0, x1 = o.x1, y0 = o.y0, y1 = o.y1;
    if (y0 === undefined) { y0 = 1e300; y1 = -1e300; for (const s of o.series) for (let i = 0; i < s.x.length; i++) { if (s.x[i] < Math.min(x0, x1) || s.x[i] > Math.max(x0, x1)) continue; const v = ty(s.y[i]); if (!isFinite(v)) continue; if (v < y0) y0 = v; if (v > y1) y1 = v; }
      if (o.ylog && y1 - y0 > (o.decades || 12)) y0 = y1 - (o.decades || 12); if (y1 - y0 < 1e-9) { y0 -= 0.5; y1 += 0.5; } const pad = 0.05 * (y1 - y0); y0 -= pad; y1 += pad; } else { y0 = ty(y0); y1 = ty(y1); }
    const X0 = tx(x0), X1 = tx(x1), px = (v) => L + (tx(v) - X0) / (X1 - X0) * (W - L - R), py = (v) => H - B - (clamp(ty(v), Math.min(y0, y1) - 9, Math.max(y0, y1) + 9) - y0) / (y1 - y0) * (H - T - B);
    for (const b of o.bands || []) { c.fillStyle = b.color; const a = clamp(px(b.x0), L, W - R), d = clamp(px(b.x1), L, W - R); c.fillRect(Math.min(a, d), T, Math.max(1, Math.abs(d - a)), H - T - B); }
    c.strokeStyle = '#2a3145'; c.lineWidth = 1; c.strokeRect(L, T, W - L - R, H - T - B); c.fillStyle = '#8f9bb3'; c.font = '10px system-ui'; c.textAlign = 'right'; c.textBaseline = 'middle';
    const lab = (v) => o.ylog ? '10^' + v.toFixed(Math.abs(y1 - y0) < 3 ? 1 : 0) : fmt(v, 3); c.fillText(lab(y1), L - 3, T + 5); c.fillText(lab(y0), L - 3, H - B - 4); if (o.ylabel) { c.save(); c.translate(9, (H - B + T) / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillText(o.ylabel, 0, 0); c.restore(); }
    c.textBaseline = 'top'; c.textAlign = 'left'; c.fillText(o.xfmt ? o.xfmt(x0) : fmt(x0), L, H - B + 4); c.textAlign = 'right'; c.fillText(o.xfmt ? o.xfmt(x1) : fmt(x1), W - R, H - B + 4); c.textAlign = 'center'; if (o.xlabel) c.fillText(o.xlabel, (L + W - R) / 2, H - B + 4);
    c.save(); c.beginPath(); c.rect(L, T, W - L - R, H - T - B); c.clip();
    for (const s of o.series) { c.strokeStyle = s.color; c.fillStyle = s.color; c.lineWidth = s.w || 1.5; c.setLineDash(s.dash || []); if (s.dots) { for (let i = 0; i < s.x.length; i++) { c.beginPath(); c.arc(px(s.x[i]), py(s.y[i]), s.dots, 0, 7); c.fill(); } continue; }
      c.beginPath(); let pen = false; for (let i = 0; i < s.x.length; i++) { const v = ty(s.y[i]); if (!isFinite(v)) { pen = false; continue; } const X = px(s.x[i]), Y = py(s.y[i]); if (pen) c.lineTo(X, Y); else c.moveTo(X, Y); pen = true; } c.stroke(); }
    c.restore(); c.setLineDash([]); let lx = L + 6; c.textAlign = 'left'; c.textBaseline = 'top'; for (const s of o.series) if (s.label) { c.fillStyle = s.color; c.fillText(s.label, lx, T + 3); lx += c.measureText(s.label).width + 10; }
    for (const t of o.texts || []) { c.fillStyle = t.color || '#d8dce6'; c.textAlign = t.align || 'left'; c.fillText(t.s, px(t.x) + (t.dx || 0), py(t.y) + (t.dy || 0)); }
  }
  const zoneBands = (st, xs) => st.zones.filter((z) => z.conv).map((z) => ({ x0: xs(z.i0), x1: xs(z.i1), color: 'rgba(226,88,28,0.16)' }));
  function drawProfile() {
    const st = cur.star, k = $('prof').value, byM = $('xaxis').value === 'm', n = st.x.length, xs = byM ? st.m.map((m) => m / st.M) : st.x, def = PROFS.find((p) => p[0] === k), S = (y, color, label) => ({ x: xs, y, color, label });
    let series;
    if (k === 'grads') series = [S(st.gradRad.map((v) => Math.min(v, 5)), '#ef8a62', 'radiative (needed)'), S(st.gradAd, '#67a9cf', 'adiabatic (limit)'), S(st.grad, '#ffffff', 'actual')];
    else if (k === 'compo') series = [S(st.X, '#e6403a', 'hydrogen'), S(st.Y, '#f2cc26', 'helium'), S(st.co, '#1a99bf', 'carbon + oxygen')];
    else if (k === 'L') series = [S(st.L.map((v) => v / st.L[n - 1]), '#ffd27a')]; else if (k === 'vconv') series = [S(st.vconv.map((v) => v / 1e5), '#ffd27a')]; else series = [S(st[k], '#ffd27a')];
    plot($('cprof'), { series, x0: 0, x1: 1, ylog: !!def[2], decades: k === 'eps' ? 8 : 14, y0: k === 'grads' ? 0 : undefined, y1: k === 'grads' ? 1.2 : undefined, bands: zoneBands(st, (i) => xs[i]), xlabel: byM ? 'fraction of mass (shaded: convective)' : 'fraction of radius (shaded: convective)' });
  }
  const LATS = [[0, '#ef8a62', 'equator'], [30, '#f2cc26', '30°'], [60, '#67a9cf', '60°'], [85, '#b06cff', 'pole']];
  function omegaAt(lat) { const NT = snap.NT, j = clamp(Math.round((90 - lat) / 180 * NT - 0.5), 0, NT - 1), y = new Float32Array(snap.NR); for (let i = 0; i < snap.NR; i++) y[i] = snap.Om[i * NT + j]; return y; }
  function drawFlowCharts() {
    const st = cur.star; if (!snap || !st) return; const rc = Array.from(snap.rc);
    plot($('crot'), { series: LATS.map(([l, c, n]) => ({ x: rc, y: omegaAt(l), color: c, label: n })), x0: 0, x1: 1, bands: zoneBands(st, (i) => st.x[i]), xlabel: 'fraction of radius', ylabel: 'rate / mean' });
    { // the Sun's measured rotation, as quoted in Howe 2009 (Living Rev. Solar Phys. 6, 1): surface plasma 452 - 49 s^2 - 84 s^4 nHz, s = sin(latitude) (Snodgrass 1983, 1984); shear layer centred at 0.693 R, 0.039 R thick (Charbonneau et al. 1999); interior near 435 nHz (Chaplin et al. 2001); fastest near 0.95 R
      const el = $('rotcmp'); if (!isSun() || !isFinite(st.rot.period)) el.textContent = ''; else { const r = self.StarDynamics.rotationSummary(snap, 1e9 / (st.rot.period * 86400)), row = (a, b, c) => '<tr><td>' + a + '</td><td>' + b + '</td><td>' + c + '</td></tr>', n = (v) => fmt(v, 3) + ' nHz';
        el.innerHTML = '<table><tr><th>Against the measured Sun</th><th>Flow model</th><th>Measured</th></tr>' + row('Surface, equator', n(r.eq), '452 nHz') + row('Surface, 60° latitude', n(r.lat60), '368 nHz') + row('Equator minus 60°', n(r.eq - r.lat60), '84 nHz') + row('Radiative interior', n(r.deep), 'about 435 nHz') +
          row('Equator: surface minus base of the convection zone', n(r.eq - r.fast), 'about 0 (rate nearly constant with depth)') + row('Fastest rotation at the equator', 'at ' + fmt(r.rFast, 3) + ' of the radius', 'near 0.95') + row('Shear layer below the convection zone', 'see the tachocline table', 'centred at 0.693, 0.039 thick') +
          '</table>The pattern is right in outline (fast equator, uniform interior, shear at the base of the convection zone) but too weak in latitude and too strong in depth, and the model has no near-surface shear layer. Measured values as quoted in Howe 2009, Living Reviews in Solar Physics 6, 1.'; } }
    const ti = +$('tsel').value, t = st.tach[ti]; if (!t) { plot($('ctach'), { series: [], x0: 0, x1: 1, y0: 0, y1: 1 }); return; }
    // shear layer: where the rotation rate at 60 degrees latitude changes fastest across the boundary
    const o60 = omegaAt(60); let gm = 0; const gr = rc.map((r, i) => i > 0 && i < rc.length - 1 ? Math.abs((o60[i + 1] - o60[i - 1]) / (rc[i + 1] - rc[i - 1])) : 0); for (let i = 0; i < rc.length; i++) if (Math.abs(rc[i] - t.r) < 0.12 && gr[i] > gm) gm = gr[i];
    let a = t.r, b = t.r; for (let i = 0; i < rc.length; i++) if (Math.abs(rc[i] - t.r) < 0.12 && gr[i] > 0.3 * gm) { a = Math.min(a, rc[i]); b = Math.max(b, rc[i]); }
    const inGrid = t.r > rc[0] && t.r < 0.985; if (inGrid && gm > 1e-4) { const d = b - a; if (Math.abs(d - t.layers[2].d) > 0.002) { t.layers[2].d = d; tachTable(); if ($('field').value === 'zones') dirtyTex = true; } }
    const tot = t.layers[0].d + t.layers[1].d + t.layers[3].d, half = clamp(2.5 * Math.max(tot, t.layers[2].d, 0.01), 0.03, 0.2), bands = layerBands(st).filter((q) => q[3] === ti && q[2] !== 2).map((q) => ({ x0: q[0], x1: q[1], color: LAYCOL[q[2]] + '55' }));
    const NT = snap.NT, brms = rc.map((r, i) => { let s = 0; for (let j = 0; j < NT; j++) s += snap.B[i * NT + j] ** 2; return Math.sqrt(s / NT); }), bm = Math.max(...brms, 1e-9); let lo = 1e9, hi = -1e9; const ser = LATS.map(([l, c, n]) => ({ x: rc, y: omegaAt(l), color: c, label: n }));
    for (const s of ser) for (let i = 0; i < rc.length; i++) if (Math.abs(rc[i] - t.r) <= half) { lo = Math.min(lo, s.y[i]); hi = Math.max(hi, s.y[i]); } if (hi - lo < 0.01) { lo -= 0.005; hi += 0.005; }
    ser.push({ x: rc, y: brms.map((v) => lo + (hi - lo) * v / bm), color: '#ffffff', dash: [3, 3], label: 'toroidal field (scaled)' });
    plot($('ctach'), { series: ser, x0: t.r - half, x1: t.r + half, y0: lo - 0.05 * (hi - lo), y1: hi + 0.12 * (hi - lo), bands: bands.concat(inGrid ? [] : []), xlabel: inGrid ? 'fraction of radius' : 'outside the flow grid', xfmt: (v) => v.toFixed(3) });
  }
  const tscale = () => flowInfo && flowInfo.ft ? 20 : 1; // flux-transport stars have cycles of about two diffusion times, so their time charts span 20 times longer
  // butterfly diagram: toroidal field at the base of the outer convection zone (or the top of the core) against latitude and time
  const bfly = (() => { const NC = 360; let cols = [], last = -1, flips = [], sign = 0;
    return { reset() { cols = []; last = -1; flips = []; sign = 0; }, push() { if (!snap || !flowInfo || !flowInfo.interfaces.length) return; if (snap.time - last < 0.0006 * tscale()) return; last = snap.time;
      const env = outerEnvelope(cur.star), f = env ? flowInfo.interfaces.reduce((a, b) => Math.abs(b.r - env.r0) < Math.abs(a.r - env.r0) ? b : a) : flowInfo.interfaces[0], i = nearestR(f.r + (env ? 0.015 : -0.0)), NT = snap.NT, c = new Float32Array(NT); for (let j = 0; j < NT; j++) c[j] = snap.B[i * NT + j];
      cols.push(c); if (cols.length > NC) cols.shift(); const v = c[Math.round(NT * 0.36)], s = Math.abs(v) > 1e-4 ? Math.sign(v) : 0; if (s && sign && s !== sign) flips.push(snap.time); if (s) sign = s; if (flips.length > 8) flips.shift(); },
      cycle() { return flips.length >= 3 ? 2 * (flips[flips.length - 1] - flips[0]) / (flips.length - 1) : 0; },
      draw(cv) { const dpr = 1, W = cv.clientWidth, H = cv.clientHeight; if (!W) return; if (cv.width !== W) { cv.width = W * dpr; cv.height = H * dpr; } const c = cv.getContext('2d'); c.fillStyle = '#0f121a'; c.fillRect(0, 0, W, H); if (!cols.length) return;
        let m = 1e-6; for (const q of cols) for (let j = 0; j < q.length; j++) m = Math.max(m, Math.abs(q[j])); const NT = cols[0].length, cw = (W - 30) / NC, ch = (H - 14) / NT;
        cols.forEach((q, x) => { for (let j = 0; j < NT; j++) { const v = q[j] / m, col = ramp(DIV, 0.5 + 0.5 * Math.sign(v) * Math.pow(Math.abs(v), 0.6)); c.fillStyle = 'rgb(' + (col[0] * 255 | 0) + ',' + (col[1] * 255 | 0) + ',' + (col[2] * 255 | 0) + ')'; c.fillRect(30 + x * cw, j * ch, cw + 0.6, ch + 0.6); } });
        c.fillStyle = '#8f9bb3'; c.font = '10px system-ui'; c.textBaseline = 'top'; c.fillText('90°N', 2, 1); c.fillText('0°', 2, (H - 14) / 2 - 5); c.fillText('90°S', 2, H - 26); const cy = this.cycle(), td = cur.star.conv_.tdiff;
        c.fillText('time →   ' + (cy ? 'full magnetic cycle about ' + fmt(cy, 2) + ' diffusion times' + (isFinite(td) ? ' (roughly ' + fmt(cy * td, 2) + ' years)' : '') : m < 0.02 ? 'field is weak or decaying' : 'no regular cycle yet'), 34, H - 12); } }; })();
  function pulsShape(ph, p) { const a = p.skew > 0.5 ? 0.16 : 0.42, t = ph < a ? -1 + 2 * ph / a : 1 - 2 * (ph - a) / (1 - a), r = Math.sin(2 * Math.PI * (ph - a - 0.02)); return { r: 1 + p.amp * r, t: 1 + p.dT * t }; }
  function drawLight() { const p = cur.star.puls; if (!p) return; const x = [], y = [], rr = []; for (let i = 0; i <= 200; i++) { const ph = i / 100 % 1, s = pulsShape(ph, p); x.push(i / 100); y.push(-2.5 * Math.log10(s.r * s.r * Math.pow(s.t, 4))); rr.push(s.r); }
    const lo = Math.min(...y), hi = Math.max(...y); plot($('clight'), { series: [{ x, y: y.map((v) => -v), color: '#ffd27a', label: 'brightness (magnitudes)' }, { x, y: rr.map((v) => -hi + (hi - lo) * (v - (1 - p.amp)) / (2 * p.amp)), color: '#67a9cf', dash: [3, 3], label: 'radius (scaled)' }], x0: 0, x1: 2, xlabel: 'pulsation phase (period ' + fmt(p.period) + ' days; shape illustrative)' }); }
  // ---- asteroseismology --------------------------------------------------------------------------------------------------------------
  const LCOL = ['#ffd27a', '#ef8a62', '#67a9cf', '#b06cff'], per = (nu) => { const s = 1e6 / nu; return s < 3600 ? fmt(s / 60, 3) + ' minutes' : s < 2 * 86400 ? fmt(s / 3600, 3) + ' hours' : fmt(s / 86400, 3) + ' days'; };
  function solarMatch(se) { let s = 0, c = 0; for (const [n, ...f] of self.SOLAR_MODES) f.forEach((obs, l) => { const md = se.modes.find((q) => q.l === l && q.n === n); if (obs && md) { s += (md.nu - obs) ** 2; c++; } }); return c ? { rms: Math.sqrt(s / c), n: c } : null; }
  function drawSeis() {
    const se = cur.seis, st = cur.star, el = $('seis'); if (!st) return;
    if (!se) { el.innerHTML = '<p class="note">' + (cur.seisErr ? 'The oscillation modes could not be computed for this model.' : 'Computing the oscillation modes…') + '</p>'; for (const id of ['cech', 'cspec', 'csound', 'cdrv']) plot($(id), { series: [], x0: 0, x1: 1, y0: 0, y1: 1 }); $('split').innerHTML = ''; $('drv').innerHTML = ''; $('drvnote').textContent = ''; $('soundnote').textContent = ''; return; }
    const g = (a, b) => '<tr><td>' + a + '</td><td>' + b + '</td></tr>', solarLike = se.numax < se.nuAc, nl = [0, 1, 2, 3].map((l) => se.modes.filter((q) => q.l === l).length);
    let h = '<table>' + g('Large frequency separation, from the radial modes', fmt(se.dnu, 4) + ' µHz') + g('The same from the scaling with mean density', fmt(se.dnuScal, 4) + ' µHz') +
      g('Frequency of maximum power (scaling relation)', solarLike ? fmt(se.numax, 4) + ' µHz (' + per(se.numax) + ')' : 'above the cut-off: no Sun-like oscillations expected') + g('Small separation between degree 0 and 2', se.d02 ? fmt(se.d02, 3) + ' µHz' : 'not available') +
      g('Acoustic cut-off at the surface', fmt(se.nuAc, 4) + ' µHz') + g('Sound travel time, centre to surface', fmt(se.T / 60, 3) + ' minutes') + g('Gravity-mode period spacing, degree 1', se.dPi1 ? fmt(se.dPi1, 3) + ' s (stable layers from ' + (se.gcav[0] * 100).toFixed(0) + ' to ' + (se.gcav[1] * 100).toFixed(0) + '% of the radius)' : 'no stable interior') +
      g('Radial fundamental mode', se.fund ? per(se.fund) : 'not found') + g('Modes found (degree 0, 1, 2, 3)', nl.join(', ')) + '</table>';
    let note = ''; if (st.puls && se.fund) note += 'Pulsation period from the model\'s own fundamental mode: ' + fmt(1e6 / se.fund / 86400, 3) + ' days (fitted formula used for the animation: ' + fmt(st.puls.period, 3) + ' days). ';
    if (cur.key === 'sun') { const mm = solarMatch(se); if (mm) note += 'Against the Sun\'s measured frequencies (BiSON, white dots in the échelle diagram): ' + mm.n + ' modes matched, typical difference ' + fmt(mm.rms, 2) + ' µHz. '; }
    if (se.warn.length) note += 'Not computed: ' + se.warn.join('; ') + '. '; if (se.envOnly && se.envOnly.length) note += 'For degree ' + se.envOnly.join(', ') + ' only the envelope sound-wave modes are computed; in the real star each is split into about ' + se.envOnly.map((l) => fmt(se.mixPerOrder[l], 2)).join(', ') + ' mixed modes per radial order by gravity waves in the core. ';
    el.innerHTML = h + (note ? '<p class="note">' + note + '</p>' : '');
    // echelle diagram
    const dn = se.dnu || se.dnuAs, ser = [0, 1, 2, 3].map((l) => { const q = se.modes.filter((v) => v.l === l); return { x: q.map((v) => v.nu % dn), y: q.map((v) => v.nu), color: LCOL[l], dots: 2.6, label: 'degree ' + l }; }).filter((q) => q.x.length);
    if (cur.key === 'sun') { const x = [], y = []; for (const [, ...f] of self.SOLAR_MODES) for (const v of f) if (v) { x.push(v % dn); y.push(v); } ser.push({ x, y, color: '#ffffff', dots: 1.1, label: 'measured (BiSON)' }); }
    const ys = se.modes.map((q) => q.nu); plot($('cech'), { series: ser, x0: 0, x1: dn, y0: Math.min(...ys) - dn, y1: Math.max(...ys) + dn, xlabel: 'frequency modulo ' + fmt(dn, 4) + ' µHz', ylabel: 'frequency (µHz)' });
    // mixed modes one by one: period difference between neighbours, period echelle, coupling read off the dips
    { const box = $('mixbox'), sd = [], sp = [], dc = ['#ffd27a', '#7fd4ff']; let mnote = '', f0 = 1e300, f1 = 0;
      for (const l of [1, 2]) { const q = se.modes.filter((v) => v.l === l && !v.env).sort((a, b) => a.nu - b.nu), dPi = se.dPi1 * Math.SQRT2 / Math.sqrt(l * (l + 1)); if (q.length < 8 || !(se.mixPerOrder[l] > 1.5) || !dPi) continue;
        const x = [], y = []; for (let i = 0; i + 1 < q.length; i++) { x.push(0.5 * (q[i].nu + q[i + 1].nu)); y.push(1e6 / q[i].nu - 1e6 / q[i + 1].nu); } f0 = Math.min(f0, q[0].nu); f1 = Math.max(f1, q[q.length - 1].nu);
        sd.push({ x, y, color: dc[l - 1], label: 'degree ' + l }, { x, y, color: dc[l - 1], dots: 2 }, { x: [0, 1e9], y: [dPi, dPi], color: dc[l - 1], dash: [4, 4], w: 1 });
        sp.push({ x: q.map((v) => (1e6 / v.nu / dPi) % 1), y: q.map((v) => v.nu), color: dc[l - 1], dots: 2.4, label: 'degree ' + l });
        if (q.every((v) => v.core !== undefined)) sd.push({ x, y: x.map((_, i) => 0.5 * (q[i].core + q[i + 1].core) * dPi), color: '#8f9bb3', w: 1 });
        // coupling from the most envelope-like mode of each radial order: its core share of the energy is 1 / (1 + 1 / (q N)), N = mixed modes per radial order there
        const qs = []; let far = 0, nf = 0; for (let i = 1; i + 1 < q.length; i++) { const z = q[i].core; if (z < 0.8 && z <= q[i - 1].core && z <= q[i + 1].core) qs.push(z / ((1 - z) * se.dnu * 1e-6 / (dPi * q[i].nu * q[i].nu * 1e-12))); }
        for (let i = 0; i < y.length; i++) if (Math.min(q[i].core, q[i + 1].core) > 0.9) { far += y[i]; nf++; }
        mnote += 'Degree ' + l + ': ' + q.length + ' mixed modes, spacing of the gravity waves alone ' + fmt(dPi, 3) + ' s (dashed), mean spacing between core-dominated modes ' + (nf ? fmt(far / nf, 3) + ' s' : 'not available') + ', ' + qs.length + ' envelope-like modes' + (qs.length ? ', coupling between core and envelope about ' + fmt(qs.reduce((a, b) => a + b, 0) / qs.length, 2) + ' (an upper estimate: the mode nearest each sound wave is rarely exactly on it)' : '') + '. '; }
      box.hidden = !sd.length; if (sd.length) { plot($('cmixdp'), { series: sd, x0: f0, x1: f1, xlabel: 'frequency (µHz)', ylabel: 'period spacing (s)' }); plot($('cmixech'), { series: sp, x0: 0, x1: 1, y0: f0, y1: f1, xlabel: 'period modulo the gravity-wave spacing (fraction)', ylabel: 'frequency (µHz)' });
        $('mixnote').textContent = mnote + 'Each point is the period difference between two neighbouring modes. It drops where a mode is shared with a sound wave in the envelope; the grey line is the spacing expected from each pair\'s core share of the energy alone. The remaining zigzag, repeating every three modes or so, is real for this model and does not go away on a finer mesh: its composition changes in sharp steps, which gravity waves partly reflect from. Real red giants have smoother interiors and mostly smooth spacings, so the échelle here is scattered where theirs shows a clean ridge. The core is inert and at one temperature, so the numbers are indicative.'; } }
    // power spectrum: Lorentzian peaks under a Gaussian envelope around the frequency of maximum power
    { const c0 = solarLike ? se.numax : (ys[0] + ys[ys.length - 1]) / 2, wd = solarLike ? 0.28 * se.numax : (ys[ys.length - 1] - ys[0]) / 2.5, x0 = Math.max(0, c0 - 2.6 * wd), x1 = c0 + 2.6 * wd, N = 900, x = [], y = [], gam = Math.max(dn / 90, (x1 - x0) / N * 1.5), vis = [1, 1.5, 0.5, 0.05];
      for (let i = 0; i < N; i++) { const nu = x0 + (x1 - x0) * i / (N - 1); let p = 0; for (const q of se.modes) { const d = (nu - q.nu) / gam; if (Math.abs(d) < 60) p += vis[q.l] * Math.exp(-0.5 * ((q.nu - c0) / wd) ** 2) / (1 + d * d); } x.push(nu); y.push(p); }
      plot($('cspec'), { series: [{ x, y, color: '#ffd27a' }], x0, x1, y0: 0, y1: Math.max(...y) * 1.08, xlabel: 'frequency (µHz); peak heights illustrative', ylabel: 'power' }); }
    // sound speed
    { const S = self.SOLAR_MODEL_S, sx = [], sc = []; for (let i = 0; i < S.length; i += 3) { sx.push(S[i]); sc.push(S[i + 1]); } const ser2 = [{ x: se.prof.x, y: se.prof.c, color: '#ffd27a', label: 'this model' }, { x: sx, y: sc, color: '#8f9bb3', dash: [4, 3], label: 'reference solar model (Model S)' }];
      { // driving and damping by heat flow (seismo.js, drive): growth per cycle of the lowest radial modes, and where in the star it is gained or lost
        const dv = se.drive || [], pc = (v) => (v >= 0 ? '+' : '−') + (Math.abs(v) >= 1e-3 ? fmt(Math.abs(v) * 100, 2) + '%' : (Math.abs(v) * 100).toExponential(1) + '%'), word = { driven: 'grows', damped: 'dies away', convective: 'undecided' };
        if (!dv.length) { $('drv').innerHTML = '<p class="note">No radial modes to test.</p>'; plot($('cdrv'), { series: [], x0: 0, x1: 1, y0: 0, y1: 1 }); $('drvnote').textContent = ''; }
        else { $('drv').innerHTML = '<table><tr><th>Radial mode</th><th>Period</th><th>Per cycle</th><th>Deep</th><th>He zone</th><th>H zone</th><th>Result</th></tr>' +
            dv.map((q) => { const c = 1e6 / q.nu, d = c / 86400; return '<tr><td>' + (q.n === 1 ? 'fund.' : 'overtone ' + (q.n - 1)) + '</td><td>' + (d >= 0.1 ? fmt(d, 3) + ' d' : fmt(d * 1440, 3) + ' min') + '</td><td>' + pc(q.perCycle) + '</td><td>' + pc((q.parts.core + q.parts.deep) * c) + '</td><td>' + pc(q.parts.he2 * c) + '</td><td>' + pc(q.parts.h * c) + '</td><td>' + word[q.verdict] + '</td></tr>'; }).join('') + '</table>';
          const q0 = dv[0], k = q0.logT.findIndex((v) => v < 5.7), x = q0.logT.slice(Math.max(k, 0)), y = q0.cum.slice(Math.max(k, 0)).map((v) => v * 100);
          plot($('cdrv'), { series: [{ x, y, color: '#ffd27a', label: 'fundamental: growth gathered from the centre out' }], x0: Math.max(...x), x1: Math.min(...x), xlabel: 'log temperature (K); surface at the right', ylabel: '% per cycle' });
          const grow = dv.filter((q) => q.verdict === 'driven'), cv = dv[0].verdict === 'convective', rule = st.puls ? 'The rule of thumb used for the animation calls this star a pulsator (' + st.puls.kind + ').' : 'The rule of thumb used for the animation calls this star stable.';
          $('drvnote').textContent = (cv ? 'Convection carries most of the heat where the gas stops holding it back (near ' + fmt(q0.Ttrans, 2) + ' K), and this calculation holds convection fixed, so it cannot say whether these modes grow or die. ' + (st.puls ? 'Pulsators this cool are driven inside those convective layers, which this calculation cannot test. ' : 'In stars like the Sun such modes are damped and kept ringing by the noise of convection. ')
            : grow.length ? 'Self-excited: ' + grow.length + ' of the ' + dv.length + ' lowest radial modes grow, by heat dammed up in the ' + (grow[0].parts.he2 > grow[0].parts.h ? 'helium' : 'hydrogen') + ' ionisation zone during compression and released on expansion. '
            : 'All ' + dv.length + ' lowest radial modes die away: the damping in the deep layers outweighs what the ionisation zones give. ') + rule +
            ' Columns: change of amplitude per cycle, and the shares from the deep layers, the helium zone and the hydrogen zone. Method: the motion is the adiabatic mode; the heat equation is solved for the entropy change it forces, with convection held fixed. It cannot find the cool edge of the instability strip, which convection sets, and the rates are first estimates. Helium zone: 25,000 to 70,000 K; hydrogen zone: cooler than that.'; } }
      plot($('csound'), { series: ser2, x0: 0, x1: 1, ylog: true, decades: 2.5, bands: zoneBands(st, (i) => st.x[i]), xlabel: 'fraction of radius', ylabel: 'km/s' });
      let worst = 0, wx = 0, sum = 0, n = 0; for (let i = 0; i < sx.length; i++) if (sx[i] > 0.05 && sx[i] < 0.95) { const d = interp(se.prof.x, se.prof.c, sx[i]) / sc[i] - 1; sum += d * d; n++; if (Math.abs(d) > Math.abs(worst)) { worst = d; wx = sx[i]; } }
      $('soundnote').textContent = cur.key === 'sun' ? 'Between 5% and 95% of the radius this model differs from the reference solar model by ' + fmt(Math.sqrt(sum / n) * 100, 2) + '% on average, most at ' + (wx * 100).toFixed(0) + '% of the radius (' + (worst > 0 ? '+' : '') + fmt(worst * 100, 2) + '%).' : 'The dashed line is the Sun, for scale.'; }
    modeMenus();
  }
  // rotational splitting of the modes near the frequency of maximum power, from the flow model's rotation (kernel of Hansen, Cox & Van Horn 1977 as written by Christensen-Dalsgaard)
  const plm = (l, m, t) => { const c = Math.cos(t), s = Math.sin(t); return l === 1 ? (m ? s : c) : l === 2 ? (m === 0 ? (3 * c * c - 1) / 2 : m === 1 ? 3 * c * s : 3 * s * s) : (m === 0 ? (5 * c * c * c - 3 * c) / 2 : m === 1 ? 1.5 * s * (5 * c * c - 1) : m === 2 ? 15 * c * s * s : 15 * s * s * s); };
  function splitOf(k, m, omega) { // d(omega)/m in units of the mean rotation rate; omega(x, j) is the rotation rate, or null for uniform rotation
    const NT = snap.NT, l = k.l, L2 = l * (l + 1); let num = 0, den = 0, nrm = 0; const ang = [];
    for (let j = 0; j < NT; j++) { const t = snap.th[j], P = plm(l, m, t), dP = (plm(l, m, t + 1e-4) - plm(l, m, t - 1e-4)) / 2e-4, sn = Math.sin(t); ang.push([P * P * sn, (dP * dP + m * m * P * P / (sn * sn)) * sn, -2 * P * dP * Math.cos(t)]); nrm += P * P * sn; }
    for (let i = 1; i < k.x.length; i++) { const dx = k.x[i] - k.x[i - 1], a = 0.5 * (k.a[i] + k.a[i - 1]), b = 0.5 * (k.b[i] + k.b[i - 1]), c = 0.5 * (k.c[i] + k.c[i - 1]), xm = 0.5 * (k.x[i] + k.x[i - 1]); den += (a + L2 * b) * dx * nrm; const ir = omega ? nearestR(xm) : 0;
      for (let j = 0; j < NT; j++) num += (omega ? snap.Om[ir * NT + j] : 1) * ((a - 2 * c) * ang[j][0] + b * ang[j][1] + b * ang[j][2]) * dx; }
    return num / den; }
  function drawSplit() {
    const se = cur.seis, st = cur.star, el = $('split'); if (!se || !st) return; if (!snap || !se.kern.length || !isFinite(st.rot.period)) { el.innerHTML = '<p class="note">' + (se.kern.length ? 'Waiting for the flow model.' : 'No non-radial modes were computed for this star, so there is nothing to split.') + '</p>'; return; }
    const nuRot = 1e9 / (st.rot.period * 86400), ks = se.kern.filter((k) => k.l <= 2).sort((a, b) => Math.abs(a.nu - se.numax) - Math.abs(b.nu - se.numax)).slice(0, 6).sort((a, b) => a.nu - b.nu);
    let h = '<table><tr><th>Mode</th><th>Frequency</th><th>Splitting per order, flow model</th><th>If the star turned as one</th></tr>';
    for (const k of ks) h += '<tr><td>degree ' + k.l + '</td><td>' + fmt(k.nu, 5) + ' µHz</td><td>' + fmt(splitOf(k, 1, true) * nuRot, 3) + ' nHz</td><td>' + fmt(splitOf(k, 1, false) * nuRot, 3) + ' nHz</td></tr>';
    el.innerHTML = h + '</table><p class="note">Each non-radial mode is split by rotation into 2 × degree + 1 peaks this far apart. Mean rotation rate: ' + fmt(nuRot, 3) + ' nHz. The splitting weighs the rotation where the mode has its energy, so differences between the two columns come from the flow model\'s rotation profile.</p>';
  }
  // ---- evolution on the main sequence -----------------------------------------------------------------------------------------------
  let evoTrack = [], evoStop = false;
  function ageText(yr) { return yr >= 1e9 ? fmt(yr / 1e9, 3) + ' billion years' : fmt(yr / 1e6, 3) + ' million years'; }
  function drawEvo() { const t = evoTrack; if (t.length < 2) { const cv = $('cevo'), c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); return; } const x = t.map((o) => o.age / 1e9);
    plot($('cevo'), { series: [{ x, y: t.map((o) => o.L / t[0].L), color: '#ffd27a', label: 'brightness' }, { x, y: t.map((o) => o.R / t[0].R), color: '#67a9cf', label: 'radius' }, { x, y: t.map((o) => o.Teff / t[0].Teff), color: '#ef8a62', label: 'temperature' }, { x, y: t.map((o) => o.Xc / Math.max(t[0].Xc, 1e-9)), color: '#9ad17a', dash: [3, 3], label: 'core hydrogen' }], x0: 0, x1: x[x.length - 1], xlabel: 'age (billion years); each curve relative to its value at birth' }); }
  async function evolveStar(mode) {
    if (pending) return; if (cur.giant || cur.p.co > 0) { $('evonote').textContent = 'Only hydrogen-burning stars can be evolved here: pick a main-sequence star.'; return; }
    let age = mode === 'end' ? 1e12 : +$('eage').value * 1e9; const birth = mode === 'birth' || (mode === 'end' && !cur.p.xq) || !cur.p.xq; if (!(age > 0)) return;
    if (!birth && mode === 'on' && age <= (cur.p.age || 0)) { $('evonote').textContent = 'This model is already ' + ageText(cur.p.age || 0) + ' old: enter a greater age, or evolve from birth.'; return; }
    pending = true; if (birth) evoTrack = []; $('status').textContent = 'evolving…';
    const t0 = Date.now(), stopB = $('evstop'); let m = null, p = cur.p, u = cur.u, first = birth; evoStop = false; stopB.style.display = '';
    for (;;) { const r = await ask({ cmd: 'evolve', p, u, age, birth: first, steps: 3 }); if (!r.ok) break; m = r; p = r.p; u = r.u; first = false; if (r.why !== 'paused') break; if (evoStop) { m.why = 'stopped by you'; break; } } // a few steps at a time, so that it can be stopped
    pending = false; stopB.style.display = 'none';
    if (!m) { $('status').textContent = 'No newborn star found for these settings.'; return; } m.ms = Date.now() - t0;
    adopt(m); const st = m.star, n = st.L.length; $('status').textContent = 'evolved in ' + (m.ms / 1000).toFixed(1) + ' s';
    $('evonote').textContent = 'Stopped at ' + ageText(m.p.age) + ' (' + m.why + '): radius ' + fmt(st.R / Rsun, 4) + ' Suns, brightness ' + fmt(st.L[n - 1] / Lsun, 4) + ' Suns, ' + fmt(st.Teff, 4) + ' K, core hydrogen ' + fmt(m.p.Xc, 3) + '. No settling of helium, no mass loss, no mixing beyond convective boundaries. Moving the mass, metals or hydrogen sliders leaves this track.'; drawEvo();
  }
  async function fitStar() {
    if (pending) return; const dnu = +$('fdnu').value, numax = +$('fnumax').value, teff = +$('fteff').value, el = $('fitnote'); if (cur.giant) { el.textContent = 'Fitting works on full models, not on the red giant and AGB envelope models.'; return; } if (!(dnu > 0 && numax > 0 && teff > 0)) { el.textContent = 'Enter three positive numbers.'; return; }
    pending = true; $('status').textContent = 'fitting…'; el.textContent = 'Fitting…'; const m = await ask({ cmd: 'fit', p: cur.p, u: cur.u, dnu, numax, teff }); pending = false; const f = m.fit;
    if (!m.ok) { $('status').textContent = 'ready'; el.textContent = f ? 'The scaling relations give ' + fmt(f.M, 3) + ' Suns and ' + fmt(f.R, 3) + ' solar radii, which the model could not reach from this star. Try starting from a preset nearer in mass.' : 'The fit failed.'; return; }
    adopt(m); $('status').textContent = 'fitted in ' + (m.ms / 1000).toFixed(1) + ' s';
    el.textContent = 'Scaling relations: ' + fmt(f.M, 3) + ' Suns, ' + fmt(f.R, 3) + ' solar radii. Model: radius ' + fmt(f.Rmodel, 3) + ' with core hydrogen left ' + fmt(f.Xc, 3) + (f.ok ? '.' : ' (the radius could not be matched by changing the core hydrogen alone).') + ' Compare the model\'s own large separation above with the value you entered.';
  }
  // ---- the chosen oscillation mode: menus, its shape with depth -------------------------------------------------------------------------
  let modeReq = 0;
  function modeMenus(changed) {
    const se = cur.seis, dg = $('mdeg'), keep = dg.value, have = se ? [0, 1, 2, 3].filter((l) => se.modes.some((q) => q.l === l)) : [];
    dg.innerHTML = '<option value="">none</option>' + have.map((l) => '<option value="' + l + '">' + (l ? 'degree ' + l + (l === 1 ? ' (two halves)' : l === 2 ? ' (four sectors or bands)' : '') : 'radial (whole star swells and shrinks)') + '</option>').join(''); dg.value = keep; if (dg.value !== keep) dg.value = '';
    const l = dg.value === '' ? -1 : +dg.value, show = l >= 0; $('mnl').hidden = !show; $('mml').hidden = !(l > 0); $('mhint').hidden = !show; if (!show) { view.modeSel = null; view.modeFn = null; drawMode(); return; }
    const list = se.modes.filter((q) => q.l === l), mn = $('mn'), kn = mn.value; mn.innerHTML = list.map((q, i) => '<option value="' + i + '">' + (q.env ? 'envelope mode ' + q.n : l === 0 || q.ng === 0 ? 'overtone ' + q.n : q.core > 0.8 ? 'mixed, mostly core' : 'mixed, reaches surface') + ' · ' + fmt(q.nu, 5) + ' µHz · ' + per(q.nu) + '</option>').join('');
    if (changed || !(kn in list)) { let b = 0; const t = se.numax < se.nuAc && l > 0 ? se.numax : list[0].nu; list.forEach((q, i) => { if (Math.abs(q.nu - t) < Math.abs(list[b].nu - t)) b = i; }); mn.value = b; } else mn.value = kn;
    const mm = $('mm'), km = mm.value; mm.innerHTML = ''; for (let m = -l; m <= l; m++) mm.innerHTML += '<option value="' + m + '">' + m + (m === 0 ? ' (bands, standing)' : m > 0 ? ' (runs with the rotation)' : ' (runs against the rotation)') + '</option>'; mm.value = changed || Math.abs(+km) > l || km === '' ? Math.min(l, 1) : km;
    pickMode();
  }
  function pickMode() { const se = cur.seis, l = +$('mdeg').value, q = se && se.modes.filter((v) => v.l === l)[+$('mn').value]; if (!q || $('mdeg').value === '') return; view.modeSel = [l, l ? +$('mm').value : 0, q]; view.modeFn = null; modeReq = ++reqId; seisW.postMessage({ cmd: 'mode', id: modeReq, star: seisId, l, nu: q.nu , env: q.env || 0 }); drawMode(); }
  // ---- Rossby and inertial waves: slow waves restored by the Coriolis force. Frequencies in the frame turning with the equator. -------
  // Measured on the Sun: Loeptien et al. 2018 (equatorial, frame at 453.1 nHz) and Gizon et al. 2021, table A.1 (Carrington frame, 456.0 nHz; flow speeds).
  const ROS = { eq: { 4: -194, 5: -157, 6: -129, 7: -112, 8: -90, 9: -86, 10: -75, 11: -75, 12: -59, 13: -40, 14: -56, 15: -47 }, eqRef: 453.1, eqV: { 3: 1.5, 4: 1.6, 5: 1.0, 6: 1.3, 7: 1.5, 8: 2.0, 9: 1.1, 10: 1.4 },
    hl: { 1: [-86.3, 9.8], 2: [-151.1, 3.4], 3: [-224.7, 1.8] }, cl: { 1: [-37, 1.3], 2: [-61, 1.1] }, carr: 456.0 };
  const ROSM = { 1: [3, 15], 2: [1, 3], 3: [1, 2], 4: [8, 14], 5: [4, 12] }, isSun = () => cur.key === 'sun' || cur.key === 'sunevo';
  function rosEq() { const st = cur.star; return st && isFinite(st.rot.period) ? 1e9 / (st.rot.period * 86400) * (snap ? view.phaseRate[0] : 1) : NaN; } // equator's rotation rate, nHz
  function rosFreq(k, m) { // frequency over the equator's rotation rate; null where nothing here gives one
    if (k === 1) return -2 / (m + 1); if (k === 2) return ROS.hl[m][0] / ROS.carr; if (k === 3) return ROS.cl[m][0] / ROS.carr; if (k === 4) return -6 / (m + 1); return null; }
  function rosCrit(k, m) { const f = rosFreq(k, m), [c0, c2, c4] = view.phaseRate; if (f === null || !snap) return 0; const want = f / m * c0; // where the surface turns as fast as the pattern drifts
    for (let i = 1; i <= 900; i++) { const s2 = (i / 900) ** 2; if (c2 * s2 + c4 * s2 * s2 <= want) return i / 900; } return 0; }
  function rosMenus(changed) {
    const k = +$('rkind').value, rm = $('rm'); $('rml').hidden = $('rhint').hidden = !k; if (k && changed) { rm.innerHTML = ''; for (let m = ROSM[k][0]; m <= ROSM[k][1]; m++) rm.innerHTML += '<option>' + m + '</option>'; rm.value = k === 1 ? 5 : k === 4 ? 10 : k === 5 ? 8 : 1; }
    view.ros = k ? [k, +rm.value] : null; view.rphase = 0; drawRos(); }
  function drawRos() {
    const cv = $('cros'), st = cur.star; if (!cv || !st || !view) return; const Oe = rosEq(), nt = $('rosnote');
    if (!isFinite(Oe)) { plot(cv, { series: [], x0: 0, x1: 16, y0: -1, y1: 0, xlabel: 'the star does not rotate' }); nt.textContent = 'These waves exist only on a rotating star.'; return; }
    const xs = [], ys = [], hx = [], hy = []; for (let m = 1; m <= 16; m += 0.25) { xs.push(m); ys.push(-2 * Oe / (m + 1)); } for (let m = 8; m <= 14; m++) { hx.push(m); hy.push(-6 * Oe / (m + 1)); }
    const ser = [{ x: xs, y: ys, color: '#ffd27a', label: 'equatorial' }, { x: hx, y: hy, color: '#c58af9', dash: [4, 3], label: 'fast retrograde' }];
    ser.push({ x: [1, 2, 3], y: [1, 2, 3].map((m) => ROS.hl[m][0] / ROS.carr * Oe), color: '#7fd4ff', dots: 2.5, label: 'high-lat.' }); ser.push({ x: [1, 2], y: [1, 2].map((m) => ROS.cl[m][0] / ROS.carr * Oe), color: '#8be28b', dots: 2.5, label: 'critical-lat.' });
    if (isSun()) { const k = Object.keys(ROS.eq); ser.push({ x: k.map(Number), y: k.map((m) => ROS.eq[m]), color: '#ffffff', dots: 1.8, label: 'measured' }); }
    const sel = view.ros, f = sel && rosFreq(sel[0], sel[1]); if (sel && f !== null) ser.push({ x: [sel[1]], y: [f * Oe], color: '#ff6b6b', dots: 4.5 });
    plot(cv, { series: ser, x0: 0, x1: 16.5, y0: -0.78 * Oe, y1: 0.04 * Oe, xlabel: 'order m (waves around the star)', ylabel: 'nHz, against the rotation', legend: true });
    let t = 'Equator turns at ' + fmt(Oe, 4) + ' nHz' + (snap ? ' (flow model)' : '') + (isSun() ? '; the Sun\'s is 453.1' : '') + '. Frequencies are in the frame turning with the equator; negative means the pattern drifts against the rotation. ';
    if (isSun()) { let n = 0, q = 0; for (const m in ROS.eq) { const d = -2 * Oe / (+m + 1) - ROS.eq[m]; q += d * d; n++; } t += 'The formula with this model\'s rotation differs from the 12 measured equatorial modes by ' + fmt(Math.sqrt(q / n), 2) + ' nHz on average (their error bars are 3 to 10 nHz). '; }
    if (sel) { const [k, m] = sel, name = ['', 'Equatorial Rossby wave', 'High-latitude wave', 'Critical-latitude wave', 'High-frequency retrograde wave', 'Thermal Rossby wave'][k], cr = rosCrit(k, m), v = k === 1 ? ROS.eqV[m] : k === 2 ? ROS.hl[m][1] : k === 3 ? ROS.cl[m][1] : 0;
      t += name + ', m = ' + m + ': ' + (f === null ? 'runs with the rotation; no frequency is computed here, and the drift shown is only illustrative. ' : fmt(f * Oe, 3) + ' nHz, one cycle every ' + fmt(1e9 / Math.abs(f * Oe) / 86400, 3) + ' days; the pattern slips once around the star in ' + fmt(m * 1e9 / Math.abs(f * Oe) / 86400, 3) + ' days. ');
      if (cr > 0 && cr < 1) t += 'Critical latitude (where the surface turns as fast as the pattern drifts) in this model: ' + fmt(Math.asin(cr) * 180 / Math.PI, 2) + '°. '; else if (f !== null) t += 'This model\'s surface rotation never falls far enough toward the poles to give this wave a critical latitude. '; if (v) t += 'Flow speed measured on the Sun: about ' + v + ' m/s. ';
      t += k === 1 ? 'Frequency from the textbook formula and this model\'s rotation; pattern is the sectoral one (degree equal to order). ' : k === 2 ? 'Frequency is the one measured on the Sun (Gizon et al. 2021), scaled with the rotation rate; the spiral is drawn, not solved. ' : k === 3 ? 'Frequency is the one measured on the Sun (Gizon et al. 2021), scaled with the rotation rate; the pattern is drawn at this model\'s critical latitude, not solved. '
        : k === 4 ? 'Seen on the Sun for m above 7, at roughly three times the Rossby frequency (Hanson et al. 2022); the factor 3 is that rough figure, and the pattern (degree m + 1, opposite in the two hemispheres) is drawn, not solved. ' : 'Predicted by models of rotating convection; drawn only. '; }
    else t += 'Pick a wave in the left panel to see it on the star. ';
    t += 'Chart: the line is −2Ω/(m+1) for equatorial Rossby waves; dashed is three times that' + (isSun() ? '; white dots are the Sun\'s measured equatorial modes (Löptien et al. 2018)' : '') + '. ';
    nt.textContent = t + 'Only the equatorial family is computed; the others need a solver for waves in a rotating convection zone, which this page does not have.'; }
  // ---- transition maps from precomputed main-sequence tracks (tools/grid.js): thinning outer convection zone, convective core, pp against CNO ----
  function drawGrid() {
    const G = self.GRID_DATA, ce = $('cgenv'), cc = $('cgcno'), st = cur.star; if (!G || !ce || !st) return; const sg = +$('gstage').value, cols = ['#7fd4ff', '#ffd27a', '#ff8a65'], Zs = [...new Set(G.map((r) => r[1]))].sort((a, b) => a - b), se = [], sc = []; let note = '';
    const cross = (rows, col, v, down) => { for (let i = 1; i < rows.length; i++) { const a = rows[i - 1][col], b = rows[i][col]; if (down ? a >= v && b < v : a < v && b >= v) { const f = down && a > 0 && b > 0 ? Math.log(a / v) / Math.log(a / b) : (v - a) / (b - a); return rows[i - 1][2] + f * (rows[i][2] - rows[i - 1][2]); } } return null; };
    Zs.forEach((Z, k) => { const rows = G.filter((r) => r[0] === sg && r[1] === Z).sort((a, b) => a[2] - b[2]); if (rows.length < 2) return; const en = rows.filter((r) => r[11] > 0);
      se.push({ x: en.map((r) => r[2]), y: en.map((r) => r[11]), color: cols[k % 3], label: 'metals ' + Z }); sc.push({ x: rows.map((r) => r[2]), y: rows.map((r) => r[9]), color: cols[k % 3], label: 'metals ' + Z });
      const me = cross(rows, 11, 1e-3, true), mc = cross(rows, 13, 0.001, false), mh = cross(rows, 9, 0.5, false), tk = me && rows.reduce((a, r) => Math.abs(r[2] - me) < Math.abs(a[2] - me) ? r : a);
      note += 'Metals ' + Z + ': outer convection zone falls below a thousandth of the star\'s mass at ' + (me ? fmt(me, 3) + ' Suns (about ' + fmt(tk[7], 3) + ' K)' : 'no mass on this chart') + '; a convective core appears at ' + (mc ? fmt(mc, 3) + ' Suns' : 'no mass on this chart') + '; the CNO cycle gives half the energy at ' + (mh ? fmt(mh, 3) + ' Suns' : 'no mass on this chart') + '. '; });
    const M = st.M / Msun, env = st.zones.filter((q) => q.conv && q.cause === 'envelope').pop(); if (M >= 0.9 && M <= 1.6) { if (env) se.push({ x: [M], y: [env.m1 - env.m0], color: '#ffffff', dots: 4, label: 'this star' }); sc.push({ x: [M], y: [st.burn.cno], color: '#ffffff', dots: 4, label: 'this star' }); }
    plot(ce, { series: se, x0: 0.9, x1: 1.6, ylog: true, y0: 1e-6, y1: 0.1, xlabel: 'mass (Suns)', ylabel: 'mass in outer convection zone', legend: true }); plot(cc, { series: sc, x0: 0.9, x1: 1.6, y0: 0, y1: 1, xlabel: 'mass (Suns)', ylabel: 'CNO share of the energy', legend: true });
    $('gridnote').textContent = note + 'From ' + G.length + ' models on main-sequence tracks evolved without rotation, helium rising with metals; masses every 0.05 Suns' + (sg ? '. Tracks with a convective core that did not reach this stage are left out.' : ', every 0.025 below 1.4.'); }
  function drawMode() {
    const cv = $('cmode'), f = view && view.modeFn, sel = view && view.modeSel, st = cur.star; if (!cv) return;
    if (!f || !sel || !st) { plot(cv, { series: [], x0: 0, x1: 1, y0: -1, y1: 1, xlabel: sel ? 'computing the mode…' : 'no mode chosen' }); $('modenote').textContent = sel ? 'Computing the mode…' : 'Pick an oscillation in the left panel to see how it moves the star at each depth.'; return; }
    const q = sel[2], mx = Math.max(...f.xr.map(Math.abs)), hx = Math.max(...f.xh.map(Math.abs), 1e-30), ser = [{ x: f.x, y: f.er, color: '#ffd27a', label: 'in-and-out, by energy' }, { x: f.x, y: f.xr.map((v) => v / mx), color: '#67a9cf', dash: [3, 3], label: 'in-and-out' }];
    if (sel[0] > 0) ser.push({ x: f.x, y: f.xh.map((v) => v / Math.max(mx, hx)), color: '#b06cff', dash: [1, 3], label: 'sideways' });
    plot(cv, { series: ser, x0: 0, x1: 1, y0: -1.1, y1: 1.25, bands: zoneBands(st, (i) => st.x[i]), xlabel: 'fraction of radius (shaded: convective)' });
    let half = 0, tot = 0; for (let i = 1; i < f.x.length; i++) tot += f.er[i] * f.er[i] * (f.x[i] - f.x[i - 1]); for (let i = 1, a = 0; i < f.x.length; i++) { a += f.er[i] * f.er[i] * (f.x[i] - f.x[i - 1]); if (a >= 0.5 * tot) { half = f.x[i]; break; } }
    let sp = ''; if (sel[0] > 0 && sel[1] !== 0 && snap && cur.seis && isFinite(st.rot.period)) { const k = cur.seis.kern.find((v) => v.l === sel[0] && Math.abs(v.nu - q.nu) < 1e-6); if (k) sp = ' Rotation shifts this order by ' + fmt(sel[1] * splitOf(k, Math.abs(sel[1]), true) * 1e9 / (st.rot.period * 86400), 3) + ' nHz.'; }
    $('modenote').textContent = (sel[0] ? 'Degree ' + sel[0] + ', order ' + sel[1] : 'Radial mode') + ', ' + fmt(q.nu, 5) + ' µHz (one swing every ' + per(q.nu) + '), ' + f.nodes + ' node shell' + (f.nodes === 1 ? '' : 's') + ' where the in-and-out motion vanishes. Half of the mode\'s energy lies inside ' + (half * 100).toFixed(0) + '% of the radius.' + (sel[0] > 0 && q.ng > 0 ? ' It is a mixed mode: a sound wave in the envelope joined to a gravity wave in the stable core.' : '') + sp + ' On screen one swing takes 3 seconds.';
  }
  function drawHR() {
    const xs = [], ys = [], texts = []; for (const [k, name] of PRESETS) { const c = cache[k]; if (!c) continue; const s = c.star; xs.push(s.Teff); ys.push(s.L[s.L.length - 1] / Lsun); texts.push({ s: name.split(' (')[0], x: s.Teff, y: s.L[s.L.length - 1] / Lsun, dx: 5, dy: -5, color: '#8f9bb3' }); }
    const st = cur.star, series = [{ x: xs, y: ys, color: '#67a9cf', dots: 2.5 }]; if (st) series.push({ x: [st.Teff], y: [st.L[st.L.length - 1] / Lsun], color: '#ffd27a', dots: 5 });
    const strip = [{ x: [Math.pow(10, 3.925 - 0.035 * 0.7), Math.pow(10, 3.925 - 0.035 * 4)], y: [5, 1e4], color: '#555e75', dash: [4, 3] }, { x: [Math.pow(10, 3.84 - 0.035 * 0.7), Math.pow(10, 3.84 - 0.035 * 4)], y: [5, 1e4], color: '#555e75', dash: [4, 3] }];
    plot($('chr'), { series: strip.concat(series), x0: 150000, x1: 2500, xlog: true, ylog: true, y0: 0.05, y1: 2e6, texts, xlabel: 'surface temperature (K); dashed: instability strip', ylabel: 'brightness (Suns)', xfmt: (v) => fmt(v) });
  }
  // ---- rotation differences, shear stress and the tachocline slope ---------------------------------------------------------------------
  const jLat = (lat) => clamp(Math.round((90 - lat) / 180 * snap.NT - 0.5), 0, snap.NT - 1), omAt = (r, lat) => snap.Om[nearestR(r) * snap.NT + jLat(lat)];
  function slopeAt(t, lat) { const NT = snap.NT, j = jLat(lat); let m = 0; for (let i = 1; i < snap.NR - 1; i++) if (Math.abs(snap.rc[i] - t.r) < 0.08) { const g = (snap.Om[(i + 1) * NT + j] - snap.Om[(i - 1) * NT + j]) / (snap.rc[i + 1] - snap.rc[i - 1]); if (Math.abs(g) > Math.abs(m)) m = g; } return m; } // steepest change of rotation rate with radius
  function drawShear() {
    const st = cur.star, el = $('shear'); if (!snap || !st || !isFinite(st.rot.period)) { el.innerHTML = '<p class="note">Waiting for the flow model.</p>'; return; }
    const P0 = st.rot.period, Om0 = 2 * Math.PI / (P0 * 86400), R = st.R, t = st.tach[+$('tsel').value], inGrid = t && t.r > snap.rc[0] + 0.02 && t.r < 0.985, rows = [];
    const row = (name, r, lat) => { const o = omAt(r, lat); rows.push([name, o, r, lat]); return o; };
    const oe = row('Surface, equator', 1, 0); row('Surface, latitude 30°', 1, 30); row('Surface, latitude 60°', 1, 60); const op = row('Surface, near the pole (85°)', 1, 85);
    let oin = null; if (inGrid) { const up = t.r + 0.06, dn = t.r - 0.06; row('Just outside the tachocline (' + (up * 100).toFixed(0) + '% of radius), equator', up, 0); row('Just outside the tachocline, latitude 60°', up, 60); oin = row('Just inside the tachocline (' + (dn * 100).toFixed(0) + '% of radius), equator', dn, 0); row('Just inside the tachocline, latitude 60°', dn, 60); }
    const od = row('Deepest layer in the flow model (' + (snap.rc[0] * 100).toFixed(0) + '% of radius), equator', snap.rc[0], 0);
    let h = '<table><tr><th>Where</th><th>One turn</th><th>Speed</th></tr>'; for (const [n, o, r, lat] of rows) h += '<tr><td>' + n + '</td><td>' + fmt(P0 / o, 3) + ' d</td><td>' + fmt(o * Om0 * r * R * Math.cos(lat * Math.PI / 180) / 1e5, 3) + ' km/s</td></tr>';
    h += '</table><p class="note">' + (Math.abs(oe - op) > 1e-4 ? 'The surface equator turns ' + fmt(Math.abs(oe / op - 1) * 100, 2) + '% ' + (oe > op ? 'faster' : 'slower') + ' than the pole and laps it once every ' + fmt(P0 / Math.abs(oe - op), 3) + ' days. ' : 'The surface turns as one. ') +
      'Against ' + (oin !== null ? 'the layer just inside the tachocline' : 'the deepest layer') + ', the surface equator is ' + fmt(Math.abs(oe / (oin !== null ? oin : od) - 1) * 100, 2) + '% ' + (oe > (oin !== null ? oin : od) ? 'faster' : 'slower') + '.</p>';
    if (inGrid) { // stresses in real units: turbulent viscous stress rho nu r cos(lat) dOmega/dr and Maxwell stress Br Bphi / 4 pi
      const NT = snap.NT, rho = interp(st.x, st.rho, t.r), nu0 = st.conv_.eta; let visc = 0, vlat = 0, mx = 0, vl = 0;
      for (let i = 1; i < snap.NR - 1; i++) { const near = Math.abs(snap.rc[i] - t.r) < 0.08, rh = interp(st.x, st.rho, snap.rc[i]); for (let j = 1; j < NT - 1; j++) { const k = i * NT + j, sn = Math.sin(snap.th[j]);
        const sr = rh * nu0 * snap.eta[i] * Om0 * snap.rc[i] * sn * (snap.Om[k + NT] - snap.Om[k - NT]) / (snap.rc[i + 1] - snap.rc[i - 1]), sl = rh * nu0 * snap.eta[i] * Om0 * sn * (snap.Om[k + 1] - snap.Om[k - 1]) / (snap.th[j + 1] - snap.th[j - 1]);
        if (near) { if (Math.abs(sr) > Math.abs(visc)) { visc = sr; vlat = 90 - snap.th[j] * 180 / Math.PI; } mx = Math.max(mx, Math.abs(snap.B[k] * snap.BR[k]) * t.beq * t.beq / (4 * Math.PI)); } if (snap.conv[i] > 0.5) vl = Math.max(vl, Math.abs(sl)); } }
      const u = (v) => fmt(Math.abs(v), 2) + ' dyn/cm² (' + fmt(Number((Math.abs(v) / 10).toPrecision(2)), 2) + ' Pa)';
      h += '<table><tr><th>Shear stress</th><th>Largest now</th></tr><tr><td>Across the tachocline, from turbulent friction (at latitude ' + Math.abs(vlat).toFixed(0) + '°)</td><td>' + u(visc) + '</td></tr><tr><td>Between latitudes in the convective zone, from turbulent friction</td><td>' + u(vl) + '</td></tr><tr><td>Magnetic (Maxwell) stress in the tachocline</td><td>' + u(mx) + '</td></tr></table>' +
        '<p class="note">Steepest change of rotation rate across the tachocline: ' + [0, 30, 60].map((l) => fmt(slopeAt(t, l), 2) + ' at ' + (l ? l + '°' : 'the equator')).join(', ') + ' (mean rates per stellar radius; positive means faster outward). Gas density there: ' + fmt(rho, 2) + ' g/cm³.</p>'; }
    else h += '<p class="note">The selected tachocline lies outside the flow grid, so no stress is computed for it.</p>';
    el.innerHTML = h;
  }
  const slope = (() => { let pts = [], last = -1; return { reset() { pts = []; last = -1; }, push() { const st = cur.star, t = st && st.tach[+$('tsel').value]; if (!snap || !t || !(t.r > snap.rc[0] + 0.02 && t.r < 0.985)) return; if (snap.time - last < 0.0006 * tscale()) return; last = snap.time;
      const NT = snap.NT, i = nearestR(t.r + (t.below ? 0.015 : -0.015)); let b = 0; for (let j = 0; j < NT; j++) b += snap.B[i * NT + j] ** 2; pts.push([snap.time, slopeAt(t, 0), slopeAt(t, 30), slopeAt(t, 60), Math.sqrt(b / NT)]); if (pts.length > 360) pts.shift(); },
    draw(cv) { if (pts.length < 2) { plot(cv, { series: [], x0: 0, x1: 1, y0: 0, y1: 1, xlabel: 'waiting for the flow model' }); return; } const x = pts.map((p) => p[0]); let lo = 1e9, hi = -1e9, bm = 1e-12; for (const p of pts) { for (let k = 1; k <= 3; k++) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); } bm = Math.max(bm, p[4]); } if (hi - lo < 1e-3) { lo -= 5e-4; hi += 5e-4; }
      const ser = [[1, '#ef8a62', 'equator'], [2, '#f2cc26', '30°'], [3, '#67a9cf', '60°']].map(([k, c, n]) => ({ x, y: pts.map((p) => p[k]), color: c, label: n })); ser.push({ x, y: pts.map((p) => lo + (hi - lo) * p[4] / bm), color: '#ffffff', dash: [3, 3], label: 'field strength (scaled)' });
      plot(cv, { series: ser, x0: x[0], x1: x[x.length - 1], y0: lo - 0.05 * (hi - lo), y1: hi + 0.15 * (hi - lo), xlabel: 'flow model time (diffusion times)', ylabel: 'slope', xfmt: (v) => v.toFixed(2) }); } }; })();
  // ---- spots, loops, prominences and flares -------------------------------------------------------------------------------------------
  const rocheJ = (a) => { if (a < 0.35) { const k = 4 * a * a / 27; return 1 + k + 3 * k * k + 12 * k * k * k; } return 3 / a * Math.cos((Math.PI + Math.acos(a)) / 3); };
  function toWorld(lat, lon, clat) { const S = view.S, c2 = Math.sin(clat) ** 2, ph = S.phase[0] + S.phase[1] * c2 + S.phase[2] * c2 * c2, cs = Math.cos(ph), sn = Math.sin(ph), qx = Math.cos(lat) * Math.cos(lon), qz = Math.cos(lat) * Math.sin(lon); return [qx * cs - qz * sn, Math.sin(lat), qx * sn + qz * cs]; }
  function activity(dt, anim) {
    const S = view.S, st = cur.star, env = outerEnvelope(st), on = !!(env && snap && flowInfo && $('actv').checked); S.sp.fill(0); S.fl.fill(0); S.lc.fill(0); if (!on) return;
    if (anim && running) { const NT = snap.NT, ib = nearestR(env.r0 + 0.02), top = (snap.NR - 1) * NT, bt = new Float32Array(NT), sh = new Float32Array(NT);
      for (let j = 0; j < NT; j++) { bt[j] = snap.B[ib * NT + j]; sh[j] = Math.abs(snap.Om[top + Math.min(NT - 1, j + 1)] - snap.Om[top + Math.max(0, j - 1)]) / (snap.th[1] - snap.th[0]) / 2; }
      act.step({ dt, mt: snap.time, th: snap.th, bt, shear: sh, bspot: spotField(st), R: st.R, on: true }); }
    const sc = act.scene(), rs = (d) => rocheJ(S.w * Math.hypot(d[0], d[2])) / rocheJ(S.w) * S.puls;
    sc.spots.slice(0, 14).forEach((s, i) => { const d = toWorld(s.lat, s.lon, s.clat); S.sp.set([d[0], d[1], d[2], s.rad], i * 4); });
    sc.flashes.slice(0, 7).forEach((f, i) => { const d = toWorld(f.lat, f.lon, f.clat); S.fl.set([d[0], d[1], d[2], f.I], i * 4); });
    sc.loops.slice(0, 10).forEach((l, i) => { const a = toWorld(l.a.lat, l.a.lon, l.clat), b = toWorld(l.b.lat, l.b.lon, l.clat);
      for (let k = 0; k < 6; k++) { const u = k / 5, d = [0, 1, 2].map((q) => a[q] * (1 - u) + b[q] * u), n = Math.hypot(d[0], d[1], d[2]), e = d.map((v) => v / n), r = rs(e) * (0.998 + l.h * Math.pow(Math.sin(Math.PI * u), 0.7)); S.lp.set([e[0] * r, e[1] * r, e[2] * r, 0], (i * 6 + k) * 4); }
      S.lc.set([l.col[0], l.col[1], l.col[2], l.width], i * 4); });
  }
  const spotField = (st) => Math.sqrt(8 * Math.PI * st.P[st.P.length - 1]); // field whose pressure balances the gas at the top of the model
  function drawSpots() {
    const cv = $('cspots'), st = cur.star, env = st && outerEnvelope(st); if (!st) return;
    if (!env) { plot(cv, { series: [], x0: 0, x1: 1, y0: -90, y1: 90, xlabel: 'no spots on this star' }); $('actstats').textContent = 'This star has no deep outer convection zone, so the model makes no spots, loops or flares on it.'; return; }
    const t1 = snap ? snap.time : 1, t0 = t1 - 0.216 * tscale(), d = act.dots, f = act.flares.filter((q) => q.t > t0), deg = 180 / Math.PI, ser = [];
    for (const [sg, c, n] of [[1, '#ef8a62', 'leading spot positive'], [-1, '#67a9cf', 'negative']]) { const q = d.filter((p) => p.sgn === sg && p.t > t0); ser.push({ x: q.map((p) => p.t), y: q.map((p) => p.lat * deg), color: c, dots: 1.6, label: n }); }
    ser.push({ x: f.map((q) => q.t), y: f.map((q) => q.lat * deg), color: '#ffffff', dots: 3, label: 'flare' });
    plot(cv, { series: ser, x0: t0, x1: t1, y0: -90, y1: 90, xlabel: 'flow model time (diffusion times)', ylabel: 'latitude', xfmt: (v) => v.toFixed(2) });
    const s = act.stats(); $('actstats').textContent = s.pairs + ' spot pair' + (s.pairs === 1 ? '' : 's') + ' now, covering ' + fmt(s.cover * 100, 2) + '% of the surface; ' + s.prom + ' prominence' + (s.prom === 1 ? '' : 's') + '. So far: ' + s.flares + ' flares' + (s.biggest ? ' (largest ' + fmt(s.biggest, 2) + ' erg)' : '') + ', ' + s.recon + ' reconnections between pairs, ' + s.erupt + ' prominence eruptions. Spot field from gas-pressure balance: ' + fmt(spotField(st), 2) + ' G.';
  }
  function onSnap() {
    bfly.push(); slope.push();
    const NT = snap.NT, top = (snap.NR - 1) * NT; let s00 = 0, s01 = 0, s02 = 0, s11 = 0, s12 = 0, s22 = 0, b0 = 0, b1 = 0, b2 = 0; // least-squares fit Omega = c0 + c2 cos^2 + c4 cos^4 at the surface
    for (let j = 0; j < NT; j++) { const c2 = Math.cos(snap.th[j]) ** 2, c4 = c2 * c2, y = snap.Om[top + j], w = Math.sin(snap.th[j]); s00 += w; s01 += w * c2; s02 += w * c4; s11 += w * c2 * c2; s12 += w * c2 * c4; s22 += w * c4 * c4; b0 += w * y; b1 += w * y * c2; b2 += w * y * c4; }
    const det = s00 * (s11 * s22 - s12 * s12) - s01 * (s01 * s22 - s12 * s02) + s02 * (s01 * s12 - s11 * s02);
    if (Math.abs(det) > 1e-12) { const c0 = (b0 * (s11 * s22 - s12 * s12) - s01 * (b1 * s22 - s12 * b2) + s02 * (b1 * s12 - s11 * b2)) / det, c2 = (s00 * (b1 * s22 - b2 * s12) - b0 * (s01 * s22 - s12 * s02) + s02 * (s01 * b2 - b1 * s02)) / det, c4 = (s00 * (s11 * b2 - s12 * b1) - s01 * (s01 * b2 - b1 * s02) + b0 * (s01 * s12 - s11 * s02)) / det;
      if (isFinite(c0 + c2 + c4)) view.phaseRate = [c0, c2, c4]; }
    dirtyCharts = true;
  }
  // ---- start -------------------------------------------------------------------------------------------------------------------------
  function init() {
    try { view = self.StarView.make($('gl')); } catch (e) { view = null; console.error(e); } if (!view) { $('overlay').textContent = 'This browser cannot show the 3D view (WebGL is not available).'; return; }
    view.tfac = 1; view.phaseRate = [1, 0, 0]; view.spinPeriod = 20; view.pulsPeriod = 0;
    for (const [k, n] of PRESETS) { const o = document.createElement('option'); o.value = k; o.textContent = n; $('preset').appendChild(o); } for (const [k, n] of FIELDS) { const o = document.createElement('option'); o.value = k; o.textContent = n; $('field').appendChild(o); } for (const [k, n] of PROFS) { const o = document.createElement('option'); o.value = k; o.textContent = n; $('prof').appendChild(o); }
    for (const [k, label, lo, hi, log] of SL) sEl[k] = mkSlider($('sliders'), k, label, lo, hi, log, { change: (v) => onStruct(k, v) });
    for (const [k, label, lo, hi, v0] of FSL) { const s = mkSlider($('fsliders'), k, label, lo, hi, k === 'speed', { input: (v) => { if (k === 'speed') flow.postMessage({ cmd: 'speed', speed: v }); else { fpar[k] = v; flow.postMessage({ cmd: 'params', params: fpar }); } } }); s.set(v0); fEl[k] = s; } flow.postMessage({ cmd: 'speed', speed: 0.04 });
    $('fitgo').onclick = fitStar; $('evstop').onclick = () => { evoStop = true; }; $('evbirth').onclick = () => evolveStar('birth'); $('evon').onclick = () => evolveStar('on'); $('evend').onclick = () => evolveStar('end'); $('mdeg').onchange = () => modeMenus(true); $('rkind').onchange = () => rosMenus(true); $('gstage').onchange = drawGrid; $('rm').onchange = () => rosMenus(false); $('mn').onchange = $('mm').onchange = pickMode; $('preset').onchange = () => pick($('preset').value); $('field').onchange = () => { dirtyTex = true; legend(); }; $('stretch').onchange = () => { dirtyTex = true; }; $('cut').onchange = () => { view.S.cut = $('cut').checked ? 1 : 0; };
    $('prof').onchange = $('xaxis').onchange = () => { dirtyCharts = true; }; $('tsel').onchange = () => { slope.reset(); dirtyCharts = true; }; $('pause').onclick = () => { running = !running; $('pause').textContent = running ? 'Pause' : 'Run'; flow.postMessage({ cmd: 'run', run: running }); }; $('seed').onclick = () => flow.postMessage({ cmd: 'seed', amp: 0.5 });
    const q = new URLSearchParams(location.search), first = self.PRESET_DATA[q.get('star')] ? q.get('star') : 'sun'; $('preset').value = first; if (q.get('field')) $('field').value = q.get('field'); if (q.get('stretch')) $('stretch').checked = true;
    $('gridon').onchange = () => { view.S.grid[2] = $('gridon').checked ? 1 : 0; }; $('cellbtn').onclick = () => { const on = !view.S.onPick; view.S.onPick = on ? onPick : null; if (!on) sel = null; $('cellbtn').classList.toggle('on', on); $('cellbtn').textContent = on ? 'Clear the highlighted cell' : 'Highlight a grid cell'; $('cellhint').hidden = !on; $('gl').classList.toggle('picking', on); };
    const shared = readLink(); $('share').onclick = share;
    const begin = shared ? (async () => { $('preset').value = shared.k; $('status').textContent = 'loading shared run…'; if (shared.fd && FIELDS.some((q) => q[0] === shared.fd)) $('field').value = shared.fd; $('cut').checked = !!shared.cut; view.S.cut = shared.cut ? 1 : 0; $('stretch').checked = !!shared.st;
      if (shared.f) { for (const k in fpar) if (isFinite(shared.f[k])) { fpar[k] = +shared.f[k]; if (fEl[k]) fEl[k].set(fpar[k]); } flow.postMessage({ cmd: 'params', params: fpar }); }
      const m = await ask({ cmd: 'load', p: shared.p, u: shared.u, giant: !!shared.g }); if (!m || !m.star) { await pick(first); return; } adopt(m, shared.k); $('blurb').textContent = 'Shared run, started from: ' + PRESETS.find((q) => q[0] === shared.k)[1] + '.'; $('status').textContent = 'ready'; })().catch(() => pick(first)) : pick(first);
    begin.then(async () => { for (const [k] of PRESETS) { if (!cache[k]) { const d = self.PRESET_DATA[k]; cache[k] = await ask({ cmd: 'load', p: d.p, u: d.u, giant: d.giant }); dirtyCharts = true; } } });
    let tPrev = performance.now(), pphase = 0, lastChart = 0, lastTex = 0;
    function frame(now) {
      const dt = Math.min(0.1, (now - tPrev) / 1000); tPrev = now; const S = view.S, st = cur.star;
      if (st) { const anim = $('spin').checked;
        if (anim) { S.time += dt; if (isFinite(view.spinPeriod)) { const w = 2 * Math.PI / view.spinPeriod * dt / Math.max(view.phaseRate[0], 0.2); for (let i = 0; i < 3; i++) S.phase[i] = (S.phase[i] + w * view.phaseRate[i]) % (2 * Math.PI * 1000); } }
        let tf = 1; if (st.puls && anim) { pphase = (pphase + dt / view.pulsPeriod) % 1; const s = pulsShape(pphase, st.puls); S.puls = s.r; tf = s.t; } else S.puls = 1;
        if (Math.abs(tf - view.tfac) > 0.003) { view.tfac = tf; dirtyTex = true; }
        if (dirtyTex && now - lastTex > (st.puls ? 60 : 150)) { buildTextures(); dirtyTex = false; lastTex = now; }
        if (view.modeSel && view.modeFn) { if (anim) view.mphase = ((view.mphase || 0) + dt * 2 * Math.PI / 3) % (2 * Math.PI); S.mode = [view.modeSel[0], view.modeSel[1], 1, view.mphase || 0]; } else S.mode = [0, 0, 0, 0];
        if (view.ros) { const [k, m] = view.ros, f = rosFreq(k, m); if (anim && isFinite(view.spinPeriod)) view.rphase = ((view.rphase || 0) + 2 * Math.PI / view.spinPeriod * dt * (f === null ? 0.04 * m : f)) % (2 * Math.PI * 1000); S.ros = [k, m, rosCrit(k, m), view.rphase || 0]; } else S.ros = [0, 0, 0, 0];
        activity(dt, anim); cellFrame(now); view.draw();
        if (dirtyCharts && now - lastChart > 300) { lastChart = now; dirtyCharts = false; drawProfile(); drawFlowCharts(); drawSplit(); drawShear(); drawMode(); drawRos(); drawGrid(); slope.draw($('cslope')); bfly.draw($('cbfly')); drawSpots(); drawLight(); drawHR(); }
        const td = st.conv_.tdiff; $('overlay').innerHTML = (isFinite(st.rot.period) ? 'One turn shown every ' + view.spinPeriod.toFixed(0) + ' s (real: ' + fmt(st.rot.period) + ' days). ' : '') + (st.puls ? 'One pulsation every ' + view.pulsPeriod + ' s (real: ' + fmt(st.puls.period) + ' days). ' : '') +
          (snap ? '<br>' + (snap.warm ? 'Spinning up the flow model at full speed. ' : '') + 'Flow model time: ' + snap.time.toFixed(3) + ' diffusion times' + (isFinite(td) ? ' (one is roughly ' + fmt(td, 2) + ' years)' : '') + '; strongest field ' + fmt(snap.diag.bmax, 2) + ' × the field in balance with convection.' : '');
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame); addEventListener('resize', () => { dirtyCharts = true; });
  }
  init();
})();
