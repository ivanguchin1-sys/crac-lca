/* Motor 3D: la pierna, el ligamento fibra por fibra, la cirugía y las 100 rodillas.
   Unidad: 1 = 10 cm. +X medial, +Y arriba, +Z adelante (rodilla derecha). */
(function () {
'use strict';
const T = THREE;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ss = (x, a, b) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const small = Math.min(innerWidth, innerHeight) < 600;

// Puntos anatómicos medidos sobre el modelo
const F0 = V(-0.079, 0.1755, -0.1616), T0 = V(0.037, -0.080, -0.022); // inserciones del LCA
const A0 = V(0.161, -0.381, 0.102), B0 = V(-0.354, 0.396, -0.068);    // salida de los túneles
const AX = V(-0.03, 0.16, -0.12);                                     // eje de flexión

const U = { // uniforms compartidos
  uT: { value: new T.Matrix4() }, uP: { value: new T.Matrix4() }, uTime: { value: 0 },
  uRimC: { value: new T.Color(1, .3, .2) }, uGho: { value: 0 }, uInk: { value: 0 }, uHC: { value: new T.Color(1, .35, .1) }
};

const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

const BUMP = `
{ vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec3 r1=cross(q1,normal),r2=cross(normal,q0); float dt=dot(q0,r1);
  vec2 dh=vec2(dFdx(hgt),dFdy(hgt))*BUMPK; vec3 g=sign(dt)*(dh.x*r1+dh.y*r2); normal=normalize(abs(dt)*normal-g); }`;

const COL = [
/* 0 hueso */ `
 float a1=n3(P*3.5),a2=n3(P*12.),a3=n3(P*120.),a4=n3(vec3(P.x*34.,P.y*7.,P.z*34.));
 col=mix(vec3(.84,.73,.55),vec3(.60,.43,.26),a1*.5+a2*.22+a4*.22);
 float cm=smoothstep(.35,.75,sf); float pore=smoothstep(.55,.85,a3)*smoothstep(.35,.7,a2)*(1.-cm);
 col*=1.-pore*.17; col=mix(col,mix(vec3(.80,.86,.88),vec3(.66,.75,.79),a2),cm);
 hgt=(a2*.30+a4*.30)*(1.-cm*.9)*(1.-uGho);`,
/* 1 músculo */ `
 float a1=n3(P*4.),s1=n3(vec3(P.x*34.,P.y*1.5,P.z*34.)),s2=n3(vec3(P.x*95.,P.y*3.,P.z*95.));
 vec3 mm=mix(vec3(.26,.018,.022),vec3(.56,.066,.055),s1*.75+a1*.35); mm=mix(mm,vec3(.74,.30,.24),smoothstep(.70,.95,s2)*.4);
 vec3 tt=mix(vec3(.82,.72,.58),vec3(.62,.49,.37),s1);
 col=mix(mm,tt,smoothstep(.3,.7,sf+(s1-.5)*.4)); hgt=s1*.6+s2*.35;`,
/* 2 ligamento */ `
 float s1=n3(vec3(P.x*60.,P.y*4.,P.z*60.)),s2=n3(vec3(P.x*130.,P.y*7.,P.z*130.));
 col=mix(vec3(.80,.72,.60),vec3(.58,.45,.35),s1*.7+s2*.2); hgt=s1*.5+s2*.4;`,
/* 3 menisco */ `
 float a2=n3(P*14.),s1=n3(vec3(length(P.xz-vec2(-.17,-.02))*70.,P.y*50.,1.));
 col=mix(vec3(.80,.80,.75),vec3(.62,.64,.62),a2*.5+s1*.4); hgt=s1*.35+a2*.2;`
];

function flesh(kind, o = {}) {
  const u = Object.assign({ uX: { value: 0 }, uXd: { value: V() }, uC: { value: V() }, uDis: { value: 0 }, uHL: { value: 0 },
    uTa: { value: new T.Vector4(0, 0, 0, 0) }, uTb: { value: new T.Vector4(0, 1, 0, -9) }, uCk: { value: 0 } }, U);
  const m = new T.MeshPhysicalMaterial(Object.assign([
    { roughness: .58, envMapIntensity: .75 },
    { roughness: .44, clearcoat: .45, clearcoatRoughness: .38, envMapIntensity: .8 },
    { roughness: .36, clearcoat: .35, clearcoatRoughness: .3, envMapIntensity: .9 },
    { roughness: .26, clearcoat: .7, clearcoatRoughness: .22, envMapIntensity: 1 }][kind], o.mat || {}));
  m.defines = Object.assign(m.defines || {}, { KIND: kind, BUMPK: ['.020', '.016', '.012', '.008'][kind] });
  if (o.tun) m.defines.TUN = 1;
  if (o.strip) m.defines.STRIP = 1;
  if (kind === 0 && !o.solid) { m.transparent = true; m.defines.GHO = 1; }
  m.userData.u = u;
  m.customProgramCacheKey = () => 'f' + kind + (o.tun ? 't' : '') + (o.strip ? 's' : '') + (o.solid ? 'o' : '') + (o.inst ? 'i' : '');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aA; uniform mat4 uT,uP; uniform vec3 uXd,uC; uniform float uX; varying vec4 vA; varying vec3 vR;`)
      .replace('#include <beginnormal_vertex>', `mat4 MM=mat4(1.)*(1.-aA.z-aA.w)+uT*aA.z+uP*aA.w;
float xa=uX*(uXd.x*1.6+.5); mat3 XR=mat3(cos(xa),0.,-sin(xa),0.,1.,0.,sin(xa),0.,cos(xa)); vec3 objectNormal=XR*(mat3(MM)*normal);`)
      .replace('#include <begin_vertex>', `vA=aA; vR=position; vec3 transformed=(MM*vec4(position,1.)).xyz;
if(uX>0.) transformed=XR*(transformed-uC)+uC+uXd*uX*6.;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uDis,uHL,uGho,uTime,uCk,uInk; uniform vec3 uRimC,uHC; uniform vec4 uTa,uTb; varying vec4 vA; varying vec3 vR;` + NOISE)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
float edg=0.; if(uDis>0.){ float dn=.04+.92*(n3(vR*2.2)*.62+n3(vR*8.)*.38); if(dn<uDis) discard; edg=1.-smoothstep(0.,.06,dn-uDis);}
#ifdef TUN
{ vec3 w=vR-uTa.xyz; float s=dot(w,uTb.xyz); if(s>-.3&&s<uTb.w&&length(w-uTb.xyz*s)<uTa.w) discard; }
#endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float ao=vA.x,sf=vA.y,hgt=0.; vec3 P=vR,col; ${COL[kind]}
#if KIND==3
 if(uCk>0.){ float c=(P.x<.19?9.:abs(P.z-(-.15+.05*sin(P.x*34.)+.04*n3(P*40.)))); if(c<.050*uCk) discard; float k=(1.-smoothstep(.054*uCk,.085*uCk,c)); col=mix(col,vec3(.16,.0,.01),k); col=mix(col,vec3(.42,.015,.02),(1.-smoothstep(.05,.05+.09*uCk,c))*.9); hgt-=k; }
#endif
col*=mix(vec3(.20,.055,.05),vec3(1.),pow(ao,1.25)); diffuseColor.rgb*=col;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + BUMP)
      .replace('#include <opaque_fragment>', `
float ndv=saturate(dot(normal,normalize(vViewPosition))),fr=pow(1.-ndv,3.);
outgoingLight+=uRimC*fr*(.35+.65*ao)*(1.-uInk); outgoingLight*=1.-uInk*.72*pow(1.-ndv,1.5);
#ifdef GHO
 outgoingLight=mix(outgoingLight,vec3(.30,.105,.075)*(.35+ndv),uInk*uGho*.8);
#endif
float hl=uHL;
#ifdef STRIP
 { float mid=1.-smoothstep(.042,.054,abs(vR.x+.10-max(vR.y-.3,0.)*.12)); float yp=uHL<1.5?smoothstep(-.66,-.60,vR.y)*(1.-smoothstep(-.10,-.05,vR.y)):smoothstep(.26,.31,vR.y)*(1.-smoothstep(1.1,1.25,vR.y)); hl=mid*yp*min(uHL,1.)*step(.05,vR.z); }
#endif
#if KIND==3
 if(uCk>0.) { float c=(vR.x<.19?9.:abs(vR.z-(-.15+.05*sin(vR.x*34.)+.04*n3(vR*40.)))); hl*=smoothstep(.02,.02+.17*uCk,c); }
#endif
if(hl>0.) outgoingLight=mix(outgoingLight,outgoingLight*.45+uHC*(.30+.75*fr+.28*pow(.5+.5*sin(vR.y*7.-uTime*5.),3.)),hl);
outgoingLight+=edg*vec3(1.5,.62,.30);
#ifdef GHO
 diffuseColor.a*=mix(1.,.05+.80*pow(1.-ndv,1.9),uGho);
#endif
#include <opaque_fragment>`);
    if (o.patch) o.patch(s);
  };
  return m;
}

/* ---------- geometría ---------- */
function decode() {
  const bin = atob(GEO.b.join('')), n = bin.length, b = new Uint8Array(n);
  for (let i = 0; i < n; i++) b[i] = bin.charCodeAt(i);
  GEO.b = null; const out = {};
  for (const m of GEO.meta) {
    const q = new Uint16Array(b.buffer, m.p, m.v * 3), p = new Float32Array(m.v * 3);
    for (let i = 0; i < p.length; i++) { const k = i % 3; p[i] = m.mn[k] + q[i] / 65535 * (m.mx[k] - m.mn[k]); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('aA', new T.BufferAttribute(new Uint8Array(b.buffer, m.a, m.v * 4), 4, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(b.buffer.slice(m.i, m.i + m.t * 2)), 1));
    g.computeVertexNormals(); g.computeBoundingBox();
    out[m.n] = g;
  }
  return out;
}

const KIND = { femur: 0, tibia: 0, fibula: 0, patella: 0, foot: 0, meniL: 3, meniM: 3, pcl: 2, mcl: 2, lcl: 2, roots: 2 };
const DELAY = { quad: 0, sart: 0, vl: .05, vm: .05, gastro: .04, grac: .08, st: .16, bf: .16, sm: .2, vi: .24, add: .24, popl: .3, calf: .3, shin: .22 };
const HAM = { st: 1, sm: 1, bf: 1, grac: .0 }, QUA = { quad: 1, vl: 1, vm: 1, vi: 1 };

let R, scene, cam, root, G = {}, fib, graft, blkA, blkB, drill, tubT, tubF, screw, button, burst, swarm, S2, cam2, kn, lights = {}, W = 1, H = 1, dpr = 1;

function envMap() {
  const s = new T.Scene(), B = (w, h, x, y, z, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new T.Color(.05, .045, .05);
  B(9, 5, -5, 7, 4, 0xfff1de, 7); B(3, 10, 8, 1, 2, 0xffd9c4, 3.2); B(2.2, 11, -8, 0, -3, 0xcfe6ff, 5); B(12, 3, 0, -7, 2, 0x5a1a14, 1.2); B(6, 2, 3, 6, -6, 0xffffff, 4);
  const p = new T.PMREMGenerator(R), t = p.fromScene(s, .035).texture; p.dispose(); return t;
}

/* ---------- las fibras del LCA ---------- */
function makeFibers(N) {
  const S = 14, D = 5, pos = [], a1 = [], a2 = [], a3 = [], idx = []; let b = 0;
  const disk = i => { const r = Math.sqrt((i + .5) / N), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a)]; };
  for (let i = 0; i < N; i++) {
    const [x, y] = disk(i), rn = Math.random(), tb = .3 + .4 * Math.random(), r2 = Math.random();
    for (let h = 0; h < 2; h++) {
      for (let s = 0; s <= S; s++) for (let d = 0; d < D; d++) {
        pos.push(h, s / S, d / D * 6.2832); a1.push(x, y, tb, 0); a2.push(rn, r2, Math.random()); a3.push(0);
      }
      for (let s = 0; s < S; s++) for (let d = 0; d < D; d++) { const p = b + s * D + d, q = b + s * D + (d + 1) % D; idx.push(p, q, p + D, q, q + D, p + D); }
      b += (S + 1) * D;
    }
    // el azar tiene que ser igual en toda la fibra
    const k = a2.length / 3, n = 2 * (S + 1) * D, c = a2[(k - n) * 3 + 2]; for (let j = k - n; j < k; j++) a2[j * 3 + 2] = c;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(pos.length), 3));
  g.setAttribute('aO', new T.Float32BufferAttribute(a1, 4)); g.setAttribute('aQ', new T.Float32BufferAttribute(a2, 3)); g.setIndex(idx);
  const u = { uF: { value: F0.clone() }, uTi: { value: T0.clone() }, uTen: { value: .3 }, uBrk: { value: 0 }, uRec: { value: 0 }, uTime: U.uTime, uOn: { value: 1 }, uGl: { value: 0 }, uRimC: U.uRimC, uRad: { value: 1 } };
  const m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .34, clearcoat: .5, clearcoatRoughness: .25, envMapIntensity: 1, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aO; attribute vec3 aQ; uniform vec3 uF,uTi; uniform float uTen,uBrk,uRec,uTime,uOn,uRad; varying float vS,vBk; varying vec3 vQ;
float gB;
vec3 Cc(float s){ float hf=position.x,tb=aO.z; float t=hf<.5?s*tb:1.-s*(1.-tb);
 float len=length(uF-uTi); vec3 ax=(uF-uTi)/len; vec3 sd=normalize(cross(ax,vec3(0.,0.,1.))),fw=cross(sd,ax);
 float tw=(t-.5)*1.5; vec2 o=mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*aO.xy;
 float w=mix(1.,.60-.10*uTen,sin(3.14159*t)); vec2 fp=mix(vec2(.052,.078),vec2(.080,.046),t)*w*uRad;
 float cr=(1.-uTen)*.0042*sin(3.14159*t);
 vec3 p=mix(uTi,uF,t)+sd*(o.x*fp.x+cr*sin(t*46.+aQ.y*6.28))+fw*(o.y*fp.y+cr*cos(t*41.+aQ.z*6.28));
 if(gB>0.){ float k=s*s; float r=gB*uRec; vec3 rd=normalize(vec3(sin(aQ.y*31.),cos(aQ.z*47.)*.6,sin(aQ.x*53.+1.)));
  vec3 base=hf<.5?uTi:uF; p=mix(p,base+(p-base)*.62,r*s);
  p+=rd*(.12+.10*aQ.z)*k*r; p+=vec3(0.,-.07,0.)*k*r*(hf<.5?.2:1.);
  p+=.018*k*r*vec3(sin(uTime*2.2+aQ.y*20.+s*5.),cos(uTime*1.7+aQ.z*20.),sin(uTime*1.9+aQ.x*17.)); }
 return p; }`)
      .replace('#include <beginnormal_vertex>', `gB=smoothstep(aQ.x*.97,aQ.x*.97+.02,uBrk); vBk=gB; vS=position.y; vQ=aQ;
vec3 c0=Cc(position.y),tg=normalize(Cc(position.y+.03)-Cc(position.y-.03)); vec3 e1=normalize(cross(tg,vec3(.31,.22,.92))),e2=cross(tg,e1);
vec3 nn=e1*cos(position.z)+e2*sin(position.z); vec3 objectNormal=nn;`)
      .replace('#include <begin_vertex>', `float rr=.0056*(1.-.22*uTen)*(1.-gB*smoothstep(.55,1.,position.y)*.75)*uOn; vec3 transformed=c0+nn*rr;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uTen,uGl; uniform vec3 uRimC; varying float vS,vBk; varying vec3 vQ;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 c=mix(vec3(.88,.78,.64),vec3(.66,.40,.30),vQ.y*.75); c=mix(c,vec3(1.,.93,.84),uTen*.55);
c=mix(c,vec3(.55,.02,.03),vBk*smoothstep(.25,1.,vS)*(.45+.55*vQ.z)); diffuseColor.rgb*=c;`)
      .replace('#include <opaque_fragment>', `float fr=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),2.5);
