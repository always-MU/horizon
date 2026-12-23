// Dengeli Rusya haritası: batının küçük birimleri birleşir, doğunun devleri eşit alanlı parçalara bölünür.
// Kullanım: node dev/mapgen/ru2.js  (dev/maps.json içindeki ru2, ru2_s, ru2_l haritalarını yeniler)
// Eski ru, ru_s, ru_l haritaları yarım kalmış oyunlar için "alt" olarak saklanır, seçim ekranında görünmez.
const fs=require('fs'),path=require('path');
const{build,albers,pc}=require('./genmaps'),{mpA}=require('./balance'),{feat,landR}=require('./rufeat');
const proj=albers(52,64,100,60);
const norm=mp=>mp.map(p=>p.map(r=>r.map(([x,y])=>[x<0?x+360:x,y])));
const flat=mp=>norm(mp).map(p=>p.map(r=>r.map(proj)));
// Novaya Zemlya Arhangelsk'e bağlı ama Nenets kıyısının karşısında: oyunda Nenets'e sayılır.
const south=p=>Math.min(...p[0].map(q=>q[1]))<70;
const F={...feat,Arhangelsk:feat.Arhangelsk.filter(south),NZ:feat.Arhangelsk.filter(p=>!south(p))};

// Bölünen parçalar en yakın şehrin ya da yörenin adını alır.
const CITY={
 Krasnoyarsk:{Taymır:[100,74.5],Norilsk:[88.2,69.3],Dudinka:[86,70.5],Hatanga:[102.5,71.9],Turuhansk:[88,65.8],Tura:[100.2,64.3],Evenkiya:[96,66.5],Baykit:[96.4,61.7],Vanavara:[102.3,60.3],Yeniseysk:[92.2,58.4],Boguçanı:[97.5,58.4],Krasnoyarsk:[92.9,56],Kansk:[95.7,56.2],Minusinsk:[91.7,53.7],Podkamennaya:[90.5,62]},
 Yakutistan:{Yakutsk:[129.7,62],Mirnıy:[114,62.5],Lensk:[114.9,60.7],Aldan:[125.4,58.6],Neryungri:[124.7,56.7],Vilyuysk:[121.6,63.7],Olenyok:[112.5,68.5],Tiksi:[128.9,71.6],Verhoyansk:[133.4,67.5],Oymyakon:[142.8,63.5],Srednekolımsk:[153.7,67.4],Çokurdah:[147.9,70.6],Jigansk:[123.4,66.8],'Ust-Maya':[134.5,60.4],Anabar:[114,72],Udaçnıy:[112.4,66.4],Zıryanka:[150.9,65.7],'Ust-Nera':[143.2,64.6],Olyokminsk:[120.4,60.4],'Belaya Gora':[146.4,68.5]},
 İrkutsk:{İrkutsk:[104.3,52.3],Bratsk:[101.6,56.1],'Ust-İlimsk':[102.7,58],Kirensk:[108.1,57.8],Bodaybo:[114.2,57.8],Tayşet:[98,55.9],Yerbogaçen:[108,61.3]},
 Habarovsk:{Habarovsk:[135.1,48.5],Komsomolsk:[137,50.5],Nikolayevsk:[140.7,53.1],Ayan:[138.2,56.5],Ohotsk:[143.2,59.4],Çumikan:[135.3,54.7]},
 Çukotka:{Anadır:[177.5,64.7],Bilibino:[166.4,68],Pevek:[170.3,69.7],Providensk:[186.8,64.4],Egvekinot:[180.9,66.3],Markovo:[170.4,64.7]},
 Kamçatka:{Petropavlovsk:[158.6,53],Koryakya:[166,60.3],Palana:[160,59.1]},
 Magadan:{Magadan:[150.8,59.6],Susuman:[148.2,62.8],Omsukçan:[155.8,62.5],Kolıma:[152,64]},
 Transbaykal:{Çita:[113.5,52],Çara:[118.3,56.9],Krasnokamensk:[118,50.1],Mogoça:[119.8,53.7]},
 Buryatya:{'Ulan-Ude':[107.6,51.8],Severobaykalsk:[109.3,55.6],Bagdarin:[113.6,54.4]},
 Amur:{Blagoveşçensk:[127.5,50.3],Tında:[124.7,55.2],Zeya:[127.3,53.7],Belogorsk:[128.5,50.9]},
 Yamal:{Yamal:[70,70.5],Salehard:[66.6,66.5],Gıda:[78.5,70.9],Urengoy:[78.4,66],Nadım:[72.5,65.5],Tazovskiy:[80,67.5]},
 'Hantı-Mansi':{Surgut:[73.4,61.3],'Hantı-Mansi':[69,61],Beryozovo:[65,63.9],Nijnevartovsk:[78,61.2]},
 Komi:{Sıktıvkar:[50.8,61.7],Vorkuta:[62,67],Uhta:[53.7,63.6],Peçora:[57.2,65.1]},
 Tomsk:{Tomsk:[85,56.5],Strejevoy:[78.5,59.8],Kolpaşevo:[82.9,58.3]}};

