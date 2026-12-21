// Toprak büyüklüklerini dengeler: devleri böler, cüceleri komşularıyla birleştirir (aynı bonus bölgesi içinde).
const pc=require('/home/user/build/node_modules/polygon-clipping');
const ringA=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1]}return Math.abs(a/2)};
const mpA=mp=>mp.reduce((s,p)=>s+ringA(p[0])-p.slice(1).reduce((h,r)=>h+ringA(r),0),0);
const inR=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!=(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
const inMP=(x,y,mp)=>mp.some(p=>inR(x,y,p[0])&&!p.slice(1).some(h=>inR(x,y,h)));
function bbox(mp){let a=1e9,b=1e9,c=-1e9,d=-1e9;mp.forEach(p=>p[0].forEach(([x,y])=>{a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}));return[a,b,c,d]}
function samples(mp,n){const[a,b,c,d]=bbox(mp);const st=Math.sqrt((c-a)*(d-b)/n/1.3)||1;const o=[];for(let x=a+st/2;x<c;x+=st)for(let y=b+st/2;y<d;y+=st)if(inMP(x,y,mp))o.push([x,y]);return o}
const cent=pts=>[pts.reduce((s,p)=>s+p[0],0)/pts.length,pts.reduce((s,p)=>s+p[1],0)/pts.length];
function kmeans(pts,k){const C=[pts[0]];while(C.length<k){let bi=0,bd=-1;pts.forEach((p,i)=>{const d=Math.min(...C.map(c=>Math.hypot(p[0]-c[0],p[1]-c[1])));if(d>bd){bd=d;bi=i}});C.push(pts[bi])}
 // dengeli k-means: her küme kapasitesi ~ n/k
 let cs=C.map(c=>c.slice());for(let it=0;it<40;it++){const cap=Math.ceil(pts.length/k);const cnt=Array(k).fill(0);const asg=[];
  const pairs=[];pts.forEach((p,i)=>cs.forEach((c,j)=>pairs.push([Math.hypot(p[0]-c[0],p[1]-c[1]),i,j])));pairs.sort((a,b)=>a[0]-b[0]);
  for(const[,i,j]of pairs){if(asg[i]!==undefined||cnt[j]>=cap)continue;asg[i]=j;cnt[j]++}
  cs=cs.map((c,j)=>{const m=pts.filter((p,i)=>asg[i]===j);return m.length?cent(m):c})}
 return cs}
function clipHalf(poly,a,b){// keep side closer to a than b
 const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,nx=b[0]-a[0],ny=b[1]-a[1];const f=p=>(p[0]-mx)*nx+(p[1]-my)*ny;const o=[];
 for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],fp=f(p),fq=f(q);if(fp<=0)o.push(p);if((fp<0)!=(fq<0)){const t=fp/(fp-fq);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return o}
const DIR=['Doğu','Güneydoğu','Güney','Güneybatı','Batı','Kuzeybatı','Kuzey','Kuzeydoğu'];
const DV={'Doğu':[1,0],'Güneydoğu':[.7,.7],'Güney':[0,1],'Güneybatı':[-.7,.7],'Batı':[-1,0],'Kuzeybatı':[-.7,-.7],'Kuzey':[0,-1],'Kuzeydoğu':[.7,-.7],'Orta':[0,0]};
function dirName(base,pcs){const c=cent(pcs),sp=Math.max(...pcs.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])))||1;
 if(pcs.length===2){const dx=pcs[1][0]-pcs[0][0],dy=pcs[1][1]-pcs[0][1];if(Math.abs(dx)>Math.abs(dy))return dx>0?['Batı','Doğu']:['Doğu','Batı'];return dy>0?['Kuzey','Güney']:['Güney','Kuzey']}
 const L=Object.keys(DV),v=pcs.map(p=>[(p[0]-c[0])/sp,(p[1]-c[1])/sp]);let best=null,bc=1e9;
 const rec=(i,used,acc,cost)=>{if(cost>=bc)return;if(i===v.length){bc=cost;best=acc.slice();return}for(const l of L){if(used.has(l))continue;const d=DV[l];const cc=Math.hypot(v[i][0]-d[0]*.85,v[i][1]-d[1]*.85);used.add(l);acc.push(l);rec(i+1,used,acc,cost+cc);acc.pop();used.delete(l)}};
 rec(0,new Set(),[],0);return best}
