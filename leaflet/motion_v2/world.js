import * as THREE from './lib/three.module.js';

/* ---------------- helpers ---------------- */
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const seg=(t,a,b)=>cl((t-a)/(b-a));
const eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const eo=x=>1-Math.pow(1-x,3);
const lerp=(a,b,x)=>a+(b-a)*x;
let SEED=11;const rnd=()=>(SEED=(SEED*16807)%2147483647)/2147483647;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(1920,1080,false);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;

const loader=new THREE.TextureLoader();
function tex(url){const t=loader.load(url);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const imgs={};['p0','p1','p2','p3','p4','p5'].forEach(k=>imgs[k]=tex('a/'+k+'.png'));
const imgEls={};
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=src})}

function grainCanvas(w,h,base,amt=18,fibers=true){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 g.fillStyle=base;g.fillRect(0,0,w,h);
 const d=g.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){const n=(rnd()-.5)*amt;d.data[i]+=n;d.data[i+1]+=n;d.data[i+2]+=n}
 g.putImageData(d,0,0);
 if(fibers){g.globalAlpha=.06;g.strokeStyle='#000';for(let i=0;i<220;i++){g.beginPath();const x=rnd()*w,y=rnd()*h;g.moveTo(x,y);g.quadraticCurveTo(x+rnd()*30-15,y+rnd()*30-15,x+rnd()*60-30,y+rnd()*60-30);g.stroke()}g.globalAlpha=1}
 return c}
function cTex(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function paperMat(color,opts={}){return new THREE.MeshStandardMaterial({map:cTex(grainCanvas(512,512,color,opts.amt||16)),roughness:.92,metalness:0,side:THREE.DoubleSide,flatShading:true,vertexColors:!!opts.vc})}

/* ---------------- origami: triangle sets with assembly ---------------- */
class Origami{
 constructor(tris,mat,opts={}){
  this.base=tris;this.n=tris.length;this.wing=opts.wing||null;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.n*9),3));
  g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(this.n*6),2));
  const col=new Float32Array(this.n*9);for(let i=0;i<this.n;i++){const s=opts.shade?opts.shade(i):(0.88+rnd()*0.14);for(let k=0;k<9;k++)col[i*9+k]=s}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  this.geo=g;this.mesh=new THREE.Mesh(g,mat);this.mesh.castShadow=true;this.mesh.receiveShadow=true;
  // flat layout
  const W=opts.sheetW||3,H=opts.sheetH||2.1;const cols=Math.ceil(Math.sqrt(this.n*W/H)),rows=Math.ceil(this.n/cols);
  const order=[...Array(this.n).keys()].sort(()=>rnd()-.5);
  this.flat=[];this.delay=[];
  for(let i=0;i<this.n;i++){const j=order[i];const cx=-W/2+(j%cols+.5)*W/cols,cy=-H/2+(Math.floor(j/cols)+.5)*H/rows;
   this.flat.push({c:V(cx,cy,0),rot:rnd()*Math.PI*2});this.delay.push(rnd()*0.45)}
  this.uvScale=opts.uvScale||0.5;this.update(1,0);
 }
 current(t){ // final triangle positions (with wing flap)
  if(!this.wing)return this.base;
  return this.base.map((tr,i)=>{const w=this.wing(i,t);if(!w)return tr;return tr.map(p=>p.clone().sub(w.o).applyAxisAngle(w.ax,w.a).add(w.o))});
 }
 update(p,t,lift=0.6){
  const T=this.current(t);const pos=this.geo.attributes.position.array,uv=this.geo.attributes.uv.array;
  const q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),M=new THREE.Matrix4();
  for(let i=0;i<this.n;i++){
   const [a,b,c]=T[i];const e1=b.clone().sub(a);const L=e1.length();e1.normalize();
   const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();const e2=n.clone().cross(e1);
   const ac=c.clone().sub(a);const loc=[[0,0],[L,0],[ac.dot(e1),ac.dot(e2)]];
   const cen=[(loc[1][0]+loc[2][0])/3,(loc[2][1])/3];
   const k=eio(cl((p-this.delay[i])/0.55));
   let O,E1,E2;
   if(k>=1){O=a;E1=e1;E2=e2}else{
    M.makeBasis(e1,e2,n);q1.setFromRotationMatrix(M);
    const f=this.flat[i];const fe1=V(Math.cos(f.rot),Math.sin(f.rot),0),fn=V(0,0,1),fe2=fn.clone().cross(fe1);
    M.makeBasis(fe1,fe2,fn);q0.setFromRotationMatrix(M);
    const q=q0.clone().slerp(q1,k);E1=V(1,0,0).applyQuaternion(q);E2=V(0,1,0).applyQuaternion(q);
    const fO=f.c.clone().sub(fe1.clone().multiplyScalar(cen[0])).sub(fe2.clone().multiplyScalar(cen[1]));
    O=fO.lerp(a,k);O.z+=Math.sin(k*Math.PI)*lift;
   }
   for(let v=0;v<3;v++){const P=O.clone().add(E1.clone().multiplyScalar(loc[v][0])).add(E2.clone().multiplyScalar(loc[v][1]));
    pos[i*9+v*3]=P.x;pos[i*9+v*3+1]=P.y;pos[i*9+v*3+2]=P.z;
    const fp=T[i][v];uv[i*6+v*2]=fp.x*this.uvScale+.5;uv[i*6+v*2+1]=fp.y*this.uvScale+.5;}
  }
  this.geo.attributes.position.needsUpdate=true;this.geo.attributes.uv.needsUpdate=true;this.geo.computeVertexNormals();
 }
}
const mirrorZ=tris=>tris.map(t=>[t[0],t[2],t[1]].map(p=>V(p.x,p.y,-p.z)));
/* crane */
function craneTris(){
 const F=V(.55,0,0),K=V(-.55,0,0),Lz=V(0,-.04,.2),A=V(0,.36,0),Bt=V(0,-.3,0);
 const half=[[A,F,Lz],[A,Lz,K],[Bt,Lz,F],[Bt,K,Lz],
  [V(.32,.03,.05),V(.6,-.05,.0),V(1.02,.78,0)],[V(1.02,.78,0),V(1.2,.66,.0),V(1.0,.70,.03)],
  [V(-.32,.03,.05),V(-1.08,.74,0),V(-.6,-.05,0)],
  [V(.28,.2,.03),V(-.3,.2,.03),V(-.25,.16,1.35)],[V(.28,.2,.03),V(-.25,.16,1.35),V(.42,.13,.85)]];
 const right=mirrorZ(half);
 return {tris:[...half,...right],wingIdx:{L:[7,8],R:[16,17]}};
}
function boatTris(){
 const R1=V(-1.05,.36,0),R2=V(-.5,.12,.34),R3=V(.5,.12,.34),R4=V(1.05,.36,0),K1=V(-.55,-.26,0),K2=V(.55,-.26,0),I1=V(-.5,.02,0),I2=V(.5,.02,0);
 const half=[[R1,K1,R2],[R2,K1,R3],[R3,K1,K2],[R3,K2,R4],[R1,R2,I1],[R2,R3,I1],[R3,I2,I1],[R3,R4,I2],
  [V(-.5,.12,.035),V(0,.12,.07),V(0,.95,0)],[V(0,.12,.07),V(.5,.12,.035),V(0,.95,0)]];
 return [...half,...mirrorZ(half)];
}
function planeTris(){
 const N=V(1.25,0,0),S=V(-.9,.04,0);
 const half=[[N,S,V(-.92,.05,.42)],[N,V(-.92,.05,.42),V(-.98,.1,.9)],[N,V(-.9,.04,.02),V(-.9,-.24,.02)]];
 return [...half,...mirrorZ(half)];
}

