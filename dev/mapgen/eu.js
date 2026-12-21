const{build,albers,box,geomMP,G,splitKal}=require('./genmaps');
const g=G('eu'),raw={};g.features.forEach(f=>raw[f.properties.NAME]=geomMP(f.geometry));
const TR={Albania:'Arnavutluk',Armenia:'Ermenistan',Azerbaijan:'Azerbaycan','Bosnia and Herzegovina':'Bosna-Hersek',Bulgaria:'Bulgaristan',Cyprus:'Kıbrıs',Denmark:'Danimarka',Ireland:'İrlanda',Estonia:'Estonya',Austria:'Avusturya','Czech Republic':'Çekya',Finland:'Finlandiya',France:'Fransa',Georgia:'Gürcistan',Germany:'Almanya',Greece:'Yunanistan',Croatia:'Hırvatistan',Hungary:'Macaristan',Iceland:'İzlanda',Italy:'İtalya',Latvia:'Letonya',Belarus:'Belarus',Lithuania:'Litvanya',Slovakia:'Slovakya','The former Yugoslav Republic of Macedonia':'K. Makedonya',Belgium:'Belçika',Montenegro:'Karadağ',Netherlands:'Hollanda',Norway:'Norveç',Poland:'Polonya',Portugal:'Portekiz',Romania:'Romanya','Republic of Moldova':'Moldova',Slovenia:'Slovenya',Spain:'İspanya',Sweden:'İsveç',Switzerland:'İsviçre',Turkey:'Türkiye','United Kingdom':'Birleşik Krallık',Ukraine:'Ukrayna',Serbia:'Sırbistan',Russia:'Rusya'};
const feat={};for(const k in TR)feat[TR[k]]=raw[k];feat['Belçika']=[...raw.Belgium,...raw.Luxembourg];
{const{rest,kal}=splitKal(feat['Rusya']);if(kal.length){feat['Rusya']=rest;feat['Litvanya']=[...feat['Litvanya'],...kal]}}
const clip=box(-25,33,52,72);
const terr=Object.values(TR).map(n=>({n,src:[n],clip}));
const S=s=>s.split(',');
const groups=[
 {ad:'Batı Avrupa',m:S('Fransa,Belçika,Hollanda,İsviçre')},
 {ad:'Britanya ve İzlanda',m:S('Birleşik Krallık,İrlanda,İzlanda')},
 {ad:'İskandinavya',m:S('Norveç,İsveç,Finlandiya,Danimarka')},
 {ad:'Orta Avrupa',m:S('Almanya,Avusturya,Çekya,Slovakya,Polonya,Macaristan,Slovenya')},
 {ad:'Güney Avrupa',m:S('İspanya,Portekiz,İtalya')},
 {ad:'Doğu Avrupa',m:S('Estonya,Letonya,Litvanya,Belarus,Ukrayna,Moldova,Rusya')},
 {ad:'Balkanlar',m:S('Hırvatistan,Bosna-Hersek,Sırbistan,Karadağ,K. Makedonya,Arnavutluk,Bulgaristan,Romanya,Yunanistan')},
 {ad:'Anadolu ve Kafkasya',m:S('Türkiye,Kıbrıs,Gürcistan,Ermenistan,Azerbaycan')}];
const land=require('./land')();
module.exports=build({id:'eu',land,bgBox:box(-75,-5,125,86),W:1700,proj:albers(43,62,15,52),feat,terr,groups,
 sea:[['İzlanda','Birleşik Krallık'],['İzlanda','Norveç'],['İrlanda','Birleşik Krallık'],['Birleşik Krallık','Fransa'],['Birleşik Krallık','Hollanda'],['Danimarka','İsveç'],['Danimarka','Norveç'],['Estonya','Finlandiya'],['Kıbrıs','Türkiye'],['Kıbrıs','Yunanistan'],['İtalya','Arnavutluk'],['İspanya','İtalya'],['İsveç','Litvanya']],
 links:[],bases:['Birleşik Krallık','Fransa','Almanya','Rusya','İtalya','İspanya','Polonya','Türkiye'],tol:1.5,minRing:8,eps:.9});
