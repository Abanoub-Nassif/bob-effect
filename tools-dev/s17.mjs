import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:820}});
await p.addInitScript(()=>{const log=window.__log=[];window.Capacitor={isNativePlatform:()=>true,convertFileSrc:x=>'/t.mp4',Plugins:{NativeEditor:{pickVideo:async()=>({path:'/d/t.mp4',name:'t.mp4'}),
 audioEnvelope:async()=>{const e=[];for(let i=0;i<300;i++){const t=i*.02;e.push((t>1&&t<2.5)||(t>4&&t<4.3)?0.001:0.1)}return {env:e,stepMs:20}},
 clearFrames:async()=>{},writeFrame:async()=>{},addListener:async()=>({remove(){}}),exportVideo:async o=>{log.push(JSON.stringify(o));return {path:'/x.mp4',bytes:1}},saveToGallery:async()=>({where:'M'}),getAppInfo:async()=>({version:'1'})}}}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.click('#fb');await p.waitForTimeout(1500);
console.log(await p.$$eval('#tt button',e=>e.map(x=>x.textContent.trim())));
await p.click('#tt button:nth-child(6)');await p.waitForTimeout(400);
await p.click('#fd');await p.waitForTimeout(500);console.log(await p.$eval('#rs2',e=>e.textContent));
await p.click('#ap');await p.click('.sheet .x');await p.click('#ex');await p.waitForTimeout(1500);
console.log((await p.evaluate(()=>window.__log))[0]);await b.close();
