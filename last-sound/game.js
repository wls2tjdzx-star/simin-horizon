'use strict';
{
const $=i=>document.getElementById(i),PI=Math.PI,TAU=PI*2,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const touch=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=22;let BEAT=.6; // 무대 반지름, 한 박의 길이(무대마다 빨라진다)
if(touch)document.body.classList.add('touch');
$('keys').textContent=touch?'왼쪽 화면을 끌어 이동, 오른쪽 단추로 공격. 가운데 북에 표시가 모일 때 치면 정박. 세 번째 타격 직후 교대하면 이어치기, 맞기 직전에 회피하면 시간이 느려집니다.':'이동 WASD · 공격 J 또는 클릭 · 기술 K · 회피 Space · 교대 1 2 3 · 합주 L · 멈춤 Esc. 북에 표시가 모일 때 치면 정박. 세 번째 타격 직후 교대하면 이어치기, 맞기 직전에 회피하면 시간이 느려집니다.';

/* ───────── 소리(sound.js)를 부르는 짧은 이름 ───────── */
const S$=Sound,note=S$.note,audio=S$.live,side=x=>x===undefined?0:clamp((x-G.x)/14,-.8,.8);
const buk=(at,v=.5)=>S$.play('buk',{at,vol:v,rev:.2}),gong=(at,v=.3)=>S$.play('jing',{at,vol:v*1.4,rev:.4}),pluck=(at,f,v=.2)=>S$.pluck(at,f,v);
let bt=0; // 박자 시계: 타격 정지 효과와 무관하게 흐른다
const beatErr=()=>{const r=bt%BEAT;return Math.min(r,BEAT-r)};

/* ───────── 장면 ───────── */
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:!touch,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.1,500);scene.fog=new THREE.Fog(0,30,130);
const hemi=new THREE.HemisphereLight(0xffffff,0x445566,1.5),sun=new THREE.DirectionalLight(0xffffff,2.6);scene.add(hemi,sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:80});sun.shadow.normalBias=.06;
const grad=new THREE.DataTexture(new Uint8Array([88,150,215,255]),4,1,THREE.RedFormat);grad.needsUpdate=true;
const toon=(rim=.5)=>Gfx.toon(grad,rim);
const hull=w=>{const m=new THREE.MeshBasicMaterial({color:0x5a4a52,vertexColors:true,side:THREE.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*'+w.toFixed(3)+';')};m.customProgramCacheKey=()=>'h'+w;return m};
const HULL=hull(.03),HULLBIG=hull(.1);

// 색칠한 기본 도형들을 한 덩어리로 합친다: [도형,색,위치,회전,크기,외곽선 없음]
const thin=a=>a.map(p=>[p[0],p[1],p[2]||[0,0,0],p[3]||[0,0,0],p[4]??1,true]);
function M(parts,jit=0){const P=[],N=[],C=[],UV=[],tex=parts.some(p=>p[6]),e=new THREE.Euler(),q=new THREE.Quaternion();
  for(const [geo,col,p=[0,0,0],r=[0,0,0],s=1,,uv] of parts){const g=geo.index?geo.toNonIndexed():geo.clone(),S=Array.isArray(s)?V(...s):V(s,s,s);
    g.applyMatrix4(new THREE.Matrix4().compose(V(...p),q.setFromEuler(e.set(...r)),S));if(geo.userData.soft&&jit>=0){const n=g.attributes.normal,q=V();for(let i=0;i<n.count;i++)if(n.getZ(i)>-.2){q.set(n.getX(i)*.3,n.getY(i)*.3+.28,n.getZ(i)*.3+.8).normalize();n.setXYZ(i,q.x,q.y,q.z)}}const two=Array.isArray(col),c0=new THREE.Color(two?col[0]:col),c1=new THREE.Color(two?col[1]:col),c=new THREE.Color(),a=g.attributes;let lo=1e9,hi=-1e9;if(two)for(let i=0;i<a.position.count;i++){lo=Math.min(lo,a.position.getY(i));hi=Math.max(hi,a.position.getY(i))}
    let q1=1;for(let i=0;i<a.position.count;i++){if(jit>0&&i%6===0)q1=1+rnd(-jit,jit);if(tex)UV.push(uv?a.uv.getX(i):.5,uv?a.uv.getY(i):.004);P.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));N.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));c.copy(c0);if(two)c.lerp(c1,(a.position.getY(i)-lo)/(hi-lo||1));const sh=.91+.09*a.normal.getY(i);c.multiplyScalar(sh);C.push(c.r*q1,c.g*q1,c.b*q1)}}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));o.setAttribute('color',new THREE.Float32BufferAttribute(C,3));if(tex)o.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));if(parts.some(p=>p[5]))o.hull=M(parts.filter(p=>!p[5]),-1);return o}
const ball=new THREE.SphereGeometry(1,18,13),box=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(1,1,1,14),cone=new THREE.ConeGeometry(1,1,12),cap=new THREE.CapsuleGeometry(1,1.6,4,10),tor=new THREE.TorusGeometry(1,.12,8,24),rock=new THREE.IcosahedronGeometry(1,0),puff=new THREE.IcosahedronGeometry(1,1);
const lathe=(pts,n=20)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),n);
const taper=(a,b,h,n=20)=>new THREE.CylinderGeometry(a,b,h,n);
function solid(geo,mat,out=HULL){const g=new THREE.Group(),m=new THREE.Mesh(geo,mat);m.castShadow=true;g.add(m);if(out)g.add(new THREE.Mesh(geo.hull||geo,out));return g}

/* ───────── 세 수호자 ───────── */
const SKIN='#e9b48c',DARK='#1d2a30',CREAM='#fff0d2';
const HEROES=[
 {name:'두리',role:'북',color:'#d8412f',hp:160,speed:6.2,cd:.44,skill:'지축 울림',scd:7,say:'땅부터 깨우자!'},
 {name:'가야',role:'현',color:'#2f8f8a',hp:115,speed:7.8,cd:.27,skill:'열두 줄 가르기',scd:5,say:'한 줄도 끊기지 않아.'},
 {name:'소슬',role:'피리',color:'#efb23e',hp:95,speed:7,cd:.32,skill:'회오리 가락',scd:8,say:'바람이 길을 알려 줘요.'}
];
const Art=HeroArt({M,solid,toon,hull,grad,scene,box}),pose=Art.pose; // 생김새와 자세는 heroes.js
HEROES.forEach((h,i)=>{Object.assign(h,Art.make(i,Gfx.Ribbon));h.max=h.hp});

/* ───────── 도자기 괴물 ───────── */
const WHITE='#f1efe4',COB='#2b56a3',GOLD='#e2a93b';
const Mon=MonsterArt({M,toon,grad,ball,box,cyl,cone,tube:Art.tube}),B_=k=>Mon.kinds[k]; // 생김새는 monsters.js
const KIND={
 m:{hp:62,sp:4.9,dmg:12,r:.6,h:1.6},s:{hp:50,sp:2.9,dmg:11,r:.55,h:2.5},b:{hp:240,sp:2.5,dmg:22,r:1.15,h:3},p:{hp:30,sp:6,dmg:20,r:.5,h:1.5},r:{hp:95,sp:3.6,dmg:20,r:.85,h:1.9},j:{hp:1,sp:0,dmg:0,r:.6,h:1.2},t:{hp:110,sp:0,dmg:0,r:.8,h:2.6},K:{hp:7600,sp:1.7,dmg:22,r:2.5,h:7.6},
 T:{hp:2900,sp:0,dmg:20,r:1.9,h:3.4,scale:1.3},F:{hp:3700,sp:2.2,dmg:22,r:1.7,h:3.6,scale:1.15}
};
KIND.E={...KIND.b,hp:950,dmg:28,r:1.8,h:4.7,scale:1.6,sp:2.8};
for(const k in KIND)Object.assign(KIND[k],{body:B_(k).body,map2:B_(k).map2});const handGeo=Mon.hand;
// 무대의 주인들
const BOSS={T:['두꺼비 연적','시장의 물을 다 마셔 버린 녀석'],F:['목어','제 소리를 잃고 사나워진 나무 물고기'],K:['고요','“조용히. 이제 모두 쉬어라.”']},isBoss=e=>e.k in BOSS;

/* ───────── 효과 ───────── */
const flat=g=>g.rotateX(-PI/2),FXG={ring:flat(new THREE.RingGeometry(.86,1,56)),disc:flat(new THREE.CircleGeometry(1,40)),
 arc:Gfx.arc(.5,1.06,1.25),fist:Gfx.arc(.3,1.05,.8),line:new THREE.BoxGeometry(1,.05,1)};
const fx=[],pool={};
function eff(k,x,y,z,col,d,f){const m=(pool[k]||=[]).pop()||new THREE.Mesh(FXG[k],new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:!k.startsWith('star'),side:THREE.DoubleSide,fog:false,map:k==='arc'||k==='fist'?Gfx.brush:null}));
  m.material.color.set(col).multiplyScalar(k==='disc'?1:1.55);m.position.set(x,y,z);m.rotation.set(0,0,0);m.scale.setScalar(.001);m.renderOrder=k==='star'?6:k==='star2'?5:0;scene.add(m);const o={k,m,t:0,d,f};fx.push(o);return o}
const ring=(x,z,r,col,d=.4,y=.12)=>eff('ring',x,y,z,col,d,(m,p)=>{m.scale.setScalar(r*(1-(1-p)**3)+.01);m.material.opacity=1-p*p});
function arc(k,x,z,a,r,col,flip){eff(k,x,1.05,z,col,.2,(m,p)=>{m.rotation.set(0,a+(flip?-1:1)*(.5-p*1),flip?.18:-.18);m.scale.set(r*(.75+p*.3),1,r*(.75+p*.3));m.material.opacity=1-p*p})}
const SH=240,shard=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.2),new THREE.MeshToonMaterial({gradientMap:grad}),SH),sh=Array.from({length:SH},()=>({t:0,p:V(),v:V(),s:1})),dum=new THREE.Object3D();let shi=0;
shard.frustumCulled=false;for(let i=0;i<SH;i++)shard.setColorAt(i,new THREE.Color('#fff'));scene.add(shard);
function burst(x,y,z,n,cols,pow=6,dx=0,dz=0){for(let i=0;i<n;i++){const s=sh[shi],a=rnd(TAU);s.t=rnd(.6,1.2);s.p.set(x+rnd(-.3,.3),y+rnd(-.4,.4),z+rnd(-.3,.3));s.v.set(Math.cos(a)*rnd(pow)+dx*rnd(.4,1)*pow*1.6,rnd(2,pow*1.3),Math.sin(a)*rnd(pow)+dz*rnd(.4,1)*pow*1.6);s.s=rnd(.5,1.5);shard.setColorAt(shi,new THREE.Color(cols[i%cols.length]));shi=(shi+1)%SH}shard.instanceColor.needsUpdate=true}
const texts=[];const say=(x,y,z,s,col,size=20)=>{texts.push({p:V(x+rnd(-.3,.3),y,z),s,col,size,t:0});if(texts.length>40)texts.shift()};
let shake=0,stop=0,zoom=0,kx=0,kz=0,slowmo=0,lines=0;
const star=(()=>{const p=[],n=9;for(let i=0;i<n;i++){const a=i/n*TAU+rnd(-.15,.15),l=i%2?rnd(.5,.75):rnd(1,1.5),w=.12;p.push(Math.cos(a)*l,Math.sin(a)*l,0,Math.cos(a+PI/2)*w,Math.sin(a+PI/2)*w,0,Math.cos(a-PI/2)*w,Math.sin(a-PI/2)*w,0)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g})();FXG.star=star;FXG.star2=star.clone();
// 맞은 자리에 터지는 먹빛 테두리의 섬광
function spark(x,y,z,s,col){const a=rnd(TAU),f=(q,o)=>(m,p)=>{m.quaternion.copy(cam.quaternion);m.rotateZ(a);m.scale.setScalar(s*q*(p<.25?.55+p*2.4:1.15*(1-(p-.25)*1.2))+.001);m.material.opacity=o};eff('star2',x,y,z,'#14282e',.13,f(1.28,.9)).m.material.color.set('#14282e');eff('star',x,y,z,col,.13,f(1,1))}
function kick(ax,az,v){if(calm)return;kx+=ax*v;kz+=az*v}
const buzz=ms=>{try{if(touch)navigator.vibrate?.(ms)}catch(e){}};

/* ───────── 무대 풍경 ───────── */
const STAGES=[
 {name:'가라앉은 시장',sub:'굿거리장단. 물 위에 남은 등불 몇 개. 소리가 사라진 첫 동네다.',sky:['#174a5c','#e8a27c'],fog:'#7f9d98',sun:'#ffd2a0',floor:['#7d9793','#638480','#e9d7ae'],hills:['#2b5f69','#477a7e','#739692'],leaf:'#2f6f5c',water:'#1f6f78',leaves:['#f3b9a8','#ffe3d6','#7fb59a'],glow:'#ffc766',bell:[24,40,-92,5.5],waves:[{m:7},{m:9,p:3},{m:6,s:4},{m:7,s:3,p:3,E:1},{T:1,m:3}]},
 {name:'붉은 산사',sub:'자진모리장단. 단풍은 지는데 바스락 소리가 나지 않는다.',sky:['#7e2f36','#f5bd68'],fog:'#d98f61',sun:'#ffe0a8',floor:['#c49a76','#a97c5f','#f3dcaa'],hills:['#6b2c33','#97463c','#c36f4d'],leaf:'#d8412f',water:'#8a3f3c',leaves:['#d8412f','#f08a35','#efb23e'],glow:'#ff9a4a',bell:[-20,36,-86,7],waves:[{m:8,s:4,r:3},{m:8,s:3,b:3,p:4},{m:6,s:3,r:2,p:3,E:2},{F:1,m:2,s:2}]},
 {name:'종의 심장',sub:'휘모리장단. 여기서는 숨소리마저 빨려 들어간다.',sky:['#39305e','#e9c9cf'],fog:'#a893b4',sun:'#fff0f0',floor:['#d9d3d4','#b9b0bd','#8d3a52'],hills:['#4b4176','#74659a','#a08db5'],leaf:'#efe9ee',water:'#4a4080',leaves:['#ffffff','#e9d6ee','#c9b6df'],glow:'#c6a8ff',bell:null,waves:[{m:8,s:4,r:4,p:4},{m:6,s:5,b:4,p:4},{K:1}]}
];
const sky=new THREE.Mesh(new THREE.SphereGeometry(240,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new THREE.Color()},b:{value:new THREE.Color()},s:{value:new THREE.Color()},t:{value:0},night:{value:0}},
 vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:Gfx.skyFrag}));scene.add(sky,Gfx.leaf,Gfx.glow);
