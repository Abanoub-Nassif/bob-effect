import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:700},deviceScaleFactor:1.5});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.screenshot({path:'/tmp/nv1.png',clip:{x:0,y:620,width:360,height:80}});
await p.click('#me');await p.waitForTimeout(1800);await p.screenshot({path:'/tmp/nv2.png',clip:{x:0,y:620,width:360,height:80}});
const n=await p.$$eval('.nav button',e=>e.map(x=>x.textContent.trim()||'+'));console.log(n);
await p.click('#nh');await p.waitForTimeout(500);const n2=await p.$$eval('.nav button',e=>e.map(x=>x.textContent.trim()||'+'));console.log(n2,errs);await b.close();
