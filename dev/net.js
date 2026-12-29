// ---------- Görünümler ----------
const VIEWS=['vMenu','vHost','vJoin','vLobby','vLocal','vSaves'];
function showView(v){VIEWS.forEach(x=>$(x).hidden=x!==v);$('setup').dataset.v=v;$('setup').scrollTop=0;if(v==='vMenu')refreshMenu()}
$('mLocal').onclick=()=>{segGrid.build();drawSetup();showView('vLocal')};
document.querySelectorAll('#setup .back').forEach(b=>b.onclick=()=>showView('vMenu'));
// ---------- Online oda ----------
let DB=null,roomUnsub=null,plUnsub=null,room=null,lastSeq=0,pushT=null,shownWin=false,lastLog='';
try{NET.id=vault.getItem('horizon-id')}catch(e){}
if(!NET.id){NET.id='p'+Math.random().toString(36).slice(2,12);try{vault.setItem('horizon-id',NET.id)}catch(e){}}
const guestSeat=NET.id;
async function onlineSeat(){
 const epoch=accountEpoch;
 const auth=await window.HZAUTHP;
 if(!auth)throw Error('Çevrim içi giriş yüklenemedi. İnternetini kontrol et.');
 const uid=await auth.online();
 if(epoch!==accountEpoch||!uid||uid!==auth.session?.uid||accountId&&uid!==accountId)throw Error('Oturum değişti, tekrar dene.');
 NET.id=uid;
}
let myName='';try{myName=vault.getItem('horizon-name')||''}catch(e){}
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
// Süre ayarı olmayan eski odalarda iki dakikalık kural korunur.
function idleMinutes(r){return [0,2,5,10].includes(r?.idleMinutes)?r.idleMinutes:2}
function idleLabel(r){const m=idleMinutes(r);return m?m+' dk':'Süresiz'}
function chooseIdle(value){
  const minutes=Number(value);
  if(![0,2,5,10].includes(minutes))return;
  hIdle=minutes;
  for(const b of $('hIdle').children){
    const selected=Number(b.dataset.v)===minutes;
    b.classList.toggle('on',selected);
    b.setAttribute('aria-pressed',String(selected));
  }
  $('hIdleHint').textContent=minutes
    ?minutes+' dakika hamle yapmazsan sıran geçer. Üst üste üç kez süre dolarsa yerine bot geçer.'
    :'Sohbet ederken sıran sende kalır. Süre uyarısı veya otomatik sıra geçişi yok.';
}
let hIdle=0;
segPick('hIdle',chooseIdle);
let hN=4,hDiff='normal',hMode='full',hMap='tr',hDeal='draft';const hKind=['host','friend','bot','bot','bot','bot'],hCol=[0,1,2,3,4,5];
function drawHost(){
  showArena('h',hMap,hN);
  $('hN').innerHTML=[2,3,4,5,6].map(n=>`<button data-n="${n}" ${plFit(hMap,n)!==n?'disabled':''} class="${n===hN?'on':''}">${n}</button>`).join('');
  $('hSlots').innerHTML=Array.from({length:hN},(_,i)=>i===0?
    `<div class="slot" style="${playerTint(hCol[i])}"><button class="sw" data-hc="0" style="background:${COLORS[hCol[0]][0]}" aria-label="Rengi değiştir">${crest(COLORS[hCol[0]][0])}</button><input id="hName" maxlength="14" placeholder="Adın" value="${esc(myName)}" aria-label="Adın" style="font:inherit;font-size:16px;color:var(--ink);background:#0b0e08;border:1px solid var(--line);border-radius:10px;padding:9px 10px;min-height:44px"><span>👑 Sen</span></div>`:
    `<div class="slot" style="${playerTint(hCol[i])}"><button class="sw" data-hc="${i}" style="background:${COLORS[hCol[i]][0]}" aria-label="Rengi değiştir">${crest(COLORS[hCol[i]][0])}</button><span>Oyuncu ${i+1}</span><button class="tg" data-k="${i}">${hKind[i]==='friend'?'👤 Arkadaş':'🤖 Bot'}</button></div>`).join('');
}
$('hN').onclick=e=>{const n=+e.target.dataset.n;if(n&&plFit(hMap,n)!==n){toast(`👥 ${MAPS[hMap].ad} ${plTxt(MAPS[hMap])} bir harita. Başka harita seç.`,2200);return}if(n){keepName();hN=n;hGrid&&hGrid.setN(n);const used=[];for(let i=0;i<n;i++){if(used.includes(hCol[i]))hCol[i]=nextColor(hCol[i],used);used.push(hCol[i])}drawHost()}};
$('hSlots').onclick=e=>{const hc=e.target.closest('[data-hc]')?.dataset.hc;if(hc!==undefined){keepName();const i=+hc,ad=j=>j?'Oyuncu '+(j+1):'Sen';
    return pickColor({who:ad(i),cur:()=>hCol[i],list:()=>hCol.slice(0,hN).map((c,j)=>({c,ad:ad(j)})).filter((_,j)=>j!==i),
      set:c=>{const j=hCol.slice(0,hN).indexOf(c);if(j>=0)hCol[j]=hCol[i];hCol[i]=c;drawHost()}})}
  const k=e.target.dataset.k;if(k){keepName();hKind[k]=hKind[k]==='friend'?'bot':'friend';drawHost()}};