const JADE='#2f8f7a',peg=new THREE.CylinderGeometry(1,1,1,6);
// 기와집: 기단, 붉은 기둥, 창호, 단청 두른 처마. 불 켜진 창은 따로 모아 빛나게 그린다
function house(o,lit,x,z,a,s,wall,roof,tilt=0,gate=false,yb=-1,tier=1){const c=Math.cos(a),n=Math.sin(a),at=(u,y,w)=>[x+(u*c+w*n)*s,y*s+yb,z+(-u*n+w*c)*s],q=[0,a,tilt],B=(col,u,y,w,sx,sy,sz)=>o.push([box,col,at(u,y,w),q,[sx*s,sy*s,sz*s],Math.min(sx,sy)<.12]);
  if(tier===1)B('#9a9488',0,.2,0,4.9,.5,3.9);
  if(!gate){B(wall,0,1.6,0,4,2.8,3);for(const u of [-1.25,0,1.25]){lit.push([box,'#ffbf62',at(u,1.55,1.52),q,[.92*s,1.5*s,.06*s]]);for(let k=-1;k<2;k++){B('#5d3528',u+k*.24,1.55,1.57,.045,1.5,.04);B('#5d3528',u,1.55+k*.42,1.57,.92,.045,.04)}B('#5d3528',u,2.35,1.55,1.08,.1,.1);B('#5d3528',u,.76,1.55,1.08,.1,.1)}}
  else B('#5d3528',0,2.55,0,3.9,.4,.3);
  for(const u of [-1.95,-.65,.65,1.95])if(!gate||Math.abs(u)>1)for(const w of gate?[0]:[1.62])o.push([cyl,'#b03a2b',at(u,1.6,w),q,[.15*s,2.9*s,.15*s]],[cyl,'#efe3c6',at(u,.42,w),q,[.17*s,.3*s,.17*s]]);
  B(JADE,0,3.02,0,4.5,.22,3.5);B('#d8412f',0,3.2,0,4.75,.14,3.75);
  for(let k=-7;k<8;k++){const u=k*.34;o.push([peg,k%2?JADE:'#2b56a3',at(u,3.33,2.02),[PI/2,0,-a],[.085*s,.5*s,.085*s],true],[peg,'#efb23e',at(u,3.33,2.28),[PI/2,0,-a],[.05*s,.03*s,.05*s],true])}
  o.push([Gfx.roof,roof,at(0,3.32,0),q,[4.3*s,1.75*s,3.7*s]]);B('#e8e0cd',0,5.08,0,2.95,.16,.2);B(roof,0,5.2,0,3.1,.16,.28);for(const u of [-1.5,1.5])o.push([ball,roof,at(u,5.36,0),q,[.16*s,.32*s,.16*s]])}
function pine(o,x,z,h,cols){let px=x,py=-1,pz=z;const lean=rnd(-.35,.35);for(let k=0;k<4;k++){const nx=px+lean*(k%2?-1:1.4)*h*.22,ny=py+h/4+.3,dx=nx-px,dy=ny-py,l=Math.hypot(dx,dy);o.push([taper(.13+.05*(3-k),.18+.06*(3-k),l+.15,7),'#6b3b2a',[(px+nx)/2,(py+ny)/2,pz],[0,0,-Math.atan2(dx,dy)]]);px=nx;py=ny;if(k)for(let b=0;b<3;b++){const a=rnd(TAU),w=rnd(.9,1.5)*(1.25-k*.16),X=px+Math.cos(a)*w*.8,Z=pz+Math.sin(a)*w*.7,Y=py+rnd(-.25,.35);o.push([puff,cols[0],[X,Y,Z],[0,rnd(3),0],[w,.3,w*.85]],[puff,cols[1],[X-.08,Y+.2,Z],[0,rnd(3),0],[w*.8,.24,w*.7]],[puff,cols[2],[X-.18,Y+.37,Z],[0,rnd(3),0],[w*.48,.17,w*.42]])}}}
function maple(o,x,z,h,cols){o.push([taper(.12,.3,h+1.6,7),'#4a3128',[x,h/2-.8,z],[0,0,rnd(-.1,.1)]]);for(const s of [-1,1])o.push([taper(.06,.12,1.7,6),'#4a3128',[x+s*.55,h*.72,z],[0,0,-s*.8]]);for(let b=0;b<9;b++){const a=b*2.4,q=.35+b*.13;o.push([puff,cols[b%3],[x+Math.cos(a)*q*1.1,h+.1+rnd(-.5,1.3),z+Math.sin(a)*q],[rnd(3),rnd(3),0],[rnd(.65,1.05),rnd(.5,.8),rnd(.65,1.05)]])}}
// 상서로운 구름: 둥근 머리와 길게 흐르는 꼬리
function cloud(o,x,y,z,s,c1,c2){for(const [u,v,q] of [[0,0,1],[1.1,-.15,.8],[-1.1,-.2,.75],[.5,.55,.7],[-.45,.45,.6]])o.push([ball,c1,[x+u*s,y+v*s,z],[0,0,0],[q*s,q*s*.72,q*s*.4]],[tor,c2,[x+u*s,y+v*s,z+q*s*.36],[0,0,0],[q*s*.52,q*s*.38,q*s*.5]]);o.push([ball,c1,[x+2.6*s,y-.5*s,z],[0,0,-.08],[2*s,.22*s,.3*s]],[ball,c1,[x-2.4*s,y-.55*s,z],[0,0,.08],[1.7*s,.2*s,.3*s]])}
let world;
function build(i){const S=STAGES[i];if(world){scene.remove(world);world.traverse(o=>{if(o.isMesh&&o.geometry!==handGeo&&o.geometry!==KIND.K.body){o.geometry.dispose();o.material.map?.dispose()}})}world=new THREE.Group();scene.add(world);
  sky.material.uniforms.a.value.set(S.sky[0]);sky.material.uniforms.b.value.set(S.sky[1]);sky.material.uniforms.s.value.set(S.sun);scene.fog.color.set(S.fog);sun.color.set(S.sun);hemi.color.set(S.sky[1]).lerp(new THREE.Color('#fff'),.6);hemi.groundColor.set(S.hills[0]);Gfx.rimC.value.set(S.sun);sky.material.uniforms.night.value=i===2?1:0;Gfx.weather(S.leaves,S.glow);const fogC=new THREE.Color(S.fog);
  // 먹으로 겹쳐 그린 듯한 산줄기
  S.hills.slice().reverse().forEach((col,k)=>{const rad=190-k*30,p=[],n=160,ph=rnd(9);for(let j=0;j<n;j++){const f=q=>{const a=q/n*TAU;return [Math.sin(a)*rad,(26-k*7)+Math.sin(a*5+ph)*6+Math.sin(a*13+ph*2)*4+Math.sin(a*31)*1.5,Math.cos(a)*rad]},a=f(j),b=f((j+1)%n);p.push(a[0],-9,a[2],b[0],-9,b[2],...a,b[0],-9,b[2],...b,...a)}
    const g=new THREE.BufferGeometry(),C=[],top=new THREE.Color(col),mist=fogC.clone().lerp(new THREE.Color(S.sky[1]),.45),q=new THREE.Color();for(let j=0;j<p.length;j+=3){q.copy(p[j+1]<-5?mist:top);C.push(q.r,q.g,q.b)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));world.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false})))});
  Gfx.water.uniforms.c.value.set(S.water);Gfx.water.uniforms.f.value.copy(fogC).lerp(new THREE.Color(S.sky[1]),.45);Gfx.water.uniforms.s.value.set(S.sun);const water=new THREE.Mesh(new THREE.CircleGeometry(200,48),Gfx.water);water.rotation.x=-PI/2;water.position.y=-2.2;world.add(water);
  // 바닥: 돌판을 두르고 가운데에 삼태극과 연꽃, 테두리에 단청 띠
  const cv=document.createElement('canvas'),Q=touch?1024:2048;cv.width=cv.height=Q;const g=cv.getContext('2d');g.scale(Q/1024,Q/1024);g.fillStyle='#4a5653';g.fillRect(0,0,1024,1024);g.translate(512,512);
  const mixc=(a,b,k)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),k).getHexString();
  for(let r=2;r<8;r++){const n=8+r*6,a0=r*.3,w=TAU/n;for(let j=0;j<n;j++){const r0=r*57+1.2,r1=(r+1)*57-1.2,b=a0+j*w+1.2/r0,c=a0+(j+1)*w-1.2/r0;const path=()=>{g.beginPath();g.arc(0,0,r1,b,c);g.arc(0,0,r0,c,b,true);g.closePath()};
    path();g.fillStyle=mixc(mixc(S.floor[0],S.floor[1],rnd()),rnd()<.5?'#ffffff':'#1d2a30',rnd(.13));g.fill();g.save();path();g.clip();
    for(let k=0;k<16;k++){const a=rnd(b,c),d=rnd(r0,r1);g.fillStyle=rnd()<.5?'#ffffff':'#101c20';g.globalAlpha=rnd(.03,.1);g.beginPath();g.ellipse(Math.cos(a)*d,Math.sin(a)*d,rnd(3,20),rnd(2,7),rnd(3),0,TAU);g.fill()}
    g.lineWidth=4;g.globalAlpha=.28;g.strokeStyle='#ffffff';g.beginPath();g.arc(0,0,Math.sin((b+c)/2)<0?r1:r0,b,c);g.stroke();g.strokeStyle='#0d181c';g.beginPath();g.arc(0,0,Math.sin((b+c)/2)<0?r0:r1,b,c);g.stroke();
    if(rnd()<.2){g.globalAlpha=.5;g.lineWidth=1.6;let a=rnd(b,c),d=r0;g.beginPath();while(d<r1){g.lineTo(Math.cos(a)*d,Math.sin(a)*d);a+=rnd(-.03,.03);d+=9}g.stroke()}g.restore();g.globalAlpha=1}}
  const petals=(n,r0,r1,w,cols)=>{for(let j=0;j<n;j++){g.save();g.rotate(j/n*TAU);cols.forEach((col,k)=>{const q=1-k*.27,e=r0+(r1-r0)*q;g.fillStyle=col;g.beginPath();g.moveTo(r0,0);g.quadraticCurveTo(r0+(e-r0)*.45,-w*q,e,0);g.quadraticCurveTo(r0+(e-r0)*.45,w*q,r0,0);g.fill()});g.restore()}},disc=(r,col)=>{g.fillStyle=col;g.beginPath();g.arc(0,0,r,0,TAU);g.fill()},circ=(r,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()};
  const F=S.floor[2],K1=mixc('#b23a2c',S.floor[1],.25),K2=mixc('#2b7f78',S.floor[1],.25),K3=mixc('#2f5794',S.floor[1],.25);
  disc(116,mixc(S.floor[1],'#14282e',.35));petals(16,58,113,17,[F,K1,F]);petals(16,58,92,9,[K2,F]);disc(63,F);
  [K1,K3,mixc('#e0a63a',S.floor[1],.15)].forEach((col,k)=>{g.save();g.rotate(k*TAU/3);g.fillStyle=col;g.beginPath();g.arc(0,0,56,-PI/2,-PI/2+TAU/3);const a=-PI/2+TAU/3;g.arc(Math.cos(a)*28,Math.sin(a)*28,28,a,a+PI);g.arc(0,-28,28,PI/2,-PI/2,true);g.fill();g.restore()});circ(60,5,'#2b363a');circ(116,4,F);circ(288,5,F);
  circ(481,46,mixc(S.floor[1],'#14282e',.45));for(let j=0;j<48;j++){g.save();g.rotate(j/48*TAU);g.translate(481,0);g.fillStyle=[K1,K2,K3][j%3];g.beginPath();g.arc(0,0,20,0,TAU);g.fill();g.strokeStyle=F;g.lineWidth=3;for(const q of [19,12,5]){g.beginPath();g.arc(8,0,q,PI*.6,PI*1.4);g.stroke()}g.restore()}circ(456,5,F);circ(506,8,F);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const fl=new THREE.Mesh(new THREE.CircleGeometry(R+1,72),new THREE.MeshStandardMaterial({map:tx,bumpMap:tx,bumpScale:touch?0:1.2,roughness:i===0?.42:.68}));fl.rotation.x=-PI/2;fl.receiveShadow=true;world.add(fl);
  const P=[[taper(R+1,R-1,3,64),S.floor[1],[0,-1.53,0]],[new THREE.TorusGeometry(R+.9,.22,6,72),F,[0,-.05,0],[PI/2,0,0]]],lit=[];
  // 돌난간: 카메라 쪽은 낮게 비워 둔다
  for(let k=0;k<48;k++){const a=k/48*TAU;if(Math.cos(a)<.72){const x=Math.sin(a)*(R+.7),z=Math.cos(a)*(R+.7);P.push([box,F,[x,.45,z],[0,a,0],[.34,1.1,.34]],[ball,F,[x,1.1,z],[0,0,0],[.22,.26,.22]]);if(k%7!==3)P.push([box,S.floor[0],[Math.sin(a+TAU/96)*(R+.7),.62,Math.cos(a+TAU/96)*(R+.7)],[0,a+TAU/96,0],[2.6,.2,.18]])}}
  const back=n=>PI+(n-.5)*4.2,vary=c=>[mixc(c,'#14282e',.35),c,mixc(c,S.sun,.4)],leaves=vary(S.leaf);
  if(i<2){const wall=i?'#f0d9b2':'#e3dabd',tile=i?'#4a3840':'#2f4d57';for(let k=0;k<10;k++){const u=k/9;if(Math.abs(u-.5)<.1)continue;const a=back(u),d=R+rnd(9,14);house(P,lit,Math.sin(a)*d,Math.cos(a)*d,a+PI,rnd(1.05,1.55),wall,tile,k%4?0:rnd(-.09,.09))}
    house(P,lit,0,-R-6,0,2.1,wall,tile,0,true);const px=i?17:-19,pz=-R-19;for(let q=0;q<4;q++)house(P,lit,px,pz,.12,1.9-q*.3,wall,tile,0,false,-1+q*5.4,q+1)}
  else for(let k=0;k<20;k++){const a=back(k/19),d=R+rnd(6,20);P.push([cone,k%2?'#f4eef5':'#cbb7da',[Math.sin(a)*d,3,Math.cos(a)*d],[rnd(-.35,.35),rnd(3),rnd(-.35,.35)],[rnd(1,2),rnd(9,18),rnd(.5,1)]]);lit.push([rock,'#b18cff',[Math.sin(a)*(d-3),rnd(.2,1.4),Math.cos(a)*(d-3)],[rnd(3),rnd(3),0],[.3,rnd(.7,1.5),.3]])}
  for(let k=0;k<17;k++){const a=back((k+rnd(.7))/17),d=R+rnd(3.4,7),x=Math.sin(a)*d,z=Math.cos(a)*d;if(Math.abs(x)<5.5&&z<0&&i<2)continue;(i===0||(i===1&&k%4===0)?pine:maple)(P,x,z,rnd(3,4.8),i===1&&k%4===0?vary('#3f6b4a'):leaves)}
  // 청사초롱: 위는 붉고 아래는 푸른 비단 등
  for(let k=0;k<14;k++){const a=back(k/13),x=Math.sin(a)*(R+1.8),z=Math.cos(a)*(R+1.8);P.push([taper(.07,.1,4.8,7),'#3a2a28',[x,1.6,z]],[box,'#3a2a28',[x,3.95,z],[0,a,0],[.09,.09,1.1]]);const X=x-Math.sin(a)*.45,Z=z-Math.cos(a)*.45;lit.push([taper(.3,.3,.42,10),'#ff5136',[X,3.45,Z]],[taper(.3,.3,.34,10),'#3f8fe0',[X,3.07,Z]]);P.push([cyl,'#efb23e',[X,3.69,Z],[0,0,0],[.33,.07,.33]],[cyl,'#efb23e',[X,2.88,Z],[0,0,0],[.33,.07,.33]],[cyl,'#d8412f',[X,2.62,Z],[0,0,0],[.035,.45,.035]])}
  for(let k=0;k<8;k++){const a=back(rnd()),d=R+rnd(16,34),x=Math.sin(a)*d,y=rnd(11,21),z=Math.cos(a)*d,s=rnd(1.2,2.8);P.push([rock,S.hills[1],[x,y,z],[0,rnd(3),0],[s*1.2,s,s]],[puff,leaves[1],[x,y+s*.75,z],[0,0,0],[s*1.1,s*.35,s]])}
  const cl=mixc(S.sky[1],'#ffffff',.55),cl2=mixc(S.sky[1],S.sky[0],.35);for(let k=0;k<7;k++){const a=PI+(k/6-.5)*2.6,d=rnd(58,78);cloud(P,Math.sin(a)*d,rnd(9,25),Math.cos(a)*d,rnd(1.8,3.2),cl,cl2)}
  world.add(solid(M(P,.07),toon(.22),HULLBIG));world.children.at(-1).children[0].castShadow=false;
  const lm=new THREE.Mesh(M(lit),new THREE.MeshBasicMaterial({vertexColors:true,fog:false}));lm.material.color.setScalar(i===2?1.5:1.9);world.add(lm);
  if(S.bell){const b=solid(KIND.K.body,Mon.mat('K'),HULL);Mon.dress(b);b.position.set(S.bell[0],S.bell[1]-8,S.bell[2]);b.scale.setScalar(S.bell[3]);b.children.forEach(c=>c.material.fog=false);world.add(b);world.bell=b}
}

