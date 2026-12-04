import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:820},deviceScaleFactor:2});
await p.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,convertFileSrc:x=>'/t.mp4',Plugins:{NativeEditor:{pickVideo:async()=>({path:'/d/t.mp4',name:'t.mp4'}),getAppInfo:async()=>({version:'1'}),addListener:async()=>({remove(){}})}}}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.click('#fb');await p.waitForTimeout(1500);
const tiles=await p.$$eval('#tt button',e=>e.map(x=>x.textContent.trim()));
const open=async n=>{await p.click(`#tt button:nth-child(${tiles.indexOf(n)+1})`);await p.waitForTimeout(250)};
const add=async(py,px,txt)=>{if(txt!==undefined)await p.fill('#tx',txt);await p.evaluate(([a,b])=>{for(const [id,v] of [['#py',a],['#px',b],['#ia',-1],['#ib',5]]){const i=document.querySelector(id);i.value=v;i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'))}},[py,px]);await p.click('#ig');await p.waitForTimeout(200);await p.$eval('.sheet .x',e=>e.click())};

await open('مؤثرات وموسيقى');
await p.click('#sg [data-n="whoosh"]');await p.click('#sa');await p.waitForTimeout(200);
await p.click('#sg [data-n="coin"]');await p.click('#sa');await p.waitForTimeout(300);
console.log(await p.evaluate(()=>document.querySelectorAll('#sl label').length));
await p.screenshot({path:'/tmp/sfx.png'});await b.close();
