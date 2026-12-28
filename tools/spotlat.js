// Where spot pairs would emerge on the flux-transport Sun: the page's emergence weight against latitude, summed over a run.
//   node tools/spotlat.js sun 3 [name=value,...]
const W = __dirname + '/../web/'; for (const f of ['opacity-data', 'physics', 'structure', 'models', 'presets-data', 'dynamics']) require(W + f + '.js');
const SM = globalThis.StarModels, PD = globalThis.PRESET_DATA, key = process.argv[2] || 'sun', T = +process.argv[3] || 3, params = {}; if (process.argv[4]) for (const kv of process.argv[4].split(',')) { const [k, v] = kv.split('='); params[k] = +v; }
const BREF = +process.argv[5] || 0.15, d = PD[key], st = SM.star(d.giant ? d.p : SM.withOmega(d.p, d.u), d.giant ? false : undefined), o = SM.analyse(st.profile(d.u), d.p, d.giant), fi = SM.flowInput(o), dy = globalThis.StarDynamics.makeDynamics(fi, { params });
const NR = dy.NR, NT = dy.NT, env = fi.zones[fi.zones.length - 1]; let ib = 0; for (let i = 0; i < NR; i++) if (Math.abs(dy.rc[i] - env.r0 - 0.02) < Math.abs(dy.rc[ib] - env.r0 - 0.02)) ib = i;
const h = new Float64Array(NT); let mixed = 0, n = 0;
while (dy.time < T) { for (let i = 0; i < 300; i++) dy.step(dy.dtMax); if (dy.time < 0.4 * T) continue; let p = 0, q = 0; for (let j = 0; j < NT / 2; j++) { const b = dy.B[ib * NT + j] / BREF, w = Math.min(b * b, 6) * Math.pow(Math.sin(dy.th[j]), 5); h[j] += w; if (b > 0) p += w; else q += w; } mixed += Math.min(p, q) / Math.max(p + q, 1e-30); n++; }
let tot = 0, m = 0, c = 0; for (let j = 0; j < NT / 2; j++) { tot += h[j]; m += h[j] * (90 - dy.th[j] * 180 / Math.PI); } let l35 = 0; const out = [];
for (let j = 0; j < NT / 2; j++) { const lat = 90 - dy.th[j] * 180 / Math.PI; if (lat < 35) l35 += h[j]; out.push(lat.toFixed(0) + ':' + (100 * h[j] / tot).toFixed(0)); }
console.log('base cell r', dy.rc[ib].toFixed(3), 'flux transport', dy.fluxTransport, '\nshare of spot pairs by latitude (deg:percent)', out.join(' '), '\nmean latitude', (m / tot).toFixed(1), 'share below 35 deg', (100 * l35 / tot).toFixed(0) + '%', 'share with the minority polarity in a hemisphere', (100 * mixed / n).toFixed(0) + '%');