outgoingLight+=uRimC*fr*.5+vec3(1.,.42,.16)*uGl*(.10+.9*fr)*(1.-vBk);
#include <opaque_fragment>`);
  };
  const me = new T.Mesh(g, m); me.frustumCulled = false; me.userData.u = u; return me;
}

/* ---------- injertos: 4 hebras que se vuelven cinta o trenza ---------- */
const NP = 32;
function makeGraft() {
  const S = 88, D = 12, pos = [], idx = []; let b = 0; const st = [];
  for (let k = 0; k < 4; k++) {
    for (let s = 0; s <= S; s++) for (let d = 0; d < D; d++) { pos.push(k, s / S, d / D * 6.28319); }
    for (let s = 0; s < S; s++) for (let d = 0; d < D; d++) { const p = b + s * D + d, q = b + s * D + (d + 1) % D; idx.push(p, q, p + D, q, q + D, p + D); }
    b += (S + 1) * D;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx);
  const u = { uPt: { value: Array.from({ length: NP }, () => V()) }, uRef: { value: V(0, 0, 1) }, uTy: { value: new T.Vector4(1, 0, 0, 0) }, uSc: { value: 1 }, uTime: U.uTime, uRimC: U.uRimC, uLg: { value: 0 } };
  const m = new T.MeshPhysicalMaterial({ roughness: .36, clearcoat: .55, clearcoatRoughness: .25, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform vec3 uPt[${NP}],uRef; uniform vec4 uTy; uniform float uSc; varying vec3 vG;
vec3 pt(float t){ float f=clamp(t,0.,1.)*${NP - 1}.; int i=int(min(floor(f),${NP - 2}.)); return mix(uPt[i],uPt[i+1],f-float(i)); }`)
      .replace('#include <beginnormal_vertex>', `float t=position.y,k=position.x,an=position.z; vG=vec3(t,k,an);
vec3 c0=pt(t),tg=normalize(pt(t+.04)-pt(t-.04)); vec3 e1=normalize(cross(tg,uRef)),e2=cross(e1,tg);
float rp=uTy.y,W=.050*uSc,Hh=(.022*(uTy.x+uTy.w)+.036*uTy.z)*uSc+.0001;
vec2 oR=vec2((k-1.5)*.5*W,0.),eR=vec2(W*.34,Hh);
float ta=k*1.5708+t*9.; float rr=.0215*uSc; vec2 oH=vec2(cos(ta),sin(ta))*rr*1.02,eH=vec2(rr);
vec2 o=mix(oR,oH,rp),e=mix(eR,eH,rp); float tp=mix(1.,.55,rp*(1.-smoothstep(0.,.10,min(t,1.-t)))); o*=tp;
float endc=smoothstep(0.,.012,min(t,1.-t)); e*=endc;
vec2 cs=vec2(cos(an),sin(an)); vec3 objectNormal=normalize(e1*cs.x/max(e.x,1e-4)+e2*cs.y/max(e.y,1e-4));`)
      .replace('#include <begin_vertex>', `vec3 transformed=c0+e1*(o.x+e.x*cs.x)+e2*(o.y+e.y*cs.y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform vec4 uTy; uniform vec3 uRimC; uniform float uLg; varying vec3 vG;` + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
float f1=n3(vec3(vG.z*9.+vG.y*13.,vG.x*7.,vG.y*3.)),f2=n3(vec3(vG.z*24.+vG.y*31.,vG.x*18.,2.)); float hgt=f1*.6+f2*.4;
vec3 c=mix(vec3(.88,.80,.67),vec3(.62,.46,.33),f1*.6+f2*.25); c=mix(c,vec3(.66,.76,.84)*(.75+.35*f1),uTy.w*.75);
c=mix(c,vec3(.60,.10,.09),uLg*(.35+.5*f1));
float ed=min(vG.x,1.-vG.x); float su=uTy.y*(1.-smoothstep(.15,.155,ed))*step(.52,fract(vG.x*62.+vG.z/6.2832)); c=mix(c,vec3(.03,.10,.42),su); hgt+=su*2.;
diffuseColor.rgb*=c;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + BUMP.replace('BUMPK', '.010'))
      .replace('#include <opaque_fragment>', `outgoingLight+=uRimC*pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),3.)*.8;
#include <opaque_fragment>`);
  };
  const me = new T.Mesh(g, m); me.frustumCulled = false; me.userData.u = u; return me;
}

