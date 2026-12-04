// Timed overlay items (text, 3D text, text on a curve, emoji stickers, 3D shapes) drawn on a 2D canvas.
// Used by the live preview and by the frame renderer that feeds the native export.
export const FONT='"Alexandria Variable",system-ui,sans-serif';
export const EMOJI=['😀','😂','😍','🔥','💯','❤️','👍','🎉','⭐','✨','👑','💥','🚀','🎵','📍','✈️','🌍','⚡','💎','🎬','👀','🙌','😎','🤩'];
const ease=x=>1-Math.pow(1-x,3);
function life(it,t){const d=Math.min(.35,(it.b-it.a)/3);const i=Math.min(1,(t-it.a)/d),o=Math.min(1,(it.b-t)/d);return{k:ease(Math.max(0,Math.min(i,o))),i:ease(Math.max(0,Math.min(1,i)))}}
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;r=Math.round(r*f);g=Math.round(g*f);b=Math.round(b*f);return`rgb(${r},${g},${b})`}
function cube(c,cx,cy,s,ang,col){const v=[];for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])v.push([x,y,z]);
 const ry=ang,rx=.6,P=([x,y,z])=>{let X=x*Math.cos(ry)+z*Math.sin(ry),Z=-x*Math.sin(ry)+z*Math.cos(ry);let Y=y*Math.cos(rx)-Z*Math.sin(rx);Z=y*Math.sin(rx)+Z*Math.cos(rx);const f=3.5/(3.5+Z*.5);return[cx+X*s*f,cy+Y*s*f,Z]};
 const F=[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]],pts=v.map(P);
 F.map(f=>({f,z:f.reduce((q,i)=>q+pts[i][2],0)/4})).sort((a,b)=>b.z-a.z).forEach(({f,z},n)=>{c.beginPath();f.forEach((i,j)=>j?c.lineTo(pts[i][0],pts[i][1]):c.moveTo(pts[i][0],pts[i][1]));c.closePath();c.fillStyle=shade(col,.55+.45*(1-(z+1.7)/3.4));c.fill();c.strokeStyle='#fff3';c.lineWidth=2;c.stroke()})}
function sphere(c,cx,cy,r,col,ang){const g=c.createRadialGradient(cx-r*.35,cy-r*.4,r*.1,cx,cy,r);g.addColorStop(0,shade(col,1.5>1?1:1));g.addColorStop(0,'#fff');g.addColorStop(.25,col);g.addColorStop(1,shade(col,.25));c.fillStyle=g;c.beginPath();c.arc(cx,cy,r,0,7);c.fill();c.save();c.beginPath();c.arc(cx,cy,r,0,7);c.clip();c.strokeStyle='#fff3';c.lineWidth=2;for(let i=-2;i<=2;i++){c.beginPath();c.ellipse(cx,cy,Math.abs(Math.cos(ang+i*.6))*r,r,0,0,7);c.stroke()}c.restore()}
function pyramid(c,cx,cy,s,ang,col){const A=[0,-1.2,0],B=[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]];const rx=.5,P=([x,y,z])=>{let X=x*Math.cos(ang)+z*Math.sin(ang),Z=-x*Math.sin(ang)+z*Math.cos(ang);let Y=y*Math.cos(rx)-Z*Math.sin(rx);Z=y*Math.sin(rx)+Z*Math.cos(rx);const f=3.5/(3.5+Z*.5);return[cx+X*s*f,cy+Y*s*f,Z]};
 const a=P(A),b=B.map(P);const faces=[[a,b[0],b[1]],[a,b[1],b[2]],[a,b[2],b[3]],[a,b[3],b[0]],[b[0],b[1],b[2],b[3]]].map(f=>({f,z:f.reduce((q,p)=>q+p[2],0)/f.length}));faces.sort((x,y)=>y.z-x.z).forEach(({f,z})=>{c.beginPath();f.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=shade(col,.5+.5*(1-(z+1.5)/3));c.fill();c.strokeStyle='#fff3';c.lineWidth=2;c.stroke()})}

function orbit(c,s,t,col){const r=s*.3;sphere(c,0,0,r,col,t);const O=[[1,.5,0],[1.35,-.35,2.1],[1.7,.2,4.2]];const L=O.map(([R,tilt,ph],i)=>{const a=t*(1.6-i*.3)+ph;const x=Math.cos(a)*s*R*.9,z=Math.sin(a),y=Math.sin(a)*s*R*.9*tilt;return{x,y,z,r:s*.11*(1+z*.25),i}});
 L.sort((a,b)=>a.z-b.z).forEach(o=>{if(o.z<0)sphere(c,o.x,o.y,o.r,'#ffffff',t)});
 L.forEach(o=>{if(o.z>=0)sphere(c,o.x,o.y,o.r,'#ffffff',t)})}