/* ───────── 진행 상태 ───────── */
const G={mode:'title',cur:0,x:0,z:0,a:PI,en:[],shots:[],jobs:[],t:0,dead:[],stage:0,wave:0,queue:[],ult:0,easy:false,time:0,up:{}};
const LV=['','얼쑤!','좋다!','신명!'],lvl=()=>G.chain>=12?3:G.chain>=7?2:G.chain>=3?1:0,hard=()=>G.endless?G.ew*.12:.15+G.stage*.27;
/* 정박으로 부르는 민요: 정박 한 번에 노래 한 박. 네 번 이어지면 악단이 받아 노래가 이어진다 */
const newSong=i=>({i,pos:0,run:0,last:-9,on:false,from:0,p0:0,miss:0,nm:'',nt:0,keep:false,beat:-1,laps:0}),songAt=f=>f.on?f.p0+Math.max(0,Math.floor(bt/BEAT)-f.from):f.pos;
function songOff(keep){const f=G.folk;if(!f)return;if(f.on){f.pos=songAt(f);if(!keep){const q=S$.FOLK[f.i].ph;f.pos-=f.pos%q;say(G.x,3.4,G.z,'가락이 끊겼다','#a9b8b4',20)}}f.on=false;f.run=0;f.miss=0;f.keep=!!keep}
function sing(just){const f=G.folk;if(!f||G.mute||G.ens)return;if(!just){if(++f.miss>1)songOff();else if(!f.on)f.run=0;return}const B=Math.round(bt/BEAT);if(B<=f.last)return;f.run=f.keep?4:B-f.last<=2?f.run+1:1;f.keep=false;f.miss=0;f.last=B;
  const b=f.on?f.p0+B-f.from:f.pos++;f.nm=S$.sing(f.i,Math.max(0,b),bt-B*BEAT,BEAT,G.cur);f.nt=.5;if(!f.on&&f.run>=4){f.on=true;f.from=B+1;f.p0=f.pos;f.beat=B;say(G.x,3.8,G.z,'♪ '+S$.FOLK[f.i].name,'#ffd15c',34);ring(G.x,G.z,7,'#ffd15c',.7);S$.play('jing',{vol:.3,rev:.4})}}
function songTick(dt){const f=G.folk;if(!f)return;f.nt-=dt;if(!f.on)return;if(G.ens||G.mute)return songOff(true);const B=Math.floor(bt/BEAT);if(!live().length||G.clear)f.last=Math.max(f.last,B-3);if(B-f.last>6)return songOff();
  if(B>f.beat&&B>=f.from){f.beat=B;const n=S$.FOLK[f.i].beats,b=f.p0+B-f.from,c=['#ffd15c','#ff8a70','#7fd0c4','#fff3dc','#8fb0ff'][b%5];ring(G.x,G.z,2.2,c,.45);eff('arc',G.x,.5,G.z,c,.5,(m,p)=>{m.rotation.y=b*1.3+p*2;m.position.set(G.x,.5+p*2,G.z);m.scale.setScalar(1.3+p);m.material.opacity=.8*(1-p)});
    if(b&&b%n===0){f.laps++;say(G.x,4.2,G.z,'완창!','#ffd15c',44);charge(35);HEROES.forEach(h=>{if(h.now>0)h.now=Math.min(h.max,h.now+h.max*.2)});S$.play('jing',{vol:.5,rev:.5});ring(G.x,G.z,14,'#ffd15c',.8);ring(G.x,G.z,10,'#fff3dc',.6,.6);strike(G.x,G.z,10,70,9,false)}}}
function groove(ok){const a=lvl();if(ok){G.chain=Math.min(18,G.chain+1);G.cool=G.up.flow?9:5}else G.chain=Math.max(0,G.chain-1);const b=lvl();G.best=Math.max(G.best,G.chain);
  if(b>a){say(G.x,3.2,G.z,LV[b],'#ffd15c',34+b*4);ring(G.x,G.z,3+b*1.5,'#ffd15c',.5);for(let k=0;k<=b+1;k++)pluck(k*.05,note(10+k),.2);S$.play('kkwaeng',{vol:.3,rev:.3})}}
const live=()=>G.en.filter(e=>!e.dead&&e.k!=='j'),hero=()=>HEROES[G.cur];
const UPS=[['rhythm','정박의 달인','정박 피해 배율 +0.5','공통'],['heal','되울림','정박으로 맞힐 때마다 체력 2 회복','공통'],['dash','빈 박자','회피 대기 시간 35% 감소, 회피 끝에 충격파','공통'],['swap','이어받기','교대 등장 충격파 피해 3배','공통'],['drum','큰북 가죽','두리의 타격 범위 +35%','두리'],['quake','여진','지축 울림이 한 번 더 울린다','두리'],['string','명주실','가야의 피해 +35%','가야'],['bird','종이새 떼','소슬이 새를 한 마리 더 날린다','소슬'],['wind','큰바람','회오리 지속 시간과 크기 +50%','소슬'],['ens','합주단','합주 게이지가 40% 빨리 찬다','공통'],['flow','식지 않는 흥','흥이 두 배 오래가고, 맞아도 덜 깎인다','공통'],['eye','고수의 눈','아슬 회피의 느린 시간이 두 배','공통'],['boom','폭죽 단지','화약 단지가 더 크고 세게 터진다','공통'],['tag','삼박자','이어치기 피해 +60%, 합주 게이지 +8','공통'],['echo','메아리','되받아친 탄이 세 갈래로 날아간다','공통'],['duel','선소리꾼','장단 대결의 판정이 넉넉해지고 피해 +50%','공통'],['song','명창','노래하는 동안 오르는 피해가 15%에서 40%로','공통'],['body','굳은살','셋의 최대 체력 +25%, 전원 회복','공통']];
const after=(t,f)=>G.jobs.push({t,f});
let banT;function banner(h,p='',d=2600,low=false){const b=$('ban');b.classList.toggle('low',low);b.children[0].textContent=h;b.children[1].textContent=p;b.classList.add('on');clearTimeout(banT);banT=setTimeout(()=>b.classList.remove('on'),d)}
function show(id){if(id)$('ban').classList.remove('on');for(const s of ['title','pick','end'])$(s).classList.toggle('on',s===id);$('hud').classList.toggle('on',!id)}
function clearField(){S$.stopArirang();G.ens=0;slowmo=stop=0;for(const e of [...G.en,...G.dead])drop(e);G.dead=[];for(const s of G.shots)scene.remove(s.m);G.en=[];G.shots=[];G.jobs=[];G.queue=[];G.whirl=null;G.duel=G.want=G.cine=null;for(const f of fx)scene.remove(f.m),pool[f.k].push(f.m);fx.length=0;unmute()}
// 마지막 일격에 날아간 몸이 다른 적을 치고 산산조각 난다
function fling(dt){for(const c of G.dead){c.ft-=dt;c.x+=c.vx*dt;c.z+=c.vz*dt;c.vy-=20*dt;c.y=Math.max(0,c.y+c.vy*dt);c.g.position.set(c.x,c.y,c.z);c.g.rotation.x+=c.sp*dt;c.g.rotation.z+=c.sp*.5*dt;c.mat.emissive.setScalar(.25);
    for(const o of G.en)if(!o.dead&&o.st!=='fall'&&!c.hitBy.has(o)&&Math.hypot(o.x-c.x,o.z-c.z)<o.K.r+.7){c.hitBy.add(o);const l=Math.hypot(c.vx,c.vz)||1;G.boom=true;hurt(o,22,c.vx/l,c.vz/l,7,false);G.boom=false;c.ft=0}
    if(c.ft<=0||Math.hypot(c.x,c.z)>R-.5){c.ft=-1;drop(c);burst(c.x,c.y+.6,c.z,16,[WHITE,COB,'#a9cdbd'],8,c.vx/20,c.vz/20);spark(c.x,c.y+.7,c.z,.85,'#fff3dc');S$.play('break'+Math.floor(rnd(3)),{vol:.45,pan:side(c.x),rev:.3})}}G.dead=G.dead.filter(c=>c.ft>0)}
function drop(e){scene.remove(e.g);e.hands?.forEach(h=>scene.remove(h.g))}
function newRun(endless){G.endless=endless===true;G.ew=0;G.fails=0;G.taken=0;G.best=G.refl=G.duels=G.fulls=0;G.up={};G.time=0;G.ult=0;G.cur=0;G.hits=G.just=0;HEROES.forEach(h=>{h.max=h.hp});stage(0)}
function stage(i,keep){const old=HEROES.map(h=>h.now);clearField();BEAT=[.64,.54,.48][i];bt=0;S$.song(i);G.folk=newSong(i);G.stage=i;G.wave=-1;build(i);HEROES.forEach(h=>{h.now=h.max;h.sk=0});if(keep)HEROES.forEach((h,k)=>h.now=old[k]);Object.assign(G,{x:0,z:8,a:PI,vx:0,vz:0,atk:0,cd:0,dash:0,dcd:0,inv:1,n:0,scd:0,mode:'play',held:false,ens:0,chain:0,cool:0,slow:0,counter:0,fin:0,streak:0,stT:0,pd:0,buf:null});if(HEROES[G.cur].now<=0)G.cur=0;
  show();banner(STAGES[i].name,STAGES[i].sub,3400);for(let k=0;k<4;k++){const a=rnd(TAU);spawn('j',Math.sin(a)*rnd(9,18),Math.cos(a)*rnd(9,18))}after(2.6,nextWave)}
function nextWave(){G.wave++;let w=STAGES[G.stage].waves[G.wave];if(G.endless){const n=++G.ew;w=n%9===0?{K:1}:n%9===3?{T:1,m:2+(n>>1)}:n%9===6?{F:1,m:2+(n>>1),s:n>>2}:{m:4+(n>>1),s:Math.min(6,n>>1),p:n>1?Math.min(6,1+(n>>2)):0,r:n>2?Math.min(5,n>>2)+1:0,b:n>3?n>>2:0,E:n%4===0?1+(n>>3):0}}G.clear=false;for(const k in w)for(let i=0;i<w[k];i++)G.queue.push(k);G.queue.sort(()=>rnd()-.5).sort((a,b)=>(a in BOSS)-(b in BOSS));G.feed=0;
  if(w.K||w.T||w.F);else if(G.endless)banner(G.ew+'번째 물결',w.E?'큰 독이 섞여 있다':'',1300);else if(w.p&&!G.seenP){G.seenP=1;banner('화약 단지','깨뜨리면 터진다. 적들 한가운데서 터뜨리자',2400)}else if(w.s&&!G.seenS){G.seenS=1;banner('되받아치기','날아오는 탄을 정박에 치면 적에게 되돌아간다',2600)}else if(w.r&&!G.seenR){G.seenR=1;banner('구르는 북','피하면 벽에 부딪혀 어지러워한다',2400)}else if(w.E)banner('큰 독이 온다','붉은 원이 다 차기 전에 벗어나자',1800);else if(G.wave)banner((G.wave+1)+'번째 물결',G.stage===0&&G.wave===1?'정박을 네 번 이어 치면 노래가 시작된다':'',G.wave===1?2000:1200)}
function spawn(k,x,z){const K=KIND[k],mat=Mon.mat(k),g=solid(K.body,mat),sc=k==='K'?2:K.scale||1;g.scale.setScalar(sc);scene.add(g);const f=(1+hard())*(G.easy?.7:1);
  const e={k,K,g,mat,x,z,a:Math.atan2(G.x-x,G.z-z),y:k==='j'||k==='t'?0:14,hp:k==='j'?1:K.hp*(k==='K'?(G.easy?.7:1):f),st:'fall',t:0,kx:0,kz:0,fl:0,sc,ph:0,seed:rnd(9)};e.max=e.hp;
  const hm=k==='K'?toon():null;if(hm){hm.side=THREE.DoubleSide;e.dr=Mon.dress(g,true);e.dr.mats.push(hm)}if(k==='K')e.hands=[-1,1].map(s=>{const h=solid(handGeo,hm);h.scale.setScalar(1.6);h.children[0].scale.x=h.children[1].scale.x=-s;scene.add(h);return {g:h,s,p:V(s*5,3,z+2),to:null}});G.en.push(e);if(k==='F'){e.fin=solid(B_('F').tail,mat);e.fin.position.set(...B_('F').tailAt);g.add(e.fin)}
  if(k in BOSS){e.t=2.6;G.cine={e,t:2.5,d:2.5};G.feed=3.2;G.inv=Math.max(G.inv,2.8);banner(...BOSS[k],2500,true);after(.62,()=>{shake=.9;S$.play('boom',{vol:.7,rev:.5});gong(0,.35);ring(e.x,e.z,12,'#fff3dc',.7);burst(e.x,.3,e.z,26,['#8c7a66',CREAM],9)})}return e}
function waveDone(){G.clear=true;if(G.endless){HEROES.forEach(h=>{h.now=h.now<=0?h.max*.35:Math.min(h.max,h.now+h.max*.15)});for(let k=0;k<4;k++)pluck(k*.08,note(5+k*2),.2);return after(1.4,()=>G.ew%3===0?pick(()=>stage((G.stage+1)%3,true)):nextWave())}for(let k=0;k<4;k++)pluck(k*.08,note(5+k*2),.2);const S=STAGES[G.stage],last=G.wave===S.waves.length-1;
  HEROES.forEach(h=>{h.now=h.now<=0?h.max*.35:Math.min(h.max,h.now+h.max*(last?1:.12))});
  if(last&&G.stage===2)return after(2.6,win);
  if(last){banner('울림이 돌아왔다','',1800);gong(0,.35);return after(2,()=>pick(()=>stage(G.stage+1)))}
  const nx=S.waves[G.wave+1];if(G.wave===1||nx.T||nx.F||(G.stage===2&&G.wave===0))return after(1.2,()=>pick(nextWave));after(1.6,nextWave)}