function revolve(L, nr, nl, fr) { // superficie r(a,y)
  const p = [], ix = []; for (let j = 0; j <= nl; j++) for (let i = 0; i < nr; i++) { const a = i / nr * 6.28319, y = j / nl; const r = fr(a, y); p.push(Math.cos(a) * r, y * L, Math.sin(a) * r); }
  for (let j = 0; j < nl; j++) for (let i = 0; i < nr; i++) { const q = j * nr + i, s = j * nr + (i + 1) % nr; ix.push(q, q + nr, s, s, q + nr, s + nr); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const RT = .05; // radio del túnel (10 mm de diámetro)

function chunk(w, h, d) { // taco de hueso
  const g = new T.BoxGeometry(w, h, d, 14, 24, 12), p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = V(v.x / w * 2, v.y / h * 2, v.z / d * 2), n = Math.pow(Math.abs(q.x) ** 6 + Math.abs(q.y) ** 6 + Math.abs(q.z) ** 6, 1 / 6), m = Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)); v.multiplyScalar(m / n * (1 + .03 * Math.sin(v.y * 90 + v.x * 60) + .03 * Math.sin(v.z * 110))); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const a = new Uint8Array(p.count * 4); for (let i = 0; i < p.count; i++) a[i * 4] = 255; g.setAttribute('aA', new T.BufferAttribute(a, 4, true)); return g;
}

