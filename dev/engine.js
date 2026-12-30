// Eski yerel kayıtlar bu cihazın misafir bölümünde kalır. Otomatik içe aktarılmaz.
let accountId='',accountEpoch=0;
const scopedKey=k=>accountId?'hz:'+encodeURIComponent(accountId)+':'+k:k;
const vault={
 getItem:k=>localStorage.getItem(scopedKey(k)),
 setItem:(k,v)=>localStorage.setItem(scopedKey(k),v),
 removeItem:k=>localStorage.removeItem(scopedKey(k))
};
function readLocal(key,otherwise){
 try{return JSON.parse(vault.getItem(key))||otherwise}catch{return otherwise}
}
// ---------- Oyun durumu ----------
let st=null,busy=false,token=0,zoom=1;
const NET={on:false,host:false,id:null,code:null};
const myTurn=()=>!NET.on||(st&&P().uid===NET.id);
const $=id=>document.getElementById(id);
const rnd=n=>Math.floor(Math.random()*n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const P=()=>st.players[st.cur];
const owned=p=>st.owner.reduce((a,o,i)=>(o===p&&a.push(i),a),[]);
const kingdomsOf=p=>KING.map((k,ki)=>REG.every((g,i)=>g[1]!==ki||st.owner[i]===p)?ki:-1).filter(k=>k>=0);
// Tur başı birliğin kalemleri: [açıklama, sayı]. Toplamı da ekrandaki döküm de buradan çıkar.
function incomeParts(p){
  const n=owned(p).length,t=Math.floor(n/3),L=[t<3?['En az',3]:[`${n} ${WU('il','bölge')}`,t]];
  for(const k of kingdomsOf(p))L.push([KING[k].ad,KING[k].bonus]);
  const sum=()=>L.reduce((a,x)=>a+x[1],0);
  if(st.balance===2){
    if(st.map==='vsv2'&&st.turn===1&&p===0)L.push(['İlk tur dengesi',Math.max(1,sum()-2)-sum()]);
    if(MD.hub!=null&&st.owner[MD.hub]===p)L.push(['Merkez Adası',2]);
  }
  if(st.mode==='turbo')L.push(['Turbo',sum()]);
  if(st.players[p].ai&&st.diff==='hard')L.push(['Zor',Math.ceil(sum()*1.25)-sum()]);
  return L}
const income=p=>incomeParts(p).reduce((a,x)=>a+x[1],0);
// Madalya bozulunca eldeki sayı dökümle tutmaz, o zaman gösterilmez
function incomeNote(){const L=incomeParts(st.cur);if(L.reduce((a,x)=>a+x[1],0)!==st.reserve+st.placed.length)return'';
  return '<span class="sm gain">'+L.map(([t,n])=>`${esc(t)} <i>${n<0?'−'+-n:'+'+n}</i>`).join(' · ')+'</span>'}
const quickN=()=>Math.ceil(REG.length*.62);

// Biten ya da silinen oyunun saati: buluttaki eski kopya sonraki eşitlemede geri gelmesin
const curGone=()=>vault.setItem('horizon-cur-del',String(Date.now()));
function save(){if(NET.on){NET.push&&NET.push();return}try{if(st&&st.winner==null){st.savedAt=Date.now();vault.setItem('horizon1',JSON.stringify(st))}else{vault.removeItem('horizon1');curGone()}}catch(e){toast('Otomatik kayıt yapılamadı. Cihazda yer açıp tekrar kaydet.',3500);return}window.hzCloudCur&&hzCloudCur()}
function log(s){st.log.unshift(`T${st.turn} · ${s}`);if(st.log.length>120)st.log.length=120}
function toast(s,ms=1600){const t=$('toast');t.innerHTML=withTank(esc(s));t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',ms)}

// ---------- Armalar ----------
const statIcon=d=>`<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const mapIcon=statIcon('M2 4l5-2 6 2 5-2v14l-5 2-6-2-5 2zM7 2v14M13 4v14');
// Saldırı simgesi: bronz tank. Yazılarda ⚔ yerine de o çizilir, böylece eski kayıt ve sohbetler de aynı görünür.
const TANKSRC='/*TANK*/',tankIcon='<i class="tank" aria-hidden="true"></i>';
document.documentElement.style.setProperty('--tank',`url(${TANKSRC})`);
// HTML bekler: düz yazı önce esc() ile geçirilir. Etiketlerin içindeki ⚔ değişmez.
const withTank=s=>String(s).replace(/⚔\uFE0F?(?![^<>]*>)/g,tankIcon);
const diceIcon=statIcon('M2 5q0-3 3-3h10q3 0 3 3v10q0 3-3 3H5q-3 0-3-3zM5 6h2M13 6h2M9 10h2M5 14h2M13 14h2');
// Sabit altın armalar, platforma göre değişen emoji yerine
const CRESTE=[
 'M17 8l4 2 5 1-1 5 2 4-4-1 2 5-4-1-4 6-4-6-4 1 2-5-4 1 2-4-1-5 5-1z M11 14l4 3v-2z M23 14l-4 3v-2z M14 19l3 3 3-3z',
 'M7 8l7 5 3-2 3 2 7-5-2 10 2 3-5 1-5 7-5-7-5-1 2-3z M10 15l5 5-1-4z M24 15l-5 5 1-4z M15 23l2 3 2-3z',
 'M16 16l-1-4 4-2 3 2-3 1v3l9-6-2 6-6 3 6-1-3 4-5-1 3 6-4-2-4 2 3-6-5 1-3-4 6 1-6-3-2-6z',
 'M17 8l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
 'M17 8l9 10-9 11-9-11z M17 13l-4 5 4 6 4-6z',
 'M7 12l6 5 4-8 4 8 6-5-4 12H11z M11 25h12v2H11z'
];
function crest(col){const ci=Math.max(0,COLORS.findIndex(c=>c[0]===col));return`<svg class="crest" viewBox="0 0 34 40"><defs><linearGradient id="cg${ci}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".95"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient></defs><path d="M3 4h28v14c0 10-7 16-14 20C10 34 3 28 3 18z" fill="${col}"/><path d="M3 4h28v14c0 10-7 16-14 20C10 34 3 28 3 18z" fill="url(#cg${ci})" stroke="#e8c46c" stroke-width="2.2"/><path d="M6.5 7h21v11c0 8-5 12.5-10.5 15.5C11.5 30.5 6.5 26 6.5 18z" fill="none" stroke="#ffe7a8" stroke-opacity=".35" stroke-width=".8"/><path d="${CRESTE[ci]}" fill="#ffe4a2" fill-rule="evenodd" stroke="#3c230e" stroke-width=".55" stroke-linejoin="round"/></svg>`}
const CASTLE_BIG=`<svg viewBox="0 0 64 64"><path d="M8 6h48v22c0 16-12 26-24 32C20 54 8 44 8 28z" fill="#c9973f" stroke="#ffe3a0" stroke-width="2"/><path d="M8 6h48v22c0 16-12 26-24 32C20 54 8 44 8 28z" fill="url(#gC)" opacity=".6"/><g transform="translate(18 14) scale(1.15)">${CASTLE.replace(/#e3b85a/g,'#5a3f12').replace('#3a2a0e','#f3d488')}</g></svg>`;
// ---------- Kurulum ekranı ----------
let setupN=3,setupMode='full',setupDiff='normal',setupMap='tr',setupDeal='draft';
const setupP=DEFNAMES.map((n,i)=>({name:n,ai:i>0,c:i}));
const nextColor=(cur,used)=>{for(let k=1;k<=COLORS.length;k++){const c=(cur+k)%COLORS.length;if(!used.includes(c))return c}return cur};
function drawSetup(){
  if(!setupP[0].ai)setupP[0].civ??=myCiv();fillCivs(setupP.slice(0,setupN),p=>p.ai);
  showArena('seg',setupMap,setupN);
  $('segN').innerHTML=[2,3,4,5,6].map(n=>`<button data-n="${n}" ${plFit(setupMap,n)!==n?'disabled':''} class="${n===setupN?'on':''}">${n}</button>`).join('');
  $('plist').innerHTML=setupP.slice(0,setupN).map((p,i)=>`<div class="pl" style="${playerTint(p.c)}"><button class="sw" data-c="${i}" style="background:${COLORS[p.c][0]}" aria-label="Rengi değiştir">${crest(COLORS[p.c][0])}</button><input id="pn${i}" maxlength="14" value="${p.name.replace(/"/g,'')}" aria-label="Oyuncu ${i+1} adı">${civButton(p.civ,`data-v="${i}"`,true)}<button data-t="${i}">${p.ai?'Bot':'Oyuncu'}</button></div>`).join('');
}
$('segN').onclick=e=>{let n=+e.target.dataset.n;if(n&&plFit(setupMap,n)!==n){toast(`👥 ${MAPS[setupMap].ad} ${plTxt(MAPS[setupMap])} bir harita. Başka harita seç.`,2200);return}if(n){readNames();setupN=n;const used=[];setupP.slice(0,n).forEach(p=>{if(used.includes(p.c))p.c=nextColor(p.c,used);used.push(p.c)});drawSetup();typeof segGridN==='function'&&segGridN(n)}};
// Aynı telefonda herkesin rengi serbestçe değişir
const setupPal=p=>{const L=setupP.slice(0,setupN);return{who:p.name,cur:()=>p.c,list:()=>L.filter(q=>q!==p).map(q=>({c:q.c,ad:q.name})),set:c=>{swapColor(L,p,c);drawSetup()}}};
$('plist').onclick=e=>{const ci=e.target.closest('[data-c]')?.dataset.c;if(ci!==undefined){readNames();return pickColor(setupPal(setupP[ci]))}
  const v=e.target.closest('#plist [data-v]')?.dataset.v;if(v!==undefined){readNames();const p=setupP[v],taken=p.ai?setupP.slice(0,setupN).filter(q=>q!==p).map(q=>q.civ):[];
    return pickCiv(p.civ,id=>{p.civ=id;if(v==='0'&&!p.ai)try{vault.setItem('horizon-civ',id)}catch(e){}drawSetup()},taken,setupPal(p))}
  const i=e.target.dataset.t;if(i!==undefined){readNames();setupP[i].ai=!setupP[i].ai;drawSetup()}};
const segPick=(id,f)=>$(id).onclick=e=>{const v=e.target.dataset.v;if(!v)return;[...$(id).children].forEach(b=>b.classList.toggle('on',b===e.target));f(v)};
const DN={easy:'🙂 Kolay: bilgisayar dağınık oynar, risk almaz, sık sık duraksar.',normal:'😐 Normal: bilgisayar mantıklı saldırır, bölge bonuslarını hedefler.',hard:'😈 Zor: bilgisayar birliklerini tek cephede toplar, lideri avlar ve %25 fazla takviye alır.'};
const setDiff=v=>{setupDiff=v;$('diffNote').textContent=DN[v]};setDiff('normal');
segPick('segMode',v=>setupMode=v);segPick('segDiff',setDiff);segPick('segDeal',v=>setupDeal=v);
const UNIT={vsv2:'toprak',triav2:'toprak',tac4v2:'toprak',tac5v2:'toprak',tac6v2:'toprak',vs:'toprak',tria:'toprak',tac4:'toprak',tac5:'toprak',tac6:'toprak',tr:'il',us:'eyalet',ru2:'bölge',cn:'eyalet',eu:'ülke',wd:'bölge',in:'eyalet',jp:'il',af:'ülke'};
const plTxt=m=>m.pl?(m.pl[0]===m.pl[1]?m.pl[0]+' kişilik':m.pl[0]+'-'+m.pl[1]+' kişilik'):'';
function plFit(id,n){const m=MAPS[id];return m&&m.pl?Math.min(m.pl[1],Math.max(m.pl[0],n)):n}
// Sabit başkentli haritalar (VS, TRİA, TAÇ). TAÇ tek kart; oyuncu sayısına göre tac4/5/6 açılır.
function arenaId(id,n){return /^tac[456]v2$/.test(id)?'tac'+n+'v2':/^tac[456]$/.test(id)?'tac'+n:id}
// Önizlemede her diyar tek bir SVG yolu. Asıl harita ve birlik renklerine dokunulmaz.
function playerTint(index){
  const c=COLORS[index][0];
  return `--player:${c};--wash:${c}70`;
}
function arenaArt(m){
  const inks=['#d96048','#57a5c6','#79ae63','#e6b54c','#a982b5','#e88843','#4fb79b','#d7cd7a','#be7860'];
  const offset=({tr:0,in:2,jp:5,af:3,us:1,ru2:6,cn:0,eu:4,wd:2})[m.id]??0;
  const land=m.K.map((k,j)=>{
    const ink=inks[(j+offset)%inks.length];
    return `<path style="--land:${ink}" d="${m.th?m.th[j]:k.m.map(i=>m.P[i].d).join('')}"/>`;
  }).join('');
  const island=m.hub==null?'':`<path class="island" d="${m.P[m.hub].d}"/>`;
  const pins=(m.caps||[]).map(i=>`<circle cx="${m.P[i].c[0]}" cy="${m.P[i].c[1]}" r="24" fill="#fff5b7" stroke="#292019" stroke-width="8"/>`).join('');
  return `<svg aria-hidden="true" viewBox="0 0 ${m.W} ${m.H}" preserveAspectRatio="xMidYMid meet">${land}${island}${pins}</svg>`;
}
function showArena(pre,id,n){
  const m=MAPS[arenaId(id,n)]||MAPS.tr,note=$(pre+'Note'),deal=$(pre+'Deal');
  if(deal)deal.style.display=deal.previousElementSibling.style.display=m.caps?'none':'';
  if(!note)return;note.hidden=!m.caps;if(!m.caps)return;
  const route=m.id==='vsv2'?'Üç kara geçidi ve iki deniz yolu. İlk oynayan ilk turda 2 eksik takviye alır.':m.id==='triav2'?'Her rakibe üç ayrı yol var. Uçtaki tek birlikli bölgeler birbirine saldırabilir.':'Adayı tur başında tutarsan +2 birlik alırsın. Adadan her bölgeye saldırabilir, kendi bölgelerine birlik taşıyabilirsin.';
  const card=$(pre+'Map').querySelector('[data-m="tac4v2"]');
  if(card?.querySelector('svg')&&m.hub!=null)card.querySelector('svg').outerHTML=arenaArt(m);
  note.innerHTML=`⭐ <b>Sabit başkentler:</b> ${m.caps.map(i=>m.P[i].n).join(' · ')}<br>Herkes hazır ordularla, eşit cephelerle başlar. ${route}`;
}
const SZN={s:'Küçük',m:'Orta',l:'Büyük'};
function mapSizes(b){if(MAPS[b]&&MAPS[b].caps)return[[MAPS[b].sz||'m',b]];const o=[];['s','m','l'].forEach(z=>{const m=(MAPS[b]&&MAPS[b].sz===z)?MAPS[b]:MAPS[b+'_'+z];if(m)o.push([z,m.id])});return o}
function szFor(n){return n<=2?'s':n<=4?'m':'l'}
function mapGrid(id,cur,cb,getN){const g=$(id);let base=(MAPS[cur]&&MAPS[cur].base)||cur,sz=(MAPS[cur]||{}).sz||'m',auto=true;
 let z=$(id+'Sz');if(!z){z=document.createElement('div');z.id=id+'Sz';z.className='seg szseg';g.insertAdjacentElement('afterend',z)}
 // Kartlar ancak ekran ilk açıldığında çizilir, açılışı bekletmez.
 let built=false;const build=()=>{if(built)return;built=true;g.innerHTML=Object.values(MAPS).filter(m=>!m.base&&!m.alt).map(m=>{const ss=mapSizes(m.id);if(m.caps)return`<button class="mapc ${m.id===base?'on':''}" data-m="${m.id}" aria-pressed="${m.id===base}">${hzAtlasArt(m.id)}<b>${m.ad}</b><small>${m.id==='tac4v2'?'4-6 kişi':m.P.length+' toprak'} · sabit başkent</small><i class="plb">👥 ${plTxt(m)}</i></button>`;return`<button class="mapc ${m.id===base?'on':''}" data-m="${m.id}" aria-pressed="${m.id===base}">${hzAtlasArt(m.id)}<b>${m.ad}</b><small>${ss.length>1?ss.map(x=>MAPS[x[1]].P.length).join(' / ')+' '+UNIT[m.id]:m.P.length+' '+UNIT[m.id]+' · '+m.K.length+' bölge'}</small></button>`}).join('');};
 const pickId=()=>{const ss=mapSizes(base);let x=ss.find(q=>q[0]===sz);if(!x){const ord={s:0,m:1,l:2};x=ss.slice().sort((a,b)=>Math.abs(ord[a[0]]-ord[sz])-Math.abs(ord[b[0]]-ord[sz]))[0]}return x[1]};
 const draw=()=>{const ss=mapSizes(base),cid=pickId();
 const caption=$(id+'Label');
 if(caption&&!caption.querySelector('strong'))caption.textContent=MAPS[base].ad+' · '+MAPS[cid].P.length+' '+(UNIT[base]||'toprak');
 z.innerHTML=ss.map(([k,mid])=>`<button data-z="${k}" class="${mid===cid?'on':''}">${SZN[k]}<small style="white-space:normal">${MAPS[mid].P.length} ${UNIT[base]} · ${MAPS[mid].K.length} bölge</small></button>`).join('');z.hidden=ss.length<2;z.style.display=ss.length<2?'none':''};
 const fire=()=>{draw();cb(pickId())};
 g.onclick=e=>{const b=e.target.closest('.mapc');if(!b)return;g.querySelectorAll('.mapc').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))});base=b.dataset.m;if(auto&&getN)sz=szFor(getN());fire()};
 z.onclick=e=>{const b=e.target.closest('button');if(!b)return;sz=b.dataset.z;auto=false;fire()};
 draw();return{build,setN:n=>{if(auto){sz=szFor(n);fire()}},cur:pickId}}