function pick(next){const left=UPS.filter(u=>!G.up[u[0]]).sort(()=>rnd()-.5).slice(0,3);if(!left.length)return next();G.mode='pick';show('pick');$('cards').replaceChildren(...left.map(u=>{const b=document.createElement('button');b.innerHTML=`<i>${u[3]}</i><b>${u[1]}</b>${u[2]}`;b.onclick=()=>{G.up[u[0]]=1;if(u[0]==='body')HEROES.forEach(h=>{h.max=Math.round(h.max*1.25);h.now=h.max});buk(0);G.mode='play';G.inv=1.2;show();next()};return b}))}
const mmss=t=>Math.floor(t/60)+'분 '+Math.floor(t%60)+'초';
function finish(h,p,b,f){G.mode='end';show('end');const e=$('end');e.children[0].textContent=h;e.children[1].textContent=p;$('again').textContent=b;$('again').onclick=()=>{audio();f()}}
function win(){let best=G.time;try{best=Math.min(G.time,+localStorage.getItem('last-sound-best')||1e9);localStorage.setItem('last-sound-best',best)}catch(e){}
  const j=G.hits?G.just/G.hits:0,pt=j*60+Math.max(0,40-G.taken)-G.fails*10,rank=pt>=75?'명인':pt>=55?'고수':pt>=35?'소리꾼':'새내기';
  gong(0,.5);for(let k=0;k<8;k++)pluck(.2+k*.09,note(5+k),.22);finish('세상이 다시 울린다',`등급 ${rank}. 걸린 시간 ${mmss(G.time)}, 정박 ${Math.round(j*100)}%, 최고 흥 ${G.best}, 되받아친 탄 ${G.refl||0}개, 완벽한 장단 대결 ${G.fulls||0}번, 맞은 횟수 ${G.taken}번. 최고 기록 ${mmss(best)}.`,'다시 울린다',newRun)}
function lose(){S$.play('jing',{vol:.5,rate:.6,rev:.5});if(G.endless){let b=G.ew;try{b=Math.max(b,+localStorage.getItem('last-sound-wave')||0);localStorage.setItem('last-sound-wave',b)}catch(e){}return finish('소리가 멎었다',`${G.ew}번째 물결까지 버텼다. 최고 기록은 ${b}번째 물결.`,'다시 도전',()=>newRun(true))}
  G.fails++;finish('소리가 멎었다',`${STAGES[G.stage].name}에서 쓰러졌다. 익힌 가락은 그대로 남아 있다.`,'이 무대부터 다시',()=>stage(G.stage))}
function mute(){G.mute=true;S$.hush(true);$('c').style.filter='grayscale(.85)'}
function unmute(){G.mute=false;S$.hush(false);$('c').style.filter=''}

/* ───────── 싸움 ───────── */
function charge(v){if(!G.ens)G.ult=Math.min(100,G.ult+v*(G.up.ens?1.4:1))}
function hurt(e,d,ax,az,kb,just){if(e.dead||e.st==='fall')return;if(e.k==='K'&&G.mute&&!G.ens){say(e.x,5,e.z,'말뚝 종부터!','#fff3dc',20);return}
  if(just)d*=G.up.rhythm?2.1:1.6;d*=(1+lvl()*.12+(G.folk?.on?G.up.song?.4:.15:0))*rnd(.92,1.08);if(G.counter>0&&!G.boom)d*=1.8;e.hp-=d;e.fl=.12;if(e.K.map2&&!e.ck&&e.hp<e.max*.62){e.ck=1;e.mat.map=e.K.map2}const w=isBoss(e)?0:e.k==='E'||e.k==='t'?.06:e.k==='b'?.35:1;e.kx+=ax*kb*w;e.kz+=az*kb*w;
  if(e.k!=='j')say(e.x,e.K.h+.2,e.z,Math.round(d)+'',just?'#ffd15c':'#fff3dc',just?30:21);burst(e.x,e.K.h*.5,e.z,just?9:4,[WHITE,just?GOLD:COB],just?6:4.5,ax,az);
  if(e.k!=='j'){const pw=Math.min(1,d/45)+(just?.35:0),px=e.x-ax*e.K.r*.8,pz=e.z-az*e.K.r*.8;spark(px,Math.min(e.K.h*.55,2.2)+rnd(-.1,.5),pz,.42+pw*.42,just?'#ffd15c':'#fff3dc');e.sq=1;e.sv=0;e.lean=[ax*pw,az*pw];if(!isBoss(e)&&e.k!=='E'&&e.k!=='t')e.stg=.1+pw*.13;
    // 가벼운 적은 정박이나 묵직한 타격에 하던 공격이 끊긴다
    if((just||d>30)&&(e.k==='m'||e.k==='s')&&(e.st==='wind'||e.st==='act')){e.st='go';e.t=rnd(.6,1.1);say(e.x,e.K.h+.7,e.z,'끊기!','#9ff0e2',18)}S$.play('chip',{vol:.2,pan:side(e.x),rate:e.K.r>1?.6:1})}charge(just?1.6:.8);
  if(e.hp<=0){e.dead=true;S$.play('break'+Math.floor(rnd(3)),{vol:e.K.r>1?.6:.4,rate:e.K.r>1?.6:1,pan:side(e.x),rev:.3});if(e.k!=='j'){G.streak++;G.stT=2.6;pluck(0,note(5+G.streak%10),.17);if(G.streak%5===0){say(G.x,3.6,G.z,G.streak+'연속!','#ffb08a',30);charge(8)}}if(e.k==='p')blast(e.x,e.z);if(e.K.r>1)S$.play('boom',{vol:.55,rev:.35,duck:.5});const big=isBoss(e)?110:e.k==='E'?60:e.k==='b'?34:18;burst(e.x,e.K.h*.5,e.z,big,e.k==='j'?['#b5522f',CREAM]:e.k==='b'||e.k==='E'?['#7d4a31',WHITE,GOLD]:e.k==='T'?['#6fae78','#f7efd2',GOLD]:e.k==='F'?['#d8412f','#1f8a80',GOLD]:[WHITE,COB,'#a9cdbd'],e.k==='K'?13:8,ax,az);const fly=(e.k==='m'||e.k==='s'||e.k==='r')&&kb>0&&G.dead.length<8;if(fly){const v=9+Math.min(14,d*.2);e.vx=ax*v;e.vz=az*v;e.vy=5.5;e.ft=.42;e.sp=rnd(9,16);e.y=e.g.position.y;e.hitBy=new Set([e]);G.dead.push(e)}else drop(e);stop=Math.max(stop,G.ens?0:e.K.r>1?.14:.07);buzz(e.K.r>1?40:18);
    if(!G.endless&&!G.queue.length&&!live().length&&e.k!=='j'&&!isBoss(e)&&!G.clear&&!G.ens){slowmo=.55;zoom=1;lines=.3;S$.play('thud',{vol:.7,rev:.5,duck:.6})}charge(4);shake=Math.max(shake,e.K.r>1?.5:.15);
    if(e.k==='j'){const h=hero();h.now=Math.min(h.max,h.now+30);say(G.x,2.6,G.z,'+30','#9be08a',26)}
    if(e.k==='t'&&!G.en.some(o=>o.k==='t'&&!o.dead)){unmute();gong(0,.4);const b=G.en.find(o=>o.k==='K'&&!o.dead);if(b){b.st='stun';b.t=5;G.want={e:b,t:.9,hd:1}}banner('소리를 되찾았다','고요의 장단을 받아치자!',1500);charge(30)}
    if(isBoss(e)){slowmo=1.1;lines=.4;zoom=1;G.want=null;G.cine={x:e.x,z:e.z,h:e.K.h,a:G.a+PI*.6,t:1.5,d:1.5};if(e.k!=='K'){stop=.35;gong(0,.4);for(let k=0;k<3;k++)ring(e.x,e.z,9+k*7,['#fff3dc',GOLD,'#d8412f'][k],.7+k*.25,.15+k*.3);charge(30)}}
    if(e.k==='K'){G.queue=[];stop=.5;gong(0,.6);G.jobs=[];for(const o of G.en)if(o!==e&&!o.dead&&o.k!=='j'){o.dead=true;burst(o.x,1,o.z,12,[WHITE,COB]);drop(o)}for(const s of G.shots)scene.remove(s.m);G.shots=[];ring(e.x,e.z,40,'#fff3dc',1.4)}}
}
function strike(x,z,r,d,kb,just,test){let n=0;for(const e of G.en){if(e.dead)continue;const dx=e.x-x,dz=e.z-z,l=Math.hypot(dx,dz)||1;if(l<r+(e.K.r||.5)&&(!test||test(dx/l,dz/l,l))){hurt(e,d,dx/l,dz/l,kb,just);n++}}
  if(n){const hv=d>30||kb>10,s=hv?.095:just?.07:.034,i=G.cur;if(!G.ens)stop=Math.max(stop,s);shake=Math.max(shake,hv?.42:just?.28:.1);zoom=Math.max(zoom,hv?.8:just?.5:.12);kick(Math.sin(G.a),Math.cos(G.a),hv?.34:just?.22:.08);if(hv||just){lines=Math.max(lines,hv?.16:.09);buzz(hv?28:14)}
    S$.play(just?'crit':'hit',{vol:just?.55:.36,pan:side(x),rate:hv?.78:1.1,rev:just?.25:.1,duck:just?.35:.15});if(i===0||hv)S$.play('thud',{vol:hv?.62:.42,rate:i===0?.9:1.2,pan:side(x),rev:.18});if(i===1&&!G.ens)S$.play('slice',{vol:just?.42:.28,rate:rnd(.9,1.15),pan:side(x),rev:.2});
    if(hv&&!G.ens){ring(x,z,Math.min(5,r+1),'#fff3dc',.28);burst(x,.15,z,8,['#8c7a66',CREAM],6)}if(just&&G.up.heal)hero().now=Math.min(hero().max,hero().now+2)}return n}
// 화약 단지: 잠깐 뒤 터져 적과 나를 모두 다치게 한다
function blast(x,z){const r=G.up.boom?4.8:3.5;warn(x,z,r,.45,16,null,()=>{S$.play('boom',{vol:.65,pan:side(x),rev:.4,duck:.5});ring(x,z,r*1.2,'#ffcf4a',.45);burst(x,.8,z,16,['#ff6a3c','#ffcf4a','#3a2b33'],9);G.boom=true;strike(x,z,r,G.up.boom?130:80,12,false);G.boom=false})}
function perfect(){G.pd=.7;G.slow=G.up.eye?2.2:1.1;G.counter=2.2;charge(12);groove(true);say(G.x,2.9,G.z,'아슬 회피!','#9ff0e2',30);ring(G.x,G.z,5,'#9ff0e2',.6);S$.play('whoosh',{vol:.6,rate:.6,rev:.6,duck:.6});S$.flute(0,note(12),.5,.13)}
function hit(d){if(G.dash>0&&G.pd<=0&&G.mode==='play'&&!G.clear&&!G.ens){perfect();return false}if(G.inv>0||G.dash>0||G.ens||G.mode!=='play'||G.clear)return false;const h=hero();G.taken++;G.chain=Math.max(0,G.chain-(G.up.flow?1:2));d*=(1+hard()*.9)*(G.easy?.5:1);h.now-=d;G.inv=.55;G.red=.35;shake=.4;S$.play('hurt',{vol:.7,rev:.2,duck:.6});say(G.x,2.5,G.z,'-'+Math.round(d),'#ff8a70',24);
  if(h.now<=0){h.now=0;burst(G.x,1,G.z,20,[h.color,CREAM]);const n=HEROES.findIndex(o=>o.now>0);if(n<0){lose()}else{banner(h.name+' 쓰러짐',HEROES[n].name+'가 이어받는다',1300);G.scd=0;swap(n);G.inv=2}}return true}
function near(max){let b=null,bd=max;for(const e of G.en){if(e.dead||e.st==='fall')continue;const d=Math.hypot(e.x-G.x,e.z-G.z)-e.K.r+(e.k==='j'?4:0)+(G.mute&&e.k==='K'?50:0);if(d<bd){bd=d;b=e}}return b}
// 정박에 휘두르면 곁에 온 탄이 적에게 되돌아간다
const refM=new THREE.MeshBasicMaterial({color:'#fff3c0'}),refH=new THREE.MeshBasicMaterial({color:'#ffb52e',side:1});
function parry(){let n=0;for(const s of [...G.shots])if(!s.me&&Math.hypot(s.x-G.x,s.z-G.z)<3.5){let b=null,bd=40;for(const e of G.en)if(!e.dead&&e.k!=='j'&&e.st!=='fall'){const d=Math.hypot(e.x-s.x,e.z-s.z);if(d<bd){bd=d;b=e}}const a=b?Math.atan2(b.x-s.x,b.z-s.z):s.a+PI;Object.assign(s,{me:true,ref:true,dm:34,v:25,t:1.6,a,just:false});s.m.material=refM;s.m.children[0].material=refH;if(G.up.echo)for(const o of [-.5,.5]){orb(s.x,s.z,a+o,25);const q=G.shots.at(-1);Object.assign(q,{me:true,ref:true,dm:26,t:1.6,just:false});q.m.material=refM;q.m.children[0].material=refH}spark(s.x,1.1,s.z,.7,'#ffd15c');n++}
  if(n){G.inv=Math.max(G.inv,.2);G.refl=(G.refl||0)+n;charge(3*n);say(G.x,3.1,G.z,'되받아치기!','#ffd15c',30);S$.play('crit',{vol:.5,rate:1.25,rev:.3});ring(G.x,G.z,3.5,'#ffd15c',.3,.9);stop=Math.max(stop,.06)}}
/* ───────── 메기고 받기: 보스가 치는 장단을 듣고 그대로 받아친다 ─────────
   앞 네 박은 보스가, 뒤 네 박은 내가 친다. 무늬는 반 박 단위의 자리 번호다 */
const PAT=[[[0,2,4,5,6],[0,2,3,4,6],[0,1,2,4,6]],[[0,1,2,4,5,6],[0,2,3,4,5,6],[0,1,2,3,4,6]]],duelWin=()=>.14+(G.easy?.04:0)+(G.up.duel?.05:0);
function duel(e,hd){songOff(true);Object.assign(G,{held:false,buf:null,dash:0,atk:0,vx:0,vz:0,cine:null,want:null,whirl:null});stop=slowmo=0;for(const s of G.shots)scene.remove(s.m);G.shots=[];G.jobs=G.jobs.filter(j=>{if(!j.fx&&!j.w)return true;j.fx?.forEach(f=>f.t=99);if(j.m)j.m.t=99;return false});e.sub=null;e.y=0;
  const l=Math.hypot(e.x,e.z),m=R-9;if(l>m){e.x*=m/l;e.z*=m/l}let dx=G.x-e.x,dz=G.z-e.z;const q=Math.hypot(dx,dz)||1,far=e.K.r+(e.k==='K'?5.2:3.2);G.x=e.x+dx/q*far;G.z=e.z+dz/q*far;G.a=Math.atan2(-dx,-dz);e.a=G.a+PI;
  const set=PAT[hd];G.duel={e,pat:set[Math.floor(rnd(set.length))],b0:Math.ceil(bt/BEAT+.35)+1,c:[],v:[],h:[],miss:0,sq:0};$('ban').classList.remove('on');S$.play('jing',{vol:.35,rev:.4})}
