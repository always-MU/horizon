// ---------- Görünümler ----------
const VIEWS=['vMenu','vHost','vJoin','vLobby','vLocal','vSaves'];
function showView(v){VIEWS.forEach(x=>$(x).hidden=x!==v);$('setup').dataset.v=v;$('setup').scrollTop=0;if(v==='vMenu')refreshMenu()}
$('mLocal').onclick=()=>showView('vLocal');
document.querySelectorAll('#setup .back').forEach(b=>b.onclick=()=>showView('vMenu'));
// ---------- Online oda ----------
let DB=null,roomUnsub=null,plUnsub=null,room=null,lastSeq=0,writing=Promise.resolve(),pushT=null,shownWin=false,lastLog='';
try{NET.id=localStorage.getItem('horizon-id')}catch(e){}
if(!NET.id){NET.id='p'+Math.random().toString(36).slice(2,12);try{localStorage.setItem('horizon-id',NET.id)}catch(e){}}
let myName='';try{myName=localStorage.getItem('horizon-name')||''}catch(e){}
const netNote=s=>$('netNote').textContent=s;
netNote('🔌 Online bağlantı hazırlanıyor…');
const WEB=!!window.HZFBP;let FB=null;
(async()=>{if(WEB){try{FB=await window.HZFBP;DB=FB.db}catch(e){DB=null}}else{try{DB=window.claude?.use?await window.claude.use('db'):null}catch(e){DB=null}}
  if(WEB&&DB&&FB.rtdb){netNote('🟢 Online hazır. Oda kur ya da arkadaşının kodunu girip katıl.');refreshMenu();return}
  if(WEB&&DB){FB.onAuth(u=>{window.__hzSigned=!!u;if(u){NET.id=u.uid;if(!myName)myName=(u.displayName||'Komutan').split(' ')[0].slice(0,14);netNote('🟢 '+(u.displayName||'Google hesabı')+' ile girildi. Online oda kurabilir ya da kodla katılabilirsin.');if(splashState===2&&$('login').classList.contains('show'))$('bGuest').click()}else netNote('🔒 Online oynamak için Google ile giriş yap.')});return}
  netNote(DB?'🟢 Online hazır. Arkadaşların bu sayfayı kendi hesaplarıyla açıp kodla katılabilir.':'🔴 Online oyun bu görünümde kullanılamıyor (giriş yapılmamış ya da sayfa paylaşılmamış). Tek telefonda oynayabilirsin.');
  refreshMenu();
})();
const needDB=()=>{if(WEB&&DB&&!FB.signedIn){toast('🔒 Online için önce Google ile giriş yap',2600);$('setup').style.display='block';$('login').style.display='';$('login').classList.add('show');return false}
  if(!DB){toast('🔴 Online bağlantı yok. Bu sayfaya claude.ai hesabınla girip tekrar dene.',3000);return false}return true};

