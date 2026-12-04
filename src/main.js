import '@fontsource-variable/alexandria';
import {registerPlugin} from '@capacitor/core';
const NativeEditor=registerPlugin('NativeEditor');
const P={map:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',cap:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',speed:'<path d="M12 14l4-4M3.34 19a10 10 0 1 1 17.32 0"/>',split:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/>',vol:'<path d="M11 5 6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',home:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10"/>',folder:'<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',upd:'<circle cx="12" cy="12" r="10"/><path d="M16 12l-4-4-4 4M12 16V8"/>',hist:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l4 2"/>',play:'<path d="M6 4l14 8-14 8z" fill="currentColor"/>',pause:'<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',back:'<path d="M9 18l6-6-6-6"/>',up:'<path d="M12 19V5M5 12l7-7 7 7"/>',plus:'<path d="M12 5v14M5 12h14"/>',full:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',undo:'<path d="M3 7v6h6M3 13a9 9 0 1 0 3-7.7"/>',redo:'<path d="M21 7v6h-6M21 13a9 9 0 1 1-3-7.7"/>',flag:'<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',bolt:'<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',check:'<path d="M20 6 9 17l-5-5"/>',pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'};
const ic=(k,s=24)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;
import {Globe,countries} from './globe.js';
import {drawItems,EMOJI} from './items.js';
import {FxPreview,FX,FXLIST,src as fxSrc} from './effects.js';
import {STYLES,DIALECTS,drawCaption,previewCss} from './captions.js';
const $=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const app=document.getElementById('app');
const S={video:null,url:null,caps:[],speed:1};
const TOOLS=[['map','map','مسار على الكرة','#3a1f22','#6b3a30'],['cap','cap','كابشن','#17302c','#2f6a60'],['speed','speed','سرعة رامب','#2f2414','#6b5226'],['split','split','قص','#2a1b26','#5a2b52'],['vol','vol','الصوت','#241f35','#4a3f7a'],['sil','split','شيل السكتات','#1d2a1c','#3f7a3a'],['reel','full','ريلز من فيديو طويل','#1c2430','#3a6ea5'],['fx','bolt','إفكتات','#2b1f33','#7a3f9a'],['flash','bolt','فلاش','#33301a','#a3952f'],['pixel','full','بكسل','#1a2a33','#2f7aa3'],['wave','speed','موجة','#1a3330','#2fa39a'],['glass','map','ليكويد جلاس','#202a33','#5f8fb8'],['retouch','cap','ريتاتش الوش','#331f29','#b8567f'],['txt','cap','نص ولوجو 3D','#2a2433','#8a5fd0'],['arc','cap','تيكست على الخط','#332a1a','#c99a3a'],['stk','bolt','ستيكرز','#33231a','#d0803a'],['shp','full','أشكال 3D','#1a2833','#3a8ad0'],['sfx','bolt','مكتبة الأصوات','#2a1a33','#9a5fd0'],['studio','cap','ستوديو صوت','#1a2a2a','#3fa39a'],['fit','speed','ظبط مدة الكلام','#2a2a1a','#a3a33f'],['auto','bolt','مونتاج تلقائي','#1a2a1f','#3fd07a'],['tpl','full','قوالب جاهزة','#2a1a24','#d03f8a'],['spl','full','شاشة منقسمة','#1a2433','#3f7ad0'],['scn','full','مشاهد 3D','#1a2a33','#3fa3d0'],['car','full','كاروسيل 3D','#2a1a33','#a33fd0'],['ced','cap','تعديل الكابشن','#17302c','#2f6a60'],['mus','bolt','مزيكا','#33231a','#d0803a'],['popout','full','طالع من الكادر','#33291a','#d0a03a']];
function toast(m){const t=$(`<div class="toast">${m}</div>`);app.append(t);setTimeout(()=>t.remove(),2200)}
async function pick(){const ne=NE();if(ne){try{const r=await ne.pickVideo();newProject();S.url&&S.url.startsWith('blob:')&&URL.revokeObjectURL(S.url);S.path=r.path;S.url=window.Capacitor.convertFileSrc(r.path);S.name=r.name;editor()}catch(e){if(String(e&&e.message||e)!=='cancelled')toast('مقدرتش أفتح الفيديو')}return}
const i=document.createElement('input');i.type='file';i.accept='video/*';i.onchange=()=>{const f=i.files[0];if(!f)return;S.url&&URL.revokeObjectURL(S.url);newProject();S.path=null;S.url=URL.createObjectURL(f);S.name=f.name;editor()};i.click()}
const keptSegs=D=>{const a=S.trim?S.trim.a:0,b=S.trim?Math.min(S.trim.b,D):D;const cs=(S.cuts||[]).map(c=>[Math.max(a,c[0]),Math.min(b,c[1])]).filter(c=>c[1]>c[0]).sort((x,y)=>x[0]-y[0]);const kept=[];let p=a;for(const c of cs){if(c[0]>p)kept.push([p,c[0]]);p=Math.max(p,c[1])}if(b>p)kept.push([p,b]);
 const rs=S.ramps||[],base=S.speed||1,out=[];for(const k of kept){const pts=new Set([k[0],k[1]]);rs.forEach(r=>{if(r.a>k[0]&&r.a<k[1])pts.add(r.a);if(r.b>k[0]&&r.b<k[1])pts.add(r.b)});const ps=[...pts].sort((x,y)=>x-y);for(let i=0;i<ps.length-1;i++){const m=(ps[i]+ps[i+1])/2;const r=rs.find(r=>m>=r.a&&m<r.b);out.push([ps[i],ps[i+1],r?r.sp:base])}}return out};
const speedAt=t=>{const r=(S.ramps||[]).find(r=>t>=r.a&&t<r.b);return r?r.sp:(S.speed||1)};
const segDur=segs=>segs.reduce((q,g)=>q+(g[1]-g[0])/g[2],0);
const SNDS=[['pop','بوب'],['click','كليك'],['coin','عملة'],['ding','دينج'],['bell','جرس'],['drum','طبلة'],['glitch','جليتش'],['laser','ليزر'],['notify','إشعار'],['riser','رايزر'],['swipe','سوايب'],['whoosh','ووش']];
const mixList=(segs,T)=>{const l=(S.snd||[]).map(x=>({asset:'sounds/'+x.n+'.wav',atMs:Math.round(outAt(segs,x.t)*1000),vol:x.v}));if(S.music&&S.music.path)l.unshift({path:S.music.path,atMs:0,vol:S.music.v,loop:true,fadeMs:1500});return l};
const findSilence=(env,stepMs,thr,minMs)=>{const out=[];let st=-1;const n=env.length;for(let i=0;i<=n;i++){const q=i<n&&env[i]<thr;if(q&&st<0)st=i;if(!q&&st>=0){const a=st*stepMs,b=i*stepMs;if(b-a>=minMs){const pad=60;out.push([(a+pad)/1000,(b-pad)/1000])}st=-1}}return out.filter(x=>x[1]-x[0]>.1)};
const addCuts=list=>{const m=[...(S.cuts||[]),...list].sort((x,y)=>x[0]-y[0]);const o=[];for(const x of m){if(o.length&&x[0]<=o[o.length-1][1])o[o.length-1][1]=Math.max(o[o.length-1][1],x[1]);else o.push([x[0],x[1]])}S.cuts=o};
const outAt=(segs,t)=>{let o=0;for(const g of segs){if(t<=g[0])return o;if(t<g[1])return o+(t-g[0])/g[2];o+=(g[1]-g[0])/g[2]}return o};
const srcAt=(segs,u)=>{for(const g of segs){const l=(g[1]-g[0])/g[2];if(u<=l)return g[0]+u*g[2];u-=l}return segs.length?segs[segs.length-1][1]:0};
const cropOf=(w,h,cw,ch,x)=>{const fx=cw/w,fy=ch/h;const l=-1+x*(2-2*fx);return [l,l+2*fx,-fy,fy]};
const PK='prj';
const loadP=()=>{try{return JSON.parse(localStorage.getItem(PK)||'[]')}catch(e){return[]}};
function saveProject(){if(!S.path&&!S.ov)return;const l=loadP();S.pid=S.pid||Date.now();const o={id:S.pid,name:S.name||'مشروع خريطة',path:S.path||null,caps:S.caps,speed:S.speed,ov:S.ov||null,capStyle:S.capStyle||'cls',trim:S.trim||null,cuts:S.cuts||[],ramps:S.ramps||[],reel:S.reel||null,fx:S.fx||[],items:S.items||[],vol:S.vol==null?null:S.vol,snd:S.snd||[],music:S.music||null,studio:S.studio||0,split:S.split||null,ts:Date.now()};const i=l.findIndex(x=>x.id===o.id);if(i>=0)l[i]=o;else l.unshift(o);localStorage.setItem(PK,JSON.stringify(l.slice(0,30)))}
function newProject(){S.caps=[];S.ov=null;S.items=[];S.fx=[];S.reel=null;S.speed=1;S.ramps=[];S.cuts=[];S.trim=null;S.vol=null;S.snd=[];S.music=null;S.studio=0;S.split=null;S.pid=null;S.path=null;S.url=null;S.name=null}
function openProject(p){newProject();Object.assign(S,{pid:p.id,name:p.name,path:p.path,caps:p.caps||[],speed:p.speed||1,ov:p.ov,capStyle:p.capStyle,trim:p.trim,cuts:p.cuts||[],ramps:p.ramps||[],reel:p.reel||null,fx:p.fx||[],items:p.items||[],vol:p.vol,snd:p.snd||[],music:p.music||null,studio:p.studio||0,split:p.split||null});S.url=p.path?window.Capacitor.convertFileSrc(p.path):null;editor()}
async function openProjectSafe(p){const ne=NE();if(ne&&p&&p.path){try{if(!(await ne.fileExists({path:p.path})).exists)return toast('ملف الفيديو بتاع المشروع اتمسح')}catch(e){}}openProject(p)}
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'دلوقتي':m<60?'من '+m+' دقيقة':m<1440?'من '+Math.round(m/60)+' ساعة':'من '+Math.round(m/1440)+' يوم'};
const esc=x=>String(x).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
function projList(el,limit){const l=loadP().slice(0,limit||99);if(!l.length){el.innerHTML='<p class="sd">مفيش مشاريع لسه، ابدأ مشروع جديد</p>';return}
 el.innerHTML=l.map(p=>`<div class="pj"><button class="po" data-o="${p.id}"><i>${ic(p.path?'split':'map',20)}</i><div><b>${esc(p.name)}</b><small>${ago(p.ts)}${p.caps&&p.caps.length?' · '+p.caps.length+' كابشن':''}</small></div></button><button class="pd" data-d="${p.id}" aria-label="حذف">${ic('x',16)}</button></div>`).join('');
 el.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>openProjectSafe(loadP().find(x=>x.id==b.dataset.o)));
 el.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const old=loadP().find(x=>x.id==b.dataset.d);const ne=NE();if(ne&&old){const ps=loadP().filter(x=>x.id!=old.id);const used=new Set(ps.flatMap(x=>[x.path,x.split&&x.split.path,x.music&&x.music.path]));[old.path,old.split&&old.split.path,old.music&&old.music.path].forEach(f=>{if(f&&!used.has(f))ne.deleteMedia({path:f}).catch(()=>{})})}localStorage.setItem(PK,JSON.stringify(loadP().filter(x=>x.id!=b.dataset.d)));projList(el,limit)})}
