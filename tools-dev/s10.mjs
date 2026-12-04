import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:820},deviceScaleFactor:1.972});
await p.goto('http://localhost:5173/');await p.waitForTimeout(3300);await p.screenshot({path:'/tmp/mine_home.png'});await b.close();