function answer(){const D=G.duel,w=duelWin(),t1=(D.b0+4)*BEAT;if(bt<t1-w)return;let b=-1,bd=w;D.pat.forEach((p,i)=>{const d=Math.abs(bt-t1-p*BEAT/2);if(!D.h[i]&&d<bd){bd=d;b=i}});G.atk=.0001;G.n=(G.n+1)%3;const e=D.e,i=G.cur;
  if(b<0){D.miss++;G.judge={t:.3,ok:false};S$.play('chip',{vol:.3,rate:.5});return}D.h[b]=1;G.judge={t:.3,ok:true};D.sq=1;const nt=note(8+b);if(i===0)buk(0,.8);pluck(0,nt,i===1?.4:.24);if(i===2)S$.flute(0,nt*2,.25,.14);S$.play(D.pat[b]%2?'deok':'kung',{vol:.6,rev:.2});S$.play('hit',{vol:.35});shake=.2;zoom=.35;const ex=e.x+Math.sin(e.a)*e.K.r,ez=e.z+Math.cos(e.a)*e.K.r;spark(ex,e.K.h*.5+rnd(-.5,.5),ez,1.1,'#ffd15c');burst(ex,e.K.h*.5,ez,6,[GOLD,WHITE],6);ring(G.x,G.z,3,hero().color,.35)}
function duelTick(dt){const D=G.duel,e=D.e,t0=D.b0*BEAT,h=BEAT/2;G.t+=dt;if(G.judge)G.judge.t-=dt;if(G.atk>0){G.atk+=dt/.26;if(G.atk>=1)G.atk=0}
  D.pat.forEach((p,i)=>{const t=t0+p*h;if(!D.c[i]&&bt>t-.1){D.c[i]=1;S$.play(p%2?'deok':'kung',{at:Math.max(0,t-bt),vol:.85,rev:.35,rate:.8});if(!(p%2))S$.play('boom',{at:Math.max(0,t-bt),vol:.22,rev:.3})}if(!D.v[i]&&bt>=t){D.v[i]=1;D.sq=1;ring(e.x,e.z,e.K.r*2.6,'#ff7a5c',.4);shake=.15}});
  D.sq*=Math.exp(-dt*9);const s=e.sc,k=D.sq;e.mat.emissive.setScalar(k*.1);e.g.position.set(e.x,(e.k==='T'?0:.7)+k*.25,e.z);e.g.rotation.set(0,e.a,0);e.g.scale.set(s*(1+k*.07),s*(1-k*.09),s*(1+k*.07));if(e.fin)e.fin.rotation.y=Math.sin(G.t*7)*.4;
  if(bt>t0+4*BEAT+6*h+duelWin()+.2){G.duel=null;const n=D.h.filter(Boolean).length,q=clamp(n/D.pat.length-D.miss*.12,0,1),full=q===1;G.duels=(G.duels||0)+1;if(full)G.fulls=(G.fulls||0)+1;G.inv=1;
    if(q<.55){say(G.x,3.6,G.z,'가락을 놓쳤다…','#a9b8b4',28);e.st='go';e.t=.5;S$.play('jing',{vol:.3,rate:.7});return}
    banner(full?'얼쑤!':'좋다!',full?'한 박도 놓치지 않았다':`${D.pat.length}박 중 ${n}박`,1300);charge(full?45:25);HEROES.forEach(o=>{if(o.now>0)o.now=Math.min(o.max,o.now+o.max*(full?.25:.1))});for(let j=0;j<(full?8:4);j++)pluck(j*.05,note(8+j),.22);S$.play('boom',{vol:.7,rev:.5,duck:.5});S$.play('jing',{vol:.4,rev:.5});for(let j=0;j<3;j++)ring(e.x,e.z,6+j*4,['#ffd15c','#fff3dc',hero().color][j],.5+j*.15,.2+j*.4);lines=.35;shake=.7;e.st='stun';e.t=full?4.5:3;e.ck=e.ck||0;
    hurt(e,e.max*(full?.13:.08)*q*(G.up.duel?1.5:1),Math.sin(G.a),Math.cos(G.a),0,false)}}
function attack(tap){if(G.duel){if(tap)answer();return}if(G.mode!=='play'||G.cd>0||G.dash>0||G.ens)return;const i=G.cur,h=hero(),e=near(i===2?18:6);if(e)G.a=Math.atan2(e.x-G.x,e.z-G.z);
  const just=tap&&!G.mute&&beatErr()<.115,sx=Math.sin(G.a),sz=Math.cos(G.a),gap=e?clamp((Math.hypot(e.x-G.x,e.z-G.z)-e.K.r-(i===0?1.1:1.7))*12,0,34):0;G.cd=h.cd;G.atk=.0001;G.n=(G.n+1)%3;G.hits+=tap?1:0;G.just+=just?1:0;if(just)parry();if(tap){G.judge={t:.4,ok:just};if(e&&!G.mute)groove(just);if(e||just)sing(just)}if(G.n===2)G.fin=.65;S$.play('whoosh',{vol:i===0?.32:.2,rate:i===0?.8:1.35,rev:.05});if(just&&lvl()===3){ring(G.x,G.z,5,'#ffd15c',.35,.3);after(.05,()=>strike(G.x,G.z,4.6,14,5,false))}
  if(i===0){const q=G.up.drum?1.35:1;buk(0,.55);G.vx=sx*Math.max(gap,e?2:7);G.vz=sz*Math.max(gap,e?2:7);if(G.n===2){ring(G.x+sx*1.5,G.z+sz*1.5,3.8*q,h.color);strike(G.x+sx*1.5,G.z+sz*1.5,3.4*q,36,13,just)}else{arc('fist',G.x+sx*.7,G.z+sz*.7,G.a,2.5*q,just?'#ffd15c':'#ff8a5c',G.n);strike(G.x+sx*1.6,G.z+sz*1.6,1.7*q,25,8,just)}}
  if(i===1){if(!just)pluck(0,note(8+G.n*2),.16);G.vx=sx*Math.max(gap,e?1.5:5);G.vz=sz*Math.max(gap,e?1.5:5);const r=G.n===2?4.4:3.5;arc('arc',G.x,G.z,G.a,r+.4,just?'#ffd15c':'#c9fff2',G.n===1);strike(G.x,G.z,r-.4,13*(G.up.string?1.35:1)*(G.n===2?1.5:1),4,just,(x,z,l)=>l<1.6||x*sx+z*sz>.2)}
  if(i===2){if(!just)S$.flute(0,note(10+G.n*2),.13,.1);const n=(G.n===2?2:1)+(G.up.bird?1:0);for(let k=0;k<n;k++)bird(G.a+(k-(n-1)/2)*.4,just)}}
const birdGeo=M([[new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,.5,-.75,.3,-.15,0,0,-.3, 0,0,.5,0,0,-.3,.75,.3,-.15, 0,.12,.1,0,0,.7,0,0,-.6],3)).setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,1,0,0,1,0,0,1,0,0],3)),'#fff']]);
const birdM=[new THREE.MeshBasicMaterial({color:'#fff8e6',side:2}),new THREE.MeshBasicMaterial({color:'#ffd15c',side:2})],orbG=new THREE.SphereGeometry(.34,12,8),orbM=new THREE.MeshBasicMaterial({color:'#3b2247'}),orbH=new THREE.MeshBasicMaterial({color:'#ff6a4d',side:1});
function bird(a,just){const m=new THREE.Mesh(birdGeo,birdM[+just]);m.scale.setScalar(just?1.3:1);scene.add(m);G.shots.push({m,me:true,x:G.x+Math.sin(a)*.8,z:G.z+Math.cos(a)*.8,a,v:19,t:1.3,just})}
function orb(x,z,a,v=7,d=9){const m=new THREE.Mesh(orbG,orbM),h=new THREE.Mesh(orbG,orbH);h.scale.setScalar(1.3);m.add(h);scene.add(m);G.shots.push({m,x,z,a,v,t:5,d})}
function skill(){const h=hero(),i=G.cur;if(G.duel||G.mode!=='play'||h.sk>0||G.ens||G.dash>0)return;h.sk=h.scd;G.atk=.0001;G.cd=.35;const just=!G.mute&&beatErr()<.115,e=near(20);if(e)G.a=Math.atan2(e.x-G.x,e.z-G.z);say(G.x,3,G.z,h.skill,h.color,24);if(just)sing(true);
  if(i===0){G.n=2;const go=()=>{buk(0,.9);shake=.6;ring(G.x,G.z,7,h.color,.5);ring(G.x,G.z,5,'#ffd15c',.35);burst(G.x,.3,G.z,16,['#8c7a66',CREAM],7);strike(G.x,G.z,6,48,14,just);for(const e of G.en)if(!e.dead&&Math.hypot(e.x-G.x,e.z-G.z)<7&&!'KETFj'.includes(e.k)&&e.st!=='fall'){e.st='stun';e.t=1.5}};go();if(G.up.quake)after(BEAT,go)}
  if(i===1){const sx=Math.sin(G.a),sz=Math.cos(G.a),x0=G.x,z0=G.z,L=Math.min(9,Math.max(5,e?Math.hypot(e.x-G.x,e.z-G.z)+3:9));G.x+=sx*L;G.z+=sz*L;fence();G.inv=.4;for(let k=0;k<12;k++){pluck(k*.02,note(6+k),.08);const o=(k-5.5)*.22,a=G.a;eff('line',x0+sx*L/2+sz*o,.6+(k%4)*.3,z0+sz*L/2-sx*o,k%3?'#c9fff2':'#ffd15c',.45,(m,p)=>{m.rotation.y=a;m.scale.set(.05*(1-p)+.004,1,L*1.15);m.material.opacity=1-p})}
    strike(x0+sx*L/2,z0+sz*L/2,L/2+1.6,44*(G.up.string?1.35:1),3,just,(x,z,l)=>Math.abs(x*sz-z*sx)*l<2.6)}
  if(i===2){const x=e?e.x:G.x+Math.sin(G.a)*6,z=e?e.z:G.z+Math.cos(G.a)*6;G.whirl={x,z,t:G.up.wind?4.8:3.2,r:G.up.wind?7:4.7,k:0};for(let k=0;k<5;k++)S$.flute(k*.07,note(10+k),.16,.1)}}
function swap(i){if(G.duel||G.mode!=='play'||i===G.cur||HEROES[i].now<=0||G.scd>0||G.ens)return;G.cur=i;G.scd=.8;G.inv=Math.max(G.inv,.45);G.atk=0;G.cd=0;const h=hero();ring(G.x,G.z,4,h.color);buk(0,.4);pluck(0,note(9+i*2),.2);if(G.fin>0){G.fin=0;G.scd=.35;shake=.5;G.slow=Math.max(G.slow,.25);const d=62*(G.up.tag?1.6:1);if(G.up.tag)charge(8);say(G.x,3.3,G.z,'이어치기!',h.color==='#d8412f'?'#ff9a80':'#ffd15c',34);ring(G.x,G.z,7,h.color,.55);ring(G.x,G.z,5.5,'#fff3dc',.4,.6);S$.play('boom',{vol:.45,rev:.3,duck:.4});for(let k=0;k<4;k++)pluck(k*.04,note(8+i*2+k*2),.2);strike(G.x,G.z,5.6,d*(G.up.swap?1.4:1),14,!G.mute&&beatErr()<.115)}else strike(G.x,G.z,3.4,G.up.swap?54:18,9,false);if(rnd()<.35)say(G.x,3.1,G.z,h.say,'#fff3dc',20)}
const swapNext=()=>{for(let k=1;k<3;k++){const i=(G.cur+k)%3;if(HEROES[i].now>0)return swap(i)}};
function dash(){if(G.duel||G.mode!=='play'||G.dcd>0||G.ens)return;const [mx,mz]=move();if(mx||mz)G.a=Math.atan2(mx,mz);G.dash=.2;G.dcd=G.up.dash?.52:.8;G.atk=0;S$.play('whoosh',{vol:.5,rev:.15})}
const ABAR=.93; // 아리랑 한 마디(세마치 한 장단)의 길이
// 합주: 아리랑 여덟 마디 동안 셋이 함께 연주하며, 마디마다 울림이 퍼진다. 쓸 때마다 후렴과 메기는 소리가 번갈아 나온다
function ult(){if(G.duel||G.mode!=='play'||G.ult<100||G.ens||G.clear)return;G.ult=0;G.ens=ABAR*8+.35;G.et=0;G.dash=0;G.atk=0;G.held=false;G.buf=null;stop=0;banner('아리랑','셋의 소리가 하나로 울린다',2200);S$.hush(false);$('c').style.filter='';S$.arirang(G.nth=(G.nth??-1)+1,ABAR);
  for(let k=0;k<8;k++)after(.05+ABAR*k,()=>{const last=k===7,c=['#d8412f','#7fd0c4','#efb23e'][k%3];S$.play('boom',{vol:last?.6:.3,rev:.5});ring(G.x,G.z,last?40:15+k*1.6,c,.75,.2);ring(G.x,G.z,last?30:9+k,'#fff3dc',.55,.7);if(last)ring(G.x,G.z,22,'#ffd15c',.9,1.4);shake=last?.8:.3;zoom=last?1:.35;if(last)lines=.35;
    for(let q=0;q<7;q++){const a=rnd(TAU),d=rnd(2,9);eff('arc',G.x+Math.sin(a)*d,.5+rnd(2),G.z+Math.cos(a)*d,c,.6,(m,p)=>{m.rotation.y=a+p*3;m.scale.setScalar(1.5+p*3);m.material.opacity=1-p})}
    strike(G.x,G.z,40,last?120:25,last?13:3.5,false);HEROES.forEach(h=>{if(h.now>0)h.now=Math.min(h.max,h.now+h.max*.025)})})}

/* 바닥 예고: 붉은 원이 다 차면 터진다 */
function warn(x,z,r,d,dmg,own,cb){const o=eff('disc',x,.06,z,'#d8412f',d,(m,p)=>{m.scale.setScalar(r*p+.01);m.material.opacity=.5}),b=eff('ring',x,.07,z,'#ff5a3c',d,m=>{m.scale.setScalar(r);m.material.opacity=.95});
  G.jobs.push({t:d,own,fx:[o,b],f(){shake=Math.max(shake,.35);buk(0,.5);ring(x,z,r*1.15,'#fff3dc',.35);burst(x,.2,z,10,['#8c7a66',CREAM],6);if(Math.hypot(G.x-x,G.z-z)<r+.2)hit(dmg);cb?.()}})}
function wave(x,z,dmg){G.jobs.push({t:3.2,f(){}, w:{x,z,r:1,dmg,done:false},m:eff('ring',x,.25,z,'#ff6a4d',3.2,()=>{})})}
function fence(){const l=Math.hypot(G.x,G.z);if(l>R-.8){G.x*=(R-.8)/l;G.z*=(R-.8)/l}}

