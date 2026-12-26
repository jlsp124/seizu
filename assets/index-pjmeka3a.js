import{C,Gt as B,J as te,Kt as r,Lt as i,R as a,Y as o,Yt as s,a as c,b,cn as u,i as d,s as f,sn as p}from"./three-core-BmwBJTjw.js";import{t as m}from"./webgl-CQZ0apfz.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var h=100000000n,g=document.title,_=(e,t,n)=>Math.min(n,Math.max(t,e));function v(e){return{yaw:e===`earth`?.42:0,pitch:e===`earth`?.38:0,zoom:1,focus:[0,0,0]}}var y=location.hash===`#first-transfer`,l=matchMedia(`(prefers-reduced-motion: reduce)`),e=class extends EventTarget{view=y?`cosmos`:`earth`;panel=y?`inspect`:null;frame;times=[];requested=169;preview=null;selection=null;selectedBirth=0;display=!1;playing=!1;rate=1;reduced=l.matches;intro=!y&&!l.matches&&function(){try{let e=sessionStorage.getItem(`intro`);return sessionStorage.setItem(`intro`,`1`),!e}catch{return!0}}();error=``;warning=``;fallback=!1;quality=1;layerDate=`Reference · 2004 / 2016`;layers={clouds:!0,lights:!0,reflection:!0,grain:!0,shimmer:!0};camera={earth:v(`earth`),cosmos:v(`cosmos`)};review=y;sequence=0;worker=new Worker(new URL(`/seizu/assets/worker-DGwuLCNt.js`,``+import.meta.url),{type:`module`});onMotion=()=>{this.reduced=l.matches,this.intro=!1,this.update()};constructor(){super(),l.addEventListener(`change`,this.onMotion),this.worker.onmessage=({data:e})=>{e.times?this.times=e.times:e.id===this.sequence&&(e.error?this.failure(e.error):(this.frame||performance.mark(`archive-ready`),this.frame=e.frame,this.error=``,this.review&&this.height===169&&(this.review=!1,this.selectReward()),this.height===170&&(this.playing=!1),this.update()))},this.worker.onerror=()=>this.failure(`Cannot open the local archive.`),this.seek(this.requested)}get height(){return this.frame?.block.height??-1}get selected(){return this.frame?.stars.find(e=>e.script===this.selection)}get focus(){return this.camera[this.view]}get widePanel(){return this.panel===`inspect`||this.panel===`ledger`||this.panel===`stars`}update(){this.dispatchEvent(new Event(`change`))}failure(e){this.error=e,this.requested=this.height<0?169:this.height,this.playing=!1,this.update()}seek(e){e<0||e>170||!Number.isInteger(e)||(e!==169&&(this.review=!1),this.requested=e,this.worker.postMessage({height:e,id:++this.sequence}))}step(e){this.playing=!1,this.seek(_(this.requested+e,0,170)),this.update()}play(){this.frame&&!this.error&&(this.playing=!this.playing,this.playing&&this.height===170&&this.seek(0),this.update())}world(e){this.view=e,this.review=!1,this.panel=e===`cosmos`&&this.selected?`inspect`:null,this.update()}toggle(e){this.panel=this.panel===e?null:e,this.update()}select(e,t=!1){this.selection=e.script,this.selectedBirth=e.first,this.panel=`inspect`,this.view=`cosmos`,t&&this.approach(e),this.update()}approach(e=this.selected){e&&this.view===`cosmos`&&(this.camera.cosmos.focus=[...e.point],this.camera.cosmos.zoom=2)}selectReward(){let e=this.frame.stars.find(e=>e.first===9);this.selection=e.script,this.selectedBirth=e.first,this.camera.cosmos={...v(`cosmos`),zoom:1.78,focus:[e.point[0]+.15,e.point[1]+.06,e.point[2]]}}shortcut(){this.playing=!1,this.view=`cosmos`,this.panel=`inspect`,this.review=!0,this.seek(169)}home(){this.camera[this.view]=v(this.view)}dispose(){l.removeEventListener(`change`,this.onMotion),this.worker.terminate()}},S=class{turn;speed=0;shift=0;start=0;zoom=1;focus=[0,0,0];cosY=1;sinY=0;cosP=1;sinP=0;scale=1;cx=0;cy=0;radius=0;earthX=0;earthY=0;graph=0;angle=0;constructor(e){this.turn=+(e.view===`cosmos`),this.shift=+e.widePanel,this.zoom=e.camera.cosmos.zoom,this.focus=[...e.camera.cosmos.focus]}tick(e,t,n,r,i,a){let o=+(e.view===`cosmos`);if(e.reduced)this.turn=o,this.speed=0;else{let e=o-this.turn,t=Math.sign(e)*Math.min(.83,Math.sqrt(2.84*Math.abs(e)));this.speed+=_(t-this.speed,-1.42*n,1.42*n),this.turn=_(this.turn+this.speed*n,0,1),this.turn===o&&(this.speed=0)}a&&!this.start&&(this.start=t);let s=e.intro?(1-_((t-(this.start||t))/3050,0,1))**3:0;this.start&&!s&&(e.intro=!1);let c=e.reduced?1:1-Math.exp(-n*10),b=r<=760,u=e.widePanel&&!e.display?1:0;this.shift+=(u-this.shift)*c;let d=b?0:Math.min(400,.34*r)*this.shift,f=b?Math.min(334,i*.395)*this.shift:0,p=Math.min((r-d)*(b?.89:.78),(i-f)*.74);this.cx=(r-d)/2,this.cy=(i-f)/2-(e.display?0:b?26:21);let m=e.camera.earth,h=e.camera.cosmos;this.angle=this.turn*1.84,this.radius=p*.5*m.zoom*(1+1.55*s),this.earthX=this.cx+p*.3*s-(r*.74+this.radius)*this.turn**1.25*1.75,this.earthY=this.cy+p*.59*s+.08*i*Math.sin(this.turn*Math.PI),this.graph=(e=>e*e*(3-2*e))(_((this.turn-.38)/.62,0,1)),this.cx+=(1-this.graph)*r*.64,this.zoom+=(h.zoom-this.zoom)*c;for(let e=0;e<3;e++)this.focus[e]+=(h.focus[e]-this.focus[e])*c;this.cosY=Math.cos(h.yaw),this.sinY=Math.sin(h.yaw),this.cosP=Math.cos(h.pitch),this.sinP=Math.sin(h.pitch),this.scale=p*this.zoom*.5}project([e,t,n]){e-=this.focus[0],t-=this.focus[1],n-=this.focus[2];let r=e*this.cosY+n*this.sinY,i=n*this.cosY-e*this.sinY,a=t*this.cosP+i*this.sinP,o=i*this.cosP-t*this.sinP,s=this.scale/(1-o*.16);return[this.cx+r*s,this.cy-a*s,o]}},x=`uniform vec2 viewport;
uniform vec2 center;
uniform float radius;
varying vec2 disk;
void main(){
  disk = position.xy * 2.45;
  vec2 offset = vec2(center.x, viewport.y - center.y);
  gl_Position = vec4(2. * (offset + disk * radius) / viewport - 1., 0., 1.);
}\r
`,w=`precision highp float;
uniform sampler2D surface;
uniform sampler2D cloudMap;
uniform sampler2D night;
uniform vec2 rotation;
uniform vec3 layers;
uniform float noiseAmount;
uniform float clock;
uniform float radius;
uniform float density;
uniform float detail;
varying vec2 disk;