/* ---------------- shared light rig ---------------- */
function lights(scene,dir=V(-4,6,6),col=0xfff1e0,int=2.4,amb=0.9){
 const h=new THREE.HemisphereLight(0xfff6ea,0xc9b8a2,amb);scene.add(h);
 const d=new THREE.DirectionalLight(col,int);d.position.copy(dir);d.castShadow=true;d.shadow.mapSize.set(2048,2048);
 const sc=d.shadow.camera;sc.left=-12;sc.right=12;sc.top=10;sc.bottom=-10;sc.near=.5;sc.far=60;d.shadow.bias=-0.0006;d.shadow.radius=6;
 scene.add(d);return d;
}

/* ================= W1 : paper world ================= */
const W1=new THREE.Scene();
{const c=document.createElement('canvas');c.width=16;c.height=512;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,512);
 gr.addColorStop(0,'#F4E8D8');gr.addColorStop(.55,'#F7E2C8');gr.addColorStop(1,'#F3CFA9');g.fillStyle=gr;g.fillRect(0,0,16,512);W1.userData.bgWorld=cTex(c);
 const c2=document.createElement('canvas');c2.width=16;c2.height=16;const g2=c2.getContext('2d');g2.fillStyle='#F4EEE5';g2.fillRect(0,0,16,16);W1.userData.bgVoid=cTex(c2);}
W1.background=W1.userData.bgVoid;
const cam1=new THREE.PerspectiveCamera(32,1920/1080,.1,200);
const sun1=lights(W1,V(-5,7,9),0xfff0dc,2.3,1.0);
// leaflet trifold
const leaf=new THREE.Group();W1.add(leaf);
const PH=2.122;
function panel(front,back){const g=new THREE.Group();
 const pg=new THREE.PlaneGeometry(1,PH);
 const m1=new THREE.MeshStandardMaterial({map:imgs[front],roughness:.85,side:THREE.FrontSide});
 const m2=new THREE.MeshStandardMaterial({map:imgs[back],roughness:.85,side:THREE.FrontSide});
 const a=new THREE.Mesh(pg,m1);const b=new THREE.Mesh(pg,m2);b.rotation.y=Math.PI;a.castShadow=b.castShadow=true;a.receiveShadow=b.receiveShadow=true;
 g.add(a,b);g.userData.mats=[m1,m2];return g}
