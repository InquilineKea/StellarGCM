// 3D star: a ray-cast WebGL view of the rotationally flattened star with an octant cut away to show the interior.
// The interior faces are coloured from a (radius, colatitude) texture built by the page; the surface from a per-latitude texture.
(function (g) {
  'use strict';
  const VS = 'attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0., 1.); }';
  const FS = `precision highp float;
varying vec2 v;
uniform mat3 uCam; uniform float uDist, uAspect, uTime, uW, uPuls, uGran, uGranAmp, uCut, uWindAmp, uWindSpeed, uSpot, uBright, uPx;
uniform vec3 uPhase, uWindCol; uniform vec4 uRos; uniform sampler2D uTex, uSurf, uModeT;
uniform vec4 uSel, uSelP; uniform vec3 uGrid; uniform sampler2D uGridT; // highlighted grid cell (range in depth and colatitude; longitude centre, half-width, kind) and the grid drawn over the star (latitude cells, longitude sectors, on)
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
// Rossby and inertial waves: drawn patterns of swirl (x: family, y: order m, z: sine of the critical latitude, w: phase). Not a solved flow.
float rosAt(vec3 p){ if (uRos.x < .5) return 0.; float r = max(length(p), 1e-6), ct = p.y / r, st = sqrt(max(1. - ct * ct, 0.)), m = uRos.y, a = m * (atan(p.z, p.x) - uPhase.x) - uRos.w, ac = abs(ct);
  if (uRos.x < 1.5) return pow(st, m) * cos(a); // sectoral: swirl strongest at the equator
  if (uRos.x < 2.5) return smoothstep(.62, .9, ac) * cos(a + 7. * (1. - ac)); // high latitude: a spiral around each pole
  if (uRos.x < 3.5) { float d = (ac - uRos.z) / .13; return exp(-d * d) * cos(a + 5. * (ac - uRos.z)); } // held at the critical latitude
  if (uRos.x < 4.5) return ct * pow(st, m) * sqrt(m + 1.) * pow((m + 1.) / m, .5 * m) * cos(a); // opposite signs in the two hemispheres
  return exp(-ct * ct / .2) * cos(a - 3.5 * ct * ct); } // columns bent like bananas across the equator
float rSurf(vec3 p){ float s = length(p.xz) / max(length(p), 1e-6); return roche(s) / rEq() * uPuls * (1. + .045 * uMode.z * modeAt(p)); }
float sdf(vec3 p){ return length(p) - rSurf(p); }
vec3 normalAt(vec3 p){ vec2 e = vec2(.002, 0.); return normalize(vec3(sdf(p + e.xyy) - sdf(p - e.xyy), sdf(p + e.yxy) - sdf(p - e.yxy), sdf(p + e.yyx) - sdf(p - e.yyx))); }
bool inCut(vec3 p){ return uCut > .5 && p.x > 0. && p.y > 0. && p.z > 0.; }
float march(vec3 o, vec3 d, float t){ for (int i = 0; i < 64; i++) { float f = sdf(o + d * t); if (f < .0006) return t; t += f * .8; if (t > 30.) break; } return -1.; }
vec2 cells2(vec3 x){ vec3 i = floor(x), f = fract(x); float d1 = 9., d2 = 9.; // distances to the nearest and second nearest cell centre: their difference is small in the lanes between cells
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) { vec3 o = vec3(float(a), float(b), float(c)), q = o + vec3(hash(i + o), hash(i + o + 7.3), hash(i + o + 13.7)) - f; float d = dot(q, q); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return sqrt(vec2(d1, d2)); }
vec2 inBox(vec2 x, vec2 a, vec2 b, vec2 w){ vec2 d = min(x - a, b - x) / w; float m = min(d.x, d.y); return vec2(step(0., m), max(smoothstep(2.4, .8, abs(m)), .55 * exp(-max(-m, 0.) * .22) * step(m, 0.))); } // x: inside the box, y: on its outline, with a glow outside // x: inside the box, y: on its outline
float wrapA(float a){ return mod(a + 3.14159265, 6.2831853) - 3.14159265; }
vec3 marked(vec3 col, vec2 k){ return mix(mix(col, vec3(.05, .95, 1.), k.x * (.7 + .2 * sin(uTime * 5.))), vec3(.85, 1., 1.), k.y); }
vec3 surface(vec3 p, vec3 d){
  float r = length(p), ct = p.y / r, lat = acos(clamp(ct, -1., 1.)) / 3.14159265;
  vec4 sf = texture2D(uSurf, vec2(lat, .25)), sp = texture2D(uSurf, vec2(lat, .75));
  float cs = cos(uPhase.x), sn = sin(uPhase.x); vec3 q = vec3(p.x * cs + p.z * sn, p.y, -p.x * sn + p.z * cs) / r; // the pattern turns rigidly: granules live minutes, so shear never winds them up
  vec3 n = normalAt(p); float mu = max(dot(n, -d), 0.);
  // granulation: bright cells with dark lanes at the model's cell size, faded out where a cell is smaller than about two pixels, over a coarser network
  float px = uPx / uGran * (.35 + .65 * mu), vis = smoothstep(1.6, 4.5, px);
  vec3 wq = q * uGran; wq += .35 * (vec3(noise(wq * 1.7), noise(wq * 1.7 + 5.2), noise(wq * 1.7 + 9.4)) - .5); // bend the cell edges so granules are rounded, not polygons
  vec2 g1 = cells2(wq + vec3(0., uTime * .09, 0.)), g2 = cells2(q * uGran * .16 + vec3(0., uTime * .012, 0.));
  float gran = smoothstep(.0, .34, g1.y - g1.x) * (1.12 - .55 * g1.x) * (.9 + .2 * noise(wq * .8 + 2.1)), net = smoothstep(0., .16, g2.y - g2.x);
  float mott = noise(q * uGran * .45 + uTime * .03) - .5;
  float tex = 1. + uGranAmp * (vis * (gran - .72) * 1.5 + (1. - vis) * mott * .5 + (net - .85) * .35 + mott * .25);
  float cool = clamp((1. - tex) * 2.2, 0., 1.); // lanes are cooler, so darker and redder
  float act = sp.r * uSpot, umb = 0., pen = 0., prox = 0.; vec3 pn = p / r, flc = vec3(0.); float rag = 1. + .45 * (noise(q * 70.) - .5);
  for (int i = 0; i < 14; i++) { float rad = uSp[i].w * .7; if (rad <= 0.) continue; vec3 c = uSp[i].xyz, w = pn - c; float d0 = length(w), dd = d0 * rag;
    prox = max(prox, exp(-d0 * d0 / (rad * rad * 9.)));
    if (d0 > rad * 1.6) continue; vec3 t1 = normalize(cross(c, vec3(.03, 1., .07))), t2 = cross(c, t1); float ang = atan(dot(w, t2), dot(w, t1));
    float fil = .5 + .5 * sin(ang * 46. + 5. * noise(vec3(ang * 7., dd / rad * 4., float(i)))); // fibres of the penumbra running outward
    pen = max(pen, smoothstep(rad * (1. + .1 * fil), rad * .86, dd) * (.38 + .22 * fil)); umb = max(umb, smoothstep(rad * .52, rad * .40, dd)); }
  for (int i = 0; i < 7; i++) { float I = uFl[i].w; if (I <= 0.) continue; float dd = length(pn - uFl[i].xyz); flc += vec3(1., .95, .88) * I * (2.5 * exp(-dd * dd / .0016) + .35 * exp(-dd * dd / .02)); } // flare ribbons and glow
  float fac = (1. - net) * (.25 * act + 1.1 * prox * uSpot) * (1. - .75 * mu) * (1. - pen * 2.); // bright faculae along the network around active regions, clearest near the limb
  float osc = .3 * uMode.z * modeAt(p);
  float lum = dot(sf.rgb, vec3(.3, .6, .1)); float warm = smoothstep(0., .12, sf.r - sf.b);
  vec3 limb = (.38 + .62 * pow(mu, .8)) * mix(vec3(1.), vec3(1., mix(.80, 1., mu), mix(.58, 1., mu)), .3 + .7 * warm); // darker and redder toward the edge
  vec3 base = pow(max(mix(vec3(lum), sf.rgb, mix(1.15, 3.6, warm)), 0.), vec3(mix(1., 1.6, warm))) * mix(1., .88, warm) * (1. + osc * vec3(1.2, .2, -1.));
  // display choice: the colour of cool stars is deepened, since a 5,800 K surface is nearly white to the eye
  vec3 col0 = base * uBright * tex * mix(vec3(1.), vec3(.80, .52, .30), cool * min(uGranAmp * 4., 1.)) * limb; vec3 col = col0;
  if (uRos.x > .5) { float v = rosAt(p), sl = abs(p.y) / max(length(p), 1e-6); col = mix(col * .6, (v > 0. ? vec3(1., .5, .15) : vec3(.2, .65, 1.)) * (.45 + .55 * mu), clamp(abs(v) * 1.3, 0., .85));
    if (uRos.z > 0. && uRos.z < 1.) col = mix(col, vec3(1.), .8 * smoothstep(.012, .004, abs(sl - uRos.z))); } // white rings: the critical latitudes
  col = mix(col, col * vec3(.50, .36, .26), pen); col = mix(col, col * vec3(.09, .06, .05), umb);
  col = col * (1. + max(fac, 0.) * .9) + flc;
  if (uGrid.z > .5 || uSelP.z > .5) { float th = acos(clamp(ct, -1., 1.)), lon = atan(q.z, q.x), sn2 = max(sqrt(1. - ct * ct), .02), w = 1.3 / uPx / max(mu, .25);
    if (uGrid.z > .5) { float a = abs(fract(th / 3.14159265 * uGrid.x + .5) - .5) * 3.14159265 / uGrid.x, b = abs(fract(lon / 6.2831853 * uGrid.y + .5) - .5) * 6.2831853 / uGrid.y * sn2;
      col = mix(col, vec3(.85, .95, 1.), .42 * smoothstep(w, w * .3, min(a, b))); }
    if (uSelP.z > .5 && uSelP.z < 1.5) col = marked(col, inBox(vec2(th, wrapA(lon - uSelP.x)), vec2(uSel.z, -uSelP.y), vec2(uSel.w, uSelP.y), vec2(w, w / sn2))); }
  return col;
}
vec3 face(vec3 p, vec3 n){
  float r = length(p), s = clamp(r / rSurf(p), 0., 1.), lat = acos(clamp(p.y / max(r, 1e-6), -1., 1.)) / 3.14159265;
  vec4 c = texture2D(uTex, vec2(s, lat));
  float m = 1.; if (c.a > .5) { float k = cells(p * 26. + vec3(0., uTime * .12, 0.)); m = .78 + .45 * (1. - k); } // overturning cells in convective layers
  float sh = .82 + .18 * abs(n.y) + .08 * abs(n.x);
  vec3 ip = p * (1. - abs(n)); float e1 = n.x > .5 ? ip.y : ip.x, e2 = n.z > .5 ? ip.y : ip.z, ao = 1. - .30 * exp(-min(e1, e2) * 16.) - .12 * exp(-min(e1, e2) * 60.); // shade toward the inner edges where the cut faces meet
  float da = abs(texture2D(uTex, vec2(s + .0016, lat)).a - texture2D(uTex, vec2(s - .0016, lat)).a); // a fine line where a convective layer meets a radiative one
  vec3 col = c.rgb * m * sh * ao; col = mix(col, vec3(1., .97, .9), .55 * da);
  col = mix(col, texture2D(uSurf, vec2(lat, .25)).rgb * uBright * 1.15, smoothstep(.990, .998, s)); // the bright skin of the photosphere at the rim
  if (uMode.z > 0.) { float v = (texture2D(uModeT, vec2(s, .5)).r * 2. - 1.) * modeAt(p) * uMode.z; col = mix(col * .55, v > 0. ? vec3(1., .45, .2) : vec3(.25, .6, 1.), clamp(abs(v) * 1.6, 0., .9)); } // the mode's motion with depth
  if (uGrid.z > .5 || uSelP.z > 1.5) { float th = lat * 3.14159265, w = 1.3 / uPx, rr = max(r, .02);
    if (uGrid.z > .5) { float a = abs(fract(lat * uGrid.x + .5) - .5) * 3.14159265 / uGrid.x * rr, gl = max(texture2D(uGridT, vec2(s, .5)).r, smoothstep(w, w * .3, a) * step(uSelP.w, s));
      col = mix(col, vec3(.85, .95, 1.), .45 * gl); }
    if (uSelP.z > 1.5) { float tq = n.y > .5 ? (uSel.z < 1.5718 && uSel.w > 1.5698 ? .5 * (uSel.z + uSel.w) : 9.) : th; // on the equatorial face the cell is a whole ring
      col = marked(col, inBox(vec2(s, tq), uSel.xz, uSel.yw, vec2(w, w / rr))); } }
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
  vec3 bd = rd * 190.; float st = hash(floor(bd)); vec3 fb = fract(bd) - .5; col += mix(vec3(1., .82, .62), vec3(.72, .82, 1.), hash(floor(bd) + 9.)) * smoothstep(.9965, 1., st) * 1.6 * exp(-dot(fb, fb) * 10.) * (.4 + .6 * hash(floor(bd) + 3.)) * .7;
  { vec3 b2 = rd * 46., c2 = floor(b2), f2 = fract(b2) - .5; float h2 = hash(c2 + 21.); if (h2 > .988) col += mix(vec3(1., .78, .55), vec3(.68, .8, 1.), hash(c2 + 5.)) * exp(-dot(f2, f2) * 90.) * (.5 + 40. * (h2 - .988)); } // a few brighter, round stars
  { float band = exp(-pow(dot(rd, normalize(vec3(.35, .8, -.5))), 2.) * 9.); col += vec3(.035, .04, .06) * band * (.35 + noise(rd * 3.1) * noise(rd * 8.3 + 4.) * 2.2); } // a faint band of unresolved stars
  // wind: light from an outflow whose density falls as 1/r^2, with moving streaks
  if (uWindAmp > 0.) { float b = length(cross(ro, rd)), tc = -dot(ro, rd); vec3 pc = ro + rd * tc; float bb = max(b, .9 * uPuls);
    float colm = 1. / (bb * bb * bb) * (tHit > 0. ? .5 : 1.); vec3 dirn = normalize(pc + 1e-5);
    float streak = .6 + .8 * noise(vec3(dirn * 5.) + vec3(0., 0., floor(0.) )) * noise(dirn * 11. + vec3(bb * 2.5 - uTime * uWindSpeed));
    col += uWindCol * uWindAmp * colm * streak * smoothstep(8., 1., bb); }
  if (tHit > 0.) { vec3 p = ro + rd * tHit; vec3 c = isFace ? face(p, fn) : surface(p, rd); col = mix(col * .35, c, 1.); if (!isFace) col += uWindCol * uWindAmp * .15; }
  else { float b = length(cross(ro, rd)); vec3 pc = ro - rd * dot(ro, rd), dn = normalize(pc + 1e-5); float h = max(sdf(pc), 0.); // height of the ray's closest point above the flattened surface
    vec3 hc = texture2D(uSurf, vec2(acos(clamp(dn.y, -1., 1.)) / 3.14159265, .25)).rgb * uBright;
    col += hc * (.16 * exp(-h * 22.) + .07 * exp(-h * 5.) + .03 * exp(-h * 1.6)) * step(uPuls * .75, b); // glow at the limb, fading outward
    if (uSpot > 0.) { // stars with a magnetic envelope: a thin red chromosphere with spicules, and a faint corona with streamers that are widest at low latitudes
      float cs = cos(uPhase.x), sn = sin(uPhase.x); vec3 dq = vec3(dn.x * cs + dn.z * sn, dn.y, -dn.x * sn + dn.z * cs);
      float spic = .007 * (.5 + noise(dq * 90. + uTime * .2)); col += vec3(.95, .16, .12) * .7 * smoothstep(spic, spic * .3, h) * step(uPuls * .9, b);
      float str = pow(noise(dq * 3.2 + vec3(0., 0., uTime * .01)), 2.) * (1.25 - abs(dn.y)) + .25 * noise(dq * 9.);
      col += vec3(.95, .93, 1.) * .11 * (exp(-h * 5.) * str * 1.6 + exp(-h * 14.)) * step(uPuls * .9, b); } }
  // magnetic loops, prominences and flares above the surface: glow around arcs given as chains of points
  for (int l = 0; l < 10; l++) { vec4 lc = uLc[l]; if (lc.a <= 0.) continue;
    for (int k = 0; k < 5; k++) { vec3 a = uLp[l * 6 + k].xyz, u = uLp[l * 6 + k + 1].xyz - a, w0 = ro - a; float A = dot(u, u), Bq = dot(u, rd), Cc = dot(u, w0), D = dot(rd, w0);
      float sg = clamp((Cc - Bq * D) / max(A - Bq * Bq, 1e-9), 0., 1.), tr = sg * Bq - D; vec3 pc = a + sg * u; float dd = length(ro + rd * tr - pc);
      if (tr > 0. && (tHit < 0. || tr < tHit + .004) && !inCut(pc)) col += lc.rgb * (exp(-dd * dd / (lc.a * lc.a)) + .12 * exp(-dd * dd / (16. * lc.a * lc.a))); } }
  for (int i = 0; i < 7; i++) { float I = uFl[i].w; if (I <= 0.) continue; vec3 c = uFl[i].xyz * 1.01; float tr = dot(c - ro, rd), dd = length(ro + rd * tr - c); if ((tHit < 0. || tr < tHit + .02) && !inCut(c)) col += vec3(1., .93, .85) * I * .5 * exp(-dd * dd / .004); }
  col = mix(col, .8 + .2 * (1. - exp(-(col - .8) * 2.5)), step(.8, col)); // roll off the brightest light so flares and faculae do not clip
  col *= 1. - .16 * dot(v, v);
  gl_FragColor = vec4(pow(col, vec3(.85)), 1.);
}`;
  function make(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; for (const n of ['uCam', 'uDist', 'uAspect', 'uTime', 'uW', 'uPuls', 'uGran', 'uGranAmp', 'uCut', 'uWindAmp', 'uWindSpeed', 'uSpot', 'uBright', 'uPx', 'uPhase', 'uWindCol', 'uTex', 'uSurf', 'uSp', 'uFl', 'uLp', 'uLc', 'uMode', 'uModeT', 'uRos', 'uSel', 'uSelP', 'uGrid', 'uGridT']) U[n] = gl.getUniformLocation(pr, n);
    const tex = (unit) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
    const tInt = tex(0), tSurf = tex(1), tGrid = tex(3), tMode = tex(2); gl.uniform1i(U.uTex, 0); gl.uniform1i(U.uSurf, 1); gl.uniform1i(U.uModeT, 2); gl.uniform1i(U.uGridT, 3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
    function setGrid(data, w) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tGrid); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); } setGrid(new Uint8Array(4), 1);
    function setMode(data, w) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tMode); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); }
    const S = { yaw: 0.75, pitch: 0.42, dist: 3.4, w: 0, puls: 1, gran: 30, granAmp: 0.2, cut: 1, windAmp: 0, windSpeed: 1, windCol: [1, 1, 1], spot: 1, bright: 1, phase: [0, 0, 0], time: 0, sp: new Float32Array(56), fl: new Float32Array(28), lp: new Float32Array(240), lc: new Float32Array(40), mode: [0, 0, 0, 0], ros: [0, 0, 0, 0], sel: [0, 0, 0, 0], selP: [0, 0, 0, 0], grid: [40, 80, 0], onPick: null };
    function setInterior(data, w, h) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tInt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); }
    function setSurface(data, w) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tSurf); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); }
    function draw() {
      const dpr = Math.min(g.devicePixelRatio || 1, 1.5), w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h);
      const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
      // camera basis (columns: right, up, back), orbiting the star about its rotation axis (y)
      gl.uniformMatrix3fv(U.uCam, false, new Float32Array([cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp]));
      gl.uniform1f(U.uDist, S.dist); gl.uniform1f(U.uAspect, w / h); gl.uniform1f(U.uTime, S.time); gl.uniform1f(U.uW, S.w); gl.uniform1f(U.uPuls, S.puls); gl.uniform1f(U.uGran, S.gran); gl.uniform1f(U.uGranAmp, S.granAmp);
      gl.uniform1f(U.uCut, S.cut); gl.uniform1f(U.uWindAmp, S.windAmp); gl.uniform1f(U.uWindSpeed, S.windSpeed); gl.uniform1f(U.uSpot, S.spot); gl.uniform1f(U.uBright, S.bright); gl.uniform1f(U.uPx, h / (0.84 * S.dist)); gl.uniform3fv(U.uPhase, S.phase); gl.uniform3fv(U.uWindCol, S.windCol); gl.uniform4fv(U.uMode, S.mode); gl.uniform4fv(U.uRos, S.ros); gl.uniform4fv(U.uSel, S.sel); gl.uniform4fv(U.uSelP, S.selP); gl.uniform3fv(U.uGrid, S.grid); gl.uniform4fv(U.uSp, S.sp); gl.uniform4fv(U.uFl, S.fl); gl.uniform4fv(U.uLp, S.lp); gl.uniform4fv(U.uLc, S.lc);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // the same ray cast as the shader, for one ray: where a click lands on the surface or on a cut face (the bulge of a displayed mode is ignored)
    const roche = (s) => { const a = S.w * s; if (a < 0.35) { const k = 4 * a * a / 27; return 1 + k + 3 * k * k + 12 * k * k * k; } return 3 / a * Math.cos((Math.PI + Math.acos(a)) / 3); };
    const rSurf = (p) => { const r = Math.hypot(p[0], p[1], p[2]) || 1e-6; return roche(Math.hypot(p[0], p[2]) / r) / roche(1) * S.puls; }, sdf = (p) => Math.hypot(p[0], p[1], p[2]) - rSurf(p);
    function pick(cx, cy) {
      const rc = canvas.getBoundingClientRect(), vx = (cx - rc.left) / rc.width * 2 - 1, vy = 1 - (cy - rc.top) / rc.height * 2, asp = rc.width / rc.height;
      const c = Math.cos(S.yaw), s = Math.sin(S.yaw), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch), R = [c, 0, -s], Up = [-s * sp, cp, -c * sp], B = [s * cp, sp, c * cp];
      const ro = B.map((x) => x * S.dist), d0 = [0, 1, 2].map((i) => R[i] * vx * asp * 0.42 + Up[i] * vy * 0.42 - B[i]), dl = Math.hypot(d0[0], d0[1], d0[2]), rd = d0.map((x) => x / dl), at = (t) => [ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t];
      const march = (t) => { for (let i = 0; i < 96; i++) { const f = sdf(at(t)); if (f < 0.0006) return t; t += f * 0.8; if (t > 30) break; } return -1; }, inCut = (p) => S.cut > 0.5 && p[0] > 0 && p[1] > 0 && p[2] > 0;
      let t = march(Math.max(S.dist - 3, 0)), face = false; if (t < 0) return null; let p = at(t);
      if (inCut(p)) { const te = Math.min(...[0, 1, 2].map((i) => rd[i] < 0 ? -p[i] / rd[i] : 1e9)); if (te > 1e8) return null; const q = at(t + te);
        if (sdf(q) < 0) { face = true; p = q; } else { const t2 = march(t + te + 0.002); if (t2 < 0 || inCut(at(t2 + 0.0005))) return null; p = at(t2); } }
      const r = Math.hypot(p[0], p[1], p[2]) || 1e-6; return { face, s: Math.min(1, r / rSurf(p)), colat: Math.acos(Math.max(-1, Math.min(1, p[1] / r))), lon: Math.atan2(p[2], p[0]) - S.phase[0] };
    }
    let drag = null, down = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; down = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointerup', (e) => { if (down && S.onPick && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) S.onPick(pick(e.clientX, e.clientY)); down = null; });
    canvas.addEventListener('pointermove', (e) => { if (!drag) return; S.yaw -= (e.clientX - drag.x) * 0.008; S.pitch = Math.max(-1.5, Math.min(1.5, S.pitch + (e.clientY - drag.y) * 0.008)); drag = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', () => { drag = null; }); canvas.addEventListener('pointercancel', () => { drag = null; });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); S.dist = Math.max(1.12, Math.min(14, S.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
    return { S, draw, setInterior, setSurface, setMode, setGrid, pick };
  }
  g.StarView = { make };
})(self);
