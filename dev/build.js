// node dev/build.js: dev/ kaynaklarından index.html ve maps.js üretir.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.join(__dirname,'..'),src=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const maps=require('./pack.js')(JSON.parse(src('maps.json')));
fs.writeFileSync(path.join(root,'maps.js'),maps);
const cfg=fs.readFileSync(path.join(__dirname,'fbconfig.json'),'utf8').trim();
const put=(s,mark,text)=>{if(!s.includes(mark))throw Error('Bulunamadı: '+mark);return s.replace(mark,()=>text)};
let s=src('src.html');
s=put(s,'/*ENGINE*/',['audio.js','civs.js','tilt.js','crew.js','engine.js','net.js','menu.js','social.js'].map(src).join('\n'));
s=put(s,'/*TANK*/','data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'tank.webp')).toString('base64'));
s=put(s,'/*ICON*/','data:image/jpeg;base64,'+fs.readFileSync(path.join(__dirname,'icon.jpg')).toString('base64'));
s=put(s,'/*MAPV*/',crypto.createHash('sha1').update(maps).digest('hex').slice(0,10));
s=put(s,'<!--WEBFB-->',put(src('webfb.html'),'/*FBCONFIG*/',cfg));
s=put(s,'</body>','<script>if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(()=>{})}</script></body>');
s=put(s,'<link rel="icon"','<link rel="manifest" href="manifest.json"><meta name="theme-color" content="#0d0f0c"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black"><link rel="apple-touch-icon" href="icon-512.png?v=3"><link rel="icon"');
fs.writeFileSync(path.join(root,'index.html'),s);
console.log('index.html',s.length>>10,'KB, maps.js',maps.length>>10,'KB');