// oda kurma ekranı
let hN=4,hDiff='normal',hMode='full',hMap='tr',hDeal='draft';const hKind=['host','friend','bot','bot','bot','bot'],hCol=[0,1,2,3,4,5];
function drawHost(){
  showArena('h',hMap,hN);
  $('hN').innerHTML=[2,3,4,5,6].map(n=>`<button data-n="${n}" ${plFit(hMap,n)!==n?'disabled':''} class="${n===hN?'on':''}">${n}</button>`).join('');
  $('hSlots').innerHTML=Array.from({length:hN},(_,i)=>i===0?
    `<div class="slot" style="${playerTint(hCol[i])}"><button class="sw" data-hc="0" style="background:${COLORS[hCol[0]][0]}" aria-label="Rengi değiştir">${crest(COLORS[hCol[0]][0])}</button><input id="hName" maxlength="14" placeholder="Adın" value="${esc(myName)}" aria-label="Adın" style="font:inherit;font-size:16px;color:var(--ink);background:#0b0e08;border:1px solid var(--line);border-radius:10px;padding:9px 10px;min-height:44px"><span>👑 Sen</span></div>`:
    `<div class="slot" style="${playerTint(hCol[i])}"><button class="sw" data-hc="${i}" style="background:${COLORS[hCol[i]][0]}" aria-label="Rengi değiştir">${crest(COLORS[hCol[i]][0])}</button><span>Oyuncu ${i+1}</span><button class="tg" data-k="${i}">${hKind[i]==='friend'?'👤 Arkadaş':'🤖 Bot'}</button></div>`).join('');
}
$('hN').onclick=e=>{const n=+e.target.dataset.n;if(n&&plFit(hMap,n)!==n){toast(`👥 ${MAPS[hMap].ad} ${plTxt(MAPS[hMap])} bir harita. Başka harita seç.`,2200);return}if(n){keepName();hN=n;hGrid&&hGrid.setN(n);const used=[];for(let i=0;i<n;i++){if(used.includes(hCol[i]))hCol[i]=nextColor(hCol[i],used);used.push(hCol[i])}drawHost()}};
$('hSlots').onclick=e=>{const hc=e.target.dataset.hc;if(hc!==undefined){keepName();hCol[hc]=nextColor(hCol[hc],hCol.slice(0,hN).filter((_,j)=>j!=hc));drawHost();return}
  const k=e.target.dataset.k;if(k){keepName();hKind[k]=hKind[k]==='friend'?'bot':'friend';drawHost()}};
segPick('hDiff',v=>hDiff=v);segPick('hMode',v=>hMode=v);segPick('hDeal',v=>hDeal=v);const hGrid=mapGrid('hMap','tr',v=>{hMap=v;keepName();const n=plFit(v,hN);if(n!==hN){hN=n;const used=[];for(let i=0;i<n;i++){if(used.includes(hCol[i]))hCol[i]=nextColor(hCol[i],used);used.push(hCol[i])}}drawHost()},()=>hN);
function keepName(){const v=$('hName')?.value.trim();if(v!=null)myName=v}
$('mOnline').onclick=()=>{if(!needDB())return;drawHost();showView('vHost')};
$('mJoin').onclick=()=>{if(!needDB())return;$('jName').value=myName;showView('vJoin')};
const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
$('hCreate').onclick=async()=>{keepName();if(!myName)return toast('Önce adını yaz ✍');
  try{localStorage.setItem('horizon-name',myName)}catch(e){}
  $('hCreate').disabled=true;
  try{let code;for(let k=0;k<5;k++){code=Array.from({length:5},()=>ALPH[rnd(ALPH.length)]).join('');const sn=await DB.doc('rooms/'+code).get();if(!sn.exists)break}
    const bots=DEFNAMES.slice(1);let bi=0;
    const slots=Array.from({length:hN},(_,i)=>i===0?{k:'host',id:NET.id,name:myName,c:hCol[0],av:PROF.av||null,gid:myGid()}:hKind[i]==='friend'?{k:'friend',id:null,name:'',c:hCol[i]}:{k:'bot',id:null,name:bots[bi++],c:hCol[i]});
    await DB.doc('rooms/'+code).set({v:1,host:NET.id,map:arenaId(hMap,hN),deal:MAPS[hMap].caps?'fixed':hDeal,n:hN,diff:hDiff,mode:hMode,status:'lobby',slots,seq:0,g:null,t:Date.now()});
    enterRoom(code);
  }catch(e){toast('Oda kurulamadı: '+(e.code||e.message||e),3000)}
  $('hCreate').disabled=false};