segPick('hDiff',v=>hDiff=v);segPick('hMode',v=>hMode=v);segPick('hDeal',v=>hDeal=v);const hGrid=mapGrid('hMap','tr',v=>{hMap=v;keepName();const n=plFit(v,hN);if(n!==hN){hN=n;const used=[];for(let i=0;i<n;i++){if(used.includes(hCol[i]))hCol[i]=nextColor(hCol[i],used);used.push(hCol[i])}}drawHost()},()=>hN);
function keepName(){const v=$('hName')?.value.trim();if(v!=null)myName=v}
$('mOnline').onclick=()=>{if(!needDB())return;chooseIdle(0);hGrid.build();drawHost();showView('vHost')};
$('mJoin').onclick=()=>{if(!needDB())return;$('jName').value=myName;showView('vJoin')};
const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
$('hCreate').onclick=async()=>{keepName();if(!myName)return toast('Önce adını yaz ✍');
  try{vault.setItem('horizon-name',myName)}catch(e){}
  $('hCreate').disabled=true;
  try{await onlineSeat();let code;for(let k=0;k<5;k++){code=Array.from(crypto.getRandomValues(new Uint32Array(5)),v=>ALPH[v%ALPH.length]).join('');try{const sn=await DB.doc('rooms/'+code).get();if(!sn.exists)break}catch(e){if(e.code!=='invalid_argument')throw e}code=null}if(!code)throw Error('Yeni kod alınamadı')
    const bots=DEFNAMES.slice(1);let bi=0;
    const slots=Array.from({length:hN},(_,i)=>i===0?{k:'host',id:NET.id,name:myName,c:hCol[0],av:PROF.av||null,gid:myGid(),civ:myCiv()}:hKind[i]==='friend'?{k:'friend',id:null,name:'',c:hCol[i]}:{k:'bot',id:null,name:bots[bi++],c:hCol[i]});
    fillCivs(slots,x=>x.k==='bot');
    await DB.doc('rooms/'+code).set({v:2,createdAt:Date.now(),host:NET.id,map:arenaId(hMap,hN),deal:MAPS[hMap].caps?'fixed':hDeal,n:hN,diff:hDiff,mode:hMode,idleMinutes:hIdle,status:'lobby',slots,seq:0,g:null,t:Date.now()});
    enterRoom(code);
  }catch(e){toast('Oda kurulamadı: '+(e.code||e.message||e),3000)}
  $('hCreate').disabled=false};
$('jGo').onclick=async()=>{const code=$('jCode').value.trim().toUpperCase(),name=$('jName').value.trim();
  if(code.length<5)return toast('5 haneli oda kodunu yaz');if(!name)return toast('Adını yaz ✍');
  myName=name;try{vault.setItem('horizon-name',name)}catch(e){}
  $('jGo').disabled=true;
  try{await onlineSeat();const sn=await DB.doc('rooms/'+code).get();
    if(!sn.exists){toast('❌ Böyle bir oda yok. Kodu kontrol et.',2500)}
    else{const r=cleanRoom(sn.data());
      if(!r.slots.some(x=>x.id===NET.id)){
        if(r.status!=='lobby')toast('⛔ Bu odada oyun başlamış.',2500);
        else{await DB.doc(`rooms/${code}/players/${NET.id}`).set({name,av:PROF.av||null,gid:myGid(),civ:myCiv(),rdy:false,t:Date.now()});enterRoom(code)}
      }else enterRoom(code)}
  }catch(e){toast(e.code==='invalid_argument'?'Oda kapalı veya bu hesap oyunda yer almıyor.':'Katılamadın: '+(e.code||e.message||e),3000)}
  $('jGo').disabled=false};

// Oda verisi başka telefonlardan gelir: sayılar sayı, renkler bilinen renk olmalı
function toInt(v){return v==null?v:Number.isFinite(+v)?Math.trunc(+v):0}
function cleanRoom(r){if(!r||typeof r!=='object')return r;if(r.slots&&!Array.isArray(r.slots))r.slots=Object.values(r.slots);
  if(Array.isArray(r.slots))r.slots=r.slots.filter(Boolean).map((x,i)=>({...x,name:String(x.name??'').slice(0,14),c:COLORS[toInt(x.c)]?toInt(x.c):i%COLORS.length,civ:civOf(x.civ)?x.civ:null}));else r.slots=[];
  r.n=toInt(r.n);r.seq=toInt(r.seq)||0;return r}
function cleanSt(){const n=st.players.length;
  st.owner=st.owner.map(o=>{o=toInt(o);return o>=0&&o<n?o:-1});st.armies=st.armies.map(a=>Math.max(0,toInt(a)||0));st.caps=st.caps.map(c=>toInt(c)??-1);st.placed=st.placed.map(toInt);
  ['cur','turn','reserve','total','sel','pre','winner','t0'].forEach(k=>{if(st[k]!=null)st[k]=toInt(st[k])});if(!st.players[st.cur])st.cur=0;
  st.log=st.log.map(String);
  st.players.forEach((p,i)=>{p.name=String(p.name??'').slice(0,20);fixColor(p,i);if(!civOf(p.civ))delete p.civ;p.loot=toInt(p.loot)||0;if(p.out!=null)p.out=toInt(p.out);
    if(p.sx){const x={};['cq','lt','k','d'].forEach(k=>x[k]=toInt(p.sx[k])||0);p.sx=x}});
  if(st.hist)st.hist=Object.values(st.hist).filter(h=>h&&h.p).map(h=>({t:toInt(h.t),p:Object.values(h.p).map(v=>[toInt(v&&v[0])||0,toInt(v&&v[1])||0])}))}
function fixSt(){st.placed=st.placed||[];st.log=st.log||[];st.caps=st.caps||[];if(!Array.isArray(st.players))st.players=Object.values(st.players);
  ['owner','armies','caps','placed','log'].forEach(k=>{if(st[k]&&!Array.isArray(st[k])){const o=st[k],a=[];for(const i in o)a[+i]=o[i];st[k]=a}});
  st.players.forEach(p=>{p.loot=p.loot||0;p.alive=!!p.alive});cleanSt();healSt()}
function enterRoom(code){
  leaveSubs();hostSeen=Date.now();NET.code=code;lastSeq=0;lastWid=null;shownWin=false;lastLog='';mine=null;seated=false;starting=false;
  try{vault.setItem('horizon-v2-room',code)}catch(e){}

  $('lCode').textContent=code;showView('vLobby');$('lSlots').innerHTML='<div class="diffnote">Bağlanıyor…</div>';
  const lt=setTimeout(()=>{if(NET.code===code&&!room)$('lSlots').innerHTML='<div class="diffnote">Odaya ulaşılamıyor, bağlantını kontrol et.</div>'},10000);
  roomUnsub=DB.doc('rooms/'+code).onSnapshot(sn=>{clearTimeout(lt);
    if(NET.code!==code)return;if(!sn.exists){if(!sn.metadata.fromCache){toast('Oda kapatıldı.',2500);goMenu()}return}
    room=cleanRoom(sn.data());NET.host=room.host===NET.id;
    if(room.status==='closed'){toast('Oda kapatıldı.');goMenu();return}
    if(chCode!==code&&room.slots.some(x=>x.id===NET.id))chatOn(code);
    if(!NET.on&&room.slots.some(x=>x.id===NET.id)&&restoreWrite(room))return;
    onRoom()},
    e=>{clearTimeout(lt);if(NET.code===code){const out=seated==='out';goMenu();toast(out?NOSEAT:'Odaya erişilemiyor. Kodu ve oyuncu hesabını kontrol et.',3200)}});
}
function leaveSubs(){stopWatch();flushPush();chatOff();roomUnsub&&roomUnsub();plUnsub&&plUnsub();roomUnsub=plUnsub=null;room=null}
function goMenu(){leaveSubs();NET.on=false;NET.code=null;try{vault.removeItem('horizon-v2-room')}catch(e){}
  token++;closeOv();st=null;$('setup').style.display='block';showView('vMenu')}
