import * as THREE from 'three';
import { EffectComposer } from './lib/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './lib/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './lib/jsm/postprocessing/OutputPass.js';

/* ================= helpers ================= */
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const seg=(t,a,b)=>cl((t-a)/(b-a));
const eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const eo=x=>1-Math.pow(1-x,3);
const eob=x=>{const c1=1.5,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
const lerp=(a,b,x)=>a+(b-a)*x;
let SEED=11;const rnd=()=>(SEED=(SEED*16807)%2147483647)/2147483647;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const PH=2.122;
const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(1920,1080,false);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const composer=new EffectComposer(renderer);
const rpass=new RenderPass(new THREE.Scene(),new THREE.PerspectiveCamera());composer.addPass(rpass);
const bloom=new UnrealBloomPass(new THREE.Vector2(1920,1080),.8,.5,.25);composer.addPass(bloom);
composer.addPass(new OutputPass());
const loader=new THREE.TextureLoader();const pending=[];
function tex(url,srgb=true){const t=loader.load(url);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;pending.push(t);return t}
const IM={};['p0','p1','p2','p3','p4','p5','worker','thermal','dashboard','plan2d','twin3d','hero'].forEach(k=>IM[k]=tex('a/'+k+(['worker','thermal','plan2d','twin3d','hero'].includes(k)?'.jpg':'.png')));
function grainCanvas(w,h,base,amt=16,fibers=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,w,h);
 const d=g.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){const n=(rnd()-.5)*amt;d.data[i]+=n;d.data[i+1]+=n;d.data[i+2]+=n}g.putImageData(d,0,0);
 if(fibers){g.globalAlpha=.05;g.strokeStyle='#000';for(let i=0;i<200;i++){g.beginPath();const x=rnd()*w,y=rnd()*h;g.moveTo(x,y);g.quadraticCurveTo(x+rnd()*30-15,y+rnd()*30-15,x+rnd()*60-30,y+rnd()*60-30);g.stroke()}g.globalAlpha=1}return c}
function cTex(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const paperBack=cTex(grainCanvas(512,512,'#F6F1E8',12));
function paperMat(color,vc=false){return new THREE.MeshStandardMaterial({map:cTex(grainCanvas(512,512,color,14)),roughness:.9,side:THREE.DoubleSide,flatShading:true,vertexColors:vc})}

/* ================= Origami (facet assembly) ================= */
class Origami{
 constructor(tris,mat,o={}){this.base=tris;this.n=tris.length;this.wing=o.wing||null;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.n*9),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(this.n*6),2));
  const col=new Float32Array(this.n*9);for(let i=0;i<this.n;i++){const s=o.shade?o.shade(i):(.88+rnd()*.14);for(let k=0;k<9;k++)col[i*9+k]=s}g.setAttribute('color',new THREE.BufferAttribute(col,3));
  this.geo=g;this.mesh=new THREE.Mesh(g,mat);this.mesh.castShadow=true;this.mesh.receiveShadow=true;
  const W=o.sheetW||1,H=o.sheetH||1;const cols=Math.ceil(Math.sqrt(this.n*W/H)),rows=Math.ceil(this.n/cols);const ord=[...Array(this.n).keys()].sort(()=>rnd()-.5);
  this.flat=[];this.delay=[];for(let i=0;i<this.n;i++){const j=ord[i];this.flat.push({c:V(-W/2+(j%cols+.5)*W/cols,-H/2+(Math.floor(j/cols)+.5)*H/rows,0),rot:rnd()*6.28});this.delay.push(rnd()*.4)}
  this.fs=o.flatScale||.35;this.update(1,0)}
 current(t){if(!this.wing)return this.base;return this.base.map((tr,i)=>{const w=this.wing(i,t);if(!w)return tr;return tr.map(p=>p.clone().sub(w.o).applyAxisAngle(w.ax,w.a).add(w.o))})}
 update(p,t,lift=.5){const T=this.current(t),pos=this.geo.attributes.position.array,uv=this.geo.attributes.uv.array,q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),M=new THREE.Matrix4();
  for(let i=0;i<this.n;i++){const [a,b,c]=T[i];const e1=b.clone().sub(a);const L=e1.length();e1.normalize();const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();const e2=n.clone().cross(e1);
   const ac=c.clone().sub(a);const loc=[[0,0],[L,0],[ac.dot(e1),ac.dot(e2)]];const cen=[(loc[1][0]+loc[2][0])/3,loc[2][1]/3];const k=eio(cl((p-this.delay[i])/.6));
   let O,E1,E2,sc=1;if(k>=1){O=a;E1=e1;E2=e2}else{M.makeBasis(e1,e2,n);q1.setFromRotationMatrix(M);const f=this.flat[i];const fe1=V(Math.cos(f.rot),Math.sin(f.rot),0),fn=V(0,0,1),fe2=fn.clone().cross(fe1);M.makeBasis(fe1,fe2,fn);q0.setFromRotationMatrix(M);
    const q=q0.clone().slerp(q1,k);E1=V(1,0,0).applyQuaternion(q);E2=V(0,1,0).applyQuaternion(q);sc=lerp(this.fs,1,k);const fO=f.c.clone().sub(fe1.clone().multiplyScalar(cen[0]*sc)).sub(fe2.clone().multiplyScalar(cen[1]*sc));O=fO.lerp(a,k);O.z+=Math.sin(k*Math.PI)*lift}
   for(let v=0;v<3;v++){const P=O.clone().add(E1.clone().multiplyScalar(loc[v][0]*sc)).add(E2.clone().multiplyScalar(loc[v][1]*sc));pos[i*9+v*3]=P.x;pos[i*9+v*3+1]=P.y;pos[i*9+v*3+2]=P.z;uv[i*6+v*2]=T[i][v].x*.4+.5;uv[i*6+v*2+1]=T[i][v].y*.4+.5}}
  this.geo.attributes.position.needsUpdate=true;this.geo.attributes.uv.needsUpdate=true;this.geo.computeVertexNormals()}}
const mirrorZ=tris=>tris.map(t=>[t[0],t[2],t[1]].map(p=>V(p.x,p.y,-p.z)));
function craneTris(){const F=V(.55,0,0),K=V(-.55,0,0),Lz=V(0,-.04,.2),A=V(0,.36,0),Bt=V(0,-.3,0);
 const half=[[A,F,Lz],[A,Lz,K],[Bt,Lz,F],[Bt,K,Lz],[V(.32,.03,.05),V(.6,-.05,0),V(1.02,.78,0)],[V(1.02,.78,0),V(1.2,.66,0),V(1.0,.70,.03)],[V(-.32,.03,.05),V(-1.08,.74,0),V(-.6,-.05,0)],[V(.28,.2,.03),V(-.3,.2,.03),V(-.25,.16,1.35)],[V(.28,.2,.03),V(-.25,.16,1.35),V(.42,.13,.85)]];
 return {tris:[...half,...mirrorZ(half)],wingIdx:{L:[7,8],R:[16,17]}}}
function boatTris(){const R1=V(-1.05,.36,0),R2=V(-.5,.12,.34),R3=V(.5,.12,.34),R4=V(1.05,.36,0),K1=V(-.55,-.26,0),K2=V(.55,-.26,0),I1=V(-.5,.02,0),I2=V(.5,.02,0);
 const half=[[R1,K1,R2],[R2,K1,R3],[R3,K1,K2],[R3,K2,R4],[R1,R2,I1],[R2,R3,I1],[R3,I2,I1],[R3,R4,I2],[V(-.5,.12,.035),V(0,.12,.07),V(0,.95,0)],[V(0,.12,.07),V(.5,.12,.035),V(0,.95,0)]];return [...half,...mirrorZ(half)]}
const CR=craneTris();
function flap(idx){return (i,t)=>{const L=idx.L.includes(i),R=idx.R.includes(i);if(!L&&!R)return null;const a=Math.sin(t*5.2)*.55+.1;return {o:V(0,.2,0),ax:V(1,0,0),a:L?-a:a}}}