// [ad, birleşen birimler, parça sayısı, bonus bölgesi]. Bonus bölgesi dizi ise parçalar yönüne göre paylaşılır.
const YAK=['Batı Yakutistan','Doğu Yakutistan'];
const PLAN={
 s:[['Karelya','Karelya,Murmansk,Leningrad,Pskov,Novgorod,Kaliningrad',1,'Kuzeybatı'],['Arhangelsk','Arhangelsk,Nenets,NZ',1,'Kuzeybatı'],['Komi','Komi',1,'Kuzeybatı'],['Vologda','Vologda,Kostroma,Yaroslavl,Tver,Ivanovo,Vladimir',1,'Kuzeybatı'],
  ['Moskova','Moskova,Smolensk,Kaluga,Tula,Ryazan,Bryansk,Oryol,Kursk,Belgorod,Lipetsk,Voronezh,Tambov',1,'Merkez ve Güney'],['Kafkasya','Krasnodar,Adıgey,Rostov,Kalmukya,Stavropol,Karaçay-Çerkes,Kabardey-Balkar,K. Osetya,İnguşetya,Çeçenistan,Dağıstan',1,'Merkez ve Güney'],['Volgograd','Volgograd,Astrakhan,Saratov,Penza,Samara,Ulyanovsk',1,'Merkez ve Güney'],
  ['Tataristan','N. Novgorod,Mordovya,Çuvaşistan,Mari El,Tataristan,Kirov,Udmurtya',1,'Volga ve Ural'],['Sverdlovsk','Perm,Sverdlovsk',1,'Volga ve Ural'],['Başkurdistan','Başkurdistan,Orenburg,Çelyabinsk',1,'Volga ve Ural'],
  ['Omsk','Kurgan,Tyumen,Omsk',1,'Batı Sibirya'],['Hantı-Mansi','Hantı-Mansi',1,'Batı Sibirya'],['Yamal','Yamal',2,'Batı Sibirya'],['Novosibirsk','Tomsk,Novosibirsk',1,'Batı Sibirya'],['Altay','Altay,Altay Cum.,Kemerovo,Hakasya',1,'Batı Sibirya'],
  ['Krasnoyarsk','Krasnoyarsk,Tuva',5,'Orta Sibirya'],['İrkutsk','İrkutsk',2,'Baykal'],['Buryatya','Buryatya',1,'Baykal'],['Transbaykal','Transbaykal',1,'Baykal'],['Yakutistan','Yakutistan',6,'Yakutistan'],
  ['Amur','Amur,Yahudi Ö.B.',1,'Uzak Doğu'],['Habarovsk','Habarovsk,Primorye,Sahalin',2,'Uzak Doğu'],['Magadan','Magadan',1,'Kuzeydoğu'],['Kamçatka','Kamçatka',1,'Kuzeydoğu'],['Çukotka','Çukotka',2,'Kuzeydoğu']],
 m:[['Karelya','Karelya,Murmansk',1,'Kuzeybatı'],['Leningrad','Leningrad,Pskov,Novgorod,Kaliningrad',1,'Kuzeybatı'],['Vologda','Vologda,Kostroma',1,'Kuzeybatı'],['Arhangelsk','Arhangelsk',1,'Kuzeybatı'],['Nenets','Nenets,NZ',1,'Kuzeybatı'],['Komi','Komi',2,'Kuzeybatı'],
  ['Smolensk','Tver,Smolensk,Bryansk,Kaluga,Oryol',1,'Merkez ve Güney'],['Moskova','Moskova,Vladimir,Ivanovo,Tula,Ryazan,Yaroslavl',1,'Merkez ve Güney'],['Voronezh','Voronezh,Kursk,Belgorod,Tambov,Penza,Lipetsk',1,'Merkez ve Güney'],['Krasnodar','Krasnodar,Adıgey,Rostov',1,'Merkez ve Güney'],['Kafkasya','Stavropol,Karaçay-Çerkes,Kabardey-Balkar,K. Osetya,İnguşetya,Çeçenistan,Dağıstan,Kalmukya',1,'Merkez ve Güney'],['Volgograd','Volgograd,Astrakhan,Saratov',1,'Merkez ve Güney'],
  ['Tataristan','N. Novgorod,Mordovya,Çuvaşistan,Mari El,Tataristan',1,'Volga ve Ural'],['Perm','Perm,Kirov,Udmurtya',1,'Volga ve Ural'],['Samara','Samara,Orenburg,Ulyanovsk',1,'Volga ve Ural'],['Başkurdistan','Başkurdistan,Çelyabinsk',1,'Volga ve Ural'],['Sverdlovsk','Sverdlovsk,Kurgan',1,'Volga ve Ural'],
  ['Omsk','Tyumen,Omsk',1,'Batı Sibirya'],['Hantı-Mansi','Hantı-Mansi',2,'Batı Sibirya'],['Yamal','Yamal',2,'Batı Sibirya'],['Tomsk','Tomsk',1,'Batı Sibirya'],['Novosibirsk','Novosibirsk,Kemerovo',1,'Batı Sibirya'],['Altay','Altay,Altay Cum.',1,'Batı Sibirya'],
  ['Tuva','Tuva,Hakasya',1,'Orta Sibirya'],['Krasnoyarsk','Krasnoyarsk',8,'Orta Sibirya'],['İrkutsk','İrkutsk',3,'Baykal'],['Buryatya','Buryatya',1,'Baykal'],['Transbaykal','Transbaykal',2,'Baykal'],['Yakutistan','Yakutistan',11,YAK],
  ['Amur','Amur',1,'Uzak Doğu'],['Primorye','Primorye,Sahalin',1,'Uzak Doğu'],['Habarovsk','Habarovsk,Yahudi Ö.B.',3,'Uzak Doğu'],['Magadan','Magadan',2,'Kuzeydoğu'],['Kamçatka','Kamçatka',2,'Kuzeydoğu'],['Çukotka','Çukotka',3,'Kuzeydoğu']],
 l:[['Murmansk','Murmansk',1,'Kuzeybatı'],['Karelya','Karelya',1,'Kuzeybatı'],['Leningrad','Leningrad,Pskov,Kaliningrad',1,'Kuzeybatı'],['Vologda','Vologda,Yaroslavl',1,'Kuzeybatı'],['Arhangelsk','Arhangelsk',1,'Kuzeybatı'],['Nenets','Nenets,NZ',1,'Kuzeybatı'],['Komi','Komi',2,'Kuzeybatı'],
  ['Smolensk','Tver,Smolensk,Novgorod',1,'Merkez ve Güney'],['Moskova','Moskova,Vladimir,Ivanovo,Kostroma',1,'Merkez ve Güney'],['Kursk','Bryansk,Oryol,Kursk,Belgorod,Tula,Kaluga',1,'Merkez ve Güney'],['Voronezh','Voronezh,Tambov,Ryazan,Lipetsk',1,'Merkez ve Güney'],['Krasnodar','Krasnodar,Adıgey,Rostov',1,'Merkez ve Güney'],['Kafkasya','Stavropol,Karaçay-Çerkes,Kabardey-Balkar,K. Osetya,İnguşetya,Çeçenistan,Dağıstan',1,'Merkez ve Güney'],['Volgograd','Volgograd,Astrakhan,Kalmukya',1,'Merkez ve Güney'],
  ['Saratov','Saratov,Ulyanovsk,Penza',1,'Volga ve Ural'],['Samara','Samara,Orenburg',1,'Volga ve Ural'],['Tataristan','N. Novgorod,Mordovya,Çuvaşistan,Mari El,Tataristan',1,'Volga ve Ural'],['Kirov','Kirov,Udmurtya',1,'Volga ve Ural'],['Perm','Perm',1,'Volga ve Ural'],['Başkurdistan','Başkurdistan,Çelyabinsk',1,'Volga ve Ural'],['Sverdlovsk','Sverdlovsk',1,'Volga ve Ural'],
  ['Tyumen','Tyumen,Kurgan',1,'Batı Sibirya'],['Omsk','Omsk',1,'Batı Sibirya'],['Hantı-Mansi','Hantı-Mansi',3,'Batı Sibirya'],['Yamal','Yamal',3,'Batı Sibirya'],['Tomsk','Tomsk',2,'Batı Sibirya'],['Novosibirsk','Novosibirsk',1,'Batı Sibirya'],['Altay','Altay',1,'Batı Sibirya'],
  ['Kemerovo','Kemerovo,Altay Cum.,Hakasya',1,'Orta Sibirya'],['Tuva','Tuva',1,'Orta Sibirya'],['Krasnoyarsk','Krasnoyarsk',11,'Orta Sibirya'],['İrkutsk','İrkutsk',4,'Baykal'],['Buryatya','Buryatya',2,'Baykal'],['Transbaykal','Transbaykal',2,'Baykal'],['Yakutistan','Yakutistan',14,YAK],
  ['Amur','Amur',2,'Uzak Doğu'],['Primorye','Primorye,Sahalin',1,'Uzak Doğu'],['Habarovsk','Habarovsk,Yahudi Ö.B.',4,'Uzak Doğu'],['Magadan','Magadan',2,'Kuzeydoğu'],['Kamçatka','Kamçatka',2,'Kuzeydoğu'],['Çukotka','Çukotka',3,'Kuzeydoğu']]};