const pL=new THREE.Group(),pR=new THREE.Group();
const panL=panel('p3','p2');panL.position.set(-.5,0,-.012);pL.add(panL);pL.position.x=-.5;
const panM=panel('p4','p1');
const panR=panel('p5','p0');panR.position.set(.5,0,-.006);pR.add(panR);pR.position.x=.5;
leaf.add(pL,panM,pR);
// crease overlay
const creaseC=document.createElement('canvas');creaseC.width=1536;creaseC.height=1086;
{const g=creaseC.getContext('2d');g.clearRect(0,0,1536,1086);g.lineWidth=3;
 const P=[[0,0],[1536,0],[1536,1086],[0,1086]],C=[768,543];
 const lines=[];for(let i=0;i<4;i++){lines.push([P[i],C])}
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;lines.push([C,[C[0]+Math.cos(a)*900,C[1]+Math.sin(a)*900]])}
 [[0,543,768,0],[768,0,1536,543],[1536,543,768,1086],[768,1086,0,543],[384,0,384,1086],[1152,0,1152,1086],[0,271,1536,271],[0,815,1536,815]].forEach(l=>lines.push([[l[0],l[1]],[l[2],l[3]]]));
 lines.forEach((l,i)=>{g.strokeStyle=i%3?'rgba(214,92,92,.75)':'rgba(70,80,96,.7)';g.setLineDash(i%2?[14,10]:[]);g.beginPath();g.moveTo(...l[0]);g.lineTo(...l[1]);g.stroke()});}
const creaseMat=new THREE.MeshBasicMaterial({map:cTex(creaseC),transparent:true,opacity:0,depthWrite:false});
const crease=new THREE.Mesh(new THREE.PlaneGeometry(3,PH),creaseMat);crease.position.z=.01;leaf.add(crease);
// floating crease squares (void)
const sqs=[];{for(let i=0;i<7;i++){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.drawImage(grainCanvas(256,256,'#EFE4D4',10,false),0,0);
 g.lineWidth=1.6;for(let k=0;k<14;k++){g.strokeStyle=k%2?'rgba(214,92,92,.55)':'rgba(70,80,96,.45)';g.beginPath();g.moveTo(rnd()*256,rnd()*256);g.lineTo(rnd()*256,rnd()*256);g.stroke()}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:cTex(c),roughness:.95,transparent:true,opacity:0,side:THREE.DoubleSide}));
 m.position.set((rnd()-.5)*12,(rnd()-.5)*5,-3-rnd()*6);m.userData.r=rnd()*6;m.scale.setScalar(.7+rnd()*.9);m.castShadow=true;W1.add(m);sqs.push(m)}}
// landscape layers
function ridgeCanvas(color,seed,amp,base,edge=true){
 const w=2048,h=640,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');SEED=seed;
 const ph=[rnd()*6,rnd()*6,rnd()*6];const yAt=x=>base+Math.sin(x*.0021+ph[0])*amp+Math.sin(x*.0057+ph[1])*amp*.45+Math.sin(x*.013+ph[2])*amp*.18;
 g.save();g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=6)g.lineTo(x,yAt(x)+(rnd()-.5)*3);g.lineTo(w,h);g.closePath();g.clip();
 g.drawImage(grainCanvas(w,h,color,14),0,0);
 const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,255,255,.10)');gr.addColorStop(1,'rgba(0,0,0,.10)');g.fillStyle=gr;g.fillRect(0,0,w,h);g.restore();
 if(edge){g.strokeStyle='rgba(255,252,245,.85)';g.lineWidth=5;g.beginPath();for(let x=0;x<=w;x+=6){const y=yAt(x)+1+(rnd()-.5)*4;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
 return c}
const LAY=[['#C8C3DE',101,70,260,-26,1.0],['#8E8FCB',202,90,300,-20,0.9],['#EAD9BF',303,60,360,-15,0.8],['#B5BE93',404,70,380,-10,0.7],['#8C9B67',505,55,430,-6,0.6]];
const layers=LAY.map(([col,sd,amp,base,z,sc],i)=>{const t=cTex(ridgeCanvas(col,sd,amp,base));
 const m=new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.5,roughness:.95});
 const w=(-z+12)*1.25*sc*1.6;const me=new THREE.Mesh(new THREE.PlaneGeometry(w,w*640/2048),m);
 me.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:.5});
 me.position.set(0,-3.2-i*0.25,z);me.castShadow=true;me.receiveShadow=true;me.userData.y0=me.position.y;W1.add(me);return me});
// sun
const sunDisc=new THREE.Mesh(new THREE.CircleGeometry(1.3,64),new THREE.MeshBasicMaterial({map:cTex(grainCanvas(256,256,'#E8562D',12,false)),transparent:true}));
sunDisc.position.set(-1.2,.9,-28);W1.add(sunDisc);
// clouds
function cloudCanvas(seed){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');SEED=seed;
 g.save();g.beginPath();for(let i=0;i<7;i++){const x=80+i*55+rnd()*20,y=150-Math.sin(i/6*Math.PI)*60-rnd()*20,r=40+rnd()*40;g.moveTo(x+r,y);g.arc(x,y,r,0,Math.PI*2)}g.rect(60,150,390,40);g.clip();g.drawImage(grainCanvas(512,256,'#FBF3E8',10),0,0);g.restore();return c}
