// Fits two (or one) model parameters so that the model matches measured values, by Newton iteration with continuation between models.
//   node tools/fit.js sun alpha,Xc R=1,L=1          (solar calibration: radius and brightness)
//   node tools/fit.js procyon Xc,alpha R=2.059,L=6.93 M=1.478
// Targets: R, L (solar units), Teff (K), dnu (microhertz, mean spacing of radial modes near nu_max), base (convection zone base, r/R).
const W = __dirname + '/../web/'; for (const f of ['opacity-data', 'physics', 'structure', 'models', 'presets-data', 'seismo']) require(W + f + '.js');
const SM = globalThis.StarModels, C = globalThis.StarPhys.C, PD = globalThis.PRESET_DATA, key = process.argv[2], pars = process.argv[3].split(','), tg = process.argv[4].split(',').map(s => s.split('=')).map(([k, v]) => [k, +v]);
let cur = { p: Object.assign({}, PD[key].p), u: PD[key].u.slice() };
if (process.argv[5]) { const t = Object.assign({}, cur.p); for (const kv of process.argv[5].split(',')) { const [k, v] = kv.split('='); t[k] = +v; } cur = SM.reach(cur.p, cur.u, t, null, 300); if (!cur) { console.log('could not reach the starting model'); process.exit(1); } } // optional fixed changes first, e.g. M=1.478
const LOGT = { R: 1, L: 1, Teff: 1, dnu: 1 };
function measure(m) { const pr = SM.star(SM.withOmega(m.p, m.u)).profile(m.u), o = { R: pr.R / C.Rsun, L: pr.L / C.Lsun, Teff: pr.Teff };
  if (tg.some(t => t[0] === 'dnu')) o.dnu = globalThis.StarSeismo.analyse(SM.star(SM.withOmega(m.p, m.u)).profile(m.u, 0.02), { lmax: 0 }).dnu;
  if (tg.some(t => t[0] === 'base')) { const a = SM.analyse(pr, m.p, false); o.base = SM.flowInput(a).interfaces.slice(-1)[0].r; } return o; }
const resid = (o) => tg.map(([k, v]) => LOGT[k] ? Math.log(o[k] / v) : o[k] - v);
function go(from, vals) { const t = Object.assign({}, from.p); pars.forEach((k, i) => { t[k] = vals[i]; }); return SM.reach(from.p, from.u, t, null, 300); }
let x = pars.map(k => cur.p[k]), o = measure(cur), F = resid(o);
for (let it = 0; it < 12; it++) {
  console.log('it', it, pars.map((k, i) => k + '=' + x[i].toFixed(5)).join(' '), '|', Object.entries(o).map(([k, v]) => k + ' ' + v.toFixed(4)).join(' '), '| residual', F.map(v => v.toExponential(1)).join(' '));
  if (Math.max(...F.map(Math.abs)) < 3e-4) break;
  const J = F.map(() => []); let ok = true;
  for (let j = 0; j < pars.length; j++) { const h = pars[j] === 'M' ? 0.01 * x[j] : 0.01, v = x.slice(); v[j] += h; const m = go(cur, v); if (!m) { ok = false; break; } const Fj = resid(measure(m)); for (let i = 0; i < F.length; i++) J[i][j] = (Fj[i] - F[i]) / h; }
  if (!ok) { console.log('derivative step failed'); break; }
  let dx; if (pars.length === 1) dx = [-F[0] / J[0][0]]; else { const d = J[0][0] * J[1][1] - J[0][1] * J[1][0]; dx = [(-F[0] * J[1][1] + F[1] * J[0][1]) / d, (-F[1] * J[0][0] + F[0] * J[1][0]) / d]; }
  let s = 1, m = null; for (let k = 0; k < 6 && !m; k++, s *= 0.5) m = go(cur, x.map((v, i) => v + s * dx[i] / 1)); if (!m) { console.log('step failed'); break; }
  cur = m; x = pars.map(k => cur.p[k]); o = measure(cur); F = resid(o);
}
console.log(JSON.stringify({ p: cur.p, u: cur.u.map(v => +v.toFixed(6)) }));
