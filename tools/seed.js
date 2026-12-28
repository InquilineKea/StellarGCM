// Finds a converged model for a set of parameters without a neighbouring model to start from: samples central pressure, central
// temperature, radius and luminosity over given ranges, then runs the solver from the best few samples.
// usage: node tools/seed.js '{"M":1.2,...}' Pc_lo Pc_hi Tc_lo Tc_hi R_lo R_hi L_lo L_hi [samples]
const W = __dirname + '/../web/'; require(W + 'opacity-data.js'); require(W + 'physics.js'); require(W + 'structure.js'); require(W + 'models.js');
const SM = globalThis.StarModels, C = globalThis.StarPhys.C;
function seed(par, rg, n) {
  const p = Object.assign({}, SM.DEF, par), st = SM.star(p), lo = [rg[0], rg[2], rg[4] * C.Rsun, rg[6] * C.Lsun].map(Math.log), hi = [rg[1], rg[3], rg[5] * C.Rsun, rg[7] * C.Lsun].map(Math.log);
  let s = 12345; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, best = [];
  for (let i = 0; i < n; i++) { const u = lo.map((a, j) => a + rnd() * (hi[j] - a)), F = st.mismatch(u); if (!F) continue; best.push({ u, n: Math.hypot(...F) }); }
  best.sort((a, b) => a.n - b.n); console.error('samples that integrated:', best.length, 'best norms', best.slice(0, 6).map(b => b.n.toFixed(2)).join(' '));
  for (const b of best.slice(0, 8)) { const r = st.solve(b.u, 40); if (r) return { p, u: r.u }; }
  return null;
}
// For stars with an inert core under a burning shell, with the fitting point above the shell: for each sampled central pressure and
// temperature the core and shell are integrated outward, which fixes the luminosity; the radius is then chosen so that the envelope,
// integrated inward, has the same temperature at the fitting point. The best samples start the full solver.
function seedShell(par, rg, n) {
  const p = Object.assign({}, SM.DEF, par), st = SM.star(p), best = [], k = Math.round(Math.sqrt(n));
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
    const lP = Math.log(rg[0]) + (i + 0.5) / k * Math.log(rg[1] / rg[0]), lT = Math.log(rg[2]) + (j + 0.5) / k * Math.log(rg[3] / rg[2]);
    const o = st.outward(Math.exp(lP), Math.exp(lT), null, 1e35); if (!o || !(o.y[2] > rg[6] * C.Lsun && o.y[2] < rg[7] * C.Lsun)) continue;
    const L = o.y[2], f = (lR) => { const w = st.inward(Math.exp(lR), L, null); return w ? w.y[3] - o.y[3] : NaN; };
    let a = Math.log(rg[4] * C.Rsun), b = Math.log(rg[5] * C.Rsun), fa = f(a), fb = f(b);
    if (!(fa * fb < 0)) { // look for a sign change on a coarse grid
      let found = false, x0 = a, f0 = fa; for (let q = 1; q <= 12 && !found; q++) { const x = a + (b - a) * q / 12, fx = f(x); if (f0 * fx < 0) { a = x0; b = x; fa = f0; fb = fx; found = true; } x0 = x; f0 = fx; }
      if (!found) continue;
    }
    for (let it = 0; it < 45; it++) { const m = 0.5 * (a + b), fm = f(m); if (fm * fa > 0 || isNaN(fm) && isNaN(fa)) { a = m; fa = fm; } else { b = m; fb = fm; } }
    const u = [lP, lT, 0.5 * (a + b), Math.log(L)], F = st.mismatch(u); if (F) { best.push({ u, n: Math.hypot(...F), F }); console.error(u.map(v => v.toFixed(3)).join(' '), 'F', F.map(v => v.toFixed(2)).join(' ')); }
  }
  best.sort((x, y) => x.n - y.n);
  for (const x of best.slice(0, 8)) { const r = st.solve(x.u, 60); if (r) return { p, u: r.u }; }
  return null;
}
module.exports = seed; seed.shell = seedShell;
if (require.main === module) {
  const a = process.argv, r = (a[12] ? seedShell : seed)(JSON.parse(a[2]), a.slice(3, 11).map(Number), +a[11] || 300);
  if (!r) { console.log('no model found'); process.exit(1); }
  const pr = SM.star(r.p).profile(r.u); let z = '', last = null; for (const q of pr.pts) if (q.conv !== last) { z += (q.conv ? ' C@' : ' R@') + (q.r / pr.R).toPrecision(3) + '/q' + (q.m / pr.M).toFixed(4); last = q.conv; }
  console.log(JSON.stringify({ p: r.p, u: r.u.map(x => +x.toFixed(5)) })); console.log('R', (pr.R / C.Rsun).toPrecision(4), 'L', (pr.L / C.Lsun).toPrecision(4), 'Teff', pr.Teff.toFixed(0), 'Tc', pr.Tc.toExponential(3), 'rhoc', pr.rhoc.toExponential(3), '\nzones', z);
}
