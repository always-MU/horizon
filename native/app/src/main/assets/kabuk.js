// HORIZON uygulama kabuğu: yayındaki oyuna dokunmadan, sayfanın sonunda çalışır ve
// tarayıcıya ait işleri (çıkış, Google girişi, paylaşım, güncelleme, kayıt aktarma) uygulamaya bağlar.
(()=>{
const N=window.hzNative;
if(!N)return;
let no=0;const bek={},$=id=>document.getElementById(id);
const sor=(k,o)=>new Promise((ok,hata)=>{const id=++no;bek[id]={ok,hata};N.postMessage(JSON.stringify({...o,k,id}))});
const de=(k,o)=>N.postMessage(JSON.stringify({...o,k,id:0}));
const not=(s,ms)=>window.toast?window.toast(s,ms||2600):0;
const oyunda=()=>!!$('setup')&&$('setup').style.display==='none';
const olaylar={geri,guncelleme,aktarim,hata:m=>not('⚠ '+m,3500)};
N.onmessage=e=>{const m=JSON.parse(e.data);
  if(m.olay)return olaylar[m.olay]&&olaylar[m.olay](m.v);
  const b=bek[m.id];if(!b)return;delete bek[m.id];m.ok?b.ok(m.v):b.hata(m.v)};

// ---------- Çıkış ----------
window.close=()=>de('cik');
// ---------- Geri tuşu: oyunun kendi "Ne yapmak istiyorsun?" korumasını çalıştırır ----------
function geri(){const s=$('splash');if(s&&s.style.display!=='none'&&!s.classList.contains('out'))return s.click();
  if($('kbSor').classList.contains('show'))return $('kbSor').classList.remove('show');
  history.back()}
// ---------- WhatsApp vb. ----------
window.open=u=>{if(u)de('ac',{u:String(new URL(u,location.href))});return{closed:false,close(){},focus(){}}};
if(navigator.clipboard)try{navigator.clipboard.writeText=m=>sor('kopyala',{m:String(m)})}catch(e){}

// ---------- Google girişi: hesap Android'den seçilir, Firebase aynı kullanıcıyı açar ----------
if(window.HZAUTHP)window.HZAUTHP.then(a=>{if(!a)return;
  const v=([...document.scripts].map(s=>/const V='([\d.]+)'/.exec(s.textContent.slice(0,2000))).find(Boolean)||[])[1];
  if(!v)return;
  a.signIn=async()=>{
    let idToken;
    try{idToken=await sor('giris')}catch(m){
      if(m==='vazgecti')throw{code:'cancelled'};
      if(m==='ayar')throw{code:'Firebase\'de uygulama kaydı eksik (paket adı + SHA-1)'};
      throw{code:String(m)}}
    const f=await import(`https://www.gstatic.com/firebasejs/${v}/firebase-auth.js`);
    await f.signInWithCredential(f.getAuth(),f.GoogleAuthProvider.credential(idToken))};
  const cik=a.signOut;a.signOut=async()=>{de('cikis');return cik()}});

// ---------- Küçük pencere ----------
document.body.insertAdjacentHTML('beforeend',`<div class="ov center" id="kbSor" style="z-index:70"><div class="sheet"><h2></h2><p style="line-height:1.5;margin-bottom:14px"></p><div class="btns" style="flex-wrap:wrap"></div></div></div>
<button id="kbYeni" hidden style="position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:45;background:linear-gradient(#f3d58a,#b98a35);color:#1b1407;border:0;border-radius:14px;padding:12px 18px;font-weight:700;box-shadow:0 6px 20px #000a;white-space:nowrap">🆕 Yeni sürüm hazır, dokun ve yenile</button>`);
function pencere(b,m,ds){const o=$('kbSor');o.querySelector('h2').textContent=b;o.querySelector('p').textContent=m;const k=o.querySelector('.btns');k.textContent='';
  ds.forEach(([y,c,f])=>{const d=document.createElement('button');d.textContent=y;d.className=c;d.onclick=()=>{o.classList.remove('show');f&&f()};k.append(d)});o.classList.add('show')}

// ---------- Güncelleme: savaş bölünmez, düğme yalnızca menüde görünür ----------
let yeni=false;
function guncelleme(){yeni=true;goster()}
function goster(){$('kbYeni').hidden=!(yeni&&!oyunda()&&$('vMenu')&&!$('vMenu').hidden&&$('login').style.display==='none')}
setInterval(()=>yeni&&goster(),700);
$('kbYeni').onclick=()=>de('yenile');

// ---------- Eski oyundan kayıt aktarma ----------
const oku=(k,y)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?y:v}catch(e){return y}};
const coz=(s,y)=>{try{const v=JSON.parse(s);return v==null?y:v}catch(e){return y}};
const aktarSor=()=>pencere('📦 Eski oyundan aktar','Chrome\'daki eski HORIZON\'dan kayıtlı savaşların, istatistiklerin ve ayarların buraya kopyalanır. Eskisi silinmez.',
  [['📦 Aktar','pri',()=>de('aktar')],['Vazgeç','',null]]);