/* ---------- partículas ---------- */
function makeBurst() {
  const N = small ? 1600 : 3600, v = new Float32Array(N * 3), r = new Float32Array(N * 3), p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * 6.283, z = Math.random() * 2 - 1, s = Math.sqrt(1 - z * z), k = .25 + Math.pow(Math.random(), 2.2) * 2.6;
    v[i * 3] = Math.cos(a) * s * k; v[i * 3 + 1] = z * k * .9 + .15; v[i * 3 + 2] = Math.sin(a) * s * k;
    const t = Math.random(), q = T0.clone().lerp(F0, t); p[i * 3] = q.x + (Math.random() - .5) * .07; p[i * 3 + 1] = q.y; p[i * 3 + 2] = q.z + (Math.random() - .5) * .07;
    r[i * 3] = Math.random(); r[i * 3 + 1] = Math.random(); r[i * 3 + 2] = Math.random();
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aV', new T.BufferAttribute(v, 3)); g.setAttribute('aQ', new T.BufferAttribute(r, 3));
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uB: { value: -1 }, uPx: { value: 1 } },
    vertexShader: `attribute vec3 aV,aQ; uniform float uB,uPx; varying float vA; varying vec3 vQ; void main(){ float t=max(uB,0.); vec3 p=position+aV*(1.-exp(-2.6*t))*.9+vec3(0.,-.32*t*t,0.);
 vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vA=(1.-smoothstep(1.1+aQ.x,2.2+aQ.x*1.4,t))*step(0.,uB); vQ=aQ; gl_PointSize=uPx*(.0022+.012*pow(aQ.y,6.))*(1.+aQ.z)/-mv.z; }`,
    fragmentShader: `varying float vA; varying vec3 vQ; void main(){ vec2 c=gl_PointCoord-.5; float d=length(c); if(d>.5||vA<=0.) discard; vec3 k=vQ.x<.62?mix(vec3(.62,.0,.05),vec3(.95,.09,.12),vQ.z):vec3(1.,.93,.84); k+=.45*smoothstep(.28,.0,length(c+vec2(.13,.15))); gl_FragColor=vec4(k,vA); }`
  });
  const o = new T.Points(g, m); o.frustumCulled = false; o.visible = false;
  const L = small ? 700 : 1700, lp = new Float32Array(L * 6), lv = new Float32Array(L * 6), le = new Float32Array(L * 2), lq = new Float32Array(L * 6);
  for (let i = 0; i < L; i++) { const j = Math.random() * N | 0, w = Math.random(), h = Math.random(); for (let e = 0; e < 2; e++) { const k = (i * 2 + e) * 3; for (let c = 0; c < 3; c++) { lp[k + c] = p[j * 3 + c]; lv[k + c] = v[j * 3 + c] * 1.15; } le[i * 2 + e] = e; lq[k] = w; lq[k + 1] = h; lq[k + 2] = r[j * 3]; } }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lp, 3)); lg.setAttribute('aV', new T.BufferAttribute(lv, 3)); lg.setAttribute('aE', new T.BufferAttribute(le, 1)); lg.setAttribute('aQ', new T.BufferAttribute(lq, 3));
  const lm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uB: m.uniforms.uB }, vertexShader: `attribute vec3 aV,aQ; attribute float aE; uniform float uB; varying float vA; varying vec3 vQ; void main(){ float t=max(uB,0.); vec3 d=normalize(aV+.0001); vec3 w=normalize(vec3(sin(aQ.x*40.+t*3.),cos(aQ.y*40.+t*2.),sin(aQ.z*30.)));
 vec3 p=position+aV*(1.-exp(-2.6*t))*.9+vec3(0.,-.22*t*t,0.)+mix(d,w,smoothstep(0.,.9,t))*aE*(.03+.11*aQ.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); vA=(1.-smoothstep(1.2,2.6+aQ.x,t))*step(0.,uB); vQ=aQ; }`,
    fragmentShader: `varying float vA; varying vec3 vQ; void main(){ if(vA<=0.) discard; gl_FragColor=vec4(vQ.x<.55?vec3(1.,.94,.86):vec3(.40,.0,.03),vA*.95); }` });
  const l = new T.LineSegments(lg, lm); l.frustumCulled = false; o.add(l); return o;
}
function makeSwarm(geos) {
  const N = small ? 14000 : 34000, p = new Float32Array(N * 3), r = new Float32Array(N * 4), src = ['femur', 'tibia', 'tibia', 'femur', 'fibula', 'patella', 'foot', 'meniL', 'meniM', 'mcl', 'lcl', 'pcl'];
  for (let i = 0; i < N; i++) { const a = geos[src[i % src.length]].attributes.position, k = Math.random() * a.count | 0; p[i * 3] = a.getX(k); p[i * 3 + 1] = a.getY(k); p[i * 3 + 2] = a.getZ(k); for (let j = 0; j < 4; j++) r[i * 4 + j] = Math.random(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aQ', new T.BufferAttribute(r, 4));
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uFo: { value: 0 }, uVi: { value: 0 }, uTime: U.uTime, uPx: { value: 1 }, uCo: { value: new T.Color(1, .94, .84) } },
    vertexShader: `attribute vec4 aQ; uniform float uFo,uTime,uPx; varying float vK; void main(){ float d=clamp((uFo-aQ.w*.45)/.55,0.,1.); d=1.-pow(1.-d,3.); float a=aQ.x*6.283+(1.-d)*(2.5+aQ.y*3.)+uTime*.12*(1.-d); float ra=(1.6+aQ.y*6.5);
 vec3 far=vec3(cos(a)*ra,(aQ.z-.5)*11.,sin(a)*ra); vec3 p=mix(far,position,d); p+=sin(vec3(1.7,2.3,1.9)*uTime+aQ.xyz*40.)*.03*(1.-d*.8); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vK=d; gl_PointSize=uPx*mix(.030,.013,d)*(.6+aQ.y)/-mv.z; }`,
    fragmentShader: `uniform float uVi; uniform vec3 uCo; varying float vK; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(uCo,uVi*(1.-smoothstep(.2,.5,d))*mix(.55,.95,vK)); }`
  });
  const o = new T.Points(g, m); o.frustumCulled = false; return o;
}

