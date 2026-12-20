const fs=require('fs');let L=null;
module.exports=()=>{if(L)return L;const g=JSON.parse(fs.readFileSync('/home/user/geo/land50.json'));L=[];g.features.forEach(f=>{const mp=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;mp.forEach(p=>L.push(p))});return L};
