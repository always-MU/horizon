const{build,albers,box,geomMP,G}=require('./genmaps');
const g=G('us'),feat={};g.features.forEach(f=>feat[f.properties.name]=geomMP(f.geometry));
const TR={California:'Kaliforniya',Texas:'Teksas',Pennsylvania:'Pensilvanya',Virginia:'Virjinya','West Virginia':'Batı Virjinya','North Carolina':'Kuzey Karolina','South Carolina':'Güney Karolina','North Dakota':'Kuzey Dakota','South Dakota':'Güney Dakota','New Mexico':'Yeni Meksika',Hawaii:'Hawaii',Louisiana:'Louisiana',Missouri:'Missouri'};
const main=albers(29.5,45.5,-96,37.5),ak=albers(55,65,-154,50),hi=albers(8,18,-157,0);
// place Alaska & Hawaii as insets (projected units of main: ~0.0175/deg)
const P=([lo,la])=>{if(la>50&&lo<-129){const[x,y]=ak([lo,la]);return[x*.38-0.36,y*.38+0.36]}if(la<25&&lo<-150){const a=main([lo,la]),c0=main([-157,20.5]),c1=main([-104,25.2]);return[a[0]-c0[0]+c1[0],a[1]-c0[1]+c1[1]]}return main([lo,la])};
const names=Object.keys(feat).filter(n=>!['District of Columbia','Puerto Rico'].includes(n));
const T=n=>TR[n]||n;
const groups=[
 {ad:'Yeni İngiltere',m:['Maine','New Hampshire','Vermont','Massachusetts','Rhode Island','Connecticut']},
 {ad:'Orta Atlantik',m:['New York','New Jersey','Pennsylvania','Delaware','Maryland']},
 {ad:'Büyük Göller',m:['Ohio','Michigan','Indiana','Illinois','Wisconsin']},
 {ad:'Büyük Ovalar',m:['Minnesota','Iowa','Missouri','North Dakota','South Dakota','Nebraska','Kansas']},
 {ad:'Güney Atlantik',m:['Virginia','West Virginia','North Carolina','South Carolina','Georgia','Florida']},
 {ad:'Derin Güney',m:['Kentucky','Tennessee','Mississippi','Alabama','Arkansas','Louisiana']},
 {ad:'Güneybatı',m:['Texas','Oklahoma','New Mexico','Arizona']},
 {ad:'Kayalık Dağlar',m:['Montana','Idaho','Wyoming','Colorado','Utah','Nevada']},
 {ad:'Pasifik',m:['Washington','Oregon','California','Alaska','Hawaii']}
].map(x=>({ad:x.ad,m:x.m.map(T)}));
const land=require('./land')();
module.exports=build({id:'us',land,bgBox:box(-175,-5,-20,80),bgProj:main,insets:(T,R)=>['Alaska','Hawaii'].map(n=>{const i=R.P.findIndex(p=>p.n===n);const pts=T[i].mp.flatMap(p=>p[0]);let a=1e9,b=1e9,c=-1e9,d=-1e9;pts.forEach(([x,y])=>{a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)});return[a-14,b-14,c-a+28,d-b+28].map(v=>Math.round(v))}),W:1700,proj:P,feat:Object.fromEntries(names.map(n=>[T(n),feat[n]])),terr:names.map(n=>({n:T(n),src:[T(n)]})),groups,
 sea:[['Alaska','Washington'],['Hawaii','Kaliforniya']],links:[['Michigan','Wisconsin']],unlink:[['Arizona','Colorado'],['Utah','Yeni Meksika']],bases:['New York','Kaliforniya','Teksas','Florida','Illinois','Washington','Virjinya','Colorado'],tol:1.5,minRing:8,bal:{isl:0,keep:['Alaska','Hawaii']}});
if(require.main===module)require('fs').writeFileSync('/home/user/gen/us.out.json',JSON.stringify(module.exports));
