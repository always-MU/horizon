const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:390,height:820}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(4600);await p.click('#bGuest');await p.click('#mLocal');
await p.click('#segMap [data-m=ru]');await p.click('#segDeal [data-v=random]');await p.click('#bStart');await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=window.__hz.st;const i=s.owner.findIndex(o=>o===0);document.querySelector(`.reg[data-i="${i}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true}))});
await p.click('[data-a=all]').catch(()=>{});
for(let k=0;k<40;k++){await p.waitForTimeout(250);await p.screenshot({path:`fx${k%40}.png`})}
console.log(JSON.stringify(errs));await b.close()})();
