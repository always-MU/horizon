const{build,albers,box}=require('./genmaps');const{adm1}=require('./ne1');
const R=adm1('IND');
const T={'Keşmir':['Jammu and Kashmir','Ladakh'],'Himaçal':['Himachal Pradesh'],'Pencap':['Punjab','Chandigarh'],'Haryana-Delhi':['Haryana','Delhi'],'Uttarakand':['Uttarakhand'],
 'Racastan':['Rajasthan'],'Uttar Pradeş':['Uttar Pradesh'],'Madya Pradeş':['Madhya Pradesh'],'Çattisgar':['Chhattisgarh'],
 'Gucerat':['Gujarat','Dadra and Nagar Haveli and Daman and Diu'],'Maharaştra':['Maharashtra'],'Goa':['Goa'],
 'Karnataka':['Karnataka'],'Kerala':['Kerala'],'Tamil Nadu':['Tamil Nadu','Puducherry'],'Andra Pradeş':['Andhra Pradesh'],'Telangana':['Telangana'],
 'Bihar':['Bihar'],'Carkand':['Jharkhand'],'Odişa':['Odisha'],'Batı Bengal':['West Bengal'],'Sikkim':['Sikkim'],'Andaman Adaları':['Andaman and Nicobar'],
 'Assam':['Assam'],'Aruncal':['Arunachal Pradesh'],'Nagaland':['Nagaland'],'Manipur':['Manipur'],'Mizoram':['Mizoram'],'Tripura':['Tripura'],'Meghalaya':['Meghalaya']};
const feat={};for(const k in R)feat[k]=R[k];
const terr=Object.entries(T).map(([n,src])=>({n,src}));
const S=s=>s.split(',');
const groups=[{ad:'Kuzey',m:S('Keşmir,Himaçal,Pencap,Haryana-Delhi,Uttarakand')},{ad:'Orta Hindistan',m:S('Racastan,Uttar Pradeş,Madya Pradeş,Çattisgar')},
 {ad:'Batı Kıyısı',m:S('Gucerat,Maharaştra,Goa')},{ad:'Güney',m:S('Karnataka,Kerala,Tamil Nadu,Andra Pradeş,Telangana')},
 {ad:'Doğu',m:S('Bihar,Carkand,Odişa,Batı Bengal,Sikkim,Andaman Adaları')},{ad:'Kuzeydoğu',m:S('Assam,Aruncal,Nagaland,Manipur,Mizoram,Tripura,Meghalaya')}];
module.exports=build({id:'in',land:require('./land')(),bgBox:box(55,0,105,42),W:1500,proj:albers(12,30,80,22),feat,terr,groups,
 sea:[['Andaman Adaları','Odişa'],['Andaman Adaları','Tamil Nadu']],links:[],bases:['Haryana-Delhi','Maharaştra','Batı Bengal','Tamil Nadu','Gucerat','Karnataka'],tol:1.5,minRing:6,eps:.7});
