import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
await p.goto('http://localhost:5173');await p.waitForTimeout(5000);await p.screenshot({path:'/tmp/h2.png',clip:{x:0,y:700,width:390,height:144}});await b.close();