function projects(){app.innerHTML='';const s=$(`<div class="screen"><div class="top"><div class="brand">مشاريعي</div></div><div class="scroll"><div id="pl2"></div></div>${navHTML("pj")}</div>`);app.append(s);bindNav(s);projList(s.querySelector('#pl2'))}
function about(){app.innerHTML='';let v='';const s=$(`<div class="screen"><div class="top"><div class="brand">عن التطبيق</div></div><div class="scroll"><div class="card ab"><img src="logo.png" width="64" height="64" alt=""><b>Bob Montag</b><p class="sd" id="ver"></p><p class="sd">محرر فيديو مجاني بالكامل. من غير علامة مائية، من غير حساب، والكابشن بيشتغل على جهازك من غير نت.</p></div>
<div class="sec">مفتوح المصدر</div><div class="card"><p class="sd" style="margin:0;line-height:1.9">whisper.cpp (MIT) للكابشن<br>AndroidX Media3 (Apache-2.0) للتصدير<br>Capacitor (MIT)<br>خط Alexandria (OFL)<br>خريطة العالم Natural Earth (Public Domain)</p></div>
<div class="sec">الكود</div><div class="card"><a class="lnk" href="https://github.com/Abanoub-Nassif/bob-montag" target="_blank" rel="noopener">github.com/Abanoub-Nassif/bob-montag</a></div></div>${navHTML("ab")}</div>`);app.append(s);bindNav(s);
 const ne=NE();(async()=>{let x='';try{if(ne)x=(await ne.getAppInfo()).version}catch(e){}s.querySelector('#ver').textContent=x?'الإصدار '+x:'نسخة الويب'})()}
const navHTML=a=>`<div class="nav"><button class="${a==='home'?'on':''}" id="nh"><span>${ic("home")}</span>الرئيسية</button><button class="${a==='pj'?'on':''}" id="pj"><span>${ic("folder")}</span>مشاريعي</button><button class="fab" id="fb" aria-label="مشروع جديد"><span class="fr">${ic("plus",28)}</span><em>مشروع جديد</em></button><button class="${a==='upd'?'on':''}" id="me"><span>${ic("upd")}</span>التحديثات</button><button class="${a==='ab'?'on':''}" id="ab"><span>${ic("pin")}</span>عن التطبيق</button></div>`;
const bindNav=s=>{s.querySelector('#nh').onclick=home;s.querySelector('#fb').onclick=pick;s.querySelector('#pj').onclick=projects;s.querySelector('#me').onclick=updates;s.querySelector('#ab').onclick=about;};
function home(){app.innerHTML='';const chips=[['split','قص'],['cap','كابشن'],['speed','سرعة'],['vol','صوت'],['map','خريطة']].map(([k,l])=>`<button class="chp" data-k="${k}">${ic(k,16)}${l}</button>`).join('');
const s=$(`<div class="screen hm"><div class="scroll hs">
<div class="hd"><div class="br"><img src="logo.png" alt="" width="34" height="34">Bob Montag</div><span class="pill">مجاني بالكامل</span></div>
<div class="gr">مساء الفل</div><h1 class="gt">يلا نعمل فيديو يبهر</h1>
<div class="two"><button class="c2 g" id="n"><span class="bd">بلاش</span><i class="sq">${ic("split",26)}</i><h3>مونتاج بنفسك</h3><p>كل أدوات المونتاج في إيدك بلاش</p><span class="b1">ابدأ بلاش ▸</span></button>
<button class="c2 v" id="m"><span class="bd">جديد</span><i class="ring">${ic("map",24)}</i><h3>رحلة على الخريطة</h3><p>طيارة وخط بين دولتين فوق الفيديو</p><span class="b2">ابدأ ${ic("plus",14)}</span></button></div>
<div class="wide"><div class="wt">${ic("bolt",16)}<b>أدوات سريعة</b></div><div class="chs">${chips}</div></div>
<div class="bn2"><i>${ic("bolt",18)}</i><div><b>كل حاجة بلاش، من غير حساب</b><p>الكابشن بيشتغل على جهازك من غير نت</p></div><button class="pk" id="all">كل الأدوات</button></div>
<div class="sc">كمل من حيث وقفت</div><div id="rc"></div>
<div class="sc" id="tsec">الأدوات</div><div class="grid" id="g"></div></div>
${navHTML("home")}</div>`);
 app.append(s);const go=()=>s.querySelector('#tsec').scrollIntoView({behavior:'smooth',block:'start'});s.querySelector('#n').onclick=go;s.querySelector('#all').onclick=go;const g=s.querySelector('#g');TOOLS.forEach(([k,i,l,c,bc])=>{const b=$(`<button class="tool" aria-label="${l}"><i style="--c:${c};--bc:${bc}"><b>جديد</b>${ic(i,22)}</i><span>${l}</span></button>`);b.onclick=()=>{S.open=k;k==='map'||S.url?editor():pick()};g.append(b)});s.querySelector('#m').onclick=()=>{S.open='map';editor()};
 s.querySelectorAll('.chp').forEach(b=>b.onclick=()=>{S.open=b.dataset.k;b.dataset.k==='map'||S.url?editor():pick()});
 projList(s.querySelector('#rc'),3);bindNav(s)}
