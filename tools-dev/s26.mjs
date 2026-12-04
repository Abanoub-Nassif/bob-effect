import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:400,height:700}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log('C',m.text()));
await p.goto('http://localhost:5174/tools-dev/blank.html');
await p.evaluate(async()=>{const {drawItems}=await import('/src/items.js');const cv=document.createElement('canvas');cv.width=400;cv.height=700;document.body.append(cv);const c=cv.getContext('2d');c.fillStyle='#223';c.fillRect(0,0,400,700);
 const T=['orbit','rings','cubes','carousel'];T.forEach((type,i)=>{try{drawItems(c,400,700,1,[{type,t:'سفر، أكل، رياضة، موسيقى',a:0,b:5,x:.5,y:.15+i*.25,size:.3,color:'#f7d28d'}])}catch(e){console.log(type,'ERR',e.message)}})});
await p.screenshot({path:'/tmp/scn2.png'});await b.close();
