// Türkiye'nin küçük ve orta boyları: komşu iller aynı coğrafi bölge içinde birleşir, bölge en bilinen ilinin adını alır.
// Kullanım: node dev/mapgen/tr.js  (dev/maps.json içindeki tr_s ve tr_m haritalarını yeniler, 81 illik tr'ye dokunmaz)
// UFUK'un şartı: Mersin ve Ordu her boyda adıyla bulunur.
const fs=require('fs'),path=require('path');
const{placeLabels,area,pc,dRing}=require('./genmaps');
// Ad:katılan iller. Yazılmayan iller tek başına kalır (yalnız orta boyda).
const PLAN={
 s:'İstanbul:Tekirdağ,Edirne,Kırklareli Bursa:Bilecik,Yalova,Kocaeli,Sakarya Balıkesir:Çanakkale İzmir:Manisa Muğla:Aydın,Denizli Afyon:Kütahya,Uşak Antalya:Isparta,Burdur Mersin Adana:Osmaniye,Hatay Kahramanmaraş '+
   'Ankara:Çankırı Konya:Karaman Eskişehir Kayseri:Nevşehir,Niğde,Aksaray Sivas Yozgat:Kırşehir,Kırıkkale Zonguldak:Bartın,Karabük,Bolu,Düzce Kastamonu:Sinop Samsun:Amasya,Çorum Ordu:Giresun,Tokat Trabzon:Rize,Artvin,Gümüşhane,Bayburt '+
   'Erzurum:Erzincan Kars:Ardahan,Iğdır,Ağrı Van:Hakkari Malatya:Elazığ,Tunceli Muş:Bitlis,Bingöl Gaziantep:Kilis,Adıyaman Şanlıurfa Diyarbakır:Batman Mardin:Siirt,Şırnak',
 m:'İstanbul:Tekirdağ Edirne:Kırklareli Kocaeli:Sakarya,Yalova Bursa:Bilecik Balıkesir Çanakkale İzmir Manisa:Uşak Aydın Muğla Denizli Kütahya Afyon Antalya Isparta:Burdur Mersin Adana Hatay:Osmaniye Kahramanmaraş '+
   'Ankara Konya Karaman Eskişehir Kayseri Sivas Yozgat Kırşehir:Kırıkkale,Nevşehir Aksaray:Niğde Çankırı Zonguldak:Bartın,Karabük Bolu:Düzce Kastamonu:Sinop Samsun Çorum Tokat:Amasya Ordu Giresun Trabzon:Gümüşhane,Bayburt Artvin:Rize '+
   'Erzurum Erzincan:Tunceli Kars:Ardahan Ağrı:Iğdır Van Hakkari Muş:Bitlis Elazığ:Bingöl Malatya Gaziantep:Kilis Şanlıurfa Adıyaman Diyarbakır Mardin:Batman Siirt:Şırnak'};
const inR=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[p,q]=r[j];if((b>y)!==(q>y)&&x<(p-a)*(y-b)/(q-b)+a)c=!c}return c};
const edge=(x,y,r)=>{let m=1e9;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy))}return m};
// İl sınırları kaynakta birebir oturmaz: birleşince aradan kalan ince yarıkları kapatır.
function seal(r){
 r=r.slice(0,-1);const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 // Uzun kenarlara ara nokta: yarığın iki yakası birbirini bulsun
 const p=[];r.forEach((a,i)=>{const b=r[(i+1)%r.length],n=Math.max(1,Math.ceil(len(a,b)/1.5));for(let k=0;k<n;k++)p.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])});
 let at=p.reduce((m,q,i)=>q[0]<p[m][0]?i:m,0),o=p.slice(at).concat(p.slice(0,at));
 for(let i=0;i<o.length;i++){let cut=0;
  for(let j=Math.min(o.length-1,i+Math.floor(o.length/2));j>i+3;j--){if(len(o[i],o[j])>2.2)continue;
   const loop=o.slice(i,j+1);let L=0;for(let k=1;k<loop.length;k++)L+=len(loop[k-1],loop[k]);
   if(L>8&&area(loop)<L*.9){cut=j;break}}
  if(cut)o.splice(i+1,cut-i-1)}
 return[...o,o[0]]}