/* ---------- 100 rodillas ---------- */
function makeHundred(geo) {
  S2 = new T.Scene(); cam2 = new T.PerspectiveCamera(24, 1, .1, 200); S2.environment = scene.environment;
  const on = new Float32Array(100), g = geo.clone(); g.setAttribute('aOn', new T.InstancedBufferAttribute(on, 1));
  const u2 = { uTime: U.uTime };
  const m = flesh(0, { solid: true, inst: true, patch: s => {
    s.uniforms.uTime = u2.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aOn; varying float vOn;')
      .replace('MM*vec4(position,1.)', 'mat4(1.)*vec4(position,1.)').replace('mat3(MM)*normal', 'normal').replace('vA=aA;', 'vA=aA; vOn=aOn;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOn;')
      .replace('outgoingLight+=uRimC*fr*(.35+.65*ao)*(1.-uInk);', 'outgoingLight=mix(vec3(.30,.075,.012)*(.35+.65*ao)*(.55+1.1*fr),outgoingLight*1.12+vec3(.25,.12,.05)*fr,vOn);');
  } });
  kn = new T.InstancedMesh(g, m, 100); kn.frustumCulled = false; S2.add(kn);
  const k = new T.DirectionalLight(0xfff2e0, 2.6); k.position.set(-4, 8, 5); S2.add(k, new T.HemisphereLight(0xffe0c0, 0x6a2a08, .9));
  kn.userData = { on, goal: new Float32Array(100), delay: new Float32Array(100), order: Array.from({ length: 100 }, (_, i) => i), t: 0 };
  // orden fijo pero desparramado, para que se lea como personas y no como barra
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const o = kn.userData.order; for (let i = 99; i > 0; i--) { const j = rnd() * (i + 1) | 0;[o[i], o[j]] = [o[j], o[i]]; }
}
function setHundred(n, instant) {
  const d = kn.userData; d.t = 0; d.order.forEach((id, i) => { d.goal[id] = i < n ? 1 : 0; d.delay[id] = (Math.abs(id % 10 - 4.5) + Math.abs((id / 10 | 0) - 4.5)) * .055; }); if (instant) d.on.set(d.goal);
}