function foe(e,dt){if(e.stg>0){e.stg-=dt;e.t+=dt}const g=e.g,stg=e.stg>0;e.t-=dt;e.fl-=dt;e.mat.emissive.setScalar(e.fl>0?.55:0);if(e.dr)for(const m of e.dr.mats)m.emissive?.setScalar(e.fl>0?.3:0);const dx=G.x-e.x,dz=G.z-e.z,d=Math.hypot(dx,dz)||1,want=Math.atan2(dx,dz);let mv=0,sq=0;
  if(e.st==='fall'){e.y=Math.max(0,e.y-dt*22);if(e.y===0){e.st='go';e.t=isBoss(e)?2.1:rnd(.2,.9);if(e.k!=='j'&&e.k!=='t'){ring(e.x,e.z,e.K.r*2.4,'#fff3dc',.3);if(e.K.r>1)shake=.4}}}
  else if(e.k==='j'||e.k==='t'){}
  else if(e.st==='stun'){if(e.t<=0)e.st='go'}
  else if(e.k==='K')mv=boss(e,d,dt);
  else if(e.k==='T')mv=toad(e,d,dt);
  else if(e.k==='F')mv=fish(e,d,dt);
  else if(e.st==='go'){e.a+=angDiff(want,e.a)*Math.min(1,dt*7);
    if(e.k==='m'){mv=1;if(d<2.7&&e.t<=0){e.st='wind';e.t=.5}}
    if(e.k==='s'){mv=d>11?1:d<6?-1:0;if(e.t<=0&&d<17){e.st='wind';e.t=.6}}
    if(e.k==='p'){mv=1;if(d<2.3){e.st='wind';e.t=.55}}
    if(e.k==='r'){mv=d>9?1:d<5?-.6:0;if(e.t<=0&&d<15){e.st='wind';e.t=.85;e.a=want;const a=want,x=e.x+Math.sin(a)*8,z=e.z+Math.cos(a)*8;e.tl=eff('line',x,.08,z,'#ff5a3c',.85,(m,p)=>{m.rotation.y=a;m.scale.set(1.9*(.3+p*.7),1,16);m.material.opacity=.25+p*.4})}}
    if(e.k==='b'||e.k==='E'){mv=1;if(d<(e.k==='E'?6:4)&&e.t<=0){e.st='wind';e.t=e.k==='E'?.85:.95;const r=e.k==='E'?4.6:3.2,sx=Math.sin(e.a),sz=Math.cos(e.a);warn(e.x+sx*2,e.z+sz*2,r,e.t,e.K.dmg,e,()=>{if(e.k==='E'&&e.hp<e.max*.6)for(let k=0;k<10;k++)orb(e.x,e.z,k/10*TAU,6,10)})}}}
  else if(e.st==='wind'){sq=1;if(e.k==='p')e.fl=Math.sin(e.t*45)>0?.1:0;if(e.t<=0){if(e.k==='p'){hurt(e,9999,0,0,0,false);return}if(e.k==='r'){e.st='roll';e.t=1.1;e.hit=false;e.bump=new Set();S$.play('boom',{vol:.25,rate:1.6,pan:side(e.x)})}else if(e.k==='m'){e.st='act';e.t=.28;e.hit=false;e.a=want}else{if(e.k==='s')for(const o of G.stage?[-.22,0,.22]:[0])orb(e.x+Math.sin(e.a)*.7,e.z+Math.cos(e.a)*.7,want+o,G.stage?8:7,e.K.dmg);e.st='go';e.t=e.k==='s'?rnd(2,3.2):rnd(1.2,2)}}}
  else if(e.st==='roll'){e.x+=Math.sin(e.a)*19*dt;e.z+=Math.cos(e.a)*19*dt;if(!e.hit&&d<1.5){hit(e.K.dmg);e.hit=true}for(const o of G.en)if(o!==e&&!o.dead&&o.k!=='j'&&o.k!=='t'&&!e.bump.has(o)&&Math.hypot(o.x-e.x,o.z-e.z)<o.K.r+.9){e.bump.add(o);G.boom=true;hurt(o,30,Math.sin(e.a),Math.cos(e.a),9,false);G.boom=false}
    if(Math.hypot(e.x,e.z)>R-e.K.r-.1){e.st='stun';e.t=2.2;shake=.3;S$.play('hit',{vol:.6,rate:.6,pan:side(e.x)});burst(e.x,1,e.z,8,['#8fb3a4',WHITE]);say(e.x,2.6,e.z,'어질어질','#9ff0e2',20)}else if(e.t<=0){e.st='go';e.t=rnd(1.5,2.5)}}
  else if(e.st==='act'){e.x+=Math.sin(e.a)*13*dt;e.z+=Math.cos(e.a)*13*dt;if(!e.hit&&d<1.25){e.hit=true;hit(e.K.dmg)}if(e.t<=0){e.st='go';e.t=rnd(.8,1.6)}}
  if(stg)mv=0;e.x+=(Math.sin(want)*mv*e.K.sp+e.kx)*dt;e.z+=(Math.cos(want)*mv*e.K.sp+e.kz)*dt;const f=Math.exp(-dt*7);e.kx*=f;e.kz*=f;
  if(e.st!=='fall')for(const o of G.en)if(o!==e&&!o.dead){const ox=e.x-o.x,oz=e.z-o.z,l=Math.hypot(ox,oz)||.01,m=e.K.r+o.K.r;if(l<m&&(e.K.sp||0)&&!e.sub){const p=(m-l)*.25*(o.K.r>e.K.r?1.6:.5);e.x+=ox/l*p;e.z+=oz/l*p}}
  const l=Math.hypot(e.x,e.z),lim=R-e.K.r;if(l>lim){e.x*=lim/l;e.z*=lim/l}
  const hop=mv&&e.k==='m'?Math.abs(Math.sin(G.t*9+e.seed))*.35:e.k==='s'?.3+Math.sin(G.t*3+e.seed)*.2:e.k==='K'?1.1+Math.sin(G.t*1.6)*.3:e.k==='F'?.55+Math.sin(G.t*2.4)*.25:0;if(e.fin)e.fin.rotation.y=Math.sin(G.t*(e.sub?.go?24:6))*.45;
  g.position.set(e.x,e.y+(e.st==='stun'?0:hop),e.z);if(e.st==='roll')e.rl=(e.rl||0)+dt*20;else e.rl=0;g.rotation.set(e.st==='act'?.6:0,e.a,e.st==='stun'?Math.sin(G.t*18)*.12:mv?Math.sin(G.t*9+e.seed)*.1:0);if(e.st==='roll'){g.rotation.order='YXZ';g.rotation.x=e.rl;const c=.95;g.position.y=e.y+c-c*Math.cos(e.rl);g.position.x-=Math.sin(e.a)*c*Math.sin(e.rl);g.position.z-=Math.cos(e.a)*c*Math.sin(e.rl)}// 맞으면 찌그러졌다가 튕겨 돌아온다
  e.sv=(e.sv||0)+(-(e.sq||0)*420-(e.sv||0)*17)*dt;e.sq=clamp((e.sq||0)+e.sv*dt,-1,1);const k=e.sq*(e.k==='K'?.035:isBoss(e)?.06:e.K.r>1?.1:.24);if(e.lean){const L=e.lean,f=Math.exp(-dt*9),c=Math.cos(e.a),s=Math.sin(e.a);g.rotation.x+=(L[0]*s+L[1]*c)*(e.k==='K'?.06:.5);g.rotation.z-=(L[0]*c-L[1]*s)*(e.k==='K'?.06:.5);L[0]*=f;L[1]*=f}
  g.scale.set(e.sc*(1+sq*.12+k),e.sc*(1-sq*.14-k*1.1),e.sc*(1+sq*.12+k))}
// 줄 모양 공격: 예고선이 다 차면 때린다
const inLine=(x,z,a,L,w)=>{const dx=G.x-x,dz=G.z-z,s=Math.sin(a),c=Math.cos(a),f=dx*s+dz*c;return f>0&&f<L&&Math.abs(dx*c-dz*s)<w},lane=(x,z,a,L,w,t)=>eff('line',x+Math.sin(a)*L/2,.08,z+Math.cos(a)*L/2,'#ff5a3c',t,(m,p)=>{m.rotation.y=a;m.scale.set(w*2*(.3+p*.7),1,L);m.material.opacity=.25+p*.4});
const ask=e=>{if(!e.du&&e.hp<e.max*.6&&!G.ens&&!e.sub){e.du=1;G.want={e,t:0,hd:0};return true}};
// 두꺼비 연적: 정박에 맞춰 뛰어내리고, 혀를 뻗고, 먹물을 뱉는다
function toad(e,d,dt){const s=e.sub,want=Math.atan2(G.x-e.x,G.z-e.z);
  if(s){s.t-=dt;if(s.k==='leap'){const p=clamp(1-s.t/s.d,0,1);e.x=s.x+(s.tx-s.x)*p;e.z=s.z+(s.tz-s.z)*p;e.y=Math.sin(p*PI)*5.5;if(s.t<=0){e.y=0;e.sq=1;e.sv=0;shake=.6;S$.play('boom',{vol:.5,rev:.3,pan:side(e.x)});wave(e.x,e.z,14);e.sub=null;if(s.n>1)leap(e,s.n-1);else e.t=1.5}}
    else if(s.t<=0){e.sub=null;e.t=1.3;S$.play('slice',{vol:.6,rate:.6});const a=e.a,x=e.x+Math.sin(a)*1.6,z=e.z+Math.cos(a)*1.6;eff('line',x,1.1,z,'#f0708a',.32,(m,p)=>{const L=13*Math.sin(Math.min(1,p*1.15)*PI)+.1;m.rotation.y=a;m.position.set(x+Math.sin(a)*L/2,1.1,z+Math.cos(a)*L/2);m.scale.set(.75,8,L);m.material.opacity=1});if(inLine(e.x,e.z,a,14.5,1.25))hit(e.K.dmg)}return 0}
  e.a+=angDiff(want,e.a)*Math.min(1,dt*5);if(ask(e))return 0;
  if(e.t<=0){const low=e.hp<e.max*.6,c=e.last=((e.last??-1)+1)%3;if(c===0)leap(e,low?3:2);if(c===1){e.a=want;e.sub={k:'lick',t:.75};lane(e.x,e.z,want,14.5,1.25,.75)}
    if(c===2){const n=low?3:2;for(let k=0;k<n;k++)after(.2+k*BEAT,()=>{if(e.dead||e.st==='stun'||G.duel)return;e.sq=1;buk(0,.5);const a=Math.atan2(G.x-e.x,G.z-e.z);for(let j=-2;j<=2;j++)orb(e.x+Math.sin(a)*2,e.z+Math.cos(a)*2,a+j*.26,8,11)});e.t=n*BEAT+1.4}}return 0}
function leap(e,n){const d=BEAT*(BEAT>.55?2:3)-bt%BEAT+(bt%BEAT>BEAT*.7?BEAT:0),l=Math.hypot(G.x,G.z),q=l>R-3?(R-3)/l:1,tx=G.x*q,tz=G.z*q;e.sub={k:'leap',t:d,d,x:e.x,z:e.z,tx,tz,n};e.a=Math.atan2(tx-e.x,tz-e.z);warn(tx,tz,3.7,d,22,e)}
// 목어: 무대를 가로질러 돌진한다. 피하면 난간에 머리를 박고 어지러워한다
function fish(e,d,dt){const s=e.sub,want=Math.atan2(G.x-e.x,G.z-e.z);
  if(s){if(!s.go){s.t-=dt;if(s.t<=0){s.go=true;s.hit=false;S$.play('whoosh',{vol:.7,rate:.5,rev:.3});S$.play('boom',{vol:.3,rate:1.5})}return 0}e.x+=Math.sin(e.a)*27*dt;e.z+=Math.cos(e.a)*27*dt;if(!s.hit&&d<2.5){s.hit=true;hit(e.K.dmg)}
    if(Math.hypot(e.x,e.z)>R-e.K.r-.15){shake=.7;S$.play('boom',{vol:.55,rev:.3,pan:side(e.x)});burst(e.x,1.2,e.z,14,['#c94a35','#ffe0a0','#8c7a66'],8);e.sub=null;if(s.n>1)rush(e,s.n-1);else{e.st='stun';e.t=2.4;say(e.x,4,e.z,'어질어질','#9ff0e2',24)}}return 0}
  e.a+=angDiff(want,e.a)*Math.min(1,dt*4);if(ask(e))return 0;
  if(e.t<=0){const low=e.hp<e.max*.6,c=e.last=((e.last??-1)+1)%3;if(c===0)rush(e,low?3:1);
    if(c===1){const n=low?16:11;for(let k=0;k<n;k++)after(.3+k*BEAT/4,()=>{if(e.dead||e.st==='stun'||G.duel)return;if(k%4===0)S$.play('deok',{vol:.5,rev:.2});for(const o of [0,PI*2/3,PI*4/3])orb(e.x,e.z,k*.33+o,7.5,11)});e.t=n*BEAT/4+1.5}
    if(c===2){for(let k=0;k<(low?6:4);k++)after(k*BEAT/2,()=>{if(!e.dead&&!G.duel)warn(clamp(G.x+rnd(-2.5,2.5),-R*.7,R*.7),clamp(G.z+rnd(-2.5,2.5),-R*.7,R*.7),2.5,BEAT*2,18,e)});e.t=3}}return d>9?1:d<4?-.5:0}
function rush(e,n){e.a=Math.atan2(G.x-e.x,G.z-e.z);const s=Math.sin(e.a),c=Math.cos(e.a),q=e.x*s+e.z*c,L=-q+Math.sqrt(Math.max(0,q*q+R*R-e.x*e.x-e.z*e.z));e.sub={t:n===1?.8:.65,n};lane(e.x,e.z,e.a,Math.max(2,L),1.7,e.sub.t)}
function boss(e,d,dt){e.a+=angDiff(Math.atan2(G.x-e.x,G.z-e.z),e.a)*Math.min(1,dt*2);const sx=Math.sin(e.a),sz=Math.cos(e.a),hp=e.hp/e.max;
  for(const h of e.hands){if(h.to){h.tt-=dt;const p=1-h.tt/h.td;h.p.x+=(h.to[0]-h.p.x)*Math.min(1,dt*6);h.p.z+=(h.to[1]-h.p.z)*Math.min(1,dt*6);h.p.y=p<.85?4+p*3:Math.max(.5,6.5*(1-(p-.85)/.15));if(h.tt<-.35)h.to=null}else{const k=Math.min(1,dt*4);h.p.x+=(e.x+sz*h.s*4.6+sx*2-h.p.x)*k;h.p.z+=(e.z-sx*h.s*4.6+sz*2-h.p.z)*k;h.p.y+=(3+Math.sin(G.t*2+h.s)-h.p.y)*k}h.g.position.copy(h.p);h.g.rotation.set(.95*clamp((h.p.y-.7)/2.2,0,1),e.a,-h.s*.18,'YXZ')}
  // 플레이어가 종 뒤에 있으면 비쳐 보이게 한다
  const hid=e.z>G.z-1&&Math.abs(e.x-G.x)<6;e.mat.transparent=true;e.mat.opacity+=((hid?.28:1)-e.mat.opacity)*Math.min(1,dt*8);e.mat.depthWrite=!hid;for(const m of e.dr.mats){m.transparent=true;m.opacity=e.mat.opacity;m.depthWrite=!hid}e.dr.halo.rotation.z+=dt*(G.mute?.05:.25+e.ph*.35);e.dr.halo.position.y=2+Math.sin(G.t*1.1)*.08;for(const o of [e.g,...e.hands.map(h=>h.g)])o.children[1].visible=!hid;
  if(G.mute){return .3}
  const gate=e.ph===0?.66:e.ph===1?.33:-1;if(hp<gate){e.ph++;e.dr.phase(e.ph,e.mat);burst(e.x,5,e.z+2,40,[WHITE,GOLD,'#4d7a71'],10);G.ens?G.mute=true:mute();banner('완전한 고요','말뚝 종 셋을 깨뜨려 소리를 되찾자',2600);const a0=rnd(TAU);for(let k=0;k<3;k++)spawn('t',Math.sin(a0+k*TAU/3)*13,Math.cos(a0+k*TAU/3)*13);for(let k=0;k<2+e.ph;k++)G.queue.push('m');e.t=2;return 0}
  if(e.t<=0){const c=e.last=((e.last??-1)+1+Math.floor(rnd(3)))%4,slam=(h,x,z,t)=>{const l=Math.hypot(x,z);if(l>R-2){x*=(R-2)/l;z*=(R-2)/l}h.to=[x,z];h.td=h.tt=t;warn(x,z,3.6,t,24,e)};
    if(c===0){slam(e.hands[0],G.x,G.z,1.1);after(BEAT,()=>{if(!e.dead)slam(e.hands[1],G.x,G.z,1.1)});e.t=2.6}
    if(c===1){for(let k=0;k<=e.ph;k++)after(k*BEAT*1.5,()=>{if(!e.dead){gong(0,.3);wave(e.x,e.z,18)}});e.t=2.6+e.ph*.6}
    if(c===2){const n=12+e.ph*6;for(let k=0;k<n;k++)after(k*.09,()=>{if(!e.dead){orb(e.x,e.z,k*.55,7,11);orb(e.x,e.z,k*.55+PI,7,11)}});e.t=n*.09+1.5}
    if(c===3){for(let k=0;k<5+e.ph*2;k++)after(k*.18,()=>{if(!e.dead)warn(clamp(G.x+rnd(-4,4),-R*.7,R*.7),clamp(G.z+rnd(-4,4),-R*.7,R*.7),2.4,1,18,e)});e.t=2.8}}
  return d>8?1:0}

