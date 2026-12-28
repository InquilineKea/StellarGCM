// 3D star: a ray-cast WebGL view of the rotationally flattened star with an octant cut away to show the interior.
// The interior faces are coloured from a (radius, colatitude) texture built by the page; the surface from a per-latitude texture.
(function (g) {
  'use strict';
  const VS = 'attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0., 1.); }';
  const FS = `precision highp float;
varying vec2 v;
uniform mat3 uCam; uniform float uDist, uAspect, uTime, uW, uPuls, uGran, uGranAmp, uCut, uWindAmp, uWindSpeed, uSpot, uBright;
uniform vec3 uPhase, uWindCol; uniform sampler2D uTex, uSurf, uModeT;
uniform vec4 uMode; // oscillation pattern on the surface: degree l, order m, amplitude, phase
uniform vec4 uSp[14], uFl[7], uLp[60], uLc[10]; // spots (direction, angular radius), flares (direction, brightness), loop points, loop colour and width
float hash(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float cells(vec3 x){ vec3 i = floor(x), f = fract(x); float d = 9.; // distance to the nearest cell centre: bright cell middles, dark lanes
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) { vec3 o = vec3(float(a), float(b), float(c)), q = o + vec3(hash(i + o), hash(i + o + 7.3), hash(i + o + 13.7)) - f; d = min(d, dot(q, q)); }
  return sqrt(d); }
float roche(float s){ float a = uW * s; if (a < .35) { float k = 4. * a * a / 27.; return 1. + k + 3. * k * k + 12. * k * k * k; } return 3. / a * cos((3.14159265 + acos(a)) / 3.); } // radius / polar radius
float rEq(){ return roche(1.); }
float plm(float ct){ float st = sqrt(max(1. - ct * ct, 0.)); int l = int(uMode.x + .5), m = int(abs(uMode.y) + .5); // associated Legendre functions, scaled to peak near 1
  if (l == 0) return 1.; if (l == 1) return m == 0 ? ct : st; if (l == 2) return m == 0 ? (3. * ct * ct - 1.) * .5 : m == 1 ? 2. * ct * st : st * st;
  return m == 0 ? (5. * ct * ct * ct - 3. * ct) * .5 : m == 1 ? .65 * st * (5. * ct * ct - 1.) : m == 2 ? 2.6 * ct * st * st : st * st * st; }
float modeAt(vec3 p){ if (uMode.z <= 0.) return 0.; float r = max(length(p), 1e-6); return plm(p.y / r) * cos(uMode.y * (atan(p.z, p.x) - uPhase.x) - uMode.w); } // pattern turning with the star
float rSurf(vec3 p){ float s = length(p.xz) / max(length(p), 1e-6); return roche(s) / rEq() * uPuls * (1. + .045 * uMode.z * modeAt(p)); }
float sdf(vec3 p){ return length(p) - rSurf(p); }
vec3 normalAt(vec3 p){ vec2 e = vec2(.002, 0.); return normalize(vec3(sdf(p + e.xyy) - sdf(p - e.xyy), sdf(p + e.yxy) - sdf(p - e.yxy), sdf(p + e.yyx) - sdf(p - e.yyx))); }
bool inCut(vec3 p){ return uCut > .5 && p.x > 0. && p.y > 0. && p.z > 0.; }
float march(vec3 o, vec3 d, float t){ for (int i = 0; i < 64; i++) { float f = sdf(o + d * t); if (f < .0006) return t; t += f * .8; if (t > 30.) break; } return -1.; }
vec3 surface(vec3 p, vec3 d){
  float r = length(p), ct = p.y / r, lat = acos(clamp(ct, -1., 1.)) / 3.14159265, c2 = ct * ct;
  vec4 sf = texture2D(uSurf, vec2(lat, .25)), sp = texture2D(uSurf, vec2(lat, .75));
  float ph = uPhase.x + uPhase.y * c2 + uPhase.z * c2 * c2, cs = cos(ph), sn = sin(ph); vec3 q = vec3(p.x * cs + p.z * sn, p.y, -p.x * sn + p.z * cs) / r;
  float gr = 1. - cells(q * uGran + vec3(0., uTime * .05, 0.)), fine = noise(q * uGran * 3.1 + uTime * .11);
  float tex = 1. + uGranAmp * ((gr - .45) * 1.6 + (fine - .5) * .5);
  float act = sp.r * uSpot, spots = 0.; vec3 pn = p / r, flc = vec3(0.); float rag = 1. + .5 * (noise(q * 60.) - .5);
  for (int i = 0; i < 14; i++) { float rad = uSp[i].w; if (rad <= 0.) continue; float dd = length(pn - uSp[i].xyz) * rag; // umbra and penumbra of each spot
    spots = max(spots, max(.5 * smoothstep(rad, rad * .8, dd), .92 * smoothstep(rad * .55, rad * .42, dd))); }
  for (int i = 0; i < 7; i++) { float I = uFl[i].w; if (I <= 0.) continue; float dd = length(pn - uFl[i].xyz); flc += vec3(1., .95, .88) * I * (2.5 * exp(-dd * dd / .0016) + .35 * exp(-dd * dd / .02)); } // flare ribbons and glow
  float fac = smoothstep(.5, .75, noise(q * 14. + 3.7)) * act * .25;
  float osc = .3 * uMode.z * modeAt(p);
  vec3 n = normalAt(p); float mu = max(dot(n, -d), 0.), limb = .35 + .65 * pow(mu, .6);
  return sf.rgb * (1. + osc * vec3(1.2, .2, -1.)) * uBright * tex * limb * (1. - spots) * (1. + fac * (1. - mu)) + flc;
}
vec3 face(vec3 p, vec3 n){
  float r = length(p), s = clamp(r / rSurf(p), 0., 1.), lat = acos(clamp(p.y / max(r, 1e-6), -1., 1.)) / 3.14159265;
  vec4 c = texture2D(uTex, vec2(s, lat));
  float m = 1.; if (c.a > .5) { float k = cells(p * 26. + vec3(0., uTime * .12, 0.)); m = .78 + .45 * (1. - k); } // overturning cells in convective layers
  float sh = .82 + .18 * abs(n.y) + .08 * abs(n.x); float rim = smoothstep(.992, 1., s);
  vec3 col = c.rgb * m * sh * (1. - .5 * rim);
  if (uMode.z > 0.) { float v = (texture2D(uModeT, vec2(s, .5)).r * 2. - 1.) * modeAt(p) * uMode.z; col = mix(col * .55, v > 0. ? vec3(1., .45, .2) : vec3(.25, .6, 1.), clamp(abs(v) * 1.6, 0., .9)); } // the mode's motion with depth
  return col;
}
void main(){
  vec3 ro = uCam * vec3(0., 0., uDist), rd = normalize(uCam * vec3(v.x * uAspect * .42, v.y * .42, -1.));
  vec3 col = vec3(0.); float tHit = -1.; bool isFace = false; vec3 fn = vec3(0.);
  float t = march(ro, rd, max(uDist - 3., 0.));
  if (t > 0.) { vec3 p = ro + rd * t;
    if (inCut(p)) { // go to where the ray leaves the removed octant
      float tx = rd.x < 0. ? -p.x / rd.x : 1e9, ty = rd.y < 0. ? -p.y / rd.y : 1e9, tz = rd.z < 0. ? -p.z / rd.z : 1e9, te = min(tx, min(ty, tz));
      if (te < 1e8) { vec3 q = p + rd * te; fn = te == tx ? vec3(1,0,0) : te == ty ? vec3(0,1,0) : vec3(0,0,1);
        if (sdf(q) < 0.) { tHit = t + te; isFace = true; } else { float t2 = march(ro, rd, t + te + .002); if (t2 > 0. && !inCut(ro + rd * (t2 + .0005))) tHit = t2; } }
    } else tHit = t; }
  // background stars
  vec3 bd = rd * 190.; float st = hash(floor(bd)); col += vec3(smoothstep(.9965, 1., st)) * (.4 + .6 * hash(floor(bd) + 3.)) * .7;
  // wind: light from an outflow whose density falls as 1/r^2, with moving streaks
  if (uWindAmp > 0.) { float b = length(cross(ro, rd)), tc = -dot(ro, rd); vec3 pc = ro + rd * tc; float bb = max(b, .9 * uPuls);
    float colm = 1. / (bb * bb * bb) * (tHit > 0. ? .5 : 1.); vec3 dirn = normalize(pc + 1e-5);
    float streak = .6 + .8 * noise(vec3(dirn * 5.) + vec3(0., 0., floor(0.) )) * noise(dirn * 11. + vec3(bb * 2.5 - uTime * uWindSpeed));
    col += uWindCol * uWindAmp * colm * streak * smoothstep(8., 1., bb); }
  if (tHit > 0.) { vec3 p = ro + rd * tHit; vec3 c = isFace ? face(p, fn) : surface(p, rd); col = mix(col * .35, c, 1.); if (!isFace) col += uWindCol * uWindAmp * .15; }
  else { float b = length(cross(ro, rd)); col += texture2D(uSurf, vec2(.5, .25)).rgb * uBright * .16 * exp(-max(b - uPuls, 0.) * 22.) * step(uPuls * .75, b); } // thin glow at the limb
  // magnetic loops, prominences and flares above the surface: glow around arcs given as chains of points
  for (int l = 0; l < 10; l++) { vec4 lc = uLc[l]; if (lc.a <= 0.) continue;
    for (int k = 0; k < 5; k++) { vec3 a = uLp[l * 6 + k].xyz, u = uLp[l * 6 + k + 1].xyz - a, w0 = ro - a; float A = dot(u, u), Bq = dot(u, rd), Cc = dot(u, w0), D = dot(rd, w0);
      float sg = clamp((Cc - Bq * D) / max(A - Bq * Bq, 1e-9), 0., 1.), tr = sg * Bq - D; vec3 pc = a + sg * u; float dd = length(ro + rd * tr - pc);
      if (tr > 0. && (tHit < 0. || tr < tHit + .004) && !inCut(pc)) col += lc.rgb * (exp(-dd * dd / (lc.a * lc.a)) + .12 * exp(-dd * dd / (16. * lc.a * lc.a))); } }
  for (int i = 0; i < 7; i++) { float I = uFl[i].w; if (I <= 0.) continue; vec3 c = uFl[i].xyz * 1.01; float tr = dot(c - ro, rd), dd = length(ro + rd * tr - c); if ((tHit < 0. || tr < tHit + .02) && !inCut(c)) col += vec3(1., .93, .85) * I * .5 * exp(-dd * dd / .004); }
  gl_FragColor = vec4(pow(col, vec3(.85)), 1.);
}`;
  function make(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; for (const n of ['uCam', 'uDist', 'uAspect', 'uTime', 'uW', 'uPuls', 'uGran', 'uGranAmp', 'uCut', 'uWindAmp', 'uWindSpeed', 'uSpot', 'uBright', 'uPhase', 'uWindCol', 'uTex', 'uSurf', 'uSp', 'uFl', 'uLp', 'uLc', 'uMode', 'uModeT']) U[n] = gl.getUniformLocation(pr, n);
    const tex = (unit) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
    const tInt = tex(0), tSurf = tex(1), tMode = tex(2); gl.uniform1i(U.uTex, 0); gl.uniform1i(U.uSurf, 1); gl.uniform1i(U.uModeT, 2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
    function setMode(data, w) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tMode); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); }
    const S = { yaw: 0.75, pitch: 0.42, dist: 3.4, w: 0, puls: 1, gran: 30, granAmp: 0.2, cut: 1, windAmp: 0, windSpeed: 1, windCol: [1, 1, 1], spot: 1, bright: 1, phase: [0, 0, 0], time: 0, sp: new Float32Array(56), fl: new Float32Array(28), lp: new Float32Array(240), lc: new Float32Array(40), mode: [0, 0, 0, 0] };
    function setInterior(data, w, h) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tInt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); }
    function setSurface(data, w) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tSurf); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); }
    function draw() {
      const dpr = Math.min(g.devicePixelRatio || 1, 1.5), w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h);
      const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
      // camera basis (columns: right, up, back), orbiting the star about its rotation axis (y)
      gl.uniformMatrix3fv(U.uCam, false, new Float32Array([cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp]));
      gl.uniform1f(U.uDist, S.dist); gl.uniform1f(U.uAspect, w / h); gl.uniform1f(U.uTime, S.time); gl.uniform1f(U.uW, S.w); gl.uniform1f(U.uPuls, S.puls); gl.uniform1f(U.uGran, S.gran); gl.uniform1f(U.uGranAmp, S.granAmp);
      gl.uniform1f(U.uCut, S.cut); gl.uniform1f(U.uWindAmp, S.windAmp); gl.uniform1f(U.uWindSpeed, S.windSpeed); gl.uniform1f(U.uSpot, S.spot); gl.uniform1f(U.uBright, S.bright); gl.uniform3fv(U.uPhase, S.phase); gl.uniform3fv(U.uWindCol, S.windCol); gl.uniform4fv(U.uMode, S.mode); gl.uniform4fv(U.uSp, S.sp); gl.uniform4fv(U.uFl, S.fl); gl.uniform4fv(U.uLp, S.lp); gl.uniform4fv(U.uLc, S.lc);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!drag) return; S.yaw -= (e.clientX - drag.x) * 0.008; S.pitch = Math.max(-1.5, Math.min(1.5, S.pitch + (e.clientY - drag.y) * 0.008)); drag = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', () => { drag = null; }); canvas.addEventListener('pointercancel', () => { drag = null; });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); S.dist = Math.max(1.12, Math.min(14, S.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
    return { S, draw, setInterior, setSurface, setMode };
  }
  g.StarView = { make };
})(self);