function splitMP(mp,k){const pts=samples(mp,500);if(pts.length<k*4)return null;const C=kmeans(pts,k);const[a,b,c,d]=bbox(mp);const M=Math.max(c-a,d-b)*3;
 return C.map((ci,i)=>{let cell=[[a-M,b-M],[c+M,b-M],[c+M,d+M],[a-M,d+M]];C.forEach((cj,j)=>{if(j!==i)cell=clipHalf(cell,ci,cj)});cell.push(cell[0]);
  let r=[];try{r=pc.intersection(mp,[[cell]])}catch(e){try{r=pc.intersection(mp.map(p=>p.map(q=>q.map(([x,y])=>[Math.round(x*50)/50,Math.round(y*50)/50]))),[[cell]])}catch(e2){}}return{mp:r,c:ci}}).filter(p=>p.mp.length)}
// T: [{n,mp}] (piksel), S: spec. tol: komşuluk toleransı
const OV={
 us:{rn:{'Vermont ve çevresi':'Yeni İngiltere'},gn:{'Orta Atlantik':'Kuzeydoğu'}},
 eu:{noMerge:['Türkiye'],rn:{'Kuzey Fransa ve çevresi':'Kuzey Fransa ve Benelüks','Azerbaycan ve çevresi':'Kafkasya','Litvanya ve çevresi':'Baltık'},gn:{'Batı Doğu Avrupa':'Doğu Avrupa','Doğu Doğu Avrupa':'Rusya'}},
 jp:{gn:{'Kuzey Hokkaido-Tohoku':'Hokkaido','Güney Hokkaido-Tohoku':'Tohoku'}},
 wd:{noMerge:['Türkiye','Yeni Zelanda'],gn:{'Doğu Avrupa (Doğu)':'Rusya','Doğu Avrupa (Batı)':'Doğu Avrupa'},rn:{'Batı Doğu Kanada':'Ontario','Doğu Doğu Kanada':'Quebec','Batı Avrupa ve çevresi':'Batı Avrupa','Doğu Avrupa ve çevresi':'Doğu Avrupa','Doğu Çin-Kore':'Doğu Çin ve Kore','Doğu Avustralya-Yeni Zelanda':'Doğu Avustralya ve YZ'}},
 in:{rn:{'Manipur ve çevresi':'Kuzeydoğu Eyaletleri'}}};
