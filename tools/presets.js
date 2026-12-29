// Builds web/presets-data.js: a converged model (parameters and solution vector) for every preset, reached from a few starting models.
const fs = require('fs'), W = __dirname + '/../web/'; require(W + 'opacity-data.js'); require(W + 'physics.js'); require(W + 'structure.js'); require(W + 'models.js');
const SM = globalThis.StarModels, C = globalThis.StarPhys.C, seed = require('./seed.js');
const D = (o) => Object.assign({}, SM.DEF, o), only = process.argv[2];
const START = {
  zams: { p: D({}), u: [39.5459, 16.4152, 24.8747, 76.9886] },
  he: { p: D({ Xs: 0, Xc: 0 }), u: [45.394, 18.7194, 23.4099, 82.9019] },
  hb: { p: D({ M: 0.65, Z: 0.001, Xs: 0.75, Xc: 0, qc: 0.478 / 0.65, w: 0.01, qfit: 0.3 }), u: [46.41, 18.6007, 26.79, 81.0403] },
  sub: { p: D({ M: 1.2, Xc: 0, qc: 0.09, w: 0.06, qfit: 0.08 }), u: [44.81418, 16.85004, 25.58043, 78.42847] },
};
// [key, starting model, list of targets walked through in order]
const LIST = [
  ['sun', 'zams', [{ Z: 0.018, Xs: 0.715, Xc: 0.41358, w: 0.5, alpha: 2.10954, rot: 0.0084 }]], // alpha and Xc from tools/fit.js sun alpha,Xc R=1,L=1
  ['richdwarf', 'zams', [{ M: 0.9, Z: 0.045, Xs: 0.66, Xc: 0.45, w: 0.5, rot: 0.006 }]],
  ['subdwarf', 'zams', [{ M: 0.7, Z: 0.0006, Xs: 0.752, Xc: 0.55, w: 0.5, rot: 0.004 }]],
  ['procyon', 'zams', [{ M: 1.478, Z: 0.016, Xs: 0.70 }, { Xc: 0.1609, qc: 0.07, w: 0.2, rot: 0.02 }]], // Xc from tools/fit.js procyon Xc R=2.048 M=1.478,Xs=0.70,Z=0.016
  ['sirius', 'zams', [{ M: 2.06, Z: 0.02, Xc: 0.55, qc: 0.12, w: 0.1, rot: 0.06 }]],
  ['deltascuti', 'zams', [{ M: 2.25, Z: 0.026, Xs: 0.69, Xc: 0.3, qc: 0.12, w: 0.1 }, { Xc: 0.1 }, { Xc: 0.05, rot: 0.08 }]],
  ['altair', 'zams', [{ M: 1.8, Z: 0.02, Xc: 0.6, qc: 0.1, w: 0.1 }, { rot: 0.9 }]],
  ['vega', 'zams', [{ M: 2.15, Z: 0.009, Xs: 0.73, Xc: 0.4, qc: 0.12, w: 0.12 }, { rot: 0.85 }]],
  ['achernar', 'zams', [{ M: 6.2, Z: 0.014, Xs: 0.72 }, { Xc: 0.25, qc: 0.2, w: 0.15 }, { rot: 0.95 }]],
  ['ostar', 'zams', [{ M: 25, Z: 0.014, Xs: 0.72, Xc: 0.5, qc: 0.4, w: 0.15, rot: 0.3 }]],
  ['proxima', 'zams', [{ M: 0.6, Z: 0.029, Xs: 0.68, Xc: 0.68, w: 0.5, alpha: 2.0214 }, { M: 0.4 }, { M: 0.3 }, { M: 0.2 }, { M: 0.1221, rot: 0.00056 }]], // measured mass; [Fe/H] +0.21
  ['subgiant', 'sub', [{ M: 1.15, Z: 0.018, Xs: 0.715, qc: 0.1, w: 0.05, rot: 0.01 }]],
  ['kic11026764', 'sub', [{ M: 1.15, Z: 0.018, Xs: 0.715, qc: 0.1, w: 0.05, rot: 0.01 }, { qc: 0.09 }, { M: 1.2 }, { Z: 0.015 }, { M: 1.26 }, { M: 1.2655 }]], // Kepler subgiant: mass chosen so the radius is the measured 2.05 Suns
  ['rrlyrae', 'hb', [{ M: 0.62, qc: 0.478 / 0.62, co: 0.4, qco: 0.12 }, { M: 0.64, qc: 0.478 / 0.64, rot: 0.01 }]],
  ['wolfrayet', 'he', [{ M: 12, co: 0.3, qco: 0.5, rot: 0.05 }]],
];
const GIANTS = [ // envelope models: [key, parameters, luminosity in solar units]
  ['lowrgb', D({ M: 1.3, Z: 0.015, Xs: 0.72, Xc: 0, qc: 0.225 / 1.3, w: 0.002, rot: 0.02 }), 14, 1.55], // low on the red giant branch, where mixed modes are few enough to compute
  ['redgiant', D({ M: 1.1, Z: 0.008, Xs: 0.74, Xc: 0, qc: 0.38 / 1.1, w: 0.002, rot: 0.02 }), 170],
  ['cepheid', D({ M: 5.2, Z: 0.02, Xs: 0.70, Xc: 0, qc: 0.188013, w: 0.004, rot: 0.02 }), 1949, 43 / Math.sqrt(1949), true], // Delta Cephei: radius and brightness imposed, core mass chosen so that core and envelope join (tools: bisection on qc)
  ['agb', D({ M: 1.2, Xc: 0, qc: 0.6 / 1.2, w: 0.0005, co: 0.98, qco: 0.59 / 1.2, rot: 0.01 }), 59250 * (0.6 - 0.522)],
];
function describe(st, u) {
  const pr = st.profile(u); let z = '', last = null; for (const q of pr.pts) if (q.conv !== last) { z += (q.conv ? ' C@' : ' R@') + (q.r / pr.R).toPrecision(3); last = q.conv; }
  return 'R ' + (pr.R / C.Rsun).toPrecision(4) + ' L ' + (pr.L / C.Lsun).toPrecision(4) + ' Teff ' + pr.Teff.toFixed(0) + ' Tc ' + (pr.Tc / 1e6).toFixed(1) + 'e6 |' + z;
}
const file = W + 'presets-data.js', out = fs.existsSync(file) && only ? (globalThis.PRESET_DATA = undefined, require(file), globalThis.PRESET_DATA) : {};
for (const [key, from, targets] of LIST) {
  if (only && only !== key) continue; let cur = START[from], t = Date.now();
  for (const tg of targets) { const r = SM.reach(cur.p, cur.u, Object.assign({}, cur.p, tg)); if (!r) { cur = null; break; } cur = r; }
  if (!cur) { console.log(key, 'FAILED', Date.now() - t, 'ms'); continue; }
  out[key] = { p: cur.p, u: cur.u.map(x => +x.toFixed(6)) }; console.log(key.padEnd(10), describe(SM.star(SM.withOmega(cur.p, cur.u)), cur.u), Date.now() - t, 'ms');
}
for (const [key, p, L, f, fixed] of GIANTS) {
  if (only && only !== key) continue; p.qfit = p.qc + p.w; const st = SM.star(p, false), r = st.giant(L * C.Lsun, Math.log(Math.sqrt(L) * (f || 2.3) * C.Rsun), fixed);
  if (!r) { console.log(key, 'FAILED'); continue; } out[key] = { p, u: r.u.map(x => +x.toFixed(6)), giant: true }; console.log(key.padEnd(10), describe(st, r.u));
}
// evolved models: [key, starting preset, parameters of the uniform newborn star, age in years]
const EVOLVED = [['sunevo', 'sun', { Xs: 0.70905, alpha: 2.0214 }, 4.57e9],
  // real stars: measured mass, metals from [Fe/H] with helium rising with metals, the Sun's mixing length; the age is the one at which the model has the measured radius
  ['tauceti', 'sun', { M: 0.80, Z: 0.007, Xs: 0.735, alpha: 2.0214, rot: 0.0037 }, 8.8e9],
  ['cyg16a', 'sun', { M: 1.057, Z: 0.0227, Xs: 0.6977, alpha: 2.0214, rot: 0.0117 }, 6.78e9],
  ['alphacena', 'sun', { M: 1.0788, Z: 0.027, Xs: 0.670, alpha: 1.7, rot: 0.0098 }, 4.60e9], // metals at the low end of the measured range and a lower mixing length, so that it reaches its radius with core hydrogen left
  ['deltapav', 'sun', { M: 1.07, Z: 0.0423, Xs: 0.651, alpha: 2.0214, rot: 0.0126 }, 7.40e9],
  ['upsand', 'sun', { M: 1.21, Z: 0.0217, Xs: 0.6994, alpha: 2.0214, rot: 0.0526 }, 4.3e9]]; // Upsilon Andromedae A: runs out of core hydrogen at 4.2 Gyr, just short of the measured radius // Xs and alpha from tools/suncal.js: radius 1 and brightness 1 at 4.57 Gyr
for (const [key, from, tg, age] of EVOLVED) {
  if (only && only !== key) continue; const b = out[from], t = Object.assign({}, b.p, tg); t.Xc = t.Xs; t.qc = 0; t.w = 0.5; const z = SM.reach(b.p, b.u, t, null, 400); if (!z) { console.log(key, 'FAILED'); continue; }
  const r = SM.evolve(z.p, z.u, age, process.env.VERBOSE ? (w) => console.log((w.age / 1e9).toFixed(4), w.R.toFixed(4), w.Xc.toFixed(4)) : null, { dX: +process.env.DX || 0.02, maxSteps: +process.env.STEPS || 1500 }); r.p.xq = r.p.xq.map(x => +x.toFixed(5)); const rr = SM.star(SM.withOmega(r.p, r.u)).solve(r.u, 20);
  out[key] = { p: r.p, u: rr.u.map(x => +x.toFixed(6)) }; console.log(key.padEnd(10), describe(SM.star(SM.withOmega(r.p, rr.u)), rr.u), r.why);
}
fs.writeFileSync(file, '// Generated by tools/presets.js: converged starting models for the presets.\n(typeof self !== "undefined" ? self : globalThis).PRESET_DATA = ' + JSON.stringify(out) + ';\n');