/* ================= FoldSheet (true crease folding on a grid) ================= */
class FoldSheet{
 constructor(w,h,nx,ny,front,ops,snap=[]){
  this.w=w;this.h=h;const g=new THREE.PlaneGeometry(w,h,nx,ny);this.geo=g;
  {const a=g.attributes.position.array;const th=.6*Math.max(w/nx,h/ny);for(let i=0;i<a.length;i+=3){for(const s of snap){const ax=s[0],ay=s[1],bx=s[2],by=s[3];const dx=bx-ax,dy=by-ay;const L2=dx*dx+dy*dy;let u=((a[i]-ax)*dx+(a[i+1]-ay)*dy)/L2;if(u<-.02||u>1.02)continue;u=Math.min(1,Math.max(0,u));const px=ax+u*dx,py=ay+u*dy;if(Math.hypot(a[i]-px,a[i+1]-py)<th){a[i]=px;a[i+1]=py;break}}}}
  this.base=Float32Array.from(g.attributes.position.array);this.N=this.base.length/3;
  this.group=new THREE.Group();
  const mf=new THREE.MeshStandardMaterial({map:front,roughness:.85,side:THREE.FrontSide,transparent:true});
  const mb=new THREE.MeshStandardMaterial({map:paperBack,roughness:.9,side:THREE.BackSide,transparent:true});
  this.mats=[mf,mb];this.front=new THREE.Mesh(g,mf);this.back=new THREE.Mesh(g,mb);[this.front,this.back].forEach(m=>{m.castShadow=true;m.receiveShadow=true;this.group.add(m)});
  // precompute op selections & axes
  const st=Float32Array.from(this.base);this.ops=[];
  for(const op of ops){const idx=[];for(let i=0;i<this.N;i++){if(op.sel(st[i*3],st[i*3+1],st[i*3+2],this.base[i*3],this.base[i*3+1]))idx.push(i)}
   let zmax=-1e9,zmin=1e9;for(let i=0;i<this.N;i++){zmax=Math.max(zmax,st[i*3+2]);zmin=Math.min(zmin,st[i*3+2])}
   const zh=op.lift==='top'?zmax+.003:op.lift==='bottom'?zmin-.003:(op.zh||0);
   const P=V(op.p1[0],op.p1[1],zh),D=V(op.p2[0]-op.p1[0],op.p2[1]-op.p1[1],0).normalize();
   let cx=0,cy=0;idx.forEach(i=>{cx+=st[i*3];cy+=st[i*3+1]});cx/=idx.length||1;cy/=idx.length||1;
   const zc=D.x*(cy-P.y)-D.y*(cx-P.x);const sign=(op.up?1:-1)*Math.sign(zc||1);const ang=sign*(op.ang||Math.PI);
   const o={idx,P,D,ang};this.ops.push(o);this.rot(st,o,1)}
  this.pos=g.attributes.position.array;
 }
 rot(arr,o,f){const q=new THREE.Quaternion().setFromAxisAngle(o.D,o.ang*f);const v=new THREE.Vector3();
  for(const i of o.idx){v.set(arr[i*3]-o.P.x,arr[i*3+1]-o.P.y,arr[i*3+2]-o.P.z).applyQuaternion(q);arr[i*3]=v.x+o.P.x;arr[i*3+1]=v.y+o.P.y;arr[i*3+2]=v.z+o.P.z}}
 update(prog){this.pos.set(this.base);for(let k=0;k<this.ops.length;k++){const f=prog[k]||0;if(f<=0)continue;this.rot(this.pos,this.ops[k],eio(f))}
  this.geo.attributes.position.needsUpdate=true;this.geo.computeVertexNormals();this.geo.computeBoundingSphere()}
 opacity(o){this.mats.forEach(m=>{m.opacity=o});this.group.visible=o>0.01}
}

/* ================= DESK scene (opening + 3D plan) ================= */
const WD=new THREE.Scene();WD.background=new THREE.Color('#E9E1D5');
const camD=new THREE.PerspectiveCamera(30,1920/1080,.1,200);
const deskMat=new THREE.MeshStandardMaterial({map:cTex(grainCanvas(1024,1024,'#EEE7DC',10,false)),roughness:.95});deskMat.map.wrapS=deskMat.map.wrapT=THREE.RepeatWrapping;deskMat.map.repeat.set(6,6);
const desk=new THREE.Mesh(new THREE.PlaneGeometry(80,80),deskMat);desk.rotation.x=-Math.PI/2;desk.receiveShadow=true;WD.add(desk);
WD.add(new THREE.HemisphereLight(0xfff8ef,0xd9ccb8,.95));
const gobo=(()=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1024,1024);
 g.filter='blur(14px)';g.fillStyle='#4a4a4a';g.fillRect(500,0,34,1024);g.fillRect(0,480,1024,30);
 for(let i=0;i<14;i++){g.beginPath();g.ellipse(80+rnd()*300,80+rnd()*300,30+rnd()*50,12+rnd()*20,rnd()*3,0,7);g.fill()}
 g.filter='blur(30px)';g.fillStyle='rgba(60,60,60,.5)';g.fillRect(0,880,1024,144);return cTex(c)})();
const spot=new THREE.SpotLight(0xfff0dc,4.2,0,.62,.55,0);spot.position.set(-7,13,5);spot.map=gobo;spot.castShadow=true;spot.shadow.mapSize.set(2048,2048);spot.shadow.bias=-.0004;spot.shadow.radius=4;spot.shadow.camera.near=4;spot.shadow.camera.far=40;
WD.add(spot);WD.add(spot.target);
const fillD=new THREE.DirectionalLight(0xfff4ea,.5);fillD.position.set(6,8,8);WD.add(fillD);
/* leaflet with bending flaps */
const leafD=new THREE.Group();leafD.rotation.x=-Math.PI/2;WD.add(leafD);
function bentPanel(frontTex,backTex,segs=28){
 const g=new THREE.PlaneGeometry(1,PH,segs,1);const gb=new THREE.PlaneGeometry(1,PH,segs,1);
 // flip back uv horizontally
 const uvb=gb.attributes.uv.array;for(let i=0;i<uvb.length;i+=2)uvb[i]=1-uvb[i];
 const mf=new THREE.MeshStandardMaterial({map:frontTex,roughness:.82,side:THREE.FrontSide});const mb=new THREE.MeshStandardMaterial({map:backTex,roughness:.82,side:THREE.BackSide});
 const a=new THREE.Mesh(g,mf),b=new THREE.Mesh(gb,mb);[a,b].forEach(m=>{m.castShadow=true;m.receiveShadow=true});
 const grp=new THREE.Group();grp.add(a,b);return {grp,g,gb,mf,mb,segs}}
const LP={L:bentPanel(IM.p3,IM.p2),M:bentPanel(IM.p4,IM.p1),R:bentPanel(IM.p5,IM.p0)};
Object.values(LP).forEach(p=>leafD.add(p.grp));
function setFlap(p,side,ang,bend,zoff){ // side -1 left (hinge at x=-.5) / +1 right (hinge at +.5)
 const n=p.segs;const xs=[0],zs=[0];let x=0,z=0;for(let i=1;i<=n;i++){const s=(i-.5)/n;const phi=ang+bend*s;x+=Math.cos(phi)/n;z+=Math.sin(phi)/n;xs.push(x);zs.push(z)}
 [p.g,p.gb].forEach((g,gi)=>{const a=g.attributes.position.array;for(let r=0;r<2;r++)for(let i=0;i<=n;i++){const vi=(r*(n+1)+i)*3;
  const j=side<0?(n-i):i; // distance index from hinge
  a[vi]=side*.5+side*xs[j];a[vi+2]=zs[j]+zoff*(j/n>0?1:0)}g.attributes.position.needsUpdate=true;g.computeVertexNormals()})}
function setMid(){const n=LP.M.segs;[LP.M.g,LP.M.gb].forEach(g=>{const a=g.attributes.position.array;for(let r=0;r<2;r++)for(let i=0;i<=n;i++){const vi=(r*(n+1)+i)*3;a[vi]=-.5+i/n;a[vi+2]=0}g.attributes.position.needsUpdate=true;g.computeVertexNormals()})}
setMid();
/* pop-up cards on pages */
const pops=[];const PXU=1/374.17;
function pop(img,panel,rect,o={}){ // rect in panel px
 const w=rect[2]*PXU,h=rect[3]*PXU;const t=typeof img==='string'?tex(img):img;
 if(o.cover){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.7,transparent:true}));m.castShadow=true;m.receiveShadow=true;
 const border=new THREE.Mesh(new THREE.PlaneGeometry(w+.02,h+.02),new THREE.MeshStandardMaterial({color:'#FFFFFF',roughness:.8,transparent:true}));border.position.z=-.002;border.castShadow=true;m.add(border);
 const px=({L:-1,M:0,R:1})[panel]+(-.5+(rect[0]+rect[2]/2)*PXU),py=PH/2-(rect[1]+rect[3]/2)*PXU;
 m.position.set(px,py,.002);m.userData={px,py,o,tex:t};leafD.add(m);pops.push(m);return m}
