const assert=require('node:assert/strict'),W=__dirname+'/../web/';
for(const f of ['opacity-data','physics','structure','models','presets-data'])require(W+f+'.js');
const O=require(W+'observatory-core.js'),SM=StarModels,PD=PRESET_DATA,C=O.C;
const rel=(a,b,tol,msg)=>assert.ok(Math.abs(a-b)<=Math.max(Math.abs(a),Math.abs(b),1e-30)*tol,msg+': '+a+' vs '+b);
const star=k=>{const d=PD[k];return SM.analyse(SM.star(d.giant?d.p:SM.withOmega(d.p,d.u),d.giant?false:undefined).profile(d.u),d.p,d.giant)};
function sphere(){const R=C.Rsun,T=5772,L=4*Math.PI*R*R*C.sigma*T**4;return {M:1.989e33,L:[L],rot:{Rp:R,Req:R,Omega:0,w:0,veq:0,th:[0,Math.PI/2],teff:[T,T]}}}
assert.equal(O.roche(0,Math.PI/2).toPrecision(10),'1.000000000');
for(let w of [0,.2,.5,.9,.97,.999])for(let t of [0,.2,.7,1.3,Math.PI/2]){let x=O.roche(w,t);rel(1/x+4*w*w*x*x*Math.sin(t)**2/27,1,1e-12,'Roche equipotential')}
let s=sphere(),m=O.surface(s);rel(m.area,4*Math.PI*C.Rsun**2,4e-4,'sphere area');
for(let u of [0,.45,.9])for(let i of [0,30,60,90]){let q=O.observe(m,i,u,10);rel(q.ratio,1,.002,'isotropic sphere');rel(q.area,Math.PI*C.Rsun**2,.001,'projected sphere');rel(q.Teff,5772,.001,'blackbody Teff');rel(q.blueRed,O.planck(440,5772)/O.planck(550,5772),.001,'blackbody color');rel(q.bands.reduce((a,b)=>a+b),1,.001,'band closure');rel(q.profile.reduce((a,p)=>a+p.density*q.dv,0),1,1e-12,'kernel normalization');assert.equal(q.vRms,0)}
let summary=[];
for(let k of Object.keys(O.presets)){let st=star(k),mesh=O.surface(st),a=O.observe(mesh,0,.45),b=O.observe(mesh,90,.45),c=O.observe(mesh,45,.45,20),d=O.observe(mesh,45,.45,10);rel(c.flux,d.flux/4,1e-12,'inverse square');rel(O.spreadRatio(mesh,.45,18),1,.004,'all-angle power closure '+k);rel(a.bands.reduce((a,b)=>a+b),1,.004,'SED integration '+k);rel(b.profile.reduce((a,p)=>a+p.density*b.dv,0),1,1e-10,'line kernel area '+k);assert.ok(Math.abs(b.vmean)<1e-8);assert.ok(b.vis.every(p=>p.vel*p.y>=0), "receding velocity sign");assert.equal(a.rv,0);rel(b.rv,st.rot.veq,1e-10,'v sin i');assert.ok(b.vRms<=b.rv+.00001);assert.ok(mesh.points.every(p=>p.T>0&&p.a>0));summary.push([k,a.ratio,b.ratio,a.ratio/b.ratio]);if(['altair','vega','achernar'].includes(k))assert.ok(a.ratio>b.ratio&&a.Teff>b.Teff,'gravity darkening anisotropy '+k);}
console.table(summary.map(([star,pole,equator,contrast])=>({star,pole:pole.toFixed(4),equator:equator.toFixed(4),contrast:contrast.toFixed(4)})));console.log('Observatory: all 14 models and analytical spherical limit passed.');
