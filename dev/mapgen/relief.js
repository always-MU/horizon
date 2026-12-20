// Gerçek yükselti verisinden (AWS Terrain Tiles, terrarium) her harita için fiziki harita dokusu üretir.
// Kullanım: node relief.js list > urls.txt ; (indir) ; node relief.js render
process.env.NOWRITE=1;
const fs=require('fs'),path=require('path');
const {PNG}=require('/home/user/build/node_modules/pngjs'),jpeg=require('/home/user/build/node_modules/jpeg-js');
const M=require('./all.js'),TD='/home/user/tiles',OUT=path.join(__dirname,'../../relief');
const mode=process.argv[2],only=process.argv[3];
const BOX={tr:[-5,15,75,62],us:[-175,-5,-20,80],ru:[-40,0,240,86],cn:[30,-15,180,80],eu:[-75,-5,125,86],wd:[-180,-60,180,85],in:[55,0,105,42],jp:[110,15,165,55],af:[-30,-45,65,45]};
const R=Math.PI/180;
function setup(id){const m=M[id],W=m.W,H=m.H,X0=-W*.35,Y0=-H*.45,SW=W*1.7,SH=H*1.9;
  const w=Math.round(Math.min(1600,SW/1.5)),h=Math.round(w*SH/SW),ppu=w/SW;
  const b=BOX[id],cl=(b[0]+b[2])/2,ca=(b[1]+b[3])/2,f=m._fwd,p0=f([cl,ca]),p1=f([cl+1,ca]),p2=f([cl,ca+1]);
  const upd=Math.max(Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),Math.hypot(p2[0]-p0[0],p2[1]-p0[1]));
  const dpp=1/(upd*ppu),z=Math.max(2,Math.min(7,Math.round(Math.log2(360/(256*dpp)))));
  return{m,W,H,X0,Y0,SW,SH,w,h,ppu,dpp,z,b,f}}