function netToMenu(){leaveSubs();NET.on=false;NET.code=null;token++;autoOff();closeOv();st=null;$('setup').style.display='block';showView('vMenu');toast('⚔ Oyun sürüyor. Menüdeki kırmızı şeritten geri dönebilirsin.',2800)}
NET.leave=()=>goMenu();
// Oyundan temelli çıkış. Sıra bendeyse botu ben geçiririm; değilse haber bırakırım, hamleyi yapan telefon işler.
function toBot(q){q.ai=true;q.dropped=true;q.left=true;q.av0=q.av||'';q.av='🤖';log(`🚪 ${q.name} oyundan ayrıldı, yerine 🤖 bot geçti.`)}
function netQuit(){const code=NET.code,me=NET.id;
  if(code&&room&&st&&st.winner==null&&st.players.some(q=>q.uid===me&&q.alive&&!q.ai)){
    const extra={['left/'+me]:true};
    if(NET.host){const nx=st.players.find(q=>q.uid&&q.uid!==me&&q.alive&&!q.ai&&!(room.left&&room.left[q.uid]));if(nx)extra.host=nx.uid}
    if(P().uid===me){token++;closeOv();toBot(P());st.sel=null;queueWrite(extra)}
    else queueWrite(extra,true);
  }
  toSetup()}
// Ana menüden, odaya girmeden çıkış. Bekleme odasında yer boşalır; oyunda yerine bot geçer, yönetim başka oyuncuya devredilir.
async function quitRoom(code){const me=NET.id,ref=DB.doc('rooms/'+code);let seat=false;
  for(let k=0;k<5;k++){
    const x=await ref.conditional(r=>{seat=false;
      if(!r||r.left?.[me])return null;
      if(r.status==='lobby'){if(r.host===me)return{...r,status:'closed'};seat=true;return null}
      if(r.status!=='playing'||!r.g||r.g.winner!=null)return null;
      const L=Object.values(r.g.players||{}),q=L.find(p=>p.uid===me);if(!q)return null;
      const next={...r,left:{...r.left,[me]:true}},nx=L.find(p=>p.uid&&p.uid!==me&&p.alive&&!p.ai&&!r.left?.[p.uid]);
      if(r.host===me){if(nx)next.host=nx.uid}else if(!q.alive||q.ai)return null;
      return next});
    // tam o anda oyun başladıysa silme reddedilir: başa dönüp oyundan çık
    if(seat)try{return await DB.doc(`rooms/${code}/players/${me}`).delete()}catch(e){if(!fatal(e)||k>3)throw e;continue}
    if(x.ok||!x.data||x.data.left?.[me]||x.data.status==='closed'||x.data.g?.winner!=null)return;
    if(x.data.status==='playing'&&x.data.host!==me){const q=Object.values(x.data.g?.players||{}).find(p=>p.uid===me);if(!q||!q.alive||q.ai)return}
    await sleep(200)}
  throw Error('Oda sürekli değişiyor')}
function applyLeft(){if(!NET.on||!st||st.winner!=null||!room||!room.left)return;const gone=q=>q.uid&&!q.ai&&q.alive&&room.left[q.uid];
  if(!st.players.some(gone))return;if(!(P().ai||gone(P())?NET.host:P().uid===NET.id))return;
  const L=st.players.filter(gone);L.forEach(toBot);save();render();dropNote(L[0]);if(P().ai&&NET.host)runAI()}
