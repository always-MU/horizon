const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:390,height:800},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(800);
await p.screenshot({path:'/home/user/build/s1.png'});
await p.waitForTimeout(4600);await p.click('#bGuest');await p.click('#mLocal');await p.click('#bStart');await p.waitForTimeout(1500);
await p.screenshot({path:'/home/user/build/s2.png'});
// landscape full map
await p.setViewportSize({width:900,height:420});await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('zout').click());await p.evaluate(()=>{for(let i=0;i<5;i++)document.getElementById('zout').click()});await p.waitForTimeout(300);
await p.screenshot({path:'/home/user/build/s3.png'});
console.log(JSON.stringify(errs));
await b.close()})();