function balance(S,T){const B={...(S.bal||{}),...(OV[S.id]||{})};if(B.off)return T;
 const total=T.reduce((s,t)=>s+mpA(t.mp),0),N=global.HZN||B.n||T.length,tgt=total/N,lo=B.lo||.42,hi=B.hi||2.3;
 const gOf={};S.groups.forEach((g,gi)=>g.m.forEach(n=>gOf[n]=gi));
 const map={};// eski ad -> [yeni adlar]
 const before=T.map(t=>mpA(t.mp));
 // 1) devleri böl
 let U=[];T.forEach(t=>{const a=mpA(t.mp);if(a>hi*tgt&&!(B.keep||[]).includes(t.n)&&!(B.noMerge||[]).includes(t.n)){const k=Math.min(B.maxk||6,Math.round(a/(tgt*1.35)));const p=k>1&&splitMP(t.mp,k);
   if(p&&p.length>1){const nm=dirName(t.n,p.map(x=>x.c));const names=p.map((x,i)=>(nm[i]+' '+t.n));const dup={};names.forEach((n,i)=>{dup[n]=(dup[n]||0)+1;if(dup[n]>1)names[i]=n+' '+dup[n]});
    p.forEach((x,i)=>U.push({n:names[i],mp:x.mp,g:gOf[t.n],src:[t.n],c:x.c,piece:1,nm:[names[i]]}));map[t.n]=names;return}}
  U.push({n:t.n,mp:t.mp,g:gOf[t.n],src:[t.n],nm:[t.n]});map[t.n]=[t.n]});
 // 2) cüceleri birleştir
 const tol=(S.tol||1.5)*1.6;const pts=u=>{const o=[];u.mp.forEach(p=>p.forEach(r=>{for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/tol));for(let s=0;s<n;s++)o.push([a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n])}}));return o};
 const touch=(u,v)=>{const A=u._p||(u._p=pts(u)),Bp=v._p||(v._p=pts(v));const bb=bbox(v.mp);let h=0;const g={},cs=tol*2;Bp.forEach(p=>{const k=Math.floor(p[0]/cs)+','+Math.floor(p[1]/cs);(g[k]=g[k]||[]).push(p)});
  for(const p of A){if(p[0]<bb[0]-tol||p[0]>bb[2]+tol||p[1]<bb[1]-tol||p[1]>bb[3]+tol)continue;const cx=Math.floor(p[0]/cs),cy=Math.floor(p[1]/cs);let hit=false;for(let a=-1;a<=1&&!hit;a++)for(let b=-1;b<=1&&!hit;b++)for(const q of g[(cx+a)+','+(cy+b)]||[])if(Math.hypot(p[0]-q[0],p[1]-q[1])<tol){hit=true;break}if(hit&&++h>=4)return true}return false};
 const pri=new Set(S.bases||[]);const areaOf={};U.forEach(u=>areaOf[u.n]=mpA(u.mp));
 for(let guard=0;guard<500;guard++){U.forEach(u=>u.a=mpA(u.mp));const NM=new Set(B.noMerge||[]);const cand=U.filter(u=>u.a<lo*tgt&&!u.noNb&&!NM.has(u.n)).sort((a,b)=>a.a-b.a);if(!cand.length)break;const u=cand[0];
  let nb=U.filter(v=>v!==u&&!NM.has(v.n)&&v.g===u.g&&touch(u,v)).sort((a,b)=>(!!a.piece-!!b.piece)||(a.a-b.a));
  if(!nb.length&&u.a<(B.isl??.13)*tgt){const sl=(S.sea||[]).filter(p=>u.src.includes(p[0])||u.src.includes(p[1])).map(p=>u.src.includes(p[0])?p[1]:p[0]);nb=U.filter(v=>v!==u&&!NM.has(v.n)&&v.src.some(x=>sl.includes(x))).sort((a,b)=>a.a-b.a)}if(!nb.length){u.noNb=1;continue}const v=nb[0];
  const rd=m=>m.map(p=>p.map(r=>r.map(([x,y])=>[Math.round(x*50)/50,Math.round(y*50)/50])));let mp;try{mp=pc.union(rd(u.mp),rd(v.mp))}catch(e){mp=[...u.mp,...v.mp]}const src=[...v.src,...u.src];
  // ad: başkent/üs önce, sonra büyüklük
  const mem=[...v.nm,...u.nm],ord=mem.slice().sort((a,b)=>(pri.has(b)-pri.has(a))||((areaOf[b]||0)-(areaOf[a]||0)));
  const nm=ord.length===1?ord[0]:ord.length===2?ord[0]+'-'+ord[1]:ord[0]+' ve çevresi';
  const w={n:nm,mp,g:u.g,src,a:mpA(mp),nm:mem,piece:u.piece||v.piece};U=U.filter(x=>x!==u&&x!==v);U.push(w)}
 // isimleri eşle
 Object.keys(map).forEach(n=>{map[n]=U.filter(u=>u.src.includes(n)).map(u=>u.n)});
 // aynı ada düşen birleşmeleri ayır
 const cn={};U.forEach(u=>{cn[u.n]=(cn[u.n]||0)+1});
 const ctr=u=>{const s=samples(u.mp,60);return s.length?cent(s):[0,0]};U.forEach(u=>u.cc=u.c||ctr(u));
 const pick=(n,other)=>{const L=map[n];if(!L)return n;if(L.length===1||!other)return L[0];const o=U.find(u=>u.n===(map[other]||[other])[0]);if(!o)return L[0];let b=L[0],bd=1e18;L.forEach(x=>{const u=U.find(q=>q.n===x);const d=Math.hypot(u.cc[0]-o.cc[0],u.cc[1]-o.cc[1]);if(d<bd){bd=d;b=x}});return b};
 const fixPair=arr=>{const seen=new Set();return(arr||[]).map(([a,b])=>[pick(a,b),pick(b,a)]).filter(([a,b])=>{const k=[a,b].sort().join('|');if(a===b||seen.has(k))return false;seen.add(k);return true})};
 S.sea=fixPair(S.sea);S.links=fixPair(S.links);S.unlink=fixPair(S.unlink);
 S.bases=[...new Set((S.bases||[]).map(n=>{const L=map[n]||[n];return L.map(x=>U.find(u=>u.n===x)).sort((a,b)=>b.a-a.a)[0].n}))];
 let G=S.groups.map((g,gi)=>({ad:g.ad,b:g.b,m:U.filter(u=>u.g===gi)}));
 if(!B.keepGroups){const avg=U.length/G.length;
  // küçük grupları komşuya kat
  for(let it=0;it<20;it++){const sm=G.filter(g=>g.m.length<Math.max(3,avg*.45)).sort((a,b)=>a.m.length-b.m.length)[0];if(!sm)break;
   const nbG=G.filter(g=>g!==sm&&g.m.some(v=>sm.m.some(u=>touch(u,v)))).sort((a,b)=>a.m.length-b.m.length);if(!nbG.length){sm.m.lonely=1;if(G.every(g=>g.m.lonely||g.m.length>=Math.max(3,avg*.45)))break;continue}
   const t=nbG[0];t.m.push(...sm.m);const nm=(t.ad+' ve '+sm.ad);t.ad=nm.length<=22?nm:t.ad;G=G.filter(g=>g!==sm)}
  // büyük grupları böl
  const avg2=U.length/G.length;const NG=[];G.forEach(g=>{const k=Math.round(g.m.length/avg2);if(k<2||g.m.length<avg2*1.6){NG.push(g);return}
   const pts=g.m.map(u=>u.cc);const C=kmeans(pts,k);const has=(x,n)=>x.n===n||x.src.includes(n)||(x.nm||[]).includes(n);const nbr=(x,y)=>touch(x,y)||[...(S.sea||[]),...(S.links||[])].some(p=>has(x,p[0])&&has(y,p[1])||has(x,p[1])&&has(y,p[0]));
   const asg=new Map();const parts=C.map(c=>{let b=null,bd=1e18;g.m.forEach(u=>{if(asg.has(u))return;const d=Math.hypot(u.cc[0]-c[0],u.cc[1]-c[1]);if(d<bd){bd=d;b=u}});asg.set(b,1);return[b]});
   for(let it=0;it<g.m.length*3&&asg.size<g.m.length;it++){const order=parts.map((m,j)=>j).sort((a,b)=>parts[a].length-parts[b].length);let done=false;for(const j of order){const cj=cent(parts[j].map(u=>u.cc));let b=null,bd=1e18;g.m.forEach(u=>{if(asg.has(u))return;if(!parts[j].some(x=>nbr(x,u)))return;const d=Math.hypot(u.cc[0]-cj[0],u.cc[1]-cj[1]);if(d<bd){bd=d;b=u}});if(b){parts[j].push(b);asg.set(b,1);done=true;break}}if(!done)break}
   g.m.forEach(u=>{if(!asg.has(u))parts[0].push(u)});
   const nm=dirName(g.ad,parts.map(m=>cent(m.map(u=>u.cc))));const dirBase=/^(Kuzey|Güney|Doğu|Batı|Orta|Kuzeydoğu|Kuzeybatı|Güneydoğu|Güneybatı) /.test(g.ad);parts.forEach((m,j)=>NG.push({ad:dirBase?g.ad+' ('+nm[j]+')':nm[j]+' '+g.ad,m}))});
  G=NG;
  // bağlılık kontrolü
  G.forEach(g=>{const seen=new Set([g.m[0]]),q=[g.m[0]];while(q.length){const x=q.pop();g.m.forEach(v=>{if(!seen.has(v)&&(touch(x,v)||(S.sea||[]).some(p=>(x.n===p[0]&&v.n===p[1])||(x.n===p[1]&&v.n===p[0])))){seen.add(v);q.push(v)}})}if(seen.size<g.m.length)console.error('    group not connected',g.ad,g.m.filter(v=>!seen.has(v)).map(v=>v.n).join(','))})}
 const rn=B.rn||{},gn=B.gn||{};U.forEach(u=>{if(rn[u.n]){const o=u.n;u.n=rn[o];Object.keys(map).forEach(k=>map[k]=map[k].map(x=>x===o?u.n:x))}});G.forEach(g=>{if(gn[g.ad])g.ad=gn[g.ad]});const RN=o=>rn[o]||o;['sea','links','unlink'].forEach(k=>S[k]=(S[k]||[]).map(p=>p.map(RN)));S.bases=S.bases.map(RN);
 S.groups=G.map(g=>({ad:g.ad,b:g.b,m:g.m.map(u=>u.n)}));
 U.forEach(u=>{const r=mpA(u.mp)/tgt;if(r<.3||r>2.6)console.error('    outlier',u.n,r.toFixed(2))});
 const aft=U.map(u=>mpA(u.mp)).sort((a,b)=>a-b),bs=before.slice().sort((a,b)=>a-b);
 console.error(`  balance ${S.id}: ${T.length}->${U.length}  max/min ${(bs[bs.length-1]/bs[0]).toFixed(0)}->${(aft[aft.length-1]/aft[0]).toFixed(1)}  p90/p10 ${(bs[Math.floor(bs.length*.9)]/bs[Math.floor(bs.length*.1)]).toFixed(1)}->${(aft[Math.floor(aft.length*.9)]/aft[Math.floor(aft.length*.1)]).toFixed(1)}`);
 return U.map(u=>({n:u.n,mp:u.mp}))}
module.exports={balance,mpA};