let ed;
function editor(){app.innerHTML='';
const s=$(`<div class="screen ed"><div class="bar"><button class="exp" id="ex">تصدير ${ic("up",18)}</button><div class="ttl"><b>مونتاج جديد</b><small id="sub">0:00.0 · --</small></div><button class="x" id="bk" aria-label="رجوع">${ic("back")}</button></div>
<div class="stage"><div class="box" id="bx"></div></div>
<div class="ctl"><button class="ib" id="fs" aria-label="ملء الشاشة">${ic("full",20)}</button><button class="ib" id="fl" aria-label="علامة">${ic("flag",20)}</button><button class="ib" id="rd" aria-label="إعادة">${ic("redo",20)}</button><button class="play" id="pl" aria-label="تشغيل">${ic("play")}</button><button class="ib" id="ud" aria-label="تراجع">${ic("undo",20)}</button><span class="tmx" id="tm" dir="ltr"><b>0:00.0</b> / 0:00.0</span><span id="sp" style="display:none">1×</span></div>
<div class="tl" id="tl"><div class="rl" id="rl"></div><div class="ph"></div><div class="lc"><button id="lv" aria-label="الصوت">${ic("vol",18)}</button><button id="lt" aria-label="نص">${ic("cap",18)}</button><button id="lp" aria-label="إضافة">${ic("plus",18)}</button></div><div class="strip" id="st"></div><div class="strip ovs" id="os" hidden></div></div><div class="tools" id="tt"></div></div>`);
app.append(s);const bx=s.querySelector('#bx');let v=null;
const P0={w:S.pw||1080,h:S.ph||1920};
if(S.url){v=document.createElement('video');v.src=S.url;v.playsInline=true;v.disableRemotePlayback=true;v.controls=false;v.preload='metadata';bx.append(v);v.playbackRate=S.speed;v.addEventListener('timeupdate',()=>{if(S.trim&&!v.paused&&v.currentTime>=S.trim.b)v.pause()});v.addEventListener('loadedmetadata',()=>{if(S.trim)v.currentTime=S.trim.a})}
else bx.append($(`<div class="empty" id="em">ضيف فيديو من جهازك<br><br><button class="cta" id="ad">${ic("plus",18)} إضافة فيديو</button></div>`));
bx.querySelector('#ad')?.addEventListener('click',pick);
const fxc=document.createElement('canvas');fxc.className='fxc';fxc.style.visibility='hidden';bx.append(fxc);let fxp=null;const ovc=document.createElement('canvas');ovc.className='ovc';bx.append(ovc);const cap=$('<div class="cap"></div>');bx.append(cap);
const clk={t:0,playing:false,last:0};
const getT=()=>v?v.currentTime:clk.t;
const total=()=>Math.max(v&&v.duration||0,S.ov?S.ov.start+S.ov.dur:0);
const fmt=t=>`${Math.floor(t/60)}:${(t%60).toFixed(1).padStart(4,'0')}`;
const tm=s.querySelector('#tm'),st=s.querySelector('#st'),os=s.querySelector('#os'),tl=s.querySelector('#tl'),pl=s.querySelector('#pl');
const PX=60;const rl=s.querySelector('#rl');
const size=()=>{const w=v&&v.videoWidth||P0.w,h=v&&v.videoHeight||P0.h;const rr=S.reel&&S.reel.ratio;if(rr&&v){const r=rr[0]/rr[1];return w/h>r?[Math.round(h*r/2)*2,h]:[w,Math.round(w/r/2)*2]}return[w,h]};
function sizeBox(){if(v){v.style.objectFit=S.reel?'cover':'';v.style.objectPosition=S.reel?(S.reel.x*100)+'% 50%':'';fxc.style.objectFit=v.style.objectFit;fxc.style.objectPosition=v.style.objectPosition}const [w,h]=size();bx.style.aspectRatio=w+'/'+h;const r=bx.getBoundingClientRect();ovc.width=Math.round(Math.min(720,w)*1);ovc.height=Math.round(ovc.width*h/w)}
const drawOv=(c,W,H,t)=>{c.clearRect(0,0,W,H);const o=S.ov;if(o&&t>=o.start&&t<=o.start+o.dur){
  if(!o.globe){o.globe=new Globe(document.createElement('canvas'),{transparent:o.mode==='overlay'});o.globe.setRoute(o.A,o.B);o.globe.auto=true}
  o.globe.opt.transparent=o.mode==='overlay';o.globe.render(c,W,H,(t-o.start)/o.dur,{})}try{drawItems(c,W,H,t,S.items)}catch(e){console.error("DI",e.message)}};
let rT=-1;function ruler(T){if(Math.ceil(T)===rT)return;rT=Math.ceil(T);const n=Math.max(10,rT+2);let h='';for(let i=0;i<=n;i++)h+=`<span style="left:${i*PX}px">${i%2?'':'0:'+String(i).padStart(2,'0')}</span>`;rl.innerHTML=h;rl.style.width=n*PX+'px'}
function upd(){if(v&&!v.paused&&S.cuts&&S.cuts.length){const c0=S.cuts.find(c=>v.currentTime>=c[0]&&v.currentTime<c[1]);if(c0){if(c0[1]>=(v.duration||1e9)-.05)v.pause();else v.currentTime=c0[1]}}if(v&&!v.paused){const r=speedAt(v.currentTime);if(v.playbackRate!==r)v.playbackRate=r}const t=getT(),T=total();ruler(T);rl.style.transform=`translateX(${-t*PX}px)`;tm.innerHTML=`<b>${fmt(t)}</b> / ${fmt(T)}`;const [w,h]=size();s.querySelector('#sub').textContent=`${fmt(T)} · ${w}×${h}`;
  st.hidden=!v;if(v){st.innerHTML=(S.cuts||[]).map(c=>`<span class="cutm" style="left:${c[0]*PX}px;width:${(c[1]-c[0])*PX}px"></span>`).join('');st.style.width=(v.duration||0)*PX+'px';st.style.transform=`translateX(${-t*PX}px)`}
  os.hidden=!S.ov;if(S.ov){os.style.width=S.ov.dur*PX+'px';os.style.transform=`translateX(${(S.ov.start-t)*PX}px)`}
  const c=S.caps.find(c=>t>=c.a&&t<c.b);cap.innerHTML=c?`<span style="${previewCss(S.capStyle)}">${c.t.replace(/</g,'&lt;')}</span>`:'';
  {const t2=getT();const act=v&&v.videoWidth?(S.fx||[]).filter(e=>t2>=e.a&&t2<=e.b):[];if(act.length){try{if(!fxp)fxp=new FxPreview(fxc);if(fxp.ok){const sc=Math.min(1,480/Math.max(v.videoWidth,v.videoHeight));fxp.render(v,Math.round(v.videoWidth*sc),Math.round(v.videoHeight*sc),t2,act);fxc.style.visibility='visible'}}catch(e){fxc.style.visibility='hidden';S.fxErr=String(e.message||e)}}else fxc.style.visibility='hidden'}
  const x=ovc.getContext('2d');drawOv(x,ovc.width,ovc.height,t)}
let rid;const loop=()=>{if(!v&&clk.playing){const n=performance.now();clk.t+=(n-clk.last)/1000;clk.last=n;if(clk.t>=total()){clk.t=total();clk.playing=false;pl.innerHTML=ic('play')}}
  upd();if(v?!v.paused:clk.playing)rid=requestAnimationFrame(loop)};
const seek=t=>{t=Math.max(0,Math.min(total(),t));if(v)v.currentTime=Math.min(t,v.duration||t);else clk.t=t;upd()};
const play=()=>{if(!total())return pick();if(v){if(v.paused||v.ended){if(S.ov&&v.ended)v.currentTime=0;v.play()}else v.pause()}else{if(clk.playing){clk.playing=false;pl.innerHTML=ic('play');return}if(clk.t>=total())clk.t=0;clk.playing=true;clk.last=performance.now();pl.innerHTML=ic('pause');loop()}};
if(v){v.onloadedmetadata=()=>{S.pw=v.videoWidth;S.ph=v.videoHeight;sizeBox();upd()};v.ontimeupdate=upd;v.onplay=()=>{pl.innerHTML=ic('pause');loop()};v.onpause=()=>{pl.innerHTML=ic('play');cancelAnimationFrame(rid);upd()}}
tl.onpointerdown=e=>{tl.setPointerCapture(e.pointerId);tl._x=e.clientX;tl._t=getT();if(v)v.pause();clk.playing=false;pl.innerHTML=ic('play')};
tl.onpointermove=e=>{if(tl._x==null)return;seek(tl._t-(e.clientX-tl._x)/PX)};tl.onpointerup=()=>tl._x=null;
pl.onclick=play;s.querySelector('#bk').onclick=()=>{saveProject();home()};s.querySelector('#lv').onclick=()=>sheet('vol',s,v,upd,{seek,getT,sizeBox,play});s.querySelector('#lt').onclick=()=>sheet('cap',s,v,upd,{seek,getT,sizeBox,play});s.querySelector('#lp').onclick=pick;s.querySelector('#fs').onclick=()=>bx.requestFullscreen?.();
s.querySelector('#ud').onclick=()=>seek(getT()-1);s.querySelector('#rd').onclick=()=>seek(getT()+1);
s.querySelector('#fl').onclick=()=>{(S.flags=S.flags||[]).push(getT());toast('علامة عند '+fmt(getT()))};
s.querySelector('#ex').onclick=()=>exportVideo({s,bx,v,size,drawOv,total,getT,seek,upd});
const tt=s.querySelector('#tt');TOOLS.forEach(([k,i,l,c,bc])=>{const b=$(`<button class="tool" aria-label="${l}"><i style="--c:${c};--bc:${bc}">${ic(i)}</i>${l}</button>`);b.onclick=()=>sheet(k,s,v,upd,{seek,getT,sizeBox,play});tt.append(b)});
sizeBox();upd();ed={s,v};if(S.open){const k=S.open;S.open=null;sheet(k,s,v,upd,{seek,getT,sizeBox,play})}}

