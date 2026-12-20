// ---------- Görünümler ----------
const VIEWS=['vMenu','vHost','vJoin','vLobby','vLocal'];
function showView(v){VIEWS.forEach(x=>$(x).hidden=x!==v);$('setup').scrollTop=0}
$('mLocal').onclick=()=>{showView('vLocal');checkSave()};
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
  if(WEB&&DB&&FB.rtdb){netNote('🟢 Online hazır. Oda kur ya da arkadaşının kodunu girip katıl.');return}
  if(WEB&&DB){FB.onAuth(u=>{window.__hzSigned=!!u;if(u){NET.id=u.uid;if(!myName)myName=(u.displayName||'Komutan').split(' ')[0].slice(0,14);netNote('🟢 '+(u.displayName||'Google hesabı')+' ile girildi. Online oda kurabilir ya da kodla katılabilirsin.');if(splashState===2&&$('login').classList.contains('show'))$('bGuest').click()}else netNote('🔒 Online oynamak için Google ile giriş yap.')});return}
  netNote(DB?'🟢 Online hazır. Arkadaşların bu sayfayı kendi hesaplarıyla açıp kodla katılabilir.':'🔴 Online oyun bu görünümde kullanılamıyor (giriş yapılmamış ya da sayfa paylaşılmamış). Tek telefonda oynayabilirsin.');
  let saved=null;try{saved=localStorage.getItem('horizon-room')}catch(e){}
  if(DB&&saved){$('mBack').hidden=false;$('mBack').onclick=()=>enterRoom(saved)}
})();
const needDB=()=>{if(WEB&&DB&&!FB.signedIn){toast('🔒 Online için önce Google ile giriş yap',2600);$('setup').style.display='block';$('login').style.display='';$('login').classList.add('show');return false}
  if(!DB){toast('🔴 Online bağlantı yok. Bu sayfaya claude.ai hesabınla girip tekrar dene.',3000);return false}return true};

// oda kurma ekranı
let hN=4,hDiff='normal',hMode='full',hMap='tr',hDeal='draft';const hKind=['host','friend','bot','bot','bot','bot'],hCol=[0,1,2,3,4,5];
function drawHost(){
  $('hN').innerHTML=[2,3,4,5,6].map(n=>`<button data-n="${n}" class="${n===hN?'on':''}">${n}</button>`).join('');
  $('hSlots').innerHTML=Array.from({length:hN},(_,i)=>i===0?
    `<div class="slot"><button class="sw" data-hc="0" style="background:${COLORS[hCol[0]][0]}" aria-label="Rengi değiştir">${crest(COLORS[hCol[0]][0])}</button><input id="hName" maxlength="14" placeholder="Adın" value="${esc(myName)}" aria-label="Adın" style="font:inherit;font-size:16px;color:var(--ink);background:#0b0e08;border:1px solid var(--line);border-radius:10px;padding:9px 10px;min-height:44px"><span>👑 Sen</span></div>`:
    `<div class="slot"><button class="sw" data-hc="${i}" style="background:${COLORS[hCol[i]][0]}" aria-label="Rengi değiştir">${crest(COLORS[hCol[i]][0])}</button><span>Oyuncu ${i+1}</span><button class="tg" data-k="${i}">${hKind[i]==='friend'?'👤 Arkadaş':'🤖 Bot'}</button></div>`).join('');
}
$('hN').onclick=e=>{const n=+e.target.dataset.n;if(n){keepName();hN=n;const used=[];for(let i=0;i<n;i++){if(used.includes(hCol[i]))hCol[i]=nextColor(hCol[i],used);used.push(hCol[i])}drawHost()}};
$('hSlots').onclick=e=>{const hc=e.target.dataset.hc;if(hc!==undefined){keepName();hCol[hc]=nextColor(hCol[hc],hCol.slice(0,hN).filter((_,j)=>j!=hc));drawHost();return}
  const k=e.target.dataset.k;if(k){keepName();hKind[k]=hKind[k]==='friend'?'bot':'friend';drawHost()}};
