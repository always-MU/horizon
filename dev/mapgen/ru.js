// Eski Rusya haritası (yalnızca yarım kalmış oyunlar için). Yenisi: ru2.js
const{build,albers}=require('./genmaps'),{feat,landR}=require('./rufeat');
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
module.exports=build({id:'ru',land:landR,W:2600,norm:true,proj:albers(52,64,100,60),feat,terr:Object.keys(feat).map(n=>({n,src:[n]})),groups,
 sea:[['Kaliningrad','Leningrad'],['Sahalin','Habarovsk'],['Sahalin','Primorye'],['Kamçatka','Magadan']],unlink:[['İnguşetya','Kabardey-Balkar']],bases:['Moskova','Leningrad','Krasnodar','Sverdlovsk','Novosibirsk','Primorye','Kaliningrad','Murmansk'],tol:1.5,minRing:10,eps:1.1});
