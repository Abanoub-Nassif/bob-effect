import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-fake-ui-for-media-stream']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5173');await p.waitForTimeout(3500);await p.screenshot({path:'/tmp/n3-home.png'});
await p.click('#n');await p.waitForTimeout(500).catch(()=>{});
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#n').catch(()=>{})]).catch(()=>[null]);
if(fc)await fc.setFiles('/tmp/clip.mp4');
await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/n3-editor.png'});console.log(errs);await b.close();