function aktarim(j){de('aktarildi');const g=coz(j,null);if(!g||typeof g!=='object')return not('⚠ Kayıtlar okunamadı');
  const yaz=(k,v)=>localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));let n=0;
  try{
    // Adlandırılmış kayıtlar: ikisi birleşir, aynı kaydın yenisi kalır
    const ks={};[...oku('horizon-saves',[]),...coz(g['horizon-saves'],[])].forEach(x=>{if(x&&x.id&&x.st&&(!ks[x.id]||x.t>ks[x.id].t))ks[x.id]=x});
    const l=Object.values(ks).sort((a,b)=>b.t-a.t).slice(0,30);n=l.length;if(n)yaz('horizon-saves',l);
    // Yarım kalan oyun: hangisi yeniyse
    const e=coz(g.horizon1,null),b=oku('horizon1',null);if(e&&e.owner&&(!b||(e.savedAt||0)>(b.savedAt||0))){yaz('horizon1',g.horizon1);n++}
    // İstatistik: küçülmez
    const es=coz(g['horizon-stats'],{}),bs=oku('horizon-stats',{}),s={...bs};for(const k in es)if(typeof es[k]==='number')s[k]=Math.max(es[k],bs[k]||0);yaz('horizon-stats',s);
    yaz('horizon-rec',[...new Set([...oku('horizon-rec',[]),...coz(g['horizon-rec'],[])])].slice(-200));
    const ep=coz(g['horizon-prof'],null),bp=oku('horizon-prof',{});if(ep&&(ep.t||0)>=(bp.t||0))yaz('horizon-prof',ep);
    ['horizon-set','horizon-dmu','horizon-id','horizon-name','horizon-room'].forEach(k=>{if(typeof g[k]==='string')yaz(k,g[k])});
  }catch(x){return not('⚠ Aktarma yarım kaldı: telefonda yer yok',3500)}
  sessionStorage.setItem('kb-aktarildi',n);location.replace(location.pathname)}

// ---------- Ayarlara iki satır ----------
const tamam=$('sOk');
if(tamam){const r=document.createElement('div');r.className='setrow';r.innerHTML='<span>📦 Eski oyundan kayıt aktar</span><button class="tg" id="kbAktar">Aktar</button>';
  const v=document.createElement('div');v.id='kbSurum';v.style.cssText='opacity:.6;font-size:12px;text-align:center;margin-top:10px';
  tamam.parentElement.before(r);tamam.parentElement.after(v);$('kbAktar').onclick=aktarSor}

// ---------- Oyun ayağa kalktı mı? Kalkmadıysa uygulama bu sürümü sağlam saymaz ----------
if($('mLocal')&&$('mLocal').onclick&&window.toast)sor('hazir').then(b=>{if($('kbSurum'))$('kbSurum').textContent=`HORIZON ${b.apk} · oyun sürümü ${b.surum}`;
  const n=sessionStorage.getItem('kb-aktarildi');if(n!==null){sessionStorage.removeItem('kb-aktarildi');
    pencere('✅ Aktarıldı',+n?`${n} kayıtlı savaş ve ayarların geldi komutanım. Karargâh taşındı!`:'Ayarların geldi. Eski oyunda kayıtlı savaş yokmuş.',[['Tamam','pri',null]])}});
})();