let EXPORTING=false;
async function nativeExport(E){if(EXPORTING)return toast('فيه تصدير شغال');EXPORTING=true;const {v,size,drawOv,total}=E;const ne=NE(),T0=total(),sp=S.speed||1,fps=15;const vd=v&&v.duration||T0;const segs=keptSegs(vd);const T=segDur(segs);let [w0,h0]=size();if(S.split)[w0,h0]=S.split.lay==='lr'?[1280,720]:[720,1280];const sc=Math.min(1,540/Math.min(w0,h0));const W=Math.round(w0*sc/2)*2,H=Math.round(h0*sc/2)*2;
 const bar=$(`<div class="toast" id="pg">تجهيز 0%</div>`);app.append(bar);let sub;
 try{const hasOv=!!S.ov||S.caps.length>0||(S.items||[]).length>0;let n=0;
  if(hasOv){await ne.clearFrames({dir:'frames'});n=Math.ceil(T*fps)+1;const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');let lastDu=null;
   for(let i=0;i<n;i++){const t=srcAt(segs,Math.min(T,i/fps));c.clearRect(0,0,W,H);drawOv(c,W,H,t);const cp=S.caps.find(x=>t>=x.a&&t<x.b);if(cp)drawCaption(c,W,H,cp.t,S.capStyle)
    const du=cv.toDataURL('image/png');if(du===lastDu)await ne.writeFrame({dir:'frames',index:i,same:true});else{await ne.writeFrame({dir:'frames',index:i,data:du.split(',')[1]});lastDu=du}if(i%5===0){bar.textContent='تجهيز '+Math.round(i/n*100)+'%';await new Promise(r=>setTimeout(r))}}}
  sub=await ne.addListener('exportProgress',e=>{bar.textContent='جاري التصدير '+Math.round(e.percent)+'%'});bar.textContent='جاري التصدير 0%';
  const r=await ne.exportVideo({input:S.path,effects:(S.fx||[]).map(e=>({src:fxSrc(e.k),a:outAt(segs,e.a),b:outAt(segs,e.b),p:e.p})).filter(e=>e.b>e.a),crop:(!S.split&&S.reel&&S.reel.ratio&&v)?cropOf(v.videoWidth,v.videoHeight,w0,h0,S.reel.x):null,mute:S.vol===0,volume:S.vol==null?1:S.vol,segments:segs.map(g=>[Math.round(g[0]*1000),Math.round(g[1]*1000),g[2]]),split:S.split?{path:S.split.path,layout:S.split.lay}:null,sounds:mixList(segs,T),studio:S.studio||0,frameDir:hasOv?'frames':null,fps,frames:n});
  let where='';try{where=(await ne.saveToGallery({path:r.path})).where}catch(e){where='(مش اتحفظ في المعرض)'}
  toast('تم التصدير ('+(r.bytes/1e6).toFixed(1)+' MB) '+where);saveProject();S.lastExport={size:r.bytes,ext:'mp4',native:true,W,H,T}
 }catch(e){toast('فشل التصدير: '+String(e&&e.message||e).slice(0,80))}finally{sub&&sub.remove();bar.remove();try{await ne.clearFrames({dir:'frames'})}catch(e){}EXPORTING=false}}
