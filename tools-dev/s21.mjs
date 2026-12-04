import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:820},deviceScaleFactor:2});
await p.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,convertFileSrc:x=>'/t.mp4',Plugins:{NativeEditor:{pickVideo:async()=>({path:'/d/t.mp4',name:'t.mp4'}),getAppInfo:async()=>({version:'1'}),
 addListener:async()=>({remove(){}}),transcribe:async()=>({segments:[{a:0,b:1.5,t:'أهلاً بيكم'},{a:1.5,b:3,t:'نبدأ'}]})}}}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.click('#fb');await p.waitForTimeout(1500);await p.click('#tt button:nth-child(2)');await p.waitForTimeout(300);
await p.click('#auto');await p.waitForTimeout(800);
await p.fill('[data-t="0"]','أهلاً بيكم يا جماعة');await p.fill('[data-b="1"]','4.5');await p.dispatchEvent('[data-b="1"]','change');
await p.evaluate(()=>document.querySelector('#l').scrollIntoView());await p.waitForTimeout(300);
console.log(await p.evaluate(()=>[...document.querySelectorAll('.ct')].map(e=>e.value)),await p.$eval('[data-b="1"]',e=>e.value));
await p.screenshot({path:'/tmp/ce.png'});await b.close();
