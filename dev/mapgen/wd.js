const{build,natEarth,box,geomMP,G,splitKal}=require('./genmaps');
const g=G('wd'),feat={};g.features.forEach(f=>feat[f.properties.name]=geomMP(f.geometry));
{const{rest,kal}=splitKal(feat['Russia']);if(kal.length){feat['Russia']=rest;feat['Lithuania']=[...feat['Lithuania'],...kal]}}
const S=s=>s.split(',');
const T=(n,src,clip)=>({n,src:S(src),clip});
const terr=[
 T('Alaska','United States of America',box(-180,50,-129,75)),
 T('Batı Kanada','Canada',box(-145,40,-100,85)),T('Doğu Kanada','Canada',box(-100,40,-50,85)),
 T('Grönland','Greenland'),
 T('ABD Batı','United States of America',box(-127,24,-104,50)),T('ABD Orta','United States of America',box(-104,24,-90,50)),T('ABD Doğu','United States of America',box(-90,24,-60,50)),
 T('Meksika','Mexico'),
 T('Orta Amerika','Guatemala,Belize,Honduras,El Salvador,Nicaragua,Costa Rica,Panama,Cuba,Jamaica,Haiti,Dominican Republic,The Bahamas,Puerto Rico'),
 T('Kolombiya-Venezuela','Colombia,Venezuela,Ecuador,Guyana,Suriname,French Guiana,Trinidad and Tobago'),
 T('Brezilya','Brazil'),T('Peru-Bolivya-Şili','Peru,Bolivia,Chile'),T('Arjantin-Uruguay','Argentina,Uruguay,Paraguay,Falkland Islands'),
 T('Britanya','United Kingdom,Ireland,Iceland'),T('İskandinavya','Norway,Sweden,Finland,Denmark'),
 T('Batı Avrupa','France,Belgium,Netherlands,Luxembourg,Switzerland'),T('İberya','Spain,Portugal'),
 T('Orta Avrupa','Germany,Poland,Czech Republic,Slovakia,Austria,Hungary'),T('İtalya','Italy'),
 T('Balkanlar','Slovenia,Croatia,Bosnia and Herzegovina,Republic of Serbia,Montenegro,Kosovo,Macedonia,Albania,Greece,Bulgaria,Romania,Moldova'),
 T('Doğu Avrupa','Ukraine,Belarus,Lithuania,Latvia,Estonia'),
 T('Batı Rusya','Russia',box(19,40,60,82)),T('Sibirya','Russia',box(60,40,105,82)),T('Rus Uzak Doğusu','Russia',box(105,40,180,82)),
 T('Türkiye','Turkey,Cyprus,Northern Cyprus'),T('Kafkasya','Georgia,Armenia,Azerbaijan'),
 T('Suriye-Irak','Syria,Lebanon,Israel,West Bank,Jordan,Iraq'),
 T('Arabistan','Saudi Arabia,Yemen,Oman,United Arab Emirates,Qatar,Kuwait'),T('İran','Iran'),
 T('Kuzey Afrika','Morocco,Western Sahara,Algeria,Tunisia,Libya'),T('Mısır ve Sudan','Egypt,Sudan,South Sudan'),
 T('Batı Afrika','Mauritania,Mali,Niger,Senegal,Gambia,Guinea Bissau,Guinea,Sierra Leone,Liberia,Ivory Coast,Burkina Faso,Ghana,Togo,Benin,Nigeria'),
 T('Orta Afrika','Chad,Cameroon,Central African Republic,Equatorial Guinea,Gabon,Republic of the Congo,Democratic Republic of the Congo'),
 T('Doğu Afrika','Ethiopia,Eritrea,Djibouti,Somalia,Somaliland,Kenya,Uganda,Rwanda,Burundi,United Republic of Tanzania'),
 T('Güney Afrika','Angola,Zambia,Malawi,Mozambique,Zimbabwe,Botswana,Namibia,South Africa,Lesotho,Swaziland'),
 T('Madagaskar','Madagascar'),
 T('Orta Asya','Kazakhstan,Uzbekistan,Turkmenistan,Kyrgyzstan,Tajikistan'),T('Afganistan-Pakistan','Afghanistan,Pakistan'),
 T('Hindistan','India,Nepal,Bhutan,Bangladesh,Sri Lanka'),T('Moğolistan','Mongolia'),
 T('Batı Çin','China',box(70,15,100,55)),T('Doğu Çin','China,Taiwan',box(100,15,140,55)),
 T('Kore','South Korea,North Korea'),T('Japonya','Japan'),
 T('Güneydoğu Asya','Myanmar,Thailand,Laos,Cambodia,Vietnam,Malaysia,Brunei'),
 T('Endonezya','Indonesia,East Timor,Philippines,Papua New Guinea,Solomon Islands'),
 T('Batı Avustralya','Australia',box(110,-45,135,-9)),T('Doğu Avustralya','Australia',box(135,-45,155,-9)),
 T('Yeni Zelanda','New Zealand,Fiji,New Caledonia,Vanuatu')];
const groups=[
 {ad:'Kuzey Amerika',m:S('Alaska,Batı Kanada,Doğu Kanada,Grönland,ABD Batı,ABD Orta,ABD Doğu,Meksika,Orta Amerika')},
 {ad:'Güney Amerika',m:S('Kolombiya-Venezuela,Brezilya,Peru-Bolivya-Şili,Arjantin-Uruguay')},
 {ad:'Avrupa',m:S('Britanya,İskandinavya,Batı Avrupa,İberya,Orta Avrupa,İtalya,Balkanlar,Doğu Avrupa,Batı Rusya')},
 {ad:'Orta Doğu',m:S('Türkiye,Kafkasya,Suriye-Irak,Arabistan,İran')},
 {ad:'Afrika',m:S('Kuzey Afrika,Mısır ve Sudan,Batı Afrika,Orta Afrika,Doğu Afrika,Güney Afrika,Madagaskar')},
 {ad:'Asya',m:S('Sibirya,Rus Uzak Doğusu,Orta Asya,Afganistan-Pakistan,Hindistan,Moğolistan,Batı Çin,Doğu Çin,Kore,Japonya,Güneydoğu Asya')},
 {ad:'Okyanusya',m:S('Endonezya,Batı Avustralya,Doğu Avustralya,Yeni Zelanda')}];
const land=require('./land')();
module.exports=build({id:'wd',land,bgBox:box(-180,-60,180,85),W:2400,proj:natEarth,feat,terr,groups,
 sea:[['Alaska','Rus Uzak Doğusu'],['Grönland','Doğu Kanada'],['Grönland','Britanya'],['Britanya','Batı Avrupa'],['Britanya','İskandinavya'],['İberya','Kuzey Afrika'],['İtalya','Kuzey Afrika'],['Brezilya','Batı Afrika'],['Madagaskar','Güney Afrika'],['Madagaskar','Doğu Afrika'],['Japonya','Kore'],['Japonya','Rus Uzak Doğusu'],['Endonezya','Güneydoğu Asya'],['Endonezya','Batı Avustralya'],['Endonezya','Doğu Avustralya'],['Yeni Zelanda','Doğu Avustralya'],['Arabistan','Doğu Afrika'],['Orta Amerika','Kolombiya-Venezuela'],['Batı Kanada','Doğu Kanada']],
 unlink:[],bases:['ABD Doğu','Batı Avrupa','Batı Rusya','Doğu Çin','Hindistan','Brezilya','Mısır ve Sudan','Türkiye'],tol:1.2,minRing:10,minSep:27,
 groupBonus:null});
