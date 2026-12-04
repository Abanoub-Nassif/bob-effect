export const STYLES=[
 {id:'cls',name:'كلاسيك',color:'#fff',stroke:'#000',bg:null,sw:6},
 {id:'gold',name:'دهبي',color:'#f7d28d',stroke:'#000',bg:null,sw:6},
 {id:'box',name:'بوكس',color:'#fff',stroke:null,bg:'#000b',sw:0},
 {id:'neon',name:'نيون',color:'#7cf3e3',stroke:'#0b3b45',bg:null,sw:5,glow:'#2dd4bf'}];
export const DIALECTS=[
 {id:'auto',name:'تلقائي',sub:'يكتشف اللغة',lang:'auto'},
 {id:'ar',name:'عربي',sub:'فصحى / عامية',lang:'ar'},
 {id:'en',name:'English',sub:'إنجليزي',lang:'en'},
 {id:'fr',name:'Français',sub:'فرنسي',lang:'fr'},
 {id:'es',name:'Español',sub:'إسباني',lang:'es'},
 {id:'tr',name:'Türkçe',sub:'تركي',lang:'tr'}];
export const styleOf=id=>STYLES.find(s=>s.id===id)||STYLES[0];
export function drawCaption(c,W,H,text,sid){const s=styleOf(sid);const fs=Math.round(W*.06);c.save();c.font=`800 ${fs}px "Alexandria Variable",system-ui`;c.textAlign='center';c.textBaseline='middle';c.direction='rtl';
 const y=H*.84;if(s.bg){const w=Math.min(W*.92,c.measureText(text).width+fs);c.fillStyle=s.bg;const h=fs*1.5;c.beginPath();c.roundRect(W/2-w/2,y-h/2,w,h,fs*.3);c.fill()}
 if(s.glow){c.shadowColor=s.glow;c.shadowBlur=fs*.5}
 if(s.stroke){c.lineJoin='round';c.lineWidth=s.sw*(W/360);c.strokeStyle=s.stroke;c.strokeText(text,W/2,y)}
 c.fillStyle=s.color;c.fillText(text,W/2,y);c.restore()}
export function previewCss(sid){const s=styleOf(sid);return `color:${s.color};${s.bg?`background:${s.bg};border-radius:8px;padding:2px 10px;display:inline-block;`:''}text-shadow:${s.stroke?`0 0 3px ${s.stroke},0 0 3px ${s.stroke},0 2px 4px ${s.stroke}`:'none'}${s.glow?`,0 0 10px ${s.glow}`:''}`}
