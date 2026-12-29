// ---------- Üç boyutlu savaş ----------
// Savaş açılınca haritanın o bölümü tek bir resme çizilir ve masa gibi yatırılır; savaşan iki il tabladan yükselir.
// Asıl SVG harita hiç eğilmez ve büyütülmez: eğilen yalnızca bu resimdir, telefonu yormaz.
// Herkeste açık gelir; Ayarlar'dan ya da ?3b=0 adresiyle kapatılır, ?3b=1 yeniden açar.
{const q=new URLSearchParams(location.search).get('3b');if(q==='1'||q==='0'){SET.tilt=q==='1';saveSet()}}
let terrainCv=null;
const tilt=(()=>{
 const A=40*Math.PI/180,C=Math.cos(A),S=Math.sin(A),LIFT=22,MAXPX=1900000;
 let v=null,wrap=null,cv=null,gone=0,lands={m:null,p:[]};
 const shapes=()=>{if(lands.m!==CUR)lands={m:CUR,p:MAP.map(m=>new Path2D(m.d))};return lands.p};
 // Düz ekran noktasının eğik masadaki yeri
 function project(x,y){
  const dx=x-v.ox,dy=y-v.oy,f=v.P/(v.P-dy*S);
  return [v.ox+dx*f,v.oy+dy*C*f];
 }
 function flat(x,y){ // project'in tersi
  const b=y-v.oy,dy=b*v.P/(C*v.P+b*S),f=v.P/(v.P-dy*S);
  return [v.ox+(x-v.ox)/f,v.oy+dy];
 }
 const at=i=>{const [x,y]=rotp(...MAP[i].c);return project((x-v.x)*v.k,(y-v.y)*v.k-LIFT)};
 function camera(ids,w,h){
  const p=ids.map(i=>rotp(...MAP[i].c)),dx=Math.abs(p[0][0]-p[1][0]),dy=Math.abs(p[0][1]-p[1][1]);
  const k=Math.min(36*base,Math.max(.35*base,Math.min((w-104)/Math.max(1,dx),(h-120)/Math.max(1,dy),Math.min(w,h)*.61/Math.max(1,Math.hypot(dx,dy)))));
  Object.assign(v,{k,ox:w/2,oy:h*.52,P:Math.max(700,h*1.9)});
  v.x=(p[0][0]+p[1][0])/2-v.ox/k;v.y=(p[0][1]+p[1][1])/2-v.oy/k;
 }
 const shade=(c,f)=>'rgb('+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*f)).join()+')';
 function draw(){
  const c=cv.getContext('2d'),P=shapes(),r=v.r,k=v.k,rot=ROT*Math.PI/180;
  const world=(lift=0)=>{c.setTransform(r*k,0,0,r*k,(-v.x*k-v.L)*r,(-v.y*k-v.T-lift)*r);if(ROT){c.translate(W/2,H/2);c.rotate(rot);c.translate(-W/2,-H/2)}};
  c.setTransform(1,0,0,1,0,0);c.fillStyle='rgb('+SEA_RGB.join()+')';c.fillRect(0,0,cv.width,cv.height);
  world();c.lineJoin='round';
  if(SEA&&SEA.m===CUR)c.drawImage(SEA.img,SEA.X0,SEA.Y0,SEA.SW,SEA.SH);
  // kıyı kalınlığı ve iller
  const all=new Path2D();P.forEach(p=>all.addPath(p));
  c.save();c.translate(0,6);c.fillStyle='#2b2114';c.fill(all);c.restore();
  P.forEach((p,i)=>{const o=st.owner[i];c.fillStyle=o<0?'#b8c6c9':st.players[o]?.color||'#8e7140';c.fill(p,'evenodd')});
  if(terrainCv)c.drawImage(terrainCv,0,0,W,H);
  c.fillStyle='#04121b';c.globalAlpha=.6;c.fill(all);c.globalAlpha=1;
  c.strokeStyle='#e9c67a';c.globalAlpha=.6;c.lineWidth=1.5/k;c.stroke(all);c.globalAlpha=1;
  c.strokeStyle='#f6d67a';c.lineWidth=2.6/k;KING.forEach(q=>q.o&&c.stroke(new Path2D(q.o)));
  // yükselen iki il: arkadaki önce çizilir, öndekinin yanağı onun üstüne gelir
  const ids=v.ids.slice().sort((a,b)=>rotp(...MAP[a].c)[1]-rotp(...MAP[b].c)[1]);
  world();c.shadowColor='#000c';c.shadowBlur=20*r;c.shadowOffsetY=9*r;c.fillStyle='#06131b';for(const i of ids)c.fill(P[i],'evenodd');c.shadowColor='transparent';
  for(const i of ids){
   const won=i===v.ids[1]&&v.taken,civ=won&&civOf(won.civ),art=civ&&loadArt(won.civ),col=won?won.color:st.players[st.owner[i]]?.color||'#b8c6c9',step=1/r;
   for(let h=0;h<LIFT;h+=step){world(h);const f=.3+.22*h/LIFT;c.fillStyle=shade(col,f);c.fill(P[i],'evenodd')}
   world(LIFT);c.save();c.clip(P[i],'evenodd');
   c.fillStyle=col;c.fill(P[i],'evenodd');if(terrainCv){c.globalAlpha=.8;c.drawImage(terrainCv,0,0,W,H);c.globalAlpha=1}
   if(!won){c.globalAlpha=.3;c.fillStyle='#0b1a26';c.fill(P[i],'evenodd');c.globalAlpha=1}
   if(civ){ // fethedilen ilin üstüne kazananın bayrağı serilir
    const b=regEl[i].getBBox(),low=Math.min(b.width,b.height),z=Math.min(low,Math.max(low*.5,(MAP[i].r||0)*2.1)),[x,y]=MAP[i].c;
    c.fillStyle=civ.bg;c.fillRect(b.x,b.y,b.width,b.height);
    if(art.complete&&art.naturalWidth){c.save();c.translate(x,y);c.rotate(-rot);c.drawImage(art,-z/2,-z/2,z,z);c.restore()}
    const g=c.createLinearGradient(b.x,b.y,b.x+b.width,b.y+b.height*.25);for(let q=0;q<7;q++)g.addColorStop(q/6,q%2?'rgba(0,0,0,.2)':'rgba(255,255,255,.16)');
    c.fillStyle=g;c.fillRect(b.x,b.y,b.width,b.height);
   }
   c.restore();
   c.lineWidth=5/k;c.strokeStyle='#1b1206';c.stroke(P[i]);c.lineWidth=2.8/k;c.strokeStyle='#ffe08a';c.stroke(P[i]);
  }
  if(!v.taken)arrow(c,r);
  // ufka doğru hafif pus
  c.setTransform(1,0,0,1,0,0);const top=(v.oy-v.T)*r,g=c.createLinearGradient(0,0,0,top);g.addColorStop(0,'#04121be0');g.addColorStop(.75,'#04121b00');c.fillStyle=g;c.fillRect(0,0,cv.width,top);
 }
 function arrow(c,r){
  const [[x,y],[X,Y]]=v.ids.map(i=>{const [a,b]=rotp(...MAP[i].c);return [(a-v.x)*v.k,(b-v.y)*v.k-LIFT]});
  const L=Math.hypot(X-x,Y-y)||1,ux=(X-x)/L,uy=(Y-y)/L,mx=(x+X)/2-uy*L*.2,my=(y+Y)/2+ux*L*.2,gap=Math.min(40,L*.28);
  const ax=x+ux*gap,ay=y+uy*gap,bx=X-ux*gap,by=Y-uy*gap,t=Math.atan2(by-my,bx-mx),hx=bx-Math.cos(t)*12,hy=by-Math.sin(t)*12;
  c.setTransform(r,0,0,r,-v.L*r,-v.T*r);c.lineCap='round';
  const line=()=>{c.beginPath();c.moveTo(ax,ay);c.quadraticCurveTo(mx,my,hx,hy);c.stroke()};
  c.strokeStyle='#0009';c.lineWidth=11;line();c.strokeStyle='#ff5a3c';c.lineWidth=6.5;c.setLineDash([13,11]);line();c.setLineDash([]);
  c.translate(bx,by);c.rotate(t);c.beginPath();c.moveTo(3,0);c.lineTo(-17,-11);c.lineTo(-17,11);c.closePath();c.fillStyle='#ff5a3c';c.strokeStyle='#0007';c.lineWidth=2;c.stroke();c.fill();
 }
 // Resmin düz haritayla üst üste geldiği duruş: açılış ve kapanış buradan geçer
 const lying=()=>{const k0=base*zoom,s=k0/v.k;return `translate(${s*v.ox+(v.x-V.x)*k0-v.ox}px,${s*v.oy+(v.y-V.y)*k0-v.oy}px) rotateX(0deg) scale(${s})`};
 const TABLE='translate(0px,0px) rotateX(40deg) scale(1)';
 function drop(){clearTimeout(gone);if(wrap)wrap.remove();if(cv)cv.width=cv.height=1;wrap=cv=null}
 function open(ids,w,h,full,instant){
  drop();
  try{
   v={ids,taken:false};camera(ids,w,h);
   const q=[[0,0],[w,0],[0,full],[w,full]].map(p=>flat(...p)),xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),m=14;
   v.L=Math.min(...xs)-m;v.T=Math.min(...ys)-m;const cw=Math.max(...xs)+m-v.L,ch=Math.max(...ys)+m-v.T;
   v.r=Math.min(2,window.devicePixelRatio||1,Math.sqrt(MAXPX/(cw*ch)));
   cv=document.createElement('canvas');cv.width=Math.ceil(cw*v.r);cv.height=Math.ceil(ch*v.r);
   cv.style.cssText=`left:${v.L}px;top:${v.T}px;width:${cw}px;height:${ch}px;transform-origin:${v.ox-v.L}px ${v.oy-v.T}px;transform:${instant?TABLE:lying()};opacity:${instant?1:0}`;
   draw();
   wrap=document.createElement('div');wrap.className='tiltBox';wrap.setAttribute('aria-hidden','true');
   wrap.style.perspective=v.P+'px';wrap.style.perspectiveOrigin=`${v.ox}px ${v.oy}px`;
   wrap.append(cv);box.append(wrap);box.classList.add('tilt');
   if(!instant){void cv.offsetWidth;cv.style.transition='transform .56s cubic-bezier(.3,.05,.2,1),opacity .15s linear';cv.style.transform=TABLE;cv.style.opacity=1}
   return true;
  }catch(e){console.warn('3B savaş açılamadı',e);v=null;drop();box.classList.remove('tilt');return false}
 }
 function close(){
  if(!v)return;
  box.classList.remove('tilt');
  if(cv&&!reduceM()){
   cv.style.transition='transform .3s ease-in,opacity .2s .1s linear';cv.style.transform=lying();cv.style.opacity=0;gone=setTimeout(drop,330);
  }else drop();
  v=null;
 }
 return {open,close,at,taken(color,civ){if(v&&cv){v.taken={color,civ};draw()}},on:()=>!!v,wanted:()=>SET.tilt!==false};
})();
