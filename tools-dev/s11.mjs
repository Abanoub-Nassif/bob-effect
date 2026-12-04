import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
for(const [w,h] of [[360,820],[320,640],[412,915]]){
const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1.972});
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
const r=await p.$eval('.fab .fr',e=>{const r=e.getBoundingClientRect();return [r.width,r.height]});console.log(w+'x'+h,'fab',r);
if(w===360){await p.screenshot({path:'/tmp/mine_home.png'});await p.click('#me');await p.waitForTimeout(1500);console.log('upd',await p.$eval('.fab .fr',e=>{const r=e.getBoundingClientRect();return [r.width,r.height]}))}
await p.close()}
await b.close();
