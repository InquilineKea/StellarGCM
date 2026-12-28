// Regression checks on the presets: node tools/test.js. Ranges are loose; they catch breakage, they are not a validation against observations.
const W = __dirname + '/../web/'; for (const f of ['opacity-data', 'physics', 'structure', 'models', 'presets-data', 'dynamics', 'seismo', 'seismo-data']) require(W + f + '.js');
const SM = globalThis.StarModels, PD = globalThis.PRESET_DATA, C = globalThis.StarPhys.C;
// [radius range (Suns), brightness range (Suns), surface temperature range (K), innermost zone convective?]
const EXPECT = { sun: [[0.95, 1.1], [0.9, 1.15], [5600, 5900], false], richdwarf: [[0.6, 1.2], [0.2, 1.2], [4300, 6000], false], subdwarf: [[0.4, 1.1], [0.1, 1.5], [4800, 7000], false],
  procyon: [[1.7, 2.4], [5, 9], [6200, 7000], true], sirius: [[1.5, 1.9], [18, 30], [8800, 10500], true], altair: [[1.5, 2.2], [8, 13], [7000, 8500], true], vega: [[1.9, 3.0], [30, 60], [8800, 10200], true],
  achernar: [[4.5, 8], [1500, 4000], [13000, 20000], true], ostar: [[6, 16], [5e4, 1e6], [28000, 50000], true], subgiant: [[1.5, 4], [1.5, 8], [4700, 6200], false], kic11026764: [[2.0, 2.1], [3.5, 4.6], [5500, 5900], false], rrlyrae: [[4, 6.5], [30, 60], [6000, 7400], true],
  wolfrayet: [[0.6, 2], [1e5, 6e5], [8e4, 1.5e5], true], sunevo: [[0.998, 1.002], [0.997, 1.003], [5750, 5795], false], lowrgb: [[4.5, 7], [13, 15], [4400, 5000], false], redgiant: [[10, 80], [30, 1500], [3500, 5000], false], agb: [[120, 400], [2000, 12000], [2500, 3600], true] }; // agb: the flow model starts above the core
let bad = 0; const fail = (k, m) => { bad++; console.log('FAIL', k, m); }, inr = (x, r) => x >= r[0] && x <= r[1];
for (const key of Object.keys(EXPECT)) {
  const d = PD[key]; if (!d) { fail(key, 'missing preset'); continue; }
  const st = SM.star(d.giant ? d.p : SM.withOmega(d.p, d.u), d.giant ? false : undefined), pr = st.profile(d.u), o = SM.analyse(pr, d.p, d.giant), e = EXPECT[key];
  const R = pr.R / C.Rsun, L = pr.L / C.Lsun;
  if (!inr(R, e[0])) fail(key, 'radius ' + R); if (!inr(L, e[1])) fail(key, 'brightness ' + L); if (!inr(pr.Teff, e[2])) fail(key, 'Teff ' + pr.Teff);
  const fi = SM.flowInput(o); if (!!fi.zones[0].conv !== e[3]) fail(key, 'innermost zone convective = ' + fi.zones[0].conv);
  if (!fi.interfaces.length) fail(key, 'no tachocline');
  for (const p of pr.pts) if (!(p.rho > 0 && p.T > 0 && p.P > 0)) { fail(key, 'non-positive profile point'); break; }
  const dy = globalThis.StarDynamics.makeDynamics(fi, {}); for (let i = 0; i < 3000; i++) dy.step(dy.dtMax); const g = dy.diag(); if (!g.finite || !(g.bmax < 1e3)) fail(key, 'flow model unstable');
  console.log('ok  ', key.padEnd(10), 'R', R.toPrecision(3), 'L', L.toPrecision(3), 'Teff', pr.Teff.toFixed(0), 'zones', fi.zones.length, 'tachoclines', fi.interfaces.length);
}
const s = SM.analyse(SM.star(SM.withOmega(PD.sun.p, PD.sun.u)).profile(PD.sun.u), PD.sun.p, false), base = SM.flowInput(s).interfaces[0].r;
if (!(base > 0.68 && base < 0.76)) fail('sun', 'convection zone base ' + base);
const rr = SM.analyse(SM.star(SM.withOmega(PD.rrlyrae.p, PD.rrlyrae.u)).profile(PD.rrlyrae.u), PD.rrlyrae.p, false);
console.log('sun convection zone base', base.toFixed(3), '| rrlyrae pulsation', JSON.stringify(rr.puls || rr.pulsation || null).slice(0, 120));
{ const sp = SM.star(SM.withOmega(PD.sun.p, PD.sun.u)).profile(PD.sun.u, 0.012), se = globalThis.StarSeismo.analyse(sp, { lmax: 2 }); let q = 0, c = 0; // solar frequencies against BiSON
  for (const [n, ...f] of globalThis.SOLAR_MODES) f.forEach((obs, l) => { const md = se.modes.find(v => v.l === l && v.n === n); if (obs && md) { q += (md.nu - obs) ** 2; c++; } });
  const rms = Math.sqrt(q / Math.max(c, 1)); console.log('sun modes matched', c, 'rms difference', rms.toFixed(1), 'uHz, large separation', se.dnu.toFixed(1), 'small separation', se.d02.toFixed(2)); if (c < 55 || rms > 8 || !(se.d02 > 6 && se.d02 < 12)) fail('sun', 'oscillation frequencies'); }
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
