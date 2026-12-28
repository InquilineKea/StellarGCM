// Flow model in a worker: steps the rotation and magnetic fields and posts snapshots.
importScripts('opacity-data.js', 'physics.js', 'structure.js', 'models.js', 'dynamics.js');
let dyn = null, run = true, speed = 1, gen = 0, lastPost = 0, warmEnd = 0; // warm-up: the first seconds run at full speed so the dynamo has a field before the slider speed applies
let WARM_T = 0.35, WARM_MS = 15000, boost = 1; // flux-transport stars have cycles about 30 times longer, so they warm up longer and run 8 times faster for the same slider setting
function snap() {
  const d = dyn.diag();
  postMessage({ kind: 'snap', gen, NR: dyn.NR, NT: dyn.NT, rc: Float32Array.from(dyn.rc), th: Float32Array.from(dyn.th), Om: Float32Array.from(dyn.Om), B: Float32Array.from(dyn.B), A: Float32Array.from(dyn.A),
    BR: Float32Array.from(dyn.BR), BT: Float32Array.from(dyn.BT), eta: Float32Array.from(dyn.eta), ur: Float32Array.from(dyn.ur), ut: Float32Array.from(dyn.ut), conv: Float32Array.from(dyn.conv), time: dyn.time, diag: d, warm: warming() });
}
const warming = () => dyn && dyn.time < WARM_T && performance.now() < warmEnd;
function loop(g) {
  if (g !== gen || !dyn) return;
  if (run) { const t0 = performance.now(), sp = warming() ? 1 : Math.min(1, speed * boost), budget = 30 * sp, nb = sp < 0.1 ? 4 : 20; do { for (let i = 0; i < nb; i++) dyn.step(dyn.dtMax); } while (performance.now() - t0 < budget);
    if (!dyn.diag().finite) { postMessage({ kind: 'blowup', gen }); dyn = null; return; } }
  const now = performance.now(); if (now - lastPost > 120) { lastPost = now; snap(); }
  setTimeout(() => loop(g), run ? Math.max(0, 30 * (1 - (warming() ? 1 : Math.min(1, speed * boost)))) : 100);
}
onmessage = (e) => {
  const m = e.data;
  if (m.cmd === 'init') { gen = m.gen; const fi = self.StarModels.flowInput(m.star); dyn = self.StarDynamics.makeDynamics(fi, { params: m.params }); const ft = dyn.fluxTransport; WARM_T = ft ? 1.0 : 0.35; WARM_MS = ft ? 40000 : 15000; boost = ft ? 8 : 1; warmEnd = performance.now() + WARM_MS; postMessage({ kind: 'ready', gen, ft, rin: fi.rin, interfaces: fi.interfaces, coriolis: fi.coriolis }); loop(gen); }
  else if (m.cmd === 'params' && dyn) { dyn.setParams(m.params); boost = dyn.fluxTransport ? 8 : 1; }
  else if (m.cmd === 'run') run = m.run;
  else if (m.cmd === 'speed') speed = m.speed;
  else if (m.cmd === 'seed' && dyn) dyn.seedField(m.amp || 0.3);
};
