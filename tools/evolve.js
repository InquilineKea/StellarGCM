// Evolves a star along the main sequence from a chemically uniform start.
//   node tools/evolve.js 1 4.57e9 [Z=0.0185,Xs=0.71,alpha=2.12]     mass (Suns), age to reach (years), optional parameters
const W = __dirname + '/../web/'; for (const f of ['opacity-data', 'physics', 'structure', 'models', 'presets-data']) require(W + f + '.js');
const SM = globalThis.StarModels, PD = globalThis.PRESET_DATA, M = +process.argv[2], tEnd = +process.argv[3], sun = PD.sun;
const t = Object.assign({}, sun.p, { M, rot: 0 }); if (process.argv[4]) for (const kv of process.argv[4].split(',')) { const [k, v] = kv.split('='); t[k] = +v; }
t.Xc = t.Xs; t.qc = 0; t.w = 0.5; const t0 = Date.now(), z = SM.reach(sun.p, sun.u, t, null, 400); if (!z) { console.log('no starting model'); process.exit(1); }
const r = SM.evolve(z.p, z.u, tEnd, (o) => console.log((o.age / 1e9).toFixed(4) + ' Gyr  R ' + o.R.toFixed(4) + '  L ' + o.L.toFixed(4) + '  Teff ' + o.Teff.toFixed(0) + '  Xc ' + o.Xc.toFixed(4) + '  Tc ' + (o.Tc / 1e6).toFixed(2)));
console.log(r.why, 'steps', r.track.length - 1, 'ms', Date.now() - t0);