// Otomatik sıra atlama yok. Yönetici yoksa bir oyuncu elle devralabilir.
let hostSeen=0,hostPulse=0;
function canRescue(){
 return NET.on&&room&&!NET.host&&st&&st.winner==null&&Date.now()-hostSeen>95000&&
  P().uid===room.host&&st.players.some(q=>q.alive&&q.uid===NET.id&&!q.ai);
}
async function rescue(){
 if(!canRescue())return toast('Oda sahibi geri döndü.');
 const code=NET.code,pulse=room.pulse,base=versionOf(room);
 try{
  const x=await DB.doc('rooms/'+code).conditional(r=>r&&NET.code===code&&canRescue()&&r.host===room.host&&r.pulse===pulse&&sameVersion(versionOf(r),base)?{...r,host:NET.id,pulse:Date.now()}:null);
  if(NET.code===code)toast(x.ok?'Yönetim sende. Menüden bot atayabilirsin.':'Oda güncellendi.');
 }catch{toast('Bağlantını kontrol et.')}
}
setInterval(()=>{
 if(NET.host&&NET.on&&room&&st?.winner==null&&!document.hidden&&navigator.onLine!==false)
   DB.doc('rooms/'+NET.code).update({pulse:Date.now()}).catch(()=>{});
},25000);
function onRoom(){
  const r=room;
  if(!hostSeen||r.pulse!==hostPulse){hostSeen=Date.now();hostPulse=r.pulse}
  if(r.status==='playing'&&r.left&&r.left[NET.id]){toast('🚪 Bu oyundan ayrılmıştın, yerine bot oynuyor.',2800);return goMenu()}
  if(NET.host&&!plUnsub&&!starting&&r.status==='lobby'){
    plUnsub=DB.collection(`rooms/${NET.code}/players`).onSnapshot(q=>assign(q.docs.map(d=>({id:d.id,...d.data()}))),()=>{})}
  if(r.status==='lobby'&&(starting||NET.on&&pend?.code===NET.code))return;
  if(r.status==='lobby'){wasHost=NET.host;drawLobby();return}
  if(r.status==='playing'&&r.g){
    if(!r.slots.some(x=>x.id===NET.id)){const out=seated==='out';goMenu();return toast(out?NOSEAT:'Bu odada yerin yok.',3500)}
    // aynı numarayla başka bir telefon yazdıysa son yazılan geçerlidir; yoksa iki telefon farklı oyun gösterir
    const other=r.seq===lastSeq&&r.wid&&lastWid&&r.wid!==lastWid;
    if(r.seq<=lastSeq&&!other){applyLeft();if(NET.host&&!wasHost&&st&&P().ai&&st.winner==null)runAI();wasHost=NET.host;return}
    wasHost=NET.host;clearTimeout(pushT);pushT=null;
    if(pend?.code===NET.code&&r.wid!==pend.wid){keepWrite(pend,true);pend=null}
    busy=false;token++;
    lastSeq=r.seq;lastWid=r.wid||null;seenAt=Date.now();warned=0;const first=!st||!NET.on;
    const prev=first||st.map!==r.g.map?null:st;st=JSON.parse(JSON.stringify(r.g));fixSt();
    // Eski sürümlü bir telefon renkleri bozup yazabilir: oyunda renk odadaki yerden okunur
    st.players.forEach((q,i)=>{if(r.slots[i])q.color=COLORS[r.slots[i].c][0]});NET.on=true;
    loadMap(st.map||'tr');
    if(prev&&prev.players)st.players.forEach((q,i)=>{const o=prev.players[i];if(o&&!o.dropped&&q.dropped)dropNote(q);if(o&&o.dropped&&!q.dropped)toast(`🎮 ${q.name} geri döndü!`,2500)});
    if(prev&&!st.setup&&prev.cur!==st.cur&&st.players[st.cur]){const q=st.players[st.cur];banner(q.name+(q.ai?' 🤖':''),`${st.turn}. tur`,q.color)}
    if(prev&&prev.owner&&!myTurn()){const ch=[];st.owner.forEach((o,i)=>{if(o!==prev.owner[i]||st.armies[i]!==prev.armies[i])ch.push(i)});if(ch.length&&ch.length<12){watchCam(ch);ch.forEach(i=>{if(st.owner[i]!==prev.owner[i]&&prev.owner[i]>=0){fxFloat(i,'🏳','#fff');fxCapture(i,st.players[st.owner[i]].color);fxFlag(i,st.players[st.owner[i]].civ)}else if(st.owner[i]!==prev.owner[i]&&!st.setup)fxFlag(i,st.players[st.owner[i]]?.civ);else if(st.armies[i]<prev.armies[i]){fxFloat(i,'−'+(prev.armies[i]-st.armies[i]),'#ff8a73');fxBoom(i,false)}else if(st.armies[i]>prev.armies[i]&&st.owner[i]===prev.owner[i])fxFloat(i,'+'+(st.armies[i]-prev.armies[i]),'#bfe08a')})}}
    if(first){$('setup').style.display='none';closeOv();token++;fit(true)}
    if(st.log[0]&&st.log[0]!==lastLog&&!first&&!myTurn()&&!(prev&&(st.shotNo||0)>(prev.shotNo||0)))toast(st.log[0].replace(/^T\d+ · /,''),1800);
    lastLog=st.log[0];
    render();
    if(prev)watchRolls(prev);
    if(first){const me=st.players.find(q=>q.uid===NET.id);if(me&&me.gone)toast('⛔ Uzun süre hamle yapmadığın için elendin. İzleyici olarak bakabilirsin.',3500);if(me&&me.dropped&&me.alive)setTimeout(()=>offerBack(),600)}
    if(st.winner!=null&&!shownWin)showWin();
    else if(NET.host&&P().ai&&st.winner==null)runAI();
    else if(first&&myTurn()&&!owedMove()){const o=owned(st.cur);if(o.length)setTimeout(()=>focusOn(o[0]),60)}
    applyLeft();
  }
}
let assigning=Promise.resolve();
function assign(list){assigning=assigning.then(async()=>{
  if(!room||room.status!=='lobby'||starting)return;
  let ch=false;
  const slots=room.slots.map(x=>{
    if(x.k==='friend'&&x.id&&!list.some(p=>p.id===x.id)){ch=true;return {k:'friend',c:x.c,name:''}}
    return {...x}
  });
  list.sort((a,b)=>a.t-b.t).forEach(p=>{
    const have=slots.find(x=>x.id===p.id);if(have){if(have.name!==p.name){have.name=String(p.name).slice(0,14);ch=true}if(p.av&&have.av!==p.av&&String(p.av).length<12000){have.av=p.av;ch=true}if(p.gid&&have.gid!==p.gid){have.gid=p.gid;ch=true}
      // Her renk isteği bir kez işlenir: reddedilen istek, renk sonradan boşalınca kendiliğinden uygulanmasın
      const ask=COLORS[p.c]&&Number.isInteger(p.c)?p.c+'/'+(toInt(p.ct)||0):null;
      if(ask&&have.ask!==ask){have.ask=ask;takeColor(slots,have,p.c);ch=true}
      if(seatChoice(have,p))ch=true;return}
    const free=slots.find(x=>x.k==='friend'&&!x.id);if(free){free.id=p.id;free.name=String(p.name).slice(0,14);if(p.av&&String(p.av).length<12000)free.av=p.av;if(p.gid)free.gid=p.gid;seatChoice(free,p);ch=true}});
  if(ch)await putSlots(slots).catch(()=>{})})}
// Odada bot ve boş yerle renk değişilir, başka bir oyuncunun rengi alınamaz
function takeColor(slots,x,c){if(slots.some(y=>y!==x&&y.id&&y.c===c))return;swapColor(slots,x,c)}
const seatName=(y,i)=>y.id||y.k==='bot'?y.name:'Oyuncu '+(i+1);
function lobbyPal(i){const id=room.slots[i].id,x=()=>room?.slots[i];return{who:seatName(room.slots[i],i),cur:()=>x()?.c,
  list:()=>(room?.slots||[]).map((y,j)=>({c:y.c,ad:seatName(y,j),kilit:!!y.id})).filter((_,j)=>j!==i),
  set:c=>{if(!room||room.status!=='lobby')return;
    if(NET.host)editSlots(L=>{if(L[i]&&(L[i].id||null)===(id||null)&&(id||L[i].k==='bot'))takeColor(L,L[i],c)});
    else{sendMine({c,ct:Date.now()});toast('🎨 Renk isteği gönderildi')}}}}
