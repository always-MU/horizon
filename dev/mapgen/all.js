const fs=require('fs');
const tr=JSON.parse(fs.readFileSync('/home/user/build/tr-map.json'));
const KING=[
  {ad:'Marmara',bonus:5,il:'Edirne,Kırklareli,Tekirdağ,İstanbul,Kocaeli,Sakarya,Yalova,Bursa,Bilecik,Balıkesir,Çanakkale'},
  {ad:'Ege',bonus:4,il:'İzmir,Manisa,Aydın,Denizli,Muğla,Uşak,Kütahya,Afyon'},
  {ad:'Akdeniz',bonus:4,il:'Antalya,Isparta,Burdur,Mersin,Adana,Hatay,Osmaniye,Kahramanmaraş'},
  {ad:'İç Anadolu',bonus:6,il:'Ankara,Konya,Eskişehir,Kayseri,Sivas,Yozgat,Kırıkkale,Kırşehir,Nevşehir,Niğde,Aksaray,Karaman,Çankırı'},
  {ad:'Karadeniz',bonus:7,il:'Zonguldak,Bartın,Karabük,Bolu,Düzce,Kastamonu,Sinop,Samsun,Çorum,Amasya,Tokat,Ordu,Giresun,Trabzon,Rize,Artvin,Gümüşhane,Bayburt'},
  {ad:'Doğu Anadolu',bonus:6,il:'Erzurum,Erzincan,Kars,Ardahan,Iğdır,Ağrı,Van,Muş,Bitlis,Bingöl,Tunceli,Elazığ,Malatya,Hakkari'},
  {ad:'Güneydoğu',bonus:4,il:'Gaziantep,Kilis,Şanlıurfa,Adıyaman,Diyarbakır,Mardin,Batman,Siirt,Şırnak'}];
const KLP=[[330,40,'start'],[20,470,'start'],[560,652,'middle'],[760,470,'middle'],[900,26,'middle'],[1520,40,'middle'],[1150,650,'middle']];
const RI=n=>{const i=tr.findIndex(m=>m.n===n);if(i<0)throw n;return i};
const add=(a,b)=>{const i=RI(a),j=RI(b);if(!tr[i].a.includes(j))tr[i].a.push(j);if(!tr[j].a.includes(i))tr[j].a.push(i)};
add('Kocaeli','Yalova');add('İstanbul','Yalova');
const TRM={id:'tr',W:1625,H:665,P:tr,K:KING.map((k,i)=>({ad:k.ad,bonus:k.bonus,m:k.il.split(',').map(RI),l:KLP[i].slice(0,2),la:KLP[i][2]})),
 bases:['İstanbul','Ankara','Çanakkale','İzmir','Erzurum','Diyarbakır','Kars','Van'].map(RI),sea:[[RI('İstanbul'),RI('Yalova')]]};
{const{extras,box,placeLabels}=require('./genmaps');const g=JSON.parse(fs.readFileSync('/home/user/geo/trc.json'));
 const K0=110,c39=Math.cos(39*Math.PI/180),pr=([lo,la])=>[(lo-25.6)*c39*K0,(42.15-la)*K0];
 const T=g.features.map((f,i)=>{if(f.properties.name!==tr[i].n)throw 'name '+i;const mp=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;return{n:f.properties.name,mp:mp.map(p=>p.map(r=>r.map(pr)))}});
 placeLabels(TRM.K,T,tr);
 extras({id:'tr',land:require('./land')(),bgBox:box(-5,15,75,62),proj:pr,eps:.55},T,q=>q,TRM);}
const META={tr:['Türkiye','🇹🇷',"Türkiye'nin"],us:['ABD','🇺🇸',"ABD'nin"],ru:['Rusya','🇷🇺',"Rusya'nın"],cn:['Çin','🇨🇳',"Çin'in"],eu:['Avrupa','🇪🇺',"Avrupa'nın"],wd:['Dünya','🌍',"Dünyanın"],in:['Hindistan','🇮🇳',"Hindistan'ın"],jp:['Japonya','🇯🇵',"Japonya'nın"],af:['Afrika','🌍',"Afrika'nın"]};
const M={tr:TRM};for(const id of ['us','ru','cn','eu','wd','in','jp','af'])M[id]=require('./'+id+'.js');
for(const id in M){const m=M[id];[m.ad,m.fl,m.gen]=META[id];m.P.forEach(p=>{p.c=p.c.map(v=>+(+v).toFixed(1))})}
// bölge bonusu tek formülle: büyüklük + savunulması gereken sınır illeri
for(const id in M){const m=M[id];m.K.forEach(k=>{const S=new Set(k.m),b=k.m.filter(i=>m.P[i].a.some(j=>!S.has(j))).length;k.bonus=Math.max(2,Math.round(k.m.length*.35+b*.2))})}
const order=['tr','in','jp','af','us','ru','cn','eu','wd'];
const PL={in:[2,2],jp:[3,3],af:[4,6]};for(const k in PL)M[k].pl=PL[k];
const out=Object.fromEntries(order.map(k=>[k,M[k]]));
if(!process.env.NOWRITE)fs.writeFileSync("/home/user/build/maps.json",JSON.stringify(out));module.exports=M;
for(const k of order)console.log(k,JSON.stringify(M[k]).length);
