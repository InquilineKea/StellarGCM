// Compares the flow model's rotation with the Sun's measured internal rotation. Usage: node tools/rotcheck.js [preset=sun] [time=1]
// Measured values as quoted in Howe 2009 (Living Rev. Solar Phys. 6, 1; arXiv:0902.2406): surface plasma 452 - 49 s^2 - 84 s^4 nHz with s = sin(latitude)
// (Snodgrass 1983, 1984); tachocline centred at 0.693 R, 0.039 R thick, 0.024 R shallower at 60 degrees (Charbonneau et al. 1999); radiative interior
// near 435 nHz (low-degree splittings, Chaplin et al. 2001); fastest rotation near 0.95 R.
const W = __dirname + '/../web/'; for (const f of ['opacity-data', 'physics', 'structure', 'models', 'presets-data', 'dynamics']) require(W + f + '.js');
const SM = globalThis.StarModels, PD = globalThis.PRESET_DATA, key = process.argv[2] || 'sun', T = +process.argv[3] || 1, d = PD[key];
const st = SM.star(d.giant ? d.p : SM.withOmega(d.p, d.u), d.giant ? false : undefined), o = SM.analyse(st.profile(d.u), d.p, d.giant), dy = globalThis.StarDynamics.makeDynamics(SM.flowInput(o), {});
while (dy.time < T) for (let i = 0; i < 500; i++) dy.step(dy.dtMax);
const r = globalThis.StarDynamics.rotationSummary(dy, 1e9 / (o.rot.period * 86400));
console.log(key, 'mean rate', (1e9 / (o.rot.period * 86400)).toFixed(1), 'nHz'); console.log(JSON.stringify(r, null, 1));
