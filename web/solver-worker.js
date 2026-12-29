// Structure solver in a worker: walks from the current converged model to the requested parameters and returns the analysed star.
importScripts('opacity-data.js', 'physics.js', 'structure.js', 'models.js', 'seismo.js');
const SM = self.StarModels, C = self.StarPhys.C; let mesh = null, meshFor = -1; // the fine mesh of the last star analysed for oscillations
function build(p, u, giant) { const st = SM.star(giant ? p : SM.withOmega(p, u), giant ? false : undefined), o = SM.analyse(st.profile(u), p, giant); delete o.conv_.zone; return o; }
onmessage = (e) => {
  const m = e.data, t0 = Date.now();
  try {
    if (m.cmd === 'seismo') { const st = SM.star(m.giant ? m.p : SM.withOmega(m.p, m.u), m.giant ? false : undefined); const pr = st.profile(m.u, 0.012); mesh = self.StarSeismo.tune(self.StarSeismo.prepare(pr), 3); meshFor = m.id; const seis = self.StarSeismo.analyse(pr, { lmax: 3, mesh }); try { seis.drive = self.StarSeismo.driveAll(pr, seis.modes, 5); } catch (e) { seis.drive = []; } postMessage({ id: m.id, ok: true, seis, ms: Date.now() - t0 }); return; }
    if (m.cmd === 'mode') { if (!mesh || meshFor !== m.star) { postMessage({ id: m.id, ok: false, shape: true }); return; } postMessage({ id: m.id, ok: true, shape: self.StarSeismo.modeShape(mesh, m.l, m.nu, 0, m.env), l: m.l, nu: m.nu }); return; }
    if (m.cmd === 'fit') { // mass and radius from the seismic scaling relations, then the core hydrogen (age) that gives the model that radius
      const Ms = Math.pow(m.numax / 3090, 3) * Math.pow(m.dnu / 135.1, -4) * Math.pow(m.teff / 5777, 1.5), Rs = m.numax / 3090 * Math.pow(m.dnu / 135.1, -2) * Math.sqrt(m.teff / 5777), fit = { M: Ms, R: Rs, ok: false };
      if (!(Ms > 0.3 && Ms < 40)) { postMessage({ id: m.id, ok: false, fit }); return; } if (m.p.xq) { m.p = Object.assign({}, m.p); delete m.p.xq; delete m.p.age; }
      let cur = SM.reach(m.p, m.u, Object.assign({}, m.p, { M: Ms }), (s) => postMessage({ id: m.id, progress: 0.4 * s }), 300); if (!cur) { postMessage({ id: m.id, ok: false, fit }); return; }
      const err = (c) => Math.log(Math.exp(c.u[2]) / C.Rsun / Rs), go = (c, x) => SM.reach(c.p, c.u, Object.assign({}, c.p, { Xc: Math.max(0.01, Math.min(c.p.Xs, x)) }), null, 200);
      let x0 = cur.p.Xc, f0 = err(cur), x1 = x0 + (f0 > 0 ? 0.05 : -0.05);
      for (let it = 0; it < 9 && Math.abs(f0) > 2e-3; it++) { const nx = go(cur, x1); if (!nx) break; const f1 = err(nx), xa = nx.p.Xc; postMessage({ id: m.id, progress: 0.4 + 0.06 * (it + 1) });
        let x2 = Math.abs(f1 - f0) > 1e-9 && xa !== x0 ? xa - f1 * (xa - x0) / (f1 - f0) : xa; x2 = Math.max(xa - 0.12, Math.min(xa + 0.12, x2)); if (xa === x0) { cur = nx; f0 = f1; break; } x0 = xa; f0 = f1; cur = nx; x1 = x2; if (x1 <= 0.01 && xa <= 0.011 || x1 >= cur.p.Xs && xa >= cur.p.Xs - 1e-6) break; }
      fit.ok = Math.abs(f0) <= 2e-3; fit.Rmodel = Math.exp(cur.u[2]) / C.Rsun; fit.Xc = cur.p.Xc;
      postMessage({ id: m.id, ok: true, p: cur.p, u: cur.u, giant: false, star: build(cur.p, cur.u, false), fit, ms: Date.now() - t0 }); return; }
    if (m.cmd === 'evolve') { // from a chemically uniform start (birth) or from the current model, to the given age or the end of core hydrogen
      let c = { p: m.p, u: m.u }, nrow = 0; const track = (m.birth ? [] : (m.track || []).slice());
      if (m.birth) { const t = Object.assign({}, m.p); delete t.xq; delete t.age; t.Xc = t.Xs; t.qc = 0; t.w = 0.5; t.co = 0; const b = Object.assign({}, m.p); delete b.xq; delete b.age; c = SM.reach(b, m.u, t, (s) => postMessage({ id: m.id, progress: s, text: 'finding the newborn star… ' }), 400); if (!c) { postMessage({ id: m.id, ok: false }); return; } }
      const r = SM.evolve(c.p, c.u, m.age, (o) => { if (!m.birth && !(nrow++)) return; track.push(o); postMessage({ id: m.id, progress: 0, evo: o }); }, { maxSteps: m.steps || 200 });
      postMessage({ id: m.id, ok: true, p: r.p, u: r.u, giant: false, star: build(r.p, r.u, false), track, why: r.why, ms: Date.now() - t0 }); return; }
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