vec2 mapPoint(vec3 n){
  float c = cos(rotation.y), s = sin(rotation.y);
  n.yz = mat2(c,-s,s,c) * n.yz;
  return vec2(0.5 + (atan(n.x,n.z)+rotation.x)/6.2831853, 0.5 + asin(clamp(n.y,-1.,1.))/3.14159265);
}
// Explicit, periodic derivatives avoid an unwanted low mip across longitude 180°.
vec4 globe(sampler2D tex, vec2 uv){
  vec2 x = dFdx(uv), y = dFdy(uv);
  x.x -= floor(x.x+0.5);
  y.x -= floor(y.x+0.5);
  return textureGrad(tex,uv,x * detail,y * detail);
}
float grain(vec2 p){
  return fract(52.982*fract(dot(p,vec2(0.06711056,0.00583715)) + clock * .03))-.5;
}
void main(){
  float r = length(disk);
  float px = 1./(radius*density);
  vec3 sun = normalize(vec3(-.87,.58,.38));
  float horizon = smoothstep(-.5,.84,dot(disk,sun.xy));
  vec3 air = vec3(.75,.855,.95);
  float d = max(0.,r-1.);
  float glow = .51*exp(-d*108.) + .11*exp(-d*27.) + .03*exp(-d*14.);
  vec3 outer = air * glow * (.14+.86*horizon);
  if (r > 1.+px) {
    gl_FragColor = vec4(outer, clamp(glow,0.,1.));
    return;
  }
  vec3 n = normalize(vec3(disk,sqrt(max(0.,1.-r*r))));
  vec2 uv = mapPoint(n);
  vec3 albedo = globe(surface,uv).rgb;
  float water = smoothstep(.003,.078,albedo.b-max(albedo.r,albedo.g));
  float luma = dot(albedo,vec3(.23,.67,.10));
  float land = pow(clamp(luma*1.10+.045,0.,1.),1.65);
  float ocean = .008 + .13*luma;
  float day = dot(sun,n);
  float light = pow(max(0.,day+.05),.82)*smoothstep(-.085,.13,day);
  vec2 cuv = mapPoint(normalize(vec3(disk,sqrt(max(0.,1.004-r*r)))));
  float cloud = globe(cloudMap,cuv).r*layers.x;
  float shadow = globe(cloudMap,cuv+vec2(-.00066,.00081)).r*layers.x;
  float cloudDensity = smoothstep(.025,1.,pow(cloud,.82));
  float visibility = smoothstep(-.18,.19,day);
  float spec = pow(max(0.,dot(n,normalize(sun+vec3(0,0,1)))),41.);
  float base = mix(land,ocean,water)*(.009+light*1.25);
  base += water*spec*.22*layers.z*(.86+luma);
  base *= 1.-.64*shadow;
  float clouds = (.012+light*1.36) * (.6+.45*cloud);
  float radiance = mix(base,clouds,cloudDensity*.95);
  float emission = pow(globe(night,uv).r,1.35) * layers.y;
  radiance += 1.28*emission*(1.-visibility)*(1.-cloudDensity*.6);
  vec3 tone = vec3(.955,.99,1.035);
  vec3 color = radiance*tone;
  float rim = pow(1.-n.z,3.8);
  color += air * (.18*rim + .9*pow(1.-n.z,15.)) * (.04+.96*horizon);
  color += vec3(.013,.018,.022)*visibility*pow(1.-n.z,1.8);
  color = pow(1.-exp(-color*1.39),vec3(.495));
  color += air * pow(1.-n.z,24.) * (.035+.23*horizon);
  color += grain(gl_FragCoord.xy)*noiseAmount*.022*smoothstep(.008,.18,color.g);
  float edge = smoothstep(-px*.65,px*.65,1.-r);
  gl_FragColor = vec4(mix(outer,color,edge),mix(min(glow,1.),1.,edge));
}\r
`,T=class{loader=new s;textures=new Set;disposed=!1;high=!1;ready=!1;mesh;constructor(e,t){let n=new r({vertexShader:x,fragmentShader:w,transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendSrc:201,blendDst:205,uniforms:{viewport:{value:e},center:{value:new p},radius:{value:0},surface:{value:null},cloudMap:{value:null},night:{value:null},rotation:{value:new p},layers:{value:new u},noiseAmount:{value:0},clock:{value:0},density:{value:1},detail:{value:.8}}});this.mesh=new a(new te,n),this.mesh.frustumCulled=!1,this.mesh.renderOrder=1,this.prepare(t)}async texture(e){let t=await this.loader.loadAsync(`/seizu/maps/`+e+`.webp`);return this.disposed?t.dispose():(t.wrapS=i,t.anisotropy=4,this.textures.add(t)),t}async prepare(e){let t=this.mesh.material.uniforms;try{let[e,n,r]=await Promise.all([`earth2048`,`clouds2048`,`lights2048`].map(e=>this.texture(e)));if(this.disposed)return;t.surface.value=e,t.cloudMap.value=n,t.night.value=r,this.ready=!0}catch{e.warning=`Earth maps unavailable. Cosmos and Ledger remain accessible.`,e.update()}}async refine(e){this.high=!0;try{let e=await Promise.all([this.texture(`earth4096`),this.texture(`clouds4096`)]);if(this.disposed)return;let t=this.mesh.material.uniforms;for(let[n,r]of[`surface`,`cloudMap`].entries()){let i=t[r].value;t[r].value=e[n],i.dispose(),this.textures.delete(i)}}catch{e.warning=`4K maps unavailable. Using the 2K reference.`,e.update()}}tick(e,t,n,r){if(this.mesh.visible=this.ready&&t.turn<.97,!this.mesh.visible)return;!this.high&&t.radius*r>255&&this.refine(e);let{layers:i,camera:{earth:a}}=e,o=this.mesh.material.uniforms;o.center.value.set(t.earthX,t.earthY),o.radius.value=t.radius,o.density.value=r,o.rotation.value.set(a.yaw,a.pitch),o.clock.value=n*.001,o.layers.value.set(+i.clouds,+i.lights,+i.reflection),o.noiseAmount.value=+(i.grain&&!e.reduced)}dispose(){this.disposed=!0;for(let e of this.textures)e.dispose();this.textures.clear()}},E=`attribute vec4 style;
uniform float density;
uniform vec2 viewport;
varying vec4 look;
void main(){
  gl_Position=vec4(position.xy/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  gl_PointSize = style.x*density;
  look=style;
}\r
`,D=`varying vec4 look;
uniform float visibleAmount;
uniform float activation;
void main(){
  vec2 p = (gl_PointCoord-.5)*look.x;
  float r = length(p);
  float radius = look.y;
  float hot = 1.-smoothstep(radius-.65,radius+.6,r);
  float halo = .62*exp(-r/(radius*1.21))+.143*exp(-r/(radius*3.29));
  float spike = exp(-min(abs(p.x),abs(p.y))*2.9-r/(radius*3.4));
  float energy = hot+.84*halo+spike*.45;
  vec3 c=vec3(.84,.91,.965);
  if (look.w==1.) c=vec3(.56,.78,1.);
  if (look.w==2.) c=vec3(.52,.93,.73);
  if (look.w==3.) {
    float diamond = abs(p.x)+abs(p.y);
    energy=.6*(1.-smoothstep(.15,1.3,abs(diamond-5.)))+.32*halo;
  }
  if (look.w==1.) {
    energy+=.9*(1.-smoothstep(.1,.95,abs(r-13.)));
    energy+=.16*exp(-r*.038);
  }
  if (look.w==2.) energy+=(1.-activation)*(1.-smoothstep(.1,1.25,abs(r-6.-activation*26.)));
  gl_FragColor=vec4((c*energy + .25*hot)*look.z*visibleAmount*(1.-smoothstep(.31,.5,r/look.x)),1.);
}\r
`,O=class{position=new d(new Float32Array(540),3);style=new d(new Float32Array(720),4);height=-1;changed=-1/0;points;projected=[];constructor(e){let t=new c;t.setAttribute(`position`,this.position.setUsage(b)),t.setAttribute(`style`,this.style.setUsage(b));let n=new r({uniforms:{density:{value:1},viewport:{value:e},visibleAmount:{value:0},activation:{value:1}},vertexShader:E,fragmentShader:D,transparent:!0,depthWrite:!1,depthTest:!1,blending:2});this.points=new o(t,n),this.points.frustumCulled=!1,this.points.renderOrder=2}tick(e,t,n,r){if(this.points.visible=!!e.frame&&t.graph>0,this.projected.length=0,!e.frame||!this.points.visible)return;e.height!==this.height&&(this.changed=e.height===this.height+1&&!e.playing?n:-1/0,this.height=e.height);let i=this.points.material.uniforms;i.visibleAmount.value=t.graph,i.density.value=r,i.activation.value=e.reduced?1:Math.min(1,(n-this.changed)/1500);let a=e.selected;for(let[n,r]of e.frame.stars.entries()){let[e,i,o]=t.project(r.point);this.projected.push({x:e,y:i,star:r});let s=r.last===this.height,c=r===a,b=1.12+Math.min(1.65,Math.log1p(Number(r.total)/1e8)*.26),u=Math.max(.3,1+o*.42),d=(a?.46:.9)*u*(.89+.11*r.last/170),f=c?1:r.first===0?3:s?2:0;this.style.setXYZW(n,c?108:s?72:46,c?4:s?3.6:b*u,c||s?1.25:d,f),this.position.setXYZ(n,e,i,0)}this.points.geometry.setDrawRange(0,this.projected.length),this.position.needsUpdate=!0,this.style.needsUpdate=!0}pick(e,t,n){let r;for(let i of this.projected){let a=Math.hypot(i.x-e,i.y-t);a<n&&(n=a,r=i.star)}return r}},k=class{renderer;viewport=new p;world=new B;projection=new f;field=function(e){let t=901,n=()=>(t=Math.imul(16807,t)>>>0)/4294967296,i=[],a=[];for(let e=0;e<41e3;e++){let t=n()*Math.PI*2,r=e>24500,o=r?(n()+n()+n()-1.5)*.26+.27*Math.sin(t*1.5)-.065:2*n()-1,s=Math.sqrt(1-o*o);i.push(s*Math.sin(t),o,s*Math.cos(t));let c=n()**8;a.push(c>.94&&!r?18:4,(r?.14:.52)*(.19+c),n())}let s=new c;s.setAttribute(`position`,new C(i,3)),s.setAttribute(`photometry`,new C(a,3));let b=new r({vertexShader:`attribute vec3 photometry;
uniform float angle;
uniform vec2 viewport;
uniform float density;
uniform float shimmer;
varying vec3 star;
void main() {
  float c = cos(angle), s = sin(angle);
  vec3 p = position;
  p.xz = mat2(c,s,-s,c)*p.xz;
  float f = max(viewport.y,viewport.x*.65);
  gl_Position = vec4(p.xy*f*1.58 / viewport,.0,p.z);
  gl_PointSize = photometry.x*density;
  star = vec3(photometry.x,photometry.y*(1.+.045*sin(shimmer+position.y*168.)),photometry.z);
}\r
`,fragmentShader:`varying vec3 star;
void main(){
  vec2 p = (gl_PointCoord-.5)*star.x;
  float r = length(p);
  float v = exp(-r*r*2.1)+.15*exp(-r*.8);
  if(star.x>8.) v += .28*exp(-min(abs(p.x),abs(p.y))*5.-r*.38)+.07*exp(-r*.32);
  gl_FragColor = vec4(mix(vec3(.84,.92,1.),vec3(1.,.99,.94),star.z)*v*star.y,1.);
}\r
`,depthWrite:!1,depthTest:!1,blending:2,transparent:!0,uniforms:{viewport:{value:e},angle:{value:0},density:{value:1},shimmer:{value:0}}}),u=new o(s,b);return u.frustumCulled=!1,u.renderOrder=0,u}(this.viewport);earth;camera;graph=new O(this.viewport);density=0;measured=!1;settled=!1;constructor(e,t){this.renderer=new m({canvas:e,alpha:!1,antialias:!1,powerPreference:`default`}),this.camera=new S(t),this.earth=new T(this.viewport,t),this.world.add(this.field,this.earth.mesh,this.graph.points)}render(e,t,n){let r=innerWidth,i=innerHeight,a=Math.min(devicePixelRatio,2,Math.sqrt(42e5/(r*i)))*e.quality;(r!==this.viewport.x||i!==this.viewport.y||this.density!==a)&&(this.viewport.set(r,i),this.density=a,this.renderer.setDrawingBufferSize(r,i,a)),this.camera.tick(e,t,n,r,i,this.earth.ready),this.earth.tick(e,this.camera,t,a),this.graph.tick(e,this.camera,t,a);let o=this.field.material.uniforms;o.angle.value=this.camera.angle,o.density.value=a,o.shimmer.value=e.reduced||!e.layers.shimmer?0:t*69e-5,this.renderer.render(this.world,this.projection),this.earth.ready&&!this.measured&&(performance.mark(`earth-drawn`),this.measured=!0),this.measured&&!e.intro&&!this.settled&&(this.settled=!0,performance.mark(`earth-settled`))}dispose(){this.earth.dispose();for(let e of[this.field,this.earth.mesh,this.graph.points])e.geometry.dispose(),e.material.dispose();this.renderer.dispose()}},A={earth:`<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4.6" ry="9"/><path d="M3 12H21"/>`,cosmos:`<path d="M10 4Q11 13 19 14Q11 15 10 23Q9 15 1 14Q9 13 10 4ZM18 1Q18.6 5.5 23 6Q18.6 6.5 18 11Q17.4 6.5 13 6Q17.4 5.5 18 1Z"/>`,ledger:`<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3V21M11.5 8H16M11.5 12H16M11.5 16H15"/>`,about:`<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4" stroke-width="1.8"/>`,display:`<path d="M8 4H3v5m13-5h5v5M3 15v5h5m13-5v5h-5"/>`,layers:`<path d="m12 3 10 5-10 5L2 8 12 3Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>`,down:`<path d="m7 10 5 5 5-5"/>`,plus:`<path d="M5 12H19M12 5V19"/>`,minus:`<path d="M5 12H19"/>`,close:`<path d="M5 5l14 14M5 19 19 5"/>`,focus:`<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="1.35"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>`,next:`<path d="M18 5v14M6 5l9 7-9 7Z"/>`,prev:`<path d="M6 5v14M18 5l-9 7 9 7Z"/>`,play:`<path d="M7 4 20 12 7 20Z" fill="currentColor"/>`,pause:`<path d="M8 5v14m8-14v14" stroke-width="3.5"/>`,right:`<path d="M3 12H21m-7-7 7 7-7 7"/>`,transfer:`<path d="M5 12H9Q12 12 14 8T19 4M9 12Q12 12 14 16T19 20"/><circle cx="3" cy="12" r="2"/><circle cx="20" cy="4" r="2"/><circle cx="20" cy="20" r="2"/>`,rotate:`<path d="M4 12a8 8 0 1 1 2.3 5.7M4 5v7h7"/>`,list:`<path d="M7 6H21M7 12H21M7 18H21M3 6h.2M3 12h.2M3 18h.2"/>`,pointer:`<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 7v4"/>`,back:`<path d="M21 12H3m7 7-7-7 7-7"/>`,jump:`<path d="M5 19 19 5M7 5h12v12"/>`};function j(e,t=18){return`<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${A[e]}</svg>`}var M=e=>String(e/h)+(e%100000000n?`.`+(e%h).toString().padStart(8,`0`).replace(/0+$/,``):``)+` BTC`,N=e=>e.slice(0,8)+`…`+e.slice(-6),P=e=>new Date(e*1e3).toLocaleString(`en-GB`,{day:`2-digit`,month:`short`,year:`numeric`,timeZone:`UTC`}),ee=e=>new Date(e*1e3).toISOString().slice(11,19)+` UTC`,F=e=>new Date(e*1e3).toISOString().slice(0,19);function I(e){return`<div class="head"><h2>${e}</h2><button aria-label="Close panel" data-do="close">${j(`close`)}</button></div>`}function L(e,t){return`<div class="row"><span>${e}</span><b>${t}</b></div>`}function R(e){return`<div class="split">
    <div><small>INPUT</small>${M(e.spent[0].value)}</div>
    <svg viewBox="0 0 72 72" aria-hidden="true"><path d="M0 36H30C46 36 44 10 60 10H72M30 36C46 36 44 62 60 62H72"/><rect x="26" y="32" width="8" height="8" transform="rotate(45 30 36)"/></svg>
    <div><small>OUTPUTS</small><b>${M(e.created[0].value)}</b><b>${M(e.created[1].value)}</b></div>
  </div>`}function z(e){return document.getElementById(e)}var t=Array.from({length:171},(e,t)=>`<i style="left:${t/170*100}%" class="${t%10==0?`major`:t%5==0?`minor`:``}"></i>`).join(``);function V(e){let t=e.preview??e.height;if(t<0)return;z(`cursor`).style.left=t/170*100+`%`,z(`height`).textContent=String(t),z(`date`).textContent=P(e.times[t]),z(`time`).textContent=ee(e.times[t]);let n=z(`seek`);n.value=String(t),n.setAttribute(`aria-valuetext`,`Block `+t),document.body.classList.toggle(`preview`,e.preview!==null)}function H(e){document.body.dataset.world=e.view,document.body.classList.toggle(`clean`,e.display),document.body.classList.toggle(`open`,e.widePanel),document.body.classList.toggle(`fallback`,e.fallback),z(`ui`).inert=e.display;for(let t of[`earth`,`cosmos`,`ledger`,`about`,`layers`,`stars`]){let n=t===e.panel||e.panel!==`ledger`&&e.panel!==`about`&&t===e.view;z(t).setAttribute(`aria-pressed`,String(n))}z(`stars`).hidden=e.view!==`cosmos`,z(`seek`).disabled=!e.frame,z(`play`).disabled=!e.frame,z(`play`).innerHTML=j(e.playing?`pause`:`play`,18),z(`play`).setAttribute(`aria-label`,e.playing?`Pause`:`Play`),z(`prev`).disabled=e.height<1,z(`next`).disabled=e.height===170||!e.frame,z(`reference`).innerHTML=e.view===`earth`?`<span class="device">REFERENCE IMAGERY</span><span>NASA <em>/</em> 2004 + 2016</span>`:`<span class="device">SCRIPT MAP</span><span>${e.frame?.stars.length??`—`} scripts <em>/</em> mainnet</span>`;let t=z(`messages`);t.hidden=!e.error&&!e.warning&&!e.fallback,t.textContent=e.error||e.warning||(e.fallback?`3D unavailable. Use Ledger for the local archive.`:``),e.error&&t.insertAdjacentHTML(`beforeend`,`<button data-do="retry">Retry</button>`),V(e);let n=z(`panel`);if(n.hidden=!e.panel,!e.panel){n.replaceChildren(),n.dataset.kind=``;return}let r=n.dataset.kind!==e.panel;if(!r&&n.dataset.ready===String(!!e.frame)&&(e.panel===`about`||e.panel===`jump`))return;let i=document.activeElement,a=n.contains(i)?i.dataset.do:null,o=r?0:n.scrollTop;n.dataset.kind=e.panel,n.dataset.ready=String(!!e.frame),n.innerHTML=function(e){if(e.panel===`about`)return`${I(`About `+g)}
    <p>A local Bitcoin observatory by Jovan Pahal. Explore the first 171 mainnet blocks, January 3–12, 2009. Each timestamp comes from a block header.</p>
    <h3>Two views</h3>
    <p>Earth uses reference imagery. Its lighting is artistic. No node observations for this date.</p>
    <p>Cosmos assigns one star to each distinct locking script. Position follows first appearance and a deterministic direction. The faint sky is decorative. Stars imply neither location nor identity.</p>
    <h3>Reading the map</h3>
    <p>Silver marks scripts. A ring marks selection, jade marks activity in the chosen block, and a diamond marks genesis. Genesis recorded 50 BTC that cannot be spent. Rewards mature after 100 blocks.</p>
    <h3>Controls</h3>
    ${L(`Drag / pinch / wheel`,`Orbit / zoom`)+L(`Space`,`Play or pause`)+L(`←  →`,`Step one block`)+L(`F / double-click`,`Focus`)+L(`H`,`Clean display`)+L(`Esc / tap`,`Restore display`)}
    <h3>Data and credits</h3>
    <p>Parsed from <a href="https://github.com/Blockstream/esplora/blob/master/API.md">Blockstream</a> raw blocks. Hashes, timestamps, transactions and outputs at 0, 9, 169 and 170 cross-checked with <a href="https://www.blockchain.com/explorer/api/blockchain_api">Blockchain.com</a>. No full consensus validation. <a href="/seizu/data/manifest.json">Archive manifest</a>.</p>
    <p>NASA Earth Observatory · <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/">Blue Marble</a>, Reto Stöckli (2004) and <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/">Black Marble</a>, Joshua Stevens with Suomi NPP data from Miguel Román (2016). Resized and shaded in silver. No endorsement implied.</p>
    <p>Clouds from <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, resized and shaded. Composite date unspecified.</p>
    <p>Fonts under SIL OFL 1.1 · <a href="/seizu/fonts/Geist-OFL.txt">Geist Mono</a> and <a href="/seizu/fonts/Departure-LICENSE.txt">Departure Mono</a>. <a href="/seizu/three-license.txt">Three.js</a> under MIT. Original code license pending.</p>`;if(e.panel===`layers`)return function(e){function t(t,n){let r=e.reduced&&(t===`grain`||t===`shimmer`);return`<button class="switch" data-do="layer-${t}" role="switch" aria-checked="${e.layers[t]&&!r}" ${r?`disabled`:``}>${n}<i></i></button>`}return`${I(`Layers`)}
    ${e.view===`earth`?`<h3>${e.layerDate}</h3>
    ${t(`clouds`,`Cloud cover`)+t(`lights`,`Night lights`)+t(`reflection`,`Ocean reflection`)+t(`grain`,`Fine grain`)}
    <p>No node observations for this date. The reference maps stay fixed during replay.</p>`:`<p>Each star represents one locking script. Positions have no geographic meaning.</p>
    ${L(`Recorded scripts`,e.frame?.stars.length??`—`)+L(`Genesis`,`Diamond`)+L(`Block activity`,`Jade`)+L(`Selection`,`Ring`)}`}
    ${t(`shimmer`,`Sky shimmer`)}
    ${e.reduced?`<p>Reduced motion is on.</p>`:``}`}(e);let t=e.frame;return t?e.panel===`jump`?`${I(`Jump to`)}
    <form id="jumpForm">
      <label>Block height · 0–170<input id="jumpHeight" type="number" required min="0" max="170" value="${e.height}"></label>
      <button class="action">Go to block ${j(`right`)}</button>
    </form>
    <form id="utcForm">
      <label>Last block at or before UTC<input id="jumpUTC" type="datetime-local" step="1" required
        value="${F(e.times[e.height])}" min="${F(Math.min(...e.times))}" max="${F(Math.max(...e.times))}"></label>
      <button class="action">Go to time ${j(`right`)}</button>
    </form>`:e.panel===`ledger`?function(e,t){return`${I(`Ledger · `+e.height)}
    <h3>Block hash</h3><code>${t.block.hash}</code>
    ${L(`Mining pool`,`Unknown`)+L(`Transactions`,t.changes.length)}
    ${t.changes.map((n,r)=>`
      <section><h3>${r===0?`01 / Mining reward`:`02 / Transfer`}</h3>
      <code>${n.tx.txid}</code>
      ${n.tx.coinbase?L(`Coinbase`,M(n.created[0].value)):R(n)+L(`Fee`,M(n.fee))}
      ${n.created.map(n=>`<button data-do="star-${t.stars.findIndex(e=>e.script===n.script)}" class="entry ${n.script===e.selection?`chosen`:``}">
          <span>Out ${n.index} · ${M(n.value)}</span> Cosmos ${j(`jump`,14)}</button>`).join(``)}
      </section>`).join(``)}`}(e,t):e.panel===`stars`?I(`Scripts · `+t.stars.length)+t.stars.map((t,n)=>`<button data-do="star-${n}" class="entry ${t.script===e.selection?`chosen`:``}">
      <span>#${t.first} · ${N(t.script.slice(4))}</span>${M(t.total)}</button>`).join(``):function(e,t){let n=e.selected;if(!n)return I(`Script`)+`<p>First appears at block `+e.selectedBirth+`.</p>`;let r=n.first===9&&e.height>=169,i=r&&e.height===170;return`${I(i?`First transfer`:n.first===0?`Genesis`:n.coins[0]?.coinbase?`Block `+n.first+` reward`:`Transfer output`)}
    ${i?`<div class="event">${R(t.changes[1])}
      <p>The 40 BTC output reuses the block 9 script. The 10 BTC output uses a new script.</p>
      ${L(`Transaction fee`,M(t.changes[1].fee))}
      ${L(`Separate mining reward`,M(t.changes[0].created[0].value))}</div>`:`<div class="value">${M(n.total)}<small>${n.first===0?`SPENDABLE`:`SCRIPT BALANCE`}</small></div>
        ${r?`<p>This 50 BTC output is still unspent. Advance one block to follow the first transfer.</p>`:n.first===0?`<p>The 50 BTC genesis output is recorded but excluded from spendable balances.</p>`:``}`}
    ${r?`<button class="action" data-do="${i?`prev`:`next`}">${i?j(`back`)+`Restore block 169`:`Advance to 170`+j(`right`)}</button>`:``}
    <div class="metrics">
    ${i?L(`Script balance`,M(n.total)):``}
    ${L(`First / last block`,n.first+` / `+n.last)+L(`Immature`,M(n.immature))+L(`Unspent outputs`,n.coins.length)}
    </div>
    <details><summary>Script and history</summary><h3>Pay to public key</h3>
    <code>${n.script}</code>
    ${n.history.map(e=>`<button class="entry" data-do="history-${e.height}">#${e.height} <span>${N(e.txid)}</span>${j(`ledger`,15)}</button>`).join(``)}
    </details>
    <div class="actions"><button data-do="focus">${j(`focus`,16)}Focus</button>
    <button data-do="history-${n.last}">${j(`ledger`,16)}Ledger #${n.last}</button></div>`}(e,t):I(`Local archive`)+(e.error?`Data unavailable`:`Reading blocks…`)}(e),n.scrollTop=o,a&&n.querySelector(`[data-do="${CSS.escape(a)}"]`)?.focus({preventScroll:!0}),r&&e.panel===`jump`&&z(`jumpHeight`)?.select()}var n=class{host=z(`overlay`);last=``;birth=0;geometry=``;constructor(){this.host.innerHTML=`<svg width="100%" height="100%" fill="none" stroke-width="1.25">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" markerWidth="6" markerHeight="6" refX="8" refY="5" orient="auto">
          <path d="M0 0 10 5 0 10 2.5 5Z" fill="#cae2da"/>
        </marker>
      </defs>
      <g id="edges">
        <path id="inputEdge" stroke="#b6cee3" pathLength="1"/>
        <path id="outEdge" stroke="#91baa9" pathLength="1"/>
        <path id="returnEdge" stroke="#91baa9" pathLength="1"/>
        <g fill="#e9fffa"><circle id="inputEdgeHead"/><circle id="outEdgeHead"/><circle id="returnEdgeHead"/></g>
        <path id="junction" fill="#101919" stroke="#def2ef" d="M0-6 6 0 0 6-6 0Z"/>
      </g>
    </svg>
    <div class="tag" id="reward"></div><div class="tag" id="source"></div><div class="tag output" id="dest"></div><div class="tag output" id="loop"></div>`}tag(e,t,n,r,i){let a=z(e);a.textContent!==r&&(a.textContent=r),a.style.transform=`translate(${Math.round(t)}px,${Math.round(n)}px)`,a.style.opacity=String(i)}draw(e,t,n){let r=e.selected??(e.height===170&&!e.selection?e.frame?.stars.find(e=>e.first===9):void 0),i=t.graph.projected,a=r&&i.find(e=>e.star===r);if(this.host.hidden=!a||e.view!==`cosmos`||t.camera.graph<.93,!a||this.host.hidden)return;let{x:o,y:s,star:c}=a,b=e.height===170&&c.first===9,u=e.height+c.script;if(u!==this.last&&(this.birth=n,this.last=u,this.geometry=``),this.host.classList.toggle(`transfer`,b),!b){let e=c.first===0?`Genesis`:M(c.total);this.tag(`source`,o+20,s-14,e,1);return}let d=e.frame.changes[1],f=i.find(e=>e.star.script===d.created[0].script),p=e.reduced?2:(n-this.birth)*.001,m=i.find(t=>t.star.script===e.frame.changes[0].created[0].script),h=[o,s,f.x,f.y,m.x,m.y,innerWidth,innerHeight].map(e=>e.toFixed(2)).join();if(p>1.4&&h===this.geometry)return;this.geometry=p>1.4?h:``;let g=_(p*1.8,0,1),v=_((p-.55)*1.2,0,1),y=e.frame.changes[0].created[0];this.tag(`reward`,m.x-134,m.y+11,M(y.value)+` reward`,+(innerWidth>760&&m.x>152&&m.x<innerWidth-60&&m.y<innerHeight-190));let l=f.x-o,C=f.y-s,S=Math.max(1,Math.hypot(l,C)),x=-C/S,w=l/S,T=o+l*.52,E=s+C*.52,D=Math.min(124,S*.64),O=T+x*D,k=E+w*D,A=o+x*D,j=s+w*D,N=(e,t,n)=>{let r=this.host.querySelector(`#`+e);r.setAttribute(`d`,t),r.setAttribute(`marker-mid`,n===1?`url(#arrow)`:``);let i=document.getElementById(e+`Head`);if(i.setAttribute(`r`,n>0&&n<1?`2.6`:`0`),n>0&&n<1){let e=r.getPointAtLength(n*r.getTotalLength());i.setAttribute(`cx`,String(e.x)),i.setAttribute(`cy`,String(e.y))}r.setAttribute(`stroke-dasharray`,`${n} 1`)};N(`inputEdge`,`M${o} ${s} L${(o+T)/2} ${(s+E)/2} L${T} ${E}`,g),N(`outEdge`,`M${T} ${E} L${(T+f.x)/2} ${(E+f.y)/2} L${f.x} ${f.y}`,v),N(`returnEdge`,`M${T} ${E} Q${O} ${k} ${(O+A)*.5} ${(k+j)*.5} Q${A} ${j} ${o} ${s}`,v),document.getElementById(`junction`).setAttribute(`transform`,`translate(${T},${E}) scale(${g})`);let P=innerWidth<=760;this.tag(`source`,o-(P?62:82),s-37,M(d.spent[0].value),1),this.tag(`dest`,f.x-20,f.y-42,M(d.created[0].value),v),this.tag(`loop`,(o+T)*.5+x*D*1.02-20,(s+E)*.5+w*D*1.02+1,M(d.created[1].value),v)}};z(`ui`).innerHTML=`
  <header>
    <div class="brand"><img src="/seizu/mark.svg" width="34" alt="">${g}</div>
    <nav aria-label="Observatory">
      ${[`earth`,`cosmos`,`ledger`,`about`].map(e=>`<button id="${e}" data-do="${e}">${j(e)}<span>${e}</span></button>`).join(``)}
    </nav>
    <div class="status">
      <span class="local"><i></i>Bitcoin archive <b>0–170</b></span>
      <button title="Hide controls (H)" aria-label="Hide controls" data-do="display">${j(`display`,20)}<kbd>H</kbd></button>
    </div>
  </header>
  <main>
    <div class="tools">
      <button class="outline" id="layers" data-do="layers">${j(`layers`)} Layers ${j(`down`,14)}</button>
      <button id="stars" class="outline" data-do="stars">${j(`list`)} Scripts</button>
    </div>
    <div id="zoom">
      <button data-do="plus" aria-label="Zoom in" title="Zoom in">${j(`plus`)}</button>
      <button data-do="minus" aria-label="Zoom out" title="Zoom out">${j(`minus`)}</button>
      <button data-do="reset" aria-label="Reset camera" title="Reset camera">${j(`focus`,19)}</button>
    </div>
    <div id="reference"></div><span class="coverage device">BLOCKS 0–170</span>
    <div class="guide">${j(`pointer`,16)}Drag to orbit <em>·</em> Scroll to zoom</div>
    <div id="messages" role="status"></div>
    <aside id="panel" aria-label="Details" hidden></aside>
  </main>
  <footer>
    <div class="ruler">
      <div class="ticks">${t}</div>
      <span id="cursor"></span>
      <input type="range" id="seek" min="0" max="170" aria-label="Block height" value="169">
    </div>
    <div class="transport">
      <button class="stamp" data-do="jump" aria-label="Jump to a block or UTC date" title="Jump to a block or UTC date">
        <span class="device">BLOCK</span><strong id="height">—</strong>${j(`down`,16)}
        <time><span id="date"></span> <span id="time"></span></time>
      </button>
      <div class="controls">
        <button title="Previous block (←)" aria-label="Previous block" id="prev" data-do="prev">${j(`prev`,19)}</button>
        <button title="Play or pause (Space)" aria-label="Play" id="play" data-do="play">${j(`play`,18)}</button>
        <button title="Next block (→)" aria-label="Next block" id="next" data-do="next">${j(`next`,19)}</button>
        <label class="speed"><select id="speed" aria-label="Blocks per second" title="Blocks per second">
          <option value="1">1×</option><option value="5">5×</option><option value="25">25×</option>
        </select>${j(`down`,14)}</label>
      </div>
      <button class="shortcut" data-do="shortcut" title="Focus the block 9 reward at block 169">${j(`transfer`,20)}First transfer ${j(`jump`,15)}</button>
    </div>
  </footer>`;var U=new e,W=document.querySelector(`canvas`),G;try{G=new k(W,U)}catch(e){console.warn(`Using the local ledger`,e),U.fallback=!0,U.panel=`ledger`}var ne=new n,re=function(e,t,n){let r=new AbortController,i=r.signal;window.addEventListener(`hashchange`,()=>{location.hash===`#first-transfer`&&(e.intro=!1,e.display=!1,e.shortcut())},{signal:i});let a=new Map,o=!1,s=0,c=0,b=0;function u(){document.body.classList.remove(`idle`),clearTimeout(b),e.display&&(b=window.setTimeout(()=>document.body.classList.add(`idle`),1800))}function d(){e.display=!e.display,u(),e.update()}function f(){e.display?d():e.panel?e.toggle(null):e.selection&&e.view===`cosmos`?(e.selection=null,e.update()):e.home()}function p(t){e.focus.zoom=_(e.focus.zoom*t,.68,e.view===`earth`?2.8:4)}z(`ui`).addEventListener(`click`,t=>{let n=t.target.closest(`[data-do]`);n&&(t.detail&&n.blur(),function(t){let[n,r]=t.split(`-`);switch(n){case`earth`:case`cosmos`:e.world(n);break;case`about`:case`ledger`:case`layers`:case`stars`:case`jump`:n===`jump`&&(e.playing=!1),e.toggle(n);break;case`close`:f();break;case`display`:d();break;case`next`:e.step(1);break;case`prev`:e.step(-1);break;case`play`:e.play();break;case`shortcut`:e.shortcut();break;case`retry`:e.seek(e.requested);break;case`plus`:p(1.25);break;case`minus`:p(.8);break;case`reset`:e.home();break;case`focus`:e.approach();break;case`star`:e.select(e.frame.stars[Number(r)],!0);break;case`history`:e.playing=!1,e.seek(Number(r)),e.panel=`ledger`;break;case`layer`:{let t=r;e.layers[t]=!e.layers[t],e.update()}}}(n.dataset.do))},{signal:i}),z(`panel`).addEventListener(`submit`,t=>{t.preventDefault();let n=t.target.id===`jumpForm`?z(`jumpHeight`).valueAsNumber:e.times.findLastIndex(e=>e<=z(`jumpUTC`).valueAsNumber/1e3);n>=0&&n<=170&&(e.seek(n),e.toggle(null))},{signal:i}),z(`speed`).addEventListener(`change`,()=>{e.rate=Number(z(`speed`).value),z(`speed`).blur()},{signal:i});let m=z(`seek`);m.addEventListener(`input`,()=>{e.playing=!1,e.preview=m.valueAsNumber,V(e)},{signal:i}),m.addEventListener(`change`,()=>{e.preview=null,e.seek(m.valueAsNumber),m.blur()},{signal:i}),m.addEventListener(`pointercancel`,()=>{e.preview=null,e.update()},{signal:i}),window.addEventListener(`pointerdown`,()=>{e.intro=!1},{signal:i,capture:!0}),window.addEventListener(`pointermove`,u,{signal:i}),window.addEventListener(`keydown`,t=>{if(t.ctrlKey||t.altKey||t.metaKey||t.isComposing)return;if(e.intro=!1,t.key===`Escape`){f();return}let n=t.target;if(!n.matches(`input,select,textarea,[contenteditable]`)&&!(t.key===` `&&n.matches(`button,summary`)&&n.matches(`:focus-visible`))){if((t.key===`ArrowDown`||t.key===`ArrowUp`)&&e.panel===`stars`){let e=[...document.querySelectorAll(`#panel .entry`)],r=e.findIndex(e=>e===n);e.length&&e[_(r+(t.key===`ArrowUp`?-1:1),0,e.length-1)].focus(),t.preventDefault()}else{switch(t.key.toLowerCase()){case`h`:t.repeat||d();break;case`f`:e.approach();break;case` `:t.repeat||e.play();break;case`arrowright`:e.step(1);break;case`arrowleft`:e.step(-1);break;case`+`:case`=`:p(1.25);break;case`-`:p(.8);break;default:return}t.preventDefault()}}},{signal:i}),t.addEventListener(`wheel`,t=>{t.ctrlKey||t.metaKey||e.display||(e.intro=!1,t.preventDefault(),p(Math.exp(_(-t.deltaY*(t.deltaMode?.04:.0012),-.35,.35))))},{signal:i,passive:!1});let h=()=>{let[e,t]=a.values();return Math.hypot(e.x-t.x,e.y-t.y)};return t.addEventListener(`pointerdown`,n=>{n.button===0&&(e.display?d():([`layers`,`about`,`jump`].includes(e.panel??``)&&e.toggle(null),t.setPointerCapture(n.pointerId),a.set(n.pointerId,{x:n.clientX,y:n.clientY}),(o=a.size>1)&&(s=h())))},{signal:i}),t.addEventListener(`pointermove`,t=>{let n=a.get(t.pointerId);if(!n)return;let r=t.clientX-n.x,i=t.clientY-n.y;if(!o&&Math.hypot(r,i)<4)return;if(o=!0,n.x=t.clientX,n.y=t.clientY,a.size>1){let e=h();s&&e&&p(e/s),s=e;return}let c=3/(Math.min(innerWidth,innerHeight)*e.focus.zoom);e.focus.yaw+=(e.view===`earth`?-1:1)*r*c,e.focus.pitch=_(e.focus.pitch+(e.view===`earth`?1:-1)*i*c,-1.55,1.55)},{signal:i}),t.addEventListener(`pointercancel`,e=>{a.delete(e.pointerId),o=!0},{signal:i}),t.addEventListener(`pointerup`,t=>{if(!a.delete(t.pointerId)||o)return;let r=t.timeStamp-c<340;if(c=t.timeStamp,e.view===`cosmos`&&n){let i=n.pick(t.clientX,t.clientY,t.pointerType===`touch`?23:14);i?e.select(i,r||innerWidth<=760):e.panel===`inspect`&&e.toggle(null)}else r&&p(1.5)},{signal:i}),e.addEventListener(`change`,()=>H(e),{signal:i}),H(e),()=>{r.abort(),clearTimeout(b)}}(U,W,G?.graph),K=0,q=0,J=0,Y=0;function X(e){let t=K?Math.min(.1,(e-K)*.001):.016;K=e,U.playing&&U.requested===U.height&&U.height>=0?(J+=t*U.rate)>=1&&(--J,U.seek(U.height+1)):U.playing||(J=0),G&&!U.fallback&&(G.render(U,e,t),ne.draw(U,G,e),(Y=t>.026?Y+1:Math.max(0,Y-1))>70&&(U.quality=Math.max(.68,U.quality*.84),Y=0)),q=requestAnimationFrame(X)}function Z(){cancelAnimationFrame(q),K=0,document.hidden||(q=requestAnimationFrame(X))}function Q(e){e.preventDefault(),U.fallback=!0,U.panel=`ledger`,U.display=!1,U.update()}function $(){U.fallback=!G,U.update()}W.addEventListener(`webglcontextlost`,Q),W.addEventListener(`webglcontextrestored`,$),document.addEventListener(`visibilitychange`,Z),Z(),window.addEventListener(`pagehide`,e=>{e.persisted||(cancelAnimationFrame(q),document.removeEventListener(`visibilitychange`,Z),W.removeEventListener(`webglcontextlost`,Q),W.removeEventListener(`webglcontextrestored`,$),G?.dispose(),U.dispose(),re())});