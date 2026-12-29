// Asteroseismology of the structure model: linear adiabatic oscillations.
//   Radial modes: the exact second-order equations in zeta = xi_r / r and p = dP/P (Lagrangian),
//       x dzeta/dx = -3 zeta - p / Gamma1,   x dp/dx = V [p + (4 + c1 w2) zeta],
//       regular at the centre, p = 0 at the surface.
//   Non-radial modes: the fourth-order equations in Dziembowski's variables y1..y4 (Unno et al. 1989), no Cowling approximation,
//       x y1' = (Vg - 3) y1 + (L2 / (c1 w2) - Vg) y2 + Vg y3,   x y2' = (c1 w2 - A) y1 + (A - U + 1) y2 - A y3,
//       x y3' = (1 - U) y3 + y4,                                 x y4' = U A y1 + U Vg y2 + (L2 - U Vg) y3 - U y4,
//       two regular solutions from the centre and two from the surface (y1 - y2 + y3 = 0, (l + 1) y3 + y4 = 0) matched at a fitting point.
//   V = G m rho / (r P), Vg = V / Gamma1, U = 4 pi rho r^3 / m, c1 = (r/R)^3 M / m, A = r N^2 / g, w2 = (2 pi nu)^2 R^3 / (G M), L2 = l (l + 1).
// A grey Eddington atmosphere is added above the photosphere, and the surface condition (no pressure change) is applied at its top,
// optical depth 0.001. The outer layers are still crude (no turbulent pressure, adiabatic), so high frequencies carry a "surface effect".
(function (g) {
  'use strict';
  const S = g.StarPhys, C = S.C, MU = 1e6;
  function prepare(pr, noAtm) {
    const p0 = pr.pts, R = pr.R, M = pr.M, p = []; for (const q of p0) if (!p.length || q.r > p[p.length - 1].r * (1 + 1e-9)) p.push(q);
    if (!noAtm) { // grey Eddington atmosphere above the photosphere: T^4 = 3/4 Teff^4 (tau + 2/3), dP/dtau = g / kappa, out to tau = 0.001
      const q0 = p[p.length - 1], e = {}, AZ = (q0.Z * 15.5 + q0.co * 13.7) / (q0.Z + q0.co + 1e-30), zb = 1 + q0.Y + 6 * q0.co, NA = 90, t0 = 2 / 3, t1 = 1e-3; let P = q0.P, r = q0.r, rho = q0.rho, tau = t0, Tp = q0.T, Pp = q0.P;
      const kapAt = (PP, TT) => { S.eos(PP, TT, q0.X, q0.Y, q0.Z + q0.co, AZ, e, rho); return S.opacity(e.rho, TT, q0.X, q0.Z, zb); }, Tof = (t) => pr.Teff * Math.pow(0.75 * (t + 2 / 3), 0.25);
      for (let k = 1; k <= NA && tau > t1; k++) { const dl = -0.08, g = C.G * M / (r * r), k1 = kapAt(P, Tof(tau)), tm = Math.max(tau + 0.5 * dl * k1 * P / g, 0.3 * tau), Pm = P * Math.exp(0.5 * dl), k2 = kapAt(Pm, Tof(tm)), rm = e.rho; // steps in ln P: d tau = kappa P / g d ln P
        const tn = tau + dl * k2 * Pm / g; if (!(tn > 0)) break; r -= dl * Pm / (rm * g); P *= Math.exp(dl); tau = tn;
        const T = Tof(tau); S.eos(P, T, q0.X, q0.Y, q0.Z + q0.co, AZ, e, rho); rho = e.rho; if (!(rho > 0) || !isFinite(P)) break;
        p.push({ r, m: M, P, T, rho, X: q0.X, Y: q0.Y, Z: q0.Z, co: q0.co, delta: e.delta, gradAd: e.gradAd, grad: Math.log(T / Tp) / Math.log(P / Pp), conv: false, atm: true, g: C.G * M / (r * r) }); Tp = T; Pp = P; } }
    const n = p.length, f = () => new Float64Array(n), o = { n, R, M, x: f(), lx: f(), V: f(), G1: f(), U: f(), c1: f(), A: f(), c: f(), rho: f(), N2: f(), conv: f() }, e = {}, eps = 1e-4;
    const rhoAt = (q, c) => { S.eos(q.P, q.T, c.X, c.Y, c.Z + c.co, (c.Z * 15.5 + c.co * 13.7) / (c.Z + c.co + 1e-30), e, q.rho); return e.rho; };
    let G1ph = 5 / 3;
    for (let i = 0; i < n; i++) { const q = p[i]; S.eos(q.P * (1 + eps), q.T, q.X, q.Y, q.Z + q.co, (q.Z * 15.5 + q.co * 13.7) / (q.Z + q.co + 1e-30), e, q.rho);
      const al = Math.log(e.rho / q.rho) / Math.log(1 + eps), G1e = 1 / Math.max(al - q.delta * q.gradAd, 0.3), G1 = q.atm ? Math.max(G1e, G1ph) : (G1ph = G1e); // above the photosphere radiation is not trapped, so the equation of state's radiation term must not soften the gas
      o.x[i] = q.r / R; o.lx[i] = Math.log(o.x[i]); o.V[i] = C.G * q.m * q.rho / (q.r * q.P); o.G1[i] = G1; o.U[i] = 4 * Math.PI * q.rho * q.r * q.r * q.r / q.m; o.c1[i] = Math.pow(q.r / R, 3) * M / q.m;
      o.c[i] = Math.sqrt(G1 * q.P / q.rho); o.rho[i] = q.rho; o.conv[i] = q.conv ? 1 : 0; o.A[i] = o.V[i] * q.delta * (q.gradAd - q.grad); }
    for (let i = 1; i < n - 1; i++) { const a = p[i - 1], b = p[i + 1], q = p[i]; if (a.X !== b.X || a.Y !== b.Y || a.co !== b.co) o.A[i] -= Math.log(rhoAt(q, b) / rhoAt(q, a)) / (o.lx[i + 1] - o.lx[i - 1]); } // composition gradient
    for (let i = 0; i < n; i++) o.N2[i] = o.A[i] * C.G * p[i].m / Math.pow(p[i].r, 3);
    o.nuDyn = Math.sqrt(C.G * M / (R * R * R)) / (2 * Math.PI); o.w2of = (nu) => Math.pow(nu / o.nuDyn, 2);
    let tau = 0; const t = f(); for (let i = 1; i < n; i++) { tau += (p[i].r - p[i - 1].r) * 0.5 * (1 / o.c[i] + 1 / o.c[i - 1]); t[i] = tau; } o.tau = t; o.T = tau + p[0].r / o.c[0];
    const q = p[n - 1]; o.nuAc = 0; for (let i = n - 1; i >= 0 && (p[i].atm || i === n - 1); i--) o.nuAc = Math.max(o.nuAc, o.c[i] * p[i].rho * p[i].g / (4 * Math.PI * p[i].P)); o.Teff = pr.Teff; o.L = pr.L;
    o.pts = p; return o;
  }
  // ---- radial modes -----------------------------------------------------------------------------------------------------------------
  function radial(m, w2, rec) {
    const n = m.n; let z = 1, p = -3 * m.G1[0], nodes = 0; if (rec) { rec.z[0] = z; rec.p[0] = p; }
    for (let i = 0; i < n - 1; i++) { const h = m.lx[i + 1] - m.lx[i], V0 = m.V[i], V1 = m.V[i + 1], Vm = 0.5 * (V0 + V1), g0 = 1 / m.G1[i], g1 = 1 / m.G1[i + 1], gm = 0.5 * (g0 + g1), a0 = 4 + m.c1[i] * w2, a1 = 4 + m.c1[i + 1] * w2, am = 0.5 * (a0 + a1);
      const k1z = -3 * z - p * g0, k1p = V0 * (p + a0 * z), z2 = z + 0.5 * h * k1z, p2 = p + 0.5 * h * k1p, k2z = -3 * z2 - p2 * gm, k2p = Vm * (p2 + am * z2), z3 = z + 0.5 * h * k2z, p3 = p + 0.5 * h * k2p, k3z = -3 * z3 - p3 * gm, k3p = Vm * (p3 + am * z3),
        z4 = z + h * k3z, p4 = p + h * k3p, k4z = -3 * z4 - p4 * g1, k4p = V1 * (p4 + a1 * z4), zn = z + h / 6 * (k1z + 2 * k2z + 2 * k3z + k4z); p += h / 6 * (k1p + 2 * k2p + 2 * k3p + k4p); if (zn * z < 0) nodes++; z = zn;
      if (rec) { rec.z[i + 1] = z; rec.p[i + 1] = p; } const s = Math.abs(z) + Math.abs(p); if (s > 1e100 && !rec) { z /= s; p /= s; } }
    return { D: p / Math.hypot(z, p), nodes }; // dP = 0 at the photosphere, the same condition as the non-radial modes
  }
  // ---- non-radial modes ------------------------------------------------------------------------------------------------------------------
  const der = (m, i, t, l2, w2, y, d, o) => { // coefficients at node i (t = 0) or midway to i + 1 (t = 0.5)
    const j = t ? i + 1 : i, w = t ? 0.5 : 0, V = m.V[i] + w * (m.V[j] - m.V[i]), Vg = V / (m.G1[i] + w * (m.G1[j] - m.G1[i])), U = m.U[i] + w * (m.U[j] - m.U[i]), cw = (m.c1[i] + w * (m.c1[j] - m.c1[i])) * w2, A = m.A[i] + w * (m.A[j] - m.A[i]);
    d[o] = (Vg - 3) * y[0] + (l2 / cw - Vg) * y[1] + Vg * y[2]; d[o + 1] = (cw - A) * y[0] + (A - U + 1) * y[1] - A * y[2]; d[o + 2] = (1 - U) * y[2] + y[3]; d[o + 3] = U * A * y[0] + U * Vg * y[1] + (l2 - U * Vg) * y[2] - U * y[3]; };
  const K = new Float64Array(16), Y = new Float64Array(4), T = new Float64Array(4);
  function shoot(m, l, w2, i0, i1, y0, rec, col) { // RK4 along the mesh from node i0 to node i1 (either direction)
    const l2 = l * (l + 1), dir = i1 > i0 ? 1 : -1; Y.set(y0); if (rec) for (let q = 0; q < 4; q++) rec[col * 4 + q][i0] = Y[q];
    for (let i = i0; i !== i1; i += dir) { const a = dir > 0 ? i : i - 1, h = (m.lx[a + 1] - m.lx[a]) * dir; // interval between nodes a and a + 1
      der(m, dir > 0 ? a : a + 1, 0, l2, w2, Y, K, 0); for (let q = 0; q < 4; q++) T[q] = Y[q] + 0.5 * h * K[q]; der(m, a, 0.5, l2, w2, T, K, 4); for (let q = 0; q < 4; q++) T[q] = Y[q] + 0.5 * h * K[4 + q]; der(m, a, 0.5, l2, w2, T, K, 8);
      for (let q = 0; q < 4; q++) T[q] = Y[q] + h * K[8 + q]; der(m, dir > 0 ? a + 1 : a, 0, l2, w2, T, K, 12); for (let q = 0; q < 4; q++) Y[q] += h / 6 * (K[q] + 2 * K[4 + q] + 2 * K[8 + q] + K[12 + q]);
      if (rec) for (let q = 0; q < 4; q++) rec[col * 4 + q][i + dir] = Y[q]; else { const s = Math.abs(Y[0]) + Math.abs(Y[1]) + Math.abs(Y[2]) + Math.abs(Y[3]); if (s > 1e60) for (let q = 0; q < 4; q++) Y[q] /= s; } }
    return Float64Array.from(Y);
  }
  function det4(a) { const M = a.map((r) => r.slice()); let d = 1; for (let c = 0; c < 4; c++) { let p = c; for (let r = c + 1; r < 4; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (M[p][c] === 0) return 0; if (p !== c) { [M[p], M[c]] = [M[c], M[p]]; d = -d; } d *= M[c][c];
    for (let r = c + 1; r < 4; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; } } return d; }
  // i0 > 0: the inner part is left out and the mode starts at node i0 with no in-and-out motion there (a wall). Used for luminous giants, whose
  // envelope sound waves are cut off from the core by a thick layer where they cannot travel.
  function starts(m, l, w2, i0) { return i0 ? [[0, 1, 0, 0], [0, 0, 1, l], [1, 1, 0, 0], [0, 1, 1, -(l + 1)]] : [[1, m.c1[0] * w2 / l, 0, 0], [0, 0, 1, l], [1, 1, 0, 0], [0, 1, 1, -(l + 1)]]; }
  function nonradial(m, l, w2, ifit, i0) {
    i0 = i0 || 0; const s = starts(m, l, w2, i0), v = [shoot(m, l, w2, i0, ifit, s[0]), shoot(m, l, w2, i0, ifit, s[1]), shoot(m, l, w2, m.n - 1, ifit, s[2]), shoot(m, l, w2, m.n - 1, ifit, s[3])];
    for (const q of v) { const nn = Math.hypot(q[0], q[1], q[2], q[3]) || 1; for (let k = 0; k < 4; k++) q[k] /= nn; }
    return det4([0, 1, 2, 3].map((r) => [v[0][r], v[1][r], -v[2][r], -v[3][r]]));
  }
  function eigen(m, l, w2, ifit, i0) { // the mode's displacement: y1 = xi_r / r, y2 = c1 w2 xi_h / r
    i0 = i0 || 0; const n = m.n, rec = []; for (let q = 0; q < 16; q++) rec.push(new Float64Array(n)); const s = starts(m, l, w2, i0);
    shoot(m, l, w2, i0, ifit, s[0], rec, 0); shoot(m, l, w2, i0, ifit, s[1], rec, 1); shoot(m, l, w2, n - 1, ifit, s[2], rec, 2); shoot(m, l, w2, n - 1, ifit, s[3], rec, 3);
    // coefficients (1, b, c, d) with A + b B = c C + d D at the fitting point, by least squares
    const col = (k) => [0, 1, 2, 3].map((q) => rec[k * 4 + q][ifit]), sc = [0, 1, 2, 3].map((k) => Math.hypot(...col(k)) || 1), Av = col(0).map((v) => v / sc[0]), Mx = [col(1).map((v) => v / sc[1]), col(2).map((v) => -v / sc[2]), col(3).map((v) => -v / sc[3])];
    const N = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) for (let q = 0; q < 4; q++) N[i][j] += Mx[i][q] * Mx[j][q]; for (let q = 0; q < 4; q++) b[i] -= Mx[i][q] * Av[q]; }
    const d3 = (a) => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]), D = d3(N) || 1e-300;
    const sol = [0, 1, 2].map((k) => d3(N.map((r, i) => r.map((v, j) => j === k ? b[i] : v))) / D), cf = [1 / sc[0], sol[0] / sc[1], sol[1] / sc[2], sol[2] / sc[3]];
    const y1 = new Float64Array(n), y2 = new Float64Array(n); for (let i = 0; i < n; i++) { const a = i <= ifit ? 0 : 2; y1[i] = cf[a] * rec[a * 4][i] + cf[a + 1] * rec[(a + 1) * 4][i]; y2[i] = cf[a] * rec[a * 4 + 1][i] + cf[a + 1] * rec[(a + 1) * 4 + 1][i]; }
    let np = 0, ng = 0; for (let i = 1; i < n; i++) if (y1[i] * y1[i - 1] < 0) { if (y2[i] * (y1[i] - y1[i - 1]) < 0) np++; else ng++; } // Scuflaire's node count
    return { y1, y2, np, ng };
  }
  // Gravity-wave cavity: the stable region with the largest integral of N / r. Returns that integral and the node range.
  function cavity(m) { let best = 0, cur = 0, i0 = 0, bi = [0, 0]; const n = m.n; for (let i = 1; i < n; i++) { const ok = m.N2[i] > 0 && m.N2[i - 1] > 0 && m.x[i] < 0.98; if (ok) { if (!cur) i0 = i - 1; cur += 0.5 * (Math.sqrt(m.N2[i]) + Math.sqrt(m.N2[i - 1])) * (m.lx[i] - m.lx[i - 1]); } if (!ok || i === n - 1) { if (cur > best) { best = cur; bi = [i0, i - 1]; } cur = 0; } } return { best, bi }; }
  const DENSE2 = 12, DENSEL = [0, 0, 16, 12]; // the same limit for degree 2 (16) and degree 3 (12), whose mixed modes are denser and barely visible in real stars
  const DENSE = 40; // more mixed modes than this per radial order: only the envelope modes are computed
  function density(m, l) { const cv = cavity(m), dPi = cv.best > 0 ? 2 * Math.PI * Math.PI / cv.best / Math.sqrt(l * (l + 1)) : 0, Ms = m.M / C.Msun, Rs = m.R / C.Rsun, numax = 3090e-6 * Ms / (Rs * Rs) / Math.sqrt(m.Teff / 5777); return dPi > 0 ? 1 / (2 * m.T) / (numax * numax * dPi) : 0; }
  // Finer mesh in the core, so that gravity waves near the frequency of maximum power are resolved (at most 0.4 radians of phase per step).
  // Only done where the mixed modes are few enough per radial order to be worth computing: subgiants and low-luminosity red giants.
  function tune(m, lmax) {
    lmax = lmax === undefined ? 3 : lmax; if (lmax < 1 || m.tuned) return m; const Ms = m.M / C.Msun, Rs = m.R / C.Rsun, numax = 3090e-6 * Ms / (Rs * Rs) / Math.sqrt(m.Teff / 5777), dnu = 1 / (2 * m.T);
    let lt = 0; for (let l = 1; l <= lmax; l++) { const d = density(m, l); if (d > 1.5 && d <= (l === 1 ? DENSE : DENSEL[l] || DENSE2)) lt = l; } if (!lt) return m;
    const w = 2 * Math.PI * Math.max(numax - 3.2 * dnu, 0.6 * dnu), L = Math.sqrt(lt * (lt + 1)), n = m.n, sub = new Int32Array(n); let tot = n;
    for (let i = 0; i < n - 1; i++) { const ph = m.N2[i] > 0 && m.x[i] < 0.98 ? L * Math.sqrt(Math.max(m.N2[i], m.N2[i + 1])) * (m.lx[i + 1] - m.lx[i]) / w : 0; sub[i] = Math.max(1, Math.min(200, Math.ceil(ph / 0.4))); tot += sub[i] - 1; }
    if (tot === n || tot > 60000) return m;
    const o = Object.assign({}, m), keys = ['x', 'lx', 'V', 'G1', 'U', 'c1', 'A', 'c', 'rho', 'N2', 'conv', 'tau']; for (const k of keys) o[k] = new Float64Array(tot);
    let j = 0; for (let i = 0; i < n; i++) { const ns = i < n - 1 ? sub[i] : 1; for (let q = 0; q < ns; q++, j++) { const t = q / ns; for (const k of keys) o[k][j] = k === 'conv' ? m.conv[i] : k === 'rho' || k === 'c' ? Math.exp(Math.log(m[k][i]) + t * (i < n - 1 ? Math.log(m[k][i + 1] / m[k][i]) : 0)) : m[k][i] + t * (i < n - 1 ? m[k][i + 1] - m[k][i] : 0); o.x[j] = Math.exp(o.lx[j]); } }
    o.n = tot; o.tuned = true; return o;
  }
  function roots(fn, lo, hi, stepOf, max) { // sign changes of fn between lo and hi, refined by bisection
    const out = []; let a = lo, fa = fn(a); while (a < hi && out.length < max) { const b = Math.min(hi, a + stepOf(a)), fb = fn(b);
      if (fa * fb < 0) { let x0 = a, x1 = b, f0 = fa; for (let it = 0; it < 44; it++) { const xm = 0.5 * (x0 + x1), fm = fn(xm); if (f0 * fm <= 0) x1 = xm; else { x0 = xm; f0 = fm; } if (x1 - x0 < 1e-9 * xm) break; } out.push(0.5 * (x0 + x1)); }
      a = b; fa = fb; } return out; }
  // ---- everything for one star ---------------------------------------------------------------------------------------------------------
  function analyse(pr, opt) {
    opt = opt || {}; const m = opt.mesh || tune(prepare(pr, opt.noAtm), opt.lmax), n = m.n, Ms = m.M / C.Msun, Rs = m.R / C.Rsun, out = { warn: [] };
    out.dnuScal = 135.1 * Math.sqrt(Ms / (Rs * Rs * Rs)); out.numax = 3090 * Ms / (Rs * Rs) / Math.sqrt(m.Teff / 5777); out.T = m.T; out.dnuAs = MU / (2 * m.T); out.nuAc = m.nuAc * MU; out.nuDyn = m.nuDyn * MU;
    { const cv = cavity(m), bi = cv.bi; let nmax = 0; for (let i = bi[0]; i <= bi[1]; i++) nmax = Math.max(nmax, Math.sqrt(Math.max(m.N2[i], 0))); out.dPi1 = cv.best > 0 ? 2 * Math.PI * Math.PI / cv.best / Math.SQRT2 : 0; out.gcav = [m.x[bi[0]], m.x[bi[1]]]; out.nBV = nmax / (2 * Math.PI) * MU; m.iEnv = Math.min(bi[1] + 1, n - 3); }
    out.mixPerOrder = [0, 0, 0, 0]; out.envOnly = [];
    // radial modes
    const fr = (nu) => radial(m, m.w2of(nu * 1e-6), null).D, hiNu = Math.min(out.nuAc, opt.hi || Math.max(1.9 * out.numax, 12 * out.dnuAs)), step = out.dnuAs / 24;
    const rad = roots(fr, Math.min(0.35 * out.nuDyn, 0.3 * out.dnuAs), hiNu, () => step, 45).map((nu) => ({ l: 0, nu, n: radial(m, m.w2of(nu * 1e-6), null).nodes + 1 }));
    out.modes = rad.slice(); out.fund = rad.length ? rad[0].nu : 0;
    // non-radial modes, where the mesh resolves the gravity waves
    const ifit = (() => { let i = 0; while (i < n - 2 && m.x[i] < (opt.xfit || 0.35)) i++; return i; })(), lmax = opt.lmax === undefined ? 3 : opt.lmax, nl = Math.max(out.nBV * 1.05, 0.5 * out.dnuAs), lo = Math.max(nl, opt.lo || 0);
    let dl = 0; for (let i = 1; i < n; i++) if (m.N2[i] > 0 && m.x[i] < 0.98) dl = Math.max(dl, Math.sqrt(m.N2[i]) * (m.lx[i] - m.lx[i - 1]));
    out.kern = [];
    for (let l = 1; l <= lmax; l++) { const L = Math.sqrt(l * (l + 1)), res = L * dl / (2 * Math.PI * 0.8) * MU, lo2 = opt.lo || (lo < out.numax - 7 * out.dnuAs ? lo : Math.max(res, out.numax - 7 * out.dnuAs, 0.6 * out.dnuAs)); // res: lowest frequency whose gravity waves the mesh resolves
      const dens = density(m, l), giantLike = dens > 3 && out.gcav[1] < 0.3; out.mixPerOrder[l] = dens; let i0 = 0, a = lo2, b = hiNu, max = 60;
      if (giantLike && rad.length < 4) { if (l === 1) out.warn.push('non-radial modes: only ' + rad.length + ' radial overtones lie below the cut-off, too few for a regular pattern'); continue; }
      if (giantLike && (dens > (l === 1 ? DENSE : DENSEL[l] || DENSE2) || res > lo2 * 1.001)) { i0 = m.iEnv; out.envOnly.push(l); a = Math.max(0.6 * out.dnuAs, out.numax - 4.5 * out.dnuAs); b = Math.min(hiNu, out.numax + 4.5 * out.dnuAs); } // envelope modes only
      else if (res > lo2 * 1.001 || lo2 >= hiNu) { out.warn.push('l=' + l + ': gravity waves in the core are too short for the mesh below ' + res.toFixed(0) + ' microhertz'); continue; }
      else if (giantLike) { const hw = l === 1 ? 2.6 : 1.3; a = Math.max(lo2, out.numax - hw * out.dnuAs); b = Math.min(hiNu, out.numax + hw * out.dnuAs); max = 200; } // degree 2 and 3: a narrower window, their modes are twice as dense
      const jf = Math.max(ifit, i0 + 4), fn = (nu) => nonradial(m, l, m.w2of(nu * 1e-6), jf, i0), st = (nu) => i0 ? step : Math.min(step, out.dPi1 > 0 ? nu * nu * 1e-6 * out.dPi1 / L / 8 : step);
      for (const nu of roots(fn, a, b, st, max)) { const e = eigen(m, l, m.w2of(nu * 1e-6), jf, i0), nn = e.np - e.ng, mode = { l, nu, n: nn, np: e.np, ng: e.ng }; if (i0) { mode.env = 1; mode.n = e.np; mode.ng = 0; }
        // inertia and rotational kernel pieces on a thinned mesh: rho x^2 (xi_r^2, xi_h^2, xi_r xi_h)
        const w2 = m.w2of(nu * 1e-6); let I = 0, Ic = 0; const ks = Math.max(1, Math.floor(n / 260)), kx = [], ka = [], kb = [], kc = [];
        for (let i = 0; i < n; i++) { const xr = e.y1[i] * m.x[i], xh = e.y2[i] * m.x[i] / (m.c1[i] * w2), q = m.rho[i] * m.x[i] * m.x[i], dx = i > 0 ? m.x[i] - m.x[i - 1] : m.x[0], v = q * (xr * xr + l * (l + 1) * xh * xh) * dx; I += v; if (m.x[i] < out.gcav[1] && out.gcav[1] < 0.9) Ic += v;
          if (i % ks === 0 || i === n - 1) { kx.push(m.x[i]); ka.push(q * xr * xr); kb.push(q * xh * xh); kc.push(q * xr * xh); } }
        const xs = e.y1[n - 1], hs = e.y2[n - 1] / w2; mode.inertia = I / (xs * xs + l * (l + 1) * hs * hs) * 4 * Math.PI * C.Rsun ** 0 / (m.M / (m.R ** 3)); mode.core = Ic / I;
        if (Math.abs(nu - out.numax) < 3.2 * out.dnuAs || opt.allKern) out.kern.push({ l, n: mode.n, nu, x: Float32Array.from(kx), a: Float32Array.from(ka), b: Float32Array.from(kb), c: Float32Array.from(kc) });
        out.modes.push(mode); } }
    // observed-style separations near the frequency of maximum power
    { const near = rad.filter((q) => Math.abs(q.nu - out.numax) < 4.5 * out.dnuAs); if (near.length >= 3) out.dnu = (near[near.length - 1].nu - near[0].nu) / (near.length - 1); else if (rad.length >= 3) out.dnu = (rad[rad.length - 1].nu - rad[0].nu) / (rad.length - 1); else out.dnu = 0;
      const l2 = out.modes.filter((q) => q.l === 2); let s = 0, c = 0; for (const a of near) { let b = null; for (const q of l2) if (q.nu < a.nu && a.nu - q.nu < 0.4 * out.dnuAs && (!b || q.nu > b.nu)) b = q; if (b) { s += a.nu - b.nu; c++; } } out.d02 = c ? s / c : 0; }
    // profiles for the page, thinned
    { const ks = Math.max(1, Math.floor(n / 400)), x = [], c = [], N = [], G = []; for (let i = 0; i < n; i += ks) { x.push(m.x[i]); c.push(m.c[i] / 1e5); N.push(Math.sqrt(Math.max(m.N2[i], 0)) / (2 * Math.PI) * MU); G.push(m.G1[i]); } out.prof = { x, c, N, G1: G }; }
    return out;
  }
  // One mode's displacement with depth, thinned: xr = radial displacement over its surface value, xh = horizontal likewise,
  // er = r sqrt(rho) xi_r scaled to a largest value of 1 (shows where the mode's energy sits), nodes = zeros of xi_r.
  function modeShape(m, l, nu, xfit, env) {
    const n = m.n, w2 = m.w2of(nu * 1e-6), xr = new Float64Array(n), xh = new Float64Array(n);
    if (l === 0) { const rec = { z: new Float64Array(n), p: new Float64Array(n) }; radial(m, w2, rec); for (let i = 0; i < n; i++) xr[i] = rec.z[i] * m.x[i]; }
    else { let ifit = 0; while (ifit < n - 2 && m.x[ifit] < (xfit || 0.35)) ifit++; const i0 = env ? m.iEnv || 0 : 0; ifit = Math.max(ifit, i0 + 4); const e = eigen(m, l, w2, ifit, i0); for (let i = 0; i < n; i++) { xr[i] = e.y1[i] * m.x[i]; xh[i] = e.y2[i] * m.x[i] / (m.c1[i] * w2); } }
    const s = xr[n - 1] || 1, ks = Math.max(1, Math.floor(n / 500)), o = { x: [], xr: [], xh: [], er: [], nodes: 0 }; let em = 1e-300; for (let i = 1; i < n; i++) if (xr[i] * xr[i - 1] < 0) o.nodes++;
    for (let i = 0; i < n; i++) em = Math.max(em, Math.abs(m.x[i] * Math.sqrt(m.rho[i]) * xr[i]));
    for (let i = 0; i < n; i += ks) { o.x.push(m.x[i]); o.xr.push(xr[i] / s); o.xh.push(xh[i] / s); o.er.push(m.x[i] * Math.sqrt(m.rho[i]) * xr[i] / em); }
    return o;
  }
  // ---- driving and damping of a radial mode by heat flow -------------------------------------------------------------------------------
  // The motion is the adiabatic mode's (zeta = xi / r, p = dP/P); the heat equation is then solved for the entropy change s = dS / cp that
  // the motion forces, as a complex amplitude (time dependence exp(i w t)):
  //     i w cp T s = -d(dL)/dm,     dL / L_rad = 4 zeta + (4 - kT) dT/T - kr drho/rho + (d(dT/T)/d ln P) / grad,
  //     dT/T = gradAd p + s,        drho/rho = p / Gamma1 - delta s,
  // with kT, kr the opacity's slopes in temperature and density. The convective luminosity is held fixed ("frozen convection"), the centre is
  // adiabatic and the photosphere radiates as a black body, dL/L = 2 zeta + 4 dT/T. Deep down s vanishes and this is the quasi-adiabatic
  // work integral; near the surface, where the gas holds little heat, s adjusts until the luminosity change passes through unchanged.
  // Growth rate of the amplitude: eta = -(1 / 2 w) Sum cp T gradAd p Im(s) dm / Int xi^2 dm. See Cox 1980, Theory of Stellar Pulsation.
  // Left out: the back-reaction of s on the motion, the response of convection, and changes in burning.
  function drive(pr, nu) {
    const m = prepare(pr), N = m.n, P = m.pts, n = (() => { let k = N; while (k > 2 && P[k - 1].atm) k--; return k; })(), w2 = m.w2of(nu * 1e-6), w = 2 * Math.PI * nu * 1e-6, rec = { z: new Float64Array(N), p: new Float64Array(N) }; radial(m, w2, rec);
    const f = () => new Float64Array(n), th = f(), B = f(), A0 = f(), e = 0.01, le = Math.log((1 + e) / (1 - e));
    for (let i = 0; i < n; i++) { const q = P[i], zb = 1 + q.Y + 6 * q.co, kT = Math.log(S.opacity(q.rho, q.T * (1 + e), q.X, q.Z, zb) / S.opacity(q.rho, q.T * (1 - e), q.X, q.Z, zb)) / le,
        kr = Math.log(S.opacity(q.rho * (1 + e), q.T, q.X, q.Z, zb) / S.opacity(q.rho * (1 - e), q.T, q.X, q.Z, zb)) / le; th[i] = q.gradAd * rec.p[i];
      A0[i] = 4 * rec.z[i] + (4 - kT) * th[i] - kr * rec.p[i] / m.G1[i]; B[i] = 4 - kT + kr * q.delta; }
    // half points k = i + 1/2: dL_k = Lr_k [a_k + bm_k s_i + bp_k s_{i+1}]
    const Lr = f(), a = f(), bm = f(), bp = f(), C_ = f();
    for (let i = 0; i < n - 1; i++) { const q0 = P[i], q1 = P[i + 1], dlp = Math.log(q1.P / q0.P), gr = Math.max(0.5 * (q0.grad + q1.grad), 1e-3), d = 1 / (dlp * gr), fc = Math.min(1, Math.max(0, 0.5 * ((q0.fconv || 0) + (q1.fconv || 0))));
      Lr[i] = (1 - fc) * Math.max(0.5 * (q0.L + q1.L), 0); a[i] = 0.5 * (A0[i] + A0[i + 1]) + (th[i + 1] - th[i]) * d; bm[i] = 0.5 * B[i] - d; bp[i] = 0.5 * B[i + 1] + d; }
    Lr[n - 1] = (1 - Math.min(1, P[n - 1].fconv || 0)) * P[n - 1].L; a[n - 1] = 2 * rec.z[n - 1] + 4 * th[n - 1]; bm[n - 1] = 4; bp[n - 1] = 0; // photosphere
    for (let i = 1; i < n; i++) { const dm = 0.5 * ((i < n - 1 ? P[i + 1].m : P[i].m) - P[i - 1].m); C_[i] = w * P[i].cp * P[i].T * dm; }
    // node i (1..n-1): i C s_i + Lr_i (a_i + bm_i s_i + bp_i s_{i+1}) - Lr_{i-1} (a_{i-1} + bm_{i-1} s_{i-1} + bp_{i-1} s_i) = 0, s_0 = 0; complex Thomas algorithm
    const sr = f(), si = f(), cr = f(), ci = f(), dr = f(), di = f();
    for (let i = 1; i < n; i++) { const lo = i > 1 ? -Lr[i - 1] * bm[i - 1] : 0, up = i < n - 1 ? Lr[i] * bp[i] : 0, rhs = -(Lr[i] * a[i] - Lr[i - 1] * a[i - 1]); let br = Lr[i] * bm[i] - Lr[i - 1] * bp[i - 1], bi = C_[i], rr = rhs, ri = 0;
      if (i > 1) { br -= lo * cr[i - 1]; bi -= lo * ci[i - 1]; rr -= lo * dr[i - 1]; ri -= lo * di[i - 1]; } const dn = br * br + bi * bi; cr[i] = up * br / dn; ci[i] = -up * bi / dn; dr[i] = (rr * br + ri * bi) / dn; di[i] = (ri * br - rr * bi) / dn; }
    for (let i = n - 1; i >= 1; i--) { const nr = i < n - 1 ? sr[i + 1] : 0, ni = i < n - 1 ? si[i + 1] : 0; sr[i] = dr[i] - (cr[i] * nr - ci[i] * ni); si[i] = di[i] - (cr[i] * ni + ci[i] * nr); }
    let it = n - 1, heat = 0; const need = pr.L * 2 * Math.PI / w; while (it > 1) { heat += 0.5 * (P[it].cp * P[it].T + P[it - 1].cp * P[it - 1].T) * (P[it].m - P[it - 1].m); if (heat > need) break; it--; } // transition layer: heat content above = energy radiated in one period
    let W = 0, I = 0; const cum = [], lt = [], ks = Math.max(1, Math.floor(n / 500)), parts = { core: 0, deep: 0, he2: 0, h: 0 };
    for (let i = 1; i < n; i++) { const b = P[i], dw = -C_[i] * th[i] * si[i], xi = 0.5 * (rec.z[i] * b.r + rec.z[i - 1] * P[i - 1].r); W += dw; I += xi * xi * (b.m - P[i - 1].m);
      const T = b.T; if (T > 2e6) parts.core += dw; else if (T > 7e4) parts.deep += dw; else if (T > 2.5e4) parts.he2 += dw; else parts.h += dw;
      if (i % ks === 0 || i === n - 1) { cum.push(W); lt.push(Math.log10(T)); } }
    const E2 = 2 * w * w * I, eta = W / E2, k = 1 / E2; for (const key in parts) parts[key] *= k;
    let fc = 0; for (let i = Math.max(it - 3, 0); i <= Math.min(it + 3, n - 1); i++) fc = Math.max(fc, P[i].fconv || 0);
    return { nu, eta, perCycle: eta / (nu * 1e-6), parts, Ttrans: P[it].T, xtrans: m.x[it], fconv: fc, logT: lt, cum: cum.map((v) => v * k / (nu * 1e-6)) };
  }
  // The lowest radial modes' growth rates. verdict: 'driven', 'damped', or 'convective' where convection carries most of the heat at the
  // transition layer, so that the heat-flow calculation here does not decide the mode's fate.
  function driveAll(pr, modes, count) {
    const out = []; for (const q of modes.filter((v) => v.l === 0).slice(0, count || 5)) { const r = drive(pr, q.nu); out.push({ n: q.n, nu: q.nu, perCycle: r.perCycle, parts: r.parts, Ttrans: r.Ttrans, fconv: r.fconv, verdict: r.fconv > 0.5 ? 'convective' : r.eta > 0 ? 'driven' : 'damped', logT: out.length ? null : r.logT, cum: out.length ? null : r.cum }); }
    return out;
  }
  g.StarSeismo = { prepare, tune, density, analyse, radial, nonradial, eigen, modeShape, drive, driveAll };
})(typeof self !== 'undefined' ? self : globalThis);
