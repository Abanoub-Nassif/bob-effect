import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:360,height:820}});
await p.addInitScript(()=>{const log=window.__log=[];window.Capacitor={isNativePlatform:()=>true,convertFileSrc:x=>'/t.mp4',Plugins:{NativeEditor:{pickVideo:async()=>({path:'/d/t.mp4',name:'t.mp4'}),
 clearFrames:async()=>{},writeFrame:async o=>log.push(o.index),addListener:async()=>({remove(){}}),exportVideo:async o=>{log.push(JSON.stringify(o));return {path:'/x.mp4',bytes:1000}},saveToGallery:async()=>({where:'Movies'}),getAppInfo:async()=>({version:'1'})}}}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.click('#fb');await p.waitForTimeout(1500);
await p.click('#tt button:nth-child(4)');await p.waitForTimeout(500);
await p.fill('#a','1');await p.fill('#b','4');await p.click('#ap');await p.waitForTimeout(300);
console.log('t',await p.$eval('video',v=>v.currentTime));
await p.click('.sheet .x');await p.click('#tt button:nth-child(5)');await p.fill('.sheet input','0.5').catch(()=>{});await p.evaluate(()=>{const i=document.querySelector('.sheet input');i.value=.5;i.dispatchEvent(new Event('input'))});
await p.click('.sheet .x');
await p.click('#tt button:nth-child(2)');await p.fill('#t','hi');await p.fill('#a','1');await p.fill('#b','3');await p.click('#man');await p.click('.sheet .x');
await p.click('#ex');await p.waitForTimeout(3000);
const l=await p.evaluate(()=>window.__log);console.log(l.length,l[0],l[l.length-1]);
await b.close();
