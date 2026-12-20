const{build,albers,box}=require('./genmaps');const{adm1}=require('./ne1');
const R=adm1('JPN');const fix=n=>n.replace(/ō/g,'o').replace(/Ō/g,'O');
const feat={};for(const k in R)feat[fix(k)]=R[k];
delete feat.Okinawa;const terr=Object.keys(feat).map(n=>({n,src:[n],clip:box(128,30,150,46)}));
const S=s=>s.split(',');
const groups=[{ad:'Hokkaido-Tohoku',m:S('Hokkaido,Aomori,Iwate,Akita,Miyagi,Yamagata,Fukushima')},{ad:'Kanto',m:S('Tokyo,Kanagawa,Chiba,Saitama,Ibaraki,Tochigi,Gunma')},
 {ad:'Çubu',m:S('Niigata,Toyama,Ishikawa,Fukui,Nagano,Yamanashi,Shizuoka,Gifu,Aichi')},{ad:'Kansai',m:S('Osaka,Kyoto,Hyogo,Nara,Wakayama,Shiga,Mie')},
 {ad:'Çugoku',m:S('Tottori,Shimane,Okayama,Hiroshima,Yamaguchi')},{ad:'Şikoku',m:S('Kagawa,Tokushima,Ehime,Kochi')},
 {ad:'Kyuşu',m:S('Fukuoka,Saga,Nagasaki,Kumamoto,Oita,Miyazaki,Kagoshima')}];
module.exports=build({id:'jp',land:require('./land')(),bgBox:box(110,15,165,55),W:1600,proj:albers(30,42,137,36),feat,terr,groups,
 sea:[['Hokkaido','Aomori'],['Kagawa','Okayama'],['Ehime','Hiroshima'],['Tokushima','Hyogo'],['Ehime','Oita'],['Fukuoka','Yamaguchi'],['Tokushima','Wakayama']],
 links:[],bases:['Tokyo','Osaka','Aichi','Fukuoka','Hokkaido','Miyagi','Hiroshima'],tol:1.5,minRing:6,eps:.7});