/* ───────── 조작 ───────── */
const key={},stick={id:null,x:0,y:0,dx:0,dy:0};
function move(){let x=(key.KeyD||key.ArrowRight?1:0)-(key.KeyA||key.ArrowLeft?1:0)+stick.dx,z=(key.KeyS||key.ArrowDown?1:0)-(key.KeyW||key.ArrowUp?1:0)+stick.dy;const l=Math.hypot(x,z);return l>1?[x/l,z/l]:l<.12?[0,0]:[x,z]}
const press=()=>{G.held=true;if(G.cd>0&&G.cd<.14)G.buf={t:.14,ok:!G.mute&&beatErr()<.115};attack(true)};
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey)return;key[e.code]=true;const c=e.code;if(G.mode==='play'){if(['Space','ArrowUp','ArrowDown','Tab'].includes(c))e.preventDefault();if(c==='KeyJ')press();if(c==='KeyK')skill();if(c==='Space'||c==='ShiftLeft')dash();if(c==='KeyL')ult();if(/^Digit[123]$/.test(c))swap(+c[5]-1);if(c==='KeyQ'||c==='Tab')swapNext()}if(c==='Escape'||c==='KeyP')pause()});
addEventListener('keyup',e=>{key[e.code]=false;if(e.code==='KeyJ')G.held=false});
addEventListener('blur',()=>{for(const k in key)key[k]=false;G.held=false;stick.id=null;stick.dx=stick.dy=0;if(G.mode==='play')pause()});
const cv=$('c');cv.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){if(e.button===2)skill();else press();return}if(stick.id===null&&e.clientX<innerWidth*.6){Object.assign(stick,{id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0});try{cv.setPointerCapture(e.pointerId)}catch(_){}}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==stick.id)return;let x=(e.clientX-stick.x)/52,y=(e.clientY-stick.y)/52;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.dx=x;stick.dy=y});
const up=e=>{if(e.pointerType==='mouse')G.held=false;if(e.pointerId===stick.id){stick.id=null;stick.dx=stick.dy=0}};addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('contextmenu',e=>e.preventDefault());
const btn=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();f()});btn('atk',press);btn('skl',skill);btn('dsh',dash);btn('ult',ult);
for(const t of ['pointerup','pointercancel','pointerleave'])$('atk').addEventListener(t,()=>G.held=false);
function pause(){if(G.mode==='pause'){resume();return}if(G.mode!=='play')return;G.mode='pause';G.held=false;S$.suspend();show('end');const e=$('end');e.children[0].textContent='숨 고르기';e.children[1].textContent=$('keys').textContent;$('again').textContent='이어 하기';$('again').onclick=resume}
function resume(){audio();G.mode='play';show()}
$('pause').onclick=pause;$('home').onclick=()=>{audio();title()};$('start').onclick=()=>{audio();newRun()};$('endless').onclick=()=>{audio();newRun(true)};let vi=0;for(const id of ['vol','vol2'])$(id).onclick=()=>{vi=(vi+1)%3;S$.volume([1,.45,0][vi]);for(const k of ['vol','vol2'])$(k).textContent='소리: '+['크게','작게','끔'][vi]};
$('easy').onclick=()=>{G.easy=!G.easy;$('easy').textContent='난이도: '+(G.easy?'쉬움':'보통')};
function title(){clearField();build(0);BEAT=.8;bt=0;S$.song(0);G.folk=null;G.mode='title';G.x=0;G.z=9;show('title')}

/* ───────── 화면 정보 ───────── */
const team=HEROES.map((h,i)=>{const b=document.createElement('button');b.innerHTML='<img alt=""><span>'+h.name+' <small>'+h.role+'</small><span class="bar"><i></i></span></span>';b.addEventListener('pointerdown',e=>{e.preventDefault();swap(i)});$('team').append(b);b.bar=b.querySelector('i');return b});
function hud(){HEROES.forEach((h,i)=>{team[i].className=(i===G.cur?'on':'')+(h.now<=0?' ko':'');team[i].bar.style.width=clamp(h.now/h.max*100,0,100)+'%'});
  $('skl').lastChild.style.height=hero().sk/hero().scd*100+'%';$('dsh').lastChild.style.height=clamp(G.dcd/.8,0,1)*100+'%';$('ult').lastChild.style.height=100-G.ult+'%';$('ult').classList.toggle('ready',G.ult>=100);
  const b=G.en.find(e=>isBoss(e)&&!e.dead);$('boss').style.display=b?'block':'none';if(b)$('boss').firstChild.textContent=BOSS[b.k][0];if(b)$('bossbar').style.width=b.hp/b.max*100+'%';const n=live().length+G.queue.length;$('info').textContent=b?'':(G.endless?G.ew+'번째 물결':STAGES[G.stage].name)+(n?' · 남은 적 '+n:'')}
const ov=$('ov'),o2=ov.getContext('2d');let W,H,D;const pv=V();
// 노래 이름과 진행 막대. 노래가 되기 전에는 이어 친 정박 수를 점 네 개로 보여 준다
function songHud(x,y){const f=G.folk;if(!f||G.mute||G.ens||(!f.on&&!f.run))return;const F=S$.FOLK[f.i];o2.lineWidth=4;o2.strokeStyle='#14282e';if(!f.on){for(let k=0;k<4;k++){o2.fillStyle=k<f.run?'#7fe0cf':'#fff3dc44';o2.beginPath();o2.arc(x-27+k*18,y,5,0,TAU);o2.stroke();o2.fill()}return}
  const w=Math.min(190,W*.42),n=(songAt(f)%F.beats+bt%BEAT/BEAT)/F.beats;o2.font='700 15px "IBM Plex Sans KR",sans-serif';o2.strokeText('♪ '+F.name,x,y-5);o2.fillStyle='#ffd15c';o2.fillText('♪ '+F.name,x,y-5);o2.fillStyle='#14282e';o2.fillRect(x-w/2-2,y+3,w+4,8);o2.fillStyle='#7fe0cf';o2.fillRect(x-w/2,y+5,w*clamp(n,0,1),4)}
let barT=0;
function duelHud(){const D=G.duel,h=BEAT/2,t0=D.b0*BEAT,t1=t0+4*BEAT,mine=bt>t1-h*.8,w=Math.min(540,W*.84),x0=W/2-w/2,y=H*(W<H?.3:.27),s=w/7,t=mine?t1:t0,put=(z,x,yy,size,c)=>{o2.font=`700 ${size}px "IBM Plex Sans KR",sans-serif`;o2.lineWidth=6;o2.strokeStyle='#14282e';o2.strokeText(z,x,yy);o2.fillStyle=c;o2.fillText(z,x,yy)};
  put(bt<t0-BEAT*.5?'장단을 들어라':mine?'그대로 받아쳐라!':'들어라…',W/2,y-52,30,mine?'#ffd15c':'#ff9a80');o2.fillStyle='#14282ecc';o2.beginPath();o2.roundRect(x0-34,y-34,w+68,68,34);o2.fill();
  for(let k=0;k<8;k++){o2.fillStyle=k%2?'#fff3dc33':'#fff3dc77';o2.beginPath();o2.arc(x0+k*s,y,k%2?3:5,0,TAU);o2.fill()}
  D.pat.forEach((p,i)=>{const x=x0+p*s,at=t+p*h,lit=bt>=at,late=mine&&!D.h[i]&&bt>at+duelWin(),pop=lit?Math.max(0,1-(bt-at)*5):0,r=(p%2?13:18)+pop*8;o2.fillStyle=mine?D.h[i]?'#ffd15c':late?'#5d6b6c':'#fff3dc':lit?'#ff7a5c':'#5a3a3c';o2.beginPath();o2.arc(x,y,r,0,TAU);o2.fill();o2.lineWidth=3;o2.strokeStyle=mine?'#d8412f':'#8c2a1f';o2.stroke();o2.fillStyle='#14282e';o2.font='700 14px "IBM Plex Sans KR",sans-serif';if(mine||lit)o2.fillText(p%2?'덕':'덩',x,y+5)});
  const q=(bt-t)/h;if(q>-1&&q<7.6){const x=x0+q*s;o2.fillStyle='#fff';o2.fillRect(x-2,y-32,4,64);o2.beginPath();o2.moveTo(x-9,y-42);o2.lineTo(x+9,y-42);o2.lineTo(x,y-30);o2.fill()}
  if(mine&&bt<t1)put('준비',W/2,y+66,22,'#fff3dc');else if(!mine&&bt<t0)put(String(Math.max(1,Math.ceil((t0-bt)/BEAT))),W/2,y+72,34,'#fff3dc');else if(G.judge?.t>0&&mine)put(G.judge.ok?'얼쑤!':'앗',W/2,y+68,26,G.judge.ok?'#ffd15c':'#a9b8b4')}
function overlay(dt){o2.setTransform(D,0,0,D,0,0);o2.clearRect(0,0,W,H);if(G.mode!=='play')return;o2.textAlign='center';o2.lineJoin='round';
  for(const e of G.en){if(e.dead||e.k==='j'||isBoss(e)||e.hp>=e.max)continue;pv.set(e.x,e.K.h+.5,e.z).project(cam);const x=(pv.x+1)/2*W,y=(1-pv.y)/2*H,w=e.K.r>1?70:40;o2.fillStyle='#14282e';o2.fillRect(x-w/2-1,y-1,w+2,7);o2.fillStyle='#ff7a5c';o2.fillRect(x-w/2,y,w*clamp(e.hp/e.max,0,1),5)}
  for(let i=texts.length;i--;){const t=texts[i];t.t+=dt;if(t.t>.8){texts.splice(i,1);continue}pv.copy(t.p);pv.y+=t.t*1.6;pv.project(cam);const k=1+Math.max(0,.12-t.t)*4;o2.globalAlpha=clamp((.8-t.t)*4,0,1);o2.font=`700 ${t.size*k}px "IBM Plex Sans KR",sans-serif`;o2.lineWidth=5;o2.strokeStyle='#14282e';const x=(pv.x+1)/2*W,y=(1-pv.y)/2*H;o2.strokeText(t.s,x,y);o2.fillStyle=t.col;o2.fillText(t.s,x,y)}o2.globalAlpha=1;
  // 장단 북
  const cx=W/2,cy=H-(W<600?232:66),ph=bt%BEAT/BEAT,pulse=Math.max(0,1-ph*3),sp=Math.min(150,W*.36);
  if(!G.mute&&!G.ens&&!G.duel&&!G.cine){for(let k=0;k<3;k++){const q=(k+1-ph)/3;o2.globalAlpha=1-q*.8;o2.fillStyle='#fff3dc';for(const s of[-1,1])o2.fillRect(cx+s*(26+q*sp)-3,cy-13,6,26)}o2.globalAlpha=1;
   o2.fillStyle='#8c2a1f';o2.beginPath();o2.arc(cx,cy,27+pulse*5,0,TAU);o2.fill();const j=G.judge;o2.fillStyle=j?.t>0?(j.ok?'#ffd15c':'#a9b8b4'):'#fff3dc';o2.beginPath();o2.arc(cx,cy,20+pulse*5,0,TAU);o2.fill();if(j?.t>0&&j.ok){o2.font='700 20px "IBM Plex Sans KR",sans-serif';o2.lineWidth=5;o2.strokeStyle='#14282e';const w=G.folk?.nt>0&&G.folk.nm||'정박!';o2.strokeText(w,cx,cy-42);o2.fillStyle='#ffd15c';o2.fillText(w,cx,cy-42)}}
  songHud(cx,cy-72);
  if(!G.duel&&!G.cine){const l=lvl();o2.font='700 17px "IBM Plex Sans KR",sans-serif';o2.lineWidth=5;o2.strokeStyle='#14282e';for(let k=0;k<3;k++){o2.fillStyle=k<l?'#ffd15c':'#fff3dc55';o2.beginPath();o2.arc(cx-16+k*16,cy+40,5,0,TAU);o2.stroke();o2.fill()}if(G.chain>1&&!G.mute&&!(G.judge?.t>0)){o2.strokeText('흥 '+G.chain,cx,cy-42);o2.fillStyle=l>2?'#ffd15c':'#fff3dc';o2.fillText('흥 '+G.chain,cx,cy-42)}}
  // 장면 연출과 장단 대결 동안 위아래에 먹띠를 두른다
  barT+=((G.duel||G.cine?1:0)-barT)*Math.min(1,dt*7);if(barT>.02){const h=H*.075*barT;o2.fillStyle='#0b171b';o2.fillRect(0,0,W,h);o2.fillRect(0,H-h,W,h)}if(G.duel)duelHud();
  if(G.slow>.3){o2.globalAlpha=.16;o2.fillStyle='#6fe0d0';o2.fillRect(0,0,W,H);o2.globalAlpha=1}
  if(stick.id!==null){o2.strokeStyle='#fff3dc99';o2.lineWidth=3;o2.beginPath();o2.arc(stick.x,stick.y,52,0,TAU);o2.stroke();o2.fillStyle='#fff3dccc';o2.beginPath();o2.arc(stick.x+stick.dx*52,stick.y+stick.dy*52,24,0,TAU);o2.fill()}
  if(lines>0){lines-=dt;if(!calm){pv.set(G.x,1.2,G.z).project(cam);const x=(pv.x+1)/2*W,y=(1-pv.y)/2*H,L=Math.hypot(W,H);o2.fillStyle='#fff3dc';o2.globalAlpha=clamp(lines*4,0,.5);o2.beginPath();for(let k=0;k<26;k++){const a=rnd(TAU),r0=L*rnd(.3,.42),w=rnd(.004,.013);o2.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);o2.lineTo(x+Math.cos(a-w)*L,y+Math.sin(a-w)*L);o2.lineTo(x+Math.cos(a+w)*L,y+Math.sin(a+w)*L)}o2.fill();o2.globalAlpha=1}}
  if(G.red>0){G.red-=dt;const g=o2.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.7);g.addColorStop(0,'#d8412f00');g.addColorStop(1,'#d8412f');o2.globalAlpha=clamp(G.red*2,0,.7);o2.fillStyle=g;o2.fillRect(0,0,W,H);o2.globalAlpha=1}}

