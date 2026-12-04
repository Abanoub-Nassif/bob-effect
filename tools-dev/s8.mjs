import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:700},deviceScaleFactor:1.5});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);await p.click('#me');await p.waitForTimeout(2500);await p.screenshot({path:'/tmp/u1.png'});
await p.route('**/api.github.com/**',r=>r.fulfill({json:{tag_name:'v0.3.0',body:'- كابشن تلقائي\n- تصدير أسرع',assets:[{name:'1-BobMontag-0.3.0.apk',size:7300000,browser_download_url:'https://github.com/Abanoub-Nassif/bob-montag/releases/download/v0.3.0/x.apk'}]}}));
await p.click('#ub');await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/u2.png'});console.log(errs);await b.close();
