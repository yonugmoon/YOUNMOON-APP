/* ================= A. LEAFLET UNFOLD → PLAN → 3D TWIN ================= */
const A=layer('A','radial-gradient(ellipse at 40% 35%,#FBF6EE 0%,#EFE5D7 60%,#E3D6C4 100%)');
A.innerHTML=`<div style="position:absolute;inset:-200px;background:repeating-linear-gradient(115deg,rgba(255,255,255,0) 0 260px,rgba(255,255,255,.35) 260px 330px,rgba(255,255,255,0) 330px 520px);filter:blur(30px)" id="aLight"></div>
<svg width="1920" height="1080" viewBox="0 0 1920 1080"><defs>
<filter id="aSh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter>
<filter id="aGl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="aHeat" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
</defs><g id="aW"></g></svg>
<div id="aCards"></div>
<div id="aT" style="position:absolute;left:110px;top:70px;opacity:0"><div style="font-size:28px;font-weight:700;color:#E8632B">kt MOS 북부 · 정보통신설비 유지관리</div><div style="font-size:60px;font-weight:800;color:#1C2636;margin-top:10px;letter-spacing:-0.045em">모든 점검은 <span style="color:#E8632B">도면 한 장</span>에서 시작합니다</div></div>
<div id="aS" style="position:absolute;left:112px;top:206px;display:flex;gap:12px;opacity:0"><span class="ach">① 리플렛 펼침</span><span class="ach">② 2D 평면도</span><span class="ach">③ 3D 디지털 트윈</span><span class="ach">④ 측정 데이터</span></div>`;
const aW=A.querySelector('#aW'),aCards=A.querySelector('#aCards'),aT=A.querySelector('#aT'),aS=A.querySelector('#aS');
const K=8.4,OX=960-(20)*0.866*K+40,OY=640-50*0.5*K;
const PJ=(x,y,z=0)=>[OX+(x-y)*0.866*K,OY+(x+y)*0.5*K-z*K];
const ps=a=>a.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
const AWALL=[[8,8,112,8,14],[8,8,8,72,14],[112,8,112,72,5],[8,72,112,72,5],[44,8,44,48,14],[80,8,80,72,14],[8,48,80,48,14],[80,36,112,36,14],[30,48,30,72,14],[58,48,58,72,14]];
const AROOM=[['사무공간',24,26],['MDF실',62,30],['서버실',96,22],['TPS실',96,56],['통신장비실',18,62],['복도',44,62],['방송실',69,62]];
const ARACK=[[50,14,5,7,12],[57,14,5,7,12],[64,14,5,7,12],[71,14,5,7,12],[86,13,5,7,13],[93,13,5,7,13],[100,13,5,7,13],[88,48,5,6,10],[96,48,5,6,10],[12,54,6,6,9],[64,52,7,5,7]];
const AHOT=[2,5,7,10];
const ACAB=[[[60,24],[60,42],[22,42],[22,20]],[[60,42],[96,42],[96,22]],[[96,42],[96,58]],[[60,42],[60,60],[16,60]],[[76,42],[76,62],[66,62]]];
const plen=pts=>{let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return L};
function partial(pts,f){const L=plen(pts)*f;const out=[pts[0]];let acc=0;for(let i=1;i<pts.length;i++){const s=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(acc+s>=L){const r=(L-acc)/s;out.push([lerp(pts[i-1][0],pts[i][0],r),lerp(pts[i-1][1],pts[i][1],r)]);return out}acc+=s;out.push(pts[i])}return out}
function imgQuad(href,A_,B_,D_,op){return `<image href="${href}" width="1" height="1" preserveAspectRatio="none" opacity="${op}" transform="matrix(${B_[0]-A_[0]},${B_[1]-A_[1]},${D_[0]-A_[0]},${D_[1]-A_[1]},${A_[0]},${A_[1]})"/>`}
function boxSVG(x,y,w,d,h,z0,cols,extra=''){const P=(a,b,c)=>PJ(a,b,c);
 const top=[P(x,y,z0+h),P(x+w,y,z0+h),P(x+w,y+d,z0+h),P(x,y+d,z0+h)];
 const fx=[P(x+w,y,z0),P(x+w,y+d,z0),P(x+w,y+d,z0+h),P(x+w,y,z0+h)];
 const fy=[P(x,y+d,z0),P(x+w,y+d,z0),P(x+w,y+d,z0+h),P(x,y+d,z0+h)];
 return `<g ${extra}><polygon points="${ps(fy)}" fill="${cols[0]}"/><polygon points="${ps(fx)}" fill="${cols[1]}"/><polygon points="${ps(top)}" fill="${cols[2]}"/></g>`}
