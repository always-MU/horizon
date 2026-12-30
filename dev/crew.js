// ---------- Savaş figürleri ----------
// 3B savaşta iki ilin üstünde duran minyatürler: saldıranda komutan + 2 er, savunanda komutan + 1 er; sayı atılacak zar kadardır.
// Hareketsiz sahnede kare çizilmez. Namlu yerleri gövde merkezine göre.
const crew=(()=>{
 const MUZZLE={AS:[[89,-180],[97,-180],[78,-180]],DS:[[91,-129],[107,-129],[72,-129]]};
 let cv=null,c=null,s=null,raf=0,timers=[];
 function load(){infantry.load().then(ok=>{if(ok&&s&&!cv)build(true)})}
 const want=side=>side?Math.min(2,Math.max(0,st.armies[s.ids[1]])):Math.min(3,Math.max(1,st.armies[s.ids[0]]-1));
 // Dizilişteki yer: f düşmana doğru, l yana; harita eğik olduğundan dikey ölçü kısalır
 function place(side,n){
  const [p,q]=side?[s.pts[1],s.pts[0]]:s.pts,dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,v=Math.abs(uy),k=s.k;
  const F=side?[[-20*(1-v),n>1?-25:0],[22*(1-v),27]]:[[26,0],[-22+15*v,-(37+9*v)],[-45+38*v,37+9*v]];
  const [f,l]=F[Math.min(n?s.slot:0,F.length-1)];
  // Yatay cephede arka sıranın namlusu komutanın üstüne binmesin.
  const offset=!side&&v<.47 ? uy*26 : uy*f;
  return [p[0]+(ux*f-uy*l)*k,p[1]+(offset+ux*l)*.8*k];
 }
 function make(side,slot,n,now,delay){
  s.slot=slot;const [x,y]=place(side,n),[p,q]=side?[s.pts[1],s.pts[0]]:s.pts,dx=q[0]-p[0],dy=q[1]-p[1];
  return {side,slot,x,y,kind:(side?'D':'A')+(slot?'S':'C'),flip:dx<0,col:Math.round((90-Math.atan2(dy,Math.abs(dx))*180/Math.PI)/90),in:now+delay,act:0,shot:0,fall:0};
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
  if(infantry.ready())build(instant);else load();
 }
 function close(){timers.forEach(clearTimeout);timers=[];cancelAnimationFrame(raf);raf=0;if(cv){cv.remove();cv.width=cv.height=1}cv=c=s=null;box.classList.remove('crewOn')}
 const later=(f,ms)=>{const own=s;timers.push(setTimeout(()=>{if(own===s)f()},ms))};
 function run(){if(!raf&&cv)raf=requestAnimationFrame(frame)}
 // Namlu konumundan karşı mevziye giden kısa iz ve zeminde dağılan toz.
 function volley(u,age,size){
  const [mx,my]=MUZZLE[u.kind][u.col], k=s.k;
  const x=u.x+(u.flip?-mx:mx)*size,y=u.y+my*size;
  const target=s.pts[1-u.side],dx=target[0]-x+(u.slot===1?-13:13)*k,dy=target[1]-y-5*k;
  c.save();c.setTransform(s.r,0,0,s.r,0,0);
  if(age<155){
   const t=age/155,a=Math.max(0,t-.22);
   c.globalAlpha=.78*(1-t*t);c.lineCap='round';
   c.beginPath();c.moveTo(x+dx*a,y+dy*a);c.lineTo(x+dx*t,y+dy*t);
   c.strokeStyle='#eb972e';c.lineWidth=2.6*k;c.stroke();
   c.strokeStyle='#fff6c5';c.lineWidth=1.15*k;c.stroke();
  }else{
   const t=(age-155)/295;
   c.translate(x+dx,y+dy);c.scale(k,k);
   for(let j=-2;j<=2;j++){
    c.globalAlpha=.52*(1-t)**2;c.fillStyle=j%2?'#ffe1ac':'#967252';
    c.beginPath();c.arc(j*(1+6*t),-t*(14+j*j*3)+9*t*t,2+6*t,0,7);c.fill();
   }
  }
  c.restore();
 }
 function frame(now){
  raf=0;if(!s||!cv)return;let busyAnim=false;const still=reduceM();
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
  s.units=s.units.filter(u=>!u.fall||!still&&now-u.fall<460);
  if(!still)for(const u of s.units){
   const age=now-u.shot;
   if(u.slot&&u.shot&&!u.fall&&age>=0&&age<450){volley(u,age,.408*s.k);busyAnim=true}
  }
  for(const u of s.units.slice().sort((a,b)=>a.y-b.y)){
   let t=still?1:(now-u.in)/300;if(t<0){busyAnim=true;continue}if(t<1)busyAnim=true;t=Math.min(1,t);
   const e=1-(1-t)**3,pop=t<1?(1-e)*46:0,size=.408*s.k;let rot=0,al=Math.min(1,t*3),lunge=0,sink=0;
   if(u.fall){busyAnim=true;const q=Math.min(1,(now-u.fall)/460);rot=(u.flip?1:-1)*1.35*q*q;al=1-Math.max(0,q-.45)/.55;sink=3*q}
   let order=!still&&u.act>now;if(order){busyAnim=true;const q=1-(u.act-now)/u.len;lunge=Math.sin(Math.min(1,q*3.2)*Math.PI)*4}
   const elapsed=now-u.shot,shooting=!still&&u.shot&&elapsed>=0&&elapsed<135;
   const row=u.kind==='DS'?2:u.slot?1:0;
   const action=row===2||order||shooting?1:0;
   const img=infantry.frame(action,row,u.col,s.colors[u.side]);
   if(shooting&&u.slot){busyAnim=true;rot+=(u.flip?1:-1)*.04*Math.sin(Math.PI*elapsed/135);}
   if(order&&!u.slot)rot+=(u.flip?-1:1)*.025*Math.sin(Math.PI*(u.act-now)/u.len);
   c.setTransform(s.r,0,0,s.r,u.x*s.r,u.y*s.r);
   c.save();c.scale((row===2?31:23)*s.k,6*s.k);
   const shade=c.createRadialGradient(0,0,0,0,0,1);
   shade.addColorStop(0,'rgba(10,7,5,.7)');shade.addColorStop(1,'rgba(10,7,5,0)');
   c.globalAlpha=al;c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
   c.globalAlpha=al;c.translate(0,sink-pop*s.k-lunge*s.k);if(rot)c.rotate(rot);c.scale(u.flip?-size:size,size);
   c.imageSmoothingQuality='high';c.drawImage(img,-112,-226);
   const k=now-u.shot;if(u.shot&&k<0)busyAnim=true;
   if(shooting&&k<130&&MUZZLE[u.kind]&&!u.fall){busyAnim=true;
    const [mx,my]=MUZZLE[u.kind][u.col],R=18*(1-k/170);
    c.translate(mx,my);c.fillStyle='#ffd35a';c.beginPath();for(let i=0;i<10;i++){const q=i*Math.PI/5+k*.01,z=i%2?R*.42:R;c.lineTo(Math.cos(q)*z,Math.sin(q)*z)}c.fill();c.fillStyle='#fff';c.beginPath();c.arc(0,0,R*.33,0,7);c.fill()}
  }
  c.globalAlpha=1;if(busyAnim)run();
 }
 // Zar atılırken komutan emir verir, erler nişan alıp ateş eder
 function order(wait,quick){
  if(!s||!cv||reduceM())return;const now=performance.now()+wait;
  later(()=>{const t=performance.now(),len=quick?420:1900;for(const u of s.units)if(!u.fall){if(quick||u.act<=t){u.act=t+len;u.len=len}u.shot=t+(quick?40+u.slot*50+u.side*60:380+u.slot*120+u.side*170)}
   if(!quick)later(()=>{const t=performance.now();for(const u of s.units)if(!u.fall)u.shot=t+u.slot*90+u.side*130;run()},960);run()},Math.max(0,now-performance.now()));
 }
 // Kaybedilen birlik kadar figür düşer (önce erler), sonra eldeki birliğe göre sıra tamamlanır
 function hit(la,ld,quick){
  if(!s||!cv)return;const now=performance.now();
  [la,ld].forEach((n,side)=>{const live=s.units.filter(u=>u.side===side&&!u.fall).sort((a,b)=>b.slot-a.slot);
   for(const u of live.slice(0,n))if(u.slot||!want(side))u.fall=now});
  run();later(()=>sync(),quick?200:620);
 }
 // Figürlerin kapladığı yerler (kalabalıktan seyreğe bütün dizilişler): zarlar buralara düşmez
 function rects(){
  if(!s||!cv)return [];const out=[],k0=s.k;
  for(let side=0;side<2;side++)for(let n=want(side);n>0;n--)for(let k=0;k<n;k++){s.slot=k;const [x,y]=place(side,n);out.push([x-(k?46:34)*k0,y-90*k0,x+(k?46:34)*k0,y+10*k0])}
  return out;
 }
 return {load,open,rects,close,order,hit,on:()=>!!cv,// dizilişin en alttaki figürünün ayağından biraz aşağısı: etiket oraya oturur
  drop(side){const n=side?2:3;let y=0;for(let k=0;k<n;k++){s.slot=k;y=Math.max(y,place(side,n)[1]-s.pts[side][1])}return y+13*s.k}};
})();
