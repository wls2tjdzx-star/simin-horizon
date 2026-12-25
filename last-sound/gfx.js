'use strict';
/* 화면 효과: 빛 번짐과 색 보정, 물, 날리는 잎, 붓 자국, 옷고름, 기와지붕 */
window.Gfx=(()=>{
const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a);
const HASH='float h(vec2 q){return fract(sin(dot(q,vec2(12.99,78.23)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}';
/* 후처리 */
let level=2,main,a,b,w=0,hh=0;const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad);
const pass=(f,u)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;'+f});
const bright=pass('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 s=min(texture2D(t,v+o*p).rgb,vec3(6.));c+=s*smoothstep(.95,1.7,max(s.r,max(s.g,s.b)));}gl_FragColor=vec4(c*.25,1.);}',{t:{value:null},p:{value:new T.Vector2()}});
const blur=pass('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*.2;c+=(texture2D(t,v+p*1.4).rgb+texture2D(t,v-p*1.4).rgb)*.2;c+=(texture2D(t,v+p*3.3).rgb+texture2D(t,v-p*3.3).rgb)*.13;c+=(texture2D(t,v+p*5.6).rgb+texture2D(t,v-p*5.6).rgb)*.07;gl_FragColor=vec4(c,1.);}',{t:{value:null},p:{value:new T.Vector2()}});
const comp=pass(HASH+`uniform sampler2D t,g;uniform vec2 r;void main(){vec3 c=texture2D(t,v).rgb+texture2D(g,v).rgb*.75;
 c=pow(max(c,0.),vec3(.93))*1.04;c=c/(1.+max(c-.8,0.)*.55);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.14);c=mix(c*vec3(.9,.97,1.1),c*vec3(1.05,1.01,.95),smoothstep(.02,.5,l));
 vec2 q=v-.5;c*=1.1*(1.-dot(q,q)*.42);vec2 px=v*r;float paper=n(px*vec2(.5,.09))*.5+n(px*vec2(.07,.45))*.3+h(px)*.2;c*=.965+paper*.07;gl_FragColor=vec4(max(c,0.),1.);
 #include <colorspace_fragment>
 }`,{t:{value:null},g:{value:null},r:{value:new T.Vector2(1,1)}});
function size(W,H,touch){w=Math.max(2,Math.floor(W));hh=Math.max(2,Math.floor(H));for(const o of [main,a,b])o?.dispose();const o={type:T.HalfFloatType};main=new T.WebGLRenderTarget(w,hh,{...o,samples:level>1?(touch?2:4):0});const s=[Math.ceil(w/4),Math.ceil(hh/4)];a=new T.WebGLRenderTarget(...s,{...o,depthBuffer:false});b=new T.WebGLRenderTarget(...s,{...o,depthBuffer:false})}
function render(R,scene,cam){if(!level||!main){R.setRenderTarget(null);R.render(scene,cam);return}
  const go=(m,to)=>{quad.material=m;R.setRenderTarget(to);R.render(qs,qc)},sh=R.shadowMap.autoUpdate;
  R.setRenderTarget(main);R.render(scene,cam);R.shadowMap.autoUpdate=false;bright.uniforms.t.value=main.texture;bright.uniforms.p.value.set(1/w,1/hh);go(bright,a);
  for(const k of [1,2.2]){blur.uniforms.t.value=a.texture;blur.uniforms.p.value.set(k*4/w,0);go(blur,b);blur.uniforms.t.value=b.texture;blur.uniforms.p.value.set(0,k*4/hh);go(blur,a)}
  comp.uniforms.t.value=main.texture;comp.uniforms.g.value=a.texture;comp.uniforms.r.value.set(w,hh);go(comp,null);R.shadowMap.autoUpdate=sh}
