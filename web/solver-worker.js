// Structure solver in a worker: walks from the current converged model to the requested parameters and returns the analysed star.
importScripts('opacity-data.js', 'physics.js', 'structure.js', 'models.js');
const SM = self.StarModels, C = self.StarPhys.C;
function build(p, u, giant) { const st = SM.star(giant ? p : SM.withOmega(p, u), giant ? false : undefined), o = SM.analyse(st.profile(u), p, giant); delete o.conv_.zone; return o; }
onmessage = (e) => {
  const m = e.data, t0 = Date.now();
  try {
    if (m.cmd === 'load') { postMessage({ id: m.id, ok: true, p: m.p, u: m.u, giant: !!m.giant, star: build(m.p, m.u, m.giant), ms: Date.now() - t0 }); return; }
    if (m.giant) { // envelope model: luminosity given
      const p = Object.assign({}, m.target); p.qfit = p.qc + p.w; const st = SM.star(p, false), r = st.giant(m.L * C.Lsun, m.u[2]);
      if (!r || !r.u.every(isFinite)) { postMessage({ id: m.id, ok: false }); return; }
      postMessage({ id: m.id, ok: true, p, u: r.u, giant: true, star: build(p, r.u, true), ms: Date.now() - t0 }); return;
    }
    const r = SM.reach(m.p, m.u, m.target, (s) => postMessage({ id: m.id, progress: s }), 250);
    if (!r) { postMessage({ id: m.id, ok: false }); return; }
    postMessage({ id: m.id, ok: true, p: r.p, u: r.u, giant: false, star: build(r.p, r.u, false), ms: Date.now() - t0 });
  } catch (err) { postMessage({ id: m.id, ok: false, error: String(err && err.message || err) }); }
};
