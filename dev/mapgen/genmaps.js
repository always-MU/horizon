const fs=require('fs'),pc=require('/home/user/build/node_modules/polygon-clipping');
const G=f=>JSON.parse(fs.readFileSync('/home/user/geo/'+f+'.json'));
const R=Math.PI/180;
function albers(p1,p2,l0,f0){p1*=R;p2*=R;const n=(Math.sin(p1)+Math.sin(p2))/2,C=Math.cos(p1)**2+2*n*Math.sin(p1),r0=Math.sqrt(C-2*n*Math.sin(f0*R))/n;
 return([lo,la])=>{const r=Math.sqrt(C-2*n*Math.sin(la*R))/n,t=n*(lo-l0)*R;return[r*Math.sin(t),-(r0-r*Math.cos(t))]}}
function natEarth([lo,la]){const l=la*R,l2=l*l,l4=l2*l2;return[lo*R*(0.8707-0.131979*l2+l4*(-0.013791+l4*(0.003971*l2-0.001529*l4))),-(l*(1.007226+l2*(0.015085+l4*(-0.044475+0.028874*l2-0.005916*l4))))]}
const box=(x0,y0,x1,y1)=>[[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]]];
const geomMP=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
const normLon=mp=>mp.map(p=>p.map(r=>r.map(([x,y])=>[x<0?x+360:x,y])));
function area(r){let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1]}return Math.abs(a/2)}
function dp(pts,eps){if(pts.length<3)return pts;let dm=0,ix=0;const a=pts[0],b=pts[pts.length-1];
 for(let i=1;i<pts.length-1;i++){const p=pts[i];const dx=b[0]-a[0],dy=b[1]-a[1];const L=Math.hypot(dx,dy)||1e-9;const d=Math.abs(dy*p[0]-dx*p[1]+b[0]*a[1]-b[1]*a[0])/L;if(d>dm){dm=d;ix=i}}
 if(dm>eps){const l=dp(pts.slice(0,ix+1),eps),r=dp(pts.slice(ix),eps);return l.slice(0,-1).concat(r)}return[a,b]}
const dpRing=(r,e)=>{const h=Math.floor(r.length/2);return dp(r.slice(0,h+1),e).slice(0,-1).concat(dp(r.slice(h),e))};
const inside=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!=(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
const edist=(x,y,r)=>{let m=1e9;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];const dx=b[0]-a[0],dy=b[1]-a[1];const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy))}return m};