/* ───────── 매 프레임 ───────── */
let ratio=Math.min(devicePixelRatio||1,touch?1.5:2);
function size(){W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,2);renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);Gfx.size(W*ratio,H*ratio,touch);cam.aspect=W/H;cam.updateProjectionMatrix();ov.width=W*D;ov.height=H*D}addEventListener('resize',size);
function sim(dt){G.t+=dt;songTick(dt);for(const k of ['slow','counter','fin','pd','stT'])G[k]-=dt;if(G.stT<=0)G.streak=0;if(live().length&&!G.clear)G.cool-=dt;if(G.cool<=0&&G.chain>0){G.chain--;G.cool=G.up.flow?1.4:.7}const ed=G.slow>0?dt*.25:dt;
  const h=hero(),[mx,mz]=G.ens?move().map(v=>v*.55):move(),ml=Math.hypot(mx,mz);for(const k of ['cd','dcd','inv','scd'])G[k]-=dt;HEROES.forEach(o=>o.sk=Math.max(0,o.sk-dt));if(G.judge)G.judge.t-=dt;if(G.ens){G.et+=dt;G.ens=Math.max(0,G.ens-dt);if(!G.ens&&G.mute)mute()}
  if(G.dash>0){G.dash-=dt;G.x+=Math.sin(G.a)*24*dt;G.z+=Math.cos(G.a)*24*dt;if(G.dash<=0){G.inv=Math.max(G.inv,.12);if(G.up.dash){ring(G.x,G.z,3,'#fff3dc',.3);strike(G.x,G.z,2.6,20,8,false)}}}
  else{const s=h.speed*(1+lvl()*.05)*(G.atk>0?.45:1);G.x+=(mx*s+(G.vx||0))*dt;G.z+=(mz*s+(G.vz||0))*dt;const f=Math.exp(-dt*12);G.vx*=f;G.vz*=f;if(ml&&!(G.atk>0))G.a+=angDiff(Math.atan2(mx,mz),G.a)*Math.min(1,dt*16)}
  for(const e of G.en)if(!e.dead&&e.st!=='fall'&&G.dash<=0&&e.k!=='j'&&!(e.y>1.5)&&!e.sub?.go){const dx=G.x-e.x,dz=G.z-e.z,l=Math.hypot(dx,dz)||.01,m=e.K.r+.35;if(l<m){G.x=e.x+dx/l*m;G.z=e.z+dz/l*m}}fence();
  if(G.atk>0){G.atk+=dt/Math.min(.3,h.cd);if(G.atk>=1)G.atk=0}
  if(G.buf){G.buf.t-=dt;if(G.cd<=0){const ok=G.buf.ok;G.buf=null;attack(ok||beatErr()<.115)}else if(G.buf.t<=0)G.buf=null}
  if(G.held&&G.cd<=0)attack(false);
  // 적 투입
  if(G.queue.length){G.feed-=dt;const n=live().length;if(G.feed<=0&&n<12){const k=G.queue.pop(),a=rnd(TAU),r=k==='K'?0:rnd(8,17);G.feed=.35;const B=k in BOSS;spawn(k,B?0:Math.sin(a)*r,B?-8:Math.cos(a)*r)}}
  else if(!G.clear&&!G.ens&&G.wave>=0&&!live().length)waveDone();
  for(const e of [...G.en])if(!e.dead)foe(e,ed);G.en=G.en.filter(e=>!e.dead);
  // 예약된 일
  const js=G.jobs;G.jobs=[];const keep=[];for(const j of js){if(j.own&&(j.own.dead||j.own.st==='stun')){j.fx?.forEach(f=>f.t=99);continue}const jd=j.fx||j.w?ed:dt;j.t-=jd;if(jd<dt)j.fx?.forEach(f=>f.t-=dt-jd);
    if(j.w){const w=j.w;w.r+=ed*10;j.m.m.scale.setScalar(w.r);j.m.m.material.opacity=1;const d=Math.hypot(G.x-w.x,G.z-w.z);if(!w.done&&Math.abs(d-w.r*.93)<.7){w.done=hit(w.dmg)}}
    if(j.t<=0)j.f();else keep.push(j)}
  if(G.mode==='play'||G.mode==='pick'||G.mode==='end')G.jobs=keep.concat(G.jobs);
  if(G.whirl){const w=G.whirl;w.t-=dt;w.k-=dt;for(const e of G.en){const dx=w.x-e.x,dz=w.z-e.z,l=Math.hypot(dx,dz);if(l<w.r+2&&l>.6&&!'KETFjt'.includes(e.k)){e.x+=dx/l*5*dt;e.z+=dz/l*5*dt}}
    if(w.k<=0){w.k=.25;for(let k=0;k<4;k++){const y=.2+k*1.1;eff('arc',w.x,y,w.z,k%2?'#fff3dc':'#efb23e',.45,(m,p)=>{m.rotation.y=p*9+k*1.6;const s=w.r*(.35+k*.2);m.scale.set(s,1,s);m.material.opacity=Math.sin(p*PI)})}strike(w.x,w.z,w.r-.5,9,0,false);HEROES.forEach(o=>{if(o.now>0)o.now=Math.min(o.max,o.now+.8)})}if(w.t<=0)G.whirl=null}
  for(const s of G.shots){s.t-=dt;if(s.me){let b=null,bd=15;for(const e of G.en){if(e.dead||e.st==='fall'||(G.mute&&e.k==='K'))continue;const d=Math.hypot(e.x-s.x,e.z-s.z)+(e.k==='j'?6:0);if(d<bd){bd=d;b=e}}if(b)s.a+=clamp(angDiff(Math.atan2(b.x-s.x,b.z-s.z),s.a),-9*dt,9*dt)}
    const sd=s.me?dt:ed;s.x+=Math.sin(s.a)*s.v*sd;s.z+=Math.cos(s.a)*s.v*sd;s.m.position.set(s.x,1.1,s.z);s.m.rotation.y=s.a;if(s.me){if(!s.ref)s.m.scale.y=Math.sin(G.t*30)*1.4;for(const e of G.en)if(!e.dead&&Math.hypot(e.x-s.x,e.z-s.z)<e.K.r+.45){strike(s.x,s.z,.5,s.dm||16,s.ref?8:3,s.just);s.t=0;break}}
    else if(Math.hypot(G.x-s.x,G.z-s.z)<.75){if(hit(s.d))s.t=0}if(Math.hypot(s.x,s.z)>R+4)s.t=0}
  G.shots=G.shots.filter(s=>s.t>0||(scene.remove(s.m),false))}
function heroes(dt){const [mx,mz]=move(),t=performance.now()/1000;HEROES.forEach((h,i)=>{const r=h.r;let v=i===G.cur;
  if(G.mode==='title'){v=true;r.g.position.set([-2.5,0,2.3][i]*(W<H?.62:1),0,[9.4,10,9.2][i]);r.g.rotation.y=[.25,0,-.25][i];pose(h,i,t+i,0,0,0)}
  else if(G.ens>0){v=true;const o=((i-G.cur+3)%3),a=o*TAU/3;r.g.position.set(G.x+(o?Math.sin(a)*2:0),0,G.z+(o?Math.cos(a)*2:0));r.g.rotation.y=PI+a;const p=(G.et%(ABAR/3))/(ABAR/3);r.g.rotation.y=PI+a+Math.sin(G.et*2.2)*.35;pose(h,i,t,0,i===2?.5:p,i===0?Math.floor(G.et/(ABAR/3))%3:1,false,'smile');r.g.position.y=Math.sin(p*PI)*.28}
  else if(v){r.g.position.set(G.x,0,G.z);r.g.rotation.y=G.a;pose(h,i,t,Math.min(1,Math.hypot(mx,mz)),G.atk,G.n,G.dash>0,G.red>0?'hurt':G.atk>0||G.dash>0?'shout':null);if(G.inv>0&&G.inv<.5&&G.red>0)v=Math.sin(t*50)>-.3}r.g.visible=v&&!(G.cine?.e&&!calm&&G.mode==='play');h.rib.forEach(b=>b.update(t,Math.min(dt,.033)||.001,v,r.g.rotation.y))})}
let last=performance.now(),slow=0,fc=0,camB=0;const camP=V(),camT=V(),look=V(),lookT=V();
function frame(now){requestAnimationFrame(frame);tick(Math.min(.05,(now-last)/1000));const ms=now-last;last=now;
  if(ms<200){slow+=ms;if(++fc===90){if(slow/fc>24){if(Gfx.level>1)Gfx.drop();else if(ratio>.75)ratio=Math.max(.7,ratio*.82);else if(Gfx.level)Gfx.drop();size()}slow=fc=0}}}
function tick(dt){if(G.mode==='pause'){Gfx.render(renderer,scene,cam);return}
  bt+=dt;S$.tick(bt,BEAT,G.mode==='play'?Math.max(lvl(),G.en.some(e=>e.k==='K')?1:0):0,G.mode==='play',G.mode==='play'?G.duel?{duel:1,i:G.stage}:G.folk:null);if(G.cine&&(G.cine.t-=dt)<=0)G.cine=null;
  if(G.mode==='play'){G.time+=dt;if(stop>0){stop-=dt;for(const e of G.en)if(e.fl>0&&!e.dead&&!calm){const q=e.k==='K'?.05:.13;e.g.position.x=e.x+rnd(-q,q);e.g.position.z=e.z+rnd(-q,q)}}else if(G.duel)duelTick(dt);else{if(G.want&&(G.want.t-=dt)<=0){const w=G.want;if(w.e.dead)G.want=null;else if(!G.ens&&!G.mute&&!G.cine)duel(w.e,w.hd)}const k=slowmo>0&&!G.ens?.28:1;slowmo-=dt;sim(dt*k);fling(dt*k)}}heroes(dt);
  for(let i=fx.length;i--;){const f=fx[i];f.t+=dt;if(f.t>=f.d){scene.remove(f.m);pool[f.k].push(f.m);fx.splice(i,1)}else f.f(f.m,f.t/f.d)}
  for(let i=0;i<SH;i++){const s=sh[i];if(s.t>0){s.t-=dt;s.v.y-=20*dt;s.p.addScaledVector(s.v,dt);if(s.p.y<.08&&Math.hypot(s.p.x,s.p.z)<R+1){s.p.y=.08;s.v.y*=-.35;s.v.x*=.7;s.v.z*=.7}}dum.position.copy(s.p);dum.rotation.set(s.p.x*3,s.p.y*4,s.p.z*3);dum.scale.setScalar(s.t>0?s.s*Math.min(1,s.t*4):0);dum.updateMatrix();shard.setMatrixAt(i,dum.matrix)}shard.instanceMatrix.needsUpdate=true;
  if(world?.bell){world.bell.rotation.z=Math.sin(bt*.5)*.06}sky.material.uniforms.t.value=bt;Gfx.update(bt,dt,G.x,G.z);
  const tall=W<H,k=G.mode==='title'?0:1;shake=Math.max(0,shake-dt*1.6);const q=calm?0:shake*.5;
  if(k){const big=G.en.find(isBoss),dst=(tall?1.35:1)*(big?big.k==='K'?1.4:1.18:1);camP.lerp(pv.set(G.x*.86,8.2*dst,G.z+12.2*dst),Math.min(1,dt*6));look.set(camP.x,1.4,camP.z-12.2*dst-2.4);cam.position.copy(camP);
    // 등장, 마무리, 장단 대결 때는 카메라가 가까이 다가간다
    const D=G.duel,c=G.cine;if(D){const e=D.e,s=(e.K.h*.55+7.5)*(tall?2.05:1),a=G.a+PI/2*(Math.cos(G.a+PI/2)>=0?1:-1)*(e.k==='K'?1.42:1.22),mx=(e.x+G.x)/2,mz=(e.z+G.z)/2;camT.set(mx+Math.sin(a)*s,3.4+e.K.h*.25,mz+Math.cos(a)*s);lookT.set(mx,e.K.h*.42+(tall?1:.9),mz)}
    else if(c&&!calm){const e=c.e||c,h=e.K?.h||c.h,p=1-c.t/c.d,a=(c.e?e.a:c.a)+.55-p*.8,s=(h*1.5+4.2)*(tall?1.55:1)*(1.12-p*.15);camT.set(e.x+Math.sin(a)*s,h*.32+.6+p*.6,e.z+Math.cos(a)*s);lookT.set(e.x,h*.5,e.z)}
    const on=D||(c&&!calm);camB+=((on?1:0)-camB)*Math.min(1,dt*(on?7:5));if(camB<.002)camB=0;if(camB){cam.position.lerp(camT,camB);look.lerp(lookT,camB)}cam.lookAt(look)}else{camB=0;cam.position.set(Math.sin(bt*.2)*.5,1.9,tall?19.5:15.6);camP.copy(cam.position);cam.lookAt(0,tall?3.4:2.6,0)}
  cam.position.x+=rnd(-q,q)+kx;cam.position.y+=rnd(-q,q);cam.position.z+=kz;{const f=Math.exp(-dt*13);kx*=f;kz*=f;zoom*=Math.exp(-dt*9);const v=50-(calm?0:zoom*4.2)-(slowmo>0&&!calm?3:0)+(G.ens?3:0);if(Math.abs(v-cam.fov)>.02){cam.fov=v;cam.updateProjectionMatrix()}}
  sun.target.position.set(G.x,0,G.z-3);sun.position.set(G.x-14,24,G.z+6);Gfx.render(renderer,scene,cam);if(G.mode==='play')hud();overlay(dt)}

/* 초상화를 모델에서 직접 찍는다 */
size();build(0);sky.visible=world.visible=Gfx.leaf.visible=Gfx.glow.visible=false;scene.background=new THREE.Color();const fogKeep=scene.fog;scene.fog=null;renderer.setPixelRatio(1);renderer.setSize(128,128,false);sun.position.set(-4,8,9);sun.target.position.set(0,1,0);
const pc=new THREE.PerspectiveCamera(28,1,.1,50);HEROES.forEach((h,i)=>{HEROES.forEach(o=>o.r.g.visible=o===h);h.r.g.position.set(0,0,0);h.r.g.rotation.y=.35;scene.background.set(h.color).lerp(new THREE.Color('#fff'),.35);pose(h,i,1,0,0,0);h.rib.forEach(b=>b.update(0,.001,false,0));pc.position.set(0,2.1,3.1);pc.lookAt(0,[2.08,2.0,2.1][i],0);renderer.render(scene,pc);team[i].querySelector('img').src=renderer.domElement.toDataURL()});
scene.background=null;scene.fog=fogKeep;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});sky.visible=Gfx.leaf.visible=Gfx.glow.visible=true;size();
title();requestAnimationFrame(t=>{last=t;frame(t)});
window.LastSound={G,scene,cam,spawn,pose,beatErr,renderer,HEROES,tick,attack,skill,duel,clock:()=>bt,beat:()=>BEAT,dash,ult,swap,stage,key}; // 콘솔·자동 시험용
}
