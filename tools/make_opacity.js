// Packs the OPAL (Iglesias & Rogers 1996, GN93hz) and Ferguson et al. (2005) Rosseland mean opacity tables into web/opacity-data.js.
// log kappa on a (log T, log R) grid, R = rho / T6^3, for a set of (X, Z). Ferguson below log T = 3.75, OPAL above 4.0, blended between.
const fs = require('fs'), path = require('path'), D = path.join(__dirname, 'data');
const XS = [0, 0.1, 0.2, 0.35, 0.5, 0.7, 0.8], ZS = [0.0001, 0.0003, 0.001, 0.002, 0.004, 0.01, 0.02, 0.03, 0.04, 0.06, 0.1];
const LT = []; for (let i = 0; i <= 66; i++) LT.push(+(2.7 + 0.05 * i).toFixed(2)); for (let i = 1; i <= 21; i++) LT.push(+(6 + 0.1 * i).toFixed(1)); LT.push(8.3, 8.5, 8.7);
const LR = []; for (let i = 0; i < 19; i++) LR.push(-8 + 0.5 * i);
const opal = {}; { // key "X Z" -> map logT -> row
  const L = fs.readFileSync(path.join(D, 'GN93hz'), 'utf8').split('\n'); let cur = null;
  for (let i = 240; i < L.length; i++) {
    const m = /^TABLE.*X=([\d.]+) Y=[\d.]+ Z=([\d.]+)/.exec(L[i]);
    if (m) { cur = opal[(+m[1]) + ' ' + (+m[2])] = {}; continue; }
    const t = L[i].trim().split(/\s+/).map(Number);
    if (cur && t.length > 2 && isFinite(t[0]) && t[0] >= 3.7 && t[0] <= 8.71) cur[t[0].toFixed(2)] = t.slice(1).map(v => v > 9.9 ? NaN : v);
  }
}
const ferg = (X, Z) => {
  const xs = X === 0 ? '0' : X === 0.35 ? '35' : String(Math.round(X * 10)), zs = String(Z).replace(/^0\./, '').replace(/^1e-4$/, '0001');
  const f = path.join(D, 'ferguson2005_gn93', 'g' + xs + '.' + (Z === 0.0001 ? '0001' : Z === 0.0003 ? '0003' : zs) + '.tron'); const o = {};
  for (const l of fs.readFileSync(f, 'utf8').split('\n').slice(4)) { const t = l.trim().split(/\s+/).map(Number); if (t.length > 2) o[t[0].toFixed(2)] = t.slice(1); }
  return o;
};
const out = new Int16Array(XS.length * ZS.length * LT.length * LR.length); let p = 0, miss = 0;
for (const X of XS) for (const Z of ZS) {
  const o = opal[X + ' ' + Z], f = ferg(X, Z); if (!o) throw new Error('no OPAL table ' + X + ' ' + Z);
  for (const lt of LT) {
    const k = lt.toFixed(2), a = f[k], b = o[k], w = lt <= 3.75 ? 0 : lt >= 4 ? 1 : (lt - 3.75) / 0.25, row = [];
    for (let r = 0; r < 19; r++) {
      const va = a ? a[r] : NaN, vb = b ? b[r] : NaN;
      row.push(isFinite(va) && isFinite(vb) ? (1 - w) * va + w * vb : isFinite(vb) && w > 0 ? vb : isFinite(va) ? va : vb);
    }
    for (let r = 0; r < 19; r++) if (!isFinite(row[r])) { // outside the table: nearest valid value in the row
      let q = r; while (q >= 0 && !isFinite(row[q])) q--; if (q < 0) { q = r; while (q < 19 && !isFinite(row[q])) q++; }
      row[r] = q >= 0 && q < 19 ? row[q] : 0; miss++;
    }
    for (let r = 0; r < 19; r++) out[p++] = Math.round(row[r] * 1000);
  }
}
const b64 = Buffer.from(out.buffer).toString('base64');
fs.writeFileSync(path.join(__dirname, '..', 'web', 'opacity-data.js'),
  '// Rosseland mean opacity, log10 kappa (cm2/g) x 1000 as Int16, index [X][Z][logT][logR]. Grevesse & Noels (1993) mixture.\n' +
  '// log T >= 4.0: OPAL, Iglesias & Rogers, ApJ 464, 943 (1996), file GN93hz. log T <= 3.75: Ferguson et al., ApJ 623, 585 (2005). Blended between.\n' +
  '// Built by tools/make_opacity.js. The tables remain the work of their authors.\n' +
  '(function (g) { g.OPACITY_DATA = { X: ' + JSON.stringify(XS) + ', Z: ' + JSON.stringify(ZS) + ', logT: ' + JSON.stringify(LT) + ', logR: ' + JSON.stringify(LR) + ',\n b64: "' + b64 + '" }; })(typeof self !== "undefined" ? self : globalThis);\n');
console.log('tables', XS.length * ZS.length, 'values', out.length, 'filled', miss, 'bytes', b64.length);