// spec: {id,W,proj,feat:{name->geometry mp}, terr:[{n, src:[names], clip?:box, xf?:fn}], groups:[{ad,m:[n...]}], sea:[[a,b]], links:[[a,b]], bases:[n], tol, minRing}
function build(S){
 const T=S.terr.map(t=>{let mp=[];t.src.forEach(s=>{let g=S.feat[s];if(!g)throw new Error(S.id+' missing '+s);if(S.norm)g=normLon(g);mp.push(...g)});
  if(t.clip)mp=pc.intersection(mp,t.clip);mp=pc.union(mp);
  return{n:t.n,mp:mp.map(poly=>poly.map(r=>r.map(p=>(t.xf||(q=>q))(S.proj(p)))))}});
 let minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;T.forEach(t=>t.mp.forEach(p=>p[0].forEach(([x,y])=>{minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y)})));
 const pad=30,k=(S.W-2*pad)/(maxx-minx),H=Math.round((maxy-miny)*k+2*pad);
 T.forEach(t=>{t.mp=t.mp.map(p=>p.map(r=>r.map(([x,y])=>[(x-minx)*k+pad,(y-miny)*k+pad])))});
 if(!S.noBal){const nT=require('./balance').balance(S,T);T.length=0;T.push(...nT)}
 // drop tiny parts
 T.forEach(t=>{const big=Math.max(...t.mp.map(p=>area(p[0])));t.mp=t.mp.filter(p=>area(p[0])>=Math.min(S.minRing||6,big*.99)).map(p=>[p[0],...p.slice(1).filter(h=>area(h)>4)])});
 const out=T.map(t=>{let d='';t.mp.forEach(p=>p.forEach(r=>{const s=dpRing(r,S.eps||.6);if(s.length>2)d+='M'+s.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join('L')+'Z'}));
  if(!t.mp.length)throw new Error(S.id+" empty "+t.n);let bp=null,ba=0;t.mp.forEach(p=>{const a=area(p[0]);if(a>ba){ba=a;bp=p}});
  const xs=bp[0].map(p=>p[0]),ys=bp[0].map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const st=Math.max(.8,Math.min(x1-x0,y1-y0)/60);let bx=0,by=0,bd=-1;
  for(let x=x0;x<x1;x+=st)for(let y=y0;y<y1;y+=st)if(inside(x,y,bp[0])&&!bp.slice(1).some(h=>inside(x,y,h))){const dd=Math.min(...bp.map(r=>edist(x,y,r)));if(dd>bd){bd=dd;bx=x;by=y}}
  return{n:t.n,d,c:[bx,by],r:+bd.toFixed(1),_a:T.indexOf(t)}});
 // adjacency
 const idx=n=>{const i=out.findIndex(o=>o.n===n);if(i<0)throw new Error(S.id+' no terr '+n);return i};
 const adj=out.map(()=>new Set()),grid={},cell=S.tol*2,cnt={};
 const dens=r=>{const o=[];for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(S.tol*.7)));for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}return o};
 const pts=T.map(t=>t.mp.flatMap(p=>p.flatMap(r=>dens(dpRing(r,.08)))));
 pts.forEach((ps,i)=>ps.forEach(p=>{const kk=Math.floor(p[0]/cell)+','+Math.floor(p[1]/cell);(grid[kk]=grid[kk]||[]).push([i,p])}));
 pts.forEach((ps,i)=>ps.forEach(p=>{const cx=Math.floor(p[0]/cell),cy=Math.floor(p[1]/cell);const hit=new Set();for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)(grid[(cx+a)+','+(cy+b)]||[]).forEach(([j,q])=>{if(j!==i&&Math.hypot(p[0]-q[0],p[1]-q[1])<S.tol)hit.add(j)});hit.forEach(j=>{const kk=Math.min(i,j)+'-'+Math.max(i,j);cnt[kk]=(cnt[kk]||0)+1})}));
 Object.entries(cnt).forEach(([kk,v])=>{if(v>=(S.minHits||3)){const[i,j]=kk.split('-').map(Number);adj[i].add(j);adj[j].add(i)}});
 (S.unlink||[]).forEach(([a,b])=>{adj[idx(a)].delete(idx(b));adj[idx(b)].delete(idx(a))});
 const sea=(S.sea||[]).map(([a,b])=>[idx(a),idx(b)]);
 [...sea,...(S.links||[]).map(([a,b])=>[idx(a),idx(b)])].forEach(([i,j])=>{adj[i].add(j);adj[j].add(i)});
 out.forEach((o,i)=>o.a=[...adj[i]]);
 // badge relaxation
 const anc=out.map(o=>o.c.slice());const MIN=S.minSep||27;
 for(let it=0;it<200;it++){let mv=false;for(let i=0;i<out.length;i++)for(let j=i+1;j<out.length;j++){const a=out[i].c,b=out[j].c;let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<MIN){mv=true;if(d<.01){dx=1;dy=0;d=1}const push=(MIN-d)/2*.6,wi=out[j].r/(out[i].r+out[j].r),wj=1-wi;a[0]-=dx/d*push*2*wi;a[1]-=dy/d*push*2*wi;b[0]+=dx/d*push*2*wj;b[1]+=dy/d*push*2*wj}}if(!mv)break}
 out.forEach((o,i)=>{o.c=o.c.map(v=>+v.toFixed(1));if(Math.hypot(o.c[0]-anc[i][0],o.c[1]-anc[i][1])>3)o.o=anc[i].map(v=>+v.toFixed(1))});
 // groups
 const K=S.groups.map(g=>({ad:g.ad,m:g.m.map(idx)}));
 const all=K.flatMap(g=>g.m);out.forEach((o,i)=>{if(!all.includes(i))throw new Error(S.id+' ungrouped '+o.n)});
 if(new Set(all).size!==all.length)throw new Error(S.id+' dup group');
 K.forEach(g=>{const ex=g.m.filter(i=>out[i].a.some(j=>!g.m.includes(j))).length;g.bonus=g.b??Math.max(2,Math.round(g.m.length*.38+ex*.3));});
 // group label points: inside group, far from badges
 placeLabels(K,T,out);
 out.forEach(o=>{delete o._a});
 const bases=(S.bases||[]).map(idx);
 // checks
 const seen=new Set([0]),q=[0];while(q.length){const x=q.pop();out[x].a.forEach(j=>{if(!seen.has(j)){seen.add(j);q.push(j)}})}
 console.error(`${S.id}: ${out.length} terr, W ${S.W} H ${H}, connected ${seen.size===out.length}`);
 out.forEach((o,i)=>{if(!seen.has(i))console.error('  UNREACHABLE',o.n)});
 if(process.env.V)out.forEach(o=>console.error('  ',o.n.padEnd(22),o.r,o.o?'moved':'',o.a.map(j=>out[j].n).join(', ')));
 K.forEach(g=>console.error('  #',g.ad,g.m.length,'+'+g.bonus));
 const R={id:S.id,W:S.W,H,P:out,K,bases,sea};
 extras(S,T,p=>[(p[0]-minx)*k+pad,(p[1]-miny)*k+pad],R);
 return R;
}
function placeLabels(K,T,out){K.forEach(g=>{let best=null,bs=-1e9;const gcx=g.m.reduce((a,i)=>a+out[i].c[0],0)/g.m.length,gcy=g.m.reduce((a,i)=>a+out[i].c[1],0)/g.m.length;const step=12;g.m.forEach(i=>{const mp=T[i].mp;mp.forEach(p=>{const xs=p[0].map(q=>q[0]),ys=p[0].map(q=>q[1]);for(let x=Math.min(...xs);x<Math.max(...xs);x+=step)for(let y=Math.min(...ys);y<Math.max(...ys);y+=step)if(inside(x,y,p[0])){const dB=Math.min(...out.map(o=>Math.hypot((o.c[0]-x)/2.2,o.c[1]-y)));const s=Math.min(dB,40)+Math.min(edist(x,y,p[0]),20)*.5-Math.hypot(x-gcx,y-gcy)*.12;if(s>bs){bs=s;best=[Math.round(x),Math.round(y)]}}})});g.l=best;g.la="middle"})}
const dRing=(r,e)=>{const s=dpRing(r,e);return s.length>2?'M'+s.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join('L')+'Z':''};
function extras(S,T,tf,R){const W=R.W,H=R.H;Object.defineProperty(R,"_fwd",{value:q=>tf((S.bgProj||S.proj)(S.bgNorm?S.bgNorm(q):q)),enumerable:false});Object.defineProperty(R,"_box",{value:S.bgBox,enumerable:false});
 // bölge dış hatları
 R.K.forEach(g=>{const rnd2=mp=>mp.map(p=>p.map(r=>r.map(([x,y])=>[Math.round(x*20)/20,Math.round(y*20)/20])));let u=[];try{u=pc.union(...g.m.map(i=>rnd2(T[i].mp)))}catch(e){console.error('union fail',g.ad,e.message);u=g.m.flatMap(i=>T[i].mp)}
  g.o=u.filter(p=>area(p[0])>8).map(p=>dRing(p[0],1.3)).join('')});
 // arka plan karası
 let landP=[];
 if(S.land){const M=Math.max(W,H)*1.5,clip=[[[-M,-M],[W+M,-M],[W+M,H+M],[-M,H+M],[-M,-M]]];
  let src=S.land;if(S.bgBox)src=pc.intersection(src,S.bgBox);
  let pj=src.map(p=>p.map(r=>r.map(q=>tf((S.bgProj||S.proj)(S.bgNorm?S.bgNorm(q):q)))));
  try{pj=pc.intersection(pj,clip)}catch(e){console.error('clip fail',e.message)}
  landP=pj.filter(p=>area(p[0])>12);R.bg=landP.map(p=>dRing(p[0],S.bgEps||1.6)).join('').replace(/\.\d/g,'');}
 if(S.insets)R.ins=S.insets(T,R);
 // gemi rotaları
 const polys=[...landP.map(p=>p[0]),...T.flatMap(t=>t.mp.map(p=>p[0]))].filter(r=>area(r)>20);
 const bb=polys.map(r=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;r.forEach(([x,y])=>{a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)});return[a,b,c,d]});
 const coast=[];polys.forEach(r=>{for(let i=0;i<r.length;i+=2)coast.push(r[i])});const cg={},CS=20;coast.forEach(p=>{const kk=Math.floor(p[0]/CS)+','+Math.floor(p[1]/CS);(cg[kk]=cg[kk]||[]).push(p)});
 const near=(x,y,d)=>{const cx=Math.floor(x/CS),cy=Math.floor(y/CS),n=Math.ceil(d/CS);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)for(const p of (cg[(cx+a)+','+(cy+b)]||[]))if(Math.hypot(p[0]-x,p[1]-y)<d)return true;return false};
 const wet=(x,y)=>x>8&&y>8&&x<W-8&&y<H-8&&!polys.some((r,i)=>x>=bb[i][0]&&x<=bb[i][2]&&y>=bb[i][1]&&y<=bb[i][3]&&inside(x,y,r))&&!near(x,y,14);
 let seed=[...S.id].reduce((a,c)=>a*31+c.charCodeAt(0),11)>>>0;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
 const pts=[];for(let t=0;t<4000&&pts.length<60;t++){const x=rnd()*W,y=rnd()*H;if(wet(x,y))pts.push([x,y])}
 const lanes=[];for(let t=0;t<3000&&lanes.length<(S.ships||5);t++){const a=pts[Math.floor(rnd()*pts.length)],b=pts[Math.floor(rnd()*pts.length)];if(!a||!b)break;const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<140||L>520)continue;
  let ok=true;for(let k=1;k<L/7;k++){const f=k*7/L;if(!wet(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)){ok=false;break}}if(ok&&!lanes.some(l=>Math.hypot(l[0]-a[0],l[1]-a[1])<60))lanes.push([...a,...b].map(v=>Math.round(v)))}
 R.ships=lanes;console.error(`  ${R.id}: bg ${(R.bg||'').length}B, lanes ${lanes.length}, outlines ${R.K.map(g=>g.o.length).join('/')}`);
}
// Kaliningrad Rusya'dan kopuk bir parça: oyunda kafa karıştırmasın diye Litvanya'ya katılır
function splitKal(mp){const rest=[],kal=[];mp.forEach(p=>{const r=p[0];let x=0,y=0;r.forEach(q=>{x+=q[0];y+=q[1]});x/=r.length;y/=r.length;(x>19&&x<23.5&&y>54&&y<55.6?kal:rest).push(p)});return{rest,kal}}
module.exports={splitKal,placeLabels,build,extras,area,dRing,pc,albers,natEarth,box,geomMP,G};