function rings(c,s,t,col){c.lineWidth=s*.04;for(let i=0;i<6;i++){const p=((t*.5+i/6)%1);const r=s*(.08+p*.9);c.globalAlpha*=1;c.save();c.globalAlpha=Math.sin(p*Math.PI);c.strokeStyle=col;c.beginPath();c.ellipse(0,0,r,r*.45,0,0,7);c.stroke();c.restore()}}
function cubes(c,s,t,col){[[-.9,.55,0],[0,.8,1.3],[.9,.55,2.6]].forEach(([x,k,ph])=>cube(c,x*s*.55,Math.sin(t*2+ph)*s*.08,s*.28*k,t*(1.2+ph*.2)+ph,col))}
function carousel(c,s,t,col,words){const n=words.length||1,R=s*1.1;const L=words.map((w,i)=>{const a=t*1.1+i*Math.PI*2/n;return{w,x:Math.sin(a)*R,z:Math.cos(a)}});
 L.sort((a,b)=>a.z-b.z).forEach(o=>{const f=.62+.38*(o.z+1)/2;const cw=s*.75*f,ch=s*.95*f;c.save();c.translate(o.x,-o.z*s*.05);c.globalAlpha*=.45+.55*(o.z+1)/2;c.fillStyle=shade(col,.35+.4*(o.z+1)/2);c.strokeStyle='#fff6';c.lineWidth=3;c.beginPath();c.roundRect(-cw/2,-ch/2,cw,ch,cw*.12);c.fill();c.stroke();c.fillStyle='#fff';c.font=`800 ${Math.min(ch*.3,cw*.95/Math.max(2,o.w.length))}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(o.w,0,0);c.restore()})}
export function drawItems(c,W,H,t,items){for(const it of items||[]){if(t<it.a||t>it.b)continue;const L=life(it,t),x=it.x*W,y=it.y*H,fs=it.size*W;c.save();c.globalAlpha=L.k;c.translate(x,y+(1-L.i)*fs*.4);c.textAlign='center';c.textBaseline='middle';c.direction='rtl';
 if(it.type==='text'){c.font=`800 ${fs}px ${FONT}`;c.lineJoin='round';c.lineWidth=fs*.16;c.strokeStyle='#000';c.strokeText(it.t,0,0);c.fillStyle=it.color;c.fillText(it.t,0,0)}
 else if(it.type==='3d'){c.font=`900 ${fs}px ${FONT}`;const spin=1;c.scale(.78+.22*Math.cos((t-it.a)*2.2),1);c.transform(1,0,-.12*Math.sin((t-it.a)*2.2),1,0,0);const n=10,dx=fs*.02,dy=fs*.03;for(let i=n;i>0;i--){c.fillStyle=shade(it.color,.25+.35*(1-i/n));c.fillText(it.t,i*dx*Math.sign(spin||1),i*dy)}c.lineJoin='round';c.lineWidth=fs*.05;c.strokeStyle='#000';c.strokeText(it.t,0,0);c.fillStyle=it.color;c.fillText(it.t,0,0)}
 else if(it.type==='arc'){c.font=`800 ${fs}px ${FONT}`;const R=W*.3;const rtl=/[\u0600-\u06FF]/.test(it.t);let ws=it.t.split(/\s+/).filter(Boolean);if(rtl)ws=ws.reverse();const wd=ws.map(w=>c.measureText(w).width+fs*.35),tot=wd.reduce((q,x)=>q+x,0),span=Math.min(Math.PI*1.3,tot/R);let a=-Math.PI/2-span/2;c.translate(0,R*.6);ws.forEach((w,i)=>{const am=a+wd[i]/2/R*(span*R/tot);const ang=a+(wd[i]/tot*span)/2;c.save();c.translate(Math.cos(ang)*R,Math.sin(ang)*R);c.rotate(ang+Math.PI/2);c.lineJoin='round';c.lineWidth=fs*.14;c.strokeStyle='#000';c.strokeText(w,0,0);c.fillStyle=it.color;c.fillText(w,0,0);c.restore();a+=wd[i]/tot*span})}
 else if(it.type==='sticker'){c.font=`${fs}px system-ui,"Noto Color Emoji",sans-serif`;c.rotate(Math.sin((t-it.a)*3)*.12);c.fillText(it.t,0,0)}
 else if(it.type==='cube')cube(c,0,0,fs*.5,(t-it.a)*1.6,it.color);
 else if(it.type==='sphere')sphere(c,0,0,fs*.5,it.color,(t-it.a)*1.4);
 else if(it.type==='orbit')orbit(c,fs,t-it.a,it.color);
 else if(it.type==='rings')rings(c,fs,t-it.a,it.color);
 else if(it.type==='cubes')cubes(c,fs,t-it.a,it.color);
 else if(it.type==='carousel')carousel(c,fs,t-it.a,it.color,String(it.t).split(/[،,\n]+/).map(x=>x.trim()).filter(Boolean).slice(0,10));
 else if(it.type==='pyramid')pyramid(c,0,0,fs*.5,(t-it.a)*1.6,it.color);
 c.restore()}}