const P_=(a,b,c,d)=>[a,b,c,d];
const popDefs=[
 // [img, panel, rect, start, end, opts]
 ['a/hero.jpg','L',P_(24.2,275.9,325.8,317.5),0.6,2.0,{lift:.35,kb:1,cover:1}], // cover hero (on folded top layer -> panel L back face shown) handled specially
 ['a/crop_p3_n0.png','L',P_(24.2,110.5,78.3,57.8),4.6,6.0,{lift:.22}],['a/crop_p3_n1.png','L',P_(106.7,110.5,78.3,57.8),4.7,6.0,{lift:.26}],['a/crop_p3_n2.png','L',P_(189.2,110.5,78.3,57.8),4.8,6.0,{lift:.22}],['a/crop_p3_n3.png','L',P_(271.6,110.5,78.3,57.8),4.9,6.0,{lift:.26}],
 ['a/worker.jpg','L',P_(24.2,178.2,160.6,105.8),5.0,6.1,{lift:.42,kb:1}],['a/thermal.jpg','L',P_(189.3,178.2,160.6,105.8),5.15,6.1,{lift:.36,kb:1,heat:1}],
 ...[0,1,2,3,4,5].map(i=>[`a/crop_p4_c${i}.png`,'M',P_(24.2+i*54.74,110.5,52.1,69.9),6.3+i*.07,7.8,{lift:.18+(i%2)*.06}]),
 ['a/dashboard.png','M',P_(29,360.4,316.3,109),6.6,7.9,{lift:.45,kb:.5}],
 ['a/plan2d.jpg','R',P_(32,285.7,153,64.3),8.0,9.5,{lift:.4,kb:1}],['a/twin3d.jpg','R',P_(189.2,285.7,153,64.3),8.15,9.5,{lift:.48,kb:1}],
 ...[0,1,2,3].map(i=>[`a/crop_p5_g${i}.png`,'R',P_(32+i*78.2,516.2,75.6,34.1),8.3+i*.06,9.5,{lift:.2}]),
 ...[0,1,2,3,4].map(i=>[`a/crop_p5_k${i}.png`,'R',P_(24.2+i*65.7,589,63,50.2),8.5+i*.06,9.5,{lift:.24}]),
];
popDefs.forEach(d=>{const m=pop(d[0],d[1],d[2],d[5]);m.userData.t0=d[3];m.userData.t1=d[4];
 if(d[5].kb||d[5].cover){const t=m.userData.tex;t.repeat.set(.86,.86);t.offset.set(.07,.07)}});
pops[0].userData.hero=true;
/* crane on desk (fold + assembly) */
const craneSheet=new FoldSheet(1,PH,60,128,IM.p2,[
 {sel:(x,y)=>y< -.061,p1:[-.5,-.061],p2:[.5,-.061],up:true,lift:'top'},
 {sel:(x,y)=>y< x+.439,p1:[-.5,-.061],p2:[.5,.939],up:true,lift:'top'},
 {sel:(x,y)=>x>0,p1:[0,-.2],p2:[0,1.2],up:true,lift:'top'}],[[-.5,-.061,.5,-.061],[-.5,-.061,.5,.939],[-.5,-.061,.5,-1.061]]);
craneSheet.group.rotation.x=-Math.PI/2;WD.add(craneSheet.group);
const craneMat=paperMat('#E8632B',true);
const craneD=new Origami(CR.tris,craneMat,{wing:flap(CR.wingIdx),sheetW:.9,sheetH:.9,flatScale:.3});const craneDG=new THREE.Group();craneDG.add(craneD.mesh);WD.add(craneDG);
/* ---- 3D plan objects (children of leafD local: x,y plane, z up) ---- */
const planC=document.createElement('canvas');planC.width=1536;planC.height=1086;const planG=planC.getContext('2d');
const planTex=cTex(planC);
const planBase=grainCanvas(1536,1086,'#F6F1E7',8,false);
const PX=(x)=>x/120*3-1.5, PY=(y)=>PH/2-y/80*PH; // plan units -> leaf local
const CX=(x)=>x/120*1536, CY=(y)=>y/80*1086;
const AWALL=[[8,8,112,8,1],[8,8,8,72,1],[112,8,112,72,.4],[8,72,112,72,.4],[44,8,44,48,1],[80,8,80,72,1],[8,48,80,48,1],[80,36,112,36,1],[30,48,30,72,1],[58,48,58,72,1]];
const AROOM=[['사무공간',24,26],['MDF실',62,30],['서버실',96,22],['TPS실',96,56],['통신장비실',18,62],['복도',44,62],['방송실',69,62]];
const ARACK=[[50,14,5,7],[57,14,5,7],[64,14,5,7],[71,14,5,7],[86,13,5,7],[93,13,5,7],[100,13,5,7],[88,48,5,6],[96,48,5,6],[12,54,6,6],[64,52,7,5]];
const AHOT=[2,5,7,10];
const ACAB=[[[60,24],[60,42],[22,42],[22,20]],[[60,42],[96,42],[96,22]],[[96,42],[96,58]],[[60,42],[60,60],[16,60]],[[76,42],[76,62],[66,62]]];
function drawPlan(p){planG.drawImage(planBase,0,0);
 planG.strokeStyle='rgba(150,140,125,.35)';planG.lineWidth=1;const gf=cl(p*3);
 if(gf>0){planG.globalAlpha=gf;for(let x=8;x<=112;x+=4){planG.beginPath();planG.moveTo(CX(x),CY(8));planG.lineTo(CX(x),CY(72));planG.stroke()}for(let y=8;y<=72;y+=4){planG.beginPath();planG.moveTo(CX(8),CY(y));planG.lineTo(CX(112),CY(y));planG.stroke()}planG.globalAlpha=1}
 planG.strokeStyle='#2A323C';planG.lineWidth=9;planG.lineCap='round';
 AWALL.forEach((w,i)=>{const f=eio(seg(p,.05+i*.04,.45+i*.04));if(f<=0)return;planG.beginPath();planG.moveTo(CX(w[0]),CY(w[1]));planG.lineTo(CX(lerp(w[0],w[2],f)),CY(lerp(w[1],w[3],f)));planG.stroke()});
 planG.lineWidth=2;planG.strokeStyle='#5C6672';
 ARACK.forEach((r,i)=>{const o=seg(p,.45+i*.02,.6+i*.02);if(o<=0)return;planG.globalAlpha=o;planG.strokeRect(CX(r[0]),CY(r[1]),CX(r[2]),CY(r[3]));planG.globalAlpha=1});
 planG.font='700 30px Pretendard';planG.fillStyle='#6A7480';planG.textAlign='center';
 AROOM.forEach((r,i)=>{const o=seg(p,.5+i*.04,.65+i*.04);planG.globalAlpha=o;planG.fillText(r[0],CX(r[1]),CY(r[2]));planG.globalAlpha=1});
 planG.setLineDash([16,12]);planG.strokeStyle='#3FA89C';planG.lineWidth=4;
 ACAB.forEach((c,i)=>{const f=seg(p,.6+i*.05,.95);if(f<=0)return;planG.beginPath();planG.moveTo(CX(c[0][0]),CY(c[0][1]));let L=0;for(let k=1;k<c.length;k++)L+=Math.hypot(c[k][0]-c[k-1][0],c[k][1]-c[k-1][1]);let rem=L*f;
  for(let k=1;k<c.length&&rem>0;k++){const s=Math.hypot(c[k][0]-c[k-1][0],c[k][1]-c[k-1][1]);const r=Math.min(1,rem/s);planG.lineTo(CX(lerp(c[k-1][0],c[k][0],r)),CY(lerp(c[k-1][1],c[k][1],r)));rem-=s}planG.stroke()});
 planG.setLineDash([]);
 planG.fillStyle='#E8632B';planG.globalAlpha=seg(p,.1,.3);planG.beginPath();planG.moveTo(CX(2),CY(2));planG.lineTo(CX(16),CY(2));planG.lineTo(CX(2),CY(12));planG.fill();planG.beginPath();planG.moveTo(CX(118),CY(78));planG.lineTo(CX(104),CY(78));planG.lineTo(CX(118),CY(68));planG.fill();planG.globalAlpha=1;
 planTex.needsUpdate=true}