/* ---------- arranque ---------- */
function init(canvas) {
  R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.06; R.autoClear = false; R.setClearColor(0, 0);
  scene = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, .05, 80); root = new T.Group(); scene.add(root); scene.environment = envMap();
  const geos = decode();
  for (const n in geos) {
    if (n === 'mini') continue;
    const k = KIND[n] ?? 1, mat = flesh(k, { tun: n === 'femur' || n === 'tibia', strip: n === 'quad' }), me = new T.Mesh(geos[n], mat), u = mat.userData.u;
    me.frustumCulled = false; const c = geos[n].boundingBox.getCenter(V()); u.uC.value.copy(c);
    if (k === 1) { const d = V(c.x + .1, 0, c.z).normalize(); d.y = (Math.sin(c.x * 40 + c.z * 17)) * .22; u.uXd.value.copy(d); }
    root.add(me); G[n] = { me, u, k, n };
    if (k === 0) { // profundidad previa para que el hueso translúcido se vea limpio
      const pre = new T.Mesh(geos[n], mat.clone()); pre.material.onBeforeCompile = mat.onBeforeCompile; pre.material.customProgramCacheKey = mat.customProgramCacheKey; pre.material.defines = mat.defines; pre.material.colorWrite = false; pre.frustumCulled = false; pre.renderOrder = 2; me.renderOrder = 3; root.add(pre); G[n].pre = pre;
    }
  }
  fib = makeFibers(small ? 110 : 190); root.add(fib);
  graft = makeGraft(); root.add(graft);
  const bm = () => flesh(0, { solid: true });
  blkA = new T.Mesh(chunk(.10, .22, .085), bm()); blkB = new T.Mesh(chunk(.10, .22, .085), bm()); root.add(blkA, blkB);
  const steel = new T.MeshStandardMaterial({ color: 0xc9d0d6, metalness: 1, roughness: .22, envMapIntensity: 1.5 }), tita = new T.MeshStandardMaterial({ color: 0x9fb4c8, metalness: 1, roughness: .28, envMapIntensity: 1.5 });
  drill = new T.Mesh(revolve(2.6, 40, 260, (a, y) => { const tip = ss(y, 0, .02), fl = ss(y, .62, .60); const w = Math.abs(Math.cos(a - y * 62)); return RT * .97 * tip * mix(.62, mix(.60, 1, Math.pow(w, .55)), fl); }), steel); drill.frustumCulled = false; root.add(drill);
  screw = new T.Mesh(revolve(.26, 36, 200, (a, y) => { const th = ((y * 7 - a / 6.28319) % 1 + 1) % 1; return .043 * ss(y, 0, .18) * (.74 + .26 * (1 - Math.abs(th * 2 - 1))) * (y > .995 ? .2 : 1); }), tita); screw.frustumCulled = false; root.add(screw);
  button = new T.Mesh(new T.CapsuleGeometry(.018, .09, 6, 16), tita); button.scale.set(1, 1, .45); root.add(button);
  const tm = new T.MeshStandardMaterial({ color: 0xb06a4a, roughness: .9, side: T.DoubleSide });
  tubT = new T.Mesh(new T.CylinderGeometry(RT, RT, 1, 36, 1, true), tm); tubF = new T.Mesh(tubT.geometry, tm); root.add(tubT, tubF);
  burst = makeBurst(); root.add(burst); swarm = makeSwarm(geos); root.add(swarm);
  lights.key = new T.DirectionalLight(0xfff0dc, 2.9); lights.rim = new T.DirectionalLight(0xffc2a8, 2.6); lights.fill = new T.DirectionalLight(0xbcd8ff, .55); lights.hem = new T.HemisphereLight(0xffffff, 0x401010, .55);
  scene.add(lights.key, lights.rim, lights.fill, lights.hem, lights.key.target);
  makeHundred(geos.mini);
  size();
}
function size(q) {
  W = R.domElement.clientWidth || innerWidth; H = R.domElement.clientHeight || innerHeight; dpr = Math.min(devicePixelRatio || 1, q || (small ? 1.6 : 1.75));
  R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; cam2.aspect = W / H; cam2.updateProjectionMatrix();
  const px = H * dpr / (2 * Math.tan(13 * Math.PI / 180)); burst.material.uniforms.uPx.value = px; swarm.material.uniforms.uPx.value = px;
}

/* ---------- pose y estado ---------- */
const m1 = new T.Matrix4(), m2 = new T.Matrix4(), eu = new T.Euler(), qd = new T.Quaternion(), Y = V(0, 1, 0), d1 = V(), d2 = V(), rt = V(), up = V(), fw = V();
const rad = Math.PI / 180;
function pose(S, drw) {
  eu.set(S.flex * rad, S.rot * rad, -S.val * rad, 'ZYX'); m1.makeRotationFromEuler(eu); m2.makeTranslation(AX.x, AX.y, AX.z + drw - S.flex * .0004);
  U.uT.value.copy(m2).multiply(m1).multiply(m2.makeTranslation(-AX.x, -AX.y, -AX.z));
  eu.set(S.flex * .6 * rad, 0, -S.val * .4 * rad, 'ZYX'); m1.makeRotationFromEuler(eu); m2.makeTranslation(AX.x, AX.y, AX.z);
  U.uP.value.copy(m2).multiply(m1).multiply(m2.makeTranslation(-AX.x, -AX.y, -AX.z));
  root.rotation.set(-S.flex * S.tilt * rad, 0, 0);
}
function along(me, tip, dir, spin, roll) { me.position.copy(tip); qd.setFromUnitVectors(Y, dir); me.quaternion.copy(qd); if (spin) me.rotateY(spin); }
const pts = Array.from({ length: 7 }, () => V()), crv = new T.CatmullRomCurve3(pts, false, 'centripetal', .5), tmp = V(), c0 = V();