// Oyuncunun kendi kaydındaki medeniyet ve hazır bilgisini odadaki yerine işler
function seatChoice(x,p){const civ=civOf(p.civ)?p.civ:null,rdy=p.rdy===true;if((x.civ||null)===civ&&!!x.rdy===rdy)return false;x.civ=civ;x.rdy=rdy;return true}
async function putSlots(slots){const code=NET.code;fillCivs(slots,x=>x.k==='bot');await DB.doc('rooms/'+code).update({slots});if(NET.code===code&&room)room={...room,slots}}
// Oda sahibinin değişiklikleri sıraya girer, aynı anda gelen oyuncu bilgisini ezmez
function editSlots(change){assigning=assigning.then(async()=>{if(!NET.host||!room||room.status!=='lobby'||starting)return;
  const slots=room.slots.map(x=>({...x}));change(slots);await putSlots(slots);drawLobby()}).catch(()=>toast('Kaydedilemedi. Bağlantını kontrol et.'))}
// mine: kendi seçimim. seated: bu odada yerim oldu mu ('out' = hazır olmadığım için bot geçti)
let mine=null,seated=false,starting=false;
const NOSEAT='⏳ Hazır olmadığın için oyun sensiz başladı, yerine bot geçti.';
const isReady=x=>x.k==='bot'||x.k==='host'||!!x.id&&x.rdy===true;
async function sendMine(change){const old=mine,code=NET.code;mine={...mine,...change};drawLobby();
  try{await DB.doc(`rooms/${code}/players/${NET.id}`).update(change)}catch(e){if(NET.code===code&&room){mine=old;drawLobby();toast('Kaydedilemedi. Bağlantını kontrol et.')}}}
function chooseMine(then){const me=room?.slots.find(x=>x.id===NET.id);if(!me)return;const pal=lobbyPal(room.slots.indexOf(me));
  pickCiv(NET.host?me.civ:mine?.civ,id=>{if(!room||room.status!=='lobby')return;try{vault.setItem('horizon-civ',id)}catch(e){}
    if(NET.host)editSlots(L=>{const x=L.find(y=>y.id===NET.id);if(x)x.civ=id});else sendMine({civ:id});then&&then()},[],pal)}
function drawLobby(){
  const r=room;if(!r)return;
  const mm=MAPS[r.map]||MAPS.tr;$('lInfo').innerHTML=withTank(esc(`${mm.fl} ${mm.ad} ${mm.caps?'('+mm.P.length+' toprak)':`(${SZN[mm.sz]||"Orta"}, ${mm.P.length})`} · ${r.n} kişi · ${{easy:'Kolay',normal:'Normal',hard:'Zor'}[r.diff]} · ${r.mode==='turbo'?'🚀 Turbo':r.mode==='quick'?'Hızlı':'Tamamı'} · ${mm.caps?'⭐ Sabit başkentler':r.deal==='random'?'🎲 Rastgele':'⭐ Başkent seçimi'} · Hamle süresi: ${idleLabel(r)}`));
  const seat=r.slots.find(x=>x.id===NET.id);
  if(seat){seated=true;if(!NET.host)mine??={civ:seat.civ||null,rdy:!!seat.rdy}}else if(seated)seated='out';
  $('lSlots').innerHTML=r.slots.map((x,i)=>{const ready=isReady(x),me=x.id===NET.id,here=x.k==='bot'||!!x.id;
    const state=x.k==='bot'?'':`<small class="lst">${!x.id?'Bekleniyor':x.k==='host'?'✔ Oda sahibi':ready?'✔ Hazır':'Henüz hazır değil'}</small>`;
    const label=(x.av?avHTML(x.av,'lav'):'')+(x.k==='bot'?`🤖 ${esc(x.name)} <small style="color:var(--dim)">(bot)</small>`:x.id?`${x.k==='host'?'👑 ':''}${esc(x.name)}${me?' <small style="color:var(--acc)">(sen)</small>':''}`:`<span style="color:var(--dim)">Oyuncu ${i+1}</span>`)+state;
    const can=me||(NET.host&&x.k==='bot'),civ=me&&!NET.host?mine?.civ:x.civ;
    return `<div class="slot ${ready&&x.k!=='bot'?'ready':''}" style="${playerTint(x.c??i)}"><button class="sw" data-lc="${i}" ${can?'':'disabled style="opacity:1;background:'+COLORS[x.c??i][0]+'"'} style="background:${COLORS[x.c??i][0]}" aria-label="Rengi değiştir">${crest(COLORS[x.c??i][0])}</button><span data-sg="${i}">${label}</span>${civButton(civ,`data-lv="${i}"`,can)}<span class="lamp ${x.k==='bot'?'bot':ready?'on':here?'wait':''}" title="${ready?'Hazır':'Bekleniyor'}"></span></div>`}).join('');
  if(palette)drawPalette();
  const off=r.slots.filter(x=>!isReady(x)),empty=off.filter(x=>!x.id).length,names=off.filter(x=>x.id).map(x=>x.name);
  $('lStart').hidden=!NET.host;
  const b=$('lReady');b.hidden=NET.host||!seat;b.classList.toggle('on',!!mine?.rdy);b.textContent=mine?.rdy?'✔ Hazırsın (geri al)':'✋ Hazırım';b.setAttribute('aria-pressed',String(!!mine?.rdy));
  $('lNote').textContent=NET.host?(off.length?[names.length?`Hazır olması beklenenler: ${names.join(', ')}.`:'',empty?`${empty} arkadaş henüz katılmadı, kodu gönder.`:''].filter(Boolean).join(' '):'Herkes hazır! 🟢 Harekâtı başlatabilirsin.'):seat?(mine?.rdy?'Hazırsın 🟢 Oda sahibinin başlatması bekleniyor…':'Medeniyetini seç, sonra Hazırım düğmesine bas.'):'Oda dolu ya da sıra bekliyor… ⏳';
}
$('lReady').onclick=()=>{if(!room||!mine)return;
  if(!mine.rdy&&!civOf(mine.civ)){toast('Önce medeniyetini seç 🏳');return chooseMine()}
  sendMine({rdy:!mine.rdy})};
$('lSlots').onclick=async e=>{const sg=e.target.closest('[data-sg]');if(sg&&room){const x=room.slots[+sg.dataset.sg];if(x&&x.k!=='bot'&&x.id)return showPub(x.gid,x.name,x.av);return}
  const v=e.target.closest('[data-lv]')?.dataset.lv;
  if(v!==undefined&&room){const x=room.slots[v];if(x?.id===NET.id)return chooseMine();
    if(NET.host&&x?.k==='bot')pickCiv(x.civ,id=>editSlots(L=>{if(L[v]?.k==='bot')L[v].civ=id}),room.slots.filter(y=>y!==x).map(y=>y.civ),lobbyPal(+v));return}
  const i=e.target.closest('[data-lc]')?.dataset.lc;if(i!==undefined&&room)pickColor(lobbyPal(+i))};
