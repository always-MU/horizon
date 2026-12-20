const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(4600);await p.click('#bGuest');await p.click('#mLocal');
await p.click('#segDeal [data-v=random]');await p.click('#bStart');await p.waitForTimeout(1500);
const tap=i=>p.evaluate(i=>document.querySelector(`.reg[data-i="${i}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true})),i);
const mine=await p.evaluate(()=>{const s=window.__hz.st;return s.owner.map((o,i)=>o===0?i:-1).filter(i=>i>=0)});
await p.evaluate(i=>window.__hz.st&&0,0);
// focus camera on first owned
await p.evaluate(i=>{camTo?0:0},0);
await tap(mine[0]);await p.waitForTimeout(150);await tap(mine[0]);await p.waitForTimeout(250);await p.screenshot({path:'A1.png'});
await p.waitForTimeout(400);await p.screenshot({path:'A2.png'});
await p.click('[data-a=all]').catch(()=>{});await p.waitForTimeout(12000);
// now my turn reinforce probably; place all then attack phase
let s=await p.evaluate(()=>({ph:window.__hz.st.phase,cur:window.__hz.st.cur,setup:window.__hz.st.setup}));console.log(JSON.stringify(s));
const src=await p.evaluate(()=>{const s=window.__hz.st,A=window.__hz.ADJA;return s.owner.findIndex((o,i)=>o===0&&A[i].some(j=>s.owner[j]!==0))});
if(s.ph==='reinforce'){await tap(src);await p.click('[data-a=all]').catch(()=>{});await p.waitForTimeout(800)}
s=await p.evaluate(()=>({ph:window.__hz.st.phase}));console.log(JSON.stringify(s));
await tap(src);await p.waitForTimeout(1500);await p.screenshot({path:'A3.png'});
const tgt=await p.evaluate(i=>{const s=window.__hz.st,A=window.__hz.ADJA;return A[i].find(j=>s.owner[j]!==0)},src);
await tap(tgt);await p.waitForTimeout(300);await p.screenshot({path:'A4.png'});
console.log(JSON.stringify(errs));await b.close()})();
