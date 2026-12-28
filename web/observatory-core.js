/* Roche surface quadrature, disk-integrated continuum and rotational velocity kernel.
   Model temperature comes from Stellar Lab's solved 1-D structure + gravity darkening.
   CGS; no stellar atmosphere, opacities, absorption lines, Doppler beaming or wind transfer. */
(function(g){
 'use strict';
 const C={G:6.67430e-8,sigma:5.670374419e-5,h:6.62607015e-27,c:2.99792458e10,k:1.380649e-16,Lsun:3.828e33,Rsun:6.957e10,pc:3.0856775814913673e18};
 const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function roche(w,t){const k=4/27*w*w*Math.sin(t)**2;let a=1,b=1.5;for(let i=0;i<45;i++){let x=(a+b)/2;if(1/x+k*x*x>1)a=x;else b=x;}return (a+b)/2}
 function interp(x,y,t){if(t<=x[0])return y[0];if(t>=x.at(-1))return y.at(-1);let i=0,j=x.length-1;while(j-i>1){let k=(i+j)>>1;if(x[k]<=t)i=k;else j=k;}return lerp(y[i],y[j],(t-x[i])/(x[j]-x[i]))}
 function planck(nm,T){const l=nm*1e-7,x=C.h*C.c/(l*C.k*T);return x>700?0:2*C.h*C.c*C.c/(l**5*Math.expm1(x))*1e-7}
 function surface(st,nt=72,np=144){
   const lumTrue=Array.isArray(st.L)||ArrayBuffer.isView(st.L)?st.L.at(-1):st.L,R=st.rot.Rp,w=st.rot.w,Om=st.rot.Omega,dth=Math.PI/nt,dph=2*Math.PI/np,rows=[],points=[];
   let area=0,lum=0;
   for(let i=0;i<nt;i++){let t=(i+.5)*dth,s=Math.sin(t),z=Math.cos(t),r=R*roche(w,t),gr=-C.G*st.M/r**2+Om**2*r*s*s,gt=Om**2*r*s*z,slope=-gt/gr,norm=Math.hypot(1,slope),T=interp(st.rot.th,st.rot.teff,Math.min(t,Math.PI-t)),a=r*r*s*norm*dth*dph;
     const row={t,s,z,r,slope,norm,T,a};rows.push(row);area+=a*np;lum+=C.sigma*T**4*a*np;}
   const scale=(lumTrue/lum)**.25; // compensate for grid/interpolation differences in original flux normalization
   for(const row of rows){row.T*=scale;for(let j=0;j<np;j++){const ph=(j+.5)*dph,cp=Math.cos(ph),sp=Math.sin(ph),{s,z,r,slope,norm,T,a}=row;
     points.push({x:r*s*cp,y:r*s*sp,z:r*z,nx:(s-slope*z)*cp/norm,ny:(s-slope*z)*sp/norm,nz:(z+slope*s)/norm,T,a,lat:Math.PI/2-row.t,theta:row.t,phi:ph,dth,dph});}}
   return {st,points,area,lum:lumTrue,scale,nt,np};
 }
 function observe(mesh,deg,u=0,dist=10,opts={}){
   const st=mesh.st,i=deg*Math.PI/180,si=Math.sin(i),ci=Math.cos(i),uNorm=1-u/3;
   const vis=[];let area=0,bol=0,blue=0,red=0,mean=0,varV=0,lineWeight=0;
   for(let p of mesh.points){let mu=si*p.nx+ci*p.nz;if(mu<=0)continue;let geom=p.a*mu,weight=geom*(1-u+u*mu)/uNorm,vel=st.rot.Omega*p.y*si/1e5,b=C.sigma*p.T**4/Math.PI*weight,wl=planck(550,p.T)*weight;
     area+=geom;bol+=b;blue+=planck(440,p.T)*weight;red+=wl;mean+=wl*vel;varV+=wl*vel*vel;lineWeight+=wl;
     vis.push({...p,mu,weight,vel,b,wl,px:p.y/st.rot.Req,py:(-ci*p.x+si*p.z)/st.rot.Req});
   }
   // block-integrated spectrum. Sum visible weights at each colatitude (temperature shared).
   let groups=new Map;for(let p of vis){let q=groups.get(p.theta);if(q)q.w+=p.weight;else groups.set(p.theta,{T:p.T,w:p.weight})}
   groups=[...groups.values()];
   const spec=nm=>groups.reduce((v,p)=>v+planck(nm,p.T)*p.w,0);
   const n=opts.nWaves??150,lo=opts.lo??20,hi=opts.hi??30000,spectrum=Array.from({length:n},(_,j)=>{const nm=lo*(hi/lo)**(j/(n-1));return{nm,lambdaL:4*Math.PI*nm*spec(nm)/C.Lsun}});
   const bands=opts.bands===false?null:(()=>{const integration=(a,b)=>{const N=180,h=Math.log(b/a)/N;let z=0;for(let k=0;k<N;k++){let nm=a*Math.exp((k+.5)*h);z+=nm*spec(nm)*h;}return z/bol;};return[ integration(1,400),integration(400,700),integration(700,1e7)]})();
   const lIso=4*Math.PI*bol,flux=bol/(Math.max(dist,.1)*C.pc)**2,Teff=(Math.PI*bol/(C.sigma*area))**.25,rv=st.rot.veq*Math.abs(si);
   let vmean=mean/Math.max(lineWeight,1e-300),vRms=Math.sqrt(Math.max(0,varV/Math.max(lineWeight,1e-300)-vmean*vmean));
   const maxV=Math.max(20,rv*1.12),bins=121,dv=2*maxV/bins,profile=new Float64Array(bins);
   for(const p of vis){let k=clamp(Math.floor((p.vel+maxV)/dv),0,bins-1);profile[k]+=p.wl/Math.max(lineWeight,1e-300)/dv;}
   return {vis,spectrum,bands,lIso,flux,area,Teff,vmean,vRms,rv,ratio:lIso/mesh.lum,blueRed:blue/red,profile:Array.from(profile,(density,k)=>({v:-maxV+(k+.5)*dv,density})),dv,deg,u,dist};
 }
 function inclinationSweep(mesh,u=0){return Array.from({length:19},(_,i)=>{let q=observe(mesh,i*5,u,10,{nWaves:2,bands:false});return{deg:q.deg,ratio:q.ratio,Teff:q.Teff,vrms:q.vRms,area:q.area/(Math.PI*mesh.st.rot.Req**2)}})}
 function spreadRatio(mesh,u=0,n=30){let x=0;for(let j=0;j<n;j++){let mu=(j+.5)/n;let q=observe(mesh,Math.acos(mu)*180/Math.PI,u,10,{nWaves:2,bands:false});x+=q.ratio/n;}return x;}
 const presets={sun:'Sun',richdwarf:'Metal-rich dwarf',subdwarf:'Metal-poor subdwarf',procyon:'Procyon A',sirius:'Sirius A',altair:'Altair',vega:'Vega',achernar:'Achernar',ostar:'25-solar-mass O star',subgiant:'Subgiant',kic11026764:'KIC 11026764',sunevo:'Sun (evolved)',lowrgb:'Low red giant',redgiant:'Red giant',rrlyrae:'RR Lyrae',agb:'AGB',wolfrayet:'Wolf-Rayet'};
 const api={C,roche,interp,planck,surface,observe,inclinationSweep,spreadRatio,presets};if(typeof module!=='undefined'&&module.exports)module.exports=api;g.StellarObservatory=api;
})(globalThis);
