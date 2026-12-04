import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:360,height:820}});
await p.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,convertFileSrc:x=>'/t.mp4',Plugins:{NativeEditor:{pickVideo:async()=>({path:'/d/t.mp4',name:'t.mp4'}),getAppInfo:async()=>({version:'1'}),addListener:async()=>({remove(){}})}}}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.click('#fb');await p.waitForTimeout(1500);
const sets=[['fx','glitch'],['fx','rgb'],['fx','shake'],['fx','zoom'],['fx','vhs'],['fx','bw'],['fx','vignette'],['flash'],['pixel'],['wave'],['glass'],['retouch']];
const tiles=await p.$$eval('#tt button',e=>e.map(x=>x.textContent.trim()));console.log(tiles);
let i=0;
for(const [t,kind] of sets){
 const idx={fx:tiles.indexOf('إفكتات'),flash:tiles.indexOf('فلاش'),pixel:tiles.indexOf('بكسل'),wave:tiles.indexOf('موجة'),glass:tiles.indexOf('ليكويد جلاس'),retouch:tiles.indexOf('ريتاتش الوش')}[t]+1;
 await p.click(`#tt button:nth-child(${idx})`);await p.waitForTimeout(250);
 if(kind)await p.click(`[data-k="${kind}"]`);
 await p.fill('#fa','0');await p.fill('#fb','5');
 await p.evaluate(()=>{const i=document.querySelector('#fp');i.value=1;i.dispatchEvent(new Event('input'))});
 await p.click('#fg');await p.waitForTimeout(400);
 console.log(t,kind||'',await p.$eval('#fe',e=>e.textContent),await p.$eval('.fxc',e=>e.style.visibility));
 await p.$eval('.sheet .x',e=>e.click());await p.waitForTimeout(150);
 await (await p.$('#bx')).screenshot({path:`/tmp/fx${i++}.png`});
 // remove effect: reopen sheet not needed; clear via state hack
 await p.evaluate(()=>{});
 await p.click(`#tt button:nth-child(${idx})`);await p.waitForTimeout(200);await p.click('[data-fi="0"]');await p.waitForTimeout(100);await p.$eval('.sheet .x',e=>e.click());
}
await b.close();