/* 가장자리에 빛이 도는 카툰 재질 */
function toon(grad,rim=.5){const m=new T.MeshToonMaterial({vertexColors:true,gradientMap:grad,side:T.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.rimC=rimC;s.fragmentShader='uniform vec3 rimC;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6)*smoothstep(-.2,.7,normal.y+normal.x*-.4);outgoingLight+=rimC*rim*${rim.toFixed(2)};\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'rim'+rim;return m}
const rimC={value:new T.Color('#ffd2a0')};
/* 물: 하늘빛을 받는 잔물결과 해 그림자 */
const water=new T.ShaderMaterial({uniforms:{t:{value:0},c:{value:new T.Color()},f:{value:new T.Color()},s:{value:new T.Color()}},vertexShader:'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:HASH+`varying vec3 p;uniform float t;uniform vec3 c,f,s;void main(){vec3 e=normalize(cameraPosition-p);float d=distance(cameraPosition,p);vec2 q=p.xz;
 float a=n(q*vec2(.16,.5)+vec2(t*.12,t*.3)),b=n(q*vec2(.4,1.3)-vec2(t*.2,t*.25)+a*2.);float w=a*.6+b*.4,fr=pow(1.-max(e.y,0.),3.);
 vec3 o=mix(c*.55,mix(c,f,.75),clamp(fr*.9+(w-.5)*.5,0.,1.));float line=smoothstep(.035,.0,abs(w-.56))*smoothstep(130.,25.,d);o=mix(o,f*1.15,line*.55);
 vec2 sd=normalize(vec2(-.52,-.83));float along=dot(normalize(p.xz-cameraPosition.xz),sd);o+=s*smoothstep(.975,1.,along)*smoothstep(.52,.7,b)*1.9;
 float r=length(q),ring=sin(r*2.2-t*1.8+n(q*.4)*3.);o=mix(o,f*1.2,smoothstep(.86,1.,ring)*smoothstep(34.,24.,r)*.5);gl_FragColor=vec4(mix(o,f,smoothstep(50.,170.,d)),1.);
 #include <colorspace_fragment>
 }`});
const skyFrag=`varying vec3 p;uniform vec3 a,b,s;uniform float t,night;${HASH}float fb(vec2 q){return n(q)*.55+n(q*2.1+7.)*.3+n(q*4.3+3.)*.15;}
 void main(){float y=max(p.y,0.);vec3 c=mix(mix(b,s,.25),b,smoothstep(0.,.12,y));c=mix(c,a,smoothstep(.06,.52,y));vec3 L=normalize(vec3(-.52,.2,-.83));float d=distance(p,L);
 c+=night*step(.9965,h(floor(p.xy*170.)))*smoothstep(.2,.5,y)*.9;c=mix(c,s*1.7,1.-smoothstep(.108,.113,d));c=mix(c,s*1.1,smoothstep(.004,.0,abs(d-.15))*.6);c+=s*.34*exp(-d*4.2);
 vec2 q=vec2(atan(p.x,-p.z)*2.6,y*11.);q.x+=t*.012;float w=fb(q+vec2(fb(q*.8+t*.01)*1.6,0.)),m=smoothstep(.015,.09,y)*smoothstep(.75,.25,y),k=smoothstep(.53,.56,w)*m;
 vec3 lit=mix(mix(b,vec3(1.),.45),s*1.15,exp(-d*2.2));c=mix(c,mix(mix(a,b,.6),lit,smoothstep(.55,.68,w)),k*.82);c=mix(c,a*.55,smoothstep(.012,.0,abs(w-.548))*m*.42);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`;
/* 날리는 잎과 반딧불 */
const LN=130,leaf=new T.InstancedMesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,0,.17,-.1,.03,0,0,0,-.17,0,0,.17,0,0,-.17,.1,.03,0],3)),new T.MeshBasicMaterial({side:T.DoubleSide}),LN),L=Array.from({length:LN},()=>({p:V(rnd(-24,24),rnd(0,13),rnd(-24,4)),v:rnd(.5,1.4),a:rnd(0,9)})),D=new T.Object3D();leaf.frustumCulled=false;
const GN=70,gp=new Float32Array(GN*3),gg=new T.BufferGeometry();for(let i=0;i<GN;i++){gp[i*3]=rnd(-38,38);gp[i*3+1]=rnd(0,16);gp[i*3+2]=rnd(-42,4)}gg.setAttribute('position',new T.BufferAttribute(gp,3));
const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.25,'#fff');r.addColorStop(.45,'#fff5');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const glow=new T.Points(gg,new T.PointsMaterial({size:.34,map:dot,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));glow.frustumCulled=false;
function weather(cols,g){for(let i=0;i<LN;i++)leaf.setColorAt(i,new T.Color(cols[i%cols.length]));leaf.instanceColor.needsUpdate=true;glow.material.color.set(g).multiplyScalar(2)}
function update(t,dt,cx,cz){water.uniforms.t.value=t;for(let i=0;i<LN;i++){const l=L[i],p=l.p;p.y-=l.v*dt;p.x+=(Math.sin(t*.8+l.a)*.8+.9)*dt;p.z+=Math.cos(t*.6+l.a)*.4*dt;if(p.y<-.5||p.x>cx+26){p.set(cx+rnd(-26,22),rnd(8,13),cz+rnd(-24,4))}D.position.copy(p);D.rotation.set(t*l.v+l.a,l.a+t*.5,Math.sin(t*2+l.a));D.updateMatrix();leaf.setMatrixAt(i,D.matrix)}leaf.instanceMatrix.needsUpdate=true;
  for(let i=0;i<GN;i++){gp[i*3+1]+=dt*(.25+(i%5)*.09);gp[i*3]+=Math.sin(t*.7+i)*dt*.35;if(gp[i*3+1]>17)gp[i*3+1]=0}gg.attributes.position.needsUpdate=true}
/* 마른 붓 자국 */
const brush=(()=>{const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d'),im=g.createImageData(512,128);const row=Array.from({length:128},()=>[rnd(.35,1),rnd(.55,1.05),rnd(0,.12)]);for(let y=0;y<128;y++)for(let x=0;x<512;x++){const u=x/511,e=Math.min(1,(Math.min(y,127-y))/14),r=row[y],dry=u>r[1]-.25?Math.max(0,1-(u-r[1]+.25)*4):1,al=(u>r[2]?1:0)*dry*r[0]*e*(.82+.18*Math.random());im.data.set([255,255,255,al*255],(y*512+x)*4)}g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
function arc(r0,r1,half){const p=[],u=[],ix=[],n=30;for(let i=0;i<=n;i++){const a=-half+2*half*i/n,k=Math.sin(Math.PI*Math.min(1,.12+i/n*.88))**.6,m=(r0+r1)/2,q=(r1-r0)/2*k;for(const [r,v] of [[m-q,0],[r1-(r1-m-q)*.2,1]]){p.push(Math.sin(a)*r,0,Math.cos(a)*r);u.push(i/n,v)}if(i<n){const b=i*2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g}
/* 옷고름: 점 사슬이 몸을 따라 휘날린다 */
class Ribbon{constructor(scene,parent,at,col,len=1.5,wd=.13){this.o=new T.Object3D();this.o.position.set(...at);parent.add(this.o);this.n=8;this.s=len/7;this.w=wd;this.pt=Array.from({length:8},()=>V());this.old=Array.from({length:8},()=>V());this.pos=new Float32Array(48);const ix=[];for(let i=0;i<7;i++){const b=i*2;ix.push(b,b+1,b+2,b+1,b+3,b+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.pos,3));g.setIndex(ix);this.m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));this.m.frustumCulled=false;scene.add(this.m);this.k=rnd(0,9);this.new=true}
 update(t,dt,vis,ry){this.m.visible=vis;if(!vis){this.new=true;return}const h=this.o.getWorldPosition(V()),P=this.pt,O=this.old;if(this.new||h.distanceTo(P[0])>3){P.forEach((p,i)=>{p.copy(h);p.y-=i*this.s;O[i].copy(p)});this.new=false}
  const f=.9;for(let i=1;i<8;i++){const p=P[i],x=p.x,y=p.y,z=p.z;p.x+=(p.x-O[i].x)*f+(Math.sin(t*3+i*.8+this.k)*2.4+2)*dt*dt;p.y+=(p.y-O[i].y)*f-9*dt*dt;p.z+=(p.z-O[i].z)*f+Math.cos(t*2.6+i*.7+this.k)*2.2*dt*dt;O[i].set(x,y,z)}P[0].copy(h);
  for(let q=0;q<3;q++)for(let i=1;i<8;i++){const d=P[i].clone().sub(P[i-1]),l=d.length()||1e-4;P[i].copy(P[i-1]).addScaledVector(d,this.s/l);if(P[i].y<.06)P[i].y=.06}
  const cx=Math.cos(ry),cz=-Math.sin(ry);for(let i=0;i<8;i++){const q=this.w*(.35+.65*i/7)/2;this.pos.set([P[i].x-cx*q,P[i].y,P[i].z-cz*q,P[i].x+cx*q,P[i].y,P[i].z+cz*q],i*6)}this.m.geometry.attributes.position.needsUpdate=true}}
/* 추녀가 들리고 기왓골이 진 지붕(가로세로 1.5, 높이 1) */
const roof=(()=>{const p=[],X=.75,Z=.72,RX=.34,n=matchMedia('(pointer:coarse)').matches?16:26,m=5;const f=(side,u,t)=>{const ex=RX+(X-RX)*t,ez=.02+(Z-.02)*t,rib=.035*Math.pow(Math.abs(Math.cos(u*Math.PI*n/4)),.6)*Math.min(1,t*3),y=Math.pow(1-t,1.65)+.17*Math.pow(Math.abs(u),3.5)*t*t+rib,o=1+.05*Math.pow(Math.abs(u),4)*t;return side===0?[u*ex*o,y,ez*o]:side===1?[-u*ex*o,y,-ez*o]:side===2?[ex*o,y,-u*ez*o]:[-ex*o,y,u*ez*o]};
 for(let s=0;s<4;s++)for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=-1+2*i/n,v=-1+2*(i+1)/n,a=j/m,b=(j+1)/m;p.push(...f(s,u,a),...f(s,u,b),...f(s,v,a),...f(s,v,a),...f(s,u,b),...f(s,v,b))}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g})();
return {size,render,toon,rimC,water,skyFrag,leaf,glow,weather,update,brush,arc,Ribbon,roof,get level(){return level},drop(){level=level>1?1:0}};
})();
