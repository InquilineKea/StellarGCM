// One main-sequence track for the transition maps (outer convection zone, convective core, pp against CNO).
//   node tools/grid.js 1.3 0.018 [zams]     mass (Suns), metal mass fraction; prints one JSON line per step
const W = __dirname + '/../web/'; for (const f of ['opacity-data', 'physics', 'structure', 'models', 'presets-data']) require(W + f + '.js');
const SM = globalThis.StarModels, C = globalThis.StarPhys.C, PD = globalThis.PRESET_DATA, M = +process.argv[2], Z = +process.argv[3], sun = PD.sun;
const Y = 0.2485 + 1.4 * Z, Xs = 1 - Y - Z; // helium rises with metals from the primordial value; gives the evolved Sun's starting helium near its metals
const t = Object.assign({}, sun.p, { M, Z, Xs, Xc: Xs, qc: 0, w: 0.5, rot: 0, alpha: 2.0214 }), z = SM.reach(sun.p, sun.u, t, null, 400); if (!z) { console.log('{"fail":"start"}'); process.exit(0); }
const r = SM.evolve(z.p, z.u, 3e10, (row, p, u) => {
  const pr = SM.star(SM.withOmega(p, u)).profile(u), o = SM.analyse(pr, p), env = o.zones.filter(q => q.conv && q.cause === 'envelope').pop(), core = o.zones[0].conv ? o.zones[0] : null, te = env && o.tach.find(q => Math.abs(q.r - env.r0) < 1e-6);
  console.log(JSON.stringify({ M, Z, age: row.age, Xc: +row.Xc.toFixed(4), R: +row.R.toFixed(4), L: +row.L.toFixed(4), Teff: Math.round(row.Teff), Tc: +(row.Tc / 1e6).toFixed(3), cno: +o.burn.cno.toFixed(4),
    rb: env ? +env.r0.toFixed(4) : 1, menv: env ? +(env.m1 - env.m0).toExponential(3) : 0, tau: te ? +(te.hp * o.R / te.vconv / 86400).toFixed(3) : 0, mcore: core ? +core.m1.toFixed(4) : 0, rcore: core ? +core.r1.toFixed(4) : 0 }));
  if (process.argv[4]) return false; // a third argument: starting model only
});
console.log(JSON.stringify({ end: r.why }));