segPick('hDiff',v=>hDiff=v);segPick('hMode',v=>hMode=v);segPick('hDeal',v=>hDeal=v);mapGrid('hMap','tr',v=>hMap=v);
function keepName(){const v=$('hName')?.value.trim();if(v!=null)myName=v}
$('mOnline').onclick=()=>{if(!needDB())return;drawHost();showView('vHost')};
$('mJoin').onclick=()=>{if(!needDB())return;$('jName').value=myName;showView('vJoin')};
const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
$('hCreate').onclick=async()=>{keepName();if(!myName)return toast('Önce adını yaz ✍');
  try{localStorage.setItem('horizon-name',myName)}catch(e){}
  $('hCreate').disabled=true;
  try{let code;for(let k=0;k<5;k++){code=Array.from({length:5},()=>ALPH[rnd(ALPH.length)]).join('');const sn=await DB.doc('rooms/'+code).get();if(!sn.exists)break}
    const bots=DEFNAMES.slice(1);let bi=0;
    const slots=Array.from({length:hN},(_,i)=>i===0?{k:'host',id:NET.id,name:myName,c:hCol[0]}:hKind[i]==='friend'?{k:'friend',id:null,name:'',c:hCol[i]}:{k:'bot',id:null,name:bots[bi++],c:hCol[i]});
    await DB.doc('rooms/'+code).set({v:1,host:NET.id,map:hMap,deal:hDeal,n:hN,diff:hDiff,mode:hMode,status:'lobby',slots,seq:0,g:null,t:Date.now()});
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
        else{await DB.doc(`rooms/${code}/players/${NET.id}`).set({name,t:Date.now()});enterRoom(code)}
      }else enterRoom(code)}
  }catch(e){toast('Katılamadın: '+(e.code||e.message||e),3000)}
  $('jGo').disabled=false};

function fixSt(){st.placed=st.placed||[];st.log=st.log||[];st.caps=st.caps||[];if(!Array.isArray(st.players))st.players=Object.values(st.players);
  ['owner','armies','caps','placed','log'].forEach(k=>{if(st[k]&&!Array.isArray(st[k])){const o=st[k],a=[];for(const i in o)a[+i]=o[i];st[k]=a}});
  st.players.forEach(p=>{p.loot=p.loot||0;p.alive=!!p.alive})}
function enterRoom(code){
  leaveSubs();NET.code=code;lastSeq=0;shownWin=false;lastLog='';
  try{localStorage.setItem('horizon-room',code)}catch(e){}
  $('lCode').textContent=code;showView('vLobby');$('lSlots').innerHTML='<div class="diffnote">Bağlanıyor…</div>';
  const lt=setTimeout(()=>{if(!room)$('lSlots').innerHTML='<div class="diffnote">Odaya ulaşılamıyor, bağlantını kontrol et.</div>'},10000);
  roomUnsub=DB.doc('rooms/'+code).onSnapshot(sn=>{clearTimeout(lt);
    if(!sn.exists){if(!sn.metadata.fromCache){toast('Oda kapatıldı.',2500);goMenu()}return}
    room=sn.data();if(room.slots&&!Array.isArray(room.slots))room.slots=Object.values(room.slots);NET.host=room.host===NET.id;onRoom()},
    e=>{clearTimeout(lt);toast('Bağlantı hatası: '+e.code,3000)});
}
function leaveSubs(){clearTimeout(pushT);roomUnsub&&roomUnsub();plUnsub&&plUnsub();roomUnsub=plUnsub=null;room=null}
function goMenu(){leaveSubs();NET.on=false;NET.code=null;try{localStorage.removeItem('horizon-room')}catch(e){}$('mBack').hidden=true;
  token++;closeOv();st=null;$('setup').style.display='block';showView('vMenu')}