function apply(S, dt, t) {
  pose(S, S.drw);
  const M = U.uT.value, uf = fib.userData.u;
  // músculos
  for (const n in G) {
    const g = G[n], u = g.u;
    if (g.k === 1) {
      const e = ss(S.exp, DELAY[n], DELAY[n] + .62), shown = Math.max(S.mus * (1 - ss(e, .45, 1)), (HAM[n] || 0) * S.ham, (QUA[n] || 0) * S.qua, (n === 'grac' || n === 'st') ? S.hH : 0, n === 'quad' ? Math.max(S.hP, S.hQ) : 0);
      u.uX.value = S.mus > .01 && shown > Math.max((HAM[n] || 0) * S.ham, (QUA[n] || 0) * S.qua) ? e * e : 0; u.uDis.value = shown > .995 ? 0 : 1 - shown * .999; g.me.visible = shown > .015;
      u.uHL.value = n === 'quad' ? (S.hQ > S.hP ? (S.hQ > .02 ? 1 + S.hQ : 0) : S.hP) : (n === 'grac' || n === 'st') ? Math.max(S.hH * .85, (HAM[n] || 0) * S.ham * S.pul) : (HAM[n] || 0) * S.ham * S.pul;
    } else if (g.k === 0) { const v = S.bone * (n === 'foot' || n === 'fibula' ? S.foot : 1); u.uDis.value = v > .995 ? 0 : 1 - v * .999; g.me.visible = v > .015; g.pre.visible = g.me.visible; }
    else if (g.k === 2) { const v = S.lig; u.uDis.value = v > .995 ? 0 : 1 - v * .999; g.me.visible = v > .015; }
    else { u.uDis.value = S.men > .995 ? 0 : 1 - S.men * .999; g.me.visible = S.men > .015; u.uHL.value = S.hM * .55; g.me.position.set((n === 'meniL' ? -1 : 1) * S.mout * .28, S.mout * -.05, S.mout * .15); u.uCk.value = n === 'meniM' ? S.crk : 0; }
  }
  U.uGho.value = S.ghost; U.uInk.value = S.ink || 0;
  // fibras
  uf.uTi.value.copy(T0).applyMatrix4(M); uf.uTen.value = S.ten; uf.uBrk.value = S.brk; uf.uRec.value = S.rec; uf.uOn.value = S.acl; uf.uGl.value = S.glo; uf.uRad.value = S.arad; fib.visible = S.acl > .02;
  // túneles y broca
  const ut = G.tibia.u, un = G.femur.u; d1.copy(T0).sub(A0); const lT = d1.length(); d1.divideScalar(lT); d2.copy(F0).sub(B0); const lF = d2.length(); d2.divideScalar(lF);
  const pT = ss(S.drT, .3, .62), pF = ss(S.drF, .3, .62), tv = S.tun;
  ut.uTa.value.set(A0.x, A0.y, A0.z, RT * (tv > .01 ? 1 : 0)); ut.uTb.value.set(d1.x, d1.y, d1.z, pT > 0 ? pT * (lT + .06) - .02 : -9);
  un.uTa.value.set(B0.x, B0.y, B0.z, RT * (tv > .01 ? 1 : 0)); un.uTb.value.set(d2.x, d2.y, d2.z, pF > 0 ? pF * (lF + .06) - .02 : -9);
  tubT.visible = pT > .01 && tv > .01; tubF.visible = pF > .01 && tv > .01;
  if (tubT.visible) { tubT.matrixAutoUpdate = false; tmp.copy(A0).addScaledVector(d1, lT * pT / 2); along(tubT, tmp, d1); tubT.scale.set(1, lT * pT, 1); tubT.updateMatrix(); tubT.matrix.premultiply(M); }
  if (tubF.visible) { tmp.copy(B0).addScaledVector(d2, lF * pF / 2); along(tubF, tmp, d2); tubF.scale.set(1, lF * pF, 1); }
  const dT = S.drT > .01 && S.drT < .99, dF = S.drF > .01 && S.drF < .99; drill.visible = dT || dF;
  if (drill.visible) {
    const p = dT ? S.drT : S.drF, dir = dT ? d1 : d2, st = dT ? A0 : B0, L = dT ? lT : lF, go = p < .3 ? mix(-2.2, 0, 1 - Math.pow(1 - p / .3, 2)) : p < .62 ? ss(p, .3, .62) * (L + .05) : mix(L + .05, -2.6, ss(p, .68, 1));
    drill.matrixAutoUpdate = false; tmp.copy(st).addScaledVector(dir, go); c0.copy(dir).negate(); along(drill, tmp, c0, t * 26); drill.updateMatrix(); if (dT) drill.matrix.premultiply(M);
  }
  // injerto
  graft.visible = S.gra > .02; blkA.visible = blkB.visible = false; screw.visible = button.visible = false;
  if (graft.visible) {
    const gu = graft.userData.u, tA = tmp.copy(A0).applyMatrix4(M), tT = uf.uTi.value; const out = c0.copy(d1).transformDirection(M).multiplyScalar(-1);
    pts[0].copy(tA).addScaledVector(out, 3.4); pts[1].copy(tA).addScaledVector(out, 1.4); pts[2].copy(tA); pts[3].copy(tT); pts[4].copy(F0); pts[5].copy(B0); pts[6].copy(B0).addScaledVector(d2, -.5); crv.updateArcLengths();
    const L = crv.getLength(), Lg = 1.12, s1 = L - .52 - Lg + .02, s0 = .2, off = mix(s0, s1, S.gpas), Lx = 2.7;
    root.updateMatrixWorld(); const inv = m1.copy(root.matrixWorld).invert(), k = S.gsel, cx = d1.copy(rt).multiplyScalar(S.gx).addScaledVector(up, S.gy).addScaledVector(fw, -S.gz).add(cam.userData.t);
    for (let i = 0; i < NP; i++) {
      const u = i / (NP - 1), p = gu.uPt.value[i]; crv.getPointAt(cl((off + u * Lg) / L), p);
      if (k > 0) { const a = (u - .5) * Lx, sw = Math.sin(u * 3.1 + t * .5) * .16; d2.copy(cx).addScaledVector(up, a * .97).addScaledVector(rt, a * .24 + sw).addScaledVector(fw, Math.cos(u * 2.6 + t * .4) * .14).applyMatrix4(inv); p.lerp(d2, k); }
    }
    gu.uSc.value = mix(1, 3.6, k) * S.gra; gu.uTy.value.set(S.g0, S.g1, S.g2, S.g3); gu.uLg.value = S.lgz;
    gu.uRef.value.set(.2, .1, 1).normalize(); if (k > 0) { const a = Math.sin(t * .55) * .75; d2.copy(fw).multiplyScalar(-Math.cos(a)).addScaledVector(rt, Math.sin(a)).transformDirection(inv); gu.uRef.value.lerp(d2, k).normalize(); }
    const bv = [S.g0 + S.g3, S.g0 + S.g3 + S.g2];
    [[blkA, .07], [blkB, .93]].forEach(([b, u], j) => {
      const w = cl(bv[j]); if (w < .02) return; b.visible = true; const i = Math.min(NP - 2, u * (NP - 1) | 0), P0 = gu.uPt.value[i], P1 = gu.uPt.value[i + 1]; b.position.copy(P0).lerp(P1, .5);
      const y = d1.copy(P1).sub(P0).normalize(), x = d2.crossVectors(y, gu.uRef.value).normalize(), z = c0.crossVectors(x, y); m2.makeBasis(x, y, z); b.quaternion.setFromRotationMatrix(m2); b.scale.setScalar(gu.uSc.value * w * .98);
    });
    if (S.scr > .01 && k < .5) {
      const e = ss(S.scr, 0, .7); d1.copy(T0).sub(A0).normalize().transformDirection(M); tmp.copy(A0).applyMatrix4(M).addScaledVector(d1, mix(-1.5, .27, e)); tmp.addScaledVector(d2.crossVectors(d1, Y).normalize(), .018); screw.visible = true; c0.copy(d1).negate(); along(screw, tmp, c0, e * 40);
      const e2 = ss(S.scr, .35, .9); button.visible = e2 > .01; d2.copy(B0).sub(F0).normalize(); tmp.copy(B0).addScaledVector(d2, mix(1.2, .022, e2)); button.position.copy(tmp); d1.crossVectors(d2, Y).normalize(); qd.setFromUnitVectors(Y, mix(0, 1, e2) > .7 ? d1.lerp(d2, 0) : d2); button.quaternion.slerp(qd, .2);
    }
  }
  swarm.visible = S.pv > .01; if (swarm.visible) { swarm.material.uniforms.uFo.value = S.pf; swarm.material.uniforms.uVi.value = S.pv; }
}
function camera(S, t, mx, my, shake) {
  const por = H > W * 1.05, d = S.d * (por ? S.pd : 1), az = S.az + mx * .14 * S.wob, el = S.el - my * .08 * S.wob, tg = cam.userData.t || (cam.userData.t = V());
  tg.set(S.tx, S.ty, S.tz); cam.position.set(tg.x + Math.sin(az) * Math.cos(el) * d, tg.y + Math.sin(el) * d, tg.z + Math.cos(az) * Math.cos(el) * d);
  if (shake > 0) { cam.position.x += (Math.random() - .5) * shake * d * .05; cam.position.y += (Math.random() - .5) * shake * d * .05; }
  cam.up.set(Math.sin(S.roll) * Math.cos(az), Math.cos(S.roll), -Math.sin(S.roll) * Math.sin(az)); cam.lookAt(tg); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const ox = por ? S.pox : S.ox, oy = por ? S.poy : S.oy; cam.projectionMatrix.elements[8] -= ox; cam.projectionMatrix.elements[9] -= oy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  rt.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1); fw.setFromMatrixColumn(cam.matrixWorld, 2).negate();
  const L = lights; L.key.position.copy(tg).addScaledVector(rt, -4).addScaledVector(up, 5).addScaledVector(fw, -5); L.key.target.position.copy(tg); L.key.target.updateMatrixWorld();
  L.rim.position.copy(rt).multiplyScalar(5).addScaledVector(up, 2.5).addScaledVector(fw, 5); L.fill.position.copy(rt).multiplyScalar(5).addScaledVector(fw, -3).addScaledVector(up, -2);
}
const mI = new T.Matrix4(), pI = V(), qI = new T.Quaternion(), sI = V(), eI = new T.Euler();
function hundred(S, dt, t, mx, my) {
  const d = kn.userData; d.t += dt; const por = H > W * 1.05, col = 10, gap = 1.75;
  for (let i = 0; i < 100; i++) {
    const k = d.t > d.delay[i] ? 1 - Math.exp(-dt * 7) : 0; d.on[i] += (d.goal[i] - d.on[i]) * k; const o = d.on[i], x = (i % col - 4.5) * gap, z = ((i / col | 0) - 4.5) * gap, e = ss(S.k, i / 100 * .5, i / 100 * .5 + .5), pop = Math.sin(o * Math.PI) * .9;
    pI.set(x, o * .42 + pop + (1 - e) * -7 + Math.sin(t * 1.2 + x * .6 + z * .5) * .05, z); eI.set((1 - o) * .5, (1 - o) * .35 + .35 + Math.sin(t * .4 + i) * .08 + pop * 2.5 + (1 - e) * 3 - .25, 0); qI.setFromEuler(eI); sI.setScalar((1.2 + .42 * o) * mix(.2, 1, e)); mI.compose(pI, qI, sI); kn.setMatrixAt(i, mI);
  }
  kn.instanceMatrix.needsUpdate = true; kn.geometry.attributes.aOn.needsUpdate = true;
  const D = por ? 70 : 40, a = .12 + mx * .10, e = .62 - my * .06; cam2.position.set(Math.sin(a) * Math.cos(e) * D, Math.sin(e) * D, Math.cos(a) * Math.cos(e) * D); cam2.lookAt(0, 0, 0); cam2.updateProjectionMatrix(); cam2.projectionMatrix.elements[8] -= por ? 0 : .34; cam2.projectionMatrix.elements[9] -= por ? .40 : 0; cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert();
}

