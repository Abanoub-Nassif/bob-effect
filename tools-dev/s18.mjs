import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:820}});
await p.addInitScript(()=>{const log=window.__log=[];window.Capacitor={isNativePlatform:()=>true,convertFileSrc:x=>'/t.mp4',Plugins:{NativeEditor:{pickVideo:async()=>({path:'/d/t.mp4',name:'t.mp4'}),
 clearFrames:async()=>{},writeFrame:async()=>{},addListener:async()=>({remove(){}}),exportVideo:async o=>{log.push(JSON.stringify(o));return {path:'/x.mp4',bytes:1}},saveToGallery:async()=>({where:'M'}),getAppInfo:async()=>({version:'1'})}}}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.click('#fb');await p.waitForTimeout(1500);
await p.click('#tt button:nth-child(3)');await p.waitForTimeout(400);
await p.fill('#ra','1');await p.fill('#rb','3');await p.click('#rg');
console.log(await p.$$eval('#rl2 label',e=>e.map(x=>x.textContent.trim())));
await p.click('.sheet .x');await p.click('#tt button:nth-child(2)');await p.fill('#t','x');await p.fill('#a','0');await p.fill('#b','5');await p.click('#man');await p.click('.sheet .x');
await p.click('#ex');await p.waitForTimeout(2500);console.log((await p.evaluate(()=>window.__log)).slice(-1)[0]);await b.close();
