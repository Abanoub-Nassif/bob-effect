import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:820},deviceScaleFactor:2});
await p.addInitScript(()=>{const log=window.__log=[];window.Capacitor={isNativePlatform:()=>true,convertFileSrc:x=>'/t.mp4',Plugins:{NativeEditor:{pickVideo:async()=>({path:'/d/t.mp4',name:'t.mp4'}),
 clearFrames:async()=>{},writeFrame:async()=>{},addListener:async()=>({remove(){}}),exportVideo:async o=>{log.push(JSON.stringify(o));return {path:'/x.mp4',bytes:1}},saveToGallery:async()=>({where:'M'}),getAppInfo:async()=>({version:'1'})}}}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.click('#fb');await p.waitForTimeout(1500);
await p.click('#tt button:nth-child(7)');await p.waitForTimeout(400);
await p.click('[data-r="9:16"]');await p.fill('#pan','0.2').catch(()=>{});await p.evaluate(()=>{const i=document.querySelector('#pan');i.value=.2;i.dispatchEvent(new Event('input'))});
await p.click('[data-l="15"]');await p.waitForTimeout(500);
console.log('box',await p.$eval('#bx',e=>{const r=e.getBoundingClientRect();return [r.width,r.height]}),await p.$eval('video',v=>v.style.objectPosition));
await p.screenshot({path:'/tmp/reel.png'});
await p.click('.sheet .x');await p.click('#tt button:nth-child(2)');await p.fill('#t','x');await p.fill('#a','0');await p.fill('#b','5');await p.click('#man');await p.click('.sheet .x');
await p.click('#ex');await p.waitForTimeout(2500);console.log((await p.evaluate(()=>window.__log)).slice(-1)[0]);await b.close();