const clouds=[];for(let i=0;i<6;i++){const t=cTex(cloudCanvas(900+i));const m=new THREE.Mesh(new THREE.PlaneGeometry(4,2),new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.4,roughness:1}));
 m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:.4});m.castShadow=true;
 m.position.set(-14+i*5.5,2.2+(i%3)*1.1,-12-(i%2)*6);m.userData.x0=m.position.x;m.scale.setScalar(.7+(i%3)*.3);W1.add(m);clouds.push(m)}
// confetti
const conf=[];const confCols=['#E8632B','#1C2636','#8E8FCB','#B5BE93','#EAD9BF'];
for(let i=0;i<46;i++){const g=i%2?new THREE.PlaneGeometry(.12,.12):new THREE.CircleGeometry(.08,3);
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:confCols[i%5],side:THREE.DoubleSide,roughness:.9}));
 m.position.set((rnd()-.5)*20,(rnd()-.5)*9,-2-rnd()*14);m.userData={r:rnd()*6,s:.2+rnd()*.5,x0:m.position.x,y0:m.position.y};W1.add(m);conf.push(m)}
// hero crane
const CR=craneTris();
function flap(idx){return (i,t)=>{const L=idx.L.includes(i),R=idx.R.includes(i);if(!L&&!R)return null;
 const a=Math.sin(t*5.2)*0.55+0.1;return {o:V(0,.2,0),ax:V(1,0,0),a:L?-a:a}}}
const craneMat=paperMat('#E8632B',{vc:true});
const crane=new Origami(CR.tris,craneMat,{wing:flap(CR.wingIdx),sheetW:3.2,sheetH:2.2,uvScale:.35});
const craneG=new THREE.Group();craneG.add(crane.mesh);W1.add(craneG);
// flock
const flock=[];const fcol=['#1C2636','#F3EBDD','#8E8FCB','#B5BE93','#F3EBDD','#1C2636','#E9A07A','#F3EBDD','#8E8FCB'];
for(let i=0;i<9;i++){const o=new Origami(CR.tris,paperMat(fcol[i],{vc:true}),{wing:flap(CR.wingIdx)});const g=new THREE.Group();g.add(o.mesh);g.scale.setScalar(.22+rnd()*.14);
 g.userData={o,ph:rnd()*6,y:(rnd()-.2)*3.2,z:-4-rnd()*8,sp:.5+rnd()*.5,x0:(rnd()-.5)*30};W1.add(g);flock.push(g)}
const trees=[];for(let i=0;i<9;i++){const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:i%2?'#3F5B3A':'#4D6B45',roughness:.9,flatShading:true});
 for(let k=0;k<2;k++){const c=new THREE.Mesh(new THREE.ConeGeometry(.22-k*.06,.5,5),m);c.position.y=.25+k*.28;c.castShadow=true;g.add(c)}
 g.position.set(-9+i*2.3+rnd(),-3.05,-4.5-rnd()*1.2);g.userData.y0=g.position.y;W1.add(g);trees.push(g)}

/* ================= W2 : ocean ================= */
const W2=new THREE.Scene();
{const c=document.createElement('canvas');c.width=16;c.height=512;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,512);
 gr.addColorStop(0,'#1E2B3E');gr.addColorStop(.35,'#3E4D66');gr.addColorStop(.62,'#9C8C8E');gr.addColorStop(.74,'#F2B17E');gr.addColorStop(.8,'#FFD7AE');gr.addColorStop(1,'#FFD7AE');g.fillStyle=gr;g.fillRect(0,0,16,512);W2.background=cTex(c);}
W2.fog=new THREE.Fog(0xC9A38A,40,150);
const cam2=new THREE.PerspectiveCamera(36,1920/1080,.1,400);
const sunDir2=V(.35,.09,-1).normalize();
const lt2=lights(W2,V(14,9,-18),0xffd2a8,2.4,.9);const fill2=new THREE.DirectionalLight(0xffe2c8,1.6);W2.add(fill2);W2.add(fill2.target);
const oceanU={uT:{value:0},uSun:{value:sunDir2},uCam:{value:V()}};
const ocean=new THREE.Mesh(new THREE.PlaneGeometry(400,300,320,240),new THREE.ShaderMaterial({uniforms:oceanU,
 vertexShader:`uniform float uT;varying vec3 vW;
 float H(vec2 p){float h=0.;h+=sin(dot(p,vec2(.12,.05))*1.6+uT*1.1)*.28;h+=sin(dot(p,vec2(-.07,.13))*2.3+uT*1.6)*.16;h+=sin(dot(p,vec2(.21,-.11))*3.4+uT*2.2)*.07;h+=sin(dot(p,vec2(.05,.31))*6.1+uT*3.1)*.035;return h;}
 void main(){vec3 p=position.xzy;p.z=-position.y;p.x=position.x;p.y=H(p.xz);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform vec3 uSun;uniform vec3 uCam;uniform float uT;varying vec3 vW;
 void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(n.y<0.)n=-n;
  float r1=sin(vW.x*3.1+uT*2.)*sin(vW.z*2.7-uT*1.7);n=normalize(n+vec3(r1*.05,0.,r1*.04));
  vec3 v=normalize(uCam-vW);float fr=pow(1.-max(dot(n,v),0.),4.);
  vec3 deep=vec3(.03,.10,.15),shal=vec3(.12,.29,.34),sky=vec3(.95,.66,.48);
  vec3 col=mix(deep,shal,clamp(vW.y*1.2+.4,0.,1.));col=mix(col,sky*.75,fr*.85);
  vec3 h=normalize(uSun+v);float sp=pow(max(dot(n,h),0.),260.)*6.+pow(max(dot(n,h),0.),30.)*.25;col+=vec3(1.,.85,.62)*sp;
  float d=length(uCam.xz-vW.xz);col=mix(col,vec3(.86,.62,.5),smoothstep(50.,150.,d));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`}));