$('lCopy').onclick=async()=>{try{await navigator.clipboard.writeText(NET.code);toast('📋 Kod kopyalandı')}catch(e){toast('Kodu elle yaz: '+NET.code)}};
$('lLeave').onclick=async()=>{const code=NET.code,host=NET.host;
  if(room?.status==='lobby')try{
    if(host)await DB.doc('rooms/'+code).update({status:'closed'});
    else await DB.doc(`rooms/${code}/players/${NET.id}`).delete();
  }catch{return toast('Çıkış kaydedilemedi. Bağlantını kontrol et.')}
  goMenu()};
$('lStart').onclick=()=>{if(!NET.host||!room)return;
  if(!civOf(room.slots.find(x=>x.id===NET.id)?.civ)){toast('Önce medeniyetini seç 🏳');return chooseMine()}
  startRoom([])};
const seatKey=(x,i)=>x.id||'boş'+i;
// Hazır olmayan varsa önce adlarıyla sorar. allowed: oda sahibinin botla başlamayı kabul ettiği yerler
async function startRoom(allowed){
  const code=NET.code;$('lStart').disabled=true;
  try{
    await assigning;
    if(NET.code!==code||!NET.host||room?.status!=='lobby'||starting)return;
    const off=room.slots.map((x,i)=>({x,i})).filter(q=>!isReady(q.x));
    if(off.some(q=>!allowed.includes(seatKey(q.x,q.i)))){
      const here=off.filter(q=>q.x.id).map(q=>`<b>${esc(q.x.name)}</b>`),empty=off.length-here.length;
      const who=[here.length?here.join(', ')+' hazır değil.':'',empty?`${empty} arkadaş henüz katılmadı.`:''].filter(Boolean).join('<br>');
      info('⏳ Herkes hazır değil',`${who}<br><br>Yine de başlansın mı? Evet dersen ${off.length>1?'yerlerine':'yerine'} 🤖 bot oynar.`,[['Hayır, bekle','',null],['✔ Evet, başlat','pri',()=>{if(NET.code===code)startRoom(off.map(q=>seatKey(q.x,q.i)))}]]);
      return}
    starting=true;plUnsub&&plUnsub();plUnsub=null;
    const slots=room.slots.map(x=>({...x}));
    if(off.length){
      const spare=DEFNAMES.slice(1).filter(n=>!slots.some(x=>x.name===n));
      off.forEach(({i},k)=>{slots[i]={k:'bot',id:null,name:spare[k]||'Bot',c:slots[i].c}});
      await putSlots(slots);
      if(NET.code!==code||!room)return;
    }
    const r=room;
    NET.on=true;lastSeq=0;room={...r,status:'playing'};
    newGame({players:slots.map(x=>({name:x.name,ai:x.k==='bot',uid:x.id||null,c:x.c,civ:x.civ,av:x.av||null,gid:x.gid||null})),mode:r.mode,diff:r.diff,map:MAPS[r.map]?r.map:'tr',deal:r.deal,online:true});
  }catch(e){toast('Oyun başlatılamadı. Bağlantını kontrol et.',2800)}
  finally{$('lStart').disabled=false;if(starting){starting=false;if(!NET.on&&NET.code===code&&room)onRoom()}}
}
// ---------- Hamle gönderme: bağlantı koparsa ulaşana kadar yeniden dener ----------
// Her bekleyen kayıt, üzerine kurulduğu sunucu sürümüne bağlıdır.
let pend=null,sending=false,lastWid=null,wasHost=false,wake=null;
const versionOf=r=>[Number(r?.seq)||0,r?.wid||''];
const sameVersion=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function snapG(){const g=JSON.parse(JSON.stringify(st));g.log=g.log.slice(0,40);delete g.fast;return g}
function keepWrite(x,clear=false){
  if(x.epoch!==accountEpoch)return;
  const key='pending/'+x.code;
  try{
    if(!clear)vault.setItem(key,JSON.stringify(x));
    else if(readLocal(key,null)?.wid===x.wid)vault.removeItem(key);
  }catch{if(!clear)toast('Bekleyen hamle cihazda saklanamadı.',2500)}
}
function queueWrite(extra,only){
  const code=NET.code;if(!code)return;
  if(only){sendNote(code,extra);return}
  clearTimeout(pushT);pushT=null;
  const parent=pend?.code===code&&pend.epoch===accountEpoch?pend:null;
  const bases=parent?[parent.bases[0],...parent.bases.slice(1).filter(b=>b[1]===inFlight),[parent.seq,parent.wid]]:[[lastSeq,lastWid||'']];
  const wid=NET.id.slice(-6)+Math.random().toString(36).slice(2,10);
  lastWid=wid;
  pend={code,bases,createdAt:room?.createdAt,epoch:accountEpoch,seq:++lastSeq,wid,body:{status:'playing',g:snapG(),seq:lastSeq,wid,t:Date.now(),...extra}};
  keepWrite(pend);pump();
}
let inFlight=null;
const napNet=ms=>new Promise(r=>{const t=setTimeout(r,ms);wake=()=>{clearTimeout(t);r()}});
addEventListener('online',()=>wake&&wake());
const fatal=e=>e?.code==='invalid_argument';
function mergedRoom(x,r){
  if(!r||!x.bases.some(b=>sameVersion(b,versionOf(r))))return null;
  if(x.createdAt!==r.createdAt||(!r.g&&(r.host!==NET.id||r.status!=='lobby')))return null;
  if(r.g&&r.g.gid!==x.body.g.gid)return null;
  if(r.left?.[NET.id]||r.g?.winner!=null)return null;
  const next={...r};
  for(const [key,val] of Object.entries(x.body)){
    if(key.startsWith('left/'))next.left={...next.left,[key.slice(5)]:val};
    else next[key]=val;
  }
  return next;
}
function restoreWrite(r){
  const x=readLocal('pending/'+NET.code,null);
  if(!x||x.code!==NET.code||!x.body?.g||!Array.isArray(x.bases))return false;
  x.epoch=accountEpoch;
  const next=mergedRoom(x,r);
  if(!next){
    keepWrite(x,true);
    if(r.wid!==x.wid)toast('Oda ilerledi. Güncel oyun açıldı.',2500);
    return false;
  }
  pend=x;room=cleanRoom(next);onRoom();pump();return true;
}
async function pump(){
 if(sending)return;
 sending=true;let fails=0;
 try{
  while(pend){
    const x=pend;inFlight=x.wid;
    if(x.epoch!==accountEpoch){pend=null;continue}
    try{
      const ref=DB.doc('rooms/'+x.code);
      const res=await ref.conditional(r=>pend===x&&accountEpoch===x.epoch?mergedRoom(x,r):null);
      if(pend!==x||accountEpoch!==x.epoch)continue;
      if(!res.ok&&res.data?.wid!==x.wid){
        if(mergedRoom(x,res.data)){await napNet(200);continue}
        pend=null;keepWrite(x,true);
        if(NET.code===x.code){
          if(!res.data){goMenu();toast('Oda kapandı.');continue}
          lastSeq=-1;lastWid=null;room=cleanRoom(res.data);NET.host=room.host===NET.id;onRoom();
          toast('Oyun ilerledi. Diğer hamleleri korumak için güncel durum açıldı.',3500);
        }
        continue;
      }
      pend=null;keepWrite(x,true);
      if(fails)toast('Bağlantı geri geldi. Hamlen kaydedildi.',2000);fails=0;
    }catch(e){
      if(pend!==x)continue;
      if(fatal(e)){pend=null;toast('Hamle kaydedilemedi. Odaya yeniden bağlan.',3500);continue}
      if(!fails)toast('Bağlantı bekleniyor. Hamle tekrar gönderilecek.',3000);
      await napNet(Math.min(8000,1000*2**Math.min(3,fails++)));
    }
  }
 }finally{inFlight=null;sending=false}
}
async function sendNote(code,body){const epoch=accountEpoch;for(let k=0;k<40&&epoch===accountEpoch;k++){try{await DB.doc('rooms/'+code).update(body);return}catch(e){if(fatal(e))return;await sleep(Math.min(8000,1000*2**k))}}}
function flushPush(){if(!pushT)return;clearTimeout(pushT);pushT=null;if(st&&NET.on&&NET.code)queueWrite()}
NET.push=()=>{if(!NET.on||!NET.code)return;if(!NET.skipping&&st&&st.miss&&P()&&P().uid===NET.id&&st.miss[st.cur])st.miss[st.cur]=0;seenAt=Date.now();warned=0;clearTimeout(pushT);pushT=setTimeout(flushPush,200)};
addEventListener('pagehide',flushPush);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopWatch();flushPush()}});
function dropNote(q){HZA.S.boom();HZA.vib([90,60,90]);info(`<span class="av" style="width:44px;height:44px;font-size:26px;vertical-align:middle">🤖</span> ${esc(q.name)} ${q.left?'ayrıldı':'düştü'}`,`${q.left?`🚪 <b>${esc(q.name)}</b> oyundan ayrıldı.`:`📴 <b>${esc(q.name)}</b> uzun süredir hamle yapmadı ve oyundan düştü.`}<br>Yerine <b>bilgisayar</b> geçti, oyun devam ediyor ⚔`,[['Tamam','pri',null]])}
function offerBack(){const q=st&&st.players.find(x=>x.uid===NET.id);if(!q||!q.dropped||!q.alive||st.winner!=null)return;
  info('🤖 Yerine bot oynuyordu','Uzun süre hamle yapmadığın için yerine bilgisayar geçti. Kontrolü geri almak ister misin?',[['🎮 Kontrolü geri al','pri',takeBack],['İzlemeye devam','',null]])}
