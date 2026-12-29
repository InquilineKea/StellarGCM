// Growth or damping rate of the lowest radial modes from the quasi-adiabatic work integral. Usage: node tools/drive.js [preset|all]
const W = __dirname + '/../web/'; for (const f of ['opacity-data', 'physics', 'structure', 'models', 'presets-data', 'seismo']) require(W + f + '.js');
const SM = globalThis.StarModels, PD = globalThis.PRESET_DATA, SS = globalThis.StarSeismo, only = process.argv[2] || 'all';
for (const key of Object.keys(PD)) { if (only !== 'all' && only !== key) continue; const d = PD[key];
  try { const st = SM.star(d.giant ? d.p : SM.withOmega(d.p, d.u), d.giant ? false : undefined), pr = st.profile(d.u), o = SM.analyse(pr, d.p, d.giant), a = SS.analyse(pr, { lmax: 0 });
    console.log(key.padEnd(10), 'Teff', Math.round(pr.Teff), 'L', (pr.L / 3.828e33).toPrecision(3), o.puls ? o.puls.kind : 'rule: stable');
    for (const r of SS.driveAll(pr, a.modes, +process.argv[3] || 3)) { const f = (v) => (v >= 0 ? '+' : '') + v.toExponential(2), c = 1e6 / r.nu;
      console.log('   n=' + r.n, 'period', (c / 86400).toPrecision(3) + ' d', 'growth per cycle', f(r.perCycle), r.verdict, '| core', f(r.parts.core * c), 'deep', f(r.parts.deep * c), 'He II', f(r.parts.he2 * c), 'H', f(r.parts.h * c), '| transition at', Math.round(r.Ttrans) + ' K, convective share', r.fconv.toFixed(2)); }
  } catch (e) { console.log(key, 'failed', e.message); } }