ocean.frustumCulled=false;W2.add(ocean);
function radial(stops){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const gr=g.createRadialGradient(128,128,0,128,128,128);stops.forEach(s=>gr.addColorStop(s[0],s[1]));g.fillStyle=gr;g.fillRect(0,0,256,256);return cTex(c)}
const sunGlow=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.MeshBasicMaterial({map:radial([[0,'rgba(255,250,235,1)'],[.28,'rgba(255,236,200,1)'],[.34,'rgba(255,200,140,.55)'],[1,'rgba(255,170,110,0)']]),transparent:true,fog:false,depthWrite:false,blending:THREE.AdditiveBlending}));sunGlow.position.set(48,4.6,-140);W2.add(sunGlow);
const sunHalo=new THREE.Mesh(new THREE.PlaneGeometry(120,60),new THREE.MeshBasicMaterial({map:radial([[0,'rgba(255,190,130,.55)'],[.5,'rgba(255,160,110,.18)'],[1,'rgba(255,150,100,0)']]),transparent:true,fog:false,depthWrite:false}));sunHalo.position.set(48,4,-141);W2.add(sunHalo);
function waveH(x,z,t){const d=(a,b)=>x*a+z*b;let h=0;
 h+=Math.sin(d(.12,.05)*1.6+t*1.1)*.28;h+=Math.sin(d(-.07,.13)*2.3+t*1.6)*.16;h+=Math.sin(d(.21,-.11)*3.4+t*2.2)*.07;h+=Math.sin(d(.05,.31)*6.1+t*3.1)*.035;return h}
// note: shader uses p.z=-position.y and dot(p.xz) with p.z ; JS waveH uses world z -> matches with sign flip on z coefficients above
const boatTex=(()=>{const c=grainCanvas(1024,1024,'#FAF6EF',10);return c})();
const boatMat=paperMat('#FAF6EF',{vc:true});
const boat=new Origami(boatTris(),boatMat,{sheetW:2.6,sheetH:1.8,uvScale:.4});
const boatG=new THREE.Group();boatG.add(boat.mesh);W2.add(boatG);
const sheet2=new THREE.Mesh(new THREE.PlaneGeometry(1.25,1.25*PH),new THREE.MeshStandardMaterial({map:imgs.p0,roughness:.85,side:THREE.DoubleSide,transparent:true}));sheet2.castShadow=true;W2.add(sheet2);
const buoys=[];for(let i=0;i<4;i++){const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:'#E8632B',roughness:.6,flatShading:true});
 const b1=new THREE.Mesh(new THREE.CylinderGeometry(.32,.38,.32,10),m);const b2=new THREE.Mesh(new THREE.ConeGeometry(.22,.7,10),m);b2.position.y=.5;
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.33,.05,6,16),new THREE.MeshStandardMaterial({color:'#FFFFFF',roughness:.5}));ring.rotation.x=Math.PI/2;ring.position.y=.12;
 const lamp=new THREE.Mesh(new THREE.SphereGeometry(.08,8,8),new THREE.MeshBasicMaterial({color:'#FFE3B0'}));lamp.position.y=.9;
 [b1,b2].forEach(x=>{x.castShadow=true});g.add(b1,b2,ring,lamp);g.userData.x=6+i*7.5;g.userData.z=-2.2-(i%2)*1.6;W2.add(g);buoys.push(g)}
const wake=[];for(let i=0;i<26;i++){const m=new THREE.Mesh(new THREE.RingGeometry(.3,.38,24),new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;W2.add(m);wake.push(m)}
// dark paper clouds in sky
const darkClouds=[];for(let i=0;i<7;i++){const t=cTex(cloudCanvas(500+i));const m=new THREE.Mesh(new THREE.PlaneGeometry(40,18),new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.3,color:i%2?0x2E3B52:0x45536B,fog:false}));
 m.position.set(-120+i*45,24+(i%3)*9,-150-(i%2)*10);m.userData.x0=m.position.x;W2.add(m);darkClouds.push(m)}

