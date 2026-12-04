import {feature} from 'topojson-client';
import topo from 'world-atlas/countries-110m.json';
const R=Math.PI/180;
export const countries=feature(topo,topo.objects.countries).features.filter(f=>f.properties.name).map(f=>{
  // centroid of the largest polygon by bbox area (cheap, fine for routing)
  const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  let best=null,ba=-1;for(const p of polys){const r=p[0];let a=0,x=0,y=0;for(const c of r){x+=c[0];y+=c[1]}x/=r.length;y/=r.length;
    let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;for(const c of r){mnx=Math.min(mnx,c[0]);mxx=Math.max(mxx,c[0]);mny=Math.min(mny,c[1]);mxy=Math.max(mxy,c[1])}
    a=(mxx-mnx)*(mxy-mny);if(a>ba){ba=a;best=[x,y]}}
  return {name:f.properties.name,ll:best,geo:f.geometry};
}).sort((a,b)=>a.name.localeCompare(b.name));
const v=(lon,lat)=>[Math.cos(lat*R)*Math.cos(lon*R),Math.cos(lat*R)*Math.sin(lon*R),Math.sin(lat*R)];
const slerp=(a,b,t)=>{const d=Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])));if(d<1e-6)return a;
  const s=Math.sin(d),k1=Math.sin((1-t)*d)/s,k2=Math.sin(t*d)/s;return[k1*a[0]+k2*b[0],k1*a[1]+k2*b[1],k1*a[2]+k2*b[2]]};

const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function planePath(c,s){ // top-down airliner, nose to +x
  c.save();c.scale(s,s);c.beginPath();
  c.moveTo(13,0);c.bezierCurveTo(11,-2,6,-2.2,3,-2.3);c.lineTo(-3,-12);c.lineTo(-6.5,-12);c.lineTo(-4.2,-2.6);c.lineTo(-9,-2.4);c.lineTo(-11,-6);c.lineTo(-13.4,-6);c.lineTo(-12,-1.6);
  c.lineTo(-12,1.6);c.lineTo(-13.4,6);c.lineTo(-11,6);c.lineTo(-9,2.4);c.lineTo(-4.2,2.6);c.lineTo(-6.5,12);c.lineTo(-3,12);c.lineTo(3,2.3);c.bezierCurveTo(6,2.2,11,2,13,0);c.closePath();c.restore()}
