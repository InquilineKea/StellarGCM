// Prints every preset's main numbers, zones, tachocline layers, rotation, pulsation and wind. Usage: node tools/check.js [preset]
const W = __dirname + '/../web/'; for (const f of ['opacity-data', 'physics', 'structure', 'models', 'presets-data', 'dynamics']) require(W + f + '.js');
const SM = globalThis.StarModels, C = globalThis.StarPhys.C, PD = globalThis.PRESET_DATA, only = process.argv[2];
for (const key of Object.keys(PD)) {
  if (only && only !== key) continue; const d = PD[key], t0 = Date.now(), st = SM.star(d.giant ? d.p : SM.withOmega(d.p, d.u), d.giant ? false : undefined), o = SM.analyse(st.profile(d.u), d.p, d.giant);
  console.log('\n' + key, 'M', d.p.M, 'R', (o.R / C.Rsun).toPrecision(4), 'L', (o.L[o.L.length - 1] / C.Lsun).toPrecision(4), 'Teff', o.Teff.toFixed(0), 'Tc', (o.Tc / 1e6).toFixed(1) + 'e6', 'rhoc', o.rhoc.toPrecision(3), 'pts', o.x.length, Date.now() - t0, 'ms');
  console.log('  zones', o.zones.map(z => (z.conv ? 'C' : 'R') + z.r0.toFixed(4) + '-' + z.r1.toFixed(4) + (z.conv ? '(' + z.cause + ' f' + z.fmax.toFixed(2) + ')' : '')).join(' '));
  for (const t of o.tach) console.log('  tach r', t.r.toFixed(4), t.below ? 'below' : 'above', t.zone, 'layers', t.layers.map(l => l.d.toExponential(1)).join(' '), 'Beq', t.beq.toExponential(1), 'G store', t.bstore.toExponential(1), 'G');
  console.log('  rot w', o.rot.w, 'P', o.rot.period.toPrecision(3), 'd veq', o.rot.veq.toFixed(1), 'km/s flat', o.rot.flat.toFixed(3), 'Tpole', o.rot.Tpole.toFixed(0), 'Teq', o.rot.Teq.toFixed(0), '| Coriolis', o.conv_.coriolis.toPrecision(3), 'burn pp', o.burn.pp.toFixed(2), 'cno', o.burn.cno.toFixed(2), 'he', o.burn.he.toFixed(2));
  console.log('  puls', o.puls ? o.puls.kind + ' ' + o.puls.period.toPrecision(3) + ' d' : '-', '| wind', o.wind.mdot.toExponential(1), 'Msun/yr', o.wind.vinf.toFixed(0), 'km/s tau', o.wind.tau.toPrecision(2), o.wind.src);
  const fi = SM.flowInput(o); console.log('  flow rin', fi.rin.toFixed(3), 'zones', fi.zones.length, 'ifs', fi.interfaces.map(f => f.r.toFixed(3)).join(','), 'COm', fi.COm.toFixed(0));
}
