import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('http://localhost:5173');await p.waitForTimeout(800);await p.screenshot({path:'/tmp/s1-home.png'});
await p.click('.nav button:last-child');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/s4-updates.png'});await p.goto('http://localhost:5173');await p.waitForTimeout(500);await p.click('#m');await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/s2-globe.png'});
await p.click('#gp');await p.waitForTimeout(3000);await p.screenshot({path:'/tmp/s3-flight.png'});
console.log(errs);await b.close();
