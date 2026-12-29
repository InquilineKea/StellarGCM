// Dynamical core: axisymmetric mean-field model of a rotating star on a (radius, colatitude) grid whose radial spacing is refined in the
// tachoclines (the layers at each boundary between a convective and a radiative zone).
// It steps three fields in time: the rotation rate Omega, the toroidal magnetic field B and the poloidal potential A.
//   Omega: turbulent viscosity and the Lambda effect (non-diffusive angular-momentum flux of rotating convection, simplified from
//          Kitchatinov & Ruediger) in convective zones, advection by the meridional flow, and in radiative zones a weak viscosity plus
//          coupling to a fossil magnetic field that pulls each radiative zone toward uniform rotation.
//   B, A:  an alpha-Omega dynamo: shear winds B out of the poloidal field, the alpha effect in the lower convection zone and the
//          overshoot layer regenerates A, with alpha quenched by B. B also quenches the Lambda effect (torsional oscillations).
//   The field acts back on the rotation through the Maxwell stress: angular-momentum flux -s B Bp (the mean-field Lorentz torque).
// Lengths are in stellar radii, time in turbulent diffusion times R^2/eta, Omega in units of the mean rotation rate.
(function (g) {
  'use strict';
  function makeDynamics(star, opt) {
    // star: { zones: [{r0, r1, conv}], rho(x), vconv(x), hp(x) (all functions of r/R), coriolis, ovs: overshoot depth in R }
    const NR = opt.nr || 60, NT = opt.nt || 40, rin = star.rin, ifs = star.interfaces; // interfaces: [{r, d}] radius and half-thickness
    // ---- radial grid: cell density raised near each interface -------------------------------------------------------
    const dens = (r) => { let s = 1; for (const f of ifs) { const w = Math.max(f.d, 0.05), x = (r - f.r) / w; s += 1.2 * Math.exp(-x * x); } return s; };
    const re = new Float64Array(NR + 1), rc = new Float64Array(NR), dr = new Float64Array(NR);
    { const n = 4000, cum = new Float64Array(n + 1); for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + dens(rin + (i + 0.5) / n * (1 - rin));
      let j = 0; for (let i = 0; i <= NR; i++) { const t = cum[n] * i / NR; while (j < n && cum[j + 1] < t) j++; re[i] = rin + (1 - rin) * (j + (t - cum[j]) / (cum[j + 1] - cum[j] + 1e-30)) / n; } re[0] = rin; re[NR] = 1; }
    for (let i = 0; i < NR; i++) { rc[i] = 0.5 * (re[i] + re[i + 1]); dr[i] = re[i + 1] - re[i]; }
    const dth = Math.PI / NT, th = new Float64Array(NT), sn = new Float64Array(NT), cs = new Float64Array(NT), snf = new Float64Array(NT + 1);
    for (let j = 0; j < NT; j++) { th[j] = (j + 0.5) * dth; sn[j] = Math.sin(th[j]); cs[j] = Math.cos(th[j]); } for (let j = 0; j <= NT; j++) snf[j] = Math.sin(j * dth);
    const snp = new Float64Array(NT), snm = new Float64Array(NT), csf = new Float64Array(NT + 1); for (let j = 0; j < NT; j++) { snp[j] = Math.sin(th[j] + dth); snm[j] = Math.sin(th[j] - dth); } for (let j = 0; j <= NT; j++) csf[j] = Math.cos(j * dth);
    const alat = new Float64Array(NT), AN = opt.alat || 12; for (let j = 0; j < NT; j++) alat[j] = cs[j] * Math.pow(sn[j], AN) * Math.pow(1 + AN / 2, 1 + AN / 2) / Math.pow(AN / 2, AN / 2) * 0.385; // latitude profile of the alpha effect, same peak value for any exponent
    const N = NR * NT, Om = new Float64Array(N).fill(1), B = new Float64Array(N), A = new Float64Array(N), dOm = new Float64Array(N), dB = new Float64Array(N), dA = new Float64Array(N), BR = new Float64Array(N), BT = new Float64Array(N);
    const ur = new Float64Array(N), ut = new Float64Array(N), psi = new Float64Array((NR + 1) * (NT + 1));
    // ---- radial profiles ---------------------------------------------------------------------------------------------
    const P = { fossil: 1, alpha: 1, flow: 1, lambda: 1, shear: 1, maxwell: 1, bl: 1, blEta: 0.04, blFlow: 20, blS: -150, blPow: 0, blLat: 0, blCO: 1 }; Object.assign(P, opt.params || {});
    const etaM = new Float64Array(NR), etaMF = new Float64Array(NR + 1), blsrc = new Float64Array(NR), blat = new Float64Array(NT); let FT = null, uOm = 1; // FT: the deep outer convection zone that runs as a flux-transport dynamo
    const conv = new Float64Array(NR), eta = new Float64Array(NR), etaF = new Float64Array(NR + 1), rho = new Float64Array(NR), rhoF = new Float64Array(NR + 1), alp = new Float64Array(NR), zone = new Int32Array(NR), rad = new Float64Array(NR), lamV = new Float64Array(NR), lamH = new Float64Array(NR);
    const ETA_RAD = 0.02; // floor of the diffusivity in radiative zones, relative to the convective value (far larger than in a real star; needed for a stable grid)
    function convAt(r) { // 1 inside convective zones, decaying over the overshoot depth outside them
      let c = 0; for (const z of star.zones) if (z.conv) { const d = r < z.r0 ? z.r0 - r : r > z.r1 ? r - z.r1 : 0, w = Math.max(star.ovs, 0.008); c = Math.max(c, d === 0 ? 1 : Math.exp(-d / w)); } return c;
    }
    const rhoTop = star.rho(0.97);
    function setup() {
      // Flux-transport (Babcock-Leighton) regime, for a deep convective envelope that reaches the surface: the poloidal field is made near the
      // surface from the toroidal field stored at the base (the decay of tilted spot pairs), the magnetic diffusivity is low in the bulk of
      // the zone, and a faster one-cell flow carries the field: poleward at the top, toward the equator at the base. That return flow, not
      // a dynamo wave, moves the field belts toward the equator and sets the cycle length.
      FT = null; if (P.bl > 0) for (const z of star.zones) if (z.conv && z.r1 > 0.97 && z.r1 - Math.max(z.r0, rin) > 0.12 && z.r0 > rin + 0.02) FT = z;
      if (FT) { let b = 0; for (let i = 0; i < NR; i++) if (Math.abs(rc[i] - FT.r0) < Math.abs(rc[b] - FT.r0)) b = i; FT.i0 = Math.max(1, b - 1); FT.i1 = Math.min(NR - 1, b + 2); }
      const ftEta = (r) => FT && r > FT.r0 - 0.05 ? P.blEta + (1 - P.blEta) * 0.5 * (1 + Math.tanh((r - 0.955) / 0.015)) : 1;
      for (let j = 0; j < NT; j++) blat[j] = sn[j] * cs[j] * (P.blLat > 0 ? 1 / (1 + Math.exp((Math.abs(90 - th[j] * 180 / Math.PI) - P.blLat) / 5)) : 1);
      let vmax = 1e-30; for (let i = 0; i < NR; i++) vmax = Math.max(vmax, star.vconv(rc[i]) * star.hp(rc[i]));
      const prof = (r) => { const c = convAt(r), nu = Math.min(1, Math.pow(Math.max(star.vconv(r) * star.hp(r) / vmax, 0), 0.5) + 0.15); return ETA_RAD + (1 - ETA_RAD) * c * nu; };
      for (let i = 0; i < NR; i++) {
        const r = rc[i]; conv[i] = convAt(r); eta[i] = prof(r); rho[i] = Math.max(star.rho(r), rhoTop); rad[i] = 1 - Math.min(1, conv[i] * 1.5);
        zone[i] = 0; star.zones.forEach((z, k) => { if (r >= z.r0 && r < z.r1) zone[i] = k; });
        const co = star.coriolis * P.shear, c2 = co * co; // Coriolis number 2 Omega tau: large for fast rotators
        lamH[i] = P.lambda * 0.7 * conv[i] * c2 / (1 + c2); lamV[i] = -P.lambda * conv[i] * (0.9 / Math.sqrt(1 + c2) + 0.1);
        let a = 0; for (const z of star.zones) if (z.conv) { const inner = z.r0 > rin + 1e-6, x = inner ? (r - z.r0) / Math.max(z.r1 - z.r0, 1e-6) : (z.r1 - r) / Math.max(z.r1 - z.r0, 1e-6); // near the boundary with the radiative zone
          if (x > -0.25 && x < 1) a = Math.max(a, Math.exp(-Math.pow((x - 0.08) / 0.16, 2))); }
        alp[i] = -120 * P.alpha * a * (FT && r > FT.r0 - 0.1 ? 0 : 1); blsrc[i] = FT ? P.blS * P.alpha * 0.5 * (1 + Math.tanh((r - 0.95) / 0.012)) : 0; etaM[i] = Math.max(ETA_RAD, eta[i] * ftEta(r)); // negative in the north near the interface, so that the dynamo wave moves toward the equator where Omega rises outward
      }
      for (let i = 0; i <= NR; i++) { etaMF[i] = Math.max(ETA_RAD, prof(re[i]) * ftEta(re[i])); etaF[i] = prof(re[i]); rhoF[i] = Math.max(star.rho(re[i]), rhoTop); }
      // meridional flow: one cell per hemisphere in each convective zone, poleward at the top
      psi.fill(0);
      for (const z of star.zones) if (z.conv && z.r1 - z.r0 > 0.03) {
        const ft = z === FT, a0 = Math.max(z.r0, rin) - (ft ? 0.02 : 0), co = star.coriolis, amp0 = star.Rm * co / (1 + co * co) * 2, amp = P.flow * (ft ? P.blFlow : amp0); if (ft) uOm = amp0 / P.blFlow; // the fast flow carries the field; the rotation feels the gentle one
        for (let i = 0; i <= NR; i++) { const x = (re[i] - a0) / (z.r1 - a0); if (x <= 0 || x >= 1) continue; const f = Math.sin(Math.PI * x), rf = Math.pow(rhoF[i] / rhoTop, ft ? P.blPow : 0.5);
          for (let j = 0; j <= NT; j++) { const t = j * dth; psi[i * (NT + 1) + j] += -amp * (z.r1 - a0) * f * f * rf * Math.sin(t) * Math.sin(t) * Math.cos(t) * re[i]; } }
      }
      for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) { // rho u = curl(psi phi / (r sin))
        const k = i * NT + j, p00 = psi[i * (NT + 1) + j], p01 = psi[i * (NT + 1) + j + 1], p10 = psi[(i + 1) * (NT + 1) + j], p11 = psi[(i + 1) * (NT + 1) + j + 1], rr = rho[i] / rhoTop;
        ur[k] = (0.5 * (p01 + p11) - 0.5 * (p00 + p10)) / (dth * rc[i] * rc[i] * sn[j] * rr); ut[k] = -(0.5 * (p10 + p11) - 0.5 * (p00 + p01)) / (dr[i] * rc[i] * sn[j] * rr);
      }
    }
    setup();
    let time = 0, dtMax = 0;
    // the factor 0.6 on the latitudinal spacing: the cells on the axis are the stiffest
    function stable() { let d = 1e9, um = 1e-9; for (let i = 0; i < NR; i++) { const h = Math.min(dr[i], rc[i] * dth * 0.6); d = Math.min(d, h * h / (4.2 * Math.max(eta[i], etaF[i], etaF[i + 1], etaM[i]))); for (let j = 0; j < NT; j++) { const k = i * NT + j; um = Math.max(um, (Math.abs(ur[k]) + Math.abs(ut[k])) / h); } }
      return Math.min(d, 0.4 / um, 0.3 / (star.COm * 0.05 + 1)); }
    dtMax = stable();
    const at = (F, i, j) => F[i * NT + j];
    function step(dt) {
      // ---- angular momentum: finite-volume fluxes ------------------------------------------------------------------
      dOm.fill(0);
      const MX = (star.MX || 0) * P.maxwell; // poloidal field (BR, BT) from the potential, for the Maxwell stress
      for (let i = 0; i < NR; i++) { const r = rc[i], hm = i > 0 ? rc[i] - rc[i - 1] : dr[i], hp = i < NR - 1 ? rc[i + 1] - rc[i] : dr[i];
        for (let j = 0; j < NT; j++) { const k = i * NT + j, Ab = i > 0 ? A[k - NT] : -A[k], At = i < NR - 1 ? A[k + NT] : A[k] * (r / (r + dr[i])), Al = j > 0 ? A[k - 1] : -A[k], Ar = j < NT - 1 ? A[k + 1] : -A[k];
          BR[k] = (Ar * snp[j] - Al * snm[j]) / (2 * dth) / (r * sn[j]); BT[k] = -(At * (r + hp) - Ab * (r - hm)) / (hp + hm) / r; } }
      for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) {
        const k = i * NT + j;
        if (i < NR - 1) { // radial face between i and i+1
          const r = re[i + 1], s = r * sn[j], nu = etaF[i + 1], rh = rhoF[i + 1], o0 = Om[k], o1 = Om[k + NT], om = 0.5 * (o0 + o1), q = 1 / (1 + 0.5 * (B[k] * B[k] + B[k + NT] * B[k + NT]));
          const lv = 0.5 * (lamV[i] + lamV[i + 1]) * q, u = (FT ? uOm : 1) * 0.5 * (ur[k] * rho[i] + ur[k + NT] * rho[i + 1]) / rhoTop * rhoTop;
          const F = u * s * s * (u > 0 ? o0 : o1) - rh * nu * s * s * (o1 - o0) / (rc[i + 1] - rc[i]) + rh * nu * s * sn[j] * lv * om - MX * rh * s * 0.25 * (B[k] + B[k + NT]) * (BR[k] + BR[k + NT]), a = r * r * sn[j] * dth * F;
          dOm[k] -= a; dOm[k + NT] += a;
        }
        if (j < NT - 1) { // latitudinal face between j and j+1
          const sf = snf[j + 1], cf = csf[j + 1], s = rc[i] * sf, nu = eta[i], rh = rho[i], o0 = Om[k], o1 = Om[k + 1], om = 0.5 * (o0 + o1), q = 1 / (1 + 0.5 * (B[k] * B[k] + B[k + 1] * B[k + 1]));
          const u = (FT ? uOm : 1) * 0.5 * (ut[k] + ut[k + 1]) * rh, F = u * s * s * (u > 0 ? o0 : o1) - rh * nu * s * sf * (o1 - o0) / dth + rh * nu * s * lamH[i] * q * cf * sf * sf * om - MX * rh * s * 0.25 * (B[k] + B[k + 1]) * (BT[k] + BT[k + 1]), a = rc[i] * sf * dr[i] * F;
          dOm[k] -= a; dOm[k + 1] += a;
        }
      }
      // fossil-field coupling: each radiative zone relaxes toward its own angular-momentum-weighted mean rate
      const nz = star.zones.length, num = new Float64Array(nz), den = new Float64Array(nz);
      for (let i = 0; i < NR; i++) { if (rad[i] <= 0) continue; const vr = (re[i + 1] ** 3 - re[i] ** 3) / 3; for (let j = 0; j < NT; j++) { const w = rad[i] * rho[i] * rc[i] * rc[i] * sn[j] * sn[j] * vr * sn[j] * dth; num[zone[i]] += w * Om[i * NT + j]; den[zone[i]] += w; } }
      const tau = 0.004 / Math.max(P.fossil, 1e-6);
      for (let i = 0; i < NR; i++) { const vr = (re[i + 1] ** 3 - re[i] ** 3) / 3, z = zone[i], mean = den[z] > 0 ? num[z] / den[z] : 1, f = P.fossil > 0 ? rad[i] * (1 - Math.exp(-dt / tau)) : 0;
        for (let j = 0; j < NT; j++) { const k = i * NT + j, vol = vr * (csf[j] - csf[j + 1]), s = rc[i] * sn[j];
          let o = Om[k] + dt * dOm[k] / (rho[i] * s * s * vol); o += f * (mean - o); dOm[k] = o; } }
      // ---- induction -----------------------------------------------------------------------------------------------------------
      const CO = star.COm * P.shear * (FT ? P.blCO : 1); let btach = null; if (FT) { btach = new Float64Array(NT); for (let j = 0; j < NT; j++) { let b = 0; for (let i = FT.i0; i <= FT.i1; i++) b += B[i * NT + j]; b /= FT.i1 - FT.i0 + 1; btach[j] = b / (1 + b * b); } }
      for (let i = 0; i < NR; i++) {
        const r = rc[i], im = i > 0 ? i - 1 : i, ip = i < NR - 1 ? i + 1 : i, hm = i > 0 ? rc[i] - rc[i - 1] : dr[i], hp = i < NR - 1 ? rc[i + 1] - rc[i] : dr[i], r0 = re[i], r1 = re[i + 1];
        for (let j = 0; j < NT; j++) {
          const k = i * NT + j, s = r * sn[j], jm = j > 0 ? j - 1 : j, jp = j < NT - 1 ? j + 1 : j;
          // neighbours with boundary conditions: A = B = 0 at the bottom and on the axis (odd reflection), B = 0 and radial field at the top
          const Ab = i > 0 ? A[k - NT] : -A[k], At = i < NR - 1 ? A[k + NT] : A[k] * (r / (r + dr[i])), Bb = i > 0 ? B[k - NT] : -B[k], Bt = i < NR - 1 ? B[k + NT] : -B[k];
          const Al = j > 0 ? A[k - 1] : -A[k], Ar = j < NT - 1 ? A[k + 1] : -A[k], Bl = j > 0 ? B[k - 1] : -B[k], Br = j < NT - 1 ? B[k + 1] : -B[k];
          const lap = (f, fb, ft, fl, fr) => (r1 * r1 * (ft - f) / hp - r0 * r0 * (f - fb) / hm) / (r * r * dr[i]) + (snf[j + 1] * (fr - f) - snf[j] * (f - fl)) / (r * r * sn[j] * dth * dth) - f / (s * s);
          const dAr = (At * (r + hp) - Ab * (r - hm)) / (hp + hm), dAt = (Ar * snp[j] - Al * snm[j]) / (2 * dth); // d(rA)/dr, d(sin A)/dtheta
          const Brad = dAt / (r * sn[j]), Bth = -dAr / r;
          const dOr = (Om[ip * NT + j] - Om[im * NT + j]) / (rc[ip] - rc[im] + 1e-30), dOt = (Om[i * NT + jp] - Om[i * NT + jm]) / ((jp - jm) * dth);
          const u = ur[k], v = ut[k];
          const advA = u * (u > 0 ? (A[k] * r - Ab * (r - hm)) / hm : (At * (r + hp) - A[k] * r) / hp) / r + v * (v > 0 ? (A[k] * sn[j] - Al * snm[j]) : (Ar * snp[j] - A[k] * sn[j])) / (dth * r * sn[j]);
          const advB = ((i < NR - 1 ? re[i + 1] * 0.5 * (ur[k] + ur[k + NT]) * (ur[k] + ur[k + NT] > 0 ? B[k] : Bt) : 0) - (i > 0 ? re[i] * 0.5 * (ur[k] + ur[k - NT]) * (ur[k] + ur[k - NT] > 0 ? Bb : B[k]) : 0)) / (r * dr[i])
            + ((j < NT - 1 ? 0.5 * (ut[k] + ut[k + 1]) * (ut[k] + ut[k + 1] > 0 ? B[k] : Br) : 0) - (j > 0 ? 0.5 * (ut[k] + ut[k - 1]) * (ut[k] + ut[k - 1] > 0 ? Bl : B[k]) : 0)) / (r * dth);
          const detadr = (etaMF[i + 1] - etaMF[i]) / dr[i], drB = (Bt * (r + hp) - Bb * (r - hm)) / (hp + hm) / r;
          dA[k] = etaM[i] * lap(A[k], Ab, At, Al, Ar) - advA + alp[i] * alat[j] * B[k] / (1 + B[k] * B[k]) + (btach ? blsrc[i] * blat[j] * btach[j] : 0);
          dB[k] = etaM[i] * lap(B[k], Bb, Bt, Bl, Br) + detadr * drB - advB + CO * s * (Brad * dOr + Bth * dOt / r) / (1 + B[k] * B[k] / 16) - 0.3 * B[k] * B[k] * B[k] * (conv[i] * (rc[i] > 0.9 ? 1 : 0.05) + 0.02); // strong field resists the shear (first quench) and is removed by magnetic buoyancy (last term)
        }
      }
      for (let k = 0; k < N; k++) { Om[k] = dOm[k]; let a = A[k] + dt * dA[k], b = B[k] + dt * dB[k]; if (a < 1e-60 && a > -1e-60) a = 0; if (b < 1e-60 && b > -1e-60) b = 0; A[k] = a; B[k] = b; } // tiny values are zeroed: denormal numbers are very slow
      time += dt;
    }
    function advance(T) { let n = Math.max(1, Math.ceil(T / dtMax)); if (n > 4000) n = 4000; const dt = Math.min(T / n, dtMax); for (let i = 0; i < n; i++) step(dt); return n * dt; }
    function seedField(amp) { for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) { const k = i * NT + j; B[k] += amp * conv[i] * Math.sin(2 * th[j]) * Math.sin(Math.PI * (rc[i] - rin) / (1 - rin)); A[k] += 0.1 * amp * sn[j] * conv[i]; } }
    seedField(0.01);
    function diag() {
      let omin = 1e9, omax = -1e9, bmax = 0, e = 0; for (let k = 0; k < N; k++) { if (Om[k] < omin) omin = Om[k]; if (Om[k] > omax) omax = Om[k]; const b = Math.abs(B[k]); if (b > bmax) bmax = b; e += B[k] * B[k]; }
      const top = NR - 1, eq = (NT >> 1), pole = 2;
      return { time, omin, omax, bmax, eB: e / N, surfEq: Om[top * NT + eq], surfPole: Om[top * NT + pole], finite: isFinite(e) && isFinite(omin) };
    }
    function setParams(p) { Object.assign(P, p); setup(); dtMax = stable(); }
    return { get fluxTransport() { return !!FT; }, NR, NT, rc, re, th, Om, B, A, BR, BT, eta, ur, ut, conv, alp, step, advance, diag, setParams, seedField, get time() { return time; }, get dtMax() { return dtMax; }, params: P };
  }
  // Numbers describing a rotation field (Om on NR x NT cells, in units of the mean rate; nu = mean rate in nHz), for comparison with helioseismology:
  // surface fit c0 + c2 s^2 + c4 s^4 in s = sin(latitude), rate deep in the radiative zone,
  // and the radius and rate of fastest rotation at the equator.
  function rotationSummary(f, nu) {
    const NR = f.NR, NT = f.NT, Om = f.Om, rc = f.rc, th = f.th, top = (NR - 1) * NT, S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
    for (let j = 0; j < NT; j++) { const s2 = Math.cos(th[j]) ** 2, v = [1, s2, s2 * s2], w = Math.sin(th[j]); for (let a = 0; a < 3; a++) { b[a] += w * v[a] * Om[top + j]; for (let c = 0; c < 3; c++) S[a][c] += w * v[a] * v[c]; } }
    const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = det3(S);
    const fit = [0, 1, 2].map((k) => det3(S.map((row, a) => row.map((v, c) => c === k ? b[a] : v))) / D * nu);
    const col = (lat) => { const j = Math.max(0, Math.min(NT - 1, Math.round((90 - lat) / 180 * NT - 0.5))), y = []; for (let i = 0; i < NR; i++) y.push(Om[i * NT + j]); return y; };
    const eq = col(0); let im = 0, id = 0; for (let i = 0; i < NR; i++) { if (eq[i] > eq[im]) im = i; if (Math.abs(rc[i] - 0.5) < Math.abs(rc[id] - 0.5)) id = i; } let deep = 0; for (let j = 0; j < NT; j++) deep += Om[id * NT + j] / NT;
    return { fit, eq: (fit[0]), lat60: fit[0] + 0.75 * fit[1] + 0.5625 * fit[2], deep: deep * nu, rDeep: rc[id], rFast: rc[im], fast: eq[im] * nu, rin: rc[0] };
  }
  g.StarDynamics = { makeDynamics, rotationSummary };
})(typeof self !== 'undefined' ? self : globalThis);
