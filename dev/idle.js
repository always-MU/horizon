const {chromium}=require('/opt/node22/lib/node_modules/playwright');
async function mk(b,name,ctx){ctx=ctx||await b.newContext({viewport:{width:390,height:800}});await ctx.addInitScript(()=>{window.__hzIdle=6000});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(name+': '+e.message));p.errs=errs;p.ctx=ctx;
 await p.goto('http://localhost:8798/webtest.html');await p.waitForTimeout(5100);await p.click('#bGuest');await p.waitForTimeout(400);return p}
const st=pg=>pg.evaluate(()=>{const s=window.__hz.st;return s&&{cur:s.cur,phase:s.phase,setup:s.setup,turn:s.turn,miss:s.miss,alive:s.players.map(p=>(p.alive?'+':'-')+(p.ai?'*':'')+p.name),win:s.winner,log:s.log[0]}});
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const A=await mk(b,'A');let B=await mk(b,'B');
await A.click('#mOnline');await A.fill('#hName','Ufuk');await A.click('#hN [data-n="3"]');await A.click('#hDeal [data-v=random]');
await A.click('#hCreate');await A.waitForTimeout(800);const code=(await A.textContent('#lCode')).trim();
await B.click('#mJoin');await B.fill('#jCode',code);await B.fill('#jName','Eşim');await B.click('#jGo');for(let k=0;k<30;k++){await B.waitForTimeout(500);if(await A.evaluate(()=>!/bekleniyor/.test(document.getElementById('lSlots').textContent)))break}
await A.click('#lStart');await A.waitForTimeout(1500);
// B "uygulamayı kapatır"
await B.close();console.log('B closed');
const t0=Date.now();let reopened=false;
while(Date.now()-t0<75000){const s=await st(A);
  if(s.win!=null){console.log('WIN',JSON.stringify(s));break}
  if(s.cur===0){await A.evaluate(()=>{const s=window.__hz.st;if(s.reserve>0){const i=s.owner.indexOf(0);document.querySelector(`.reg[data-i="${i}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
    await A.click('[data-a=all]',{timeout:500}).catch(()=>{});await A.waitForTimeout(200);await A.click('[data-a=toFort]',{timeout:300}).catch(()=>{});await A.waitForTimeout(150);await A.click('[data-a=end]',{timeout:300}).catch(()=>{});await A.waitForTimeout(200);await A.click('#iBtns .pri',{timeout:300}).catch(()=>{})}
  if(!reopened&&s.miss&&s.miss[1]>=2){reopened=true;B=await mk(b,'B2',B.ctx);console.log('B reopened; resume banner visible:',await B.isVisible('#mBack'));await B.click('#mBack');await B.waitForTimeout(2500);console.log('B rejoined',JSON.stringify(await st(B)), 'setup hidden', await B.evaluate(()=>document.getElementById('setup').style.display));await B.close();console.log('B closed again')}
  console.log(((Date.now()-t0)/1000|0)+'s',JSON.stringify(s));await A.waitForTimeout(2000)}
console.log(JSON.stringify(A.errs));await b.close()})();
