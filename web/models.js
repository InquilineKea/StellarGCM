// Star models: layered composition, continuation from one converged model to the next, and the zone analysis.
(function (g) {
  'use strict';
  const S = g.StarPhys, C = S.C, ST = g.StarStructure;
  const sstep = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  // Parameters of a model (all numbers, so that one model can be deformed continuously into another):
  //   M     mass in solar masses          Z    metal mass fraction             Xs   surface hydrogen
  //   Xc    hydrogen left at the centre   qc   mass fraction of the hydrogen-depleted core      w   width (in q) of the hydrogen profile
  //   co    carbon+oxygen at the centre   qco  mass fraction of the helium-depleted core        alpha  mixing length
  //   rot   rotation rate as a fraction of the break-up rate
  const KEYS = ['M', 'Z', 'Xs', 'Xc', 'qc', 'w', 'co', 'qco', 'alpha', 'rot', 'qfit'];
  const DEF = { M: 1, Z: 0.02, Xs: 0.7, Xc: 0.7, qc: 0, w: 0.5, co: 0, qco: 0.1, alpha: 1.8, rot: 0, qfit: 0.5 };
  // Hydrogen table for evolved models: p.xq holds X at NQ + 1 values of q = (j / NQ)^1.4 (finer near the centre), straight lines between.
  const NQ = 320, QG = new Float64Array(NQ + 1); for (let j = 0; j <= NQ; j++) QG[j] = Math.pow(j / NQ, 1.4);
  function xTab(xq, q) { const f = Math.pow(q <= 0 ? 0 : q >= 1 ? 1 : q, 1 / 1.4) * NQ, j = Math.min(NQ - 1, Math.floor(f)), t = (QG[j + 1] - QG[j]) > 0 ? (q - QG[j]) / (QG[j + 1] - QG[j]) : 0; return xq[j] + (xq[j + 1] - xq[j]) * Math.max(0, Math.min(1, t)); }
  function compOf(p) {
    return function (q, o) {
      const t = (q - p.qc) / p.w, X = p.xq ? xTab(p.xq, q) : p.Xc + (p.Xs - p.Xc) * (t <= 0 ? 0 : t >= 1 ? 1 : (1 - Math.exp(-3 * t)) / 0.950213); // steep near the burnt core, as in evolved models
      const co = p.co > 0 ? p.co * (1 - sstep((q - p.qco) / (0.15 * p.qco + 0.01))) * (1 - X / Math.max(p.Xs, 1e-9)) : 0;
      o.X = X; o.Z = p.Z; o.co = Math.min(co, 1 - X - p.Z); o.Y = 1 - X - p.Z - o.co;
      o.AZ = (p.Z * 15.5 + o.co * 13.7) / (p.Z + o.co + 1e-30); o.xcno = 0.7 * p.Z; o.zbar = 1 + o.Y + 6 * o.co;
    };
  }
  function star(p, burn) { return ST.makeStar({ M: p.M * C.Msun, comp: compOf(p), alpha: p.alpha, qfit: p.qfit, Omega: p.Omega || 0, burn }); }
  function withOmega(p, u) { // rotation rate from the break-up fraction and the current radius
    const R = Math.exp(u[2]), q = Object.assign({}, p); q.Omega = p.rot * Math.sqrt(8 * C.G * p.M * C.Msun / (27 * R * R * R)); return q;
  }
  function mix(a, b, s) { const o = {}; if (b.xq) { o.xq = b.xq; o.age = b.age; } for (const k of KEYS) o[k] = k === 'M' || k === 'Z' ? Math.exp(Math.log(a[k]) + s * (Math.log(b[k]) - Math.log(a[k]))) : a[k] + s * (b[k] - a[k]); return o; }
  // Walk from a converged model (p0, u0) to the target parameters, shortening the step whenever the solver fails.
  function reach(p0, u0, target, onStep, maxSteps) {
    let p = Object.assign({}, DEF, p0), u = u0.slice(), s = 0, ds = 0.25, prev = null, n = 0; const t = Object.assign({}, DEF, target), a = p;
    let far = 0; for (const k of KEYS) far = Math.max(far, Math.abs(k === 'M' || k === 'Z' ? Math.log(t[k] / a[k]) : t[k] - a[k]));
    if (far < 1e-9) { const r = star(withOmega(t, u)).solve(u, 30); return r ? { p: t, u: r.u, steps: 0 } : null; }
    while (s < 1 && n++ < (maxSteps || 400)) {
      const s1 = Math.min(1, s + ds), pn = mix(a, t, s1); let guess = u;
      if (prev) { const f = (s1 - s) / (s - prev.s); guess = u.map((v, i) => v + Math.max(-0.3, Math.min(0.3, f * (v - prev.u[i])))); }
      let r = star(withOmega(pn, guess)).solve(guess, 14); if (!r && prev) r = star(withOmega(pn, u)).solve(u, 14);
      if (r) { prev = { s, u }; s = s1; u = r.u; p = pn; if (r.it <= 4) ds *= 1.7; else if (r.it > 8) ds *= 0.7; if (onStep) onStep(s, p, u); }
      else { ds *= 0.4; if (ds < 2e-5) return null; }
    }
    return s >= 1 ? { p, u, steps: n } : null;
  }
  // ---- evolution on the main sequence: hydrogen is burnt where the model releases energy, convective zones are kept mixed, and the
  // structure is solved again after each step. No settling of helium, no mass loss, no mixing beyond the convective boundary.
  const QPP = 6.27e18, QCNO = 5.98e18, YR = 3.156e7; // erg per gram of hydrogen burnt (neutrino losses taken off)
  function rates(pr) { // dX/dt (per second) and the convective flag on the q grid
    const pts = pr.pts, n = pts.length, r = new Float64Array(NQ + 1), cv = new Uint8Array(NQ + 1); let i = 0;
    for (let j = 0; j <= NQ; j++) { const m = QG[j] * pr.M; while (i < n - 2 && pts[i + 1].m < m) i++; const a = pts[i], b = pts[i + 1], t = Math.max(0, Math.min(1, (m - a.m) / (b.m - a.m + 1e-300)));
      r[j] = (a.pp + t * (b.pp - a.pp)) / QPP + (a.cno + t * (b.cno - a.cno)) / QCNO; cv[j] = (t < 0.5 ? a : b).conv ? 1 : 0; }
    return { r, cv };
  }
  function burn(xq, rt, dt) { // one explicit step, then mixing of each convective zone
    const x = new Float64Array(NQ + 1); for (let j = 0; j <= NQ; j++) x[j] = Math.max(0, xq[j] - rt.r[j] * dt);
    for (let j = 0; j <= NQ;) { if (!rt.cv[j]) { j++; continue; } let k = j; while (k < NQ && rt.cv[k + 1]) k++;
      if (k > j) { let sm = 0, sx = 0; for (let i = j; i <= k; i++) { const w = 0.5 * (QG[Math.min(NQ, i + 1)] - QG[Math.max(0, i - 1)]) ; sm += w; sx += w * x[i]; } for (let i = j; i <= k; i++) x[i] = sx / sm; } j = k + 1; }
    return x;
  }
  // Evolve from (p, u) until the age reaches tEnd (years) or the centre runs out of hydrogen. onStep(row) may return false to stop.
  function evolve(p0, u0, tEnd, onStep, opt) {
    opt = opt || {}; let p = Object.assign({}, DEF, p0), u = u0.slice(), age = p.age || 0; const c = {}, dX = opt.dX || 0.025, track = [];
    if (!p.xq) { const f = compOf(p), xq = new Array(NQ + 1); for (let j = 0; j <= NQ; j++) { f(QG[j], c); xq[j] = c.X; } p.xq = xq; }
    const row = (pr) => ({ age, R: pr.R / C.Rsun, L: pr.L / C.Lsun, Teff: pr.Teff, Xc: p.xq[0], Tc: pr.Tc, rhoc: pr.rhoc });
    let pr = star(withOmega(p, u)).profile(u), dtPrev = 0, why = 'age reached'; track.push(row(pr)); if (onStep) onStep(track[0], p, u);
    for (let n = 0; n < (opt.maxSteps || 400) && age < tEnd * (1 - 1e-9); n++) {
      if (p.xq[0] < (opt.xEnd || 0.002)) { why = 'core hydrogen exhausted'; break; }
      const rt = rates(pr); let rmax = 0; { const d0 = 1e3 * YR, x1 = burn(p.xq, rt, d0); for (let j = 0; j <= NQ; j++) if (p.xq[j] > 0.01) rmax = Math.max(rmax, (p.xq[j] - x1[j]) / d0); } // after mixing: a convective core burns as a whole
      let dt = Math.min(dX / Math.max(rmax, 1e-40), (tEnd - age) * YR, dtPrev ? 2 * dtPrev : Infinity), r = null, pn = null;
      for (let k = 0; k < 7 && !r; k++, dt *= r ? 1 : 0.4) { pn = Object.assign({}, p, { xq: Array.from(burn(p.xq, rt, dt)) }); r = star(withOmega(pn, u)).solve(u, 16); }
      if (!r) { why = 'the structure solver failed'; break; }
      age += dt / YR; dtPrev = dt; p = pn; p.age = age; u = r.u; pr = star(withOmega(p, u)).profile(u); const rw = row(pr); track.push(rw); if (onStep && onStep(rw, p, u) === false) { why = 'stopped'; break; }
    }
    if (why === 'age reached' && age < tEnd * (1 - 1e-9) && p.xq[0] >= (opt.xEnd || 0.002)) why = 'paused';
    p.Xc = p.xq[0]; p.age = age; return { p, u, track, why };
  }
  // ---- analysis of a converged model: zones, tachocline layers, rotation, pulsation, wind ------------------------------------
  function interp(xs, ys, x) { let lo = 0, hi = xs.length - 1; if (x <= xs[0]) return ys[0]; if (x >= xs[hi]) return ys[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; } return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo] + 1e-300); }
  function roche(w, sinT) { // radius / polar radius of the Roche surface at rotation w = Omega / Omega_crit: 1/x + (4/27) w^2 x^2 sin^2 = 1
    const k = 4 / 27 * w * w * sinT * sinT; let x = 1; for (let i = 0; i < 40; i++) x = 1 / (1 - k * x * x); return x;
  }
  function analyse(pr, p, giant) {
    const pts = pr.pts, n = pts.length, R = pr.R, M = pr.M, x = pts.map(q => q.r / R), o = { p, R, M, L: pr.L, Teff: pr.Teff, Tc: pr.Tc, rhoc: pr.rhoc, Pc: pr.Pc, giant: !!giant };
    const col = (k) => pts.map(q => q[k]); o.x = x;
    for (const k of ['m', 'L', 'P', 'T', 'rho', 'kap', 'eps', 'grad', 'gradAd', 'gradRad', 'vconv', 'fconv', 'mu', 'beta', 'deg', 'yH', 'yHe2', 'X', 'Y', 'Z', 'co', 'g', 'cp', 'delta', 'pp', 'cno', 'ta']) o[k] = col(k);
    o.conv = pts.map(q => q.conv ? 1 : 0); o.hp = pts.map(q => q.P / (q.rho * Math.max(q.g, 1e-30)) / R);
    if (giant) { // envelope models carry the given luminosity; show where the shell would release it
      let s = 0; const w = pts.map((q, i) => i ? q.eps * (pts[i].m - pts[i - 1].m) : 0), tot = w.reduce((a, b) => a + b, 0) || 1; o.L = w.map(v => (s += v) / tot * pr.L);
    }
    // zones
    const zones = []; let z = null;
    for (let i = 0; i < n; i++) { const c = !!pts[i].conv; if (!z || z.conv !== c) { if (z) z.r1 = x[i]; z = { conv: c, r0: z ? x[i] : 0, r1: 1, i0: i }; zones.push(z); } z.i1 = i; }
    for (const q of zones) { q.m0 = pts[q.i0].m / M; q.m1 = pts[q.i1].m / M; let v = 0, f = 0; for (let i = q.i0; i <= q.i1; i++) { v = Math.max(v, pts[i].vconv); f = Math.max(f, pts[i].fconv); } q.vmax = v; q.fmax = f;
      q.cause = !q.conv ? '' : q.i0 === 0 ? 'core' : pts[Math.min(q.i1, q.i0 + ((q.i1 - q.i0) >> 1))].T > 1.2e5 && q.r1 - q.r0 < 0.03 ? 'iron opacity peak' : q.r1 - q.r0 > 0.03 ? 'envelope' : pts[q.i0].T > 3e4 ? 'helium ionisation' : 'hydrogen ionisation'; }
    o.zones = zones;
    // tachoclines: one at each convective/radiative boundary, each with four layers on the radiative side
    const B_OF = (i) => Math.sqrt(8 * Math.PI * pts[i].P * Math.max(pts[i].gradAd - pts[i].grad, 0)); // field a layer can hold against buoyancy
    o.tach = [];
    for (let k = 0; k + 1 < zones.length; k++) {
      const a = zones[k], b = zones[k + 1], cz = a.conv ? a : b, below = !a.conv, ib = b.i0, q = pts[ib], hp = o.hp[ib], thick = cz.r1 - cz.r0; // below: the radiative zone lies under the convective one
      if (cz.fmax < 0.02 && thick < 0.02) continue; if ((a.conv ? b : a).r1 - (a.conv ? b : a).r0 < 0.003) continue; // a photosphere-thin radiative skin is not a tachocline // too feeble to stir its neighbour
      const radz = a.conv ? b : a, room = radz.r1 - radz.r0, dov = Math.min(0.25 * hp, 0.5 * thick, 0.3 * room), dir = below ? -1 : 1, r0 = x[ib];
      let vc = 0; for (let i = cz.i0; i <= cz.i1; i++) if (Math.abs(x[i] - r0) < 1.5 * hp) vc = Math.max(vc, pts[i].vconv); if (!vc) vc = cz.vmax;
      const beq = Math.sqrt(4 * Math.PI * q.rho) * vc; // field in equipartition with the convection
      let ds = 0; for (let i = ib; i >= 0 && i < n; i += dir) { const d = Math.abs(x[i] - r0); if (d < dov) continue; ds = d - dov; if (B_OF(i) > 10 * beq || d > dov + 0.08 || d > 0.6 * room) break; }
      const iS = (() => { let best = ib, t = r0 + dir * (dov + 0.5 * ds); for (let i = 0; i < n; i++) if (Math.abs(x[i] - t) < Math.abs(x[best] - t)) best = i; return best; })();
      const N2 = pts[iS].g * pts[iS].delta * Math.max(pts[iS].gradAd - pts[iS].grad, 0) / (o.hp[iS] * R);
      o.tach.push({ r: r0, below, zone: cz.cause, hp, vconv: vc, dir, layers: [
        { name: 'Penetration layer', what: 'plumes keep the gradient nearly adiabatic', d: 0.4 * dov },
        { name: 'Overshoot layer', what: 'plumes still mix but the layer is stable', d: 0.6 * dov },
        { name: 'Shear layer', what: 'rotation changes from the convective pattern to the radiative zone\'s (measured in the flow model)', d: 0 },
        { name: 'Magnetic storage layer', what: 'stable enough to hold strong toroidal field against buoyancy', d: ds }],
        beq, bstore: B_OF(iS), N: Math.sqrt(N2), dov });
    }
    // rotation
    const w = Math.min(p.rot, 0.999), Rp = R / Math.cbrt(roche(w, 1)), Oc = Math.sqrt(8 * C.G * M / (27 * Rp * Rp * Rp)), Om = w * Oc; // star keeps roughly its volume
    const Req = Rp * roche(w, 1), env = zones[zones.length - 1].conv || (zones.length > 1 && zones[zones.length - 2].conv && zones[zones.length - 2].r1 - zones[zones.length - 2].r0 > 0.05);
    o.rot = { w, Omega: Om, period: Om > 0 ? 2 * Math.PI / Om / 86400 : Infinity, veq: Om * Req / 1e5, Rp, Req, flat: 1 - Rp / Req, beta: env ? 0.08 : 0.25 };
    { // gravity darkening: Teff proportional to (effective gravity)^beta, normalised to the luminosity
      const NL = 46, th = [], rr = [], ge = [], te = []; let area = 0, flux = 0;
      for (let j = 0; j < NL; j++) { const t = (j + 0.5) / NL * Math.PI / 2, s = Math.sin(t), xr = roche(w, s), r = xr * Rp, gr = -C.G * M / (r * r) + Om * Om * r * s * s, gt = Om * Om * r * s * Math.cos(t), gg = Math.hypot(gr, gt);
        th.push(t); rr.push(xr * Rp / Req); ge.push(gg); const dA = r * r * s / Math.max(-gr / gg, 0.2); area += dA; flux += dA * Math.pow(gg, 4 * o.rot.beta); }
      const k = pr.L / (C.sigma * 4 * Math.PI * Rp * Rp * 0 + C.sigma * 4 * Math.PI * flux * (Math.PI / 2 / NL)); for (let j = 0; j < NL; j++) te.push(Math.pow(k * Math.pow(ge[j], 4 * o.rot.beta), 0.25));
      o.rot.th = th; o.rot.shape = rr; o.rot.g = ge; o.rot.teff = te; o.rot.Tpole = te[0]; o.rot.Teq = te[NL - 1];
    }
    // convection time scales for the flow model
    let big = null; for (const q of zones) if (q.conv && (!big || (q.r1 - q.r0) * q.fmax > (big.r1 - big.r0) * big.fmax)) big = q;
    if (big) { let im = big.i0; const xt = big.i0 === 0 ? 0.5 * big.r1 : big.r0 + 0.3 * (big.r1 - big.r0); while (im < big.i1 && x[im] < xt) im++; const tau = p.alpha * o.hp[im] * R / Math.max(pts[im].vconv, 1); let eta = 0; for (let i = big.i0; i <= big.i1; i++) eta = Math.max(eta, pts[i].vconv * p.alpha * o.hp[i] * R / 3);
      o.conv_ = { tau, coriolis: 2 * Om * tau, eta, tdiff: R * R / Math.max(eta, 1) / C.yr, zone: big }; }
    else o.conv_ = { tau: 0, coriolis: 0, eta: 0, tdiff: Infinity, zone: null };
    // energy sources
    { let a = 0, b = 0, c = 0; for (let i = 1; i < n; i++) { const dm = pts[i].m - pts[i - 1].m; a += pts[i].pp * dm; b += pts[i].cno * dm; c += pts[i].ta * dm; } const t = a + b + c || 1; o.burn = { pp: a / t, cno: b / t, he: c / t }; }
    // pulsation (period from published fits, not from a pulsation calculation)
    const Ms = M / C.Msun, Ls = pr.L / C.Lsun, Rs = R / C.Rsun, lT = Math.log10(pr.Teff), blue = 3.925 - 0.035 * Math.log10(Ls), red = blue - 0.085; o.puls = null;
    if (lT < blue && lT > red && Ls > 5) { const P = Math.pow(10, 11.497 - 0.68 * Math.log10(Ms) + 0.84 * Math.log10(Ls) - 3.48 * lT), f = Math.sin(Math.PI * (lT - red) / (blue - red));
      o.puls = { kind: Ls < 200 && p.Xc === 0 && Ms < 1 ? 'RR Lyrae' : Ls < 60 ? 'delta Scuti type' : 'Cepheid type', period: P, amp: 0.07 * f, dT: 0.09 * f, skew: 0.7, src: 'van Albada & Baker (1971) period fit; instability strip edges approximate' }; }
    else if (giant && Ls > 1500 && pr.Teff < 3900) { const P = Math.pow(10, -1.92 - 0.73 * Math.log10(Ms) + 1.86 * Math.log10(Rs)); o.puls = { kind: 'Mira type', period: P, amp: 0.12, dT: 0.07, skew: 0.3, src: 'Ostlie & Cox (1986) fundamental-mode fit' }; }
    // wind
    const vesc = Math.sqrt(2 * C.G * M / R) / 1e5; let md = 0, vinf = 0, src = '';
    if (p.Xs < 0.05 && Ls > 1e4) { md = Math.pow(10, -11 + 1.29 * Math.log10(Ls) + 1.73 * Math.log10(Math.max(1 - p.Z, 0.1)) + 0.47 * Math.log10(p.Z)); vinf = 1.3 * vesc; src = 'Nugis & Lamers (2000)'; }
    else if (pr.Teff > 12000 && Ls > 300) { md = Math.pow(10, -14.02 + 1.6 * Math.log10(Ls) + 0.7 * Math.log10(p.Z / 0.02)); vinf = (pr.Teff > 21000 ? 2.6 : 1.3) * vesc; src = 'line-driven wind scaling (simplified from Vink et al. 2001)'; }
    else if (o.puls && o.puls.kind === 'Mira type') { md = Math.min(Math.pow(10, -11.4 + 0.0123 * o.puls.period), pr.L / (C.c * 1.5e6) * C.yr / C.Msun); vinf = Math.min(15, -13.5 + 0.056 * o.puls.period); if (vinf < 3) vinf = 3; src = 'Vassiliadis & Wood (1993)'; }
    else if (pr.Teff < 5500 && Rs > 3) { md = 4e-13 * 0.5 * Ls * Rs / Ms; vinf = 0.3 * vesc; src = 'Reimers (1975), eta = 0.5'; }
    else { md = 2e-14 * Math.pow(Rs, 2) * Math.min(100, Math.pow(Math.max(o.conv_.coriolis, 0.01) / 7, 1.5)) * (o.conv_.zone && o.conv_.zone.cause === 'envelope' ? 1 : 0); vinf = vesc; src = 'coronal wind scaled from the Sun with rotation'; }
    const tauW = md > 0 ? 0.2 * (1 + p.Xs) * md * C.Msun / C.yr / (4 * Math.PI * R * vinf * 1e5) : 0;
    o.wind = { mdot: md, vinf, src, tau: tauW, rphot: 1 + Math.max(0, tauW - 2 / 3) * 0.8 };
    return o;
  }
  // inputs for the flow model
  function flowInput(o) {
    const lx = o.x, zs = o.zones.filter(z => z.r1 - z.r0 > 0.004 || z.conv && z.fmax > 0.05), main = o.tach.filter(t => t.r > 0.03 && t.r < 0.985);
    const rin = Math.max(0.03, Math.min(0.3, main.length ? Math.min(...main.map(t => t.r)) * 0.4 : 0.3));
    const lr = o.rho.map(Math.log), co = o.conv_.coriolis;
    return { rin, zones: zs.map(z => ({ r0: z.r0, r1: z.r1, conv: z.conv })), interfaces: main.filter(t => t.r > rin).map(t => ({ r: t.r, d: t.dov + 0.02 })),
      rho: (r) => Math.exp(interp(lx, lr, r)), vconv: (r) => interp(lx, o.vconv, r), hp: (r) => interp(lx, o.hp, r), coriolis: co, ovs: Math.max(0.01, ...o.tach.map(t => t.dov)),
      COm: Math.min(1500, Math.max(150, 480 * Math.sqrt(Math.max(co, 0.01)))), Rm: 0.5,
      MX: Math.min(2, 6 / Math.max(co, 0.1)) }; // Maxwell stress against turbulent viscous stress for a field in balance with convection: about 3 v / (l Omega)
  }
  g.StarModels = { evolve, KEYS, DEF, compOf, star, reach, withOmega, sstep, analyse, flowInput, roche, interp };
})(typeof self !== 'undefined' ? self : globalThis);
