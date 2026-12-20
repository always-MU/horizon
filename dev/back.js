const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:390,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(500);
await p.waitForTimeout(4600);await p.click('#bGuest');await p.click('#mLocal');await p.click('#bStart');await p.waitForTimeout(800);
await p.goBack({timeout:3000}).catch(()=>{});await p.waitForTimeout(500);
console.log(p.url(), await p.isVisible('#ovInfo'), await p.textContent('#iTitle'));
await p.goBack({timeout:3000}).catch(()=>{});await p.waitForTimeout(500);console.log(p.url(), await p.isVisible('#ovInfo'));
console.log(JSON.stringify(errs));await b.close()})();