const mix=(c1,c2,x)=>{const a=parseInt(c1.slice(1),16),b=parseInt(c2.slice(1),16);const r=Math.round(lerp(a>>16,b>>16,x)),g=Math.round(lerp(a>>8&255,b>>8&255,x)),bl=Math.round(lerp(a&255,b&255,x));return '#'+((1<<24)|(r<<16)|(g<<8)|bl).toString(16).slice(1)};
const CARDS=[[1390,300,'통신망 상태','적합 98.4%','#1E9E6A',[3,5,4,6,5,7,6,8]],[1480,560,'이상 발열 ΔT','22.0℃ 조치','#E8632B',[2,3,2,4,6,8,7,9]],[1380,800,'접지저항 B1 MDF','11.4Ω','#D9412B',[5,5,6,5,7,6,8,7]],[170,420,'광 수신 레벨','−4.2 dBm','#2F6FD6',[6,5,6,7,6,7,6,7]],[230,700,'점검 항목','875 / 875','#1C2636',[2,3,4,5,6,7,8,9]]];
CARDS.forEach(c=>{const pts=c[5].map((v,i)=>`${i*26},${60-v*6}`).join(' ');aCards.insertAdjacentHTML('beforeend',`<div class="acard" style="position:absolute;left:${c[0]}px;top:${c[1]}px;width:250px;padding:18px 20px 14px;background:rgba(255,255,255,.92);border-radius:18px;box-shadow:0 20px 40px rgba(60,40,20,.16);opacity:0"><div style="font-size:18px;font-weight:700;color:#5B6472">${c[2]}</div><div style="font-size:32px;font-weight:800;color:${c[4]};margin-top:2px">${c[3]}</div><svg width="210" height="64" style="position:static;display:block;margin-top:6px"><polyline points="${pts}" fill="none" stroke="${c[4]}" stroke-width="4" stroke-linejoin="round"/></svg></div>`)});
const aCardEls=[...aCards.children];
function renderA(t){
 vis(A,seg(t,-0.45,0.05)*(1-seg(t,9.15,9.65)));
 if(t>10||t<-0.5)return;
 A.querySelector('#aLight').style.transform=`translateX(${t*12}px)`;
 // camera
 const cam=eio(seg(t,0,9.5));
 aW.setAttribute('transform',`translate(960 600) scale(${lerp(1.08,0.98,cam)}) rotate(${lerp(-2,0,cam)}) translate(-960 -600)`);
 // fold angles
 const thR=Math.PI*(1-eio(seg(t,0.7,2.1))),thL=Math.PI*(1-eio(seg(t,1.2,2.5)));
 const lift=1+3*Math.sin(Math.PI*seg(t,0.7,2.5));
 let s='';
 // shadow
 const sh=[PJ(-2,-2),PJ(124,-2),PJ(124,84),PJ(-2,84)];s+=`<polygon points="${ps(sh)}" fill="#6B5A45" opacity=".22" filter="url(#aSh)" transform="translate(18,26)"/>`;
 const paperIn='#F8F3EA',paperOut='#F2EBDF';
 // left flap (under while folded)
 const L=(x,y)=>{const d=40-x;return PJ(40-d*Math.cos(thL),y,-d*Math.sin(thL)*0.98+0.01)};
 const lq=[L(0,0),L(40,0),L(40,80),L(0,80)];
 const R=(x,y)=>{const d=x-80;return PJ(80+d*Math.cos(thR),y,d*Math.sin(thR)+(thR>0.01?0.3:0))};
 const rq=[R(80,0),R(120,0),R(120,80),R(80,80)];
 const mid=[PJ(40,0),PJ(80,0),PJ(80,80),PJ(40,80)];
 const leftFace=`<polygon points="${ps(lq)}" fill="${thL>Math.PI/2?paperOut:paperIn}" stroke="#D9CDBB" stroke-width="1.2"/>`;
 if(thL>Math.PI/2) s+=leftFace;
 s+=`<polygon points="${ps(mid)}" fill="${paperIn}" stroke="#D9CDBB" stroke-width="1.2"/>`;
 if(thL<=Math.PI/2) s+=leftFace;
 // plan drawing on flat paper
 const flat=thR<0.02&&thL<0.02;
 const dr=seg(t,2.4,4.4);
 if(dr>0){
  let pl='';
  AWALL.forEach((w,i)=>{const f=eio(seg(dr,i*0.05,0.45+i*0.05));if(f<=0)return;const a=PJ(w[0],w[1]),b=PJ(lerp(w[0],w[2],f),lerp(w[1],w[3],f));pl+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#4A5560" stroke-width="3" stroke-linecap="round"/>`});
  // hatch grid
  const gf=seg(dr,0,0.3);for(let g=8;g<=112;g+=8){const a=PJ(g,8),b=PJ(g,72);pl+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#C9BFAF" stroke-width="0.8" opacity="${gf*.6}"/>`}
  for(let g=8;g<=72;g+=8){const a=PJ(8,g),b=PJ(112,g);pl+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#C9BFAF" stroke-width="0.8" opacity="${gf*.6}"/>`}
  AROOM.forEach((r,i)=>{const o=seg(dr,0.5+i*0.05,0.7+i*0.05);const p=PJ(r[1],r[2]);pl+=`<text x="${p[0]}" y="${p[1]}" font-size="20" font-weight="700" fill="#6A7480" text-anchor="middle" opacity="${o*(1-seg(t,6.2,7))}">${r[0]}</text>`});
  ACAB.forEach((c,i)=>{const f=eio(seg(dr,0.55+i*0.06,0.95));if(f<=0)return;pl+=`<polyline points="${ps(partial(c,f).map(p=>PJ(p[0],p[1])))}" fill="none" stroke="#5AA8A0" stroke-width="2.5" stroke-dasharray="8 6"/>`});
  // accent triangles
  const a1=[PJ(112,72),PJ(118,72),PJ(118,64)];pl+=`<polygon points="${ps(a1)}" fill="#E8632B" opacity="${seg(dr,.2,.5)}"/>`;
  const a2=[PJ(2,2),PJ(14,2),PJ(2,10)];pl+=`<polygon points="${ps(a2)}" fill="#E8632B" opacity="${seg(dr,.2,.5)}"/>`;
  s+=`<g opacity="${flat?1:0}">${pl}</g>`;
 }
 // right flap
 if(thR>Math.PI/2){s+=`<polygon points="${ps(rq)}" fill="${paperOut}" stroke="#D9CDBB" stroke-width="1.2"/>`+imgQuad('a/p2.png',R(120,0),R(80,0),R(120,80),1);}
 else s+=`<polygon points="${ps(rq)}" fill="${paperIn}" stroke="#D9CDBB" stroke-width="1.2"/>`;
 // fold creases
 if(flat){[[40],[80]].forEach(([x])=>{const a=PJ(x,0),b=PJ(x,80);s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#D2C4B0" stroke-width="1.5"/>`})}
 // 3D: walls + racks
 const ex=eio(seg(t,4.3,5.8));
 if(ex>0){
  const items=[];
  AWALL.forEach((w,i)=>{const h=w[4]*eob(seg(t,4.3+i*0.04,5.6+i*0.04));if(h<=0.01)return;
   const q=[PJ(w[0],w[1],0),PJ(w[2],w[3],0),PJ(w[2],w[3],h),PJ(w[0],w[1],h)];
   items.push({k:(w[0]+w[2])/2+(w[1]+w[3])/2-(w[4]<10?-40:0),svg:`<polygon points="${ps(q)}" fill="rgba(170,212,210,0.30)" stroke="#8FB5B2" stroke-width="1.6"/><line x1="${q[2][0]}" y1="${q[2][1]}" x2="${q[3][0]}" y2="${q[3][1]}" stroke="#E8F6F5" stroke-width="2.5"/>`})});
  ARACK.forEach((r,i)=>{const dt=5.3+i*0.09;const f=seg(t,dt,dt+0.6);if(f<=0)return;const z0=(1-eob(f))*28;
   const heat=AHOT.includes(i)?eio(seg(t,7.3+i*0.05,8.1+i*0.05)):0;
   const cols=[mix('#3A4048','#E0612A',heat),mix('#2A2F36','#C24E1E',heat),mix('#535B66','#FF9A5C',heat)];
   let g='';if(heat>0){const c=PJ(r[0]+r[2]/2,r[1]+r[3]/2,0);g+=`<ellipse cx="${c[0]}" cy="${c[1]}" rx="${46*heat}" ry="${24*heat}" fill="#FF7A3A" opacity="${.45*heat}" filter="url(#aHeat)"/>`}
   // led strip
   g+=boxSVG(r[0],r[1],r[2],r[3],r[4],z0,cols,`opacity="${seg(f,0,.3)}"`);
   const l1=PJ(r[0]+r[2],r[1]+1,z0+r[4]*0.8),l2=PJ(r[0]+r[2],r[1]+r[3]-1,z0+r[4]*0.8);g+=`<line x1="${l1[0]}" y1="${l1[1]}" x2="${l2[0]}" y2="${l2[1]}" stroke="${heat>0.5?'#FFE0C8':'#6CE3D2'}" stroke-width="2" opacity="${seg(f,.5,1)}"/>`;
   items.push({k:r[0]+r[2]/2+r[1]+r[3]/2+0.5,svg:g})});
  // glowing cables on floor (draw before items)
  const cg=seg(t,6.2,7.4);let cab='';
  if(cg>0)ACAB.forEach((c,i)=>{const f=eio(seg(cg,i*0.08,0.7+i*0.06));if(f<=0)return;const pts=partial(c,f).map(p=>PJ(p[0],p[1],0.3));cab+=`<polyline points="${ps(pts)}" fill="none" stroke="#38E0C8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" filter="url(#aGl)"/>`;
   const head=pts[pts.length-1];cab+=`<circle cx="${head[0]}" cy="${head[1]}" r="7" fill="#DFFFF9" filter="url(#aGl)"/>`});
  items.sort((a,b)=>a.k-b.k);
  s+=cab+items.map(i=>i.svg).join('');
 }
 aW.innerHTML=s;
 // cards
 aCardEls.forEach((c,i)=>{const f=eob(seg(t,7.6+i*0.15,8.3+i*0.15));c.style.opacity=seg(t,7.6+i*0.15,7.9+i*0.15);c.style.transform=`translateY(${(1-f)*40+Math.sin(t*1.5+i)*6}px) scale(${0.7+0.3*f})`});
 const ta=eo(seg(t,0.2,0.9));aT.style.opacity=ta;aT.style.transform=`translateY(${(1-ta)*30}px)`;
 aS.style.opacity=eo(seg(t,0.4,1.0));[...aS.children].forEach((c,i)=>{const on=t>[0,2.4,4.3,7.3][i];c.style.background=on?'#E8632B':'rgba(255,255,255,.7)';c.style.color=on?'#fff':'#8A919C'});
}
