const{build,albers,box}=require('./genmaps');const{adm0}=require('./ne1');
const R=adm0('Africa');
const T={'Fas':['Morocco','W. Sahara'],'Cezayir':['Algeria'],'Tunus':['Tunisia'],'Libya':['Libya'],'Mısır':['Egypt'],
 'Moritanya':['Mauritania'],'Senegal':['Senegal','Gambia'],'Mali':['Mali'],'Gine':['Guinea','Guinea-Bissau'],'Sierra Leone-Liberya':['Sierra Leone','Liberia'],
 'Fildişi Sahili':["Côte d'Ivoire"],'Burkina Faso':['Burkina Faso'],'Gana':['Ghana'],'Togo-Benin':['Togo','Benin'],'Nijer':['Niger'],'Nijerya':['Nigeria'],
 'Çad':['Chad'],'Kamerun':['Cameroon'],'Orta Afrika C.':['Central African Rep.'],'Gabon':['Gabon','Eq. Guinea'],'Kongo':['Congo'],'Kongo DC':['Dem. Rep. Congo'],
 'Sudan':['Sudan'],'Güney Sudan':['S. Sudan'],'Etiyopya':['Ethiopia'],'Eritre-Cibuti':['Eritrea','Djibouti'],'Somali':['Somalia','Somaliland'],'Kenya':['Kenya'],'Uganda':['Uganda'],
 'Tanzanya':['Tanzania'],'Ruanda-Burundi':['Rwanda','Burundi'],
 'Angola':['Angola'],'Zambiya':['Zambia'],'Malavi':['Malawi'],'Mozambik':['Mozambique'],'Zimbabve':['Zimbabwe'],'Botsvana':['Botswana'],'Namibya':['Namibia'],
 'Güney Afrika':['South Africa','Lesotho','eSwatini'],'Madagaskar':['Madagascar']};
const terr=Object.entries(T).map(([n,src])=>({n,src}));
const S=s=>s.split(',');
const groups=[{ad:'Kuzey Afrika',m:S('Fas,Cezayir,Tunus,Libya,Mısır')},
 {ad:'Batı Afrika',m:S('Moritanya,Senegal,Mali,Gine,Sierra Leone-Liberya,Fildişi Sahili,Burkina Faso,Gana,Togo-Benin,Nijer,Nijerya')},
 {ad:'Orta Afrika',m:S('Çad,Kamerun,Orta Afrika C.,Gabon,Kongo,Kongo DC')},
 {ad:'Afrika Boynuzu',m:S('Sudan,Güney Sudan,Etiyopya,Eritre-Cibuti,Somali')},
 {ad:'Doğu Afrika',m:S('Kenya,Uganda,Tanzanya,Ruanda-Burundi,Malavi')},
 {ad:'Güney Afrika',m:S('Angola,Zambiya,Mozambik,Zimbabve,Botsvana,Namibya,Güney Afrika,Madagaskar')}];
module.exports=build({id:'af',land:require('./land')(),bgBox:box(-30,-45,65,45),W:1500,proj:albers(-8,26,18,2),feat:R,terr,groups,
 sea:[['Madagaskar','Mozambik'],['Madagaskar','Tanzanya']],links:[],bases:['Mısır','Nijerya','Güney Afrika','Kenya','Fas','Kongo DC','Etiyopya'],tol:1.5,minRing:6,eps:.8});
