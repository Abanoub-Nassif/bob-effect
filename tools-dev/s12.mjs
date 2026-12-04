import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:360,height:820}});
await p.addInitScript(()=>{const log=window.__log=[];window.Capacitor={isNativePlatform:()=>true,convertFileSrc:x=>'/t.mp4',Plugins:{NativeEditor:{
 pickVideo:async()=>({path:'/data/x/t.mp4',name:'t.mp4'}),clearFrames:async o=>log.push(['clear']),writeFrame:async o=>log.push(['frame',o.index,o.data.length]),
 addListener:async()=>({remove(){}}),exportVideo:async o=>{log.push(['export',JSON.stringify(o)]);return {path:'/x.mp4',bytes:123456}},saveToGallery:async o=>({where:'Movies/BobMontag'}),getAppInfo:async()=>({version:'0.2.5'})}}}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.click('#fb');await p.waitForTimeout(1500);
console.log('video src',await p.$eval('video',v=>v.src+' dur '+v.duration));
await p.click('#ex');await p.waitForTimeout(6000);
const l=await p.evaluate(()=>window.__log);console.log(l.length,JSON.stringify(l.slice(0,3)),JSON.stringify(l.slice(-1)));
console.log('toast',await p.$$eval('.toast',e=>e.map(x=>x.textContent)));
await b.close();