$('jGo').onclick=async()=>{const code=$('jCode').value.trim().toUpperCase(),name=$('jName').value.trim();
  if(code.length<5)return toast('5 haneli oda kodunu yaz');if(!name)return toast('Adını yaz ✍');
  myName=name;try{localStorage.setItem('horizon-name',name)}catch(e){}
  $('jGo').disabled=true;
  try{const sn=await DB.doc('rooms/'+code).get();
    if(!sn.exists){toast('❌ Böyle bir oda yok. Kodu kontrol et.',2500)}
    else{const r=sn.data();
      if(!r.slots.some(x=>x.id===NET.id)){
        if(r.status!=='lobby')toast('⛔ Bu odada oyun başlamış.',2500);
        else{await DB.doc(`rooms/${code}/players/${NET.id}`).set({name,av:PROF.av||null,gid:myGid(),t:Date.now()});enterRoom(code)}
      }else enterRoom(code)}
  }catch(e){toast('Katılamadın: '+(e.code||e.message||e),3000)}
  $('jGo').disabled=false};

function fixSt(){st.placed=st.placed||[];st.log=st.log||[];st.caps=st.caps||[];if(!Array.isArray(st.players))st.players=Object.values(st.players);
  ['owner','armies','caps','placed','log'].forEach(k=>{if(st[k]&&!Array.isArray(st[k])){const o=st[k],a=[];for(const i in o)a[+i]=o[i];st[k]=a}});
  st.players.forEach(p=>{p.loot=p.loot||0;p.alive=!!p.alive})}
function enterRoom(code){
  leaveSubs();NET.code=code;lastSeq=0;shownWin=false;lastLog='';
  try{localStorage.setItem('horizon-room',code)}catch(e){}
  chatOn(code);
  $('lCode').textContent=code;showView('vLobby');$('lSlots').innerHTML='<div class="diffnote">Bağlanıyor…</div>';
  const lt=setTimeout(()=>{if(!room)$('lSlots').innerHTML='<div class="diffnote">Odaya ulaşılamıyor, bağlantını kontrol et.</div>'},10000);
  roomUnsub=DB.doc('rooms/'+code).onSnapshot(sn=>{clearTimeout(lt);
    if(!sn.exists){if(!sn.metadata.fromCache){toast('Oda kapatıldı.',2500);goMenu()}return}
    room=sn.data();if(room.slots&&!Array.isArray(room.slots))room.slots=Object.values(room.slots);NET.host=room.host===NET.id;onRoom()},
    e=>{clearTimeout(lt);toast('Bağlantı hatası: '+e.code,3000)});
}
function leaveSubs(){clearTimeout(pushT);chatOff();roomUnsub&&roomUnsub();plUnsub&&plUnsub();roomUnsub=plUnsub=null;room=null}
function goMenu(){leaveSubs();NET.on=false;NET.code=null;try{localStorage.removeItem('horizon-room')}catch(e){}
  token++;closeOv();st=null;$('setup').style.display='block';showView('vMenu')}
