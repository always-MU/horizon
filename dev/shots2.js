const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:390,height:820},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(900);
await p.waitForTimeout(4600);await p.screenshot({path:'r1.png'});
await p.click('#bGuest');await p.waitForTimeout(300);await p.screenshot({path:'r2.png'});
await p.click('#mLocal');await p.waitForTimeout(200);await p.screenshot({path:'r3.png'});
await p.click('#bStart');await p.waitForTimeout(1500);await p.screenshot({path:'r4.png'});
console.log(JSON.stringify(errs));await b.close()})();
