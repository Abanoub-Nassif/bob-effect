import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:820},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5173/');await p.waitForTimeout(3500);await p.click('#all');await p.waitForTimeout(900);await p.screenshot({path:'/tmp/home_grid.png'});console.log(errs);await b.close();