// g: oyunun değişecek hâli. Koltuk bottan oyuncuya döner.
function seatBack(g,i){const q=g.players[i];q.ai=false;q.dropped=false;q.av=q.av0||PROF.av||'';delete q.av0;if(g.miss)g.miss[i]=0;
  g.log=[`T${g.turn} · 🎮 ${q.name} geri döndü ve kontrolü aldı.`,...Object.values(g.log||{})].slice(0,120)}
// Pencere açıkken oda ilerlemiş olabilir: koltuk her zaman güncel oyunda aranır, "Kontrol sende" ancak oda kabul edince yazar
async function takeBack(){
  const code=NET.code,me=NET.id;if(!code||!st)return;
  const seat=g=>g&&g.winner==null?Object.values(g.players||{}).findIndex(q=>q.uid===me&&q.dropped&&q.alive):-1;
  const later=(text,ms)=>{toast(text,2800);setTimeout(()=>{if(NET.code===code)offerBack()},ms)};
  const busyBot='⏳ Bot şu an hamlesini yapıyor, sırası bitince tekrar dene';
  if(P().ai&&NET.host){ // botları bu telefon oynatıyor: değişiklik sürmekte olan oyuna işlenir
    const i=seat(st);if(i<0)return;if(st.cur===i)return later(busyBot,4000);
    seatBack(st,i);save();flushPush();render();
    while(pend&&NET.code===code)await sleep(200);
    if(NET.code!==code||!st)return;
    return seat(st)<0?toast('🎮 Kontrol sende!'):offerBack()}
  try{
    for(let k=0;k<6;k++){
      let turn=false;
      const x=await DB.doc('rooms/'+code).conditional(r=>{turn=false;
        const i=seat(r?.g);if(NET.code!==code||i<0||r.left?.[me])return null;
        if(toInt(r.g.cur)===i){turn=true;return null}
        const g=JSON.parse(JSON.stringify(r.g));seatBack(g,i);
        return{...r,g,seq:(toInt(r.seq)||0)+1,wid:me.slice(-6)+Math.random().toString(36).slice(2,10),t:Date.now()}});
      if(NET.code!==code)return;
      if(turn)return later(busyBot,4000);
      if(x.ok){const r=cleanRoom(JSON.parse(JSON.stringify(x.data)));if(r.seq>lastSeq){room=r;NET.host=r.host===me;onRoom()}
        return toast('🎮 Kontrol sende!')}
      if(seat(x.data?.g)<0)return;
      await sleep(200)}
    throw Error('Oda sürekli değişiyor')
  }catch(e){if(NET.code===code)later('Kontrol geri alınamadı. Bağlantını kontrol edip tekrar dene.',3000)}}
