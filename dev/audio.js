// ---------- Ses: özgün müzik (WebAudio ile anlık üretilir), tuş sesleri, ayarlar ----------
const SET=(()=>{let s={};try{s=JSON.parse(localStorage.getItem('horizon-set')||'{}')}catch(e){}
  s=Object.assign({mus:true,mv:.55,sfx:true,sv:.8,vib:true,voice:true,chat:true},s);if(s.tap==null){s.tap=s.sfx;s.tv=s.sv}if(s.cv==null)s.cv=.8;return s})();
const saveSet=()=>{try{localStorage.setItem('horizon-set',JSON.stringify(SET))}catch(e){}};
const HZA=(()=>{
  let ac=null,master=null,musBus=null,sfxBus=null,tapBus=null,chatBus=null,nz=null,song=null,songG=null,timer=null,want=null;
  function attach(a){if(ac)return;ac=a;
    master=ac.createDynamicsCompressor();master.threshold.value=-14;master.ratio.value=3;master.connect(ac.destination);
    musBus=ac.createGain();sfxBus=ac.createGain();tapBus=ac.createGain();chatBus=ac.createGain();musBus.connect(master);sfxBus.connect(master);tapBus.connect(master);chatBus.connect(ac.destination);vol();
    nz=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    if(want)play(want.id,want.intro)}
  function ctx(){if(!ac){try{attach(new (window.AudioContext||window.webkitAudioContext)())}catch(e){return null}}
    if(ac.state==='suspended'&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))ac.resume().catch(()=>{});return ac}
  function vol(){if(!ac)return;const t=ac.currentTime;musBus.gain.setTargetAtTime(SET.mus?SET.mv*.5:0,t,.15);sfxBus.gain.setTargetAtTime(SET.sfx?SET.sv:0,t,.05);tapBus.gain.setTargetAtTime(SET.tap?SET.tv:0,t,.05);chatBus.gain.setTargetAtTime(SET.voice?SET.cv:0,t,.05)}
  const F=m=>440*Math.pow(2,(m-69)/12);
  // --- enstrümanlar (az osilatör, telefon dostu) ---
  function env(g,t,a,peak,hold,rel){peak=Math.max(peak,.0002);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.setValueAtTime(peak,t+a+hold);g.gain.exponentialRampToValueAtTime(.0001,t+a+hold+rel)}
  function pad(out,t,notes,dur,v){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1100;lp.Q.value=.4;const g=ac.createGain();env(g,t,.5,v,Math.max(0,dur-.6),.9);lp.connect(g);g.connect(out);
    notes.forEach(m=>[-7,7].forEach(c=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=F(m);o.detune.value=c;o.connect(lp);o.start(t);o.stop(t+dur+1)}))}
  function brass(out,t,m,dur,v){const o=ac.createOscillator(),o2=ac.createOscillator();o.type='sawtooth';o2.type='square';o.frequency.value=F(m);o2.frequency.value=F(m)/2;
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=1.2;lp.frequency.setValueAtTime(350,t);lp.frequency.exponentialRampToValueAtTime(2600,t+.07);lp.frequency.exponentialRampToValueAtTime(1300,t+.35);
    const g=ac.createGain(),g2=ac.createGain();g2.gain.value=.25;env(g,t,.05,v,Math.max(0,dur-.12),.25);o.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(g);g.connect(out);
    const vb=ac.createOscillator(),vg=ac.createGain();vb.frequency.value=5.2;vg.gain.value=dur>.6?6:0;vb.connect(vg);vg.connect(o.detune);
    [o,o2,vb].forEach(x=>{x.start(t);x.stop(t+dur+.4)})}
  function horn(out,t,m,dur,v){const o=ac.createOscillator(),o2=ac.createOscillator();o.type='triangle';o2.type='sawtooth';o.frequency.value=o2.frequency.value=F(m);
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1500;const g=ac.createGain(),g2=ac.createGain();g2.gain.value=.18;env(g,t,.09,v,Math.max(0,dur-.2),.35);
    const vb=ac.createOscillator(),vg=ac.createGain();vb.frequency.value=4.8;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(dur>.5?9:0,t+.4);vb.connect(vg);vg.connect(o.detune);vg.connect(o2.detune);
    o.connect(g);o2.connect(g2);g2.connect(lp);lp.connect(g);g.connect(out);[o,o2,vb].forEach(x=>{x.start(t);x.stop(t+dur+.5)})}
  function bass(out,t,m,dur,v){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=F(m);const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(220,t+dur);
    const g=ac.createGain();env(g,t,.01,v,0,dur);o.connect(lp);lp.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.1)}
  function noise(out,t,dur,v,type,f,q){const s=ac.createBufferSource();s.buffer=nz;const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q||.7;const g=ac.createGain();env(g,t,.003,v,0,dur);s.connect(b);b.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+dur+.05)}
  function timp(out,t,m,v){const o=ac.createOscillator();o.type='sine';o.frequency.setValueAtTime(F(m)*1.45,t);o.frequency.exponentialRampToValueAtTime(F(m),t+.08);const g=ac.createGain();env(g,t,.005,v,0,1.1);o.connect(g);g.connect(out);o.start(t);o.stop(t+1.2);noise(out,t,.25,v*.35,'lowpass',380)}
  // ork borusu: boynuza alttan kayarak giren pes, hırıltılı ses. Telefon hoparlörü pesi veremediği için gövdeyi 300-1500 Hz'deki boynuz tınısı taşır
  let grit=null;
  function warhorn(out,t,m,dur,v){const f=F(m),end=t+dur+.35,mix=ac.createGain(),sh=ac.createWaveShaper(),g=ac.createGain(),am=ac.createGain();
    if(!grit){grit=new Float32Array(1025);for(let i=0;i<1025;i++)grit[i]=Math.tanh((i/512-1)*3.2+.25)-Math.tanh(.25)}
    sh.curve=grit;mix.gain.value=.4;mix.connect(sh);
    [[1,0],[1,14],[1.5,-9],[.5,0]].forEach(([k,c],q)=>{const o=ac.createOscillator(),og=ac.createGain();o.type='sawtooth';o.detune.value=c;og.gain.value=[.6,.6,.22,.4][q];
      o.frequency.setValueAtTime(f*k*.72,t);o.frequency.exponentialRampToValueAtTime(f*k,t+.14);o.frequency.setValueAtTime(f*k,t+dur);o.frequency.exponentialRampToValueAtTime(f*k*.8,end);o.connect(og);og.connect(mix);o.start(t);o.stop(end+.05)});
    const gr=ac.createOscillator(),gg=ac.createGain();gr.type='triangle';gr.frequency.setValueAtTime(21,t);gr.frequency.linearRampToValueAtTime(29,t+dur);gg.gain.value=.32;am.gain.value=.68;gr.connect(gg);gg.connect(am.gain);gr.start(t);gr.stop(end+.05);
    [[170,.8,.7],[430,2.2,1],[880,2.6,.8],[1500,3,.4]].forEach(([c,q,a])=>{const b=ac.createBiquadFilter(),bg=ac.createGain();b.type='bandpass';b.frequency.setValueAtTime(c*.75,t);b.frequency.linearRampToValueAtTime(c,t+.18);b.Q.value=q;bg.gain.value=a;sh.connect(b);b.connect(bg);bg.connect(am)});
    env(g,t,.07,v,Math.max(0,dur-.07),.35);am.connect(g);g.connect(out);
    [.19,.37].forEach((s,k)=>{const d=ac.createDelay(1),dg=ac.createGain(),lp=ac.createBiquadFilter();d.delayTime.value=s;dg.gain.value=.2-.09*k;lp.type='lowpass';lp.frequency.value=900;g.connect(d);d.connect(lp);lp.connect(dg);dg.connect(out)});
    noise(out,t,.22,v*.16,'bandpass',700,.8)}
  const snare=(out,t,v)=>{if(v<=0)return;noise(out,t,.13,v,'bandpass',2200,.6);const o=ac.createOscillator();o.frequency.setValueAtTime(240,t);o.frequency.exponentialRampToValueAtTime(140,t+.06);const g=ac.createGain();env(g,t,.002,v*.5,0,.07);o.connect(g);g.connect(out);o.start(t);o.stop(t+.1)};
  const crash=(out,t,v)=>noise(out,t,1.6,v,'highpass',5200,.3);
  // --- şarkılar: her adım = 1/8 vuruş ---
  // Ana menü: "Ufkun Ötesi" (Re minör, ağır ve epik)
  const MCH=[[50,53,57],[46,50,53],[43,46,50],[45,49,52],[50,53,57],[41,45,48],[48,52,55],[45,49,52]];
  const MMEL=[[[62,2],[65,1],[69,1]],[[70,3],[69,1]],[[67,2],[65,1],[64,1]],[[69,4]],[[74,2],[72,1],[69,1]],[[65,2],[67,1],[69,1]],[[67,1.5],[65,.5],[64,2]],[[62,4]]];
  const MENU={bpm:68,steps:64,step(o,i,t,b){const bar=i>>3,s=i&7,loop=Math.floor(o.n/64);
    if(s===0){pad(o.out,t,MCH[bar].map(m=>m+12),b*4,.05);timp(o.out,t,MCH[bar][0]-12,.32);if(loop%2===1){let tt=t;MMEL[bar].forEach(([m,d])=>{horn(o.out,tt,m,d*b*.95,.12);tt+=d*b})}}
    if(s%2===0)bass(o.out,t,MCH[bar][0]-12,b*.45,.09);
    if(bar===7&&s>=4)timp(o.out,t+b*.25,MCH[0][0]-12,.12+.05*(s-4));
    if(loop%2===0&&(bar===3||bar===7)&&s===4)horn(o.out,t,MCH[bar][2]+12,b*1.8,.07)}};
  // Oyun içi marş: "Sınır Hattı" (yürüyüş temposu)
  const GCH=[[50,53,57],[48,52,55],[46,50,53],[45,49,52],[50,53,57],[48,52,55],[43,46,50],[45,49,52]];
  const GMEL=[[[69,1],[69,.5],[70,.5],[72,2]],[[72,1],[70,.5],[69,.5],[67,2]],[[65,1],[67,.5],[69,.5],[70,1.5],[69,.5]],[[67,1],[64,1],[61,2]],[[62,1],[65,.5],[69,.5],[74,2]],[[72,1],[70,.5],[72,.5],[76,2]],[[74,1],[72,.5],[70,.5],[69,1],[67,1]],[[69,4]]];
  const GAME={bpm:100,steps:64,step(o,i,t,b){const bar=i>>3,s=i&7,loop=Math.floor(o.n/64),h=b/2;
    if(s===0)pad(o.out,t,GCH[bar].map(m=>m+12),b*4,.035);
    if(s%2===0)bass(o.out,t,GCH[bar][s===4?2:0]-12,b*.5,.1);
    snare(o.out,t,[.11,0,.05,.06,.1,0,.05,.05][s]);if(s===6)snare(o.out,t+h/2,.04);
    if(s===0||s===4)timp(o.out,t,GCH[bar][0]-12,.18);
    if(loop%3===1&&s===0){let tt=t;GMEL[bar].forEach(([m,d])=>{brass(o.out,tt,m,d*b*.9,.06);tt+=d*b})}
    if(loop%3===2&&s===0&&bar%2===0)horn(o.out,t,GCH[bar][1]+12,b*3,.06)}};
  // Harekât başlıyor: borazan + trampet (2 ölçü), sonra marşa bağlanır
  function fanfare(out,t){const b=60/100;
    for(let k=0;k<16;k++)snare(out,t+k*b/4,.03+k*.006);timp(out,t,38,.25);timp(out,t+b*2,38,.32);timp(out,t+b*3,38,.4);
    const T=t+b*4;crash(out,T,.16);timp(out,T,38,.5);
    [[62,0,.5],[62,.5,.25],[62,.75,.25],[69,1,1.5],[66,2.5,.5],[69,3,.5],[74,3.5,2.6]].forEach(([m,s,d])=>{brass(out,T+s*b,m,d*b,.12);brass(out,T+s*b,m-12,d*b,.07)});
    pad(out,T+b*3.5,[62,66,69],b*3,.06);timp(out,T+b*3.5,38,.45);crash(out,T+b*3.5,.12);return b*8}
  // Açılış jeneriği "Burç": rüzgâr, savaş davulları, boru çağrısı, bayrak dikilince majör zafer akoru (özgün)
  function intro(){if(!ac||!(SET.mus||SET.sfx))return;const out=ac.createGain();out.gain.value=Math.max(.35,SET.mus?SET.mv:SET.sv)*1.05;out.connect(master);
    const t=ac.currentTime+.08,b=60/76,T=t+b*4.5,Z=T+b*3;
    noise(out,t,3.6,.05,'lowpass',420,.4);noise(out,t+.4,3,.035,'bandpass',900,.5);
    pad(out,t,[38,45,50],b*4.4,.06);pad(out,t+b*2,[50,53,57,62],b*2.5,.035);
    [0,1,1.5,2,2.75,3].forEach(k=>{timp(out,t+k*b,33,.45);noise(out,t+k*b,.3,.18,'lowpass',160)});
    for(let k=0;k<12;k++){const tt=t+b*3.25+k*b/8;timp(out,tt,38,.12+k*.025)}
    for(let k=0;k<14;k++)snare(out,t+b*3.2+k*b/11,.02+k*.006);
    for(let k=0;k<7;k++)bass(out,t+b+k*b/2,38,b*.4,.09);
    let h=t+b;[[62,1],[69,.5],[67,.5],[65,.5],[64,.4],[69,.6]].forEach(([m,d])=>{horn(out,h,m,d*b*.95,.13);horn(out,h,m-12,d*b*.95,.07);h+=d*b});
    // bayrak dikildi
    crash(out,T,.2);timp(out,T,26,.75);timp(out,T,38,.55);noise(out,T,.9,.25,'lowpass',500);
    pad(out,T,[50,57,62,66,69],b*3,.07);[50,57,62].forEach(m=>brass(out,T,m,b*1.6,.07));
    let f=T+b*.5;[[69,.5],[74,.5],[78,1],[76,.5],[78,.5]].forEach(([m,d])=>{brass(out,f,m,d*b*.92,.11);brass(out,f,m-12,d*b*.92,.06);f+=d*b});
    for(let k=0;k<8;k++)snare(out,T+b*2+k*b/8,.03+k*.008);
    // HORIZON yazısı: büyük final
    crash(out,Z,.22);timp(out,Z,26,.8);timp(out,Z+.02,38,.5);noise(out,Z,1.2,.3,'lowpass',380);
    [81,74,69,62,50].forEach((m,k)=>brass(out,Z,m,b*3.2,k?.08:.12));pad(out,Z,[38,50,57,62,66,69,74],b*4,.08);
    setTimeout(()=>{try{out.gain.setTargetAtTime(0,ac.currentTime,.4);setTimeout(()=>out.disconnect(),2500)}catch(e){}},(Z-ac.currentTime+b*3.4)*1000);
    return out}
  function stopIntro(o){if(!o||!ac)return;try{o.gain.cancelScheduledValues(ac.currentTime);o.gain.setTargetAtTime(0,ac.currentTime,.12);setTimeout(()=>o.disconnect(),900)}catch(e){}}
  function tick(){if(!song||!ac)return;const now=ac.currentTime;
    while(song.t<now+.35){const b=60/song.s.bpm/2;song.s.step(song,song.n%song.s.steps,song.t,b*2);song.n++;song.t+=b}}
  function play(id,intro){want={id,intro};if(!ac)return;if(song&&song.id===id&&!intro)return;
    stop(.8);const out=ac.createGain();out.gain.value=1;out.connect(musBus);const s=id==='game'?GAME:MENU;
    let t0=ac.currentTime+.1;if(intro)t0+=fanfare(out,t0);
    song={id,s,n:0,t:t0,out};songG=out;clearInterval(timer);timer=setInterval(tick,120);tick()}
  function stop(f){if(!song)return;const g=song.out;try{g.gain.setTargetAtTime(0,ac.currentTime,(f||.3)/3);setTimeout(()=>g.disconnect(),(f||.3)*1000+400)}catch(e){}song=null;clearInterval(timer)}
  // --- efektler ---
  const S={
    tap(){if(!SET.tap||!ctx())return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(1050,t);o.frequency.exponentialRampToValueAtTime(620,t+.05);env(g,t,.003,.18,0,.07);o.connect(g);g.connect(tapBus);o.start(t);o.stop(t+.1);noise(tapBus,t,.02,.05,'highpass',3000)},
    pick(){if(!SET.tap||!ctx())return;const t=ac.currentTime;[72,79].forEach((m,k)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=F(m);env(g,t+k*.06,.004,.14,0,.16);o.connect(g);g.connect(tapBus);o.start(t+k*.06);o.stop(t+k*.06+.2)})},
    // sohbet bildirimi (sohbet sesi kanalı)
    msg(){if(!SET.voice||!ctx())return;const t=ac.currentTime;[76,83].forEach((m,k)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=F(m);env(g,t+k*.08,.004,.16,0,.22);o.connect(g);g.connect(chatBus);o.start(t+k*.08);o.stop(t+k*.08+.3)})},
    drop(){if(!SET.sfx||!ctx())return;const t=ac.currentTime;noise(sfxBus,t,.35,.12,'bandpass',900,1.5);timp(sfxBus,t+.28,43,.25)},
    hatch(){if(!SET.sfx||!ctx())return;const t=ac.currentTime;noise(sfxBus,t,.05,.2,'bandpass',2100,5);noise(sfxBus,t+.03,.24,.1,'bandpass',620,3);timp(sfxBus,t+.24,38,.28);noise(sfxBus,t+1.3,.09,.12,'lowpass',500)},
    pat(){if(!SET.sfx||!ctx())return;const t=ac.currentTime;noise(sfxBus,t,.05,.16,'lowpass',750);noise(sfxBus,t+.03,.16,.05,'highpass',2600)},
    dice(){if(!SET.sfx||!ctx())return;const t=ac.currentTime;for(let k=0;k<6;k++)noise(sfxBus,t+k*.045+Math.random()*.02,.03,.2-k*.02,'bandpass',1800+Math.random()*1500,2)},
    boom(){if(!SET.sfx||!ctx())return;const t=ac.currentTime;timp(sfxBus,t,31,.55);noise(sfxBus,t,.6,.35,'lowpass',700)},
    win(){if(!SET.sfx||!ctx())return;const t=ac.currentTime;[[67,0],[72,.1],[76,.2]].forEach(([m,s])=>brass(sfxBus,t+s,m,.28,.09))},
    turn(){if(!SET.sfx||!ctx())return;const t=ac.currentTime;brass(sfxBus,t,62,.16,.07);brass(sfxBus,t+.17,69,.36,.08)},
    // sıra sende: ork savaş borusu, kısa bir çağrı ve uzun bir böğürtü (quick: bölge seçerken tek kısa üfleyiş). Tarayıcı henüz ses izni vermediyse false döner
    mine(quick){if(!SET.sfx||!ctx())return;if(ac.state!=='running'&&navigator.userActivation&&!navigator.userActivation.hasBeenActive)return false;
      const t=ac.currentTime+.03;if(quick)return warhorn(sfxBus,t,45,.32,.3);
      warhorn(sfxBus,t,43,.3,.42);warhorn(sfxBus,t+.42,45,1.15,.55)},
    // sevkiyat: tank motoru homurtusu + palet şakırtısı + asker adımları (≈1.5 sn)
    march(){if(!SET.sfx||!ctx())return;const t=ac.currentTime,D=1.6;
      const o=ac.createOscillator(),o2=ac.createOscillator(),lp=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o2.type='square';
      o.frequency.setValueAtTime(34,t);o.frequency.linearRampToValueAtTime(46,t+.5);o.frequency.linearRampToValueAtTime(40,t+D);o2.frequency.setValueAtTime(17,t);o2.frequency.linearRampToValueAtTime(23,t+.5);
      const wb=ac.createOscillator(),wg=ac.createGain();wb.frequency.value=9;wg.gain.value=.35;wb.connect(wg);wg.connect(g.gain);
      lp.type='lowpass';lp.frequency.value=260;lp.Q.value=2;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5,t+.25);g.gain.setValueAtTime(.5,t+D-.45);g.gain.exponentialRampToValueAtTime(.0001,t+D);
      o.connect(lp);o2.connect(lp);lp.connect(g);g.connect(sfxBus);[o,o2,wb].forEach(x=>{x.start(t);x.stop(t+D+.1)});
      noise(sfxBus,t,D,.06,'lowpass',180,.6);
      for(let k=0;k<18;k++){const tt=t+.12+k*.075;noise(sfxBus,tt,.025,.06+.03*(k%2),'bandpass',2600+((k*317)%900),4)}
      for(let k=0;k<6;k++)noise(sfxBus,t+.2+k*.23,.06,.09,'lowpass',420)},
    // muharebe: uzak top atışı + kılıç çarpışmaları (kayıp sayısı kadar)
    cannon(v){if(!SET.sfx||!ctx())return;const t=ac.currentTime+(v||0);timp(sfxBus,t,24,.6);noise(sfxBus,t,.08,.45,'lowpass',2400);noise(sfxBus,t+.03,1.3,.28,'lowpass',300,.5)},
    clash(n){if(!SET.sfx||!ctx())return;const t0=ac.currentTime+.12;for(let k=0;k<Math.max(1,n);k++){const t=t0+k*.16+Math.random()*.04;
      noise(sfxBus,t,.04,.22,'highpass',3500,.8);[2380,3170,4410,5960].forEach((f,q)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f*(1+(Math.random()-.5)*.04);env(g,t,.002,.07/(q+1),0,.35+.15*q);o.connect(g);g.connect(sfxBus);o.start(t);o.stop(t+.7)})}},
    // tüfek taraması: keskin çatırtılar, uzak yankı
    rifle(n){if(!SET.sfx||!ctx())return;const t0=ac.currentTime+.03;for(let k=0;k<(n||4);k++){const t=t0+k*(.07+Math.random()*.09);
      noise(sfxBus,t,.012,.4,'highpass',1800,.7);noise(sfxBus,t,.05,.3,'bandpass',900,1.2);noise(sfxBus,t+.04,.35,.06,'lowpass',700,.5)}},
    // bomba: derin gümleme, yer sarsıntısı ve dökülen moloz
    bomb(v){if(!SET.sfx||!ctx())return;const t=ac.currentTime+(v||0),o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(28,t+.6);env(g,t,.004,.75,0,.9);o.connect(g);g.connect(sfxBus);o.start(t);o.stop(t+1.1);
      noise(sfxBus,t,.12,.5,'lowpass',3200);noise(sfxBus,t+.02,1.6,.35,'lowpass',420,.6);for(let k=0;k<10;k++)noise(sfxBus,t+.25+Math.random()*.9,.02,.05+Math.random()*.05,'bandpass',1200+Math.random()*2500,3)},
    // tek çarpışma turu için karışık savaş sesi
    battle(la,ld,big){if(!SET.sfx||!ctx())return;const r=Math.random();this.rifle(3+Math.floor(Math.random()*4));
      if(r<.45)this.clash(la+ld);else if(r<.75)this.cannon(.08);else this.bomb(.1);if(big)this.bomb(.25)},
    // madalya: parlak çan + küçük boru
    medal(){if(!SET.sfx||!ctx())return;const t=ac.currentTime;[84,88,91,96].forEach((m,k)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=F(m);env(g,t+k*.07,.003,.13,0,.6);o.connect(g);g.connect(sfxBus);o.start(t+k*.07);o.stop(t+k*.07+.7)});brass(sfxBus,t+.28,72,.35,.06)},
    // fetih: kısa zafer borusu + davul
    win(){if(!SET.sfx||!ctx())return;const t=ac.currentTime;timp(sfxBus,t,38,.35);[[67,0,.18],[72,.12,.18],[76,.24,.18],[79,.36,.5]].forEach(([m,s,d])=>{brass(sfxBus,t+s,m,d,.09);brass(sfxBus,t+s,m-12,d,.05)});crash(sfxBus,t+.36,.06)},
    // saldırı püskürtüldü: inen, kırık boru
    repel(){if(!SET.sfx||!ctx())return;const t=ac.currentTime;[[69,0,.3],[68,.3,.3],[67,.6,.3],[62,.9,.9]].forEach(([m,s,d])=>{horn(sfxBus,t+s,m,d,.1);horn(sfxBus,t+s,m-12,d,.05)});timp(sfxBus,t+.9,33,.4)},
    // oyun sonu: büyük zafer fanfarı / ağır yenilgi marşı
    victory(){if(!SET.sfx||!ctx())return;const out=ac.createGain();if(!SET.sfx)return;out.gain.value=SET.sv;out.connect(master);stop(.6);const t=ac.currentTime+.05,b=.42;
      for(let k=0;k<8;k++)snare(out,t+k*b/4,.04+k*.01);timp(out,t+b*2,38,.5);crash(out,t+b*2,.18);
      [[62,2,.5],[66,2.5,.5],[69,3,.5],[74,3.5,1.5],[72,5,.5],[74,5.5,.5],[78,6,3]].forEach(([m,s,d])=>{brass(out,t+s*b,m,d*b,.12);brass(out,t+s*b,m-12,d*b,.07)});
      pad(out,t+b*6,[50,57,62,66,69,74],b*4,.08);timp(out,t+b*6,26,.7);crash(out,t+b*6,.22);for(let k=0;k<6;k++)timp(out,t+b*6.5+k*b/3,38,.2+k*.05);
      setTimeout(()=>{try{out.gain.setTargetAtTime(0,ac.currentTime,.5);setTimeout(()=>out.disconnect(),2500)}catch(e){}},b*11*1000)},
    defeat(){if(!SET.sfx||!ctx())return;const out=ac.createGain();if(!SET.sfx)return;out.gain.value=SET.sv;out.connect(master);stop(.6);const t=ac.currentTime+.05,b=.6;
      [0,1,2].forEach(k=>timp(out,t+k*b,31,.45));pad(out,t,[38,45,50,53],b*6,.06);
      [[62,0,1],[60,1,.5],[58,1.5,.5],[57,2,1.5],[55,3.5,.5],[53,4,.5],[50,4.5,2.5]].forEach(([m,s,d])=>{horn(out,t+s*b,m,d*b*.95,.12);horn(out,t+s*b,m-12,d*b*.95,.06)});
      timp(out,t+b*4.5,26,.6);setTimeout(()=>{try{out.gain.setTargetAtTime(0,ac.currentTime,.6);setTimeout(()=>out.disconnect(),3000)}catch(e){}},b*8*1000)}
  };
  // telefon titreşimi reddederse (sayfaya henüz dokunulmadıysa) false döner
  const vib=ms=>{if(SET.vib&&navigator.vibrate)try{return navigator.vibrate(ms)}catch(e){}};
  document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend().catch(()=>{});else ac.resume().catch(()=>{})});
  addEventListener('pointerdown',()=>{if(ac&&ac.state==='suspended')ac.resume().catch(()=>{})},true);
  return{attach,ctx,vol,play,stop,intro,stopIntro,S,vib,get chat(){return chatBus},get on(){return!!ac}}})();
// her düğmeye dokunuşta kısa tık sesi
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button,summary,.svgo');if(b&&!b.disabled){HZA.ctx();HZA.S.tap()}},true);
