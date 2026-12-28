// Flow model in a worker: steps the rotation and magnetic fields and posts snapshots.
importScripts('opacity-data.js', 'physics.js', 'structure.js', 'models.js', 'dynamics.js');
let dyn = null, run = true, speed = 1, gen = 0, lastPost = 0;
function snap() {
  const d = dyn.diag();
  postMessage({ kind: 'snap', gen, NR: dyn.NR, NT: dyn.NT, rc: Float32Array.from(dyn.rc), th: Float32Array.from(dyn.th), Om: Float32Array.from(dyn.Om), B: Float32Array.from(dyn.B), A: Float32Array.from(dyn.A),
    ur: Float32Array.from(dyn.ur), ut: Float32Array.from(dyn.ut), conv: Float32Array.from(dyn.conv), time: dyn.time, diag: d });
}
function loop(g) {
  if (g !== gen || !dyn) return;
  if (run) { const t0 = performance.now(), budget = 4 + 26 * speed; let n = 0; while (performance.now() - t0 < budget) { for (let i = 0; i < 20; i++) dyn.step(dyn.dtMax); n += 20; }
    if (!dyn.diag().finite) { postMessage({ kind: 'blowup', gen }); dyn = null; return; } }
  const now = performance.now(); if (now - lastPost > 120) { lastPost = now; snap(); }
  setTimeout(() => loop(g), run ? Math.max(0, 30 * (1 - speed)) : 100);
}
onmessage = (e) => {
  const m = e.data;
  if (m.cmd === 'init') { gen = m.gen; const fi = self.StarModels.flowInput(m.star); dyn = self.StarDynamics.makeDynamics(fi, { params: m.params }); postMessage({ kind: 'ready', gen, rin: fi.rin, interfaces: fi.interfaces, coriolis: fi.coriolis }); loop(gen); }
  else if (m.cmd === 'params' && dyn) dyn.setParams(m.params);
  else if (m.cmd === 'run') run = m.run;
  else if (m.cmd === 'speed') speed = m.speed;
  else if (m.cmd === 'seed' && dyn) dyn.seedField(m.amp || 0.3);
};
