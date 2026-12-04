// Fragment shaders shared by the live preview (WebGL) and the Android export (ShaderEffect.java).
const HEAD=`precision mediump float;varying vec2 vTexSamplingCoord;uniform sampler2D uTexSampler;uniform float uTime,uA,uB,uP;uniform vec2 uRes;
float rnd(vec2 s){return fract(sin(dot(s,vec2(12.9898,78.233)))*43758.5453);}
vec4 T(vec2 p){return texture2D(uTexSampler,clamp(p,0.,1.));}
void main(){vec2 uv=vTexSamplingCoord;float ph=clamp((uTime-uA)/max(uB-uA,.001),0.,1.);float act=step(uA,uTime)*step(uTime,uB);vec4 c=T(uv);if(act<.5){gl_FragColor=c;return;}
`;
const body={
flash:`float k=pow(sin(ph*3.14159),.6)*uP;gl_FragColor=vec4(mix(c.rgb,vec3(1.),k),c.a);}`,
pixel:`float bs=mix(6.,60.,uP);vec2 g=uRes/bs;gl_FragColor=T((floor(uv*g)+.5)/g);}`,
wave:`uv.x+=sin(uv.y*14.+uTime*7.)*.03*uP;uv.y+=sin(uv.x*10.+uTime*5.)*.015*uP;gl_FragColor=T(uv);}`,
glass:`vec2 p=(uv-.5)*vec2(uRes.x/uRes.y,1.);vec2 b=vec2(min(.36,.38*uRes.x/uRes.y),.17);float r=.09;vec2 d=abs(p)-b+r;float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-r;float ins=1.-smoothstep(-.004,.004,sd);
vec2 u2=uv-(uv-.5)*.2*uP*ins*(1.-smoothstep(-.12,0.,sd)*.5);vec3 bl=(T(u2).rgb*2.+T(u2+vec2(.004,0.)).rgb+T(u2-vec2(.004,0.)).rgb+T(u2+vec2(0.,.004)).rgb+T(u2-vec2(0.,.004)).rgb)/6.;
float rim=smoothstep(-.025,0.,sd)*(1.-smoothstep(0.,.006,sd));vec3 o=mix(c.rgb,bl*1.1+.05,ins)+rim*.45*(.6+.4*uP);gl_FragColor=vec4(o,1.);}`,
retouch:`vec3 s=vec3(0.);float w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 o=vec2(float(i),float(j))*1.6/uRes;vec3 q=T(uv+o).rgb;float k=exp(-dot(q-c.rgb,q-c.rgb)*40.);s+=q*k;w+=k;}s/=w;
float cb=-.169*c.r-.331*c.g+.5*c.b+.5,cr=.5*c.r-.419*c.g-.081*c.b+.5;float m=smoothstep(.28,.32,cb)*(1.-smoothstep(.46,.5,cb))*smoothstep(.5,.54,cr)*(1.-smoothstep(.66,.7,cr));
vec3 o=mix(c.rgb,s,m*uP*.9)+vec3(.03,.02,.015)*m*uP;gl_FragColor=vec4(o,c.a);}`,
glitch:`float ln=floor(uv.y*40.);float f=floor(uTime*12.);float j=(rnd(vec2(ln,f))-.5)*.08*uP*step(.7,rnd(vec2(ln,f+3.)));
gl_FragColor=vec4(T(uv+vec2(j+.01*uP,0.)).r,T(uv+vec2(j,0.)).g,T(uv+vec2(j-.01*uP,0.)).b,1.);}`,
rgb:`float o=.012*uP;gl_FragColor=vec4(T(uv+vec2(o,0.)).r,c.g,T(uv-vec2(o,0.)).b,1.);}`,
shake:`vec2 s=vec2(sin(uTime*60.),cos(uTime*53.))*.012*uP;gl_FragColor=T((uv-.5)/1.04+.5+s);}`,
zoom:`float z=1.+.18*uP*sin(ph*3.14159);gl_FragColor=T((uv-.5)/z+.5);}`,
bw:`float g=dot(c.rgb,vec3(.299,.587,.114));gl_FragColor=vec4(mix(c.rgb,vec3(g),uP),1.);}`,
vignette:`float d=length((uv-.5)*vec2(1.,uRes.y/uRes.x*1.2));gl_FragColor=vec4(c.rgb*(1.-smoothstep(.25,.75,d)*uP),1.);}`,
vhs:`float n=rnd(uv*uRes+uTime);vec3 o=vec3(T(uv+vec2(.004*uP,0.)).r,c.g,T(uv-vec2(.004*uP,0.)).b);o*=.92+.08*sin(uv.y*uRes.y*1.5);o+=(n-.5)*.12*uP;gl_FragColor=vec4(o,1.);}`
};
export const FX={flash:'فلاش',pixel:'بكسل',wave:'موجة',glass:'ليكويد جلاس',retouch:'ريتاتش الوش',glitch:'جليتش',rgb:'RGB',shake:'اهتزاز',zoom:'زوم نبضة',bw:'أبيض وأسود',vignette:'فينيت',vhs:'VHS',popout:'طالع من الكادر'};
export const FXLIST=['glitch','rgb','shake','zoom','vhs','bw','vignette'];
const popBody=(x,y,w,h)=>`float s=1.-.22*uP*smoothstep(0.,.25,ph);vec2 q=(uv-.5)/s+.5;vec2 d=abs(uv-.5)-.5*s+.05;float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-.05;float inF=1.-smoothstep(-.003,.003,sd);
vec3 o=mix(c.rgb*.22,T(q).rgb,inF);float rim=smoothstep(-.012,-.006,sd)*(1.-smoothstep(-.006,0.,sd));o=mix(o,vec3(1.),rim*.9);
vec2 r0=vec2(${x.toFixed(4)},${y.toFixed(4)}),r1=r0+vec2(${w.toFixed(4)},${h.toFixed(4)});vec2 e=min(uv-r0,r1-uv);float inR=smoothstep(0.,.012,min(e.x,e.y));o=mix(o,c.rgb,inR*smoothstep(0.,.25,ph));gl_FragColor=vec4(o,1.);}`;
export const src=k=>{if(k.startsWith('popout:')){const [x,y,w,h]=k.slice(7).split(',').map(Number);return HEAD+popBody(x,y,w,h)}return HEAD+body[k]};
const VS='attribute vec4 aFramePosition;varying vec2 vTexSamplingCoord;void main(){gl_Position=aFramePosition;vTexSamplingCoord=aFramePosition.xy*.5+.5;}';
export class FxPreview{
 constructor(canvas){this.cv=canvas;const g=this.gl=canvas.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true});this.ok=!!g;if(!g)return;this.pg={};
  this.buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
  const mk=()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t};
  this.src=mk();this.t=[mk(),mk()];this.f=[g.createFramebuffer(),g.createFramebuffer()];this.sz=[0,0]}
 prog(k){const g=this.gl;if(this.pg[k])return this.pg[k];const p=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,src(k)]]){const sh=g.createShader(t);g.shaderSource(sh,s);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw new Error(k+': '+g.getShaderInfoLog(sh));g.attachShader(p,sh)}g.linkProgram(p);return this.pg[k]=p}
 size(w,h){const g=this.gl;if(this.sz[0]===w&&this.sz[1]===h)return;this.sz=[w,h];this.cv.width=w;this.cv.height=h;for(let i=0;i<2;i++){g.bindTexture(g.TEXTURE_2D,this.t[i]);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);g.bindFramebuffer(g.FRAMEBUFFER,this.f[i]);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.t[i],0)}}
 // list: [{k,a,b,p}] with a/b in the same time base as t. Draws the frame of `el` with every effect applied.
 render(el,w,h,t,list){const g=this.gl;this.size(w,h);g.bindTexture(g.TEXTURE_2D,this.src);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,el);
  let inTex=this.src,n=list.length;list.forEach((e,i)=>{const last=i===n-1;g.bindFramebuffer(g.FRAMEBUFFER,last?null:this.f[i%2]);g.viewport(0,0,w,h);const p=this.prog(e.k);g.useProgram(p);
   const loc=g.getAttribLocation(p,'aFramePosition');g.bindBuffer(g.ARRAY_BUFFER,this.buf);g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0);
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,inTex);g.uniform1i(g.getUniformLocation(p,'uTexSampler'),0);g.uniform1f(g.getUniformLocation(p,'uTime'),t);g.uniform1f(g.getUniformLocation(p,'uA'),e.a);g.uniform1f(g.getUniformLocation(p,'uB'),e.b);g.uniform1f(g.getUniformLocation(p,'uP'),e.p);g.uniform2f(g.getUniformLocation(p,'uRes'),w,h);
   g.drawArrays(g.TRIANGLE_STRIP,0,4);inTex=this.t[i%2]})}
}
