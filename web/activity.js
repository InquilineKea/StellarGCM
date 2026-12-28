// Surface magnetic activity, driven by the flow model. These are rules, not a simulation of the corona:
//   spots: bipolar pairs emerge at the latitudes where the toroidal field at the base of the outer convection zone is strong (rate ~ B^2,
//          weighted toward low latitudes).
//          The leading spot takes the sign of that field (so the two hemispheres are opposite and the polarity flips each cycle: Hale's law)
//          and sits nearer the equator (Joy's law tilt, about 0.56 sin(latitude) radians).
//   loops: one field-line arch joins the two spots of each pair. Surface shear and random footpoint motion twist it and store energy.
//   flares: the chance of a flare rises as the cube of the stored energy; a flare releases part of it. Energy scale B^2/8pi L^3 with B the
//          spot field (photospheric gas pressure balance) and L the pair's separation.
//   reconnection: when opposite-polarity spots of two pairs come close, a new arch joins them, both pairs lose flux and a flare is released.
//   prominences: long-lived twisted pairs collect cool material in the arch; a large flare throws it off (eruption).
(function (g) {
  'use strict';
  const NMAX = 7, BREF = 0.15;
  function make() {
    let regs = [], bridges = [], flares = [], dots = [], lastDot = -1, nFl = 0, big = 0, nRec = 0, nEr = 0, cool = 0;
    const rnd = Math.random;
    function reset() { regs = []; bridges = []; flares = []; dots = []; lastDot = -1; nFl = 0; big = 0; nRec = 0; nEr = 0; }
    const size = (r) => Math.min(1, r.age / (0.15 * r.life)) * Math.max(0, Math.min(1, (r.life - r.age) / (0.5 * r.life)));
    function feet(r) { const s = Math.sign(r.lat) || 1, h = 0.5 * r.sep, dl = h * Math.sin(r.tilt), dn = h * Math.cos(r.tilt) / Math.max(Math.cos(r.lat), 0.2);
      return [{ lat: r.lat - s * dl, lon: r.lon + dn, pol: r.sgn }, { lat: r.lat + s * dl, lon: r.lon - dn, pol: -r.sgn }]; } // leading, following
    const ang = (a, b) => { const c = Math.sin(a.lat) * Math.sin(b.lat) + Math.cos(a.lat) * Math.cos(b.lat) * Math.cos(a.lon - b.lon); return Math.acos(Math.max(-1, Math.min(1, c))); };
    function flare(r, frac, kind, inp) { const e = frac * r.E, erg = e * r.flux * 0.01 * inp.bspot * inp.bspot / (8 * Math.PI) * Math.pow(r.sep * inp.R, 3); r.E -= e; r.flash = Math.max(r.flash, Math.min(1.5, 0.4 + 1.5 * e));
      nFl++; big = Math.max(big, erg); flares.push({ t: inp.mt, lat: r.lat, erg, kind }); if (flares.length > 200) flares.shift();
      if (r.prom > 0.5 && e > 0.45 && !r.erupt) { r.erupt = 1e-3; nEr++; flares[flares.length - 1].kind = 'eruption'; } }
    // inp: dt (seconds shown), mt (flow model time), th[] colatitudes, bt[] toroidal field at the base of the envelope (units of the field in
    // balance with convection), shear[] |dOmega/dtheta| at the surface, bspot (G), R (cm), on (the star has an outer convective envelope)
    function step(inp) {
      const dt = inp.dt, NT = inp.th.length; cool = Math.max(0, cool - dt);
      // emergence weight: B^2 times sin^5 of colatitude (area, and a rule that favours low latitudes)
      if (inp.on && regs.length < NMAX) { let tot = 0; const w = new Float64Array(NT); for (let j = 0; j < NT; j++) { const b = inp.bt[j] / BREF; w[j] = Math.min(b * b, 6) * Math.pow(Math.sin(inp.th[j]), 5); tot += w[j]; }
        const rate = Math.min(1.6, 0.11 * tot); // pairs per second shown
        if (rnd() < rate * dt) { let x = rnd() * tot, j = 0; while (j < NT - 1 && (x -= w[j]) > 0) j++; const lat = Math.PI / 2 - inp.th[j] + (rnd() - 0.5) * Math.PI / NT, flux = Math.min(1, 0.25 + 0.75 * Math.pow(rnd(), 2.2));
          regs.push({ lat, lon: rnd() * 2 * Math.PI, sgn: Math.sign(inp.bt[j]) || 1, flux, sep: 0.07 + 0.11 * flux, tilt: 0.56 * Math.abs(Math.sin(lat)) + (rnd() - 0.5) * 0.2, age: 0, life: 3 + 5 * flux + 2 * rnd(), E: 0, prom: 0, erupt: 0, flash: 0, id: rnd() }); } }
      for (const r of regs) { const a = size(r), j = Math.max(0, Math.min(NT - 1, Math.round((Math.PI / 2 - r.lat) / Math.PI * NT - 0.5)));
        r.age += dt; r.E += (0.07 + 1.2 * inp.shear[j]) * a * dt; r.flash *= Math.exp(-dt / 0.45);
        if (rnd() < 0.3 * r.E * r.E * r.E * dt) flare(r, 0.25 + 0.6 * rnd(), 'flare', inp);
        if (r.erupt) { r.erupt += dt; if (r.erupt > 2.6) { r.erupt = 0; r.prom = 0; } } else if (r.E > 0.4 && a > 0.6 && r.flux > 0.62) r.prom = Math.min(1, r.prom + 0.22 * dt); else r.prom = Math.max(0, r.prom - 0.1 * dt); }
      // reconnection between neighbouring pairs
      if (cool <= 0) for (let p = 0; p < regs.length; p++) for (let q = p + 1; q < regs.length; q++) { const A = regs[p], B = regs[q]; if (size(A) < 0.3 || size(B) < 0.3 || A.rec === B.id || B.rec === A.id) continue;
        let best = null; for (const fa of feet(A)) for (const fb of feet(B)) if (fa.pol !== fb.pol) { const d = ang(fa, fb); if (d < 0.3 && (!best || d < best.d)) best = { d, fa, fb }; }
        if (!best) continue; A.rec = B.id; B.rec = A.id; cool = 1.2; nRec++; bridges.push({ a: best.fa, b: best.fb, age: 0, lat: 0.5 * (A.lat + B.lat) });
        A.E = Math.max(A.E, 0.3); B.E = Math.max(B.E, 0.3); flare(A, 0.7, 'reconnection', inp); B.E *= 0.3; B.flash = Math.max(B.flash, 0.8); A.life *= 0.8; B.life *= 0.8; }
      for (const b of bridges) b.age += dt; bridges = bridges.filter((b) => b.age < 3); regs = regs.filter((r) => r.age < r.life);
      if (inp.mt - lastDot > 0.0005) { lastDot = inp.mt; for (const r of regs) if (size(r) > 0.3) dots.push({ t: inp.mt, lat: r.lat, sgn: r.sgn }); while (dots.length > 4000) dots.shift(); }
    }
    // what to draw: spots [{lat, lon, clat, rad}], loops [{a, b, clat, h, col, width}], flashes [{lat, lon, clat, I}] (clat: the latitude whose rotation carries the feature)
    function scene() {
      const spots = [], loops = [], fl = [];
      for (const r of regs) { const a = size(r), f = feet(r); if (a <= 0.02) continue;
        spots.push({ lat: f[0].lat, lon: f[0].lon, clat: r.lat, rad: (0.028 + 0.05 * r.flux) * Math.sqrt(a) }, { lat: f[1].lat, lon: f[1].lon, clat: r.lat, rad: (0.022 + 0.04 * r.flux) * Math.sqrt(a) });
        if (a > 0.25) { const er = r.erupt, fade = er ? Math.pow(Math.max(0, 1 - er / 2.6), 2) : 1, hot = [1, 0.86, 0.5], cold = [1, 0.25, 0.32], p = r.prom, k = (0.35 + 0.5 * Math.min(r.E, 1) + 2.2 * r.flash) * (1 - 0.3 * p) * fade;
          loops.push({ a: f[0], b: f[1], clat: r.lat, h: r.sep * (0.55 + 0.25 * Math.min(r.E, 1)) * (1 + 0.5 * p) * (er ? 1 + 0.9 * er * er : 1), col: [0, 1, 2].map((i) => (hot[i] * (1 - p) + cold[i] * p) * k), width: (0.006 + 0.012 * p + 0.004 * r.flash) * (er ? 1 + 0.4 * er : 1) }); }
        if (r.flash > 0.03) fl.push({ lat: r.lat, lon: r.lon, clat: r.lat, I: r.flash }); }
      for (const b of bridges) { const k = Math.max(0, 1 - b.age / 3); loops.push({ a: b.a, b: b.b, clat: b.lat, h: 0.5 * ang(b.a, b.b) * (0.7 + 0.5 * b.age), col: [0.6 * k * 2, 0.85 * k * 2, 1 * k * 2], width: 0.007 }); }
      return { spots, loops, flashes: fl };
    }
    function stats() { let area = 0, pr = 0; for (const r of regs) { const a = size(r); area += a * (Math.pow(0.028 + 0.05 * r.flux, 2) + Math.pow(0.022 + 0.04 * r.flux, 2)) / 4; if (r.prom > 0.5) pr++; }
      return { pairs: regs.length, cover: area, prom: pr, flares: nFl, biggest: big, recon: nRec, erupt: nEr }; }
    return { step, scene, stats, reset, get dots() { return dots; }, get flares() { return flares; } };
  }
  g.StarActivity = { make };
})(typeof self !== 'undefined' ? self : globalThis);
