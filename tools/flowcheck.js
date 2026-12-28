// Runs the flow model for every preset and reports stability, rotation contrast and field strength. Usage: node tools/flowcheck.js [preset] [time]
const W = __dirname + '/../web/'; for (const f of ['opacity-data', 'physics', 'structure', 'models', 'presets-data', 'dynamics']) require(W + f + '.js');
const SM = globalThis.StarModels, PD = globalThis.PRESET_DATA, only = process.argv[2], T = +process.argv[3] || 0.3;
for (const key of Object.keys(PD)) {
  if (only && only !== 'all' && only !== key) continue; const d = PD[key], st = SM.star(d.giant ? d.p : SM.withOmega(d.p, d.u), d.giant ? false : undefined), o = SM.analyse(st.profile(d.u), d.p, d.giant), fi = SM.flowInput(o);
  const dy = globalThis.StarDynamics.makeDynamics(fi, {}), t0 = Date.now(); let g = dy.diag(), bm = 0, steps = 0;
  while (dy.time < T && g.finite && Date.now() - t0 < 60000) { for (let i = 0; i < 500; i++) dy.step(dy.dtMax); steps += 500; g = dy.diag(); bm = Math.max(bm, g.bmax); if (g.bmax > 1e6) break; }
  console.log(key.padEnd(10), g.finite && g.bmax < 1e6 ? 'ok    ' : 'BLOWUP', 't', dy.time.toFixed(3), 'dt', dy.dtMax.toExponential(1), 'steps/s', (steps / (Date.now() - t0) * 1000).toFixed(0), 'Om', g.omin.toFixed(3), g.omax.toFixed(3), 'surf eq', g.surfEq.toFixed(3), 'pole', g.surfPole.toFixed(3), 'B now', g.bmax.toExponential(1), 'max', bm.toExponential(1), 'MX', fi.MX.toFixed(2), 'co', fi.coriolis.toPrecision(3), 'COm', fi.COm.toFixed(0), 'rin', fi.rin.toFixed(3));
}
