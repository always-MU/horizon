const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:390,height:820},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(4600);await p.click('#bGuest');await p.click('#mLocal');await p.click('#bStart');await p.waitForTimeout(1200);
await p.screenshot({path:'L1.png'});
await p.evaluate(()=>{const h=window.__hz;for(let k=0;k<90;k++){const s=h.st;if(s.phase!=='capital'&&s.phase!=='claim')break;if(s.cur===0)document.querySelector('[data-a=auto]').click()}});
await p.waitForTimeout(30000);
await p.screenshot({path:'L2.png'});
await p.evaluate(()=>{const s=window.__hz.st;const i=s.owner.findIndex((o,i)=>o===0&&window.__hz.ADJA[i].some(j=>s.owner[j]!==0));document.querySelector(`.reg[data-i="${i}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true}))});
await p.click('[data-a=all]').catch(()=>{});await p.waitForTimeout(8000);
await p.screenshot({path:'L3.png'});
const s=await p.evaluate(()=>{const s=window.__hz.st;return{ph:s.phase,cur:s.cur,setup:s.setup}});console.log(JSON.stringify(s));
// zoomed-out overview
await p.evaluate(()=>{for(let i=0;i<8;i++)document.getElementById('zout').click()});await p.waitForTimeout(300);await p.screenshot({path:'L4.png'});
console.log(JSON.stringify(errs));await b.close()})();