export class Globe{
  constructor(cv,opt={}){this.cv=cv;this.ctx=cv.getContext('2d');this.opt=opt;this.rot=[30,25];this.zoom=1;this.route=null;this.t=0;this.dur=8;this.raf=0;this.vel=[0,0];this.pts=new Map();this.auto=true;
    cv.style.touchAction='none';
    cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);this.pts.set(e.pointerId,[e.clientX,e.clientY]);this.vel=[0,0];this.auto=false;this.pd=this.pinch()});
    cv.addEventListener('pointermove',e=>{const p=this.pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];this.pts.set(e.pointerId,[e.clientX,e.clientY]);
      if(this.pts.size>=2){const d=this.pinch();if(this.pd)this.zoom=clamp(this.zoom*d/this.pd,.6,6);this.pd=d}
      else{const k=.35/this.zoom;this.rot[0]-=dx*k;this.rot[1]=clamp(this.rot[1]+dy*k,-85,85);this.vel=[-dx*k,dy*k]}this.draw()});
    const up=e=>{this.pts.delete(e.pointerId);this.pd=0;if(!this.pts.size)this.fling()};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    cv.addEventListener('wheel',e=>{e.preventDefault();this.zoom=clamp(this.zoom*(e.deltaY<0?1.1:.9),.6,6);this.draw()},{passive:false});
    this.resize();this.draw()}
  pinch(){const a=[...this.pts.values()];return a.length<2?0:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}
  fling(){cancelAnimationFrame(this.fl);const step=()=>{this.vel=this.vel.map(v=>v*.93);this.rot[0]+=this.vel[0];this.rot[1]=clamp(this.rot[1]+this.vel[1],-85,85);this.draw();if(Math.hypot(...this.vel)>.02&&!this.pts.size)this.fl=requestAnimationFrame(step)};this.fl=requestAnimationFrame(step)}
  resize(){const r=this.cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);this.cv.width=Math.round(r.width*d);this.cv.height=Math.round(r.height*d);this.W=r.width;this.H=r.height;this.d=d}
  setRoute(a,b){this.route={a:v(...a.ll),b:v(...b.ll),A:a,B:b};const A=this.route.a,B=this.route.b;this.angle=Math.acos(clamp(A[0]*B[0]+A[1]*B[1]+A[2]*B[2],-1,1));this.t=0;this.rot=[a.ll[0],a.ll[1]];this.zoom=1;this.draw()}
  at(p){const q=slerp(this.route.a,this.route.b,p);const h=Math.sin(Math.PI*p)*.1*Math.min(1,this.angle*1.2);return[q[0]*(1+h),q[1]*(1+h),q[2]*(1+h)]}
  // camera for time t in [0,1]
  cam(t){const r=this.route;if(!r)return{rot:this.rot,zoom:this.zoom,p:0};
    const p=ease(clamp((t-.14)/.72));const q=slerp(r.a,r.b,p);const lon=Math.atan2(q[1],q[0])/R,lat=Math.asin(q[2])/R;
    const zoom=1+.9*(1-ease(clamp(t/.14)))*0+ (t<.14?1.5-0.5*ease(t/.14):(t>.86?1+.5*ease((t-.86)/.14):1)) - .55*Math.sin(Math.PI*p)*Math.min(1,this.angle);
    return{rot:[lon,lat],zoom:Math.max(.55,zoom),p}}
  play(onTick,done){cancelAnimationFrame(this.raf);this.auto=true;const t0=performance.now();const s=n=>{this.t=clamp((n-t0)/1000/this.dur);const c=this.cam(this.t);this.rot=c.rot;this.zoom=c.zoom;this.draw();onTick&&onTick(this.t);if(this.t<1)this.raf=requestAnimationFrame(s);else done&&done()};this.raf=requestAnimationFrame(s)}
  draw(){const c=this.ctx;c.setTransform(this.d,0,0,this.d,0,0);this.render(c,this.W,this.H,this.route?this.t:0,{live:true})}
  // draws one frame at time t into any 2D context of size W x H
  render(c,W,H,t,o={}){const cfg=this.opt;c.clearRect(0,0,W,H);
    const cam=o.live&&!this.auto?{rot:this.rot,zoom:this.zoom,p:this.cam(this.t).p}:(this.route?this.cam(t):{rot:this.rot,zoom:this.zoom,p:0});
    const rot=cam.rot,zoom=cam.zoom,p=cam.p;
    if(!cfg.transparent){const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#05080d');bg.addColorStop(1,'#0c1420');c.fillStyle=bg;c.fillRect(0,0,W,H);
      c.fillStyle='#ffffff55';for(let i=0;i<60;i++){c.fillRect((i*97.3%W),(i*61.7%H),1.2,1.2)}}
    const r=Math.min(W,H)*.46*zoom,cx=W/2,cy=H/2;
    const proj=(x,y,z)=>{const lo=-rot[0]*R,la=rot[1]*R;const X=x*Math.cos(lo)-y*Math.sin(lo),Y=x*Math.sin(lo)+y*Math.cos(lo);return[Y,-X*Math.sin(la)+z*Math.cos(la),X*Math.cos(la)+z*Math.sin(la)]};
    const P=(lon,lat)=>proj(...v(lon,lat));
    c.save();c.shadowColor='#4fa3ff55';c.shadowBlur=r*.15;const g=c.createRadialGradient(cx-r*.35,cy-r*.35,r*.1,cx,cy,r);g.addColorStop(0,'#2a6a8f');g.addColorStop(1,'#0b2a40');c.fillStyle=g;c.beginPath();c.arc(cx,cy,r,0,7);c.fill();c.restore();
    c.save();c.beginPath();c.arc(cx,cy,r,0,7);c.clip();
    c.strokeStyle='#ffffff12';c.lineWidth=1;for(let lat=-60;lat<=60;lat+=30){c.beginPath();let on=0;for(let lon=-180;lon<=180;lon+=6){const q=P(lon,lat);if(q[2]>0){const x=cx+q[0]*r,y=cy-q[1]*r;on?c.lineTo(x,y):c.moveTo(x,y);on=1}else on=0}c.stroke()}
    const sel=this.route?[this.route.A,this.route.B]:[];
    for(const co of countries){const hot=sel.includes(co);c.fillStyle=hot?'#f7d28d':'#3f8a63';c.strokeStyle='#0b2a40';c.lineWidth=Math.max(.4,r*.002);
      const polys=co.geo.type==='Polygon'?[co.geo.coordinates]:co.geo.coordinates;
      for(const poly of polys){const ring=poly[0];c.beginPath();let vis=0;for(let i=0;i<ring.length;i++){const q=P(ring[i][0],ring[i][1]);let x,y;if(q[2]>0){vis++;x=cx+q[0]*r;y=cy-q[1]*r}else{const m=Math.hypot(q[0],q[1])||1;x=cx+q[0]/m*r;y=cy-q[1]/m*r}i?c.lineTo(x,y):c.moveTo(x,y)}if(vis){c.closePath();c.fill();c.stroke()}}}
    // limb shading
    const sh=c.createRadialGradient(cx,cy,r*.6,cx,cy,r);sh.addColorStop(0,'#0000');sh.addColorStop(1,'#000a');c.fillStyle=sh;c.beginPath();c.arc(cx,cy,r,0,7);c.fill();
    if(this.route){const N=90;const pr=(u)=>proj(...this.at(u));const lw=Math.max(2,r*.012);
      c.setLineDash([lw*2.2,lw*1.8]);c.lineWidth=lw;c.strokeStyle='#ffffff66';c.beginPath();let on=0;for(let i=0;i<=N;i++){const q=pr(i/N);if(q[2]>0){const x=cx+q[0]*r,y=cy-q[1]*r;on?c.lineTo(x,y):c.moveTo(x,y);on=1}else on=0}c.stroke();c.setLineDash([]);
      c.lineWidth=lw*1.5;c.lineCap='round';c.shadowColor='#ee73b4';c.shadowBlur=lw*3;c.strokeStyle='#ff6fae';c.beginPath();on=0;const M=Math.max(2,Math.round(N*p));for(let i=0;i<=M;i++){const q=pr(p*i/M);if(q[2]>0){const x=cx+q[0]*r,y=cy-q[1]*r;on?c.lineTo(x,y):c.moveTo(x,y);on=1}else on=0}c.stroke();c.shadowBlur=0;
      const dot=(q,label)=>{const w=proj(...q);if(w[2]<=0)return;const x=cx+w[0]*r,y=cy-w[1]*r;c.fillStyle='#fff';c.beginPath();c.arc(x,y,lw*1.6,0,7);c.fill();c.strokeStyle='#ff6fae';c.lineWidth=lw*.7;c.beginPath();c.arc(x,y,lw*3.2,0,7);c.stroke();
        c.font=`700 ${Math.max(12,r*.075)}px "Alexandria Variable",system-ui`;c.textAlign='left';c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#000b';c.strokeText(label,x+lw*4,y-lw*3);c.fillStyle='#fff';c.fillText(label,x+lw*4,y-lw*3)};
      dot(this.route.a,this.route.A.name);dot(this.route.b,this.route.B.name);
      const w1=proj(...this.at(p)),w2=proj(...this.at(Math.min(1,p+.01)));
      if(w1[2]>0){const x=cx+w1[0]*r,y=cy-w1[1]*r;let ang=Math.atan2(-(w2[1]-w1[1]),w2[0]-w1[0]);if(p>=.995)ang=Math.atan2(-(w1[1]-proj(...this.at(.99))[1]),w1[0]-proj(...this.at(.99))[0]);
        const s=Math.max(.8,r*.0075)*(1+.3*Math.sin(Math.PI*p));c.save();c.translate(x,y);c.rotate(ang);
        c.save();c.translate(s*2,s*5);planePath(c,s);c.fillStyle='#0008';c.fill();c.restore();
        planePath(c,s);c.fillStyle='#fff';c.fill();c.lineWidth=s*.5;c.strokeStyle='#cfd8e3';c.stroke();
        c.fillStyle='#9fb4c8';c.beginPath();c.ellipse(s*8,0,s*1.6,s*.9,0,0,7);c.fill();c.restore()}}
    c.restore();c.strokeStyle='#ffffff2a';c.lineWidth=1.5;c.beginPath();c.arc(cx,cy,r,0,7);c.stroke()}
}