NET.leave=()=>{const was=NET.code;goMenu();if(was&&room===null){}};
function onRoom(){
  const r=room;
  if(NET.host&&!plUnsub&&r.status==='lobby'){
    plUnsub=DB.collection(`rooms/${NET.code}/players`).onSnapshot(q=>assign(q.docs.map(d=>({id:d.id,...d.data()}))),()=>{})}
  if(r.status==='lobby'){drawLobby();return}
  if(r.status==='playing'&&r.g){
    if(!r.slots.some(x=>x.id===NET.id)){toast('Bu odada yerin yok.',2500);return goMenu()}
    if(r.seq<=lastSeq)return;
    lastSeq=r.seq;const first=!st||!NET.on;
    const prev=first||st.map!==r.g.map?null:st;st=JSON.parse(JSON.stringify(r.g));fixSt();NET.on=true;
    loadMap(st.map||'tr');
    if(prev&&!st.setup&&prev.cur!==st.cur&&st.players[st.cur]){const q=st.players[st.cur];banner(q.name+(q.ai?' 🤖':''),`${st.turn}. tur`,q.color)}
    if(prev&&prev.owner&&!myTurn()){const ch=[];st.owner.forEach((o,i)=>{if(o!==prev.owner[i]||st.armies[i]!==prev.armies[i])ch.push(i)});if(ch.length&&ch.length<12){camTo(ch);ch.forEach(i=>{if(st.owner[i]!==prev.owner[i]&&prev.owner[i]>=0){fxFloat(i,'🏳','#fff');fxCapture(i,st.players[st.owner[i]].color)}else if(st.armies[i]<prev.armies[i]){fxFloat(i,'−'+(prev.armies[i]-st.armies[i]),'#ff8a73');fxBoom(i,false)}else if(st.armies[i]>prev.armies[i]&&st.owner[i]===prev.owner[i])fxFloat(i,'+'+(st.armies[i]-prev.armies[i]),'#bfe08a')})}}
    if(first){$('setup').style.display='none';closeOv();token++;fit(true)}
    if(st.log[0]&&st.log[0]!==lastLog&&!first&&!myTurn())toast(st.log[0].replace(/^T\d+ · /,''),1800);
    lastLog=st.log[0];
    render();
    if(st.winner!=null&&!shownWin){shownWin=true;const w=st.players[st.winner];info(`👑 ${esc(w.name)} kazandı!`,`${st.turn}. turda zafer!`,[['Menüye dön','pri',()=>{try{localStorage.removeItem('horizon-room')}catch(e){}toSetup()}]])}
    else if(NET.host&&P().ai&&st.winner==null)runAI();
    else if(first&&myTurn()){const o=owned(st.cur);if(o.length)setTimeout(()=>focusOn(o[0]),60)}
  }
}
let assigning=Promise.resolve();
function assign(list){assigning=assigning.then(async()=>{
  if(!room||room.status!=='lobby')return;
  const slots=room.slots.map(x=>({...x}));let ch=false;
  list.sort((a,b)=>a.t-b.t).forEach(p=>{
    const have=slots.find(x=>x.id===p.id);if(have){if(have.name!==p.name){have.name=String(p.name).slice(0,14);ch=true}
      if(Number.isInteger(p.c)&&p.c>=0&&p.c<COLORS.length&&p.c!==have.c&&!slots.some(y=>y!==have&&y.c===p.c)){have.c=p.c;ch=true}return}
    const free=slots.find(x=>x.k==='friend'&&!x.id);if(free){free.id=p.id;free.name=String(p.name).slice(0,14);ch=true}});
  if(ch)await DB.doc('rooms/'+NET.code).update({slots}).catch(()=>{})})}
