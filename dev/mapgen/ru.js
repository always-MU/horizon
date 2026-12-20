const{build,albers,geomMP,G}=require('./genmaps');
const g=G('ru'),raw={};g.features.forEach(f=>raw[f.properties.name_latin]=geomMP(f.geometry));
const short=n=>({'Moscow Oblast':'Moskova','Leningrad Oblast':'Leningrad','Khanty–Mansi Autonomous Okrug – Yugra':'Hantı-Mansi','Yamalo-Nenets Autonomous Okrug':'Yamal','Nenets Autonomous Okrug':'Nenets','Chukotka Autonomous Okrug':'Çukotka','Jewish Autonomous Oblast':'Yahudi Ö.B.','Sakha (Yakutia) Republic':'Yakutistan','Republic of North Ossetia-Alania':'K. Osetya','Kabardino-Balkar Republic':'Kabardey-Balkar','Karachay-Cherkess Republic':'Karaçay-Çerkes','Chechen Republic':'Çeçenistan','Republic of Ingushetia':'İnguşetya','Republic of Dagestan':'Dağıstan','Republic of Adygea':'Adıgey','Republic of Kalmykia':'Kalmukya','Republic of Tatarstan':'Tataristan','Republic of Bashkortostan':'Başkurdistan','Chuvash Republic':'Çuvaşistan','Udmurt Republic':'Udmurtya','Mari El Republic':'Mari El','Republic of Mordovia':'Mordovya','Komi Republic':'Komi','Republic of Karelia':'Karelya','Republic of Buryatia':'Buryatya','Tuva Republic':'Tuva','Altai Republic':'Altay Cum.','Altai Krai':'Altay','Republic of Khakassia':'Hakasya','Zabaykalsky Krai':'Transbaykal','Primorsky Krai':'Primorye','Kamchatka Krai':'Kamçatka','Krasnodar Krai':'Krasnodar','Stavropol Krai':'Stavropol','Krasnoyarsk Krai':'Krasnoyarsk','Khabarovsk Krai':'Habarovsk','Perm Krai':'Perm','Sakhalin Oblast':'Sahalin','Chelyabinsk Oblast':'Çelyabinsk','Arkhangelsk Oblast':'Arhangelsk','Nizhny Novgorod Oblast':'N. Novgorod','Novgorod Oblast':'Novgorod','Kaliningrad Oblast':'Kaliningrad','Oryol Oblast':'Oryol','Tula Oblast':'Tula','Tver Oblast':'Tver','Kursk Oblast':'Kursk','Murmansk Oblast':'Murmansk','Vologda Oblast':'Vologda','Kirov Oblast':'Kirov','Amur Oblast':'Amur','Irkutsk Oblast':'İrkutsk'}[n]||n.replace(/ Oblast$/,''));
const feat={};for(const k in raw){if(k==='Moscow'||k==='Saint Petersburg')continue;feat[short(k)]=raw[k]}
feat.Moskova=[...raw['Moscow Oblast'],...raw.Moscow];feat.Leningrad=[...raw['Leningrad Oblast'],...raw['Saint Petersburg']];
const S=s=>s.split(',');
const groups=[
 {ad:'Merkez',m:S('Moskova,Vladimir,Ivanovo,Kostroma,Yaroslavl,Tver,Smolensk,Kaluga,Tula,Ryazan,Bryansk,Oryol,Kursk,Belgorod,Voronezh,Lipetsk,Tambov')},
 {ad:'Kuzeybatı',m:S('Leningrad,Pskov,Novgorod,Vologda,Arhangelsk,Nenets,Murmansk,Karelya,Komi,Kaliningrad')},
 {ad:'Güney',m:S('Krasnodar,Adıgey,Rostov,Volgograd,Astrakhan,Kalmukya')},
 {ad:'Kafkasya',m:S('Stavropol,Karaçay-Çerkes,Kabardey-Balkar,K. Osetya,İnguşetya,Çeçenistan,Dağıstan')},
 {ad:'Volga',m:S('N. Novgorod,Kirov,Mari El,Çuvaşistan,Tataristan,Udmurtya,Perm,Başkurdistan,Mordovya,Penza,Ulyanovsk,Samara,Saratov,Orenburg')},
 {ad:'Ural',m:S('Sverdlovsk,Çelyabinsk,Kurgan,Tyumen,Hantı-Mansi,Yamal')},
 {ad:'Sibirya',m:S('Omsk,Tomsk,Novosibirsk,Altay,Altay Cum.,Kemerovo,Hakasya,Tuva,Krasnoyarsk,İrkutsk')},
 {ad:'Uzak Doğu',m:S('Buryatya,Transbaykal,Yakutistan,Amur,Yahudi Ö.B.,Habarovsk,Primorye,Sahalin,Magadan,Kamçatka,Çukotka')}];
const{pc,box}=require('./genmaps');const L0=require('./land')();
const landR=[...pc.intersection(L0,box(-40,0,180,86)),...pc.intersection(L0,box(-180,0,-120,86)).map(p=>p.map(r=>r.map(([x,y])=>[x+360,y])))];
module.exports=build({id:'ru',land:landR,W:2600,norm:true,proj:albers(52,64,100,60),feat,terr:Object.keys(feat).map(n=>({n,src:[n]})),groups,
 sea:[['Kaliningrad','Leningrad'],['Sahalin','Habarovsk'],['Sahalin','Primorye'],['Kamçatka','Magadan']],unlink:[['İnguşetya','Kabardey-Balkar']],bases:['Moskova','Leningrad','Krasnodar','Sverdlovsk','Novosibirsk','Primorye','Kaliningrad','Murmansk'],tol:1.5,minRing:10,eps:1.1});