const tileOf=(lon,lat,z)=>{lon=((lon+180)%360+360)%360-180;const n=2**z,x=(lon+180)/360*n,la=Math.max(-85,Math.min(85,lat))*R,y=(1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n;return[x,y]};
function walk(S,cb){const st=S.dpp*.45;const[x0,y0,x1,y1]=S.b;
  for(let la=y0;la<=y1;la+=st){const cs=Math.max(.05,Math.cos(la*R));for(let lo=x0;lo<=x1;lo+=st/ Math.max(.35,cs)*.9){const[px,py]=S.f([lo,la]);const X=Math.floor((px-S.X0)*S.ppu),Y=Math.floor((py-S.Y0)*S.ppu);if(X<0||Y<0||X>=S.w||Y>=S.h)continue;cb(lo,la,X,Y)}}}
const ids=only?only.split(','):Object.keys(M);
if(mode==='list'){const need=new Set();for(const id of ids){const S=setup(id);console.error(id,'z',S.z,'w',S.w,S.h,'dpp',S.dpp.toFixed(3));walk(S,(lo,la)=>{const[x,y]=tileOf(lo,la,S.z);need.add(`${S.z}/${Math.floor(x)}/${Math.floor(y)}`)})}
  for(const t of need)if(!fs.existsSync(`${TD}/${t}.png`))console.log(t);process.exit(0)}
// render
const cache={};function tile(k){if(k in cache)return cache[k];let v=null;try{v=PNG.sync.read(fs.readFileSync(`${TD}/${k}.png`))}catch(e){}return cache[k]=v}
function elev(lo,la,z){const[x,y]=tileOf(lo,la,z),tx=Math.floor(x),ty=Math.floor(y),t=tile(`${z}/${tx}/${ty}`);if(!t)return 0;const px=Math.min(255,Math.floor((x-tx)*256)),py=Math.min(255,Math.floor((y-ty)*256)),i=(py*256+px)*4,d=t.data;return d[i]*256+d[i+1]+d[i+2]/256-32768}
// soluk fiziki harita renkleri (oyundaki zeytin/toprak tonlarıyla uyumlu)
const HY=[[-50,[112,128,92]],[0,[118,134,94]],[200,[134,144,100]],[600,[156,152,108]],[1200,[160,140,102]],[2000,[146,124,96]],[3000,[138,124,110]],[4500,[196,192,184]],[6000,[226,224,220]]];
const hy=e=>{for(let k=1;k<HY.length;k++)if(e<=HY[k][0]){const[a,c0]=HY[k-1],[b,c1]=HY[k],f=Math.max(0,(e-a)/(b-a));return c0.map((v,j)=>v+(c1[j]-v)*f)}return HY[HY.length-1][1]};
fs.mkdirSync(OUT,{recursive:true});
for(const id of ids){const S=setup(id),N=S.w*S.h,E=new Float32Array(N),C=new Uint16Array(N),LA=new Float32Array(N);
  walk(S,(lo,la,X,Y)=>{const i=Y*S.w+X;E[i]+=elev(lo,la,S.z);C[i]++;LA[i]=la});
  for(let i=0;i<N;i++)E[i]=C[i]?E[i]/C[i]:NaN;
  for(let it=0;it<6;it++)for(let i=0;i<N;i++)if(isNaN(E[i])){const x=i%S.w;let s=0,n=0;for(const j of [i-1,i+1,i-S.w,i+S.w])if(j>=0&&j<N&&!isNaN(E[j])&&Math.abs((j%S.w)-x)<=1){s+=E[j];n++}if(n)E[i]=s/n}
  for(let i=0;i<N;i++)if(isNaN(E[i]))E[i]=0;
  // gölgelendirme: metre/piksel, harita ölçeğine göre biraz abartılı
  const mpp=S.dpp*111000,ex=Math.min(14,Math.max(2.2,mpp/1100));
  const col=Buffer.alloc(N*4),sh=Buffer.alloc(N*4);
  const az=315*R,al=42*R,lx=Math.sin(az)*Math.cos(al),ly=-Math.cos(az)*Math.cos(al),lz=Math.sin(al);
  for(let y=0;y<S.h;y++)for(let x=0;x<S.w;x++){const i=y*S.w+x,e=Math.max(0,E[i]);
    const g=(xx,yy)=>Math.max(0,E[Math.min(S.h-1,Math.max(0,yy))*S.w+Math.min(S.w-1,Math.max(0,xx))]);
    const dx=((g(x+1,y-1)+2*g(x+1,y)+g(x+1,y+1))-(g(x-1,y-1)+2*g(x-1,y)+g(x-1,y+1)))/(8*mpp)*ex,dy=((g(x-1,y+1)+2*g(x,y+1)+g(x+1,y+1))-(g(x-1,y-1)+2*g(x,y-1)+g(x+1,y-1)))/(8*mpp)*ex;
    const nl=Math.hypot(dx,dy,1),s=(-dx*lx-dy*ly+lz)/nl,flat=lz,d=s-flat;
    let c=hy(e);const la=Math.abs(LA[i]);
    // kutup buzulları ve yüksek enlem karları
    const ice=Math.min(1,Math.max(0,(la-62)/6)*Math.min(1,e/600)+Math.max(0,(la-75)/5));if(ice>0)c=c.map((v,j)=>v+([214,220,222][j]-v)*Math.min(1,ice));
    const k=.9+d*.95;const j=i*4;
    col[j]=Math.max(0,Math.min(255,c[0]*k*.9));col[j+1]=Math.max(0,Math.min(255,c[1]*k*.9));col[j+2]=Math.max(0,Math.min(255,c[2]*k*.9));col[j+3]=255;
    const v=Math.max(0,Math.min(255,128+d*230));sh[j]=sh[j+1]=sh[j+2]=v;sh[j+3]=255}
  fs.writeFileSync(`${OUT}/${id}.jpg`,jpeg.encode({data:col,width:S.w,height:S.h},80).data);
  fs.writeFileSync(`${OUT}/${id}-s.jpg`,jpeg.encode({data:sh,width:S.w,height:S.h},80).data);
  console.error(id,'done',S.w,S.h,'z',S.z,'ex',ex.toFixed(1));
}
