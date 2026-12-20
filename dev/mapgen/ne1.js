// Natural Earth admin-1 / admin-0 yardımcıları (yeni haritalar için)
const fs=require('fs');let A1=null,A0=null;
const mp=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
exports.adm1=c=>{A1=A1||JSON.parse(fs.readFileSync('/home/user/geo/ne1.json'));const o={};A1.features.filter(f=>f.properties.adm0_a3===c).forEach(f=>o[f.properties.name]=mp(f.geometry));return o};
exports.adm0=cont=>{A0=A0||JSON.parse(fs.readFileSync('/home/user/geo/ne0.json'));const o={};A0.features.filter(f=>f.properties.CONTINENT===cont).forEach(f=>o[f.properties.NAME]=mp(f.geometry));return o};
