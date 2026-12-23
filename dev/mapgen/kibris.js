// Kıbrıs adası Avrupa ve Dünya haritalarında Türkiye bölgesinin parçasıdır.
// Kullanım: node dev/mapgen/kibris.js  (all.js'den sonra çalıştır; dev/maps.json'ı günceller, tekrarı zararsızdır)
// Bölge sayısı ve sırası değişmez, bu yüzden kayıtlı ve çevrim içi oyunlar aynen açılır.
const fs=require('fs'),path=require('path'),file=path.join(__dirname,'../maps.json');
const M=JSON.parse(fs.readFileSync(file));
for(const id of ['eu','eu_s','eu_l']){
 const m=M[id],from=m.P.findIndex(p=>p.n==='Yunanistan-Kıbrıs'),to=m.P.findIndex(p=>p.n==='Türkiye');
 if(from<0)continue;
 const rings=m.P[from].d.slice(1,-1).split('ZM');
 const isle=r=>r.split('L').map(q=>q.split(',').map(Number)).every(([x,y])=>x>1240&&x<1310&&y>1240&&y<1297);
 const cy=rings.filter(isle);
 if(cy.length!==1)throw Error(id+': Kıbrıs bulunamadı');
 m.P[from].d='M'+rings.filter(r=>!isle(r)).join('ZM')+'Z';m.P[from].n='Yunanistan';
 m.P[to].d+='M'+cy[0]+'Z';
 // Eski deniz yolu Kıbrıs içindi; Yunanistan ile Türkiye karadan komşu kalır.
 m.sea=m.sea.filter(s=>!(s.includes(from)&&s.includes(to)));
}
// Dünya haritalarında ada Türkiye'ye bağlı ama çok küçük: kalın altın bölge çizgisi rengini örtüyordu.
// Adanın çizgisi k.o'dan k.i'ye taşınır: altın çizgi çizilmez, ⬢ bölge görünümü yine boyanır.
for(const id of ['wd','wd_s','wd_l']){
 const m=M[id],ti=m.P.findIndex(p=>p.n==='Türkiye'),k=m.K.find(k=>k.m.includes(ti));
 if(k.i)continue;
 const pts=r=>r.split('L').map(q=>q.split(',').map(Number)),top=r=>Math.min(...pts(r).map(q=>q[1]));
 const cy=m.P[ti].d.slice(1,-1).split('ZM').sort((a,b)=>top(b)-top(a))[0],[lo,hi]=[0,1].map(j=>pts(cy).map(q=>q[j])).map(v=>[Math.min(...v)-.5,Math.max(...v)+.5]);
 const isle=r=>pts(r).every(([x,y])=>x>lo[0]&&x<lo[1]&&y>hi[0]&&y<hi[1]);
 const rings=k.o.slice(1,-1).split('ZM'),own=rings.filter(isle);
 if(own.length!==1)throw Error(id+': Kıbrıs çizgisi bulunamadı');
 k.o='M'+rings.filter(r=>!isle(r)).join('ZM')+'Z';k.i='M'+own[0]+'Z';
}
fs.writeFileSync(file,JSON.stringify(M));
