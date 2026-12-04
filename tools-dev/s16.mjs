import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:820},deviceScaleFactor:2});
await p.addInitScript(()=>{const log=window.__log=[];window.Capacitor={isNativePlatform:()=>true,convertFileSrc:x=>'/t.mp4',Plugins:{NativeEditor:{pickVideo:async()=>({path:'/d/t.mp4',name:'t.mp4'}),
 clearFrames:async()=>{},writeFrame:async o=>log.push(o.index),addListener:async()=>({remove(){}}),exportVideo:async o=>{log.push(JSON.stringify(o));return {path:'/x.mp4',bytes:1000}},saveToGallery:async()=>({where:'Movies'}),getAppInfo:async()=>({version:'1'})}}}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.click('#fb');await p.waitForTimeout(1500);
await p.click('#tt button:nth-child(4)');await p.waitForTimeout(500);
for(const [a,c] of [[1,2],[3,3.5],[1.8,2.4]]){await p.fill('#ca',''+a);await p.fill('#cb',''+c);await p.click('#cd')}
console.log('cuts',await p.$$eval('#cl label',e=>e.map(x=>x.textContent.trim())));
await p.screenshot({path:'/tmp/cuts.png'});
await p.click('.sheet .x');
await p.click('#tt button:nth-child(2)');await p.fill('#t','hi');await p.fill('#a','0');await p.fill('#b','5');await p.click('#man');await p.click('.sheet .x');
await p.click('#ex');await p.waitForTimeout(3000);
const l=await p.evaluate(()=>window.__log);console.log(l.length,l[l.length-1]);
await b.close();