function showWin(){shownWin=true;recordResult();endSound();showEnd('','Menüye dön',()=>{try{vault.removeItem('horizon-v2-room')}catch(e){}toSetup()})}
// ---------- Düşen oyuncu: süreli odalarda üst üste üç kez süre dolarsa bot devralır ----------
let seenAt=Date.now(),warned=0;
function autoPlace(p){const o=owned(p);if(!o.length){st.reserve=0;return}const fr=o.filter(i=>enemyAdj(i).length);const L=fr.length?fr:o;let k=0;while(st.reserve>0){st.armies[L[k++%L.length]]++;st.reserve--}}
function skipIdle(){if(!idleMinutes(room))return;const p=st.cur,q=P();st.miss=st.miss||[];st.miss[p]=(st.miss[p]||0)+1;const m=st.miss[p];
  NET.skipping=true;token++;fxRoute(null);fxArrow(null);
  try{
    if(m>=3){
      q.ai=true;q.dropped=true;q.av0=q.av||'';q.av='🤖';st.miss[p]=0;log(`📴 ${q.name} oyundan düştü, yerine 🤖 bot geçti.`);
      save();render();dropNote(q);if(NET.host)runAI();return}
    log(`⏳ ${q.name} ${idleMinutes(room)} dakika hamle yapmadı, sırası geçildi (${m}/3).`);toast(`⏳ ${q.name} sırası geçildi (${m}/3)`,2400);
    if(st.phase==='capital'||st.phase==='claim')return claim(aiPick(p));
    autoPlace(p);st.sel=null;
    if(st.setup)return endDeploy();
    nextPlayer();
  }finally{NET.skipping=false}}
setInterval(()=>{if(!NET.on||!NET.code||!room||!st||st.winner!=null||document.hidden)return;
  const q=P(),idle=Date.now()-seenAt;if(!q)return;
  const humans=st.players.filter(x=>!x.ai&&x.uid&&x.alive).map(x=>x.uid);
  if(q.ai){if(NET.host)return;const c=[...new Set(humans)].filter(u=>u!==room.host),rk=c.indexOf(NET.id);
    if(rk>=0&&idle>30000+rk*15000){seenAt=Date.now();const code=NET.code,base=versionOf(room),host=room.host;
      DB.doc('rooms/'+code).conditional(r=>NET.code===code&&NET.on&&r&&r.host===host&&sameVersion(versionOf(r),base)&&r.g?.players?.[r.g.cur]?.ai?{...r,host:NET.id,pulse:Date.now()}:null)
        .then(x=>{if(x.ok&&NET.code===code)toast('🤖 Botları artık senin telefonun yönetiyor',2200)}).catch(()=>{})}
    return}
  const minutes=idleMinutes(room);
  if(!minutes)return;
  const IDLE=window.__hzIdle||minutes*60000;
  if(q.uid===NET.id){if(idle>IDLE-30000&&warned<2){warned=2;HZA.vib([120,80,120]);toast('⏳ 30 saniye içinde hamle yap, yoksa sıran geçecek!',3500)}return}
  if(idle>IDLE-60000&&!warned){warned=1;toast(`⏳ ${q.name} ${minutes-1} dakikadır hamle yapmıyor. Son 1 dakika.`,3000)}
  const c=[...new Set([room.host,...humans])].filter(u=>u&&u!==q.uid),rk=c.indexOf(NET.id);
  if(rk>=0&&idle>IDLE+rk*20000){seenAt=Date.now();skipIdle()}},3000);
// ---------- Geri tuşu koruması ----------
function backAsk(){
  if(document.querySelector('.ov.show')&&!$('ovInfo').classList.contains('show')){const o=document.querySelector('.ov.show');if(o.id==='ovMove')$('mCancel').click();else if(o.id==='ovBattle')$('bBack').click();else if(o.id==='ovEnd')$('endLook').click();else o.classList.remove('show');return}
  const inGame=st&&$('setup').style.display==='none';
  // Harita listesi açıksa geri tuşu yalnız listeyi kapatır
  const shelf=!inGame&&[...document.querySelectorAll('#setup .hzAtlas[open]')].find(d=>d.getClientRects().length);
  if(shelf){shelf.open=false;return}
  if(!inGame&&$('setup').style.display!=='none'&&$('vMenu').hidden){if(!$('vLobby').hidden)return $('lLeave').click();return showView('vMenu')}
  const b=[['▶ Devam et','pri',null]];
  if(inGame&&NET.on)b.push(['🏠 Ana menüye dön','',netToMenu]);
  else if(inGame)b.push(['💾 Kaydet','',()=>askSave(true)],['🏠 Ana menüye dön','',localToMenu]);
  b.push(['🚪 Oyundan çık','red',()=>{if(inGame&&!NET.on)save();hzExit()}]);
  info('⚠ Ne yapmak istiyorsun?',inGame?(NET.on?`Oyun sürer, menüden geri dönebilirsin. ${idleMinutes(room)?idleLabel(room)+' hamle yapmazsan sıran geçer.':'Bu oda süresiz. Sıran otomatik geçmez.'}`:'Oyunun otomatik kaydedildi 💾 Menüdeki <b>Devam et</b> ile dönebilirsin.'):'Oyundan çıkmak mı istiyorsun?',b);
}
// Android Chrome, dokunuş olmadan eklenen geçmiş kayıtlarını geri tuşunda atlayabiliyor: korumayı her dokunuşta tazele
let DEEP=(new URLSearchParams(location.search).get('oda')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);try{if(DEEP)sessionStorage.setItem('hz-oda',DEEP);else DEEP=sessionStorage.getItem('hz-oda')||''}catch(e){}const HB=location.pathname;let hGest=false;
const hDepth=()=>(history.state&&history.state.hz)||0;
const hPush=()=>{try{history.pushState({hz:hDepth()+1},'',HB+'#oyun')}catch(e){}};
function hzExit(){const n=hDepth();try{window.close()}catch(e){}try{history.go(-(n+1))}catch(e){}}
try{history.replaceState(null,'',HB+'#ana');hPush();
  addEventListener('pointerdown',()=>{if(!hGest){hGest=true;hPush()}},true);
  addEventListener('popstate',()=>{hGest=false;hPush();
    if($('ovInfo').classList.contains('show')&&$('iTitle').textContent.startsWith('⚠ Ne yapmak')){$('ovInfo').classList.remove('show');askTurn();return}
    backAsk()});}catch(e){}