async function exportVideo(E){const {s,bx,v,size,drawOv,total,seek}=E;const T=total();if(!T)return toast('ضيف فيديو أو مسار خريطة الأول');
 if(NE()&&S.path)return nativeExport(E);
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return toast('الجهاز ده مش بيدعم التصدير');
 const [w0,h0]=size();const sc=Math.min(1,720/Math.min(w0,h0));const W=Math.round(w0*sc/2)*2,H=Math.round(h0*sc/2)*2;
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');const ov=document.createElement('canvas');ov.width=W;ov.height=H;const oc=ov.getContext('2d');
 const stream=cv.captureStream(30);let acx;if(v){try{v.muted=false;const vs=v.captureStream?v.captureStream():null;vs?.getAudioTracks().forEach(t=>stream.addTrack(t))}catch(e){}}
 const mime=['video/mp4;codecs=avc1','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4e6});const parts=[];rec.ondataavailable=e=>e.data.size&&parts.push(e.data);
 const bar=$(`<div class="toast" id="pg">جاري التصدير 0%</div>`);app.append(bar);
 const done=new Promise(r=>rec.onstop=r);rec.start(500);seek(0);if(v){v.playbackRate=1;await v.play()}
 const t0=performance.now();await new Promise(res=>{const f=()=>{const t=v?v.currentTime:(performance.now()-t0)/1000;
   c.fillStyle='#000';c.fillRect(0,0,W,H);if(v&&v.readyState>1)c.drawImage(v,0,0,W,H);drawOv(oc,W,H,t);c.drawImage(ov,0,0);
   const cp=S.caps.find(x=>t>=x.a&&t<x.b);if(cp)drawCaption(c,W,H,cp.t,S.capStyle)
   bar.textContent='جاري التصدير '+Math.min(100,Math.round(t/T*100))+'%';if(t>=T-.05||(v&&v.ended))res();else requestAnimationFrame(f)};f()});
 if(v)v.pause();rec.stop();await done;bar.remove();const ext=mime.includes('mp4')?'mp4':'webm';const blob=new Blob(parts,{type:mime.split(';')[0]});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='BobMontag-'+Date.now()+'.'+ext;document.body.append(a);a.click();a.remove();toast('تم التصدير ('+ext+', '+(blob.size/1e6).toFixed(1)+' MB)');S.lastExport={size:blob.size,ext,W,H,T}}
function sheet(k,s,v,upd,X={}){s.querySelector('.sheet')?.remove();const T=TOOLS.find(t=>t[0]===k);const sh=$(`<div class="sheet"><div class="grab"></div><div class="sh"><button class="x" aria-label="إغلاق">${ic("x",18)}</button><h4><span class="chip">${ic(T[1],18)}</span>${T[2]}</h4></div><div id="c"></div></div>`);s.append(sh);sh.querySelector('.x').onclick=()=>{globe?.raf&&cancelAnimationFrame(globe.raf);sh.remove()};const c=sh.querySelector('#c');let globe;
 const need=()=>{if(!v){toast('ضيف فيديو الأول');return 1}};

 if(k==='sfx'||k==='mus'){const q=x=>c.querySelector(x);let pick1='pop';const D=v&&v.duration||0;
  c.innerHTML=`<label>اختار صوت (اضغط يسمعك)</label><div class="row" id="sg" style="flex-wrap:wrap">${SNDS.map(([n,l])=>`<button class="chipb" data-n="${n}">${l}</button>`).join('')}</div>
  <label>مستوى الصوت: <b id="vo">100%</b></label><input id="sv" type="range" min=".1" max="1" step=".05" value="1">
  <button class="go" id="sa">${ic('plus',18)} ضيف عند المؤشر</button><div id="sl"></div>
  <label>موسيقى من موبايلك</label><button class="go" id="mp">اختار ملف صوت</button><div id="ml"></div>`;
  {const ch=[...c.children];if(k==='mus')ch.slice(0,6).forEach(e=>e.hidden=true);else ch.slice(6).forEach(e=>e.hidden=true)}
  const hl=()=>c.querySelectorAll('#sg button').forEach(b=>b.style.outline=b.dataset.n===pick1?'2px solid var(--a,#f7d28d)':'none');
  c.querySelectorAll('#sg button').forEach(b=>b.onclick=()=>{pick1=b.dataset.n;hl();const a=new Audio('sounds/'+pick1+'.wav');a.volume=+q('#sv').value;a.play().catch(()=>{})});hl();
  q('#sv').oninput=e=>q('#vo').textContent=Math.round(e.target.value*100)+'%';
  const rl=()=>{q('#sl').innerHTML=(S.snd||[]).map((x,i)=>`<label>${SNDS.find(a=>a[0]===x.n)[1]} عند ${x.t.toFixed(1)} ث <button data-i="${i}" style="color:var(--b)">شيل</button></label>`).join('');c.querySelectorAll('#sl [data-i]').forEach(b=>b.onclick=()=>{S.snd.splice(+b.dataset.i,1);rl();upd()});
   q('#ml').innerHTML=S.music?`<label>${esc(S.music.name)} · ${Math.round(S.music.v*100)}% <button id="mx" style="color:var(--b)">شيل</button></label><input id="mv" type="range" min=".05" max="1" step=".05" value="${S.music.v}">`:'';
   if(S.music){q('#mx').onclick=()=>{S.music=null;rl();upd()};q('#mv').oninput=e=>{S.music.v=+e.target.value;q('#ml label').firstChild.textContent=S.music.name+' · '+Math.round(S.music.v*100)+'% '}}};rl();
  q('#sa').onclick=()=>{if(need())return;S.snd=S.snd||[];S.snd.push({n:pick1,t:X.getT?X.getT():v.currentTime,v:+q('#sv').value});S.snd.sort((a,b)=>a.t-b.t);rl();upd();toast('اتضاف الصوت (هيظهر في التصدير)')};
  q('#mp').onclick=async()=>{const ne=NE();if(!ne)return toast('الموسيقى شغالة على التطبيق بس');try{const r=await ne.pickAudio();S.music={path:r.path,name:String(r.name||'audio').slice(0,80),v:.5};rl();upd();toast('اتضافت الموسيقى')}catch(e){if(String(e&&e.message||e)!=='cancelled')toast('مقدرتش أفتح الملف')}}}

 if(k==='studio'){c.innerHTML=`<p class="hint">بينضف الصوت: بيشيل الهمهمة والسكون العالي، بيعدل علو الصوت، وبيفصل الصوت عن الدوشة. بيتطبق وقت التصدير.</p><label>القوة: <b id="so">${Math.round((S.studio||0)*100)}%</b></label><input id="ss" type="range" min="0" max="1" step=".05" value="${S.studio||0}"><button class="go" id="sr">إيقاف</button>`;c.querySelector('#ss').oninput=e=>{S.studio=+e.target.value;c.querySelector('#so').textContent=Math.round(S.studio*100)+'%'};c.querySelector('#sr').onclick=()=>{S.studio=0;c.querySelector('#ss').value=0;c.querySelector('#so').textContent='0%'}}
 if(k==='fit'){const D=v?segDur(keptSegs(v.duration||0)):0;c.innerHTML=`<p class="hint">اكتب المدة اللي عايزها. الكلام بيتسرّع أو بيتبطّأ من غير ما الصوت يتغير (الدرجة ثابتة).</p><label>المدة الحالية: <b>${D.toFixed(1)} ث</b></label><label>المدة المطلوبة (ث)</label><input id="ft" type="number" min="1" step=".5" value="${D.toFixed(1)}"><button class="go" id="fg">طبّق</button>`;c.querySelector('#fg').onclick=()=>{if(need())return;const t=+c.querySelector('#ft').value;const sp=(S.speed||1)*D/t;if(!(t>0)||sp<.25||sp>4)return toast('المدة دي برا الحدود (٠.٢٥× إلى ٤×)');S.speed=Math.round(sp*100)/100;if(v)v.playbackRate=S.speed;upd();toast('السرعة بقت '+S.speed+'×')}}

 if(k==='auto'){const ne=NE();c.innerHTML=`<p class="hint">بضغطة واحدة: بيشيل السكتات، وبينضف الصوت. تقدر ترجّع أي حاجة من أدواتها.</p><label><input type="checkbox" id="a1" checked> شيل السكتات</label><label><input type="checkbox" id="a2" checked> ستوديو صوت</label><button class="go" id="ag">${ic('bolt',18)} ابدأ المونتاج التلقائي</button><div id="ar" class="hint"></div>`;
  c.querySelector('#ag').onclick=async()=>{const r=c.querySelector('#ar');if(need())return;let msg=[];
   if(c.querySelector('#a1').checked){if(!ne||!S.path){r.textContent='شيل السكتات شغال جوه التطبيق بس.';return}r.textContent='بحلل الصوت…';try{const e=await ne.audioEnvelope({path:S.path});const f=findSilence(e.env,e.stepMs,.015,500);addCuts(f);msg.push(f.length?`اتشال ${f.length} سكتة (${f.reduce((a,x)=>a+x[1]-x[0],0).toFixed(1)} ث)`:'مفيش سكتات')}catch(x){r.textContent='التحليل فشل';return}}
   if(c.querySelector('#a2').checked){S.studio=.6;msg.push('ستوديو صوت 60%')}upd();r.textContent='تم: '+msg.join(' · ')}}
 if(k==='tpl'){const D=v&&v.duration||0;const TP=[['vlog','فلوج دافي','فينيت + كابشن دهبي + صوت نضيف'],['rhythm','ريتم','نبضات زوم مع ووش'],['retro','ريترو','VHS + كابشن بوكس'],['neon','نيون','RGB + كابشن نيون']];
  c.innerHTML=`<p class="hint">القالب بيستبدل الإفكتات والمؤثرات الحالية. الباقي زي ما هو.</p>`+TP.map(t=>`<button class="go" data-t="${t[0]}" style="margin-top:8px">${t[1]} <small>· ${t[2]}</small></button>`).join('');
  c.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{if(need())return;if(!(D>0))return toast('الفيديو لسه بيحمّل');const t=b.dataset.t;S.fx=[];S.snd=[];S.studio=S.studio||0;
   if(t==='vlog'){S.fx=[{k:'vignette',a:0,b:D,p:.7}];S.capStyle='gold';S.studio=.5}
   if(t==='rhythm'){for(let i=1;i<=8;i++){const a=D*i/9;S.fx.push({k:'zoom',a,b:Math.min(D,a+.3),p:.8});S.snd.push({n:'whoosh',t:a,v:.6})}}
   if(t==='retro'){S.fx=[{k:'vhs',a:0,b:D,p:.7}];S.capStyle='box'}
   if(t==='neon'){S.fx=[{k:'rgb',a:0,b:D,p:.6}];S.capStyle='neon'}
   upd();toast('اتطبق القالب')})}

 if(k==='spl'){const ne=NE();const sp=S.split;
  c.innerHTML=`<p class="hint">فيديوهين فوق بعض (أو جنب بعض). الفيديو الحالي فوق، والتاني تحت وبيتكرر لو أقصر. صوت الفيديو الحالي بس. الشكل بيظهر في الفيديو المصدّر.</p><label>الفيديو التاني</label><button class="go" id="sp1">${S.split?esc(S.split.name):'اختار الفيديو التاني'}</button><label>الشكل</label><div class="seg"><button data-l="tb" class="${!S.split||S.split.lay!=='lr'?'on':''}">فوق وتحت</button><button data-l="lr" class="${S.split&&S.split.lay==='lr'?'on':''}">جنب بعض</button></div><button class="go" id="sx" ${S.split?'':'hidden'} style="background:#262529;color:#e8e4de">شيل الشاشة المنقسمة</button>`;
  c.querySelector('#sp1').onclick=async()=>{if(!ne)return toast('الشاشة المنقسمة شغالة جوه التطبيق');try{const r=await ne.pickVideo();S.split={path:r.path,name:String(r.name||'video').slice(0,80),lay:S.split?.lay||'tb'};toast('اتضاف');sheet('spl',s,v,upd,X)}catch(e){if(String(e&&e.message||e)!=='cancelled')toast('مقدرتش أفتح الفيديو')}};
  c.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{if(!S.split)return toast('اختار الفيديو التاني الأول');S.split.lay=b.dataset.l;c.querySelectorAll('[data-l]').forEach(x=>x.classList.toggle('on',x===b))});
  c.querySelector('#sx').onclick=()=>{S.split=null;sheet('spl',s,v,upd,X)}}
 if(k==='speed'){const q=x=>c.querySelector(x);const D=v&&v.duration||0;
  c.innerHTML=`<label>السرعة العامة: <b id="o">${S.speed}×</b></label><input id="bs" type="range" min="0.25" max="4" step="0.25" value="${S.speed}">
  <label>رامب: سرعة مختلفة لجزء</label><div class="row"><div><label>من (ث)</label><input id="ra" type="number" min="0" step=".1" value="${v?v.currentTime.toFixed(1):0}"></div><div><label>إلى (ث)</label><input id="rb" type="number" min="0" step=".1" value="${v?Math.min(D,v.currentTime+2).toFixed(1):2}"></div></div>
  <label>سرعة الجزء: <b id="ro">2×</b></label><input id="rs" type="range" min="0.25" max="4" step="0.25" value="2"><button class="go" id="rg">${ic("plus",18)} ضيف رامب</button><div id="rl2"></div>`;
  q('#bs').oninput=e=>{S.speed=+e.target.value;q('#o').textContent=S.speed+'×';s.querySelector('#sp').textContent=S.speed+'×';if(v)v.playbackRate=speedAt(v.currentTime);upd()};
  q('#rs').oninput=e=>q('#ro').textContent=(+e.target.value)+'×';
  const rl2=()=>{q('#rl2').innerHTML=(S.ramps||[]).map((r,i)=>`<label>${r.a.toFixed(1)}–${r.b.toFixed(1)} ثانية · ${r.sp}× <button data-ri="${i}" style="color:var(--b)">شيل</button></label>`).join('');c.querySelectorAll('[data-ri]').forEach(b=>b.onclick=()=>{S.ramps.splice(+b.dataset.ri,1);rl2();upd()})};rl2();
  q('#rg').onclick=()=>{if(need())return;const a=+q('#ra').value,b=Math.min(D,+q('#rb').value);if(!(b-a>=.2))return toast('الوقت غلط');S.ramps=(S.ramps||[]).filter(r=>r.b<=a||r.a>=b);S.ramps.push({a,b,sp:+q('#rs').value});S.ramps.sort((x,y)=>x.a-y.a);rl2();upd();toast('اتضاف الرامب')}}
 if(k==='vol'){c.innerHTML=`<label>مستوى الصوت</label><input type="range" min="0" max="1" step=".05" value="${v?v.volume:1}">`;c.querySelector('input').oninput=e=>{if(!need()){S.vol=+e.target.value;v.volume=S.vol}}}
 if(k==='split'){const D=v&&v.duration||0,tr=S.trim||{a:0,b:D};
  c.innerHTML=`<p class="sd">حدد الجزء اللي هيفضل في الفيديو. التصدير بيقص بجد.</p><div class="row"><div><label>ابدأ من (ث)</label><input id="a" type="number" min="0" step=".1" value="${tr.a.toFixed(1)}"></div><div><label>انتهي عند (ث)</label><input id="b" type="number" step=".1" value="${tr.b.toFixed(1)}"></div></div>
  <div class="row"><button class="go" id="sa">ابدأ من المؤشر</button><button class="go" id="sb">انتهي عند المؤشر</button></div><button class="go" id="ap">${ic("plus",18)} تطبيق القص</button><button class="go" id="rs" style="background:#1b2228;color:#eee">إلغاء القص</button>
  <label>حذف جزء من النص</label><div class="row"><div><label>من (ث)</label><input id="ca" type="number" min="0" step=".1" value="${v?v.currentTime.toFixed(1):0}"></div><div><label>إلى (ث)</label><input id="cb" type="number" min="0" step=".1" value="${v?Math.min(D,v.currentTime+2).toFixed(1):2}"></div></div><button class="go" id="cd">${ic("x",18)} احذف الجزء ده</button><div id="cl"></div>`;
  const cl=()=>{c.querySelector('#cl').innerHTML=(S.cuts||[]).map((x,i)=>`<label>${x[0].toFixed(1)}–${x[1].toFixed(1)} <button data-ci="${i}" style="color:var(--b)">رجّعه</button></label>`).join('');c.querySelectorAll('[data-ci]').forEach(b=>b.onclick=()=>{S.cuts.splice(+b.dataset.ci,1);cl();upd()})};cl();
  c.querySelector('#cd').onclick=()=>{if(need())return;const a=+c.querySelector('#ca').value,b=Math.min(D,+c.querySelector('#cb').value);if(!(b-a>=.1))return toast('الوقت غلط');const m=[...(S.cuts||[]),[a,b]].sort((x,y)=>x[0]-y[0]);const o=[];for(const x of m){if(o.length&&x[0]<=o[o.length-1][1])o[o.length-1][1]=Math.max(o[o.length-1][1],x[1]);else o.push([...x])}S.cuts=o;cl();upd();toast('اتحذف')};
  const A=c.querySelector('#a'),B=c.querySelector('#b');
  c.querySelector('#sa').onclick=()=>{if(need())return;A.value=v.currentTime.toFixed(1)};c.querySelector('#sb').onclick=()=>{if(need())return;B.value=v.currentTime.toFixed(1)};
  c.querySelector('#ap').onclick=()=>{if(need())return;const a=Math.max(0,+A.value),b=Math.min(D,+B.value);if(!(b-a>=.5))return toast('الوقت غلط');S.trim={a,b};v.currentTime=a;upd();toast('اتقص: '+(b-a).toFixed(1)+' ثانية')};
  c.querySelector('#rs').onclick=()=>{S.trim=null;A.value=0;B.value=D.toFixed(1);toast('اتلغى القص');upd()}}
 if(k==='fx'||FX[k]&&!FXLIST.includes(k)){const q=x=>c.querySelector(x);const D=v&&v.duration||0;const multi=k==='fx';let kind=multi?FXLIST[0]:k;{const m=c;}const t0=v?v.currentTime:0;const whole=k==='retouch';
  c.innerHTML=`${multi?`<label>النوع</label><div class="cards" id="kd">${FXLIST.map(x=>`<button class="card" data-k="${x}"><b>${FX[x]}</b></button>`).join('')}</div>`:`<p class="sd">${FX[k]}: اختار الجزء والقوة.</p>`}
  <div class="row"><div><label>من (ث)</label><input id="fa" type="number" min="0" step=".1" value="${whole?0:t0.toFixed(1)}"></div><div><label>إلى (ث)</label><input id="fb" type="number" min="0" step=".1" value="${whole?D.toFixed(1):Math.min(D||99,t0+1.5).toFixed(1)}"></div></div>
  ${k==='popout'?`<p class="hint">الفيديو بيصغر جوه كادر، والمنطقة اللي تحددها بتطلع بره الكادر بحجمها الأصلي. حدد المنطقة (مثلاً الشخص).</p><label>المنطقة: من اليسار <b id="pxo">30%</b></label><input id="rx" type="range" min="0" max="90" value="30"><label>من فوق <b id="pyo">20%</b></label><input id="ry" type="range" min="0" max="90" value="20"><label>العرض <b id="pwo">40%</b></label><input id="rw" type="range" min="10" max="100" value="40"><label>الطول <b id="pho">60%</b></label><input id="rh" type="range" min="10" max="100" value="60">`:''}<label>القوة: <b id="po">70%</b></label><input id="fp" type="range" min="0.1" max="1" step=".05" value=".7"><button class="go" id="fg">${ic("plus",18)} ضيف الإفكت</button><div id="fl2"></div><div id="fe" class="hint"></div>`;
  const mark=()=>c.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',b.dataset.k===kind));mark();c.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{kind=b.dataset.k;mark()});
  q('#fp').oninput=e=>q('#po').textContent=Math.round(e.target.value*100)+'%';
  const fl=()=>{q('#fl2').innerHTML=(S.fx||[]).map((e,i)=>`<label>${FX[e.k.split(':')[0]]} ${e.a.toFixed(1)}–${e.b.toFixed(1)} · ${Math.round(e.p*100)}% <button data-fi="${i}" style="color:var(--b)">شيل</button></label>`).join('');c.querySelectorAll('[data-fi]').forEach(b=>b.onclick=()=>{S.fx.splice(+b.dataset.fi,1);fl();upd()})};fl();
  q('#fg').onclick=()=>{if(need())return;const a=+q('#fa').value,b=Math.min(D,+q('#fb').value);if(!(b-a>=.2))return toast('الوقت غلط');if((S.fx||[]).length>=8)return toast('أقصى 8 إفكتات');let kk=kind;if(k==='popout'){const rx=+q('#rx').value/100,ry=+q('#ry').value/100,rw=Math.min(+q('#rw').value/100,1-rx),rh=Math.min(+q('#rh').value/100,1-ry);kk=`popout:${rx.toFixed(3)},${(1-ry-rh).toFixed(3)},${rw.toFixed(3)},${rh.toFixed(3)}`}(S.fx=S.fx||[]).push({k:kk,a,b,p:+q('#fp').value});fl();v.currentTime=a+(b-a)*.5;upd();q('#fe').textContent=S.fxErr||''}}
 if(['txt','arc','stk','shp','scn','car'].includes(k)){const q=x=>c.querySelector(x);const D=Math.max(v&&v.duration||0,5);const t0=X.getT();
  const TYPES={txt:[['text','نص عادي'],['3d','نص 3D']],arc:[['arc','نص على قوس']],stk:[['sticker','ستيكر']],shp:[['cube','مكعب'],['sphere','كرة'],['pyramid','هرم']],scn:[['orbit','مدارات'],['rings','حلقات'],['cubes','مكعبات']],car:[['carousel','دوّار كلمات']]}[k];let type=TYPES[0][0],emo=EMOJI[0],col='#f7d28d';const COLS=['#f7d28d','#ffffff','#ee73b4','#6bd0be','#ff5a5a','#7aa8ff'];
  c.innerHTML=`${TYPES.length>1?`<label>النوع</label><div class="cards" id="ty">${TYPES.map(([a,b])=>`<button class="card" data-ty="${a}"><b>${b}</b></button>`).join('')}</div>`:''}
  ${k==='stk'?`<label>اختار ستيكر</label><div class="emo" id="em2">${EMOJI.map(e=>`<button data-e="${e}">${e}</button>`).join('')}</div>`:k==='shp'||k==='scn'?'':k==='car'?`<label>الكلمات (افصل بفاصلة)</label><input id="tx" placeholder="سفر، أكل، رياضة، موسيقى" value="سفر، أكل، رياضة، موسيقى">`:`<label>النص</label><input id="tx" placeholder="اكتب هنا" value="">`}
  <label>اللون</label><div class="cols" id="co">${COLS.map(x=>`<button data-c="${x}" style="background:${x}" aria-label="لون"></button>`).join('')}</div>
  <label>الحجم: <b id="o1">${k==='shp'||k==='scn'?30:k==='stk'?25:k==='car'?22:12}%</b></label><input id="sz" type="range" min="4" max="60" value="${k==='shp'||k==='scn'?30:k==='stk'?25:k==='car'?22:12}">
  <div class="row"><div><label>مكان أفقي</label><input id="px" type="range" min="5" max="95" value="50"></div><div><label>مكان رأسي</label><input id="py" type="range" min="5" max="95" value="${k==='txt'||k==='arc'?45:50}"></div></div>
  <div class="row"><div><label>من (ث)</label><input id="ia" type="number" min="0" step=".1" value="${t0.toFixed(1)}"></div><div><label>إلى (ث)</label><input id="ib" type="number" min="0" step=".1" value="${(t0+3).toFixed(1)}"></div></div>
  <button class="go" id="ig">${ic("plus",18)} ضيف</button><div id="il"></div>`;
  const mark=()=>{c.querySelectorAll('[data-ty]').forEach(b=>b.classList.toggle('on',b.dataset.ty===type));c.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===col));c.querySelectorAll('[data-e]').forEach(b=>b.classList.toggle('on',b.dataset.e===emo))};mark();
  c.querySelectorAll('[data-ty]').forEach(b=>b.onclick=()=>{type=b.dataset.ty;mark()});c.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{col=b.dataset.c;mark()});c.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{emo=b.dataset.e;mark()});
  q('#sz').oninput=e=>q('#o1').textContent=e.target.value+'%';
  const NM={text:'نص','3d':'نص 3D',arc:'قوس',sticker:'ستيكر',cube:'مكعب',sphere:'كرة',pyramid:'هرم',orbit:'مدارات',rings:'حلقات',cubes:'مكعبات',carousel:'كاروسيل'};
  const il=()=>{q('#il').innerHTML=(S.items||[]).map((e,i)=>`<label>${NM[e.type]} ${['text','3d','arc','sticker','carousel'].includes(e.type)?e.t:''} · ${e.a.toFixed(1)}–${e.b.toFixed(1)} <button data-ii="${i}" style="color:var(--b)">شيل</button></label>`).join('');c.querySelectorAll('[data-ii]').forEach(b=>b.onclick=()=>{S.items.splice(+b.dataset.ii,1);il();upd()})};il();
  q('#ig').onclick=()=>{const a=+q('#ia').value,b=+q('#ib').value;if(!(b-a>=.3))return toast('الوقت غلط');let t=k==='stk'?emo:k==='shp'||k==='scn'?'':q('#tx').value.trim();if(k!=='shp'&&k!=='scn'&&!t)return toast('اكتب النص');if((S.items||[]).length>=20)return toast('أقصى 20 عنصر');
   (S.items=S.items||[]).push({type,t,a,b,x:+q('#px').value/100,y:+q('#py').value/100,size:+q('#sz').value/100,color:col});il();X.seek(a+.5);upd()}}
 if(k==='reel'){const q=x=>c.querySelector(x);const D=v&&v.duration||0;const R=[['9:16',[9,16]],['4:5',[4,5]],['1:1',[1,1]]];S.reel=S.reel||{ratio:null,x:.5};
  c.innerHTML=`<p class="sd">حوّل الفيديو الطويل لريلز عمودي واختار الجزء اللي عايزه.</p><label>المقاس</label><div class="cards" id="rr"><button class="card" data-r="">${'أصلي'}</button>${R.map(([n])=>`<button class="card" data-r="${n}"><b>${n}</b></button>`).join('')}</div>
  <label>مكان الكادر: <b id="px">${Math.round(S.reel.x*100)}%</b></label><input id="pan" type="range" min="0" max="1" step=".01" value="${S.reel.x}">
  <label>طول الريلز بداية من المؤشر</label><div class="cards" id="ln"><button class="card" data-l="15"><b>15 ث</b></button><button class="card" data-l="30"><b>30 ث</b></button><button class="card" data-l="60"><b>60 ث</b></button><button class="card" data-l="90"><b>90 ث</b></button></div><div id="rm" class="hint"></div>`;
  const mark=()=>{const cur=S.reel.ratio?S.reel.ratio.join(':'):'';c.querySelectorAll('[data-r]').forEach(b=>b.classList.toggle('on',b.dataset.r===cur))};mark();
  c.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const r=R.find(x=>x[0]===b.dataset.r);S.reel.ratio=r?r[1]:null;mark();X.sizeBox();upd()});
  q('#pan').oninput=e=>{S.reel.x=+e.target.value;q('#px').textContent=Math.round(S.reel.x*100)+'%';X.sizeBox()};
  c.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{if(need())return;const a=v.currentTime,e=Math.min(D,a+(+b.dataset.l));S.trim={a,b:e};v.currentTime=a;upd();q('#rm').textContent=`الريلز من ${a.toFixed(1)} لـ ${e.toFixed(1)} ثانية`})}
 if(k==='sil'){const ne=NE();let found=[];
  c.innerHTML=`<p class="sd">بيدور على الأجزاء الصامتة في الصوت ويشيلها. شغال على الجهاز.</p><label>الحساسية: <b id="o1">متوسطة</b></label><input id="th" type="range" min="1" max="5" step="1" value="3"><label>أقل مدة صمت (ث): <b id="o2">0.5</b></label><input id="mn" type="range" min="0.2" max="2" step="0.1" value="0.5"><button class="go" id="fd">${ic("bolt",18)} دوّر على السكتات</button><div id="rs2" class="hint"></div><button class="go" id="ap" hidden>${ic("x",18)} شيلهم</button>`;
  const TH=[.004,.008,.015,.03,.06],NM=['واطية','واطية شوية','متوسطة','عالية شوية','عالية'];const q=x=>c.querySelector(x);
  q('#th').oninput=e=>q('#o1').textContent=NM[e.target.value-1];q('#mn').oninput=e=>q('#o2').textContent=(+e.target.value).toFixed(1);
  q('#fd').onclick=async()=>{if(!ne||!S.path){q('#rs2').textContent='شيل السكتات شغال جوه التطبيق على الموبايل بعد ما تضيف فيديو.';return}
   q('#rs2').textContent='بحلل الصوت…';try{const r=await ne.audioEnvelope({path:S.path});found=findSilence(r.env,r.stepMs,TH[q('#th').value-1],+q('#mn').value*1000);
    const tot=found.reduce((a,x)=>a+x[1]-x[0],0);q('#rs2').textContent=found.length?`لقيت ${found.length} سكتة (${tot.toFixed(1)} ثانية)`:'مفيش سكتات بالحساسية دي';q('#ap').hidden=!found.length}catch(e){q('#rs2').textContent='التحليل فشل: '+String(e&&e.message||e).slice(0,60)}};
  q('#ap').onclick=()=>{addCuts(found);q('#ap').hidden=true;q('#rs2').textContent='اتشالت. تقدر ترجّعها من أداة القص.';upd()}}
 if(k==='cap'||k==='ced'){const ne=NE();S.capModel=S.capModel||'tiny';S.capDia=S.capDia||'auto';S.capStyle=S.capStyle||'cls';
  c.innerHTML=`<label>السرعة والدقة</label><div class="seg" id="sg"><button data-m="tiny">سريع</button><button data-m="base">دقيق</button></div>
  <label>اللهجة / اللغة</label><div class="cards" id="dc">${DIALECTS.map(d=>`<button class="card" data-d="${d.id}"><b>${d.name}</b><small>${d.sub}</small></button>`).join('')}</div>
  <label>شكل الكابشن</label><div class="cards" id="sc">${STYLES.map(x=>`<button class="card" data-s="${x.id}"><b style="${previewCss(x.id)}">${x.name}</b></button>`).join('')}</div>
  <button class="go" id="auto">${ic("cap",18)} ابدأ الكابشن التلقائي</button><div id="st2" class="hint"></div>
  <label>أو أضف يدوي</label><textarea id="t" rows="2" placeholder="اكتب الكابشن"></textarea><div class="row"><div><label>من (ث)</label><input id="a" type="number" step=".1" value="${v?v.currentTime.toFixed(1):0}"></div><div><label>إلى (ث)</label><input id="b" type="number" step=".1" value="${v?(v.currentTime+2).toFixed(1):2}"></div></div><button class="go" id="man">${ic("plus",18)} إضافة الكابشن</button><div id="l"></div>`;
  if(k==='ced'){const ch=[...c.children];const i=ch.findIndex(e=>e.textContent.trim()==='أو أضف يدوي');ch.slice(0,i).forEach(e=>e.hidden=true)}
  const mark=()=>{c.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===S.capModel));c.querySelectorAll('[data-d]').forEach(b=>b.classList.toggle('on',b.dataset.d===S.capDia));c.querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('on',b.dataset.s===S.capStyle))};mark();
  c.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{S.capModel=b.dataset.m;mark()});c.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{S.capDia=b.dataset.d;mark()});c.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{S.capStyle=b.dataset.s;mark();upd?.()});
  const list=()=>{const L=c.querySelector('#l');L.innerHTML=S.caps.map((x,i)=>`<div class="ce"><input class="ct" data-t="${i}" value="${x.t.replace(/"/g,'&quot;').replace(/</g,'&lt;')}" aria-label="نص الكابشن"><div class="cr"><input type="number" step=".1" min="0" data-a="${i}" value="${(+x.a).toFixed(1)}" aria-label="من"><input type="number" step=".1" min="0" data-b="${i}" value="${(+x.b).toFixed(1)}" aria-label="إلى"><button data-g="${i}" aria-label="روح للسطر">${ic("play",14)}</button><button data-i="${i}" aria-label="حذف" style="color:var(--b)">${ic("x",14)}</button></div></div>`).join('');
   L.querySelectorAll('[data-t]').forEach(e=>e.oninput=()=>{S.caps[+e.dataset.t].t=e.value;upd?.()});
   L.querySelectorAll('[data-a]').forEach(e=>e.onchange=()=>{S.caps[+e.dataset.a].a=Math.max(0,+e.value);upd?.()});
   L.querySelectorAll('[data-b]').forEach(e=>e.onchange=()=>{const i=+e.dataset.b;S.caps[i].b=Math.max(S.caps[i].a+.1,+e.value);upd?.()});
   L.querySelectorAll('[data-g]').forEach(e=>e.onclick=()=>{X.seek?.(S.caps[+e.dataset.g].a+.05)});
   L.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{S.caps.splice(+b.dataset.i,1);list();upd?.()})};list();
  c.querySelector('#man').onclick=()=>{const t=c.querySelector('#t').value.trim();if(!t)return;S.caps.push({t,a:+c.querySelector('#a').value,b:+c.querySelector('#b').value});S.caps.sort((x,y)=>x.a-y.a);c.querySelector('#t').value='';list();v&&upd()};
  c.querySelector('#auto').onclick=async()=>{const st=c.querySelector('#st2');if(!ne||!S.path){st.textContent='الكابشن التلقائي شغال جوه التطبيق على الموبايل بعد ما تضيف فيديو.';return}
   const btn=c.querySelector('#auto');btn.disabled=true;const lab={audio:'بقرا الصوت…',model:'بحمّل النموذج…',run:'بكتب الكلام…'};let sub;
   try{sub=await ne.addListener('captionProgress',e=>{st.textContent=lab[e.stage]||''});const r=await ne.transcribe({path:S.path,model:S.capModel,lang:DIALECTS.find(d=>d.id===S.capDia).lang});
    S.caps=r.segments.map(x=>({t:x.t,a:x.a,b:x.b}));st.textContent=`تم: ${S.caps.length} سطر`;list();upd?.()}catch(e){st.textContent='مقدرتش أكتب الكابشن: '+String(e&&e.message||e).slice(0,70)}finally{btn.disabled=false;sub&&sub.remove()}};}
 if(k==='map'){const o=S.ov||{A:null,B:null,mode:'overlay',start:X.getT?X.getT():0,dur:8};
  c.innerHTML=`<div class="globewrap"><canvas></canvas></div>
<div class="row"><div><label>من</label><div class="dd" id="d1"><input placeholder="ابحث عن دولة" value="${o.A?o.A.name:'Egypt'}"><ul hidden></ul></div></div><div><label>إلى</label><div class="dd" id="d2"><input placeholder="ابحث عن دولة" value="${o.B?o.B.name:'Japan'}"><ul hidden></ul></div></div></div>
<label>الشكل في الفيديو</label><div class="seg" id="md"><button data-m="overlay" class="${o.mode==='overlay'?'on':''}">فوق الفيديو (خلفية شفافة)</button><button data-m="full" class="${o.mode==='full'?'on':''}">مقطع كامل الشاشة</button></div>
<div class="row"><div><label>يبدأ عند (ث)</label><input id="ovst" type="number" step=".1" min="0" value="${(+o.start).toFixed(1)}"></div><div><label>المدة (ث)</label><input id="ovdu" type="number" step=".5" min="2" max="30" value="${o.dur}"></div></div>
<button class="go" id="gp">${ic('play',16)} معاينة الحركة</button><button class="go" id="ad">${ic('check',18)} حطه على التايم لاين</button>`;
  const cv=c.querySelector('canvas');let globe;const find=n=>countries.find(x=>x.name.toLowerCase()===n.trim().toLowerCase());
  const cur=()=>[find(c.querySelector('#d1 input').value),find(c.querySelector('#d2 input').value)];
  function apply(){const[a,b]=cur();if(a&&b&&a!==b)globe.setRoute(a,b)}
  requestAnimationFrame(()=>{globe=new Globe(cv);apply();globe.draw()});
  for(const id of ['#d1','#d2']){const dd=c.querySelector(id),inp=dd.querySelector('input'),ul=dd.querySelector('ul');const show=()=>{const q=inp.value.trim().toLowerCase();const mm=countries.filter(x=>x.name.toLowerCase().includes(q)).slice(0,40);ul.innerHTML=mm.map(x=>`<li>${x.name}</li>`).join('');ul.hidden=!mm.length;ul.querySelectorAll('li').forEach(li=>li.onclick=()=>{inp.value=li.textContent;ul.hidden=true;apply()})};
   inp.onfocus=()=>{inp.select();show()};inp.oninput=show;inp.onblur=()=>setTimeout(()=>{ul.hidden=true;apply()},150)}
  let mode=o.mode;c.querySelectorAll('#md button').forEach(b=>b.onclick=()=>{mode=b.dataset.m;c.querySelectorAll('#md button').forEach(x=>x.classList.toggle('on',x===b))});
  c.querySelector('#gp').onclick=()=>{const[a,b]=cur();if(!a||!b)return toast('اختار دولتين من القايمة');if(a===b)return toast('اختار دولتين مختلفتين');globe.setRoute(a,b);globe.dur=+c.querySelector('#ovdu').value||8;globe.play()};
  c.querySelector('#ad').onclick=()=>{const[a,b]=cur();if(!a||!b)return toast('اختار دولتين من القايمة');if(a===b)return toast('اختار دولتين مختلفتين');
    S.ov={A:a,B:b,mode,start:Math.max(0,+c.querySelector('#ovst').value||0),dur:Math.max(2,Math.min(30,+c.querySelector('#ovdu').value||8))};globe?.raf&&cancelAnimationFrame(globe.raf);sh.remove();X.sizeBox?.();X.seek?.(S.ov.start);toast('اتضاف المسار على التايم لاين')}}
}