const segGrid=mapGrid('segMap','tr',v=>{setupMap=v;readNames();const n=plFit(v,setupN);if(n!==setupN){setupN=n;const used=[];setupP.slice(0,n).forEach(p=>{if(used.includes(p.c))p.c=nextColor(p.c,used);used.push(p.c)})}drawSetup()},()=>setupN);var segGridN=n=>segGrid.setN(n);
function readNames(){setupP.slice(0,setupN).forEach((p,i)=>{const v=$('pn'+i)?.value.trim();if(v)p.name=v})}
$('bStart').onclick=()=>{readNames();let g=null;try{g=JSON.parse(vault.getItem('horizon1'))}catch(e){}
  if(!g||!g.players||g.winner!=null||!canOpen(g))return newGame();
  info('⚔ Yeni oyun başlasın mı?',`Yarım kalan bir oyunun var: <b>${esc(stDesc(g))}</b>. Yeni oyun onun yerine geçer.`,[['Yeni oyunu başlat','pri',()=>newGame()],['▶ Eskisine devam et','',()=>$('mCont').click()],['Vazgeç','',null]])};

let hzAmount=1,hzTarget=null;
function newGame(cfg){hzAmount=1;hzTarget=null;
  cfg=cfg||{players:setupP.slice(0,setupN).map((p,i)=>({name:p.name,ai:p.ai,c:p.c,civ:p.civ,av:i===0&&!p.ai?PROF.av:null,gid:i===0&&!p.ai?myGid():null})),mode:setupMode,diff:setupDiff,map:setupMap,deal:setupDeal};
  if(!cfg.online)NET.on=false;
  const n=cfg.players.length,players=cfg.players.map((p,i)=>({name:p.name||COLORS[p.c??i][1],color:COLORS[p.c??i][0],ai:p.ai,uid:p.uid||null,alive:true,loot:0,civ:p.civ,...(p.av?{av:p.av}:{}),...(p.gid?{gid:p.gid}:{})}));
  fillCivs(players,p=>!civOf(p.civ));players.forEach(p=>loadArt(p.civ));
  const mapId=arenaId(cfg.map||'tr',n);
  if(!MAPS[mapId])return toast('Harita bulunamadı. Oyunu güncelle.');
  if(MAPS[mapId].caps&&MAPS[mapId].caps.length!==n)return toast('👥 Oyuncu sayısı bu haritaya uymuyor.');
  loadMap(mapId);
  const owner=REG.map(()=>-1),armies=REG.map(()=>0);
  const N=REG.length,total=Math.max(Math.ceil(N/n)+6,Math.round({2:56,3:42,4:34,5:28,6:25}[n]*N/81));
  st={balance:2,gid:'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),players,owner,armies,cur:0,turn:1,phase:'capital',setup:true,caps:players.map(()=>-1),total,reserve:0,placed:[],sel:null,won:false,fort:false,mode:cfg.mode,diff:cfg.diff,map:CUR,log:[],winner:null,ready:false,t0:Date.now(),hist:[]};
  $('setup').style.display='none';
  if(MD.caps){// sabit başkentler: her diyar bir oyuncunun, orduları hazır
    st.caps=MD.caps.slice();st.setup=false;st.phase='reinforce';
    KING.forEach((k,p)=>k.m.forEach(i=>owner[i]=p));
    KING.forEach((k,p)=>k.m.forEach(i=>{armies[i]=MAP[i].units??(i===st.caps[p]?3:ADJA[i].some(j=>owner[j]!==p)?2:1)}));
    st.total=KING[0].m.reduce((a,i)=>a+armies[i],0);
    log(`⭐ ${MD.ad}: sabit başkentler ${st.caps.map(i=>MAP[i].n).join(' · ')}. Ordular hazır, savaş başlıyor ⚔`);
    token++;cancelAnimationFrame(camRaf);fit(true);beginTurn();return}
  if(cfg.mode==='turbo')cfg.deal='random';
  if(cfg.deal==='random'){const ids=shuffle(REG.map((_,i)=>i));ids.forEach((r,k)=>{owner[r]=k%n;armies[r]=1});
    st.caps=players.map((_,p)=>{const o=owned(p);let b=o[0],bs=-1;o.forEach(i=>{const s2=ADJA[i].filter(j=>owner[j]===p).length+Math.random();if(s2>bs){bs=s2;b=i}});return b});
    st.phase='reinforce';st.reserve=Math.max(0,st.total-owned(0).length);st.placed=[];
    log('Topraklar rastgele dağıtıldı 🎲 Başkentler belirlendi ⭐ Herkes birliklerini yerleştiriyor 🛡');
    if(cfg.mode==='turbo'){// 🚀 Turbo: başlangıç birlikleri de otomatik, doğrudan savaş
      players.forEach((_,p)=>{const o=owned(p);let left=Math.max(0,total-o.length);const front=o.filter(i=>ADJA[i].some(j=>owner[j]!==p)),pool=front.length?front:o;
        armies[st.caps[p]]+=Math.min(left,3);left=Math.max(0,left-3);let k=0;const sh=shuffle(pool.slice());while(left>0){armies[sh[k%sh.length]]++;left--;k++}});
      st.setup=false;st.cur=0;st.turn=1;st.reserve=0;st.log=[];log('🚀 TURBO! Topraklar dağıtıldı, ordular yerleşti. Takviyeler 2 kat, haritanın tamamını alan kazanır ⚔');
      token++;cancelAnimationFrame(camRaf);fit(true);beginTurn();return}}
  else log('Harekât başladı! Herkes sırayla başkentini seçiyor ⭐');
  token++;cancelAnimationFrame(camRaf);fit(true);setupTurn();
}
// ---------- Hazırlık: başkent, il seçimi, konuşlanma ----------
const freeAll=()=>REG.map((_,i)=>i).filter(i=>st.owner[i]===-1);
function freeAdj(p){const s=new Set();owned(p).forEach(o=>ADJA[o].forEach(j=>{if(st.owner[j]===-1)s.add(j)}));return[...s]}
function canClaim(i){if(st.owner[i]!==-1)return false;if(st.phase==='capital')return true;const a=freeAdj(st.cur);return!a.length||a.includes(i)}
function setupTurn(){
  st.sel=null;st.ready=true;
  if(st.phase==='reinforce'&&st.reserve<=0)return endDeploy();
  save();render();
  if(P().ai){if(!NET.on||NET.host)runAI()}
  else if(myTurn()){const o=owned(st.cur);if(autoView())return;const f=st.phase==='claim'?freeAdj(st.cur):[];if(f.length)setTimeout(()=>camTo(f.slice(0,8),{force:true}),60);else if(o.length&&st.phase==='reinforce')setTimeout(()=>focusOn(o[0]),60)}
}
// ---------- Otomatik toprak seçimi: oyuncu durdurana ya da topraklar bitene kadar sırası her gelişte onun yerine seçer ----------
const autoOn=new Set();let autoGame='',autoT=null; // autoOn: otomatik seçimi açık koltuklar
function autoActive(){if(autoOn.size&&(!st||st.gid!==autoGame||st.phase!=='claim'||st.winner!=null))autoOff();
  for(const i of autoOn)if(st.players[i].ai)autoOn.delete(i);return autoOn.size>0}
function autoOff(){autoOn.clear();clearTimeout(autoT);autoT=null}
// Aynı telefonda elle seçen başka oyuncunun sırası değilse ekran sabit durur, yalnız DURDUR görünür
const autoView=()=>autoActive()&&(autoOn.has(st.cur)||P().ai||!myTurn());
const autoBtns=()=>[...autoOn].map(i=>`<button class="pri" data-a="autostop" data-p="${i}">⏸ ${shared()?esc(st.players[i].name)+': ':''}DURDUR</button>`).join('');
function autoAsk(){const g=st.gid,i=st.cur;
  info('⚡ Otomatik Seç',`Siz durdurana kadar ben komşu topraklardan seçim yapmaya devam edeceğim.<br><b>Kabul ediyor musunuz?</b>`,[['Vazgeç','',null],['✔ Kabul ediyorum','pri',()=>{
    if(!st||st.gid!==g||st.phase!=='claim'||st.winner!=null||st.players[i].ai)return;
    if(autoGame!==g)autoOff();autoGame=g;autoOn.add(i);render()}]])}
function autoStop(i){autoOn.delete(i);clearTimeout(autoT);autoT=null;toast('⏸ Otomatik seçim durdu, komuta sende 🫡',1800);render();
  if(st.phase==='claim'&&st.cur===i&&myTurn()){const f=freeAdj(i);if(f.length)camTo(f.slice(0,8),{force:true})}}
function autoTick(){if(autoT||!autoOn.has(st.cur)||!myTurn())return;
  autoT=setTimeout(()=>{autoT=null;if(autoActive()&&autoOn.has(st.cur)&&myTurn()&&st.ready)claim(aiPick(st.cur))},220)}
function claim(i){st.pre=null;const p=st.cur;st.owner[i]=p;st.armies[i]=1;
  if(st.phase==='capital'){st.caps[p]=i;log(`${P().name} başkentini ${REG[i][0]} seçti ⭐`)}
  const n=st.players.length;
  if(st.phase==='capital'){if(st.caps.every(c=>c>=0)){st.phase='claim';log('Başkentler belli! Şimdi sırayla komşu topraklara yayılma zamanı 🗺')}st.cur=(st.cur+1)%n}
  else if(st.owner.every(o=>o>=0)){st.phase='reinforce';st.cur=0;st.reserve=Math.max(0,st.total-owned(0).length);st.placed=[];log('Bütün topraklar paylaşıldı. Herkes başlangıç birliklerini yerleştiriyor 🛡')}
  else st.cur=(st.cur+1)%n;
  setupTurn();
}
function endDeploy(){const n=st.players.length;st.sel=null;
  if(st.cur<n-1){st.cur++;st.reserve=Math.max(0,st.total-owned(st.cur).length);st.placed=[];setupTurn()}
  else{st.setup=false;st.cur=0;st.turn=1;log('Hazırlık bitti, savaş başlıyor! ⚔');beginTurn()}}
function bfsDist(src){const d=REG.map(()=>1e9),q=[...src];src.forEach(s=>d[s]=0);while(q.length){const x=q.shift();ADJA[x].forEach(j=>{if(d[j]>d[x]+1){d[j]=d[x]+1;q.push(j)}})}return d}
function aiPick(p){
  const free=freeAll();
  if(st.phase==='capital'){const caps=st.caps.filter(c=>c>=0);if(!caps.length)return free[rnd(free.length)];
    const d=bfsDist(caps),best=Math.max(...free.map(i=>d[i])),c=free.filter(i=>d[i]>=best-(st.diff==='easy'?3:st.diff==='normal'?1:0));return c[rnd(c.length)]}
  let cand=freeAdj(p);if(!cand.length)cand=free;
  let b=cand[0],bs=-1e9;cand.forEach(i=>{const k=REG[i][1];let enemy=0,mineK=0,size=0;REG.forEach((g,j)=>{if(g[1]!==k)return;size++;if(st.owner[j]===p)mineK++;else if(st.owner[j]>=0)enemy++});
    const s=(mineK+1)/size*4-enemy/size*3+ADJA[i].filter(j=>st.owner[j]===p).length*.4+Math.random()*(st.diff==='easy'?4:.6);if(s>bs){bs=s;b=i}});
  return b}

// ---------- Tur akışı ----------
function beginTurn(){hzAmount=1;hzTarget=null;
  const p=P();
  st.phase='reinforce';st.reserve=income(st.cur);st.placed=[];st.sel=null;st.won=false;st.fort=false;delete st.owe;
  const ks=kingdomsOf(st.cur);
  banner(`${p.name}${p.ai?' 🤖':''}`,`${st.turn}. tur · +${st.reserve} birlik`,p.color);
  log(`${p.name} turuna başladı: +${st.reserve} birlik${ks.length?' ('+ks.map(k=>KING[k].ad).join(', ')+' bonusu)':''}.`);
  const humans=st.players.filter(q=>!q.ai&&q.alive).length;
  st.ready=NET.on||!(humans>1&&!p.ai);
  save();render();
  if(!p.ai&&myTurn()&&!(MD.caps&&st.turn===1)){const o=owned(st.cur);let b=o[0],bm=-1;o.forEach(i=>{const e=ADJA[i].filter(j=>st.owner[j]!==st.cur).length;if(e>bm){bm=e;b=i}});const tk=token;setTimeout(()=>{if(tk===token&&st)camTo([b,...ADJA[b].filter(j=>st.owner[j]!==st.cur)],{force:true})},60)}
  if(!st.ready)showPass();
  else if(p.ai&&(!NET.on||NET.host))runAI();
}
function showPass(){
  const p=P();
  info(`🛡 Sıra: ${esc(p.name)}`,`<span class="dot" style="display:inline-block;background:${p.color};vertical-align:middle"></span> Telefonu <b>${esc(p.name)}</b> komutanına ver. Diğerleri bakmasın 😄`,[['Hazırım','pri',()=>{st.ready=true;save();render()}]]);
}
// Bir pencere (geri tuşu, davet, profil) sıra penceresinin yerine geçtiyse oyun beklemede kalmasın: gereken pencereyi yeniden aç
function askTurn(){if(!st||NET.on||st.winner!=null||$('setup').style.display!=='none'||$('ovInfo').classList.contains('show'))return;
  if(P().surr&&!P().alive&&!st.players.some(x=>x.alive&&!x.ai))askWatch();else if(!st.ready)showPass()}
// eski sürümden kalan 0 askerli iller saldırıya kapalıydı: 1 asker ver
function healSt(){st.owner.forEach((o,i)=>{if(o>=0&&!(st.armies[i]>0))st.armies[i]=1})}
const canOpen=g=>!!(MAPS[g.map||'tr']&&g.owner&&g.owner.length===MAPS[g.map||'tr'].P.length);
function resume(){
  try{st=JSON.parse(vault.getItem('horizon1'))}catch(e){st=null}
  if(st&&!canOpen(st)){try{vault.removeItem('horizon1')}catch(e){}st=null;toast('🗺 Harita güncellendi, eski oyun açılamadı. Yeni oyun başlat!',3000)}
  if(!st){$('setup').style.display='block';return}
  // medeniyetlerden önceki kayıtlarda bayrak yoktu: oyuncu kendi seçimini, kalanlar boştakini alır
  const me=st.players.find(q=>!q.ai);if(me&&!civOf(me.civ))me.civ=myCiv();
  fillCivs(st.players,q=>!civOf(q.civ));st.players.forEach(q=>loadArt(q.civ));
  st.players.forEach(fixColor);healSt();loadMap(st.map||'tr');token++;fit(true);render();
  if(!P().alive||!st.ready)askTurn();else if(P().ai)runAI();
}
// madalya kazanınca ekranda kısa, göze çarpan bildirim
function medalPop(q){const e=document.createElement('div');e.className='medalPop';e.innerHTML=`<b>🎖 +1 Madalya</b><small>${esc(q.name)} · toplam ${q.loot}${q.loot>=3?' · bozmaya hazır (+5)':''}</small>`;$('app').appendChild(e);setTimeout(()=>e.remove(),2300)}
function growCapitals(game){
 if(game.setup||game.winner!=null||game.turn<=0||game.turn%3||game.capitalRound===game.turn)return;
 game.capitalRound=game.turn;
 const names=[];
 for(const [founder,i] of (game.caps||[]).entries()){
  if(!Number.isInteger(i)||i<0||game.owner[i]!==founder||!game.players[founder]?.alive||!(game.armies[i]>0))continue;
  game.armies[i]++;names.push(REG[i][0])
 }
 if(names.length)log(game.turn+'. tur sonu · Başkentlere birer asker eklendi. '+names.join(', '));
}
function nextPlayer(){if(st&&!st.setup)snap();
  if(st.won){P().loot++;log(`${P().name} 1 madalya kazandı 🎖`);if(!st.fast){medalPop(P());HZA.S.medal()}}
  let n=st.cur;do{n=(n+1)%st.players.length;if(n===0){growCapitals(st);st.turn++}}while(!st.players[n].alive);
  st.cur=n;beginTurn();
}
function checkWin(){
  const alive=st.players.filter(p=>p.alive);
  const q=st.mode==='quick'&&owned(st.cur).length>=quickN();
  if(alive.length===1||q){st.winner=st.cur;snap();log(`👑 ${P().name} ${MD.gen} tek komutanı oldu!`);recordResult();save();render();endSound();
    showEnd(q?`${quickN()} bölgeye ulaştı.`:`Bütün ${MD.ad} artık onun.`,'Yeni oyun',toSetup);return true}
  return false;
}
// oyun sonu müziği: kazanan sensen zafer, değilsen yenilgi (yerelde kazanan insansa zafer)
function endSound(){if(!st||st.winner==null||endSound.g===st.gid)return;endSound.g=st.gid;const w=st.players[st.winner];const me=NET.on?w&&w.uid===NET.id:w&&!w.ai;(me?HZA.S.victory:HZA.S.defeat)()}
// ---------- Oyun istatistikleri ve oyun sonu ekranı ----------
function SX(i){const q=st.players[i];return q.sx||(q.sx={cq:0,lt:0,k:0,d:0})}
const armyOf=i=>st.armies.reduce((s,a,j)=>s+(st.owner[j]===i?a:0),0);
function snap(){if(!st)return;const h=st.hist||(st.hist=[]);const row={t:st.turn,p:st.players.map((q,i)=>[owned(i).length,armyOf(i)])};const L=h[h.length-1];if(L&&L.t===row.t)h[h.length-1]=row;else h.push(row)}
function endRank(){const sc=i=>{const q=st.players[i],x=q.sx||{cq:0,k:0};return owned(i).length*10+armyOf(i)+x.cq*5+x.k*2+(i===st.winner?250:0)};
  return st.players.map((q,i)=>({q,i,s:sc(i)})).sort((a,b)=>(b.i===st.winner)-(a.i===st.winner)||(b.q.alive?1:0)-(a.q.alive?1:0)||(b.q.out||0)-(a.q.out||0)||b.s-a.s)}
function smoothPath(pts){if(pts.length<2)return pts.length?`M${pts[0][0]} ${pts[0][1]}`:'';let d=`M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for(let i=0;i<pts.length-1;i++){const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2,t=.18;
    d+=`C${(p1[0]+(p2[0]-p0[0])*t).toFixed(1)} ${(p1[1]+(p2[1]-p0[1])*t).toFixed(1)} ${(p2[0]-(p3[0]-p1[0])*t).toFixed(1)} ${(p2[1]-(p3[1]-p1[1])*t).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`}return d}
function endChart(k){const h=(st.hist||[]).filter(r=>r.p.length===st.players.length);if(h.length<2)return'<p class="endNo">Grafik için oyun biraz daha uzun sürmeli 📈</p>';
  const Wc=320,Hc=170,L=30,B=22,T=10,R=10,mx=Math.max(1,...h.flatMap(r=>r.p.map(v=>v[k]))),n=h.length;
  const X=i=>L+(Wc-L-R)*i/(n-1),Y=v=>T+(Hc-T-B)*(1-v/mx);let g='';
  for(let q=0;q<=4;q++){const v=Math.round(mx*q/4),y=Y(v);g+=`<line x1="${L}" y1="${y}" x2="${Wc-R}" y2="${y}" stroke="#ffffff1a"/><text x="${L-5}" y="${y+3.5}" text-anchor="end">${v}</text>`}
  const tk=Math.max(1,Math.ceil(n/6));for(let i=0;i<n;i+=tk)g+=`<text x="${X(i)}" y="${Hc-6}" text-anchor="middle">${h[i].t}</text>`;
  const lines=st.players.map((q,pi)=>{const pts=h.map((r,i)=>[X(i),Y(r.p[pi][k])]);const e=pts[pts.length-1];
    return`<path d="${smoothPath(pts)}" fill="none" stroke="${q.color}" stroke-width="${pi===st.winner?3.4:2.4}" stroke-linecap="round" stroke-linejoin="round" opacity="${q.alive?1:.75}"/><circle cx="${e[0]}" cy="${e[1]}" r="3.6" fill="${q.color}" stroke="#000" stroke-width="1"/>`}).join('');
  return`<svg class="endChart" viewBox="0 0 ${Wc} ${Hc}">${g}${lines}</svg>`}
function endMap(){const cs=new Set(st.caps||[]);return`<svg class="endMap" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${MAP.map((m,i)=>{const q=st.players[st.owner[i]];return`<path d="${m.d}" fill="${q?q.color:'#b8c6c9'}" fill-rule="evenodd" stroke="#0b1210" stroke-width="${Math.max(1,W/700)}"/>`}).join('')}${[...cs].filter(i=>i>=0&&MAP[i]).map(i=>`<circle cx="${MAP[i].c[0]}" cy="${MAP[i].c[1]}" r="${W/90}" fill="#ffe08a" stroke="#000" stroke-width="${W/600}"/>`).join('')}</svg>`}
let endCb=null;
function showEnd(sub,label,cb){if(!st||st.winner==null)return;endCb={label,cb};$("endBody").dataset.sub=sub||"";const w=st.players[st.winner],rk=endRank();
  const mins=st.t0?Math.max(1,Math.round((Date.now()-st.t0)/60000)):null;const medal=['🥇','🥈','🥉'];
  const rows=rk.map((r,n)=>{const x=r.q.sx||{cq:0,lt:0,k:0,d:0};return`<tr class="${r.i===st.winner?'win':''}"><td>${medal[n]||(n+1)+'.'}</td><td class="nm"><i style="background:${r.q.color}"></i>${esc(r.q.name)}${r.q.ai?' 🤖':''}${r.q.alive?'':` <small>☠ ${r.q.out?r.q.out+'. tur':''}</small>`}</td><td>${owned(r.i).length}</td><td>${armyOf(r.i)}</td><td>${x.cq}</td><td>${x.k}</td><td class="pt">${r.s}</td></tr>`}).join('');
  const seat=NET.on?st.players.findIndex(q=>q.uid===NET.id):
    st.players.filter(q=>!q.ai).length===1?st.players.findIndex(q=>!q.ai):-1;
  const lost=seat>=0&&seat!==st.winner;
  $('endBody').innerHTML=`<div class="hzScene ${lost?'defeat':'victory'}" aria-hidden="true"></div><div class="endHead"><div class="hzOutcome">${seat<0?'Sefer sona erdi':lost?'Mağlubiyet':'Zafer'}</div><h2>${esc(w.name)} kazandı!</h2><p>${sub?sub+' ':''}${st.turn}. turda zafer${mins?` · ⏱ ${mins} dk`:''} · ${withTank(MD.fl||'')} ${MD.ad||''}</p></div>
    ${endMap()}
    <details class="hzReport"><summary>Sefer sonuçları</summary><div aria-hidden="true" class="hzScene scores"></div><h3>Sıralama</h3><table class="endTbl"><thead><tr><th></th><th>Komutan</th><th title="Toprak">🗺</th><th title="Ordu">${tankIcon}</th><th title="Fetih">🏳</th><th title="Düşman kaybı">💀</th><th>Puan</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="endNote">Puan: toprak ×10 + ordu + fetih ×5 + düşman kaybı ×2 + kazanana 250</p>
    <h3>📈 Savaşın seyri <small style="font-weight:400;color:#8fa39b">(tur tur)</small></h3><div class="endTabs"><button data-k="0" class="on">🗺 Toprak</button><button data-k="1">${tankIcon} Ordu</button></div><div id="endCh">${endChart(0)}</div>
    <div class="endLeg">${st.players.map(q=>`<span><i style="background:${q.color}"></i>${esc(q.name)}</span>`).join('')}</div></details>`;
  $('endBody').querySelectorAll('.endTabs button').forEach(b=>b.onclick=()=>{$('endBody').querySelectorAll('.endTabs button').forEach(x=>x.classList.toggle('on',x===b));$('endCh').innerHTML=endChart(+b.dataset.k)});
  $('endNew').textContent=label||'Yeni oyun';$('endBtn').hidden=true;hzResult(lost,seat);$('ovEnd').classList.add('show');$('ovEnd').querySelector('.sheet').scrollTop=0}
$('endLook').onclick=()=>{$('ovEnd').classList.remove('show');$('endBtn').hidden=false;try{zoom=1;fit()}catch(e){}};
$('endBtn').onclick=()=>{if(st&&st.winner!=null)showEnd($('endBody').dataset.sub||'',endCb&&endCb.label,endCb&&endCb.cb)};
$('endNew').onclick=()=>{$('ovEnd').classList.remove('show');$('endBtn').hidden=true;const f=endCb&&endCb.cb;endCb=null;(f||toSetup)()};
function toSetup(){$('endBtn').hidden=true;$('ovEnd').classList.remove('show');const was=NET.on;if(NET.on)NET.leave();token++;autoOff();closeOv();st=null;if(!was)save();checkSave();$('setup').style.display='block';drawSetup();showView('vMenu')}

// ---------- Kurallar: savaş ----------
function battleFaces(a,d){
  const na=Math.min(3,st.armies[a]-1),nd=Math.min(2,st.armies[d]);
  const A=Array.from({length:na},()=>1+rnd(6)).sort((x,y)=>y-x),D=Array.from({length:nd},()=>1+rnd(6)).sort((x,y)=>y-x);
  const fort=REG[d][4]||(st.caps||[]).includes(d);const Deff=D.slice();if(fort)Deff[0]+=1;
  let la=0,ld=0;const win=[];
  for(let i=0;i<Math.min(na,nd);i++){if(A[i]>Deff[i]){ld++;win.push('a')}else{la++;win.push('d')}}
  return {A,D,la,ld,win,na,fort};
}
function roll(a,d,prepared){
  const {A,D,la,ld,win,na,fort}=prepared||battleFaces(a,d);
  st.armies[a]-=la;st.armies[d]-=ld;
  {const A2=SX(st.cur);A2.k+=ld;A2.d+=la;if(st.owner[d]>=0){const D2=SX(st.owner[d]);D2.k+=la;D2.d+=ld}}
  if(!st.fast){if(!prepared)HZA.S.dice();HZA.S.battle(la,ld,st.armies[d]===0);if(st.armies[d]===0){HZA.S.boom();HZA.vib(60)}}
  if(NET.on||P().ai)rememberRoll(a,d,A,D,la,ld,fort);
  return{A,D,la,ld,win,na,fort,conquered:st.armies[d]===0};
}
function conquer(a,d,move){
  const loser=st.owner[d];SX(st.cur).cq++;if(loser>=0)SX(loser).lt++;
  st.owner[d]=st.cur;st.armies[d]=move;st.armies[a]-=move;st.won=true;
  log(d===MD.hub?`${P().name} merkez adasını aldı! Buradan tüm bölgelere ulaşabilir.`:`${P().name}, ${REG[d][0]} ${WU('ilini','bölgesini')} aldı!`);if(NET.on&&myTurn()&&!P().ai)tauntHint();if(!st.fast)setTimeout(()=>HZA.S.win(),250);
  if(loser>=0&&!owned(loser).length){const L=st.players[loser];if(L.alive)L.out=st.turn;L.alive=false;P().loot+=L.loot;L.loot=0;log(`☠ ${L.name} oyundan elendi. Madalyaları ${P().name} komutanına geçti.`);toast(`☠ ${L.name} elendi!`,2200)}
  return checkWin();
}

// Kazanma şansı: "Sonuna Kadar" gidilirse ilin alınma olasılığı. Zar kuralı battleFaces ile aynı, sonuç tahmin değil hesaptır.
const oddsRoll={};
function rollOdds(na,nd,fort){const key=na+'/'+nd+(fort?'+':'');if(oddsRoll[key])return oddsRoll[key];
  const n=Math.min(na,nd),out=Array(n+1).fill(0),all=6**(na+nd);
  for(let c=0;c<all;c++){let x=c;const f=[];for(let i=0;i<na+nd;i++){f.push(x%6+1);x=Math.floor(x/6)}
    const A=f.slice(0,na).sort((p,q)=>q-p),D=f.slice(na).sort((p,q)=>q-p);if(fort)D[0]++;
    let ld=0;for(let i=0;i<n;i++)if(A[i]>D[i])ld++;out[ld]+=1/all}
  return oddsRoll[key]=out}
let oddsTab={};
function winOdds(a,d,fort){ // a: saldıran ildeki birlik, d: savunan birlik
  if(a>400||d>400){const k=400/Math.max(a,d);a=Math.max(1,Math.round(a*k));d=Math.max(1,Math.round(d*k))}
  const key=fort?1:0,T=oddsTab[key]||(oddsTab[key]=[]);
  for(let y=0;y<=d;y++){const R=T[y]||(T[y]=[]);
    for(let x=R.length;x<=a;x++){
      if(!y)R[x]=1;else if(x<2)R[x]=0;
      else{const na=Math.min(3,x-1),nd=Math.min(2,y),o=rollOdds(na,nd,fort),n=Math.min(na,nd);let s=0;for(let k=0;k<=n;k++)s+=o[k]*T[y-k][x-(n-k)];R[x]=s}}}
  return T[d][a]}
function oddsText(a,d){const p=winOdds(st.armies[a],st.armies[d],!!(REG[d][4]||(st.caps||[]).includes(d)));
  return '%'+(p<=0?0:p>=1?100:Math.min(99,Math.max(1,Math.round(p*100))))}
const canStrike=i=>st.owner[i]===st.cur&&st.armies[i]>1&&ADJA[i].some(j=>st.owner[j]!==st.cur);

// ---------- Çizim ----------
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Bölge halkası: bakan oyuncunun bölgede kaç toprağı var, bonusa kaç kaldı
function drawRings(){const seat=viewSeat();LABS.forEach((L,k)=>{
  let n=0,all=0;REG.forEach((g,i)=>{if(g[1]===k){all++;if(seat!=null&&st.owner[i]===seat)n++}});
  const key=n+'/'+all;if(L.key===key)return;L.key=key;L.count.textContent=key;
  for(const r of L.rings){r.setAttribute('stroke-dasharray',`${n/all} 2`);r.style.display=n?'':'none'}
  L.g.classList.toggle('mine',n===all)})}
function targets(){
  if(st&&st.phase==='claim'&&!P().ai&&myTurn())return autoView()?[]:freeAdj(st.cur);
  if(!st||st.sel==null)return[];
  const s=st.sel;
  if(st.phase==='attack')return ADJA[s].filter(j=>st.owner[j]!==st.cur);
  if(st.phase==='fortify')return connected(s).filter(j=>j!==s);
  return[];
}
function connected(s){const seen=new Set([s]),q=[s];while(q.length){const x=q.pop();ADJA[x].forEach(j=>{if(!seen.has(j)&&st.owner[j]===st.owner[s]){seen.add(j);q.push(j)}})}return[...seen]}
// Türkiye'de (her boyda) il, öbür haritalarda bölge
const onTR=()=>(MD.base||CUR)==='tr';
const WU=(il,bolge)=>onTR()?il:bolge;
// aynı telefonda birden çok kişi varken kimin sırası olduğu yazsın
const shared=()=>!NET.on&&st.players.filter(q=>!q.ai).length>1;
function phStrip(p){const E=$('phStrip');if(!E)return;if(st.winner!=null){E.hidden=true;return}
  const mine=myTurn()&&!p.ai,w=onTR()?'il':'bölge',tr=onTR(),wD=tr?'ile':'bölgeye',wA=tr?'ilini':'bölgeni',wP=tr?'iline':'bölgene',ph=st.phase;let T,S,steps='';
  if(st.setup){T={capital:'🏰 BAŞKENT SEÇİMİ',claim:'🚩 TOPRAK SEÇİMİ',reinforce:'🛡 BİRLİK YERLEŞTİRME'}[ph];
    S={capital:`Haritada boş bir ${wD} dokun`,claim:`Sınırına komşu boş bir ${w} seç`,reinforce:`<b>${st.reserve}</b> birlik yerleştir · kendi ${wP} dokun`}[ph]}
  else{T={reinforce:'🛡 BİRLİK TAKVİYESİ',attack:'⚔️ SALDIRI ZAMANI',fortify:'🚚 SEVKİYAT'}[ph];
    S=ph==='reinforce'&&!st.reserve?'Madalya boz ya da saldırıya geç':ph==='reinforce'?`<b>${st.reserve}</b> birlik yerleştir · kendi ${wP} dokun`:ph==='attack'?(st.sel==null?`Saldıracağın ${wA} seç (en az 2 birlik)`:`Saldıracağın komşu düşman ${tr?'iline':'bölgeye'} dokun`):(st.sel==null?`Birlik kaydıracağın ${wA} seç ya da turu bitir`:`Birliklerin gideceği ${tr?'ile':'bölgeye'} dokun`);
    const O=['reinforce','attack','fortify'],k=O.indexOf(ph);steps='<div class="steps">'+['🛡 Takviye','⚔️ Saldırı','🚚 Sevkiyat'].map((t,j)=>`<span class="${j===k?'on':j<k?'done':''}">${t}</span>`).join('<i>›</i>')+'</div>'}
  const au=autoView();
  if(au){T='⚡ OTOMATİK SEÇİM';S='Durdurmak için <b>DURDUR</b> düğmesine bas'}
  else if(!mine){S=T.replace(/^\S+\s/,'');T=(p.ai?'🤖 ':'⏳ ')+esc(p.name)+' oynuyor'}
  else if(shared()&&st.setup)T=T.split(' ')[0]+' '+esc(p.name)+' · '+T.replace(/^\S+\s/,'');
  const h=steps+`<span class="t">${T}</span><span class="s">${S}</span>`;E.hidden=false;E.classList.toggle('wait',!mine&&!au);
  if(E.dataset.h!==h){const key=ph+'|'+(au?'oto':st.cur);if(E.dataset.k!==key){E.classList.remove('new','mini');void E.offsetWidth;E.classList.add('new');E.dataset.k=key;clearTimeout(E._mt);E._mt=setTimeout(()=>E.classList.add('mini'),2600)}E.innerHTML=withTank(h);E.dataset.h=h}}
// sabit başkentli arenalarda herkes kendi diyarını ekranın altında görür
let rotAnim=0,rotSeat=null;
function viewSeat(){if(NET.on){const k=st.players.findIndex(q=>q.uid===NET.id);return k>=0?k:null}
  if(!P().ai)return st.cur;const hs=st.players.map((q,k)=>q.ai?-1:k).filter(k=>k>=0);return hs.length===1?hs[0]:rotSeat}
function homeAngle(p){const k=KING[p];if(!k)return 0;let x=0,y=0;k.m.forEach(i=>{x+=MAP[i].c[0];y+=MAP[i].c[1]});x=x/k.m.length-W/2;y=y/k.m.length-H/2;if(Math.hypot(x,y)<W*.05)return 0;return 90-Math.atan2(y,x)*180/Math.PI}
function arenaRot(){if(!MD.caps||!st)return;const p=viewSeat();if(p==null||p===rotSeat&&MG.dataset.r===CUR)return;rotSeat=p;MG.dataset.r=CUR;
  const to=homeAngle(p),from=ROT;let d=((to-from)%360+540)%360-180;if(Math.abs(d)<.5){setRot(to);fit(true);return}
  cancelAnimationFrame(rotAnim);const t0=performance.now(),dur=matchMedia('(prefers-reduced-motion: reduce)').matches||st.fast?0:700;
  const step=now=>{const t=dur?Math.min(1,(now-t0)/dur):1,e=t<.5?2*t*t:1-(-2*t+2)**2/2;setRot(from+d*e);fit(true);if(t<1)rotAnim=requestAnimationFrame(step)};rotAnim=requestAnimationFrame(step)}
// Sıra bu telefondaki oyuncuya geçince bir kez titret ve bildirim sesini çal. Arka plandayken ya da ilk dokunuştan önce telefon izin vermez: sonra yeniden denenir.
const TURN_VIB=[250,100,250];let buzzed='',rung='';
function turnBuzz(){
  if(!st||st.winner!=null||P().ai||!P().alive||!myTurn()||document.hidden||autoView())return;
  const k=[st.gid,st.cur,st.setup?'h'+st.owner.filter(o=>o>=0).length:st.turn].join('/');
  if(k!==buzzed&&HZA.vib(st.phase==='claim'?70:TURN_VIB)!==false)buzzed=k;
  // tek telefonda bölge seçimi botlarla saniyede bir döner: orada ses yok
  if(k!==rung&&(st.phase==='claim'?NET.on&&HZA.S.mine(true):HZA.S.mine())!==false)rung=k;
}
document.addEventListener('visibilitychange',turnBuzz);
function render(){
  if(!st)return;
  $('app').dataset.phase=st.phase;
  turnBuzz();
  if($('ovBattle').classList.contains('show')&&bat?.game!==st){frontDice.close();$('ovBattle').classList.remove('show');fxArrow(null)}
  if((st.map||'tr')!==CUR)loadMap(st.map||'tr');arenaRot();
  const p=P(),tg=new Set(targets());
  // çok sayı birden değişince hepsini zıplatma: her zıplama ekran belleğinde ayrı katman açar
  const pop=!st.fast&&!frontDice.active()&&!tilt.live()&&badges.filter((b,i)=>b.t.textContent!==''&&b.t.textContent!==String(st.armies[i])).length<7;
  const hint=$('mhead').querySelector('p'),copy=onTR()?'Haritada boş bir ile dokun.':'Haritada boş bir bölgeye dokun.';
  if(hint.textContent!==copy)hint.textContent=copy;
  REG.forEach((g,i)=>{const pl=st.players[st.owner[i]]||{color:'#fff'};const neutral=i===MD.hub&&st.owner[i]<0;
    const fill=neutral?'#b8c6c9':st.owner[i]<0?LANDC[Math.max(0,KOF[i]??i)%LANDC.length]:pl.color;
    if(regEl[i].getAttribute('fill')!==fill)regEl[i].setAttribute('fill',fill);
    badges[i].G.style.display=st.owner[i]<0&&!neutral?'none':'';badges[i].s.style.display=(st.caps||[]).includes(i)?'':'none';

    regEl[i].classList.toggle('dim',st.sel!=null&&i!==st.sel&&!tg.has(i)&&!p.ai);
    if(badges[i].c.getAttribute('stroke')!==pl.color)badges[i].c.setAttribute('stroke',pl.color);const nv=neutral?'✥':String(st.armies[i]);if(badges[i].t.textContent!==nv){if(badges[i].t.textContent!==''&&pop){const G=badges[i].G;G.classList.remove('pop');void G.getBBox;requestAnimationFrame(()=>G.classList.add('pop'));setTimeout(()=>G.classList.remove('pop'),520)}badges[i].t.textContent=nv;centerCount(i)}});
  const hs=st.sel!=null?st.sel:(st.pre!=null&&myTurn()&&st.owner[st.pre]<0?st.pre:null);hiPath.setAttribute('d',hs!=null?MAP[hs].d:'');
  // hedefler tek parça çizilir ve toprağın tamamı yanıp söner: yalnız çizgi, altın bölge sınırının üstünde görünmüyordu
  const aim=[...tg].map(i=>MAP[i].d).join('');
  if(tgtG.dataset.d!==aim){tgtG.dataset.d=aim;tgtG.innerHTML=aim?`<path d="${aim}" fill="#fff" fill-opacity=".26" fill-rule="evenodd" stroke="#fff" stroke-width="2.8" class="tline"/>`:''}
  // saldırabilecek iller kendiliğinden parlar; tek ve hareketsiz çizim, haritayı yormaz
  const glow=st.phase==='attack'&&st.sel==null&&!p.ai&&myTurn()&&st.winner==null?MAP.map((q,i)=>canStrike(i)?q.d:'').join(''):'';
  if(canP.getAttribute('d')!==glow)canP.setAttribute('d',glow);
  // asker resimleri oyun açılışını bekletmesin: ilk maç ekranında iner
  infantry.load();
  drawRings();if(st.phase==='attack'&&tilt.wanted()&&!p.ai)crew.load();
  svg.classList.toggle('capital',st.phase==='capital');
  // savaşta ve rakip oynarken bölge yazıları asker sayılarını kapatmasın
  svg.classList.toggle('quiet',!st.setup&&(watching()||st.phase==='attack'));
  askOwed();
  guardAt(!$('ovMove').classList.contains('show')&&!hzTarget&&st.phase==='attack'&&st.sel!=null&&st.owner[st.sel]===st.cur&&!p.ai&&myTurn()&&!$('ovBattle').classList.contains('show')&&!busy?st.sel:null);
  positionSelection(watching()?null:hs);
  $('whoName').textContent=st.setup?'Hazırlık':`${st.turn}. Tur`;
  const ph=st.setup?{capital:'Başkent seçimi',claim:WU('İl','Bölge')+' seçimi',reinforce:'Konuşlanma'}[st.phase]:{reinforce:'Takviye',attack:'Saldırı',fortify:'Kaydırma'}[st.phase];
  $('whoPhase').textContent=`${ph} · ${p.name}${p.ai?' 🤖':''}${p.loot?` · 🎖${p.loot}`:''}`;
  $('mhead').classList.toggle('on',st.phase==='capital'&&!p.ai&&myTurn()&&st.winner==null);
  phStrip(p);hzStage(p);
  const cards=st.players.map((q,i)=>`<div data-pi="${i}" class="pc ${i===st.cur?'cur':''} ${q.alive?'':'dead'}"><span class="pic" style="--team:${q.color}">${q.av&&q.av.length>20?pcIcon(q):hzSeal(i)}<small class="tally${q.loot>=3?' ready':''}" aria-label="${q.loot||0} madalya"><svg viewBox="0 0 16 20" aria-hidden="true"><path fill="#62a3cf" d="M1 1H6L8 6 10 1H15L10 10H6Z"/><circle cx="8" cy="13" r="6" fill="url(#seferGold)" stroke="#ffe6a0"/><path fill="#965513" d="M8 9L9 12H12L10 14L11 17 8 15 5 17 6 14 4 12H7Z"/></svg>${q.loot||0}</small></span><div><b>${esc(q.name)}</b><span class="st"><span>${mapIcon} ${owned(i).length}</span> <span>${tankIcon} ${st.armies.reduce((s,a,j)=>s+(st.owner[j]===i?a:0),0)}</span>${q.loot?` <i class="md${q.loot>=3?' rdy':''}">🎖${q.loot}</i>`:''}</span></div></div>`).join('');
  const strip=$('players');
  if(strip.dataset.cards!==cards){
    strip.innerHTML=cards;strip.dataset.cards=cards;
    const card=strip.children[st.cur];
    if(card.offsetLeft<strip.scrollLeft||card.offsetLeft+card.offsetWidth>strip.scrollLeft+strip.clientWidth)
      strip.scrollLeft=card.offsetLeft-(strip.clientWidth-card.offsetWidth)/2;
  }
  const msg=$('msg'),acts=$('acts');
  if(st.winner!=null){msg.innerHTML=`👑 <b>${esc(st.players[st.winner].name)}</b> kazandı!`;acts.innerHTML='<button class="pri" data-a="new">Yeni oyun</button>';return}
  if(autoView()){msg.innerHTML=`⚡ <b>Otomatik seçiliyor…</b>　${freeAll().length} kaldı`;
    // düğme her hamlede yeniden çizilirse dokunuş boşa gider
    const h=autoBtns();if(acts._auto!==h||!acts.querySelector('[data-a=autostop]')){acts.innerHTML=h;acts._auto=h}
    return autoTick()}
  acts._auto='';
  if(p.ai){msg.innerHTML=`🤖 <b>${esc(p.name)}</b> hamlesini yapıyor…<span class="sm">${withTank(esc(st.log[0]||''))}</span>`;acts.innerHTML=!NET.on||NET.host?`<button data-a="fast">${st.fast?'Normal hız':'Hızlandır'}</button>`:'';return}
  if(!myTurn()){msg.innerHTML=`⏳ <b>${esc(p.name)}</b> hamlesini yapıyor…<span class="sm">${withTank(esc(st.log[0]||''))}</span>`;acts.innerHTML='';return}
  let m='',a='';
  if(st.phase==='capital'){if(st.pre!=null&&st.owner[st.pre]<0){m=`<div class="pv">${CASTLE_BIG}<div><big>${esc(REG[st.pre][0])}</big>En yüksek savunma zarına +1 eklenir.</div></div>`;a='<button class="pri" data-a="cap">✔ Başkent yap</button><button data-a="auto">'+diceIcon+' Benim için seç</button>'}else{m=`<div class="pv">${CASTLE_BIG}<div><big>Başkent avantajı</big>En yüksek savunma zarına +1 eklenir.</div></div>`;a='<button data-a="auto">'+diceIcon+' Benim için seç</button>'}}
  else if(st.phase==='claim'){const fa=freeAdj(st.cur).length;m=fa?`🗺 Sınırına komşu, yanıp sönen boş bir ${WU('il','bölge')} seç.<span class="sm">Kalan boş ${WU('il','bölge')}: ${freeAll().length}</span>`:`🗺 Komşunda boş ${WU('il','bölge')} kalmadı: <b>istediğin boş ${WU('ili','bölgeyi')}</b> seçebilirsin.<span class="sm">Kalan boş ${WU('il','bölge')}: ${freeAll().length}</span>`;a='<button data-a="autoask">'+diceIcon+' OTOMATİK SEÇ</button>'+(autoActive()?autoBtns():'')}
  else if(st.phase==='reinforce'&&st.setup){m=`🛡 <b>Başlangıç birliklerin:</b> ${st.reserve} birlik yerleştir.<span class="sm">${st.sel!=null?'Seçili: '+esc(REG[st.sel][0]):WU('İline','Bölgene')+' dokun, her dokunuş +1.'}</span>`;
    a=`<button data-a="undo" ${st.placed.length?'':'disabled'}>↩ Geri al</button><button data-a="all" ${st.sel!=null&&st.reserve?'':'disabled'}>Kalanı buraya</button>`}
  else if(st.phase==='reinforce'){
    m=st.reserve?`🛡 <b>${st.reserve}</b> birlik yerleştir. ${WU('İline','Bölgene')} dokun, her dokunuş +1.<span class="sm">${st.sel!=null?'Seçili: '+esc(REG[st.sel][0]):`Cepheye yakın ${WU('illere','bölgelere')} koymak akıllıca 😉`}</span>`:'🎖 3 madalyanı şimdi 5 birliğe çevirebilir ya da saklayıp saldırıya geçebilirsin.';
    a=(p.loot>=3?'<button data-a="loot" class="pri">🎖 Madalya boz (+5)</button>':'')+(st.reserve?'':'<button data-a="toAtt">⚔ Saldırıya geç</button>')+
      `<button data-a="undo" ${st.placed.length?'':'disabled'}>↩ Geri al</button><button data-a="all" ${st.sel!=null&&st.reserve?'':'disabled'}>Kalanı buraya</button>`;
  }else if(st.phase==='attack'){
    m=st.sel==null?`⚔ Saldıracağın ${WU('ilini','bölgeni')} seç (en az 2 birlik).<span class="sm">Komşu düşmanlar yanıp söner.</span>`:`⚔ <b>${esc(REG[st.sel][0])}</b> seçili. Yanıp sönen bir düşmana dokun.<span class="sm">Başka ${WU('il','bölge')} seçmek için kendi ${WU('iline','bölgene')} dokun.</span>`;
    if(MD.hub!=null){
      if(st.sel===MD.hub)m='🧭 Merkez Adası · Saldırmak istediğin düşman bölgesine dokun.';
      else if(st.owner[MD.hub]===-1&&st.sel!=null&&ADJA[st.sel].includes(MD.hub))m='🧭 Sahipsiz adaya çıkmak için adaya dokun veya bir düşmana saldır.';
    }
    a='<button data-a="toFort" class="pri">Saldırıyı bitir ➜</button>';
  }else{
    m=st.sel==null?`🚚 Birlik taşımak için bir ${WU('ilini','bölgeni')} seç ya da turu bitir.<span class="sm">Sadece birbirine bağlı kendi ${WU('illerin','bölgelerin')} arasında, turda bir kez.</span>`:`🚚 <b>${esc(REG[st.sel][0])}</b> → yanıp sönen ${WU('illerden','bölgelerden')} birine dokun.`;
    a='<button data-a="end" class="pri">Turu bitir ✔</button>';
  }
  hzOrders(m,a);
}
// "Hedef seç" kutusundaki ✕: seçim hiç yapılmamış gibi olur
$('msg').onclick=e=>{if(!e.target.closest('[data-a=unsel]')||!st||busy||P().ai||!myTurn()||st.sel==null||!['attack','fortify'].includes(st.phase))return;
  st.sel=null;hzTarget=null;fxArrow(null);save();render()};
$('acts').onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a||!st)return;
  if(a==='new')return toSetup();
  if(a==='autostop')return autoStop(+e.target.closest('[data-p]').dataset.p);
  if(a==='fast'){st.fast=!st.fast;render();return}
  if(busy||P().ai||!myTurn()||!st.ready||!P().alive)return;
  if(hzAction(a))return;
  if(a==='toAtt'){if(st.phase!=='reinforce'||st.reserve||st.setup)return;st.phase='attack';st.sel=null;save();render();return phaseBan('SALDIR!!!','#d8402a')}
  if(a==='loot'){if(st.phase!=='reinforce'||st.setup||P().loot<3)return;P().loot-=3;st.reserve+=5;log(`${P().name} madalya bozdu: +5 birlik 🎖`);toast('🎖 +5 birlik!')}
  if(a==='undo'){const r=st.placed.pop();st.armies[r]--;st.reserve++}
  if(a==='cap'&&st.phase==='capital'&&st.pre!=null&&st.owner[st.pre]<0){const i=st.pre;st.pre=null;return claim(i)}
  if(a==='autoask'){if(st.phase==='claim')autoAsk();return}
  if(a==='auto'&&st.phase==='capital'){st.pre=null;return claim(aiPick(st.cur))}
  if(a==='all'&&st.sel!=null){for(let q=0;q<Math.min(4,st.reserve);q++)setTimeout(()=>fxPara(st.sel??0),q*140);while(st.reserve>0){st.armies[st.sel]++;st.placed.push(st.sel);st.reserve--}if(st.setup)return endDeploy();afterPlace()}
  if(a==='toFort'){hzTarget=null;fxArrow(null);return info('⚔ Saldırı aşaması bitsin mi?','Evet dersen <b>sevkiyat</b> aşamasına geçilir, bu tur bir daha saldıramazsın.',[['Hayır, saldırıya devam','',null],['✔ Evet, bitir','pri',()=>{if(!st||st.phase!=='attack'||!myTurn())return;st.phase='fortify';st.sel=null;fxArrow(null);save();render();phaseBan('SEVKİYAT','#e7bd61')}]])}
  if(a==='end'){st.sel=null;save();render();busy=true;const tk=token;setTimeout(()=>{busy=false;if(tk===token&&st)nextPlayer()},1300);return}
  save();render();
};
function afterPlace(){if(st.reserve===0&&!(P().loot>=3)){st.phase='attack';st.sel=null;toast('🛡 Takviye edilecek birlik kalmadı',1500);const tk=token;setTimeout(()=>{if(tk===token&&st&&st.phase==='attack')phaseBan('SALDIR!!!','#d8402a')},1100)}}
function phaseBan(t,col){const b=$('phaseBan');b.style.setProperty('--pb',col||'#d8402a');b.firstChild.textContent=t;b.classList.remove('go');void b.offsetWidth;b.classList.add('go');HZA.S.boom();HZA.vib([60,40,90]);clearTimeout(phaseBan.h);phaseBan.h=setTimeout(()=>b.classList.remove('go'),1900)}

svg.addEventListener('click',e=>{
  if($('ovMove').classList.contains('show'))return;
  let t=e.target.closest('.reg');
  if(!t){const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const m=(MG||svg).getScreenCTM();if(m){const q=pt.matrixTransform(m.inverse()),k=base*zoom;let bi=-1,bd=34/k;MAP.forEach((p,i)=>{const d=Math.hypot(p.c[0]-q.x,p.c[1]-q.y);if(d<bd){bd=d;bi=i}});if(bi>=0)t=regEl[bi]}}
  if(!t||!st||busy||st.winner!=null||!st.ready||!P().alive)return;
  const p=P();if(p.ai||!myTurn())return;
  const i=+t.dataset.i,mine=st.owner[i]===st.cur;
  if(st.phase==='capital'){if(st.owner[i]!==-1)return toast(`${REG[i][0]} dolu`);st.pre=i;render();return}
  if(st.phase==='claim'){if(autoView())return toast('Kendin seçmek için önce ⏸ DURDUR');if(st.owner[i]!==-1)return toast(`${REG[i][0]} dolu`);if(!canClaim(i))return toast(`Sınırına komşu bir ${WU('il','bölge')} seçmelisin`);return claim(i)}
  if(st.phase==='reinforce'){
    if(!mine)return toast(`${REG[i][0]} senin değil`);
    st.sel=i;
    if(st.reserve>0)return hzAction('deploy');
    if(st.reserve===0&&st.setup)return endDeploy();
    if(st.reserve===0){if(p.loot>=3)toast('🎖 Madalya bozabilir ya da saldırıya geçebilirsin');else{st.phase='attack';st.sel=null;toast('⚔ Saldırı zamanı!')}}
  }else if(st.phase==='attack'){
    if(mine){hzTarget=null;fxArrow(null);if(st.armies[i]<2)toast('Saldırmak için en az 2 birlik gerek');else if(!ADJA[i].some(j=>st.owner[j]!==st.cur))toast('Komşusunda düşman yok');else st.sel=st.sel===i?null:i}
    else if(st.sel!=null&&ADJA[st.sel].includes(i)){
      if(i===MD.hub&&st.owner[i]===-1)openMove(st.sel,i,1,st.armies[st.sel]-1,'land');
      else{hzTarget={game:st,turn:st.turn,a:st.sel,d:i};fxArrow(st.sel,i)}
    }
    else toast(st.sel==null?`Önce kendi ${WU('ilini','bölgeni')} seç`:`Bu ${WU('il','bölge')} komşu değil`);
  }else if(st.phase==='fortify'){
    if(st.sel==null){if(mine&&st.armies[i]>1&&connected(i).length>1)st.sel=i;else if(mine)toast('Taşıyacak birlik yok');}
    else if(i===st.sel)st.sel=null;
    else if(mine&&connected(st.sel).includes(i))openMove(st.sel,i,1,st.armies[st.sel]-1,'fortify');
    else if(mine&&st.armies[i]>1)st.sel=i;
  }
  save();render();
});

// ---------- Paneller ----------
function closeOv(){stopWatch();frontDice.close();document.querySelectorAll('.ov').forEach(o=>o.classList.remove('show'));
  // yarım kalan ok, rota ve nöbetçi sonraki oyuna taşınmasın
  if(fxG){fxArrow(null);fxRoute(null);guardAt(null)}}
function info(title,body,btns){
 const scene=title.startsWith('📨')?'invite':title.startsWith('👥')?'friends':
   title.startsWith('☰')?'pause':title.startsWith('🛡 Sıra')?'pass':
   title.startsWith('⏳')?'wait':title.startsWith('💾')?'save':
   title.startsWith('📜')?'dm':String(body).includes('class="pubH"')?'profile':
   title.startsWith('🏳')?'defeat':'';
 $('ovInfo').dataset.scene=scene;
 $('iScene').className='hzScene '+scene;
 $('iScene').hidden=!scene;
 $('iScene').parentElement.scrollTop=0;
 $('iTitle').innerHTML=withTank(title);$('iBody').innerHTML=withTank(body);const b=$('iBtns');b.innerHTML='';
  btns.forEach(([t,c,f])=>{const x=document.createElement('button');x.innerHTML=withTank(esc(t));if(c)x.className=c;x.onclick=()=>{$('ovInfo').classList.remove('show');f&&f();askTurn()};b.appendChild(x)});hzInfo(scene,title);$('ovInfo').classList.add('show')}
const dieHTML=(v,cls,lost,bonus)=>`<span class="die ${cls} roll ${lost?'l':''}">${v}${bonus?'<sup style="font-size:11px">+1</sup>':''}</span>`;
// Cephe: ekran boyutunda tek katman, sadece atış sırasında çizilir.
const frontDice=(()=>{
 const canvas=$('frontDice'),ctx=canvas.getContext('2d');
 const pips=[[],[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],
 [[-1,-1],[1,-1],[-1,1],[1,1]],[[0,0],[-1,-1],[1,-1],[-1,1],[1,1]],
 [[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]];
 // Opposite faces add to seven. Rotate the same cube to expose the rolled face.
 const faces=[1,2,3,6,5,4];
 function cube(c,x,y,size,value,color,spin,lean,yaw,lit){
   const idx=faces.indexOf(value),n=idx%3,sign=idx<3?1:-1;
   const ax=Math.cos(spin),bx=Math.sin(spin),ay=Math.cos(lean),by=Math.sin(lean);
   const az=Math.cos(yaw),bz=Math.sin(yaw);
   const basis=[[ay,0,-by],[by*bx,ax,ay*bx],[by*ax,-bx,ay*ax]].map(([a,b,z])=>[a*az-b*bz,a*bz+b*az,z]);
   const axes=[];
   axes[n]=basis[2].map(v=>sign*v);axes[(n+1)%3]=basis[0];axes[(n+2)%3]=basis[1].map(v=>sign*v);
   const r=size/2;
   c.save();c.translate(x,y);c.scale(r,r);
   const tone=(f,h)=>'rgb('+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(color.slice(i,i+2),16)*f+h))).join(',')+')';
   for(let j=0;j<3;j++){
     const N=axes[j],u=axes[(j+1)%3],v=axes[(j+2)%3],s=N[2]>0?1:-1;
     if(Math.abs(N[2])<.001)continue;
     const light=.43+.51*Math.abs(N[2])-.2*s*N[1]-.09*s*N[0];
     c.save();c.transform(u[0],u[1],v[0],v[1],N[0]*s,N[1]*s);
     const grad=c.createLinearGradient(-1,-1,1,1);
     grad.addColorStop(0,tone(light,58));grad.addColorStop(.19,tone(light*1.17,7));
     grad.addColorStop(.76,tone(light*.83,0));grad.addColorStop(1,tone(light*.56,0));
     c.fillStyle=grad;c.beginPath();
     if(c.roundRect)c.roundRect(-1,-1,2,2,.24);else c.rect(-1,-1,2,2);
     c.fill();c.lineWidth=.072;c.strokeStyle=lit?'#ffdf86':'#fff6d973';c.stroke();
     for(const [i,k] of pips[faces[j+(s<0?3:0)]]){
       c.beginPath();c.arc(.53*i,.53*k,.176,0,Math.PI*2);c.fillStyle='#240f0a88';c.fill();
       c.beginPath();c.arc(.53*i,.53*k+.02,.134,0,Math.PI*2);c.fillStyle='#fff4d6';c.fill();
     }
     c.restore();
   }
   c.restore();
 }
 let session=null;
 const spot=i=>{if(tilt.on())return tilt.at(i);const [x,y]=rotp(...MAP[i].c);return [(x-V.x)*base*zoom,(y-V.y)*base*zoom]};
 function close(goingToMove=false){
   if(!session)return;
   const old=session;session=null;
   old.cancel?.();clearTimeout(old.fade);
   box.classList.remove('duel');crew.close();tilt.close();
   box.querySelectorAll('.frontTag .impact').forEach(n=>n.remove());
   for(const i of old.ids)regEl[i]?.classList.remove('duelLand');
   canvas.width=canvas.height=1;
   cancelAnimationFrame(camRaf);
   if(st===old.game){zoom=old.zoom;V.x=old.x;V.y=old.y;if(!goingToMove)applyV()}
 }
 function frameView(instant=false){
   if(!session)return;
   const bounds=box.getBoundingClientRect(),panel=$('ovBattle').querySelector('.sheet').getBoundingClientRect();
   const usable=panel.left>=bounds.right?bounds.height:Math.max(1,Math.min(bounds.height,panel.top-bounds.top));
   session.h=usable;session.w=bounds.width;session.canvasH=bounds.height;
   const ratio=Math.min(1.35,window.devicePixelRatio||1,Math.sqrt(650000/Math.max(1,bounds.width*bounds.height)));
   canvas.width=Math.round(bounds.width*ratio);canvas.height=Math.round(bounds.height*ratio);
   ctx?.setTransform(ratio,0,0,ratio,0,0);
   if(tilt.wanted()&&tilt.open(session.ids,bounds.width,usable,bounds.height,instant||reduceM())){session.ready=Math.max(session.ready,performance.now()+(instant?0:600));crew.open(session.ids,bounds.width,usable,session.colors,instant||reduceM());labels();return}
   crew.close();
   camTo(session.ids,{force:true,front:usable,instant});
 }
 function open(a,d){
   close();
   session={ready:performance.now()+420,ids:[a,d],game:st,zoom,x:V.x,y:V.y,colors:[a,d].map(i=>st.players[st.owner[i]].color)};
   box.classList.add('duel');
   session.ids.forEach((i,j)=>{
     const tag=$(j?'frontD':'frontA');
     tag.lastElementChild.textContent=REG[i][0];
     tag.style.setProperty('--team',session.colors[j]);
     regEl[i].style.setProperty('--team',session.colors[j]);
     regEl[i].classList.add('duelLand');
   });
   frameView();
 }
 function impact(index,label,color,quick=false){
   if(!session||reduceM())return;
   const tag=$(index?'frontD':'frontA'),x=parseFloat(tag.style.left),y=parseFloat(tag.style.top);
   tag.querySelector('.impact')?.remove();
   const pulse=document.createElement('i');
   pulse.className='impact '+(x>session.w/2?'left':'right')+(y<54?' low':'')+(quick?' quick':'');
   pulse.dataset.label=label;pulse.style.setProperty('--flash',color);pulse.setAttribute('aria-hidden','true');
   tag.insertBefore(pulse,tag.lastElementChild);
   setTimeout(()=>pulse.remove(),quick?410:1050);
 }
 // Zarların duracağı yer: hiçbir figürün, adın ya da asker sayısının üstüne gelmeyen, savaşın ortasına en yakın boşluk.
 // Kutu çizilmez (UFUK istemedi); zarlar haritanın üstünde serbest yuvarlanır.
 function room(s,result){
   const n=Math.max(result.A.length,result.D.length),[p,q]=s.ids.map(spot),mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;
   const full=crew.rects();
   for(const id of ['frontA','frontD']){
     const o=box.getBoundingClientRect();
     for(const part of $(id).children){if(part.classList.contains('impact'))continue;const r=part.getBoundingClientRect();if(r.width)full.push([r.left-o.left,r.top-o.top,r.right-o.left,r.bottom-o.top])}
   }
   let best=null;
   for(let size=Math.min(38,s.w*.095,s.h*.1);size>=15;size-=2){
     for(const tall of [true,false]){
       const long=(n-1)*size*1.26+size*1.9,wide=size*3.4,w=tall?wide:long,h=tall?long:wide;
       if(w>s.w-8||h>s.h-8)continue;
       for(let y=h/2+4;y<=s.h-h/2-4;y+=7)for(let x=w/2+4;x<=s.w-w/2-4;x+=7){
         let hit=0;for(const [l,t,r,b] of full)hit+=Math.max(0,Math.min(x+w/2+5,r)-Math.max(x-w/2-5,l))*Math.max(0,Math.min(y+h/2+5,b)-Math.max(y-h/2-5,t));
         // önce üst üste binmeme, sonra büyük zar, sonra ortaya yakınlık
         const cost=hit*50+(38-size)*16+Math.hypot(x-mx,y-my);
         if(!best||cost<best.cost)best={x,y,w,h,size,tall,n,cost,hit};
       }
     }
   }
   return best||{x:mx,y:my,w:0,h:0,size:20,tall:true,n,hit:0};
 }
 function paint(s,result,t,flag=false){
   const c=ctx,w=s.w,h=s.h;
   c.clearRect(0,0,w,s.canvasH);
   const [[x,y],[X,Y]]=s.ids.map(spot),T=s.room||(s.room=room(s,result)),size=T.size;
   for(let j=0;j<2;j++){
     const dir=j?1:-1,group=j?result.D:result.A;
     group.forEach((value,i)=>{
       const p=Math.min(1,Math.max(0,(t-i*.035)/.93));
       const run=Math.min(1,p/.73),hit=Math.max(0,(p-.73)/.27);
       const across=dir*size*(.66+.4*(1-run)**1.45+.05*Math.sin(hit*Math.PI)),along=(i-(T.n-1)/2)*size*1.26;
       const lift=size*(run*(1-run)+hit*(1-hit)*.3);
       const xx=T.x+(T.tall?across:along),yy=T.y+(T.tall?along:across);
       const won=result.win[i]===(j?'d':'a');
       c.globalAlpha=Math.min(1,p*6);
       // yere düşen gölge: zar kalktıkça yumuşar, haritadan ayrılır
       const g=c.createRadialGradient(xx+2,yy+size*.2,size*.35,xx+2,yy+size*.2,size*.98);g.addColorStop(0,'#01060bd0');g.addColorStop(1,'#01060b00');
       c.fillStyle=g;c.fillRect(xx-size,yy-size*.8,size*2.1,size*2);
       const turn=(1-run)**1.35,settle=Math.sin(hit*Math.PI);
       if(p>.93&&result.win[i]&&!won)c.globalAlpha=.68;
       cube(c,xx,yy-lift,size,value,s.colors[j],.16+dir*(turn*7.6+.21*settle),
         -.17+dir*(turn*5.5+.14*settle),(T.tall?0:Math.PI/2)+dir*(turn*2+.03+i*.024),p>.92&&won);
       c.globalAlpha=1;
     });
   }
   if(flag){
     c.save();c.translate(X,Y);c.strokeStyle='#ffdd98';c.lineWidth=2;
     c.beginPath();c.moveTo(0,0);c.lineTo(0,-43);c.stroke();
     c.beginPath();c.moveTo(0,-43);c.quadraticCurveTo(14,-48,29,-40);c.lineTo(25,-23);c.quadraticCurveTo(12,-31,0,-25);c.closePath();
     c.fillStyle=s.colors[0];c.fill();c.stroke();c.restore();
   }
 }
 function play(result,quick){
   const s=session;
   if(!s||!ctx||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   clearTimeout(s.fade);s.room=null;crew.order(Math.max(0,s.ready-performance.now()),quick);
   return new Promise(resolve=>{
     const delay=Math.max(0,s.ready-performance.now()),start=performance.now()+delay,duration=quick?260:1350;
     let raf,done=false,elapsed=0,prev=0;
     function finish(){
       if(done)return;done=true;
       clearTimeout(timer);cancelAnimationFrame(raf);s.cancel=null;
       s.fade=setTimeout(()=>{if(s===session)ctx.clearRect(0,0,s.w,box.clientHeight)},quick?170:1300);
       resolve();
     }
     const timer=setTimeout(finish,delay+(quick?850:3800));
     s.cancel=finish;
     function tick(now){
       if(now<start&&s===session&&!document.hidden){raf=requestAnimationFrame(tick);return}
       if(prev)elapsed+=Math.max(0,Math.min(now-prev,quick?90:65));
       prev=now;
       const t=Math.min(1,elapsed/duration);
       if(s!==session||document.hidden)return finish();
       try{if(now>=start)paint(s,result,t,t===1&&result.conquered&&!tilt.on())}catch{finish();return}
       if(t<1)raf=requestAnimationFrame(tick);else finish();
     }
     raf=requestAnimationFrame(tick);
   });
 }
 function labels(){
   if(!session||!st||session.game!==st)return;
   const [a,d]=session.ids;
   const points=[a,d].map(spot);
   session.ids.forEach((i,j)=>{
     const tag=$(j?'frontD':'frontA'),[x,y]=points[j];
     tag.firstElementChild.textContent=st.armies[i];
     if(crew.on()){ // figürler varken sayı ve ad ayaklarının altında yan yana durur
       const half=tag.offsetWidth/2+4;
       tag.style.left=Math.max(half,Math.min(session.w-half,x))+'px';tag.style.top=Math.min(session.h-38,y+crew.drop(j))+'px';
       tag.style.flexDirection='row';tag.style.transform='translate(-50%,0)';tag.lastElementChild.style.transform='';return;
     }
     tag.style.left=x+'px';tag.style.top=y+'px';
     tag.style.flexDirection=y<points[1-j][1]-38?'column-reverse':'column';
     tag.style.transform=y<points[1-j][1]-38?'translate(-50%,calc(-100% + 17px))':'translate(-50%,-17px)';
     tag.lastElementChild.style.transform='translateX('+Math.max(-15,Math.min(15,Math.max(0,55-x)-Math.max(0,x+55-session.w)))+'px)';
   });
 }
 return {open,close,play,labels,impact,cube,frameView,room:()=>session?.room,active:()=>!!session,stale:()=>session?.game!==st};
})();

// Bir atışın sonucu yalnızca hamleyi yapan cihazda hesaplanır.
// Sana atılan zarın dönme süresi; kayıplar zar durunca görünür.
const HIT_ROLL=1100;
let watchFrame=0,watchTimer=0,watchQueue=[],watchBusy=false;
// Bu telefondaki oyuncu mu? Aynı telefonda birden çok kişi varsa hepsi sayılır.
const isMine=q=>!!q&&!q.ai&&(!NET.on||q.uid===NET.id);
function stopWatch(){
  cancelAnimationFrame(watchFrame);clearTimeout(watchTimer);
  watchQueue=[];watchBusy=false;$('watchBanner').hidden=true;
}
function rememberRoll(a,d,A,D,la,ld,fort){
  const entry={i:(Number(st.shotNo)||0)+1,a,d,A,D,la,ld,fort:!!fort,
    from:st.owner[a],to:st.owner[d],taken:st.armies[d]===0};
  st.shotNo=entry.i;
  st.shots=(Array.isArray(st.shots)?st.shots:[]).slice(-11).concat(entry);
  if(P().ai&&!st.fast)enqueueWatch(entry);
}
function watchRolls(prev){
  if(!prev||st.gid!==prev.gid||!Array.isArray(st.shots))return;
  for(const r of st.shots.slice(-12))if(r&&r.i>(prev.shotNo||0))enqueueWatch(r);
}
function enqueueWatch(r){
  if(document.hidden||!Number.isInteger(r.a)||!Number.isInteger(r.d)||!REG[r.a]||!REG[r.d])return;
  const dice=(v,max)=>Array.isArray(v)&&v.length&&v.length<=max&&v.every(x=>Number.isInteger(x)&&x>0&&x<7);
  if(!dice(r.A,3)||!dice(r.D,2)||!Number.isInteger(r.from)||!Number.isInteger(r.to))return;
  const pa=st.players[r.from],pd=st.players[r.to];if(!pa||!pd)return;
  watchQueue.push({r,pa,pd,title:REG[r.a][0]+' → '+REG[r.d][0],gid:st.gid});
  if(watchQueue.length>12)watchQueue.shift();
  if(!watchBusy)nextWatch();
}
function nextWatch(){
  const item=watchQueue.shift();
  if(!item||!st||st.gid!==item.gid||document.hidden||$('ovBattle').classList.contains('show'))return stopWatch();
  watchBusy=true;
  const {r,pa,pd,title}=item,b=$('watchBanner'),cv=$('watchCanvas');
  const hit=isMine(pd)&&!isMine(pa),slow=hit&&watchQueue.length<3,who=$('watchWho');
  b.hidden=false;b.className=hit?'hit':'';
  who.hidden=!hit;
  if(hit){who.innerHTML=tankIcon+' '+esc(pa.name+(st.players.filter(isMine).length>1?' saldırıyor · Savunan: '+pd.name:' sana saldırıyor!'));fxHit(r.d)}
  $('watchTitle').textContent=title+(r.taken?' · Fethedildi':'');
  $('watchLoss').textContent=pa.name+' −'+r.la+'   ·   '+pd.name+' −'+r.ld+(r.fort?'   🛡 +1':'');
  const fast=!slow&&watchQueue.length>0,anim=SET.diceAnim!==false&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const c=anim?cv.getContext('2d'):null;
  cv.hidden=!c;$('watchText').hidden=!!c;
  $('watchText').textContent=r.A.join('  ')+'   /   '+r.D.join('  ');
  const t0=performance.now();
  function frame(now){
    if(!st||st.gid!==item.gid||document.hidden)return stopWatch();
    const p=Math.max(0,Math.min(1,(now-t0)/(slow?HIT_ROLL:fast?780:980)));
    if(c){
      c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,246,42);
      for(const [side,group,color] of [[-1,r.A,pa.color],[1,r.D,pd.color]]){
        group.forEach((v,i)=>frontDice.cube(c,123+side*(22+i*33+24*(1-p)**2),22-5*Math.sin(Math.PI*p),23,v,color,.13+(1-p)**2*6,-.1,side*(1-p),false));
      }
      if(p<1){watchFrame=requestAnimationFrame(frame);return}
    }
    watchTimer=setTimeout(nextWatch,hit?1050:fast?620:850)
  }
  frame(t0)
}

let bat=null;
function openBattle(a,d){stopWatch();guardAt(null);bat={a,d,game:st,animated:SET.diceAnim!==false};fxArrow(a,d);$('bTitle').textContent=`${REG[a][0]} ➜ ${REG[d][0]}`;$('bAD').innerHTML='';$('bDD').innerHTML='';
  $('bRes').textContent=(REG[d][4]||st.caps?.includes(d))?`🛡 ${st.caps?.includes(d)?'Başkent':'Askerî üs'}! Savunanın en yüksek zarı +1.`:'Zarlar hazır 🎲';drawBattle();$('ovBattle').classList.add('show');if(bat.animated)frontDice.open(a,d)}
function drawBattle(){const{a,d}=bat;const pa=st.players[st.owner[a]],pd=st.players[st.owner[d]];
  if(!bat.named){bat.named=true;$('bAName').innerHTML=`<span style="color:color-mix(in srgb,${pa.color} 60%,#fff)">${esc(pa.name)}</span>`;$('bDName').innerHTML=`<span style="color:color-mix(in srgb,${pd.color} 60%,#fff)">${esc(pd.name)}</span>`;}
  $('bAN').textContent=st.armies[a];$('bDN').textContent=st.armies[d];
  frontDice.labels();
  $('bOdds').textContent=st.armies[d]>0&&st.owner[a]!==st.owner[d]?oddsText(a,d):'';
  const can=st.armies[a]>1&&st.armies[d]>0;$('bRoll').disabled=!can;$('bBlitz').disabled=!can}
function showRoll(r,quick){
  if(bat.animated&&frontDice.active()){
    crew.hit(r.la,r.ld,quick);
    if(r.la)frontDice.impact(0,'−'+r.la,'#ff957b',quick);
    if(r.ld)frontDice.impact(1,'−'+r.ld,'#ffde86',quick);
  }
  $('bAD').innerHTML=r.A.map((v,i)=>dieHTML(v,'att',r.win[i]==='d')).join('');
  $('bDD').innerHTML=r.D.map((v,i)=>dieHTML(v,'def',r.win[i]==='a',i===0&&r.fort)).join('');
  $('bRes').textContent=(r.ld?`💥 Savunan ${r.ld} kaybetti. `:'')+(r.la?`🩸 Saldıran ${r.la} kaybetti.`:'');
}
function fxLoss(a,d,r){if(r.la){fxFloat(a,'−'+r.la,'#ff8a73');fxBoom(a,false,'#ff6a4d')}if(r.ld){fxFloat(d,'−'+r.ld,'#ffd27a');fxBoom(d,false)}}
function banner(t,sub,col){if(st&&st.fast)return;if(!st||P().ai||!myTurn())HZA.S.turn();const b=$('turnBan'),d=b.firstChild;b.classList.toggle('sm',watching());d.style.setProperty('--pc',col);d.innerHTML=esc(t)+(sub?`<small>${esc(sub)}</small>`:'');b.classList.remove('go');void b.offsetWidth;b.classList.add('go');clearTimeout(banner.h);banner.h=setTimeout(()=>b.classList.remove('go'),1550)}
async function doRoll(blitz){
  if(busy||!st||!bat||P().ai||!myTurn()||st.phase!=='attack'||st.owner[bat.a]!==st.cur||st.owner[bat.d]===st.cur||st.armies[bat.d]<=0)return;
  busy=true;const fight=bat,{a,d}=bat,game=st,turn=token;let r,told=-1e9;fight.stop=false;
  try{
  do{
    const faces=battleFaces(a,d);
    $('bRoll').disabled=$('bBlitz').disabled=$('bBack').disabled=true;
    if(blitz){$('bBlitz').textContent='Durdur';$('bBlitz').disabled=false}
    if(bat.animated){
      $('bRes').textContent='Zarlar yuvarlanıyor…';
      $('bAD').innerHTML=$('bDD').innerHTML='';
    }
    if(!st.fast)HZA.S.dice();
    if(bat.animated)await frontDice.play({...faces,conquered:faces.ld===st.armies[d]},blitz);
    if(game!==st||fight!==bat||turn!==token||!$('ovBattle').classList.contains('show'))return;
    r=roll(a,d,faces);showRoll(r,blitz);drawBattle();
    // Uzun savaşta öbür telefonlar oyuncuyu hareketsiz sanıp sırasını geçmesin. Fetihte kayıt, birlik ile geçince yapılır.
    if(NET.on&&blitz&&!r.conquered&&performance.now()-told>8000){told=performance.now();save();flushPush()}
    // The duel hides the map counters. Refresh the full map on retreat or conquest.
    if(!frontDice.active())render();
    $('bRoll').disabled=true;
    $('bBlitz').disabled=!blitz||fight.stop||r.conquered||st.armies[a]<2;
    await sleep(blitz?(r.conquered||st.armies[a]<2?750:170):1200);
    if(game!==st||fight!==bat||turn!==token||!$('ovBattle').classList.contains('show'))return;
  }while(blitz&&!fight.stop&&!r.conquered&&st.armies[a]>1);
  if(r.conquered){
    if(bat.animated){
      // Keep the SVG map static while the captured flag fades in.
      $('frontD').style.setProperty('--team',P().color);
      $('frontD').firstElementChild.textContent='⚑';
      tilt.taken(P().color,P().civ);
    }
    $('bRes').textContent=`🏳 ${REG[d][0]} düştü!`;if(bat.animated)frontDice.impact(1,'Fetih','#ffe09a');fxFlag(d,P().civ);await sleep(bat.animated?(blitz?500:850):160);if(game!==st||turn!==token)return;frontDice.close(st.armies[a]>2);$('ovBattle').classList.remove('show');fxArrow(null);
    // en az 1 birlik gider; kutu yine en çokla açılır
    const mn=1,mx=st.armies[a]-1;
    // fetih hemen kesinleşir; ekran yalnızca ek birlik sorar. Geri tuşu ya da kapanan uygulama ili 0 askerle bırakamaz
    if(conquer(a,d,1)){applyV();return}st.sel=st.armies[a]>1?a:null;
    // seçim oyunla birlikte saklanır: uygulama kapanıp açılırsa aynı ekran yeniden sorar
    if(mx>mn)st.owe={a,b:d,cur:st.cur,turn:st.turn};
    render();if(mx>mn)openMove(a,d,mn,mx,'conquer');
  }else if(st.armies[a]<2){fxArrow(null);$('bRes').textContent+=' Saldırı gücün tükendi.';log(`${P().name}, ${REG[d][0]} saldırısında püskürtüldü.`);HZA.S.repel();st.sel=null}
  save();
  }finally{
    busy=false;$('bBack').disabled=false;$('bBlitz').textContent='Sonuna Kadar';
    if(st===game&&turn===token&&fight===bat&&$('ovBattle').classList.contains('show'))drawBattle();
    if(st!==game||turn!==token){frontDice.close();$('ovBattle').classList.remove('show')}
  }
}
$('bRoll').onclick=()=>doRoll(false);$('bBlitz').onclick=()=>{if(busy&&bat){bat.stop=true;$('bBlitz').textContent='Duruyor…';$('bBlitz').disabled=true;return}return doRoll(true)};
$('bBack').onclick=()=>{if(busy)return;frontDice.close();fxArrow(null);$('ovBattle').classList.remove('show');st.sel=st.armies[bat.a]>1?bat.a:null;save();render()};
let mv=null;
// Fetihten sonra henüz seçilmemiş birlik sayısı (yalnız sırası gelen oyuncunun telefonunda)
function owedMove(){const o=st&&st.owe;return o&&st.winner==null&&!P().ai&&myTurn()&&st.phase==='attack'&&o.cur===st.cur&&o.turn===st.turn&&st.owner[o.a]===st.cur&&st.owner[o.b]===st.cur&&st.armies[o.a]>1?o:null}
function askOwed(){
  const o=owedMove(),open=$('ovMove').classList.contains('show');
  if(!o){if(open&&$('ovMove').dataset.kind==='conquer'){fxRoute(null);$('ovMove').classList.remove('show')}return}
  if(!open&&!busy&&st.ready&&$('setup').style.display==='none'&&!$('ovBattle').classList.contains('show'))openMove(o.a,o.b,1,st.armies[o.a],'conquer')}
function updateMoveNumber(){
 const r=$('mR');$('mN').textContent=r.value;
 const bar=r.closest('.scale');if(!bar)return;
 bar.firstElementChild.disabled=+r.value<=+r.min;
 bar.lastElementChild.disabled=+r.value>=+r.max;
}
function openMove(a,b,mn,mx,kind,def){guardAt(null);$('ovMove').dataset.kind=kind;mv={a,b,kind,cur:st.cur,turn:st.turn};fxRoute(a,b);camTo([a,b],{force:true,sheet:true,instant:kind==='conquer'});const R=$('mR');R.min=mn;R.max=mx;R.value=def??mx;updateMoveNumber();
  $('mTitle').textContent=kind==='land'?'🧭 Sahipsiz adaya birlik gönder':kind==='conquer'?'🏳 Yeni ile birlik gönder':'🚚 Birlik kaydır';
  $('mSub').textContent=`${REG[a][0]} ➜ ${REG[b][0]}`;$('mCancel').style.display=kind==='conquer'?'none':'';Object.assign($('ovMove').querySelector('.dispatch').dataset,{from:st.armies[a],to:st.armies[b]});$('mTitle').textContent=kind==='conquer'?'Fetih':'Sevkiyat';$('mOk').textContent=kind==='conquer'?'Taşı':'Sevk Et';$('ovMove').classList.add('show')}
$('mR').oninput=updateMoveNumber;
$('mMin').onclick=()=>{$('mR').value=$('mR').min;updateMoveNumber()};
$('mMax').onclick=()=>{$('mR').value=$('mR').max;updateMoveNumber()};
$('mCancel').onclick=()=>{if($('ovMove').dataset.kind==='conquer'&&owedMove())return toast('Önce kaç birlik göndereceğini seç 🪖');fxRoute(null);$('ovMove').classList.remove('show');render()};
$('mOk').onclick=()=>{const {a,b,kind}=mv;let n=+$('mR').value;$('ovMove').classList.remove('show');
  // ekran açıkken sıra geçmiş ya da harita değişmiş olabilir
  if(!st||P().ai||!myTurn()||mv.cur!==st.cur||mv.turn!==st.turn||st.owner[a]!==st.cur||(kind!=='land'&&st.owner[b]!==st.cur)||st.armies[a]-(kind==='conquer'?n-1:n)<1){fxRoute(null);if(st)render();return}
  fxMarch(a,b,n);
  if(kind==='conquer'){delete st.owe;st.armies[a]-=n-1;st.armies[b]+=n-1;st.sel=st.armies[b]>1&&ADJA[b].some(j=>st.owner[j]!==st.cur)?b:null}
  else if(kind==='land'){fxFlag(b,P().civ);if(conquer(a,b,n))return;st.sel=st.armies[b]>1&&ADJA[b].some(j=>st.owner[j]!==st.cur)?b:null}
  else{st.armies[a]-=n;st.armies[b]+=n;log(`${P().name}, ${n} birliği ${REG[a][0]} ➜ ${REG[b][0]} kaydırdı.`);st.sel=null;save();return nextPlayer()}
  save();render()};
$('bLog').onclick=()=>{if(!st)return;info('📜 Harekât günlüğü',`<div id="logbox">${st.log.map(l=>`<div>${esc(l)}</div>`).join('')}</div>`,[['Kapat','',null]])};
$('bMenu').onclick=()=>{if(!st)return;
  if(NET.on){const b=[['▶ Devam','pri',null],['⚙️ Ayarlar','',openSet]];
    if(canRescue())b.push(['Yönetimi devral','',rescue]);
    if(NET.host&&!P().ai&&P().uid!==NET.id)b.push([`🤖 ${P().name} yerine bot oynasın`,'',()=>{P().ai=true;P().dropped=true;P().av0=P().av||'';P().av='🤖';log(`${P().name} bağlantısı koptu, yerine bot geçti.`);save();render();runAI()}]);
    if(myTurn()&&!st.setup&&P().alive&&st.winner==null)b.push(['🏳 Teslim ol','red',askSurrender]);
    b.push(['🏠 Ana menü','',netToMenu],['🚪 Odadan tamamen çık','red',()=>info('🚪 Odadan çık?','Bu oyuna bir daha dönemezsin. Yerine bot oynar.',[['Vazgeç','pri',null],['Evet, çık','red',netQuit]])]);
    return info('☰ Menü',`Oda kodu: <b>${esc(NET.code)}</b>. Ana menüye dönsen de oyun sürer, oradan geri dönebilirsin.`,b)}
  info('☰ Menü','Oyun her hamlede otomatik kaydedilir 💾',[['▶ Devam','pri',null],['💾 Kaydet','',()=>askSave(false)],['⚙️ Ayarlar','',openSet],['🏠 Ana menü','',localToMenu],...(!st.setup&&!P().ai&&st.winner==null?[['🏳 Teslim ol','red',askSurrender]]:[]),['🗑 Oyunu bitir','red',()=>info('🗑 Oyunu bitir?','Kaydetmediysen bu oyun silinir.',[['Vazgeç','pri',null],['💾 Önce kaydet','',()=>askSave(true)],['Evet, bitir','red',toSetup]])]])};

// ---------- Bilgisayar ----------
const kfrac=(p,k)=>{let t=0,m=0;REG.forEach((g,i)=>{if(g[1]===k){t++;if(st.owner[i]===p)m++}});return m/t};
const enemyAdj=i=>ADJA[i].filter(j=>st.owner[j]!==st.owner[i]);
function targetValue(p,t){if(t===MD.hub)return st.balance===2?2:6;const k=REG[t][1];let v=1+kfrac(p,k)*4;
  const o=st.owner[t];if(kingdomsOf(o).includes(k))v+=3; // bonusu kır
  if(owned(o).length<=2)v+=3;
  if(st.diff==='hard'){const lead=st.players.map((q,i)=>owned(i).length);if(o!==p&&lead[o]===Math.max(...lead.filter((_,i)=>i!==p)))v+=1.5;if(kfrac(p,k)>.6)v+=2}
  return v}
async function runAI(){
  const my=++token,p=st.cur,diff=st.diff;
  const wait=ms=>sleep(st.fast?Math.min(ms,40):ms);
  const alive=()=>my===token&&st&&st.cur===p&&st.winner==null&&(!NET.on||NET.host);
  await wait(st.setup?(!NET.on&&autoActive()?70:250):500);if(!alive())return;
  if(st.phase==='capital'||st.phase==='claim')return claim(aiPick(p));
  if(!st.setup&&P().loot>=3&&diff!=='easy'||P().loot>=5){P().loot-=3;st.reserve+=5;log(`${P().name} madalya bozdu: +5 birlik 🎖`)}
  // takviye
  while(st.reserve>0){
    let best=null,bs=-1e9;
    owned(p).forEach(i=>{const en=enemyAdj(i);if(!en.length)return;
      let s=-1e9;en.forEach(t=>{const v=targetValue(p,t)*2-(st.armies[t])*.5;if(v>s)s=v});
      const threat=en.reduce((x,t)=>x+st.armies[t],0);
      s+=Math.min(threat,8)*.25-st.armies[i]*.15;if(diff==='easy')s+=Math.random()*4;
      if(s>bs){bs=s;best=i}});
    if(best==null)best=owned(p)[0];
    const chunk=(diff==='hard'||(st.balance===2&&MD.hub!=null))?st.reserve:Math.min(st.reserve,diff==='easy'?1:Math.max(1,Math.ceil(st.reserve/2)));
    st.armies[best]+=chunk;st.reserve-=chunk;st.sel=best;watchCam([best]);render();fxPara(best);fxFloat(best,'+'+chunk,'#bfe08a');await wait(320);if(!alive())return;
  }
  if(st.setup){st.sel=null;return endDeploy()}
  st.sel=null;st.phase='attack';render();await wait(350);
  // saldırı
  let told=performance.now();
  const margin={easy:0,normal:0,hard:1}[diff];
  for(let n=0;n<60;n++){if(!alive())return;
    let best=null,bs=-1e9;
    owned(p).forEach(a=>{if(st.armies[a]<3&&!(st.armies[a]===2&&diff==='easy'))return;
      enemyAdj(a).forEach(t=>{const def=st.armies[t]+(REG[t][4]?1:0);const adv=st.armies[a]-1-def;
        if(adv<margin&&!(st.armies[a]>=4&&adv>=0&&diff!=='hard'))return;
        const s=adv*.7+targetValue(p,t)*1.2+(diff==='easy'?Math.random()*3:0);if(s>bs){bs=s;best=[a,t]}})});
    if(!best)break;
    if(diff==='easy'&&Math.random()<.2)break;
    const[a,t]=best;st.sel=a;render();fxArrow(a,t);fxRun(a,t);watchCam([a,t]);
    // insana saldırırken yavaşla: önce kim nereye belli olsun, sonra zarlar tek tek görünsün
    const hit=st.owner[t]>=0&&!st.players[st.owner[t]].ai;let shot=0;
    if(hit&&!st.fast){fxHit(t);if(isMine(st.players[st.owner[t]]))HZA.vib(80)}
    await wait(hit?1100:600);if(!alive())return;
    let r;const stop=diff==='hard'?3:2;
    if(t===MD.hub&&st.owner[t]===-1)r={conquered:true,na:1};
    else do{r=roll(a,t);shot++;
      if(hit){await wait(HIT_ROLL);if(!alive())return}
      fxLoss(a,t,r);render();
      // Uzun savaşta öbür telefonlar oda sahibini koptu sanmasın
      if(NET.on&&!r.conquered&&performance.now()-told>8000){told=performance.now();save()}
      await wait(!hit?1400:1100);if(!alive())return}while(!r.conquered&&st.armies[a]>stop&&st.armies[a]-1>=st.armies[t]-1);
    if(r.conquered){
      const rest=st.armies[a]-1,stillFront=enemyAdj(a).length>0;
      let mvN=stillFront&&t!==MD.hub&&!(st.balance===2&&MD.hub!=null)?Math.max(r.na,Math.ceil(rest*.6)):rest;mvN=Math.min(Math.max(mvN,r.na),rest);
      if(conquer(a,t,mvN))return;
      fxFloat(t,'🏳 Alındı','#fff');fxCapture(t,P().color);fxFlag(t,P().civ);if(st.fast||!r.A)toast(`🤖 ${P().name}: ${REG[t][0]} alındı`,1000);
    }else log(`${P().name}, ${REG[t][0]} saldırısında püskürtüldü.`);
    fxArrow(null);st.sel=null;render();save();await wait(hit?1100:500);
  }
  if(!alive())return;
  // kaydırma
  st.phase='fortify';render();
  let src=null,sa=1;owned(p).forEach(i=>{if(!enemyAdj(i).length&&st.armies[i]>sa){sa=st.armies[i];src=i}});
  if(src!=null){const cands=connected(src).filter(j=>enemyAdj(j).length);
    if(cands.length){let dst=cands[0],ds=-1;cands.forEach(j=>{const th=enemyAdj(j).reduce((x,t)=>x+st.armies[t],0)-st.armies[j];if(th>ds){ds=th;dst=j}});
      const n=st.armies[src]-1;st.armies[src]-=n;st.armies[dst]+=n;fxMarch(src,dst,n);log(`${P().name}, ${n} birliği ${REG[src][0]} ➜ ${REG[dst][0]} kaydırdı.`);render();await wait(400)}}
  if(!alive())return;
  if(!st.players.some(q=>!q.ai&&q.alive)&&!st.toldOut){st.toldOut=true;st.fast=true;toast('Tüm insan komutanlar elendi, bilgisayarlar savaşı bitiriyor ⏩',2500)}
  nextPlayer();
}

// ---------- Boyut ve yakınlaştırma ----------
const box=$('mapbox');let base=1;const V={x:0,y:0};
// kamera: SVG ekran boyutunda kalır, sadece viewBox değişir (hafıza sabit, akıcı)
// Etiket ve kale, uzak görünümde de okunabilir boyutta kalır.
function positionSelection(i){
  const active=i!=null,capital=active&&st.phase==='capital';
  preview.style.display=capital?'':'none';
  nameT.style.display=active&&!capital?'':'none';
  if(!active)return;
  const [x,y]=rotp(MAP[i].c[0],MAP[i].c[1]),k=Math.max(.01,base*zoom),scale=Math.max(1,(capital?.86:.68)/k),bb=BB();
  const label=REG[i][0],tw=Math.min(bb.w/scale-4,Math.max(60,label.length*9+24));
  const r=nameT.querySelector('rect');
  nameT.querySelector('text').textContent=label;
  r.setAttribute('width',tw);r.setAttribute('x',-tw/2);
  const pad=(tw/2+2)*scale,tx=Math.max(bb.x0+pad,Math.min(bb.x1-pad,x));
  const offset=capital?52:st.owner[i]<0?30:44;
  const below=y-bb.y0<(offset+16)*scale;
  const ty=below?y+offset*scale:y-offset*scale;
  nameT.setAttribute('transform',`translate(${tx} ${ty}) scale(${scale})`);
  nameT.querySelector('path').setAttribute('transform',`translate(${Math.max(8-tw/2,Math.min(tw/2-8,(x-tx)/scale))} 0) scale(1 ${below?-1:1})`);
  if(capital)preview.setAttribute('transform',`translate(${x} ${y}) scale(${Math.min(scale*1.65,2.8/k)})`);
}
function vw(){return box.clientWidth/(base*zoom)}function vh(){return box.clientHeight/(base*zoom)}
function clampV(){const w=vw(),h=vh(),p=60,b=BB();
  V.x=w>=b.w+2*p?b.x0+(b.w-w)/2:Math.min(Math.max(V.x,b.x0-p),b.x1+p-w);V.y=h>=b.h+2*p?b.y0+(b.h-h)/2:Math.min(Math.max(V.y,b.y0-p),b.y1+p-h)}
function applyV(){if(!frontDice.active())clampV();else frontDice.labels();scaleLabels();svg.setAttribute('viewBox',`${V.x.toFixed(2)} ${V.y.toFixed(2)} ${vw().toFixed(2)} ${vh().toFixed(2)}`);drawSea();flagFx.forEach(placeFlag);svg.classList.toggle('names',base*zoom>=.75);
  if(st&&(nameT.style.display!=='none'||preview.style.display!=='none'))positionSelection(st.sel??st.pre);
}
function fit(first){
  const width=box.clientWidth,height=box.clientHeight;
  if(!W||!width||!height)return;
  const cx=V.x+(V.width||width)/(2*base*zoom),cy=V.y+(V.height||height)/(2*base*zoom);
  V.width=width;V.height=height;
  const bb=BB();base=Math.min(width/bb.w,height/bb.h);
  if(first)zoom=MD?.caps?1:st?.phase==='capital'?Math.min(1.35,Math.max(1,height*0.78/(bb.h*base))):Math.min(6,Math.max(1,.9/base));
  const center=first||zoom===1;
  V.x=(center?bb.x0+bb.w/2:cx)-vw()/2;
  V.y=(center?bb.y0+bb.h/2:cy)-vh()/2;
  applyV();if(frontDice.active())frontDice.frameView(true);
}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>fit()).observe(box);
function zoomAt(z,cx,cy){cx=cx??box.clientWidth/2;cy=cy??box.clientHeight/2;
  const mx=V.x+cx/(base*zoom),my=V.y+cy/(base*zoom);zoom=Math.min(6,Math.max(1,z));V.x=mx-cx/(base*zoom);V.y=my-cy/(base*zoom);applyV()}
addEventListener('resize',()=>fit());
$('zin').onclick=()=>{holdCam(true);cancelAnimationFrame(camRaf);zoomAt(zoom*1.4)};
$('zout').onclick=()=>{holdCam();cancelAnimationFrame(camRaf);zoomAt(zoom/1.4)};
$('zreg').onclick=()=>{const on=svg.classList.toggle('regs');$('zreg').classList.toggle('on',on);if(on)toast('🗺 Bölgeler renkli gösteriliyor. Bir bölgenin tamamını alan, yazan bonusu her tur alır.',2600)};
$('zfit').onclick=()=>{cancelAnimationFrame(camRaf);lastTouch=Date.now();if(!SET.far){SET.far=true;saveSet();toast('🔭 Rakipler uzaktan izlenecek',2000)}camKey='';drawFar();zoom=1;fit()};
// Rakip sırasında kamera: ⌖ seçiliyse bütün harita, değilse hafif yakın. Elle ayarlanan görüntüye o tur dokunulmaz.
let camKey='';
const watching=()=>!!st&&(P().ai||!myTurn()),turnKey=()=>st.gid+'/'+st.turn+'/'+st.cur;
const drawFar=()=>$('zfit').classList.toggle('on',!!SET.far);drawFar();
function holdCam(closer){if(!watching())return;camKey=turnKey();if(closer&&SET.far){SET.far=false;saveSet();drawFar()}}
function watchCam(ids){
  if(!st||camKey===turnKey())return;
  if(SET.far){if(zoom>1.001)camTo(ids,{far:true});return}
  const cap=Math.max(1,.6/base),m=36/(base*zoom);
  const seen=ids.every(i=>{const [x,y]=rotp(...MAP[i].c);return x>V.x+m&&x<V.x+vw()-m&&y>V.y+m*2&&y<V.y+vh()-m});
  if(!seen||zoom>cap*1.02)camTo(ids,{cap:Math.min(zoom,cap)});
}
// dokunma: tek parmak kaydırır, iki parmak yakınlaştırır
const ptrs=new Map();let drag=null,moved=false,lastTouch=0,camRaf=0,rafQ=0;
const queue=()=>{if(!rafQ)rafQ=requestAnimationFrame(()=>{rafQ=0;applyV()})};
box.addEventListener('pointerdown',e=>{lastTouch=Date.now();cancelAnimationFrame(camRaf);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=false;
  if(ptrs.size===1)drag={x:e.clientX,y:e.clientY,vx:V.x,vy:V.y};else drag=null;
  if(ptrs.size===2){const[a,b]=[...ptrs.values()],r=box.getBoundingClientRect();pin={d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:zoom,cx:(a.x+b.x)/2-r.left,cy:(a.y+b.y)/2-r.top,vx:V.x,vy:V.y}}});
let pin=null;
box.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});lastTouch=Date.now();
  if(pin&&ptrs.size>=2){const[a,b]=[...ptrs.values()],r=box.getBoundingClientRect();const z=Math.min(6,Math.max(1,pin.z*Math.hypot(a.x-b.x,a.y-b.y)/pin.d));
    const mx=pin.vx+pin.cx/(base*pin.z),my=pin.vy+pin.cy/(base*pin.z),cx=(a.x+b.x)/2-r.left,cy=(a.y+b.y)/2-r.top;if(!moved||z>pin.z*1.1)holdCam(z>pin.z*1.1);zoom=z;V.x=mx-cx/(base*zoom);V.y=my-cy/(base*zoom);moved=true;queue();return}
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!moved&&Math.hypot(dx,dy)<7)return;if(!moved)holdCam();moved=true;V.x=drag.vx-dx/(base*zoom);V.y=drag.vy-dy/(base*zoom);queue()}});
const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pin=null;if(ptrs.size===1){const[a]=[...ptrs.values()];drag={x:a.x,y:a.y,vx:V.x,vy:V.y}}else if(!ptrs.size)drag=null};
box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);box.addEventListener('pointerleave',up);
box.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true);
box.addEventListener('wheel',e=>{e.preventDefault();lastTouch=Date.now();holdCam();cancelAnimationFrame(camRaf);const r=box.getBoundingClientRect();
  if(e.ctrlKey||e.metaKey||Math.abs(e.deltaY)>Math.abs(e.deltaX)*2&&!e.shiftKey&&e.deltaMode===0&&Math.abs(e.deltaY)>=50)zoomAt(zoom*(e.deltaY<0?1.15:1/1.15),e.clientX-r.left,e.clientY-r.top);
  else{V.x+=e.deltaX/(base*zoom);V.y+=e.deltaY/(base*zoom);queue()}},{passive:false});
function camTo(ids,opt={}){if(frontDice.active()&&!opt.front)return;if(!st||!ids?.length||ids.some(i=>!MAP?.[i]))return;if(!opt.force&&Date.now()-lastTouch<2500)return;
  const RP=ids.map(i=>rotp(MAP[i].c[0],MAP[i].c[1])),xs=RP.map(q=>q[0]),ys=RP.map(q=>q[1]);let cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  const bw=box.clientWidth,bh=box.clientHeight*(opt.sheet?.5:1);
  const span=Math.max(Math.max(...xs)-Math.min(...xs)+120,(Math.max(...ys)-Math.min(...ys)+120)*bw/Math.max(1,bh));
  let z1=Math.min(6,Math.max(1,Math.min(bw/span/base,(opt.z||.95)/base)));if(opt.cap)z1=Math.min(opt.cap,z1);if(opt.far){const b=BB();z1=1;cx=b.x0+b.w/2;cy=b.y0+b.h/2}
  if(opt.front){
    const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys);
    z1=Math.min(36,Math.max(.35,Math.min((bw-92)/Math.max(1,dx),(opt.front-110)/Math.max(1,dy),Math.min(bw,opt.front)*.61/Math.max(1,Math.hypot(dx,dy)))/base));
  }
  const fy=opt.front?opt.front*.48/box.clientHeight:opt.sheet?.3:.5,z0=zoom,x0=V.x+vw()/2,y0=V.y+vh()*fy;cancelAnimationFrame(camRaf);
  const dur=(matchMedia('(prefers-reduced-motion: reduce)').matches||st?.fast||opt.instant)?0:opt.front?285:420,t0=performance.now();
  const game=st;
  const step=now=>{if(st!==game)return;const t=dur?Math.max(0,Math.min(1,(now-t0)/dur)):1,e=t<.5?2*t*t:1-(-2*t+2)**2/2;zoom=z0+(z1-z0)*e;
    const px=x0+(cx-x0)*e,py=y0+(cy-y0)*e;V.x=px-vw()/2;V.y=py-vh()*fy;applyV();if(t<1)camRaf=requestAnimationFrame(step)};if(opt.instant&&opt.sheet)step(t0);else camRaf=requestAnimationFrame(step)}
function focusOn(i){camTo([i],{force:true})}

// hot reload / açılış
function checkSave(){refreshMenu()}
window.claude?.hot?.snapshot?.(()=>st?{st}:{});
const start=d=>{drawSetup();checkSave();if(d&&d.st){st=d.st;$('setup').style.display='none';token++;fit(true);render();if(!st.ready)showPass();else if(P().ai)runAI()}};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
window.__hz={render:()=>render(),medalPop:q=>medalPop(q),get NET(){return NET},get st(){return st},get ADJA(){return ADJA},get REG(){return REG},newGame,setN:n=>{setupN=n},setP:(i,ai)=>{setupP[i].ai=ai}};

