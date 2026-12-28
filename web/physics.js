// Stellar microphysics: equation of state, opacity, nuclear energy generation, mixing-length convection. cgs units throughout.
(function (g) {
  'use strict';
  const C = { G: 6.674e-8, c: 2.998e10, a: 7.5657e-15, k: 1.3807e-16, mH: 1.6726e-24, me: 9.109e-28, h: 6.626e-27, sigma: 5.6704e-5,
    Msun: 1.989e33, Rsun: 6.957e10, Lsun: 3.828e33, eV: 1.602e-12, yr: 3.156e7 };
  const SAHA = Math.pow(2 * Math.PI * C.me * C.k / (C.h * C.h), 1.5), CHI = [13.598 * C.eV, 24.587 * C.eV, 54.418 * C.eV];
  const DH2 = 4.478 * C.eV; // dissociation energy of molecular hydrogen
  const K1 = 9.91e12, K2 = 1.231e15; // degenerate electron pressure, non-relativistic and relativistic limits, P = K (rho/mu_e)^(5/3 or 4/3)

  // ---- opacity tables ------------------------------------------------------------------------------
  let OP = null;
  function loadOpacity() {
    const d = g.OPACITY_DATA; if (!d || OP) return;
    let bytes;
    if (typeof Buffer !== 'undefined') bytes = new Uint8Array(Buffer.from(d.b64, 'base64'));
    else { const s = atob(d.b64); bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); }
    OP = { X: d.X, Z: d.Z, lZ: d.Z.map(Math.log10), lT: d.logT, lR: d.logR, v: new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2), nT: d.logT.length, nR: d.logR.length };
  }
  function bracket(a, x) { // index i with a[i] <= x < a[i+1], clamped; returns [i, weight of i+1]
    const n = a.length; if (x <= a[0]) return [0, 0]; if (x >= a[n - 1]) return [n - 2, 1];
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] <= x) lo = m; else hi = m; }
    return [lo, (x - a[lo]) / (a[lo + 1] - a[lo])];
  }
  function kapAnalytic(rho, T, X, Z) { // electron scattering, Kramers, H-minus, molecules: used outside the tables
    const es = 0.2 * (1 + X) / ((1 + 2.7e11 * rho / (T * T)) * (1 + Math.pow(T / 4.5e8, 0.86)));
    const kr = 4e25 * (1 + X) * (Z + 0.001) * rho * Math.pow(T, -3.5), hm = 1.1e-25 * Math.sqrt(Z * rho) * Math.pow(T, 7.7);
    return 0.1 * Z + 1 / (1 / hm + 1 / (es + kr));
  }
  function kapCond(rho, T, zbar) { return 2.6e-7 * zbar * (T / rho) * (T / rho) * (1 + Math.pow(rho / 2e6, 2 / 3)); } // electron conduction (Hansen & Kawaler fit)
  function opacity(rho, T, X, Z, zbar) {
    loadOpacity();
    const lT = Math.log10(T), lR = Math.log10(rho) - 3 * (lT - 6); let kr;
    if (!OP || lT > 8.7) kr = kapAnalytic(rho, T, X, Z);
    else {
      const [iT, wT] = bracket(OP.lT, lT), [iR, wR] = bracket(OP.lR, lR), [iX, wX] = bracket(OP.X, X), [iZ, wZ] = bracket(OP.lZ, Math.log10(Math.max(Z, 1e-5)));
      const nR = OP.nR, nTR = OP.nT * nR, nZ = OP.Z.length, v = OP.v; let s = 0;
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        const o = ((iX + a) * nZ + iZ + b) * nTR + iT * nR + iR;
        const f = (1 - wT) * ((1 - wR) * v[o] + wR * v[o + 1]) + wT * ((1 - wR) * v[o + nR] + wR * v[o + nR + 1]);
        s += (a ? wX : 1 - wX) * (b ? wZ : 1 - wZ) * f;
      }
      kr = Math.pow(10, s * 1e-3);
      if (lR > 1) kr *= kapAnalytic(rho, T, X, Z) / kapAnalytic(rho * Math.pow(10, 1 - lR), T, X, Z); // denser than the tables: their edge value, carried on with the density trend of the formula
    }
    const kc = kapCond(rho, T, zbar || 1.2);
    return kr * kc / (kr + kc);
  }

  // ---- equation of state ---------------------------------------------------------------------------
  // Ideal ions, electrons (ideal and degenerate limits joined as in Paczynski 1983), radiation; Saha ionisation of H and He with a
  // density switch for pressure ionisation; metals fully ionised.
  function ionise(rho, T, X, Y, Z, o) { // electrons per gram and ionisation energy per gram
    const nH = X / C.mH, nHe = Y / (4 * C.mH), nZe = Z / (2 * C.mH), kT = C.k * T;
    const fpi = rho * rho / (rho * rho + 0.25); // pressure ionisation above about 0.5 g/cm3
    if (T > 3e6 || kT > 4 * CHI[2]) { o.nH2 = 0; o.eH2 = 0; o.ne = nH + 2 * nHe + nZe; o.ei = (1 - fpi) * (nH * CHI[0] + nHe * (CHI[1] + CHI[2])); o.yH = 1; o.yHe1 = 0; o.yHe2 = 1; return o; }
    const s = SAHA * Math.pow(T, 1.5), kH = s * Math.exp(-CHI[0] / kT), k1 = 4 * s * Math.exp(-CHI[1] / kT), k2 = s * Math.exp(-CHI[2] / kT);
    const nM = 1e-4 * (Z / 0.02) / C.mH, kM = 2 * s * Math.exp(-7.6 * C.eV / kT); // easily ionised metals (Na, Mg, Al, Si, Fe): the electrons of cool photospheres
    const ntot = nH + 2 * nHe + nZe; let lo = Math.log(1e-16 * ntot), hi = Math.log(ntot), yH = 0, y1 = 0, y2 = 0, ne = 0;
    for (let it = 0; it < 40; it++) {
      const x = 0.5 * (lo + hi); ne = Math.exp(x); const nev = ne * rho, a = kH / nev, b = k1 / nev, c = k2 / nev;
      yH = a / (1 + a); const d = 1 + b + b * c; y1 = b / d; y2 = b * c / d;
      yH += (1 - yH) * fpi; const t = 1 - y1 - y2; y2 += (t + y1) * fpi; y1 *= 1 - fpi;
      const m = kM / nev, f = nH * yH + nHe * (y1 + 2 * y2) + nM * m / (1 + m) + nZe * y2 - ne; // the other metal electrons follow helium's second ionisation
      if (f > 0) lo = x; else hi = x; if (hi - lo < 1e-10) break;
    }
    o.ne = ne; o.ei = (1 - fpi) * (nH * yH * CHI[0] + nHe * (y1 * CHI[1] + y2 * (CHI[1] + CHI[2]))); o.yH = yH; // pressure ionisation frees electrons by lowering the binding energy, so it costs none o.yHe1 = y1; o.yHe2 = y2;
    // molecular hydrogen: dissociation equilibrium of the neutral atoms (rigid rotor and harmonic vibration), switched off with pressure ionisation.
    // Without it the cool dense envelopes of red dwarfs come out too hot inside and the stars too large.
    o.nH2 = 0; o.eH2 = 0;
    if (T < 2.5e4 && yH < 0.999999) {
      const N = rho * nH * (1 - yH), zint = (T / 170.8) / (1 - Math.exp(-6210 / T)), K = Math.pow(Math.PI * C.mH * kT / (C.h * C.h), 1.5) * 4 / zint * Math.exp(-DH2 / kT);
      const q = K / (2 * N), f = (1 - fpi) * 2 / (2 + q + Math.sqrt(q * (4 + q)));
      o.nH2 = nH * (1 - yH) * f / 2; o.eH2 = o.nH2 * (kT + C.k * 6210 / (Math.exp(6210 / T) - 1) - DH2);
    }
    return o;
  }
  const _io = {};
  function pressure(rho, T, X, Y, Z, AZ, o) { // P and specific enthalpy pieces at (rho, T)
    ionise(rho, T, X, Y, Z, _io);
    const ni = X / C.mH + Y / (4 * C.mH) + Z / (AZ * C.mH) - _io.nH2, x = rho * _io.ne * C.mH; // x = rho / mu_e
    const pid = rho * _io.ne * C.k * T, pdg = K1 * Math.pow(x, 5 / 3) / Math.sqrt(1 + (K1 / K2) * (K1 / K2) * Math.pow(x, 2 / 3));
    const pe = Math.sqrt(pid * pid + pdg * pdg), pi = rho * ni * C.k * T, pr = C.a * T * T * T * T / 3;
    o.P = pi + pe + pr; o.u = (1.5 * pi + 1.5 * pe + 3 * pr) / rho + _io.ei + _io.eH2; o.fH2 = 2 * _io.nH2 * C.mH / (X + 1e-30); o.ne = _io.ne; o.yH = _io.yH; o.yHe2 = _io.yHe2; o.yHe1 = _io.yHe1;
    o.beta = (pi + pe) / o.P; o.deg = pdg / (pid + 1e-300); o.mu = 1 / ((ni + _io.ne) * C.mH);
    return o;
  }
  const _p = {};
  function rhoOf(P, T, X, Y, Z, AZ, guess) { // density at (P, T): secant iteration in ln rho
    const pr = C.a * T * T * T * T / 3, pg = Math.max(P - pr, 1e-6 * P);
    let r0 = guess > 0 ? guess : pg * 0.6 * C.mH / (C.k * T), l0 = Math.log(r0), f0 = Math.log(pressure(r0, T, X, Y, Z, AZ, _p).P / P);
    if (P <= pr * (1 + 1e-9)) return r0;
    if (Math.abs(f0) < 1e-11) return r0;
    let l1 = l0 - f0, f1 = 0;
    for (let it = 0; it < 60; it++) {
      f1 = Math.log(pressure(Math.exp(l1), T, X, Y, Z, AZ, _p).P / P);
      if (Math.abs(f1) < 1e-11) break;
      let d = (f1 - f0) / (l1 - l0); if (!(d > 1e-3)) d = 1e-3; // radiation-dominated: pressure barely depends on density
      l0 = l1; f0 = f1; let s = -f1 / d; if (s > 3) s = 3; else if (s < -3) s = -3; l1 += s;
    }
    return Math.exp(l1);
  }
  function eos(P, T, X, Y, Z, AZ, o, guess) {
    o = o || {}; const rho = rhoOf(P, T, X, Y, Z, AZ, guess); pressure(rho, T, X, Y, Z, AZ, _p);
    const h0 = _p.u + P / rho; o.rho = rho; o.mu = _p.mu; o.beta = _p.beta; o.deg = _p.deg; o.yH = _p.yH; o.yHe1 = _p.yHe1; o.yHe2 = _p.yHe2; o.ne = _p.ne;
    const e = 2e-4, T2 = T * (1 + e), r2 = rhoOf(P, T2, X, Y, Z, AZ, rho); pressure(r2, T2, X, Y, Z, AZ, _p);
    const h2 = _p.u + P / r2;
    o.cp = (h2 - h0) / (T * e); o.delta = -Math.log(r2 / rho) / Math.log(1 + e); o.gradAd = Math.min(0.4, P * o.delta / (T * rho * o.cp)); // the density switch for pressure ionisation would otherwise push it above the ideal-gas value
    return o;
  }

  // ---- nuclear energy generation (erg/g/s): pp chain, CNO cycle, triple alpha (Kippenhahn, Weigert & Weiss) -----------------
  function nuclear(rho, T, X, Y, Z, xcno, o) {
    o = o || {}; const T9 = T * 1e-9, t13 = Math.cbrt(T9), t23 = t13 * t13;
    let pp = 0, cno = 0, ta = 0;
    if (X > 0 && T > 5e5) {
      const g11 = 1 + 3.82 * T9 + 1.51 * T9 * T9 + 0.144 * T9 * T9 * T9 - 0.0114 * T9 * T9 * T9 * T9;
      const f11 = Math.exp(5.92e-3 * Math.sqrt(rho / Math.pow(T * 1e-7, 3))); // weak screening
      const psi = 1 + 0.9 * Y / (X + Y) * Math.min(1, Math.max(0, (T - 1e7) / 1.5e7)); // extra energy of the pp2 and pp3 branches
      pp = 2.57e4 * psi * f11 * g11 * rho * X * X / t23 * Math.exp(-3.381 / t13);
      const g14 = 1 - 2.0 * T9 + 3.41 * T9 * T9 - 2.43 * T9 * T9 * T9;
      cno = 8.24e25 * 0.55 * Math.max(g14, 0.1) * xcno * X * rho / t23 * Math.exp(-15.231 / t13 - (T9 / 0.8) * (T9 / 0.8)); // 0.55: the lower modern 14N(p,gamma) rate
    }
    if (Y > 0 && T > 5e7) { const T8 = T * 1e-8; ta = 5.09e11 * rho * rho * Y * Y * Y / (T8 * T8 * T8) * Math.exp(-44.027 / T8); }
    o.pp = pp; o.cno = cno; o.ta = ta; o.eps = pp + cno + ta; return o;
  }

  // ---- temperature gradient: radiative, or mixing-length convection where that is unstable --------------------------------------
  function gradient(P, T, rho, kap, cp, delta, gradAd, grav, Lr, m, alpha, o) {
    o = o || {}; const gradRad = 3 * kap * Lr * P / (16 * Math.PI * C.a * C.c * C.G * m * T * T * T * T);
    o.gradRad = gradRad; o.vconv = 0; o.conv = false; o.fconv = 0;
    if (!(gradRad > gradAd)) { o.grad = gradRad; return o; }
    const Hp = P / (rho * grav), l = alpha * Hp;
    const U = 3 * C.a * C.c * T * T * T / (cp * rho * rho * kap * l * l) * Math.sqrt(8 * Hp / (grav * delta)), W = gradRad - gradAd;
    // (xi - U)^3 + (8U/9)(xi^2 - U^2 - W) = 0 for xi >= U
    let lo = U, hi = U + Math.cbrt(8 * U * W / 9) + Math.sqrt(W) + 1e-30, xi = hi;
    for (let it = 0; it < 80; it++) {
      xi = 0.5 * (lo + hi); const d = xi - U, f = d * d * d + 8 * U / 9 * (xi * xi - U * U - W);
      if (f > 0) hi = xi; else lo = xi; if (hi - lo < 1e-13 * hi) break;
    }
    o.grad = Math.min(gradRad, xi * xi - U * U + gradAd); o.conv = true;
    o.vconv = l * Math.sqrt(grav * delta / (8 * Hp)) * (xi - U); o.fconv = 1 - o.grad / gradRad; // fconv: share of the flux carried by convection
    return o;
  }
  g.StarPhys = { C, opacity, eos, nuclear, gradient, pressure, kapAnalytic };
})(typeof self !== 'undefined' ? self : globalThis);
