import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:780},deviceScaleFactor:2});
await p.route('https://api.github.com/**',r=>r.fulfill({json:{tag_name:'v0.9.0',body:'نسخة تجريبية\n- تحسينات',assets:[{name:'BobMontag.apk',size:104000000,browser_download_url:'https://github.com/Abanoub-Nassif/bob-montag/releases/download/v0.9.0/BobMontag.apk'}]}}));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);
await p.evaluate(()=>document.querySelector('#tsec').scrollIntoView());await p.waitForTimeout(500);await p.screenshot({path:'/tmp/s_grid.png'});
await p.click('#me');await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/s_upd.png'});
await b.close();
