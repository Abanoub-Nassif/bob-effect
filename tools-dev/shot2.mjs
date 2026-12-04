import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:740},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5173');await p.waitForTimeout(1000);await p.screenshot({path:'/tmp/n1-home.png'});
await p.setInputFiles('input[type=file]',[]).catch(()=>{});
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#n')]);await fc.setFiles('/tmp/f/../clip.mp4');await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/n2-editor.png'});
// min tap target audit
const small=await p.evaluate(()=>[...document.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect();return [e.className||e.id,Math.round(r.width),Math.round(r.height)]}).filter(x=>x[2]<44||x[1]<44));
console.log(errs,JSON.stringify(small));await b.close();
