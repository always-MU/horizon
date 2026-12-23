// maps.json -> maps.js. Aynı çizimler bir kez yazılır, noktalar bir öncekine göre farkla saklanır. Kayıpsızdır.
const zlib=require('node:zlib');
const A=[];for(let c=35;c<127;c++)if(c!==92)A.push(String.fromCharCode(c));
const HALF=45; // ilk 45 simge son basamak, sonraki 45 devam basamağı
const num=n=>{let z=n<0?-2*n-1:2*n,s='';while(z>=HALF){s+=A[HALF+z%HALF];z=Math.floor(z/HALF)}return s+A[z]};
// d: yalnızca M/L/Z ve en çok bir ondalıklı mutlak noktalar. Uymayan yol olduğu gibi kalır.
function pack(d){
  if(!/^(M-?[\d.]+,-?[\d.]+(L-?[\d.]+,-?[\d.]+)*Z)+$/.test(d))return '='+d;
  for(const f of ['1','0']){
    let x=0,y=0,out=f;
    for(const ring of d.slice(1,-1).split('ZM')){
      const p=ring.split('L').map(q=>q.split(',').map(v=>Math.round(v*10)));
      out+=num(p.length);
      for(const [a,b] of p){out+=num(a-x)+num(b-y);x=a;y=b}
    }
    if(unpack(out)===d)return out;
  }
  return '='+d;
}
// Tarayıcıda da bu işlev çalışır.
function unpack(s){
  if(s[0]==='=')return s.slice(1);
  const fix=s[0]==='1';let i=1,x=0,y=0,out='';
  const num=()=>{let z=0,m=1;for(;;){let c=s.charCodeAt(i++);c-=c>92?36:35;if(c<45){z+=c*m;break}z+=(c-45)*m;m*=45}return z&1?-(z+1)/2:z/2};
  const str=v=>fix?(v/10).toFixed(1):String(v/10);
  while(i<s.length){const n=num();for(let k=0;k<n;k++){x+=num();y+=num();out+=(k?'L':'M')+str(x)+','+str(y)}out+='Z'}
  return out;
}
// Haritayı geri kuran istemci kodu: bir çizim ancak ilk kullanıldığında açılır.
function restore(data){
  const S=data.s,open=[],get=i=>open[i]??=unpack(S[i]);
  const lazy=(o,k)=>{const i=o[k];Object.defineProperty(o,k,{enumerable:true,configurable:true,get:()=>get(i)})};
  for(const m of Object.values(data.m)){m.P.forEach(p=>lazy(p,'d'));m.K.forEach(k=>k.o!=null&&lazy(k,'o'));if(m.bg)lazy(m,'bg')}
  return data.m;
}
// Harita seçme kartı için sadeleştirilmiş bölge çizimleri (kart en çok ~500 piksel).
function thumb(m){
  const tol=Math.max(m.W,m.H)/520;
  const dp=p=>{if(p.length<3)return p;const [a,b]=[p[0],p.at(-1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);let far=0,at=0;
    for(let i=1;i<p.length-1;i++){const e=L?Math.abs(dy*(p[i][0]-a[0])-dx*(p[i][1]-a[1]))/L:Math.hypot(p[i][0]-a[0],p[i][1]-a[1]);if(e>far){far=e;at=i}}
    return far>tol?dp(p.slice(0,at+1)).slice(0,-1).concat(dp(p.slice(at))):[a,b]};
  return m.K.map(k=>k.m.map(i=>m.P[i].d.slice(1,-1).split('ZM').map(r=>{
    const p=r.split('L').map(q=>q.split(',').map(Number)),h=p.length>>1;
    const q=dp(p.slice(0,h+1)).slice(0,-1).concat(dp(p.slice(h)));
    return q.length>2?'M'+q.map(v=>v.map(Math.round).join()).join('L')+'Z':''}).join('')).join(''));
}
function build(maps){
  maps=JSON.parse(JSON.stringify(maps).replace(/-0(?=[,LZ])/g,'0')); // -0 ile 0 aynı nokta
  const s=[],at=new Map(),put=d=>{if(!at.has(d)){at.set(d,s.length);s.push(pack(d))}return at.get(d)};
  const m={};
  for(const [id,o] of Object.entries(maps)){
    m[id]={...o,P:o.P.map(p=>({...p,d:put(p.d)})),K:o.K.map(k=>k.o==null?k:{...k,o:put(k.o)})};
    if(o.bg)m[id].bg=put(o.bg);
    if(!o.base&&!o.alt)m[id].th=thumb(o);
  }
  const js='window.HZMAPS=(()=>{'+unpack+restore+'return restore('+JSON.stringify({s,m})+')})();\n';
  // Yayına çıkmadan önce birebir aynı geri açıldığını doğrula.
  const w={};new Function('window',js)(w);
  const back=JSON.parse(JSON.stringify(w.HZMAPS));for(const k in back)delete back[k].th;
  if(JSON.stringify(back)!==JSON.stringify(maps))throw Error('Harita paketi kayıplı');
  return js;
}
module.exports=build;
if(require.main===module){const js=build(JSON.parse(require('node:fs').readFileSync(__dirname+'/maps.json')));console.log(js.length>>10,'KB ->',zlib.gzipSync(js).length>>10,'KB gzip')}