const inR=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[p,q]=r[j];if((b>y)!==(q>y)&&x<(p-a)*(y-b)/(q-b)+a)c=!c}return c};
const inMP=(x,y,mp)=>mp.some(p=>inR(x,y,p[0])&&!p.slice(1).some(h=>inR(x,y,h)));
const bbox=mp=>{const o=[1e9,1e9,-1e9,-1e9];mp.forEach(p=>p[0].forEach(([x,y])=>{o[0]=Math.min(o[0],x);o[1]=Math.min(o[1],y);o[2]=Math.max(o[2],x);o[3]=Math.max(o[3],y)}));return o};
const mean=a=>[a.reduce((s,p)=>s+p[0],0)/a.length,a.reduce((s,p)=>s+p[1],0)/a.length];
// Düz çizgi yerine doğal görünen sınır: yalnızca konuma bağlı küçük kayma, iki komşuda da aynıdır.
const U=1/520; // yaklaşık bir harita pikseli
const warp=([x,y])=>{const a=x/U,b=y/U;return[x+U*(5*Math.sin(b/17+a/41)+3*Math.sin(b/7.3-a/19+1)),y+U*(5*Math.sin(a/19-b/37+2)+3*Math.sin(a/8.1+b/23))]};
// Eşit alanlı bölme: ağırlıklı Voronoi. Merkezler ortalanır, ağırlıklar alanlar eşitlenene dek kayar.
function split(mp,k){
 const[x0,y0,x1,y1]=bbox(mp),st=Math.sqrt(mpA(mp)/2200),pts=[];
 for(let x=x0+st/2;x<x1;x+=st)for(let y=y0+st/2;y<y1;y+=st)if(inMP(x,y,mp))pts.push([x,y]);
 let C=[pts[0]];while(C.length<k){let b,bd=-1;for(const p of pts){const d=Math.min(...C.map(c=>Math.hypot(p[0]-c[0],p[1]-c[1])));if(d>bd){bd=d;b=p}}C.push(b)}
 const w=Array(k).fill(0),goal=pts.length/k,near=p=>{let b=0,bd=1e18;for(let j=0;j<k;j++){const d=(p[0]-C[j][0])**2+(p[1]-C[j][1])**2-w[j];if(d<bd){bd=d;b=j}}return b};
 for(let it=0;it<400;it++){const S=C.map(()=>[]);for(const p of pts)S[near(p)].push(p);
  if(it<300)C=C.map((c,j)=>{if(!S[j].length)return c;const m=mean(S[j]);return[c[0]+(m[0]-c[0])*.3,c[1]+(m[1]-c[1])*.3]});
  const step=mpA(mp)/k*.12;for(let j=0;j<k;j++)w[j]+=step*(1-S[j].length/goal)}
 const M=3*Math.max(x1-x0,y1-y0);
 return C.map((c,i)=>{let cell=[[x0-M,y0-M],[x1+M,y0-M],[x1+M,y1+M],[x0-M,y1+M]];
  C.forEach((o,j)=>{if(j===i||!cell.length)return;const nx=o[0]-c[0],ny=o[1]-c[1],t=(o[0]**2+o[1]**2-w[j]-c[0]**2-c[1]**2+w[i])/2,f=p=>p[0]*nx+p[1]*ny-t,out=[];
   cell.forEach((p,n)=>{const q=cell[(n+1)%cell.length],a=f(p),b=f(q);if(a<=0)out.push(p);if(a<0!==b<0){const s=a/(a-b);out.push([p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s])}});cell=out});
  // Kesişim öncesi kaba kırpma: uzak köşeler sık noktalanmasın.
  const m=40*U,box=[[[x0-m,y0-m],[x1+m,y0-m],[x1+m,y1+m],[x0-m,y1+m],[x0-m,y0-m]]];
  const near2=pc.intersection([[...cell,cell[0]]],box)[0][0],ring=[];
  for(let n=0;n<near2.length-1;n++){const a=near2[n],b=near2[n+1],L=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(3*U)));for(let s=0;s<L;s++)ring.push(warp([a[0]+(b[0]-a[0])*s/L,a[1]+(b[1]-a[1])*s/L]))}
  ring.push(ring[0]);return{mp:pc.intersection(mp,[ring]),c}});
}
// Parça adları: önce içinde kalan, sonra en yakın şehir.
function nameAll(parts,towns){const free=new Map(Object.entries(towns).map(([n,q])=>[n,proj(q)])),pairs=[];
 parts.forEach((p,i)=>free.forEach((q,n)=>pairs.push([(inMP(q[0],q[1],p.mp)?0:1)+Math.hypot(p.c[0]-q[0],p.c[1]-q[1]),i,n])));
 pairs.sort((a,b)=>a[0]-b[0]);const got=[];for(const[,i,n]of pairs)if(!got[i]&&free.delete(n))got[i]=n;return got}