function netToMenu(){leaveSubs();NET.on=false;NET.code=null;token++;closeOv();st=null;$('setup').style.display='block';showView('vMenu');toast('⚔ Oyun sürüyor. Menüdeki kırmızı şeritten geri dönebilirsin.',2800)}
NET.leave=()=>{const was=NET.code;goMenu();if(was&&room===null){}};
function onRoom(){
  const r=room;
  if(NET.host&&!plUnsub&&r.status==='lobby'){
    plUnsub=DB.collection(`rooms/${NET.code}/players`).onSnapshot(q=>assign(q.docs.map(d=>({id:d.id,...d.data()}))),()=>{})}
  if(r.status==='lobby'){drawLobby();return}
  if(r.status==='playing'&&r.g){
    if(!r.slots.some(x=>x.id===NET.id)){toast('Bu odada yerin yok.',2500);return goMenu()}
    if(r.seq<=lastSeq)return;
    lastSeq=r.seq;seenAt=Date.now();warned=0;const first=!st||!NET.on;
    const prev=first||st.map!==r.g.map?null:st;st=JSON.parse(JSON.stringify(r.g));fixSt();NET.on=true;
    loadMap(st.map||'tr');
    if(prev&&prev.players)st.players.forEach((q,i)=>{const o=prev.players[i];if(o&&!o.dropped&&q.dropped)dropNote(q);if(o&&o.dropped&&!q.dropped)toast(`🎮 ${q.name} geri döndü!`,2500)});
    if(prev&&!st.setup&&prev.cur!==st.cur&&st.players[st.cur]){const q=st.players[st.cur];banner(q.name+(q.ai?' 🤖':''),`${st.turn}. tur`,q.color)}
    if(prev&&prev.owner&&!myTurn()){const ch=[];st.owner.forEach((o,i)=>{if(o!==prev.owner[i]||st.armies[i]!==prev.armies[i])ch.push(i)});if(ch.length&&ch.length<12){camTo(ch);ch.forEach(i=>{if(st.owner[i]!==prev.owner[i]&&prev.owner[i]>=0){fxFloat(i,'🏳','#fff');fxCapture(i,st.players[st.owner[i]].color)}else if(st.armies[i]<prev.armies[i]){fxFloat(i,'−'+(prev.armies[i]-st.armies[i]),'#ff8a73');fxBoom(i,false)}else if(st.armies[i]>prev.armies[i]&&st.owner[i]===prev.owner[i])fxFloat(i,'+'+(st.armies[i]-prev.armies[i]),'#bfe08a')})}}
    if(first){$('setup').style.display='none';closeOv();token++;fit(true)}
    if(st.log[0]&&st.log[0]!==lastLog&&!first&&!myTurn())toast(st.log[0].replace(/^T\d+ · /,''),1800);
    lastLog=st.log[0];
    render();
    if(first){const me=st.players.find(q=>q.uid===NET.id);if(me&&me.gone)toast('⛔ Uzun süre hamle yapmadığın için elendin. İzleyici olarak bakabilirsin.',3500);if(me&&me.dropped&&me.alive)setTimeout(()=>offerBack(),600)}
    if(st.winner!=null&&!shownWin)showWin();
    else if(NET.host&&P().ai&&st.winner==null)runAI();
    else if(first&&myTurn()){const o=owned(st.cur);if(o.length)setTimeout(()=>focusOn(o[0]),60)}
  }
}
let assigning=Promise.resolve();
function assign(list){assigning=assigning.then(async()=>{
  if(!room||room.status!=='lobby')return;
  const slots=room.slots.map(x=>({...x}));let ch=false;
  list.sort((a,b)=>a.t-b.t).forEach(p=>{
    const have=slots.find(x=>x.id===p.id);if(have){if(have.name!==p.name){have.name=String(p.name).slice(0,14);ch=true}if(p.av&&have.av!==p.av&&String(p.av).length<12000){have.av=p.av;ch=true}if(p.gid&&have.gid!==p.gid){have.gid=p.gid;ch=true}
      if(Number.isInteger(p.c)&&p.c>=0&&p.c<COLORS.length&&p.c!==have.c&&!slots.some(y=>y!==have&&y.c===p.c)){have.c=p.c;ch=true}return}
    const free=slots.find(x=>x.k==='friend'&&!x.id);if(free){free.id=p.id;free.name=String(p.name).slice(0,14);if(p.av&&String(p.av).length<12000)free.av=p.av;if(p.gid)free.gid=p.gid;ch=true}});
  if(ch)await DB.doc('rooms/'+NET.code).update({slots}).catch(()=>{})})}
