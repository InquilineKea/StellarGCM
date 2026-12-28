// Hydrostatic, thermal-equilibrium stellar structure by the fitting method: integrate outward from the centre and inward from the
// photosphere, and adjust central pressure, central temperature, radius and luminosity until both meet at a chosen mass.
(function (g) {
  'use strict';
  const S = g.StarPhys, C = S.C, PI4 = 4 * Math.PI;
  // Cash-Karp embedded Runge-Kutta
  const A = [[1 / 5], [3 / 40, 9 / 40], [3 / 10, -9 / 10, 6 / 5], [-11 / 54, 5 / 2, -70 / 27, 35 / 27], [1631 / 55296, 175 / 512, 575 / 13824, 44275 / 110592, 253 / 4096]];
  const B5 = [37 / 378, 0, 250 / 621, 125 / 594, 0, 512 / 1771], B4 = [2825 / 27648, 0, 18575 / 48384, 13525 / 55296, 277 / 14336, 1 / 4];
  const CK = [0, 1 / 5, 3 / 10, 3 / 5, 1, 7 / 8];
  function rkStep(f, x, y, h, k, yo, ye) { // returns the error estimate (max relative), fills yo
    const n = y.length, t = rkStep.t || (rkStep.t = new Float64Array(8));
    f(x, y, k[0]);
    for (let s = 1; s < 6; s++) { for (let i = 0; i < n; i++) { let a = y[i]; for (let j = 0; j < s; j++) a += h * A[s - 1][j] * k[j][i]; t[i] = a; } f(x + CK[s] * h, t, k[s]); }
    let err = 0;
    for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let s = 0; s < 6; s++) { a += B5[s] * k[s][i]; b += B4[s] * k[s][i]; } yo[i] = y[i] + h * a; const e = Math.abs(h * (a - b)) / ye[i]; if (e > err) err = e; }
    return err;
  }
  let FINE = 0; // when set, the largest step (in ln r and ln P) for a finely sampled profile
  function integrate(f, x0, y0, h0, scale, done, rec, tol, maxStep) {
    if (FINE) maxStep = Math.min(maxStep, FINE);
    // steps until done(x, y) > 0, then shortens the last step so that done = 0. rec(x, y) is called at each accepted point.
    const n = y0.length, k = []; for (let s = 0; s < 6; s++) k.push(new Float64Array(n));
    let x = x0, y = Float64Array.from(y0), yo = new Float64Array(n), h = h0, steps = 0;
    for (let i = 0; i < n; i++) if (!isFinite(y[i])) return null;
    if (!isFinite(x)) return null;
    if (rec) rec(x, y);
    while (steps++ < (FINE ? 9000 : 2500)) {
      if (h > maxStep) h = maxStep;
      const err = rkStep(f, x, y, h, k, yo, scale);
      if (!(err < 1e300)) { h *= 0.25; if (h < 1e-12) return null; continue; }
      if (err > tol) { h *= Math.max(0.2, 0.9 * Math.pow(tol / err, 0.25)); if (h < 1e-12) return null; continue; }
      const d1 = done(x + h, yo);
      if (d1 > 0) { // crossed: find the step length that lands on the target
        const d0 = done(x, y); let lo = 0, hi = h, dlo = d0, dhi = d1;
        for (let it = 0; it < 40; it++) {
          const hm = lo + (hi - lo) * Math.min(0.95, Math.max(0.05, -dlo / (dhi - dlo)));
          rkStep(f, x, y, hm, k, yo, scale); const dm = done(x + hm, yo);
          if (dm > 0) { hi = hm; dhi = dm; } else { lo = hm; dlo = dm; }
          if (Math.abs(dm) < 1e-10 || hi - lo < 1e-14) { x += hm; break; }
        }
        if (rec) rec(x, yo);
        return { x, y: Float64Array.from(yo), steps };
      }
      x += h; y.set(yo); if (rec) rec(x, y);
      h *= Math.min(4, 0.9 * Math.pow(tol / (err + 1e-30), 0.2));
    }
    return null;
  }

  function makeStar(par) {
    // par: M (g), comp(q, out) filling {X, Y, Z, AZ, xcno, zbar}, alpha (mixing length / pressure scale height), qfit, tol, eps (false: no burning)
    const om2 = (par.Omega || 0) * (par.Omega || 0), rot = (r, m) => Math.max(0.3, 1 - 2 * om2 * r * r * r / (3 * C.G * m)); // mean centrifugal support of a uniformly rotating shell
    const M = par.M, alpha = par.alpha || 1.8, qfit = par.qfit || 0.5, mfit = qfit * M, tol = par.tol || 1e-6;
    const cmp = { X: 0.7, Y: 0.28, Z: 0.02, co: 0, AZ: 15.5, xcno: 0.014, zbar: 1.2 }, e = {}, nu = {}, gr = {};
    let rhoGuess = 0;
    function point(r, m, L, P, T, o) { // all local quantities at a point
      par.comp(m / M, cmp);
      S.eos(P, T, cmp.X, cmp.Y, cmp.Z + cmp.co, cmp.AZ, e, rhoGuess); rhoGuess = e.rho; // co: carbon and oxygen made by helium burning
      const kap = S.opacity(e.rho, T, cmp.X, cmp.Z, cmp.zbar), grav = C.G * m / (r * r) * rot(r, m);
      S.nuclear(e.rho, T, cmp.X, cmp.Y, cmp.Z, cmp.xcno, nu); if (o) { o.eps = nu.eps; o.pp = nu.pp; o.cno = nu.cno; o.ta = nu.ta; }
      if (par.burn === false) nu.eps = 0; // envelope models: the luminosity is given, not solved for
      S.gradient(P, T, e.rho, kap, e.cp, e.delta, e.gradAd, grav, Math.max(L, 0), m * rot(r, m), alpha, gr);
      if (o) { o.r = r; o.m = m; o.L = L; o.P = P; o.T = T; o.rho = e.rho; o.kap = kap; o.grad = gr.grad; o.gradAd = e.gradAd;
        o.gradRad = gr.gradRad; o.vconv = gr.vconv; o.conv = gr.conv; o.fconv = gr.fconv; o.mu = e.mu; o.beta = e.beta; o.deg = e.deg; o.yH = e.yH; o.yHe2 = e.yHe2; o.yHe1 = e.yHe1; o.cp = e.cp; o.delta = e.delta;
        o.X = cmp.X; o.Y = cmp.Y; o.Z = cmp.Z; o.co = cmp.co; o.g = grav; }
      return e.rho;
    }
    // outward: x = ln r, y = [ln P, ln m, L, ln T]
    function fOut(x, y, d) {
      const r = Math.exp(x), P = Math.exp(y[0]), m = Math.exp(y[1]), T = Math.exp(y[3]), rho = point(r, m, y[2], P, T, null);
      d[0] = -C.G * m * rho / (r * P) * rot(r, m); d[1] = PI4 * r * r * r * rho / m; d[2] = PI4 * r * r * r * rho * nu.eps; d[3] = gr.grad * d[0];
    }
    // inward: x = ln P, y = [ln r, ln(M - m), L, ln T]
    function fIn(x, y, d) {
      const P = Math.exp(x), r = Math.exp(y[0]), me = Math.exp(y[1]), m = M - me, T = Math.exp(y[3]), rho = point(r, m, y[2], P, T, null);
      const fr = rot(r, m); d[0] = -P * r / (C.G * m * rho * fr); d[1] = PI4 * r * r * r * r * P / (C.G * m * me * fr); d[2] = -nu.eps * d[1] * me; d[3] = gr.grad;
    }
    function outward(Pc, Tc, rec, Lscale) {
      rhoGuess = 0; par.comp(0, cmp); S.eos(Pc, Tc, cmp.X, cmp.Y, cmp.Z + cmp.co, cmp.AZ, e, 0); const rc = e.rho;
      S.nuclear(rc, Tc, cmp.X, cmp.Y, cmp.Z, cmp.xcno, nu);
      const m0 = 1e-9 * M, r0 = Math.cbrt(3 * m0 / (PI4 * rc)), P0 = Pc - 2 / 3 * Math.PI * C.G * rc * rc * r0 * r0, L0 = m0 * nu.eps;
      const kap = S.opacity(rc, Tc, cmp.X, cmp.Z, cmp.zbar), gradRad = 3 * kap * nu.eps * Pc / (16 * Math.PI * C.a * C.c * C.G * Tc * Tc * Tc * Tc);
      const T0 = Tc * Math.pow(P0 / Pc, Math.min(gradRad, e.gradAd));
      rhoGuess = rc;
      return integrate(fOut, Math.log(r0), [Math.log(P0), Math.log(m0), L0, Math.log(T0)], 0.05, [1, 1, Lscale, 1], (x, y) => y[1] - Math.log(mfit), rec, tol, 0.2);
    }
    function photosphere(R, L) { // T = Teff where the optical depth is 2/3: P = 2 g / (3 kappa), plus the radiation's push
      const Teff = Math.pow(L / (PI4 * R * R * C.sigma), 0.25), grav = C.G * M / (R * R) * rot(R, M); par.comp(1, cmp);
      const prad = C.a * Teff * Teff * Teff * Teff / 3; let pg = 1e4, rho = 0, P = pg + prad;
      for (let it = 0; it < 80; it++) {
        P = pg + prad; S.eos(P, Teff, cmp.X, cmp.Y, cmp.Z + cmp.co, cmp.AZ, e, rho); rho = e.rho;
        const kap = S.opacity(rho, Teff, cmp.X, cmp.Z, cmp.zbar), geff = Math.max(grav - kap * L / (PI4 * R * R * C.c), 0.02 * grav);
        const pn = 2 * geff / (3 * kap); if (Math.abs(pn / pg - 1) < 1e-7) { pg = pn; break; } pg = Math.sqrt(pg * pn);
      }
      P = pg + prad;
      return { P, Teff, rho, grav };
    }
    function inward(R, L, rec) {
      const ph = photosphere(R, L); rhoGuess = ph.rho;
      const me0 = Math.min(PI4 * R * R * ph.P / ph.grav, 1e-3 * M);
      return integrate(fIn, Math.log(ph.P), [Math.log(R), Math.log(me0), L, Math.log(ph.Teff)], 0.05, [1, 1, L, 1], (x, y) => y[1] - Math.log(M - mfit), rec, tol, 0.25);
    }
    function mismatch(u) { // u = [ln Pc, ln Tc, ln R, ln L]
      const L = Math.exp(u[3]), o = outward(Math.exp(u[0]), Math.exp(u[1]), null, L), i = inward(Math.exp(u[2]), L, null);
      if (!o || !i) return null;
      return [o.x - i.y[0], o.y[0] - i.x, o.y[3] - i.y[3], (o.y[2] - i.y[2]) / L];
    }
    function solve(u0, maxIt) {
      let u = u0.slice(), F = mismatch(u); if (!F) return null; const dbg = g.STAR_DEBUG;
      const norm = (f) => Math.sqrt(f.reduce((s, v) => s + v * v, 0)); let nF = norm(F), it = 0;
      for (; it < (maxIt || 40) && nF > 1e-5; it++) {
        const J = [[], [], [], []], d = 2e-4; let ok = true;
        for (let j = 0; j < 4; j++) { const v = u.slice(); v[j] += d; const Fj = mismatch(v); if (!Fj) { ok = false; break; } for (let i = 0; i < 4; i++) J[i][j] = (Fj[i] - F[i]) / d; }
        if (!ok) return null;
        const dx = lin4(J, F.map(v => -v)); if (!dx) return null;
        let big = 0; for (const v of dx) big = Math.max(big, Math.abs(v)); let s = big > 0.25 ? 0.25 / big : 1, done = false;
        for (let ls = 0; ls < 8; ls++, s *= 0.5) {
          const v = u.map((a, i) => a + s * dx[i]), Fv = mismatch(v);
          if (Fv && norm(Fv) < nF * (1 - 0.1 * s) + 1e-12) { u = v; F = Fv; nF = norm(Fv); done = true; break; }
        }
        if (dbg) console.log('  it', it, 'nF', nF.toExponential(2), 'F', F.map(v => v.toFixed(5)).join(' '), 'dx', dx.map(v => v.toFixed(4)).join(' '), 'done', done);
        if (!done) { if (nF < 2e-4) break; return null; }
      }
      return nF < 2e-4 ? { u, it, err: nF } : null;
    }
    function profile(u, fine) { // the converged model as arrays from centre to surface; fine: largest step, for a finely sampled profile
      const L = Math.exp(u[3]), R = Math.exp(u[2]), pts = [], pin = []; FINE = fine || 0;
      outward(Math.exp(u[0]), Math.exp(u[1]), (x, y) => { const o = {}; point(Math.exp(x), Math.exp(y[1]), y[2], Math.exp(y[0]), Math.exp(y[3]), o); pts.push(o); }, L);
      inward(R, L, (x, y) => { const o = {}; point(Math.exp(y[0]), M - Math.exp(y[1]), y[2], Math.exp(x), Math.exp(y[3]), o); pin.push(o); });
      FINE = 0; pin.reverse(); pin.shift(); const all = pts.concat(pin);
      return { M, R, L, Teff: Math.pow(L / (PI4 * R * R * C.sigma), 0.25), Pc: Math.exp(u[0]), Tc: Math.exp(u[1]), rhoc: all[0].rho, pts: all, u };
    }
    // Envelope model for giants: the luminosity is given. The radius is chosen so that the envelope, integrated inward, meets an inert
    // isothermal core of the given mass with the same radius, pressure and temperature (the method of Paczynski's envelope models).
    function giant(L, lnR0, fixed) {
      const at = (lR) => inward(Math.exp(lR), L, null);
      let a = lnR0 - 3, b = lnR0 + 3, core = null, env = null, lnPc = 0;
      const coreFor = (en) => { // central pressure for which the core has the envelope's base pressure at the fitting mass
        let lo = Math.log(1e19), hi = Math.log(1e27), o = null; const Tc = Math.exp(en.y[3]);
        for (let it = 0; it < 50; it++) { const mid = 0.5 * (lo + hi); o = outward(Math.exp(mid), Tc, null, L); if (o && o.y[0] > en.x) hi = mid; else lo = mid; }
        lnPc = 0.5 * (lo + hi); return outward(Math.exp(lnPc), Tc, null, L);
      };
      if (fixed) { // radius imposed: the core is matched in pressure only, and the radii of core and envelope base are left unequal
        env = at(lnR0); if (!env) return null; core = coreFor(env); if (!core) return null;
        return { u: [lnPc, env.y[3], lnR0, Math.log(L)], gap: [core.x - env.y[0], core.y[0] - env.x] };
      }
      // the envelope's base radius falls from a large value (the envelope holds all the mass) to a small one as the star shrinks
      let rc = Math.log(0.02 * C.Rsun);
      for (let outer = 0; outer < 6; outer++) {
        let lo = a, hi = b;
        for (let x = b - 0.1; x > a; x -= 0.1) { const en = at(x); if (en && en.y[0] <= rc) { lo = x; break; } hi = x; } // the largest star whose envelope reaches down to the core: smaller ones can cross again
        for (let it = 0; it < 60; it++) { const mid = 0.5 * (lo + hi), en = at(mid); if (!en || en.y[0] > rc) hi = mid; else lo = mid; if (hi - lo < 1e-13) break; }
        env = at(lo) || at(hi); if (!env) return null; core = coreFor(env); if (!core) return null;
        if (Math.abs(core.x - rc) < 1e-4) { rc = core.x; break; } rc = core.x;
      }
      const lR = Math.log(Math.exp(env.y[0])) * 0 + (function () { let lo = a, hi = b; for (let x = b - 0.1; x > a; x -= 0.1) { const en = at(x); if (en && en.y[0] <= rc) { lo = x; break; } hi = x; } for (let it = 0; it < 60; it++) { const mid = 0.5 * (lo + hi), en = at(mid); if (!en || en.y[0] > rc) hi = mid; else lo = mid; if (hi - lo < 1e-13) break; } return lo; })();
      return { u: [lnPc, env.y[3], lR, Math.log(L)], gap: [core.x - env.y[0], core.y[0] - env.x] };
    }
    return { solve, profile, mismatch, outward, inward, photosphere, giant };
  }
  function lin4(A, b) { // Gaussian elimination with pivoting
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-300) return null; [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    const x = new Array(n);
    for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
    return x;
  }
  g.StarStructure = { makeStar };
})(typeof self !== 'undefined' ? self : globalThis);
