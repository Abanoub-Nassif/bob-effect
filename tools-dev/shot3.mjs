import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:360,height:740},deviceScaleFactor:2,acceptDownloads:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('http://localhost:5173');await p.waitForTimeout(2600);await p.screenshot({path:'/tmp/m1-home.png'});
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#n')]);await fc.setFiles('/tmp/clip.mp4');await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/m2-editor.png'});
await p.click('.tools .tool:first-child');await p.waitForTimeout(800);await p.screenshot({path:'/tmp/m3-mapsheet.png'});
await p.fill('#ovst','1');await p.fill('#ovdu','4');await p.click('#ad');await p.waitForTimeout(600);
// scrub into overlay
await p.evaluate(()=>{const v=document.querySelector('video');v.currentTime=2.2});await p.waitForTimeout(700);await p.screenshot({path:'/tmp/m4-overlay.png'});
// switch to full mode
await p.click('.tools .tool:first-child');await p.waitForTimeout(500);await p.click('#md button[data-m=full]');await p.click('#ad');await p.evaluate(()=>{document.querySelector('video').currentTime=3.2});await p.waitForTimeout(700);await p.screenshot({path:'/tmp/m5-full.png'});
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.click('#ex')]);await dl.saveAs('/tmp/export.'+dl.suggestedFilename().split('.').pop());console.log(dl.suggestedFilename());
console.log(errs);await b.close();