function drawLobby(){
  const r=room;
  const mm=MAPS[r.map]||MAPS.tr;$('lInfo').textContent=`${mm.fl} ${mm.ad} ${mm.caps?'('+mm.P.length+' toprak)':`(${SZN[mm.sz]||"Orta"}, ${mm.P.length})`} · ${r.n} kişi · ${{easy:'Kolay',normal:'Normal',hard:'Zor'}[r.diff]} · ${r.mode==='turbo'?'🚀 Turbo':r.mode==='quick'?'Hızlı':'Tamamı'} · ${mm.caps?'⭐ Sabit başkentler':r.deal==='random'?'🎲 Rastgele':'⭐ Başkent seçimi'}`;
  $('lSlots').innerHTML=r.slots.map((x,i)=>{const ok=x.k==='bot'||!!x.id,me=x.id===NET.id;
    const label=(x.av?avHTML(x.av,'lav'):'')+(x.k==='bot'?`🤖 ${esc(x.name)} <small style="color:var(--dim)">(bot)</small>`:x.id?`${x.k==='host'?'👑 ':''}${esc(x.name)}${me?' <small style="color:var(--acc)">(sen)</small>':''}`:`<span style="color:var(--dim)">Oyuncu ${i+1} bekleniyor…</span>`);
    const can=me||(NET.host&&x.k==='bot');return `<div class="slot" style="${playerTint(x.c??i)}"><button class="sw" data-lc="${i}" ${can?'':'disabled style="opacity:1;background:'+COLORS[x.c??i][0]+'"'} style="background:${COLORS[x.c??i][0]}" aria-label="Rengi değiştir">${crest(COLORS[x.c??i][0])}</button><span data-sg="${i}">${label}</span><span class="lamp ${x.k==='bot'?'bot':ok?'on':''}" title="${ok?'Hazır':'Bekleniyor'}"></span></div>`}).join('');
  const waiting=r.slots.filter(x=>x.k==='friend'&&!x.id).length;
  const inRoom=r.slots.some(x=>x.id===NET.id);
  $('lStart').hidden=!NET.host;
  $('lNote').textContent=NET.host?(waiting?`${waiting} arkadaş bekleniyor. Kodu onlara gönder. İstersen beklemeden başlat: gelmeyenlerin yerine bot oynar.`:'Herkes hazır! 🟢'):inRoom?'Komutanın harekâtı başlatması bekleniyor… ⏳':'Oda dolu ya da sıra bekliyor… ⏳';
}
$('lSlots').onclick=async e=>{const sg=e.target.closest('[data-sg]');if(sg&&room){const x=room.slots[+sg.dataset.sg];if(x&&x.k!=='bot'&&x.id)return showPub(x.gid,x.name,x.av);return}const i=e.target.dataset.lc;if(i===undefined||!room)return;const slots=room.slots.map(x=>({...x}));const x=slots[i];
  const nc=nextColor(x.c??+i,slots.filter((_,j)=>j!=i).map((y,j)=>y.c??j));
  if(NET.host){x.c=nc;await DB.doc('rooms/'+NET.code).update({slots}).catch(()=>{})}
  else if(x.id===NET.id){await DB.doc(`rooms/${NET.code}/players/${NET.id}`).update({c:nc}).catch(()=>{});toast('🎨 Renk isteği gönderildi')}};
$('lCopy').onclick=async()=>{try{await navigator.clipboard.writeText(NET.code);toast('📋 Kod kopyalandı')}catch(e){toast('Kodu elle yaz: '+NET.code)}};
$('lLeave').onclick=async()=>{const code=NET.code,host=NET.host;
  if(host&&room&&room.status==='lobby')await DB.doc('rooms/'+code).delete().catch(()=>{});
  else if(room&&room.status==='lobby'){await DB.doc(`rooms/${code}/players/${NET.id}`).delete().catch(()=>{});
    const slots=room.slots.map(x=>x.id===NET.id&&x.k==='friend'?{...x,id:null,name:''}:x);await DB.doc('rooms/'+code).update({slots}).catch(()=>{})}
  goMenu()};
$('lStart').onclick=async()=>{if(!NET.host||!room)return;$('lStart').disabled=true;
  const r=room;let bi=0;const spare=DEFNAMES.slice(1).filter(n=>!r.slots.some(x=>x.name===n));
  const players=r.slots.map(x=>x.k==='friend'&&!x.id?{name:spare[bi++]||'Bot',ai:true,c:x.c}:{name:x.name,ai:x.k==='bot',uid:x.id||null,c:x.c,av:x.av||null,gid:x.gid||null});
  NET.on=true;lastSeq=0;plUnsub&&plUnsub();plUnsub=null;
  room={...r,status:'playing'};
  newGame({players,mode:r.mode,diff:r.diff,map:MAPS[r.map]?r.map:'tr',deal:r.deal,online:true});
  $('lStart').disabled=false};