drawPlan(0);
// plan materials (inside faces for plan mode), uv offsets per panel thirds
const planMats={};['L','M','R'].forEach((k,i)=>{const t=planTex.clone();t.repeat.set(1/3,1);t.offset.set(i/3,0);t.needsUpdate=true;planMats[k]=new THREE.MeshStandardMaterial({map:t,roughness:.85,side:THREE.FrontSide})});
const planObj=new THREE.Group();leafD.add(planObj);
const glassMat=new THREE.MeshStandardMaterial({color:'#BFE6E2',transparent:true,opacity:.26,roughness:.08,metalness:.1,depthWrite:false,side:THREE.DoubleSide});
const walls=AWALL.map(w=>{const x1=PX(w[0]),y1=PY(w[1]),x2=PX(w[2]),y2=PY(w[3]);const L=Math.hypot(x2-x1,y2-y1);const H=w[4]*.34;
 const g=new THREE.Group();const m=new THREE.Mesh(new THREE.BoxGeometry(L,.012,H),glassMat);m.position.z=H/2;g.add(m);
 const e=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:'#EFFFFD',transparent:true,opacity:.9}));e.position.copy(m.position);g.add(e);
 const top=new THREE.Mesh(new THREE.BoxGeometry(L,.02,.01),new THREE.MeshStandardMaterial({color:'#9AA7AE',roughness:.4,metalness:.6}));top.position.z=H;g.add(top);
 g.position.set((x1+x2)/2,(y1+y2)/2,0);g.rotation.z=Math.atan2(y2-y1,x2-x1);g.userData.H=H;planObj.add(g);return g});
const rackMat=()=>new THREE.MeshStandardMaterial({color:'#2C323B',roughness:.45,metalness:.5,emissive:'#000000'});
const ledTex=(()=>{const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d');g.fillStyle='#111';g.fillRect(0,0,64,256);for(let y=8;y<256;y+=14)for(let x=8;x<64;x+=14){g.fillStyle=rnd()>.3?'#3FF2D8':(rnd()>.5?'#FFB46A':'#1a1a1a');g.fillRect(x,y,6,4)}const t=cTex(c);t.wrapT=THREE.RepeatWrapping;return t})();
const racks=ARACK.map((r,i)=>{const w=r[2]/120*3,d=r[3]/80*PH,h=.26+(i%3)*.03;const g=new THREE.Group();const m=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),rackMat());m.position.z=h/2;m.castShadow=true;m.receiveShadow=true;g.add(m);
 const led=new THREE.Mesh(new THREE.PlaneGeometry(w*.8,h*.85),new THREE.MeshStandardMaterial({color:'#000',emissive:'#ffffff',emissiveMap:ledTex.clone(),emissiveIntensity:1.8}));led.material.emissiveMap.needsUpdate=true;led.rotation.x=Math.PI/2;led.position.set(0,-d/2-.002,h/2);g.add(led);
 g.position.set(PX(r[0]+r[2]/2),PY(r[1]+r[3]/2),0);g.userData={h,m,led};planObj.add(g);return g});
const cabMat=new THREE.MeshStandardMaterial({color:'#0E3B38',emissive:'#2BF0D6',emissiveIntensity:5.0,roughness:.4});
const cables=ACAB.map(c=>{const pts=c.map(p=>V(PX(p[0]),PY(p[1]),.012));const curve=new THREE.CatmullRomCurve3(pts,false,'catmullrom',0);
 const segs=pts.length*30;
 const path=new THREE.CurvePath();for(let k=1;k<pts.length;k++)path.add(new THREE.LineCurve3(pts[k-1],pts[k]));
 const g=new THREE.TubeGeometry(path,segs,.011,6,false);const m=new THREE.Mesh(g,cabMat);planObj.add(m);
 const pulse=new THREE.Mesh(new THREE.SphereGeometry(.022,10,10),new THREE.MeshBasicMaterial({color:'#E8FFFB'}));planObj.add(pulse);
 return {m,g,path,pulse,count:g.index.count}});
// 3D data cards
function uiCard(title,val,col,kind){const c=document.createElement('canvas');c.width=640;c.height=400;const g=c.getContext('2d');
 g.fillStyle='rgba(255,255,255,.96)';g.beginPath();g.roundRect(0,0,640,400,28);g.fill();
 g.fillStyle='#5B6472';g.font='700 34px Pretendard';g.fillText(title,36,62);g.fillStyle=col;g.font='800 76px Pretendard';g.fillText(val,36,150);
 g.strokeStyle=col;g.lineWidth=7;g.lineJoin='round';
 if(kind==='bar'){for(let i=0;i<14;i++){const h=40+((i*37)%90)+i*4;g.fillStyle=col;g.globalAlpha=.85;g.fillRect(40+i*40,360-h,24,h)}g.globalAlpha=1}
 else if(kind==='gauge'){g.lineWidth=22;g.strokeStyle='#E6E9EE';g.beginPath();g.arc(470,250,90,Math.PI,2*Math.PI);g.stroke();g.strokeStyle=col;g.beginPath();g.arc(470,250,90,Math.PI,Math.PI*1.82);g.stroke();
  g.strokeStyle=col;g.lineWidth=6;g.beginPath();let x=40;g.moveTo(40,330);for(let i=0;i<9;i++){g.lineTo(x+=36,330-((i*53)%60))}g.stroke()}
 else{g.beginPath();for(let i=0;i<=12;i++){const x=40+i*46,y=320-Math.sin(i*.8)*30-i*6-((i*29)%25);i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();g.globalAlpha=.12;g.lineTo(592,370);g.lineTo(40,370);g.fillStyle=col;g.fill();g.globalAlpha=1}
 return cTex(c)}
const CARDS=[['통신망 상태 · LIVE','적합 98.4%','#1E9E6A','line',[1.9,.9,.55]],['이상 발열 ΔT','22.0℃ 조치','#E8632B','gauge',[1.7,-.75,.7]],['접지저항 B1 MDF','11.4Ω','#D9412B','line',[-1.95,-.15,.55]],['광 수신 레벨','−4.2 dBm','#2F6FD6','bar',[-1.8,.95,.5]],['점검 항목','875 / 875','#1C2636','bar',[.1,1.25,.8]]];
const cardMeshes=CARDS.map(c=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.62,.39),new THREE.MeshStandardMaterial({map:uiCard(c[0],c[1],c[2],c[3]),transparent:true,roughness:.6,side:THREE.DoubleSide}));m.castShadow=true;m.userData.p=c[4];WD.add(m);return m});

/* ================= TECH world ================= */
const WT=new THREE.Scene();WT.background=new THREE.Color('#050C18');WT.fog=new THREE.FogExp2('#071426',.045);
const camT=new THREE.PerspectiveCamera(34,1920/1080,.1,200);
WT.add(new THREE.HemisphereLight(0x8fb4ff,0x0a1020,.55));
const keyT=new THREE.DirectionalLight(0xffe2c8,1.6);keyT.position.set(-4,8,6);WT.add(keyT);
const floorT=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#0A1322',roughness:.32,metalness:.75}));floorT.rotation.x=-Math.PI/2;WT.add(floorT);
const gridT=new THREE.GridHelper(200,200,0x1B5C78,0x12324A);gridT.position.y=.002;gridT.material.transparent=true;gridT.material.opacity=.55;WT.add(gridT);
// aisle light strips
[-1.3,1.3].forEach(x=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.04,.01,120),new THREE.MeshBasicMaterial({color:'#2BE8D2'}));m.position.set(x,.01,-40);WT.add(m)});
const ledVariants=[0,1,2,3].map(v=>{const c=document.createElement('canvas');c.width=128;c.height=512;const g=c.getContext('2d');g.fillStyle='#05080d';g.fillRect(0,0,128,512);
 for(let y=10;y<512;y+=16){g.fillStyle='#0c121b';g.fillRect(6,y-4,116,12);for(let x=12;x<120;x+=13){const r=rnd();g.fillStyle=r>.55?'#2BF0D6':r>.45?'#FF9A4C':r>.35?'#6EA8FF':'#10161f';g.fillRect(x,y,7,4)}}
 const t=cTex(c);t.wrapT=THREE.RepeatWrapping;return t});
const rackT=[];const rackBodyMat=new THREE.MeshStandardMaterial({color:'#121A26',roughness:.4,metalness:.7});
for(let side of [-1,1])for(let i=0;i<34;i++){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(1.0,2.5,1.1),rackBodyMat);body.position.y=1.25;g.add(body);
 const t=ledVariants[(i+(side>0?2:0))%4].clone();t.needsUpdate=true;t.wrapT=THREE.RepeatWrapping;
 const led=new THREE.Mesh(new THREE.PlaneGeometry(.86,2.3),new THREE.MeshStandardMaterial({color:'#000',emissive:'#fff',emissiveMap:t,emissiveIntensity:1.4,roughness:.5}));led.position.set(-side*.551,1.25,0);led.rotation.y=-side*Math.PI/2;g.add(led);
 const rim=new THREE.Mesh(new THREE.BoxGeometry(1.02,.03,1.12),new THREE.MeshBasicMaterial({color:i%5?'#1E6FA8':'#E8632B'}));rim.position.y=2.51;g.add(rim);
 g.position.set(side*2.3,0,4-i*1.18);g.userData={t,ph:rnd()*10};WT.add(g);rackT.push(g)}
