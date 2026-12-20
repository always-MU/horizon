const{build,albers,geomMP,G}=require('./genmaps');
const g=G('cn'),raw={};g.features.forEach(f=>raw[f.properties.name]=geomMP(f.geometry));
const TR={Heilongjian:'Heilongjiang',Xinjiang:'Sincan',Tibet:'Tibet',Shanxi:'Şanxi',Shandong:'Şandong',Henan:'Henan',Jiangsu:'Jiangsu',Anhui:'Anhui',Hubei:'Hubei',Zhejiang:'Zhejiang',Jiangxi:'Jiangxi',Hunan:'Hunan',Yunnan:'Yunnan',Guizhou:'Guizhou',Fujian:'Fujian',Guangxi:'Guangxi',Guangdong:'Guangdong',Hainan:'Hainan',Jilin:'Jilin',Liaoning:'Liaoning',Qinghai:'Qinghai',Gansu:'Gansu',Shaanxi:'Şaanxi','Inner Mongolia':'İç Moğolistan',Chongqing:'Çongçing',Hebei:'Hebei',Sichuan:'Siçuan',Ningxia:'Ningxia',Tianjin:'Tianjin',Shanghai:'Şanghay',Beijing:'Pekin',Taiwan:'Tayvan'};
const feat={};for(const k in TR)feat[TR[k]]=raw[k];feat['Guangdong']=[...raw.Guangdong,...raw['Hong Kong'],...raw.Macau];
const terr=Object.values(TR).map(n=>({n,src:[n]}));
const groups=[
 {ad:'Mançurya',m:['Heilongjiang','Jilin','Liaoning']},
 {ad:'Kuzey Çin',m:['Pekin','Tianjin','Hebei','Şanxi','İç Moğolistan']},
 {ad:'Doğu Kıyısı',m:['Şandong','Jiangsu','Şanghay','Zhejiang','Anhui','Fujian','Jiangxi','Tayvan']},
 {ad:'Orta Çin',m:['Henan','Hubei','Hunan']},
 {ad:'Güney Çin',m:['Guangdong','Guangxi','Hainan']},
 {ad:'Güneybatı',m:['Çongçing','Siçuan','Guizhou','Yunnan','Tibet']},
 {ad:'Kuzeybatı',m:['Şaanxi','Gansu','Qinghai','Ningxia','Sincan']}];
const land=require('./land')();const{box}=require('./genmaps');
module.exports=build({id:'cn',land,bgBox:box(30,-15,180,80),W:1700,proj:albers(25,47,105,35),feat,terr,groups,sea:[['Hainan','Guangdong'],['Tayvan','Fujian']],links:[['Hainan','Guangxi']],bases:['Pekin','Şanghay','Guangdong','Siçuan','Sincan','Liaoning','Hubei','Tibet'],tol:1.5,minRing:8,eps:.9});
