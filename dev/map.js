const fs=require('fs');
const g=JSON.parse(fs.readFileSync(process.argv[2]));
const K=110,c39=Math.cos(39*Math.PI/180),LON0=25.6,LAT0=42.15;
const pr=([lo,la])=>[(lo-LON0)*c39*K,(LAT0-la)*K];
const area=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1]}return Math.abs(a/2)};
function dp(pts,eps){if(pts.length<3)return pts;let dm=0,ix=0;const a=pts[0],b=pts[pts.length-1];
 for(let i=1;i<pts.length-1;i++){const p=pts[i];const dx=b[0]-a[0],dy=b[1]-a[1];const L=Math.hypot(dx,dy)||1e-9;const d=Math.abs(dy*p[0]-dx*p[1]+b[0]*a[1]-b[1]*a[0])/L;if(d>dm){dm=d;ix=i}}
 if(dm>eps){const l=dp(pts.slice(0,ix+1),eps),r=dp(pts.slice(ix),eps);return l.slice(0,-1).concat(r)}return[a,b]}
const out=[];const raw=[];
let minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;
g.features.forEach(f=>{const polys=f.geometry.type=='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
 const rings=polys.map(p=>p[0].map(pr)).filter(r=>area(r)>3);
 raw.push(polys.flatMap(p=>p[0].map(pr)));
 let d='',big=null,ba=0;rings.forEach(r=>{const a=area(r);if(a>ba){ba=a;big=r}const h=Math.floor(r.length/2);const s=dp(r.slice(0,h+1),.55).slice(0,-1).concat(dp(r.slice(h),.55));d+='M'+s.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L')+'Z';s.forEach(p=>{minx=Math.min(minx,p[0]);maxx=Math.max(maxx,p[0]);miny=Math.min(miny,p[1]);maxy=Math.max(maxy,p[1])})});
 // label point: pole-ish: grid search inside biggest ring maximizing distance to edge
 const inside=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!=(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
 const edist=(x,y,r)=>{let m=1e9;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];const dx=b[0]-a[0],dy=b[1]-a[1];const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy))}return m};
 let bx=0,by=0,bd=-1;const xs=big.map(p=>p[0]),ys=big.map(p=>p[1]);
 for(let x=Math.min(...xs);x<Math.max(...xs);x+=1.5)for(let y=Math.min(...ys);y<Math.max(...ys);y+=1.5)if(inside(x,y,big)){const d=edist(x,y,big);if(d>bd){bd=d;bx=x;by=y}}
 out.push({n:f.properties.name,d,c:[+bx.toFixed(1),+by.toFixed(1)],r:+bd.toFixed(1)});
});
// adjacency via close raw points
const adj=out.map(()=>new Set());
const grid={},cell=2;raw.forEach((pts,i)=>pts.forEach(p=>{const k=Math.floor(p[0]/cell)+','+Math.floor(p[1]/cell);(grid[k]=grid[k]||[]).push([i,p])}));
const cnt={};
raw.forEach((pts,i)=>pts.forEach(p=>{const cx=Math.floor(p[0]/cell),cy=Math.floor(p[1]/cell);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)(grid[(cx+a)+','+(cy+b)]||[]).forEach(([j,q])=>{if(j!==i&&Math.hypot(p[0]-q[0],p[1]-q[1])<1.2){const k=Math.min(i,j)+'-'+Math.max(i,j);cnt[k]=(cnt[k]||0)+1}})}));
Object.entries(cnt).forEach(([k,v])=>{if(v>=4){const[i,j]=k.split('-').map(Number);adj[i].add(j);adj[j].add(i)}});
out.forEach((o,i)=>o.a=[...adj[i]]);
console.error('bbox',minx,miny,maxx,maxy);
out.forEach(o=>console.error(o.n.padEnd(15),o.r,o.a.map(j=>out[j].n).join(',')));
fs.writeFileSync(process.argv[3],JSON.stringify(out));