/* ================= W3 : sky + plane ================= */
const W3=new THREE.Scene();
{const c=document.createElement('canvas');c.width=16;c.height=512;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,512);
 gr.addColorStop(0,'#86B7E3');gr.addColorStop(.55,'#CFE2F0');gr.addColorStop(1,'#F6E7D3');g.fillStyle=gr;g.fillRect(0,0,16,512);W3.background=cTex(c);}
const cam3=new THREE.PerspectiveCamera(38,1920/1080,.1,300);
lights(W3,V(-6,10,8),0xffffff,2.2,1.1);
const planeMat=paperMat('#FBF8F2',{vc:true});
const plane=new Origami(planeTris(),planeMat,{sheetW:2.6,sheetH:1.8,uvScale:.4,shade:i=>[1,.93,.8][i%3]});
const planeG=new THREE.Group();planeG.add(plane.mesh);W3.add(planeG);
const sheet3=new THREE.Mesh(new THREE.PlaneGeometry(1.25,1.25*PH),new THREE.MeshStandardMaterial({map:imgs.p3,roughness:.85,side:THREE.DoubleSide,transparent:true}));W3.add(sheet3);
const clouds3=[];for(let i=0;i<14;i++){const t=cTex(cloudCanvas(1300+i));const m=new THREE.Mesh(new THREE.PlaneGeometry(6,3),new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.4,side:THREE.DoubleSide,color:0xFFFFFF}));
 m.position.set(-25+rnd()*80,(i%2?-6:3)+rnd()*3,-14-rnd()*26);m.scale.setScalar(1.6+rnd()*1.6);m.receiveShadow=true;W3.add(m);clouds3.push(m)}
// paper city below
const city3=new THREE.Group();W3.add(city3);
for(let i=0;i<70;i++){const w=.6+rnd()*1.2,h=1+rnd()*4.5,d=.6+rnd()*1.2;const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:['#FBF7F0','#F1E6D6','#E9C9B0','#DCE3EA'][i%4],roughness:.95,flatShading:true}));
 m.position.set(-40+rnd()*120,-14+h/2,-45-rnd()*40);m.castShadow=true;m.receiveShadow=true;city3.add(m)}
const ground3=new THREE.Mesh(new THREE.PlaneGeometry(300,120),new THREE.MeshStandardMaterial({color:'#EFE3D2',roughness:1}));ground3.rotation.x=-Math.PI/2;ground3.position.y=-14;W3.fog=new THREE.Fog(0xEFE3D4,35,120);ground3.receiveShadow=true;W3.add(ground3);
const dashes=[];for(let i=0;i<70;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(.32,.07),new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));W3.add(m);dashes.push(m)}
function planePath(u){ // 3D path
 return V(lerp(-14,30,u),Math.sin(u*Math.PI*1.4)*2.2-0.6+u*1.5,-2-Math.sin(u*Math.PI)*4)}