const merge=mps=>mps.length===1?mps[0]:pc.union(...mps).map(p=>[seal(p[0])]); // Türkiye'de başka ili çevreleyen il yok: delikler hep yarıktır
function make(tr,geo,sz){
 const c39=Math.cos(39*Math.PI/180),pr=([lo,la])=>[(lo-25.6)*c39*110,(42.15-la)*110].map(v=>Math.round(v*50)/50); // 81 illik haritayla aynı izdüşüm
 const G=new Map(geo.features.map(f=>[f.properties.name,(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(p=>p.map(r=>r.map(pr)))]));
 const id=n=>{const i=tr.P.findIndex(p=>p.n===n);if(i<0||!G.has(n))throw Error('İl yok: '+n);return i};
 const U=PLAN[sz].split(' ').map(s=>{const[n,x]=s.split(':');return{n,il:[n,...(x?x.split(','):[])].map(id)}});
 const of=[];U.forEach((u,k)=>u.il.forEach(i=>{if(of[i]!=null)throw Error('İki kez: '+tr.P[i].n);of[i]=k}));
 tr.P.forEach((p,i)=>{if(of[i]==null)throw Error('Eksik: '+p.n)});
 const group=i=>tr.K.findIndex(k=>k.m.includes(i));
 const T=U.map(u=>{if(new Set(u.il.map(group)).size>1)throw Error('Bölge karıştı: '+u.n);
  const mp=merge(u.il.map(i=>G.get(tr.P[i].n))).filter(p=>area(p[0])>3);return{n:u.n,mp}});
 const P=U.map((u,k)=>{const big=T[k].mp.slice().sort((a,b)=>area(b[0])-area(a[0]))[0],r=big[0];let best=[0,0],bd=-1;
  const xs=r.map(p=>p[0]),ys=r.map(p=>p[1]);
  for(let x=Math.min(...xs);x<Math.max(...xs);x+=1.5)for(let y=Math.min(...ys);y<Math.max(...ys);y+=1.5)if(inR(x,y,r)){const d=Math.min(...big.map(q=>edge(x,y,q)));if(d>bd){bd=d;best=[x,y]}}
  return{n:u.n,d:T[k].mp.flatMap(p=>p.map(q=>dRing(q,.55))).join(''),c:best.map(v=>+v.toFixed(1)),r:+bd.toFixed(1),
   a:[...new Set(u.il.flatMap(i=>tr.P[i].a.map(j=>of[j])))].filter(j=>j!==k).sort((a,b)=>a-b)}});
 const K=tr.K.map(k=>{const m=[...new Set(k.m.map(i=>of[i]))],S=new Set(m),b=m.filter(i=>P[i].a.some(j=>!S.has(j))).length;
  return{ad:k.ad,bonus:Math.max(2,Math.round(m.length*.35+b*.2)),m}}); // all.js ile aynı bonus formülü
 placeLabels(K,T,P);
 const M={id:'tr_'+sz,W:tr.W,H:tr.H,P,K,bases:[...new Set(tr.bases.map(i=>of[i]))],sea:[]};
 K.forEach((k,i)=>k.o=merge(tr.K[i].m.map(j=>G.get(tr.P[j].n))).filter(p=>area(p[0])>8).map(p=>dRing(p[0],1.3)).join(''));
 // Deniz, kara ve gemi yolları 81 illik haritadan
 return Object.assign(M,{bg:tr.bg,ships:tr.ships,base:'tr',sz,ad:tr.ad,fl:tr.fl,gen:tr.gen});
}
if(require.main===module){
 const file=path.join(__dirname,'../maps.json'),M=JSON.parse(fs.readFileSync(file)),geo=JSON.parse(fs.readFileSync('/home/user/geo/tr-cities.json')); // alpers/Turkey-Maps-GeoJSON
 for(const sz of ['s','m']){const m=M['tr_'+sz]=make(M.tr,geo,sz);
  if(!['Mersin','Ordu'].every(n=>m.P.some(p=>p.n===n)))throw Error('Mersin ya da Ordu yok');
  const a=m.P.map(p=>p.d.slice(1,-1).split('ZM').reduce((s,r)=>s+area(r.split('L').map(q=>q.split(',').map(Number))),0));
  console.log(m.id,m.P.length,'bölge, en büyük/en küçük',(Math.max(...a)/Math.min(...a)).toFixed(1),m.P[a.indexOf(Math.min(...a))].n,m.K.map(k=>k.ad+' '+k.m.length+' +'+k.bonus).join(', '),'halka/bölge en çok',Math.max(...m.P.map(p=>p.d.split('Z').length-1)))}
 fs.writeFileSync(file,JSON.stringify(M));
}
module.exports={make};
