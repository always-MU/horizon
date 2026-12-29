// ---------- Savaş figürleri ----------
// 3B savaşta iki ilin üstünde duran minyatürler: saldıranda komutan + 2 er, savunanda komutan + 1 er; sayı atılacak zar kadardır.
// Resim (assets/campaign/figur.webp) kendi 3B modelimizden çizildi: 5 yön (önden arkaya) x 7 duruş, altta aynı düzende üniforma maskesi.
// Kendi tuvalinde ve yalnız hareket varken çizilir; dururken hiç iş yapmaz.
const crew=(()=>{
 const SRC='assets/campaign/figur.webp?v=1',CW=176,CH=200,FOOT=162,U=CH/2.62,EL=33*Math.PI/180;
 // duruş sıraları: [bekler, emir/nişan], namlu ucu (yalnız erler)
 const POSE={AC:[0,1],AS:[2,3],DC:[4,5],DS:[6,6]},MUZZLE={AS:[1.1,1.45],DS:[.98,1.08]};
 let art=null,state=0,cv=null,c=null,s=null,raf=0,timers=[];
 const tinted=new Map();
 function load(){if(state)return;state=1;const im=new Image();const ok=a=>{art=a;state=2;if(s&&!cv)build(true)};im.onload=()=>window.createImageBitmap?createImageBitmap(im).then(ok,()=>ok(im)):ok(im);im.onerror=()=>{state=0};im.src=SRC}
 // Üniforma oyuncu renginin koyusu: aynı renkteki toprağın üstünde kaybolmasın
 const cloth=c=>'rgb('+[1,3,5].map((i,n)=>Math.round(parseInt(c.slice(i,i+2),16)*.5+[24,27,31][n])).join()+')';
 function sprite(row,col,color){
  const key=row+'/'+col+color;let q=tinted.get(key);if(q)return q;
  if(tinted.size>60)tinted.clear();
  q=document.createElement('canvas');q.width=CW;q.height=CH;const g=q.getContext('2d'),m=document.createElement('canvas');m.width=CW;m.height=CH;const h=m.getContext('2d');
  h.drawImage(art,col*CW,(7+row)*CH,CW,CH,0,0,CW,CH);h.globalCompositeOperation='source-in';h.fillStyle=cloth(color);h.fillRect(0,0,CW,CH);
  g.drawImage(art,col*CW,row*CH,CW,CH,0,0,CW,CH);g.globalCompositeOperation='multiply';g.drawImage(m,0,0);
  tinted.set(key,q);return q;
 }
 const want=side=>side?Math.min(2,Math.max(0,st.armies[s.ids[1]])):Math.min(3,Math.max(1,st.armies[s.ids[0]]-1));
 // Dizilişteki yer: f düşmana doğru, l yana; harita eğik olduğundan dikey ölçü kısalır
 function place(side,n){
  const [p,q]=side?[s.pts[1],s.pts[0]]:s.pts,dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,v=Math.abs(uy),k=s.k;
  const F=side?[[-20*(1-v),n>1?-25:0],[22*(1-v),27]]:[[15,0],[-32+25*v,-(29+17*v)],[-32+25*v,29+17*v]];
  const [f,l]=F[Math.min(n?s.slot:0,F.length-1)];
  return [p[0]+(ux*f-uy*l)*k,p[1]+(uy*f+ux*l)*.8*k];
 }
 function make(side,slot,n,now,delay){
  s.slot=slot;const [x,y]=place(side,n),[p,q]=side?[s.pts[1],s.pts[0]]:s.pts,dx=q[0]-p[0],dy=q[1]-p[1];
  return {side,slot,x,y,kind:(side?'D':'A')+(slot?'S':'C'),flip:dx<0,col:Math.round((90-Math.atan2(dy,Math.abs(dx))*180/Math.PI)/45),in:now+delay,act:0,shot:0,fall:0};
 }
 function sync(delay=0){
  if(!s||!cv||st!==s.game)return;const now=performance.now();
  for(let side=0;side<2;side++){
   const n=want(side),live=s.units.filter(u=>u.side===side&&!u.fall);
   for(const u of live)if(u.slot>=n)u.fall=now;
   for(let k=0;k<n;k++){const u=live.find(x=>x.slot===k);if(!u)s.units.push(make(side,k,n,now,delay+k*70));else{s.slot=k;[u.x,u.y]=place(side,n)}}
  }
  run();
 }
 function build(instant){
  const r=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1300000/Math.max(1,s.w*s.h)));
  cv=document.createElement('canvas');cv.className='crewCv';cv.setAttribute('aria-hidden','true');cv.width=Math.round(s.w*r);cv.height=Math.round(s.h*r);cv.style.height=s.h+'px';
  c=cv.getContext('2d');s.r=r;s.units=[];$('frontA').before(cv);box.classList.add('crewOn');sync(instant?-9999:430);frontDice.labels();
 }
 function open(ids,w,h,colors,instant){
  close();const pts=ids.map(tilt.at),L=Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1]);
  s={ids,w,h,colors,game:st,pts,k:Math.max(.55,Math.min(1.25,L/235,w/370,h/330))};
  if(art)build(instant);else load();
 }
 function close(){timers.forEach(clearTimeout);timers=[];cancelAnimationFrame(raf);raf=0;if(cv){cv.remove();cv.width=cv.height=1}cv=c=s=null;box.classList.remove('crewOn')}
 const later=(f,ms)=>{const own=s;timers.push(setTimeout(()=>{if(own===s)f()},ms))};
 function run(){if(!raf&&cv)raf=requestAnimationFrame(frame)}
 function frame(now){
  raf=0;if(!s||!cv)return;let busyAnim=false;const still=reduceM();
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
  s.units=s.units.filter(u=>!u.fall||!still&&now-u.fall<460);
  for(const u of s.units.slice().sort((a,b)=>a.y-b.y)){
   let t=still?1:(now-u.in)/300;if(t<0){busyAnim=true;continue}if(t<1)busyAnim=true;t=Math.min(1,t);
   const e=1-(1-t)**3,pop=t<1?(1-e)*46:0,size=.58*s.k;let rot=0,al=Math.min(1,t*3),lunge=0,sink=0;
   if(u.fall){busyAnim=true;const q=Math.min(1,(now-u.fall)/460);rot=(u.flip?1:-1)*1.35*q*q;al=1-Math.max(0,q-.45)/.55;sink=3*q}
   let order=u.act>now;if(order){busyAnim=true;const q=1-(u.act-now)/u.len;lunge=Math.sin(Math.min(1,q*3.2)*Math.PI)*4}
   const [row0,row1]=POSE[u.kind],img=sprite(order?row1:row0,u.col,s.colors[u.side]);
   c.setTransform(s.r,0,0,s.r,u.x*s.r,u.y*s.r);
   c.globalAlpha=al*.5;c.fillStyle='#000';c.beginPath();c.ellipse(5*s.k,5*s.k,(u.kind==='DS'?36:29)*s.k,17*s.k,0,0,7);c.fill();
   c.globalAlpha=al;c.translate(0,sink-pop*s.k-lunge*s.k);if(rot)c.rotate(rot);c.scale(u.flip?-size:size,size);
   c.imageSmoothingQuality='high';c.drawImage(img,-CW/2,-FOOT);
   const k=now-u.shot;if(u.shot&&k<0)busyAnim=true;
   if(u.shot&&k>=0&&k<130&&MUZZLE[u.kind]&&!u.fall){busyAnim=true;
    const a=(-90+45*u.col)*Math.PI/180,[X,Y]=MUZZLE[u.kind],mx=Math.cos(a)*X*U,my=-(Y*Math.cos(EL)+Math.sin(a)*X*Math.sin(EL))*U,R=17*(1-k/170);
    c.translate(mx,my);c.fillStyle='#ffd35a';c.beginPath();for(let i=0;i<10;i++){const q=i*Math.PI/5+k*.01,z=i%2?R*.42:R;c.lineTo(Math.cos(q)*z,Math.sin(q)*z)}c.fill();c.fillStyle='#fff';c.beginPath();c.arc(0,0,R*.33,0,7);c.fill()}
  }
  c.globalAlpha=1;if(busyAnim)run();
 }
 // Zar atılırken komutan emir verir, erler nişan alıp ateş eder
 function order(wait,quick){
  if(!s||!cv||reduceM())return;const now=performance.now()+wait;
  later(()=>{const t=performance.now(),len=quick?420:1900;for(const u of s.units)if(!u.fall){if(u.act<=t){u.act=t+len;u.len=len}u.shot=t+(quick?70:380)+u.slot*120+u.side*170}
   if(!quick)later(()=>{const t=performance.now();for(const u of s.units)if(!u.fall)u.shot=t+u.slot*90+u.side*130},760);run()},Math.max(0,now-performance.now()));
 }
 // Kaybedilen birlik kadar figür düşer (önce erler), sonra eldeki birliğe göre sıra tamamlanır
 function hit(la,ld,quick){
  if(!s||!cv)return;const now=performance.now();
  [la,ld].forEach((n,side)=>{const live=s.units.filter(u=>u.side===side&&!u.fall).sort((a,b)=>b.slot-a.slot);
   for(const u of live.slice(0,n))if(u.slot||!want(side))u.fall=now});
  run();later(()=>sync(),quick?200:620);
 }
 // Figürlerin kapladığı yerler (kalabalıktan seyreğe bütün dizilişler): zar tepsisi buralara konmaz
 function rects(){
  if(!s||!cv)return [];const out=[],z=.58*s.k;
  for(let side=0;side<2;side++)for(let n=want(side);n>0;n--)for(let k=0;k<n;k++){s.slot=k;const [x,y]=place(side,n);out.push([x-46*z*1.25,y-152*z,x+46*z*1.25,y+30*z])}
  return out;
 }
 return {load,open,rects,close,order,hit,on:()=>!!cv,// dizilişin en alttaki figürünün ayağından biraz aşağısı: etiket oraya oturur
  drop(side){const n=side?2:3;let y=0;for(let k=0;k<n;k++){s.slot=k;y=Math.max(y,place(side,n)[1]-s.pts[side][1])}return y+13*s.k}};
})();