/* ================= timeline (T) ================= */
export const TL={unfold:[0,2.6],pages:[2.6,5.6],crane:[5.6,8.2],hero:[8.2,11.6],ex1:[11.6,18.6],boat:[18.6,26.2],ex2:[26.2,32.6],plane:[32.6,38.7],plan:[38.6,48.2],ex3:[48.1,54.7],corp:[54.6,62.3],end:[62.2,68.4]};
export const DUR=68.4;
let lastScene=null;
function worldUpdate(T){
 // ---- leaflet
 const uf=T;
 const aL=Math.PI*(1-eio(seg(uf,.5,1.6))),aR=-Math.PI*(1-eio(seg(uf,1.2,2.4)));
 pL.rotation.y=aL;pR.rotation.y=aR;
 leaf.visible=T<7.4;
 // leaflet pose: lying in air, gently tilted; then camera pans pages
 const pan=seg(T,2.6,5.6);
 leaf.position.set(0,0,0);leaf.rotation.set(lerp(-.25,0,eio(seg(T,0,2.4))),lerp(.35,0,eio(seg(T,0,2.4))),lerp(.08,0,eio(seg(T,0,2.4))));
 creaseMat.opacity=seg(T,5.3,5.9)*(1-seg(T,6.4,6.9));
 const fadeLeaf=1-seg(T,6.2,6.9);[panL,panM,panR].forEach(p=>p.userData.mats.forEach(m=>{m.transparent=fadeLeaf<1;m.opacity=fadeLeaf}));
 // crease squares void
 sqs.forEach((m,i)=>{m.material.opacity=seg(T,.2+i*.1,1+i*.1)*(1-seg(T,6.5,7.6));m.rotation.set(Math.sin(T*.4+m.userData.r)*.4,T*.15+m.userData.r,Math.cos(T*.3+i)*.2);m.position.y+=0});
 // background switch void->world
 const wv=seg(T,5.9,7.6);W1.background=wv>.5?W1.userData.bgWorld:W1.userData.bgVoid;
 // landscape rise
 layers.forEach((m,i)=>{const r=eo(seg(T,6.0+i*.16,7.4+i*.16));m.position.y=m.userData.y0-(1-r)*12;m.visible=r>0});
 trees.forEach((g,i)=>{const r=eo(seg(T,7.0+i*.06,7.8+i*.06));g.position.y=g.userData.y0-(1-r)*5});
 const sr=eo(seg(T,6.4,7.6));sunDisc.position.y=lerp(-6,.9,sr);sunDisc.visible=sr>0;
 clouds.forEach((m,i)=>{m.visible=T>6.6;m.material.opacity=1;m.position.x=m.userData.x0+((T*.35*(1+i*.2))%30)-10;m.position.y=2.2+(i%3)*1.1+(1-eo(seg(T,6.6+i*.1,7.8+i*.1)))*8});
 conf.forEach((m,i)=>{const u=m.userData;m.visible=T>6.0;m.position.x=u.x0+Math.sin(T*.3+u.r)*1.5;m.position.y=((u.y0-T*u.s*.6)%9+9)%9-4.5;m.rotation.set(T*u.s*3+u.r,T*u.s*2,u.r)});
 flock.forEach((g,i)=>{const u=g.userData;g.visible=T>7.2;const x=((u.x0+T*u.sp*1.6+20)%40)-20;g.position.set(x,u.y+Math.sin(T*.9+u.ph)*.3,u.z);g.rotation.set(0,Math.PI*0+.15,Math.sin(T+u.ph)*.08);u.o.update(1,T*1.1+u.ph)});
 // crane assembly + flight
 const ca=seg(T,5.9,8.0);
 crane.mesh.visible=T>5.9;
 let flapT=T*(T>8?1:0.0);
 crane.update(eio(ca)*1.0,flapT,0.8);
 const fly=seg(T,8.0,11.6);
 const cpos=V(lerp(0,2.9,eio(seg(T,7.6,9))),lerp(0,-.15,eio(seg(T,7.6,9)))+Math.sin(T*1.6)*.12,lerp(0,0,1));
 craneG.position.copy(cpos);
 const cs=lerp(1.15,1.05,eio(seg(T,7.6,9)));craneG.scale.setScalar(cs);
 craneG.rotation.set(lerp(0,.12,seg(T,7.6,9))+Math.sin(T*1.3)*.04,lerp(0,-.55,eio(seg(T,7.4,9)))+Math.sin(T*.7)*.06,lerp(0,.06,seg(T,7.6,9)));
 // during explain/end: crane drifts upper right / flies across
 if(T>11.4&&T<62){craneG.position.set(lerp(2.9,6,seg(T,11.4,13))+Math.sin(T*.4)*.3,lerp(.4,1.6,seg(T,11.4,13))+Math.sin(T*1.6)*.12,-3);craneG.scale.setScalar(.7)}
 if(T>=62){const u=eio(seg(T,62.2,68.4));craneG.position.set(lerp(-7,4.2,u),lerp(-.6,-.1,u)+Math.sin(T*1.6)*.12,-.5);craneG.scale.setScalar(1.0);craneG.rotation.set(.12,-.45,.05)}
 // camera W1
 let cp=V(0,0,6.4),la=V(0,0,0);
 if(T<2.6){cp=V(lerp(.6,0,eio(seg(T,0,2.6))),lerp(.4,0,eio(seg(T,0,2.6))),lerp(5.2,6.2,eio(seg(T,0,2.6))))}
 else if(T<5.6){const p=eio(pan);const x=p<.5?lerp(-1,0,p*2):lerp(0,1,(p-.5)*2);cp=V(x,lerp(.1,-.05,p),lerp(3.3,3.0,p));la=V(x,lerp(.1,-.05,p),0);
  if(p>.85){const q=eio(seg(p,.85,1));cp.lerp(V(0,0,6.6),q);la.lerp(V(0,0,0),q)}}
 else if(T<9){cp=V(0,lerp(0,.3,seg(T,6,9)),lerp(6.6,9.5,eio(seg(T,5.8,8.6))));la=V(lerp(0,.6,seg(T,7.6,9)),lerp(0,.1,seg(T,6,9)),0)}
 else {cp=V(.6+Math.sin(T*.15)*.4,.3,9.5);la=V(.6,.1,0)}
 cam1.position.copy(cp);cam1.lookAt(la);
}
function oceanUpdate(T){
 const t=T-18.6;oceanU.uT.value=T;
 // sheet -> boat
 const asm=seg(t,.4,2.0);
 sheet2.material.opacity=1-seg(t,.7,1.1);sheet2.visible=t<1.2;
 const hover=V(0,1.6,0);
 sheet2.position.copy(hover);sheet2.rotation.set(-.2+Math.sin(t)*.05,.0,.05);
 boat.update(eio(asm),0,0.6);
 const sail=seg(t,2.2,7.6);const bx=lerp(0,28,eio(sail)*.6+sail*.4);
 const settle=eio(seg(t,1.6,2.4));
 const by=waveH(bx,0,T);
 const hx=(waveH(bx+.5,0,T)-waveH(bx-.5,0,T)),hz=(waveH(bx,.5,T)-waveH(bx,-.5,T));
 boatG.position.set(bx,lerp(hover.y,by+.08,settle),0);
 boatG.rotation.set(lerp(-.2,0,settle)+hz*.8*settle,lerp(0,-.12,settle),Math.atan(hx)*settle*.9);
 boatG.scale.setScalar(lerp(.95,1.0,settle));
 buoys.forEach((b,i)=>{const x=b.userData.x,z=b.userData.z;b.position.set(x,waveH(x,z,T)+.05,z);b.rotation.set((waveH(x,z+.4,T)-waveH(x,z-.4,T))*.6,0,-(waveH(x+.4,z,T)-waveH(x-.4,z,T))*.6)});
 wake.forEach((m,i)=>{const age=((t*6+i)%26)/26*3.0;const sx=bx-age*2.4;m.position.set(sx-.9,waveH(sx-.9,0,T)+.02,(i%2?.2:-.2));m.scale.setScalar(1+age*2.2);m.material.opacity=i%3?0:(settle*sail>0?Math.max(0,.16*(1-age/3))*seg(t,2.3,3):0)});
 darkClouds.forEach((m,i)=>{m.position.x=m.userData.x0+T*.8});
 const camX=lerp(0,bx,settle)+lerp(0,-.5,settle);
 cam2.position.set(camX-1.5+Math.sin(T*.3)*.3,lerp(2.6,1.35,settle)+Math.sin(T*.7)*.06,lerp(6.5,7.2,settle));
 cam2.lookAt(camX+1.2,lerp(1.3,.55,settle),-1.2);
 oceanU.uCam.value.copy(cam2.position);
 fill2.position.set(cam2.position.x-2,5,12);fill2.target.position.set(cam2.position.x+1,0,0);fill2.target.updateMatrixWorld();lt2.position.set(cam2.position.x+14,9,-18);lt2.target.position.set(cam2.position.x,0,0);lt2.target.updateMatrixWorld();
 // projected buoy screen positions for labels
 return buoys.map(b=>{const p=b.position.clone().add(V(0,1.1,0)).project(cam2);return [(p.x*.5+.5)*1920,(-p.y*.5+.5)*1080,bx>b.userData.x-6?1:0,seg(bx,b.userData.x-6.5,b.userData.x-4.5)]});
}
function skyUpdate(T){
 const t=T-32.6;
 sheet3.material.opacity=1-seg(t,.7,1.1);sheet3.visible=t<1.2;sheet3.position.set(0,0,0);sheet3.rotation.set(0,Math.sin(t)*.08,0.03);
 const asm=seg(t,.4,1.9);plane.update(eio(asm),0,0.5);
 const fl=seg(t,1.9,6.1);const u=eio(fl)*.85+fl*.15;
 let p=V(0,0,0),dir=V(1,0,0);
 if(t>1.9){const a=planePath(u*.62),b=planePath(Math.min(1,u*.62+.01));const k=eio(seg(t,1.9,2.5));p=V(0,0,0).lerp(a.clone().sub(planePath(0)).add(V(0,0,0)),k);dir=b.clone().sub(a).normalize()}
 planeG.position.copy(p);
 const yaw=Math.atan2(-dir.z,dir.x),pitch=Math.asin(cl(dir.y,-1,1));
 const roll=Math.sin(t*1.3)*.25*seg(t,2.2,3);
 planeG.rotation.set(roll,yaw*seg(t,1.9,2.6),pitch*seg(t,1.9,2.6),'YZX');
 planeG.scale.setScalar(lerp(1.1,1.0,seg(t,1.9,2.6)));
 // trail dashes
 dashes.forEach((m,i)=>{const back=i*.006;const uu=u*.62-back;if(t<2.2||uu<0){m.material.opacity=0;return}const a=planePath(uu).sub(planePath(0));const b=planePath(uu+.004).sub(planePath(0));m.position.copy(a);m.lookAt(a.clone().add(V(0,0,1)));m.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);m.material.opacity=(i%2?0:.85)*(1-i/70)});
 // camera follow
 const camT=V(p.x*.75,p.y*.6+.3,0);
 cam3.position.set(camT.x-1.2,camT.y+.6,lerp(5.4,7.5,seg(t,1.9,3.5)));cam3.lookAt(camT.x+.4,camT.y,0);
 clouds3.forEach((m,i)=>{m.lookAt(cam3.position)});
}
let curCam=cam1,curScene=W1;
window.gl3d={
 update(T){
  let S='w1';
  if(T>=18.6&&T<26.25)S='w2';else if(T>=32.6&&T<38.75)S='w3';
  if(S==='w1'){worldUpdate(T);curScene=W1;curCam=cam1;window.gl3d.labels=null}
  else if(S==='w2'){window.gl3d.labels=oceanUpdate(T);curScene=W2;curCam=cam2}
  else {skyUpdate(T);curScene=W3;curCam=cam3;window.gl3d.labels=null}
  renderer.render(curScene,curCam);
 },
 ready:false
};
// wait textures
const all=Object.values(imgs);
const check=setInterval(()=>{if(all.every(t=>t.image&&t.image.complete)){clearInterval(check);window.gl3d.ready=true}},50);