NET.push=()=>{if(!NET.on||!NET.code)return;if(!NET.skipping&&st&&st.miss&&P()&&P().uid===NET.id&&st.miss[st.cur])st.miss[st.cur]=0;seenAt=Date.now();warned=0;clearTimeout(pushT);pushT=setTimeout(()=>{
  if(!st||!NET.on||!NET.code)return;
  const code=NET.code,g=JSON.parse(JSON.stringify(st));if(g.log.length>40)g.log.length=40;delete g.fast;
  const seq=++lastSeq;
  writing=writing.then(()=>DB.doc('rooms/'+code).update({status:'playing',g,seq,t:Date.now()})).catch(e=>toast('Gönderilemedi: '+(e.code||e),2000))},200)};
function dropNote(q){HZA.S.boom();HZA.vib([90,60,90]);info(`<span class="av" style="width:44px;height:44px;font-size:26px;vertical-align:middle">🤖</span> ${esc(q.name)} düştü`,`📴 <b>${esc(q.name)}</b> uzun süredir hamle yapmadı ve oyundan düştü.<br>Yerine <b>bilgisayar</b> geçti, oyun devam ediyor ⚔`,[['Tamam','pri',null]])}
function offerBack(){const i=st.players.findIndex(q=>q.uid===NET.id);if(i<0)return;const q=st.players[i];if(!q.dropped||!q.alive)return;
  info('🤖 Yerine bot oynuyordu','Uzun süre hamle yapmadığın için yerine bilgisayar geçti. Kontrolü geri almak ister misin?',[['🎮 Kontrolü geri al','pri',()=>{
    if(!st||!q.dropped)return;if(st.cur===i)return toast('⏳ Bot şu an hamlesini yapıyor, sırası bitince tekrar dene',2800),setTimeout(offerBack,4000);
    q.ai=false;q.dropped=false;q.av=q.av0||PROF.av||'';delete q.av0;if(st.miss)st.miss[i]=0;log(`🎮 ${q.name} geri döndü ve kontrolü aldı.`);save();render();toast('🎮 Kontrol sende!')}],['İzlemeye devam','',null]])}
function showWin(){shownWin=true;recordResult();endSound();showEnd('','Menüye dön',()=>{try{localStorage.removeItem('horizon-room')}catch(e){}toSetup()})}
// ---------- Düşen oyuncu: 2 dk hamle yoksa tur geçer, 3 kez üst üste = elenir ----------
let seenAt=Date.now(),warned=0;const IDLE=window.__hzIdle||120000;
function autoPlace(p){const o=owned(p);if(!o.length){st.reserve=0;return}const fr=o.filter(i=>enemyAdj(i).length);const L=fr.length?fr:o;let k=0;while(st.reserve>0){st.armies[L[k++%L.length]]++;st.reserve--}}
function skipIdle(){const p=st.cur,q=P();st.miss=st.miss||[];st.miss[p]=(st.miss[p]||0)+1;const m=st.miss[p];
  NET.skipping=true;token++;fxRoute(null);fxArrow(null);
  try{
    if(m>=3){
      q.ai=true;q.dropped=true;q.av0=q.av||'';q.av='🤖';st.miss[p]=0;log(`📴 ${q.name} oyundan düştü, yerine 🤖 bot geçti.`);
      save();render();dropNote(q);if(NET.host)runAI();return}
    log(`⏳ ${q.name} 2 dakika hamle yapmadı, sırası geçildi (${m}/3).`);toast(`⏳ ${q.name} sırası geçildi (${m}/3)`,2400);
    if(st.phase==='capital'||st.phase==='claim')return claim(aiPick(p));
    autoPlace(p);st.sel=null;
    if(st.setup)return endDeploy();
    nextPlayer();
  }finally{NET.skipping=false}}