// overhead fiber trays + pulses
const fiberT=[];const pulsesT=[];
[[-1.9,3.0,'#2BF0D6'],[1.9,3.0,'#2BF0D6'],[-1.6,3.2,'#FF8A3D'],[1.6,3.2,'#6EA8FF'],[0,3.6,'#2BF0D6']].forEach(([x,y,c],k)=>{
 const m=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,90,6),new THREE.MeshBasicMaterial({color:c}));m.rotation.x=Math.PI/2;m.position.set(x,y,-35);WT.add(m);fiberT.push(m);
 for(let j=0;j<10;j++){const p=new THREE.Mesh(new THREE.SphereGeometry(.06,8,8),new THREE.MeshBasicMaterial({color:'#FFFFFF'}));p.userData={x,y,o:j*9+k*3,s:6+k};WT.add(p);pulsesT.push(p)}});
// vertical risers
for(let i=0;i<8;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,3.6,6),new THREE.MeshBasicMaterial({color:i%2?'#2BF0D6':'#6EA8FF'}));m.position.set((i%2?-1:1)*1.9,1.8,2-i*5);WT.add(m)}
// hologram twin building
const holo=new THREE.Group();holo.position.set(0,1.0,-13);WT.add(holo);
const holoMat=new THREE.LineBasicMaterial({color:'#4FF5E0',transparent:true,opacity:.85});
for(let f=0;f<6;f++){const b=new THREE.BoxGeometry(2.4-f*.15,.42,1.6-f*.08);const e=new THREE.LineSegments(new THREE.EdgesGeometry(b),holoMat);e.position.y=f*.48;holo.add(e);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(2.3-f*.15,1.5-f*.08),new THREE.MeshBasicMaterial({color:'#1AA7C4',transparent:true,opacity:.08,side:THREE.DoubleSide,depthWrite:false}));fl.rotation.x=-Math.PI/2;fl.position.y=f*.48-.21;holo.add(fl)}
const rings=[];for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(1.8+i*.45,.012,6,96),new THREE.MeshBasicMaterial({color:i==1?'#FF9A4C':'#4FF5E0',transparent:true,opacity:.7}));r.rotation.x=Math.PI/2;r.position.y=-.3+i*.02;holo.add(r);rings.push(r)}
const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.9,6,32,1,true),new THREE.MeshBasicMaterial({color:'#2BD9F0',transparent:true,opacity:.06,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=1.5;holo.add(beam);
// floating holo panels
function holoPanel(title,val){const c=document.createElement('canvas');c.width=512;c.height=300;const g=c.getContext('2d');g.fillStyle='rgba(20,120,160,.18)';g.fillRect(0,0,512,300);g.strokeStyle='rgba(80,245,224,.9)';g.lineWidth=4;g.strokeRect(2,2,508,296);
 g.fillStyle='#8FF7EA';g.font='700 30px Pretendard';g.fillText(title,24,50);g.fillStyle='#FFFFFF';g.font='800 64px Pretendard';g.fillText(val,24,128);g.strokeStyle='#4FF5E0';g.lineWidth=5;g.beginPath();for(let i=0;i<=10;i++){const x=24+i*46,y=250-((i*41)%70);i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();return cTex(c)}
const hpanels=[['NETWORK · LIVE','98.4%',[-1.2,2.0,-4]],['ΔT 발열','22.0℃',[1.25,2.3,-6.5]],['접지저항','10Ω ↓',[-1.1,2.5,-9]],['점검 항목','875',[1.2,1.9,-2]]].map(p=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.64),new THREE.MeshBasicMaterial({map:holoPanel(p[0],p[1]),transparent:true,opacity:.92,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));m.position.set(...p[2]);m.userData.p=p[2];WT.add(m);return m});
// particles
const PN=900;const pg=new THREE.BufferGeometry();const pp=new Float32Array(PN*3);for(let i=0;i<PN;i++){pp[i*3]=(rnd()-.5)*10;pp[i*3+1]=rnd()*5;pp[i*3+2]=6-rnd()*40}pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:'#7FF6E8',size:.035,transparent:true,opacity:.8,depthWrite:false}));WT.add(pts);const ppBase=Float32Array.from(pp);
// crane in tech world
const craneT=new Origami(CR.tris,paperMat('#E8632B',true),{wing:flap(CR.wingIdx)});const craneTG=new THREE.Group();craneTG.add(craneT.mesh);WT.add(craneTG);
const craneGlow=new THREE.PointLight(0xffb27a,2.5,4,2);craneTG.add(craneGlow);

/* ================= OCEAN ================= */
const W2=new THREE.Scene();
{const c=document.createElement('canvas');c.width=16;c.height=512;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#1E2B3E');gr.addColorStop(.35,'#3E4D66');gr.addColorStop(.62,'#9C8C8E');gr.addColorStop(.74,'#F2B17E');gr.addColorStop(.8,'#FFD7AE');gr.addColorStop(1,'#FFD7AE');g.fillStyle=gr;g.fillRect(0,0,16,512);W2.background=cTex(c)}
W2.fog=new THREE.Fog(0xC9A38A,40,150);const cam2=new THREE.PerspectiveCamera(36,1920/1080,.1,400);
W2.add(new THREE.HemisphereLight(0xfff6ea,0x6b5a4a,.9));const lt2=new THREE.DirectionalLight(0xffd2a8,2.4);lt2.position.set(14,9,-18);lt2.castShadow=true;lt2.shadow.mapSize.set(1024,1024);W2.add(lt2);W2.add(lt2.target);
const fill2=new THREE.DirectionalLight(0xffe2c8,1.6);W2.add(fill2);W2.add(fill2.target);
const sunDir2=V(.35,.09,-1).normalize();const oceanU={uT:{value:0},uSun:{value:sunDir2},uCam:{value:V()}};
const ocean=new THREE.Mesh(new THREE.PlaneGeometry(400,300,320,240),new THREE.ShaderMaterial({uniforms:oceanU,
 vertexShader:`uniform float uT;varying vec3 vW;float H(vec2 p){float h=0.;h+=sin(dot(p,vec2(.12,.05))*1.6+uT*1.1)*.28;h+=sin(dot(p,vec2(-.07,.13))*2.3+uT*1.6)*.16;h+=sin(dot(p,vec2(.21,-.11))*3.4+uT*2.2)*.07;h+=sin(dot(p,vec2(.05,.31))*6.1+uT*3.1)*.035;return h;}
 void main(){vec3 p=vec3(position.x,0.,-position.y);p.y=H(p.xz);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform vec3 uSun;uniform vec3 uCam;uniform float uT;varying vec3 vW;
 void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(n.y<0.)n=-n;float r1=sin(vW.x*3.1+uT*2.)*sin(vW.z*2.7-uT*1.7);n=normalize(n+vec3(r1*.05,0.,r1*.04));
 vec3 v=normalize(uCam-vW);float fr=pow(1.-max(dot(n,v),0.),4.);vec3 deep=vec3(.03,.10,.15),shal=vec3(.12,.29,.34),sky=vec3(.95,.66,.48);
 vec3 col=mix(deep,shal,clamp(vW.y*1.2+.4,0.,1.));col=mix(col,sky*.75,fr*.85);vec3 h=normalize(uSun+v);float sp=pow(max(dot(n,h),0.),260.)*6.+pow(max(dot(n,h),0.),30.)*.25;col+=vec3(1.,.85,.62)*sp;
 float d=length(uCam.xz-vW.xz);col=mix(col,vec3(.86,.62,.5),smoothstep(50.,150.,d));col=pow(max(col,0.),vec3(1.75))*1.3;gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`}));ocean.frustumCulled=false;W2.add(ocean);
function radial(stops){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const gr=g.createRadialGradient(128,128,0,128,128,128);stops.forEach(s=>gr.addColorStop(s[0],s[1]));g.fillStyle=gr;g.fillRect(0,0,256,256);return cTex(c)}
const sunGlow=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.MeshBasicMaterial({map:radial([[0,'rgba(255,250,235,1)'],[.28,'rgba(255,236,200,1)'],[.34,'rgba(255,200,140,.55)'],[1,'rgba(255,170,110,0)']]),transparent:true,fog:false,depthWrite:false,blending:THREE.AdditiveBlending}));sunGlow.position.set(48,4.6,-140);W2.add(sunGlow);
const sunHalo=new THREE.Mesh(new THREE.PlaneGeometry(120,60),new THREE.MeshBasicMaterial({map:radial([[0,'rgba(255,190,130,.55)'],[.5,'rgba(255,160,110,.18)'],[1,'rgba(255,150,100,0)']]),transparent:true,fog:false,depthWrite:false}));sunHalo.position.set(48,4,-141);W2.add(sunHalo);
function waveH(x,z,t){const d=(a,b)=>x*a+z*b;let h=0;h+=Math.sin(d(.12,.05)*1.6+t*1.1)*.28;h+=Math.sin(d(-.07,.13)*2.3+t*1.6)*.16;h+=Math.sin(d(.21,-.11)*3.4+t*2.2)*.07;h+=Math.sin(d(.05,.31)*6.1+t*3.1)*.035;return h}
const boat=new Origami(boatTris(),paperMat('#FAF6EF',true),{});const boatG=new THREE.Group();boatG.add(boat.mesh);W2.add(boatG);
const boatSheet=new FoldSheet(1,1.414,90,128,IM.p0,[
 {sel:(x,y)=>y>0,p1:[-.5,0],p2:[.5,0],up:true,lift:'top'},
 {sel:(x,y)=>x<0&&y>x,p1:[0,0],p2:[-.5,-.5],up:true,lift:'top'},
 {sel:(x,y)=>x>0&&y>-x,p1:[0,0],p2:[.5,-.5],up:true,lift:'top'},
 {sel:(x,y,z,ox,oy)=>y<-.5&&oy>0,p1:[-.5,-.5],p2:[.5,-.5],up:true,lift:'top'},
 {sel:(x,y,z,ox,oy)=>y<-.5&&oy<=0,p1:[-.5,-.5],p2:[.5,-.5],up:false,lift:'bottom'}],[[-.5,0,.5,0],[0,0,-.5,-.5],[0,0,.5,-.5],[0,0,-.5,.5],[0,0,.5,.5],[-.5,-.5,.5,-.5],[-.5,.5,.5,.5]]);