// fundido de toda la escena adentro de WebGL: multiplica lo ya dibujado
const fadeS = new T.Scene(), fadeM = new T.ShaderMaterial({ uniforms: { a: { value: 1 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy*2.,0.,1.);}', fragmentShader: 'uniform float a;void main(){gl_FragColor=vec4(a);}', transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.SrcAlphaFactor });
const fadeQ = new T.Mesh(new T.PlaneGeometry(1, 1), fadeM); fadeQ.frustumCulled = false; fadeS.add(fadeQ);
function frame(S, dt, t, mx, my, shake, split) { draw(S, dt, t, mx, my, shake, split); const a = Math.max(S.vis, S.k > .005 ? 1 : 0); if (a < .995) { fadeM.uniforms.a.value = Math.max(0, a); R.render(fadeS, cam); } }
function draw(S, dt, t, mx, my, shake, split) {
  U.uTime.value = t; R.setScissorTest(false); R.setViewport(0, 0, W, H); R.clear();
  if (S.k > .005) { hundred(S, dt, t, mx, my); R.render(S2, cam2); }
  if (S.vis < .01) return;
  camera(S, t, mx, my, shake);
  if (split && split.on > .001) {
    const x = Math.round(W * split.x); R.setScissorTest(true);
    apply(Object.assign({}, S, split.a), dt, t); R.setScissor(0, 0, x, H); R.render(scene, cam);
    apply(Object.assign({}, S, split.b), dt, t); R.setScissor(x, 0, W - x, H); R.render(scene, cam); R.setScissorTest(false);
  } else { apply(S, dt, t); R.render(scene, cam); }
}
const pv = V();
window.KNEE = {
  init, size, frame, setHundred, G, lights, U, P: { F0, T0, A0, B0 },
  burst(k) { burst.visible = k >= 0; burst.material.uniforms.uB.value = k; },
  project(p, g, out) { pv.copy(p); if (g === 'T') pv.applyMatrix4(U.uT.value); else if (g === 'P') pv.applyMatrix4(U.uP.value); pv.applyMatrix4(root.matrixWorld).project(cam); out.x = (pv.x * .5 + .5) * W; out.y = (-pv.y * .5 + .5) * H; return out; },
  get info() { return R.info.render; }, get dpr() { return dpr; }, compile() { R.compile(scene, cam); R.compile(S2, cam2); }
};
})();