function make(sz){
 const id='ru2'+(sz==='m'?'':'_'+sz),T={},G=new Map(),of={};
 const put=(g,n)=>G.has(g)?G.get(g).push(n):G.set(g,[n]);
 for(const[n,src,k,g]of PLAN[sz]){
  const mp=pc.union(src.split(',').flatMap(s=>flat(F[s])));
  if(k===1){T[n]=mp;put(g,n);src.split(',').forEach(s=>of[s]=[n]);continue}
  const parts=split(mp,k),nm=nameAll(parts,CITY[n]);
  parts.forEach((p,i)=>T[nm[i]]=p.mp);src.split(',').forEach(s=>of[s]=nm);
  if(Array.isArray(g)){const o=parts.map((p,i)=>i).sort((a,b)=>parts[a].c[0]-parts[b].c[0]),h=Math.ceil(k/2);o.forEach((i,r)=>put(g[r<h?0:1],nm[i]))}
  else nm.forEach(x=>put(g,x));
 }
 const ctr=n=>mean(T[n].flatMap(p=>p[0]));
 const link=(a,b)=>{let best,bd=1e9;for(const x of of[a])for(const y of of[b]){const p=ctr(x),q=ctr(y),d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<bd){bd=d;best=[x,y]}}return best};
 const size=n=>-mpA(T[n]),town=(s,n)=>of[s].includes(n)?n:of[s].slice().sort((a,b)=>size(a)-size(b))[0];
 const m=build({noBal:true,id,land:landR,bgProj:q=>proj(q),W:2600,proj:q=>q,feat:T,terr:Object.keys(T).map(n=>({n,src:[n]})),
  groups:[...G].map(([ad,m])=>({ad,m})),sea:[link('Kamçatka','Magadan')],
  bases:[...new Set(['Moskova','Leningrad','Krasnodar','Sverdlovsk','Novosibirsk','Murmansk'].map(s=>town(s,s)).concat(town('Habarovsk','Habarovsk'),town('Yakutistan','Yakutsk')))],tol:1.5,minRing:10,eps:1.1});
 Object.assign(m,{sz,ad:'Rusya',fl:'🇷🇺',gen:"Rusya'nın",rel:'ru'});if(sz!=='m')m.base='ru2';
 m.P.forEach(p=>p.c=p.c.map(v=>+(+v).toFixed(1)));
 // all.js ile aynı bonus formülü
 m.K.forEach(k=>{const S=new Set(k.m),b=k.m.filter(i=>m.P[i].a.some(j=>!S.has(j))).length;k.bonus=Math.max(2,Math.round(k.m.length*.35+b*.2))});
 return m;
}
if(require.main===module){
 const file=path.join(__dirname,'../maps.json'),old=JSON.parse(fs.readFileSync(file)),neu={ru2:make('m'),ru2_s:make('s'),ru2_l:make('l')},out={};
 for(const[k,m]of Object.entries(old)){if(k.startsWith('ru2'))continue;if(k==='ru'){out.ru2=neu.ru2;m.alt=1}out[k]=m}
 out.ru2_s=neu.ru2_s;out.ru2_l=neu.ru2_l;
 fs.writeFileSync(file,JSON.stringify(out));
}
module.exports={make};