W2.add(boatSheet.group);
const buoys=[];for(let i=0;i<4;i++){const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:'#E8632B',roughness:.6,flatShading:true});const b1=new THREE.Mesh(new THREE.CylinderGeometry(.32,.38,.32,10),m);const b2=new THREE.Mesh(new THREE.ConeGeometry(.22,.7,10),m);b2.position.y=.5;
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.33,.05,6,16),new THREE.MeshStandardMaterial({color:'#FFFFFF',roughness:.5}));ring.rotation.x=Math.PI/2;ring.position.y=.12;const lamp=new THREE.Mesh(new THREE.SphereGeometry(.08,8,8),new THREE.MeshBasicMaterial({color:'#FFE3B0'}));lamp.position.y=.9;
 g.add(b1,b2,ring,lamp);g.userData.x=6+i*7.5;g.userData.z=-2.2-(i%2)*1.6;W2.add(g);buoys.push(g)}
function cloudCanvas(seed){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');SEED=seed;g.save();g.beginPath();for(let i=0;i<7;i++){const x=80+i*55+rnd()*20,y=150-Math.sin(i/6*Math.PI)*60-rnd()*20,r=40+rnd()*40;g.moveTo(x+r,y);g.arc(x,y,r,0,Math.PI*2)}g.rect(60,150,390,40);g.clip();g.drawImage(grainCanvas(512,256,'#FBF3E8',10),0,0);g.restore();return c}
const darkClouds=[];for(let i=0;i<7;i++){const t=cTex(cloudCanvas(500+i));const m=new THREE.Mesh(new THREE.PlaneGeometry(40,18),new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.3,color:i%2?0x2E3B52:0x45536B,fog:false}));m.position.set(-120+i*45,24+(i%3)*9,-150-(i%2)*10);m.userData.x0=m.position.x;W2.add(m);darkClouds.push(m)}
const wake=[];for(let i=0;i<9;i++){const m=new THREE.Mesh(new THREE.RingGeometry(.3,.36,24),new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;W2.add(m);wake.push(m)}

/* ================= SKY + PLANE ================= */
const W3=new THREE.Scene();{const c=document.createElement('canvas');c.width=16;c.height=512;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#86B7E3');gr.addColorStop(.55,'#CFE2F0');gr.addColorStop(1,'#F6E7D3');g.fillStyle=gr;g.fillRect(0,0,16,512);W3.background=cTex(c)}
W3.fog=new THREE.Fog(0xEFE3D4,35,120);const cam3=new THREE.PerspectiveCamera(36,1920/1080,.1,300);
W3.add(new THREE.HemisphereLight(0xffffff,0xd8c8b4,1.2));const lt3=new THREE.DirectionalLight(0xffffff,2.0);lt3.position.set(-4,8,9);lt3.castShadow=true;W3.add(lt3);
const planeSheet=new FoldSheet(1,1.41,100,140,IM.p3,[
 {sel:(x,y)=>x<0&&y>x+.705,p1:[-.5,.205],p2:[0,.705],up:true,lift:'top'},
 {sel:(x,y)=>x>0&&y>-x+.705,p1:[.5,.205],p2:[0,.705],up:true,lift:'top'},
 {sel:(x,y)=>x<0&&y>.705+2.414*x,p1:[0,.705],p2:[-.5,-.502],up:true,lift:'top'},
 {sel:(x,y)=>x>0&&y>.705-2.414*x,p1:[0,.705],p2:[.5,-.502],up:true,lift:'top'},
 {sel:(x,y)=>x>1e-4,p1:[0,-1],p2:[0,1],up:false,lift:'bottom'},
 {sel:(x,y,z,ox)=>x<-.1&&ox<0,p1:[-.1,-1],p2:[-.1,1],up:true,ang:Math.PI/2,zh:.01},
 {sel:(x,y,z,ox)=>x<-.1&&ox>=0,p1:[-.1,-1],p2:[-.1,1],up:false,ang:Math.PI/2,zh:-.01}],[[-.5,.205,0,.705],[.5,.205,0,.705],[0,.705,-.5,-.502],[0,.705,.5,-.502],[0,-.705,0,.705],[-.1,-.705,-.1,.705],[.1,-.705,.1,.705]]);
const planeG=new THREE.Group();planeG.add(planeSheet.group);W3.add(planeG);
const clouds3=[];for(let i=0;i<14;i++){const t=cTex(cloudCanvas(1300+i));const m=new THREE.Mesh(new THREE.PlaneGeometry(6,3),new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.4,side:THREE.DoubleSide}));m.position.set(-25+rnd()*80,(i%2?-6:3)+rnd()*3,-14-rnd()*26);m.scale.setScalar(1.6+rnd()*1.6);W3.add(m);clouds3.push(m)}
for(let i=0;i<70;i++){const w=.6+rnd()*1.2,h=1+rnd()*4.5,d=.6+rnd()*1.2;const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:['#FBF7F0','#F1E6D6','#E9C9B0','#DCE3EA'][i%4],roughness:.95,flatShading:true}));m.position.set(-40+rnd()*120,-14+h/2,-45-rnd()*40);W3.add(m)}
const ground3=new THREE.Mesh(new THREE.PlaneGeometry(300,120),new THREE.MeshStandardMaterial({color:'#EFE3D2',roughness:1}));ground3.rotation.x=-Math.PI/2;ground3.position.y=-14;W3.add(ground3);
const dashes=[];for(let i=0;i<70;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(.32,.07),new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));W3.add(m);dashes.push(m)}
function planePath(u){return V(lerp(-14,30,u),Math.sin(u*Math.PI*1.4)*2.2-.6+u*1.5,-2-Math.sin(u*Math.PI)*4)}