function drawLobby(){
  const r=room;
  const mm=MAPS[r.map]||MAPS.tr;$('lInfo').textContent=`${mm.fl} ${mm.ad} · ${r.n} kişi · ${{easy:'Kolay',normal:'Normal',hard:'Zor'}[r.diff]} · ${r.mode==='quick'?'Hızlı':'Tamamı'} · ${r.deal==='random'?'🎲 Rastgele':'⭐ Başkent seçimi'}`;
  $('lSlots').innerHTML=r.slots.map((x,i)=>{const ok=x.k==='bot'||!!x.id,me=x.id===NET.id;
    const label=x.k==='bot'?`🤖 ${esc(x.name)} <small style="color:var(--dim)">(bot)</small>`:x.id?`${x.k==='host'?'👑 ':''}${esc(x.name)}${me?' <small style="color:var(--acc)">(sen)</small>':''}`:`<span style="color:var(--dim)">Oyuncu ${i+1} bekleniyor…</span>`;
    const can=me||(NET.host&&x.k==='bot');return `<div class="slot"><button class="sw" data-lc="${i}" ${can?'':'disabled style="opacity:1;background:'+COLORS[x.c??i][0]+'"'} style="background:${COLORS[x.c??i][0]}" aria-label="Rengi değiştir">${crest(COLORS[x.c??i][0])}</button><span>${label}</span><span class="lamp ${x.k==='bot'?'bot':ok?'on':''}" title="${ok?'Hazır':'Bekleniyor'}"></span></div>`}).join('');
  const waiting=r.slots.filter(x=>x.k==='friend'&&!x.id).length;
  const inRoom=r.slots.some(x=>x.id===NET.id);
  $('lStart').hidden=!NET.host;
  $('lNote').textContent=NET.host?(waiting?`${waiting} arkadaş bekleniyor. Kodu onlara gönder. İstersen beklemeden başlat: gelmeyenlerin yerine bot oynar.`:'Herkes hazır! 🟢'):inRoom?'Komutanın harekâtı başlatması bekleniyor… ⏳':'Oda dolu ya da sıra bekliyor… ⏳';
}
$('lSlots').onclick=async e=>{const i=e.target.dataset.lc;if(i===undefined||!room)return;const slots=room.slots.map(x=>({...x}));const x=slots[i];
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
  const players=r.slots.map(x=>x.k==='friend'&&!x.id?{name:spare[bi++]||'Bot',ai:true,c:x.c}:{name:x.name,ai:x.k==='bot',uid:x.id||null,c:x.c});
  NET.on=true;lastSeq=0;plUnsub&&plUnsub();plUnsub=null;
  room={...r,status:'playing'};
  newGame({players,mode:r.mode,diff:r.diff,map:MAPS[r.map]?r.map:'tr',deal:r.deal,online:true});
  $('lStart').disabled=false};
NET.push=()=>{if(!NET.on||!NET.code)return;clearTimeout(pushT);pushT=setTimeout(()=>{
  if(!st||!NET.on||!NET.code)return;
  const code=NET.code,g=JSON.parse(JSON.stringify(st));if(g.log.length>40)g.log.length=40;delete g.fast;
  const seq=++lastSeq;
  writing=writing.then(()=>DB.doc('rooms/'+code).update({status:'playing',g,seq,t:Date.now()})).catch(e=>toast('Gönderilemedi: '+(e.code||e),2000))},200)};
// ---------- Geri tuşu koruması ----------
function backAsk(){
  const inGame=st&&$('setup').style.display==='none';
  const b=[['▶ Devam et','pri',null]];
  if(inGame)b.push(['🏠 Ana menüye dön','',()=>{if(NET.on){$('setup').style.display='block';showView('vLobby')}else{save();token++;closeOv();$('setup').style.display='block';checkSave();showView('vMenu')}}]);
  else if(!$('vMenu').hidden===false)b.push(['🏠 Ana menü','',()=>showView('vMenu')]);
  b.push(['🚪 Oyundan çık','red',()=>{save();try{history.go(-2)}catch(e){}}]);
  info('⚠ Ne yapmak istiyorsun?','Geri hareketi yaptın. Oyunun kaydedildi 💾',b);
}
try{if(location.hash!=='#oyun'){history.replaceState(null,'','#ana');history.pushState(null,'','#oyun')}
  addEventListener('popstate',()=>{if(location.hash!=='#oyun'){history.pushState(null,'','#oyun');backAsk()}});}catch(e){}
