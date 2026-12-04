import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:820},deviceScaleFactor:2});
await p.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,convertFileSrc:x=>'/t.mp4',Plugins:{NativeEditor:{pickVideo:async()=>({path:'/d/t.mp4',name:'t.mp4'}),
 addListener:async(n,f)=>{if(n==='captionProgress'){setTimeout(()=>f({stage:'audio'}),50);setTimeout(()=>f({stage:'run'}),400)}return {remove(){}}},
 transcribe:async o=>{window.__tr=o;await new Promise(r=>setTimeout(r,900));return {segments:[{a:0,b:1.5,t:'أهلاً بيكم في القناة'},{a:1.5,b:3,t:'نبدأ الفيديو'}]}}}}}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.click('#fb');await p.waitForTimeout(1500);
console.log(await p.$$eval('#tt button',e=>e.map(x=>x.textContent.trim())));
await p.click('#tt button:nth-child(2)');await p.waitForTimeout(600);
await p.click('[data-m=base]');await p.click('[data-d=ar]');await p.click('[data-s=gold]');await p.click('#auto');await p.waitForTimeout(1800);
console.log('tr args',JSON.stringify(await p.evaluate(()=>window.__tr)),await p.$eval('#st2',e=>e.textContent));
await p.evaluate(()=>document.querySelector('video').currentTime=0.5);await p.waitForTimeout(500);
await p.screenshot({path:'/tmp/cap.png'});await b.close();