/* ================= TIMELINE ================= */
export const DUR=76.4;
const camLook=(cam,p,l)=>{cam.position.copy(p);cam.lookAt(l)};
function deskOpening(T){
 // fold angles: open 2.2-4.4, close 9.6-10.9
 const open=t=>Math.PI*(1-eio(seg(t,2.2,3.3)))*(1)+0, aL=T<9.6?Math.PI*(1-eio(seg(T,2.2,3.3))):Math.PI*eio(seg(T,10.1,10.9));
 const aR=T<9.6?Math.PI*(1-eio(seg(T,3.0,4.2))):Math.PI*eio(seg(T,9.6,10.4));
 const mvL=T<9.6?-1:1,mvR=T<9.6?-1:1;
 setFlap(LP.L,-1,aL,.9*Math.sin(aL)*mvL*-1,.010*Math.pow(Math.sin(aL/2),2));
 setFlap(LP.R,1,aR,.9*Math.sin(aR)*mvR*-1,.005*Math.pow(Math.sin(aR/2),2));
 // Note: for flaps, angle measured from flat outward; folded (π) lies over middle
 [LP.L,LP.M,LP.R].forEach(p=>{p.mf.map=p===LP.L?IM.p3:p===LP.M?IM.p4:IM.p5});
 const lift=eio(seg(T,10.9,11.3));
 leafD.visible=T<11.25;planObj.visible=false;cardMeshes.forEach(m=>m.visible=false);
 leafD.position.set(0,.001,0);leafD.rotation.set(-Math.PI/2,0,lerp(-.12,0,eio(seg(T,0,2.4))));
 // pops
 pops.forEach(m=>{const u=m.userData;let r=0;
  if(u.hero){r=eob(seg(T,.7,1.3))*(1-eio(seg(T,1.6,2.15)));m.position.set(u.px*-1-1+0,u.py,.03+r*u.o.lift);
   // hero is on cover (top of folded stack: L panel back), map: folded L occupies x in [-.5,.5]
   m.position.set(0+(-(u.px-(-1)))*1,u.py,.03+r*u.o.lift)}
  else{r=eob(seg(T,u.t0,u.t0+.45))*(1-eio(seg(T,u.t1-.35,u.t1)));m.position.set(u.px,u.py,.004+r*u.o.lift)}
  m.visible=r>0.002;m.rotation.set(r*.25,r*-.12,r*.03*Math.sin(T+u.px*3));m.scale.setScalar(1+r*.12);
  if(u.o.kb){const k=.86-.1*seg(T,u.t0||0,(u.t1||2)+.3);u.tex.repeat.set(k,k);u.tex.offset.set((1-k)/2+Math.sin(T*.7)*.02,(1-k)/2+Math.cos(T*.6)*.02)}
  if(u.o.heat)m.material.emissive=new THREE.Color('#FF6A2A'),m.material.emissiveIntensity=.25*r*(.6+.4*Math.sin(T*6));
 });
 // crane sheet folds
 craneSheet.opacity(T>11.2&&T<13.9?1-seg(T,13.4,13.8):0);
 craneSheet.group.position.set(0,lerp(.012,.55,eio(seg(T,11.2,11.9))),lerp(0,.1,seg(T,11.2,11.9)));
 craneSheet.group.rotation.set(-Math.PI/2+lerp(0,.5,eio(seg(T,11.3,12))),0,lerp(0,.2,seg(T,11.3,13)));
 craneSheet.update([seg(T,11.7,12.2),seg(T,12.2,12.7),seg(T,12.7,13.2)]);
 const asm=seg(T,13.2,14.0);craneD.mesh.visible=T>13.25;
 craneD.update(eio(asm),T>13.9?(T-13.9)*1.2:0,.3);
 const fly=eio(seg(T,13.9,15.0));
 craneDG.position.set(lerp(0,1.8,fly),lerp(.75,3.4,fly),lerp(.2,-.6,fly));craneDG.rotation.set(lerp(-.2,.15,fly),lerp(.4,-.5,fly),0);craneDG.scale.setScalar(lerp(.55,.75,fly));
 // camera
 let p=V(1.6,5.4,4.6),l=V(0,0,.1);
 if(T<2.2){const k=eio(seg(T,0,2.2));p=V(lerp(1.0,1.4,k),lerp(3.2,4.2,k),lerp(2.6,3.6,k));l=V(0,0,0)}
 else if(T<4.4){const k=eio(seg(T,2.2,4.4));p=V(lerp(1.4,1.2,k),lerp(4.2,5.4,k),lerp(3.6,4.6,k));l=V(0,0,0)}
 else if(T<9.6){const k=seg(T,4.4,9.6);const x=k<1/3?-1:k<2/3?0:1;const kk=(k*3)%1;const xs=[-1,0,1];const i=Math.min(2,Math.floor(k*3));const xp=i>0?xs[i-1]:-1;const xc=lerp(xp,xs[i],eio(seg(kk,0,.3)));
  p=V(xc+.4,2.35,1.55);l=V(xc,0,-.25)}
 else if(T<11.2){const k=eio(seg(T,9.6,11.2));p=V(lerp(1.4,1.4,k),lerp(2.35,4.2,k),lerp(1.75,3.6,k));l=V(lerp(1,0,k),0,0)}
 else {const k=eio(seg(T,11.2,13.4));p=V(lerp(1.4,1.1,k),lerp(4.2,3.0,k),lerp(3.6,3.0,k));l=V(0,lerp(0,.6,k),0);const f=eio(seg(T,13.8,15));p.y+=f*1.6;l.lerp(V(1.6,3.2,-.4),f)}
 camLook(camD,p,l);spot.target.position.set(0,0,0);
}
function deskPlan(T){const t=T-46.0;
 leafD.visible=true;planObj.visible=t>3.9;
 const aL=Math.PI*(1-eio(seg(t,.5,1.5))),aR=Math.PI*(1-eio(seg(t,1.1,2.2)));
 setFlap(LP.L,-1,aL,.9*Math.sin(aL),.010*Math.pow(Math.sin(aL/2),2));setFlap(LP.R,1,aR,.9*Math.sin(aR),.005*Math.pow(Math.sin(aR/2),2));
 const pm=t>2.0;LP.L.mf.map=pm?planMats.L.map:IM.p3;LP.M.mf.map=pm?planMats.M.map:IM.p4;LP.R.mf.map=pm?planMats.R.map:IM.p5;
 if(t>2.0&&t<4.4){drawPlan(seg(t,2.2,4.2));planMats.L.map.needsUpdate=planMats.M.map.needsUpdate=planMats.R.map.needsUpdate=true}
 pops.forEach(m=>m.visible=false);craneSheet.opacity(0);craneD.mesh.visible=false;
 leafD.position.set(0,.001,0);leafD.rotation.set(-Math.PI/2,0,0);
 walls.forEach((w,i)=>{const h=eob(seg(t,4.0+i*.05,5.2+i*.05));w.scale.set(1,1,Math.max(.001,h));w.visible=h>.002});
 racks.forEach((r,i)=>{const f=seg(t,4.9+i*.08,5.5+i*.08);r.visible=f>0;r.position.z=(1-eob(f))*1.2;const heat=AHOT.includes(i)?eio(seg(t,7.3+i*.05,8.0+i*.05)):0;
  r.userData.m.material.color.set('#2C323B').lerp(new THREE.Color('#F07A3A'),heat);r.userData.m.material.emissive.set('#000').lerp(new THREE.Color('#FF5A1A'),heat*.55);r.userData.led.material.emissiveMap.offset.y=Math.floor(t*6+i)*.05});
 cables.forEach((c,i)=>{const f=eio(seg(t,6.1+i*.1,7.2+i*.1));c.m.visible=f>0;c.g.setDrawRange(0,Math.floor(c.count*f/6)*6);const u=((t*.35+i*.2)%1);c.pulse.visible=f>=1;c.pulse.position.copy(c.path.getPointAt(u))});
 cardMeshes.forEach((m,i)=>{const f=eob(seg(t,7.6+i*.15,8.3+i*.15));m.visible=f>0;const p=m.userData.p;m.position.set(p[0],lerp(0,p[2],f)+Math.sin(T*1.4+i)*.03,p[1]);m.lookAt(camD.position);m.scale.setScalar(Math.max(.001,f))});
 const k=eio(seg(t,0,10));const orb=lerp(-.25,.18,k);
 const dist=lerp(4.9,4.6,eio(seg(t,3.6,6)));camLook(camD,V(Math.sin(orb)*dist*.55+.3,lerp(4.1,3.75,eio(seg(t,3.6,6))),Math.cos(orb)*dist*.72),V(.05,lerp(0,.18,seg(t,3.6,6)),.12));
}
function techUpdate(T,mode){
 // camera dolly along aisle
 const tt=T;const z=6-((tt*.35)%20);
 camT.position.set(Math.sin(tt*.12)*.5,1.7+Math.sin(tt*.2)*.15,z);camT.lookAt(Math.sin(tt*.12)*.3,1.6,z-8);
 rackT.forEach((g,i)=>{g.userData.t.offset.y=Math.floor(tt*5+g.userData.ph)*.031});
 pulsesT.forEach(p=>{const u=p.userData;const zz=6-(((tt*u.s+u.o)%90));p.position.set(u.x,u.y,zz)});
 holo.rotation.y=tt*.25;rings.forEach((r,i)=>{r.rotation.z=tt*(.3+i*.2)*(i%2?-1:1);r.position.y=-.3+Math.sin(tt*1.2+i)*.15});
 holo.position.z=camT.position.z-14;
 hpanels.forEach((m,i)=>{const p=m.userData.p;m.position.set(p[0],p[1]+Math.sin(tt*1.1+i)*.08,camT.position.z+p[2]-6);m.lookAt(camT.position)});
 const a=pg.attributes.position.array;for(let i=0;i<PN;i++){a[i*3+1]=(ppBase[i*3+1]+tt*.18*(1+(i%5)*.2))%5;a[i*3+2]=ppBase[i*3+2]+camT.position.z-6}pg.attributes.position.needsUpdate=true;
 // crane path
 let cp,rot,sc=.55;
 if(mode==='hero'){const k=eio(seg(T,14.4,16.6));cp=V(lerp(-2.5,2.2,k),lerp(2.4,1.95,k)+Math.sin(T*1.6)*.06,camT.position.z-lerp(4,5.2,k));rot=[.15,lerp(-.2,-.6,k),.05];}
 else if(mode==='bg'){cp=V(1.3+Math.sin(T*.4)*.3,2.2+Math.sin(T*1.6)*.06,camT.position.z-6.5);rot=[.12,-.7,.05];sc=.4}
 else {const k=eio(seg(T,70.2,76.4));cp=V(lerp(-.2,2.3,k),lerp(2.5,2.15,k)+Math.sin(T*1.6)*.06,camT.position.z-lerp(5,4.6,k));rot=[.12,-.5,.05];sc=.55}
 craneTG.position.copy(cp);craneTG.rotation.set(...rot);craneTG.scale.setScalar(sc);craneT.update(1,T*1.1,0);
}
function oceanUpdate(T){const t=T-25.6;oceanU.uT.value=T;
 const prog=[seg(t,.4,.9),seg(t,1.0,1.4),seg(t,1.3,1.7),seg(t,1.85,2.25),seg(t,1.85,2.25)];boatSheet.update(prog);
 const swap=seg(t,2.35,2.65);boatSheet.opacity(1-swap);boat.mesh.material.transparent=true;boat.mesh.material.opacity=swap;boat.mesh.visible=swap>0;boat.update(1,0);
 const sail=seg(t,3.0,7.6);const bx=lerp(0,28,eio(sail)*.6+sail*.4);const settle=eio(seg(t,2.6,3.3));
 const hover=V(0,1.55,0);
 const by=waveH(bx,0,T),hx=waveH(bx+.5,0,T)-waveH(bx-.5,0,T),hz=waveH(bx,.5,T)-waveH(bx,-.5,T);
 boatSheet.group.position.copy(hover);boatSheet.group.rotation.set(-.12+Math.sin(t*1.3)*.04,-.08,Math.sin(t)*.03);boatSheet.group.scale.setScalar(1.05);
 boatG.position.set(bx,lerp(hover.y-.05,by+.08,settle),0);boatG.rotation.set(hz*.8*settle,lerp(-.08,-.12,settle),Math.atan(hx)*settle*.9);boatG.scale.setScalar(lerp(.62,1,settle));
 buoys.forEach(b=>{const x=b.userData.x,z=b.userData.z;b.position.set(x,waveH(x,z,T)+.05,z);b.rotation.set((waveH(x,z+.4,T)-waveH(x,z-.4,T))*.6,0,-(waveH(x+.4,z,T)-waveH(x-.4,z,T))*.6)});
 wake.forEach((m,i)=>{const age=((t*2+i/9)%1)*3;const sx=bx-age*2.4;m.position.set(sx-.9,waveH(sx-.9,0,T)+.02,0);m.scale.setScalar(1+age*2.2);m.material.opacity=sail>0?Math.max(0,.16*(1-age/3))*seg(t,3.1,3.6):0});
 darkClouds.forEach(m=>{m.position.x=m.userData.x0+T*.8});
 const camX=lerp(0,bx,settle)-.5*settle;
 camLook(cam2,V(camX-lerp(0,1.5,settle)+Math.sin(T*.3)*.2,lerp(1.75,1.35,settle),lerp(3.4,7.2,settle)),V(camX+lerp(0,1.2,settle),lerp(1.45,.55,settle),lerp(0,-1.2,settle)));
 oceanU.uCam.value.copy(cam2.position);fill2.position.set(cam2.position.x-2,5,12);fill2.target.position.set(cam2.position.x+1,0,0);fill2.target.updateMatrixWorld();lt2.position.set(cam2.position.x+14,9,-18);lt2.target.position.set(cam2.position.x,0,0);lt2.target.updateMatrixWorld();
 return buoys.map(b=>{const p=b.position.clone().add(V(0,1.1,0)).project(cam2);return [(p.x*.5+.5)*1920,(-p.y*.5+.5)*1080,1,seg(bx,b.userData.x-6.5,b.userData.x-4.5)]});
}
function skyUpdate(T){const t=T-39.6;
 const prog=[seg(t,.3,.75),seg(t,.7,1.15),seg(t,1.15,1.6),seg(t,1.55,2.0),seg(t,2.05,2.55),seg(t,2.6,3.0),seg(t,2.6,3.0)];planeSheet.update(prog);planeSheet.opacity(1);
 const turn=eio(seg(t,3.0,3.5));
 // orientation: sheet faces camera (identity) -> flight pose rotation z -90deg then yaw/roll
 const fl=seg(t,3.4,6.4);const u=(eio(fl)*.85+fl*.15)*.62;
 let p=V(0,0,0),dir=V(1,0,0);if(t>3.4){const a=planePath(u),b=planePath(Math.min(1,u+.01));const k=eio(seg(t,3.4,3.9));p=a.clone().sub(planePath(0)).multiplyScalar(k);dir=b.clone().sub(a).normalize()}
 planeG.position.copy(p);
 const yaw=Math.atan2(-dir.z,dir.x),pitch=Math.asin(cl(dir.y,-1,1));const fk=seg(t,3.4,3.9);
 const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(lerp(0,-.35,turn),0,lerp(0,-Math.PI/2,turn)));
 const qf=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t*1.3)*.2*fk,yaw*fk,pitch*fk,'YZX'));
 planeG.quaternion.copy(qf.multiply(q));planeG.scale.setScalar(lerp(1.15,1.0,turn));
 dashes.forEach((m,i)=>{const uu=u-i*.006;if(t<3.6||uu<0){m.material.opacity=0;return}const a=planePath(uu).sub(planePath(0)),b=planePath(uu+.004).sub(planePath(0));m.position.copy(a);m.lookAt(a.clone().add(V(0,0,1)));m.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);m.material.opacity=(i%2?0:.85)*(1-i/70)});
 const ct=V(p.x*.75,p.y*.6+.1,0);camLook(cam3,V(ct.x-lerp(0,1.2,fk),ct.y+lerp(.1,.6,fk),lerp(2.9,7.5,seg(t,3.2,4.8))),V(ct.x+lerp(0,.4,fk),ct.y,0));
 clouds3.forEach(m=>m.lookAt(cam3.position));
}
window.gl3d={labels:null,ready:false,
 update(T){let scene,cam,bl=.0;this.labels=null;
  if(T<14.45){deskOpening(T);scene=WD;cam=camD;bl=0}
  else if(T>=25.6&&T<33.25){this.labels=oceanUpdate(T);scene=W2;cam=cam2;bl=.18}
  else if(T>=39.6&&T<46.05){skyUpdate(T);scene=W3;cam=cam3;bl=0}
  else if(T>=46.05&&T<56.1){deskPlan(T);scene=WD;cam=camD;bl=.55}
  else {techUpdate(T,T<18.7?'hero':T>=70.1?'end':'bg');scene=WT;cam=camT;bl=1.0}
  bloom.strength=bl;bloom.threshold=scene===WT?.18:scene===W2?.95:1.25;rpass.scene=scene;rpass.camera=cam;composer.render()}};
const chk=setInterval(()=>{if(pending.every(t=>t.image&&(t.image.complete||t.image.width))){clearInterval(chk);setTimeout(()=>{window.gl3d.ready=true},300)}},50);