setInterval(()=>{if(!NET.on||!NET.code||!room||!st||st.winner!=null||document.hidden)return;
  const q=P(),idle=Date.now()-seenAt;if(!q)return;
  const humans=st.players.filter(x=>!x.ai&&x.uid&&x.alive).map(x=>x.uid);
  if(q.ai){if(NET.host)return;const c=[...new Set(humans)].filter(u=>u!==room.host),rk=c.indexOf(NET.id);
    if(rk>=0&&idle>30000+rk*15000){seenAt=Date.now();room.host=NET.id;NET.host=true;DB.doc('rooms/'+NET.code).update({host:NET.id}).catch(()=>{});toast('🤖 Botları artık senin telefonun yönetiyor',2200);runAI()}
    return}
  if(q.uid===NET.id){if(idle>IDLE-30000&&warned<2){warned=2;HZA.vib([120,80,120]);toast('⏳ 30 saniye içinde hamle yap, yoksa sıran geçecek!',3500)}return}
  if(idle>IDLE-60000&&!warned){warned=1;toast(`⏳ ${q.name} 1 dakikadır hamle yapmıyor. 1 dk sonra sırası geçilecek.`,3000)}
  const c=[...new Set([room.host,...humans])].filter(u=>u&&u!==q.uid),rk=c.indexOf(NET.id);
  if(rk>=0&&idle>IDLE+rk*20000){seenAt=Date.now();skipIdle()}},3000);
// ---------- Geri tuşu koruması ----------
function backAsk(){
  if(document.querySelector('.ov.show')&&!$('ovInfo').classList.contains('show')){const o=document.querySelector('.ov.show');if(o.id==='ovMove')$('mCancel').click();else if(o.id==='ovBattle')$('bBack').click();else o.classList.remove('show');return}
  const inGame=st&&$('setup').style.display==='none';
  if(!inGame&&$('setup').style.display!=='none'&&$('vMenu').hidden){if(!$('vLobby').hidden)return $('lLeave').click();return showView('vMenu')}
  const b=[['▶ Devam et','pri',null]];
  if(inGame&&NET.on)b.push(['🏠 Ana menüye dön','',netToMenu]);
  else if(inGame)b.push(['💾 Kaydet','',()=>askSave(true)],['🏠 Ana menüye dön','',localToMenu]);
  b.push(['🚪 Oyundan çık','red',()=>{if(inGame&&!NET.on)save();hzExit()}]);
  info('⚠ Ne yapmak istiyorsun?',inGame?(NET.on?'Çıksan da oyun sürer, menüden geri dönebilirsin. 2 dk hamle yapmazsan sıran geçer ⏳':'Oyunun otomatik kaydedildi 💾 Menüdeki <b>Devam et</b> ile dönebilirsin.'):'Oyundan çıkmak mı istiyorsun?',b);
}
// Android Chrome, dokunuş olmadan eklenen geçmiş kayıtlarını geri tuşunda atlayabiliyor: korumayı her dokunuşta tazele
let DEEP=(new URLSearchParams(location.search).get('oda')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);try{if(DEEP)sessionStorage.setItem('hz-oda',DEEP);else DEEP=sessionStorage.getItem('hz-oda')||''}catch(e){}const HB=location.pathname;let hGest=false;
const hDepth=()=>(history.state&&history.state.hz)||0;
const hPush=()=>{try{history.pushState({hz:hDepth()+1},'',HB+'#oyun')}catch(e){}};
function hzExit(){const n=hDepth();try{window.close()}catch(e){}try{history.go(-(n+1))}catch(e){}}
try{history.replaceState(null,'',HB+'#ana');hPush();
  addEventListener('pointerdown',()=>{if(!hGest){hGest=true;hPush()}},true);
  addEventListener('popstate',()=>{hGest=false;hPush();
    if($('ovInfo').classList.contains('show')&&$('iTitle').textContent.startsWith('⚠ Ne yapmak')){$('ovInfo').classList.remove('show');return}
    backAsk()});}catch(e){}