const NOW=['استيراد فيديو من الجهاز','معاينة وتشغيل مع شريط زمني','كرة أرضية مع طيارة وخط بين دولتين (قايمة وبحث)','كابشن يدوي','تغيير السرعة','قص (معاينة)','التحكم في الصوت'];
const SOON=['تصدير MP4 بجودة كاملة بدون علامة مائية','تقطيع وترتيب كذا مقطع','نصوص وستيكرز','فلاتر وألوان','انتقالات وكي فريمز','صورة داخل صورة وطبقات','تعليق صوتي ومكتبة موسيقى','كابشن تلقائي من الصوت بدون إنترنت','قوالب وسبيد رامب وتجميد الفريم'];
const REPO='Abanoub-Nassif/bob-montag';
const NE=()=>window.Capacitor?.isNativePlatform?.()?NativeEditor:null;
if(window.Capacitor?.isNativePlatform?.())console.log('NE resolved: '+(typeof NativeEditor+' '+(NE()?'ok':'null')));
const vnum=v=>String(v).replace(/^v/i,'').split('.').map(n=>parseInt(n)||0);
const vcmp=(a,b)=>{a=vnum(a);b=vnum(b);for(let i=0;i<3;i++){if((a[i]||0)!==(b[i]||0))return(a[i]||0)>(b[i]||0)?1:-1}return 0};
async function updates(){app.innerHTML='';const ne=NE();let cur='0.2.1';try{if(ne)cur=String((await ne.getAppInfo()).version)}catch(e){}cur=cur.replace(/[^0-9A-Za-z.\-]/g,'');
const s=$(`<div class="screen"><div class="top"><div class="brand">التحديثات</div><span class="badge">الإصدار ${cur}</span></div><div class="scroll"><div class="card" id="us"><b>بنشوف لو فيه إصدار جديد...</b></div><div id="uc"></div></div>
${navHTML("upd")}</div>`);app.append(s);bindNav(s);
const us=s.querySelector('#us'),uc=s.querySelector('#uc');
const render=(h,btn)=>{us.innerHTML=h;if(btn){const b=$(`<button class="go" id="ub">${btn[0]}</button>`);b.onclick=btn[1];us.append(b)}};
const check=async()=>{render('<b>بنشوف لو فيه إصدار جديد...</b>');
 let rel;try{const r=await fetch(`https://api.github.com/repos/${REPO}/releases/latest`,{headers:{Accept:'application/vnd.github+json'}});if(!r.ok)throw 0;rel=await r.json()}catch(e){return render('<b>مقدرتش أتأكد من التحديث</b><p class="sd">اتأكد إن النت شغال وجرب تاني</p>',['جرب تاني',check])}
 const latest=String(rel.tag_name||'').replace(/^v/i,'');if(latest&&!/^[0-9A-Za-z.\-]{1,32}$/.test(latest))return render('<b>رقم الإصدار غير صالح</b>',['افحص تاني',check]);const asset=(rel.assets||[]).find(a=>/\.apk$/i.test(a.name));const shaA=asset&&(rel.assets||[]).find(a=>a.name===asset.name+'.sha256');
 uc.innerHTML=`<div class="sec">${latest?'إيه الجديد في '+esc(latest):''}</div><div class="card"><p class="sd" style="white-space:pre-wrap;margin:0">${(rel.body||'').replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]))||'—'}</p></div>`;
 if(!latest||vcmp(latest,cur)<=0){localStorage.removeItem('dl');return render(`<b>✓ أنت على آخر إصدار</b><p class="sd">الإصدار ${esc(cur)}</p>`,['افحص تاني',check])}
 if(!asset)return render(`<b>إصدار ${esc(latest)} موجود بس مفيش ملف APK فيه</b>`,['افحص تاني',check]);
 const mb=(Number(asset.size)/1048576).toFixed(1)+' MB';let dl=null;try{dl=JSON.parse(localStorage.getItem('dl')||'null')}catch(e){}
 const install=async path=>{try{const r=await ne.installApk({});if(r.needsPermission)toast('اسمح بالتثبيت من التطبيق ده وارجع اضغط تثبيت')}catch(e){toast('التثبيت فشل')}};
 if(dl&&dl.ver===latest&&ne){let ok=false;try{ok=(await ne.fileExists({path:dl.path})).exists}catch(e){}
  if(ok)return render(`<b>✓ إصدار ${esc(latest)} اتنزّل خلاص</b><p class="sd">اضغط تثبيت، مش هيتنزّل تاني</p>`,['تثبيت',()=>install(dl.path)])}
 render(`<b>فيه إصدار جديد ${esc(latest)}</b><p class="sd">${mb} · إصدارك الحالي ${cur}</p>`,['تنزيل وتثبيت',async()=>{
  if(!ne)return window.open(asset.browser_download_url,'_blank');
  const b=us.querySelector('#ub');b.disabled=true;const h=await ne.addListener('updateProgress',e=>{b.textContent='بينزّل '+(e.total>0?Math.round(e.got/e.total*100)+'%':(e.got/1048576).toFixed(1)+' MB')});
  try{const r=await ne.downloadApk({url:asset.browser_download_url,shaUrl:shaA?shaA.browser_download_url:null,version:latest});h.remove();localStorage.setItem('dl',JSON.stringify({ver:latest,path:r.path}));render(`<b>✓ إصدار ${esc(latest)} اتنزّل</b>`,['تثبيت',()=>install(r.path)]);install(r.path)}catch(e){h.remove();render('<b>التنزيل فشل</b><p class="sd">جرب تاني</p>',['جرب تاني',check])}}])};
check()}
home();
{const sp=$(`<div class="splash"><div class="lg"><svg width="64" height="64" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6bd0be"/><stop offset="1" stop-color="#ee73b4"/></linearGradient></defs><path d="M14 8h22a12 12 0 0 1 4 23 13 13 0 0 1-4 25H14z" fill="url(#g)"/><path d="M24 18h10a4 4 0 0 1 0 8H24zM24 36h11a4.5 4.5 0 0 1 0 9H24z" fill="#121214"/></svg></div><div class="wm">Bob <i>Montag</i></div></div>`);app.append(sp);setTimeout(()=>sp.remove(),2300)}

if(location.hash==='#editor')setTimeout(()=>{document.querySelector('.splash')?.remove();editor()},50);
if(location.hash==='#caption')setTimeout(()=>{document.querySelector('.splash')?.remove();S.open='cap';editor()},50);
