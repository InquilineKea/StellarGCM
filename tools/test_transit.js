const assert=require('node:assert/strict'),W=__dirname+'/../web/';
for(const f of ['opacity-data','physics','structure','models','presets-data'])require(W+f+'.js');
const O=require(W+'observatory-core.js'),T=require(W+'transit-core.js'),SM=StarModels,PD=PRESET_DATA,C=O.C;const rel=(a,b,tol,msg)=>assert.ok(Math.abs(a-b)<=Math.max(Math.abs(a),Math.abs(b),1e-30)*tol,msg+': '+a+' vs '+b);
function sphere(){const R=C.Rsun,T=5772,L=4*Math.PI*R*R*C.sigma*T**4;return {M:1.989e33,L:[L],rot:{Rp:R,Req:R,Omega:0,w:0,veq:0,th:[0,Math.PI/2],teff:[T,T]}}}
const star=k=>{const d=PD[k];return SM.analyse(SM.star(d.giant?d.p:SM.withOmega(d.p,d.u),d.giant?false:undefined).profile(d.u),d.p,d.giant)};
let s=sphere(),fine=T.prepare(O.surface(s,144,288),65,0),coarse=T.prepare(O.surface(s,72,144),65,0);
for(let r of [.08,.12,.2,.3]){let a=T.occult(fine,0,0,0,r);rel(a.ref,r*r,.005,'uniform unobstructed interior analytic depth');rel(a.blue,a.ref,1e-12,'uniform blackbody monochromatic independence');rel(a.red,a.ref,1e-12,'uniform blackbody color independence');rel(a.uniform,a.ref,1e-12,'control equality');assert.equal(a.rm,0);}
let none=T.occult(fine,1.4,0,0,.3),zero=T.occult(fine,0,0,0,0),full=T.occult(fine,0,0,0,2);for(let a of [none,zero]){assert.equal(a.ref,0);assert.equal(a.rm,0);assert.equal(a.n,0)}rel(full.ref,1,1e-12,'complete occultation');assert.equal(full.rm,null);
let sphereCurve=T.curve(fine,.1,40,.2),sphereLow=T.curve(coarse,.1,40,.2),diag=T.diagnostics(sphereCurve,sphereLow);assert.ok(diag.chromaticPpm<1e-7&&diag.gravityDarkeningPpm<1e-7);assert.ok(diag.asymmetryPpm<1200,'midpoint mesh symmetry tolerance');assert.equal(diag.rmMaxMS,0);
let ach=star('achernar'),mesh=O.surface(ach,144,288),lo=O.surface(ach,72,144),eq=T.prepare(mesh,90,.45),pole=T.prepare(mesh,0,.45),oblique=T.prepare(mesh,65,.45),obliqueLo=T.prepare(lo,65,.45);
const obs=O.observe(mesh,65,.45,10,{nWaves:2,bands:false});rel(obs.area,oblique.rows.reduce((sum,p)=>sum+p.uniform/(1-.45+.45*p.mu)*(1-.45/3),0),1e-12,'same projected area as observatory');
let a=T.occult(eq,-.5,0,0,.16),b=T.occult(eq,.5,0,0,.16);assert.ok(a.rm>0&&b.rm<0);rel(a.rm,-b.rm,1e-10,'equatorial RM antisymmetry');rel(a.ref,b.ref,1e-10,'equatorial depth symmetry');
for(let phase of [-.6,0,.6])assert.equal(T.occult(pole,phase,.1,55,.16).rm,0);
let q=T.curve(oblique,.24,55,.16),low=T.curve(obliqueLo,.24,55,.16),d=T.diagnostics(q,low);assert.ok(q.every(p=>p.blue>=0&&p.blue<=1&&p.ref>=0&&p.ref<=1&&p.red>=0&&p.red<=1&&Math.abs(p.rm)<=ach.rot.veq*2));assert.ok(d.gravityDarkeningPpm>500);assert.ok(d.chromaticPpm>100);assert.ok(d.asymmetryPpm>100);assert.ok(d.depthErrorPpm>0&&d.depthErrorPpm<200);assert.ok(d.rmErrorMS<25);assert.ok(d.rmMaxMS>100);
console.log('PASS: analytic uniform sphere, exact zero/full occultation, matched observatory projected area, pole-on zero velocity, equatorial mirror symmetry, chromatic oblique transit, numerical refinement diagnostics.');
console.log('Default Achernar geometry:',JSON.stringify(d,null,2));
