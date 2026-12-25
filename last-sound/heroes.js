'use strict';
/* 세 수호자의 생김새: 얼굴 그림, 머리카락, 한복, 관절, 움직임 */
window.HeroArt=({M,solid,toon,hull,grad,scene,box})=>{
const T=THREE,ball=new T.SphereGeometry(1,12,8),tor=new T.TorusGeometry(1,.13,5,22),cyl=new T.CylinderGeometry(1,1,1,20),cone=new T.ConeGeometry(1,1,8),PI=Math.PI,TAU=PI*2,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const SKIN=['#dca079','#f3c6a2'],SKIN2=['#eab594','#fbdcc4'],SKIN3=['#e5ad85','#f7cfab'],HULL=hull(.019);
/* 도형 도구 */
function mesh(pos,ix){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g}
function grid(rows,cols,f,wrap){const p=[],ix=[],c=wrap?cols:cols+1;for(let j=0;j<=rows;j++)for(let i=0;i<c;i++)p.push(...f(i/cols,j/rows));for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*c+i,b=j*c+(i+1)%c,d=a+c,e=b+c;ix.push(a,d,b,b,d,e)}return mesh(p,ix)}
// 단면을 쌓아 만든 몸통. rows: [y, 좌우 반지름, 앞뒤 반지름, 앞뒤 치우침]
const row=(R,y)=>{let i=0;while(i<R.length-2&&y>R[i+1][0])i++;const a=R[i],b=R[i+1],k=cl((y-a[0])/(b[0]-a[0])),s=k*k*(3-2*k);return [lerp(a[1],b[1],s),lerp(a[2],b[2],s),lerp(a[3]||0,b[3]||0,s)]};
const on=(R,a,y,k=1)=>{const [x,z,o]=row(R,y);return [Math.sin(a)*x*k,y,Math.cos(a)*z*k+o]};
const loft=(R,seg=28,n=14,fold=0,cnt=0)=>grid(n,seg,(u,v)=>{const y=lerp(R[R.length-1][0],R[0][0],v),f=fold?1+fold*v*Math.cos(u*TAU*cnt):1;return on(R,u*TAU,y,f)},true);
// 몸을 따라 두르는 천 띠. path(t) => [각도, 높이]
const strap=(R,path,w,k=1.035,n=28)=>grid(n,1,(u,v)=>{const [a,y]=path(v),[b,z]=path(v+.01),[q,,e]=[Math.hypot((b-a)*row(R,y)[0],z-y)||1],dx=(b-a)*row(R,y)[0]/q,dy=(z-y)/q,o=(u-.5)*w;return on(R,a-dy*o/Math.max(.08,row(R,y)[0]),y+dx*o,k)});
// 굵기가 변하는 관: 팔다리와 머리카락. pts: [x,y,z,굵기]
function tube(pts,seg=10,n=12,fx=1){const c=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])),false,'centripetal'),m=pts.length-1,ref=V(0,0,1);return grid(n,seg,(u,v)=>{const p=c.getPoint(v),d=c.getTangent(v),s=V().crossVectors(d,Math.abs(d.z)>.92?V(0,1,0):ref).normalize(),q=V().crossVectors(d,s),i=Math.min(m-1,Math.floor(v*m)),k=v*m-i,r=Math.max(.001,lerp(pts[i][3],pts[i+1][3],k*k*(3-2*k))),a=u*TAU;return [p.x+s.x*Math.cos(a)*r*fx+q.x*Math.sin(a)*r,p.y+s.y*Math.cos(a)*r*fx+q.y*Math.sin(a)*r,p.z+s.z*Math.cos(a)*r*fx+q.z*Math.sin(a)*r]},true)}
/* 머리: 턱이 갸름한 얼굴 */
const HR=.375,head=(a,e,k=1,jaw=.26)=>{const y=Math.sin(e),c=Math.cos(e),d=Math.max(0,-y);return [Math.sin(a)*c*HR*(1-jaw*d**1.2)*k,y*HR*(y<0?.94:1.03)*k,Math.cos(a)*c*HR*(.96+.05*d)*k]};
// 얼굴에는 그림자가 갈라지지 않도록 법선을 앞쪽으로 모은다(game.js 의 M 이 soft 를 읽는다)
const skull=jaw=>{const g=grid(18,28,(u,v)=>head(u*TAU,PI/2-v*PI,1,jaw),true);g.userData.soft=true;return g};
// 머리카락 덮개. line(각도) => 끝나는 높이(위도)
const hair=(line,k=1.09,ridge=.014)=>grid(12,56,(u,v)=>{const a=u*TAU,e=lerp(PI/2,line(Math.atan2(Math.sin(a),Math.cos(a))),v);return head(a,e,k+ridge*Math.cos(a*17)*v-.035*Math.max(0,v-.85)/.15,.1)},true);
const lock=(a,r,...p)=>[tube(p.map(([da,e,k],i)=>[...head(a+da,e,k,.1),r*(i===0?.7:i===p.length-1?.04:1)]),7,9,1.5),a];
/* 얼굴 그림 */
const F=512;function face(o,mood){o={...o,ex:o.ex+7,ew:o.ew*1.3,eh:o.eh*1.36,iris:o.iris*1.34,mw:o.mw*1.15}; // 멀리서도 표정이 읽히게 눈을 키운다
  const c=document.createElement('canvas');c.width=c.height=F;const g=c.getContext('2d');g.lineCap='round';g.lineJoin='round';
  const stroke=(pts,w0,w1,col)=>{g.fillStyle=col;g.beginPath();const L=[],R=[];for(let i=0;i<=20;i++){const t=i/20,q=(a,b,c)=>(1-t)*(1-t)*a+2*t*(1-t)*b+t*t*c,x=q(pts[0][0],pts[1][0],pts[2][0]),y=q(pts[0][1],pts[1][1],pts[2][1]),dx=2*(1-t)*(pts[1][0]-pts[0][0])+2*t*(pts[2][0]-pts[1][0]),dy=2*(1-t)*(pts[1][1]-pts[0][1])+2*t*(pts[2][1]-pts[1][1]),l=Math.hypot(dx,dy)||1,w=lerp(w0,w1,t)*Math.sin(PI*(.12+.8*t))/2;L.push([x-dy/l*w,y+dx/l*w]);R.unshift([x+dy/l*w,y-dx/l*w])}for(const p of L.concat(R))g.lineTo(...p);g.fill()};
  const shout=mood==='shout',hurt=mood==='hurt',shut=mood==='blink'||mood==='smile'||hurt;
  for(const s of [-1,1]){g.save();g.translate(256,0);g.scale(s,1);const x=o.ex,y=o.ey,w=o.ew,h=o.eh*(shout?.82:1);
    const bl=g.createRadialGradient(x+22,y+62,2,x+22,y+62,40);bl.addColorStop(0,o.blush);bl.addColorStop(1,'#ff7a5c00');g.fillStyle=bl;g.fillRect(x-30,y+15,110,95);
    if(o.shadow){g.fillStyle=o.shadow;g.beginPath();g.ellipse(x+w*.55,y-h*.35,w*.62,h*.5,-.35,0,TAU);g.fill()}
    if(shut){const up=mood==='smile'?-1:1;stroke([[x-w,y+6*up+(hurt?-14:0)],[x,y+(hurt?10:24*up)],[x+w+6,y+(hurt?-16:2*up)]],11,15,o.lash);if(o.long)for(const q of [.55,.85])stroke([[x+w*q,y+(up>0?10:-6)],[x+w*q+10,y+(up>0?18:-8)],[x+w*q+18,y+(up>0?18:-16)]],6,3,o.lash)}
    else{const eye=()=>{g.beginPath();g.moveTo(x-w,y+h*.12);g.bezierCurveTo(x-w*.7,y-h*1.05,x+w*.55,y-h*1.15,x+w,y-h*o.tilt);g.bezierCurveTo(x+w*.8,y+h*.85,x-w*.45,y+h*1.12,x-w,y+h*.12);g.closePath()};
      eye();g.fillStyle='#fffaf0';g.fill();g.save();eye();g.clip();const ix=x-2,ir=o.iris*(shout?.86:1);let q=g.createLinearGradient(0,y-ir,0,y+ir);q.addColorStop(0,o.c1);q.addColorStop(1,o.c2);g.fillStyle=o.lash;g.beginPath();g.ellipse(ix,y,ir*.88,ir*1.06,0,0,TAU);g.fill();g.fillStyle=q;g.beginPath();g.ellipse(ix,y+1,ir*.78,ir*.96,0,0,TAU);g.fill();
      g.fillStyle='#150f14';g.beginPath();g.ellipse(ix,y,ir*.38,ir*.5,0,0,TAU);g.fill();g.fillStyle='#ffffff55';g.beginPath();g.ellipse(ix,y+ir*.62,ir*.5,ir*.24,0,0,TAU);g.fill();g.fillStyle='#4a2b3055';g.fillRect(x-w,y-h*1.2,w*2.2,h*.55);g.restore();
      g.fillStyle='#fff';g.beginPath();g.ellipse(ix-ir*.3*s,y-ir*.36,ir*.25,ir*.3,0,0,TAU);g.fill();g.beginPath();g.arc(ix+ir*.34*s,y+ir*.38,ir*.12,0,TAU);g.fill();
      stroke([[x-w-3,y+h*.14],[x-w*.05,y-h*1.45],[x+w+9,y-h*o.tilt-3]],9,21,o.lash);if(o.long)for(const k of [0,1])stroke([[x+w*(.72+k*.2),y-h*(.62-k*.25)],[x+w+4+k*4,y-h*.75+k*8],[x+w+17+k*4,y-h*.98+k*14]],9,3,o.lash);
      g.globalAlpha=.55;stroke([[x-w*.3,y+h*.92],[x+w*.4,y+h*.98],[x+w*.85,y+h*.38]],3,4,o.lash);stroke([[x-w*.7,y-h*1.06],[x,y-h*1.62],[x+w*.85,y-h*(1+o.tilt*.6)]],3,3,'#8a4a35');g.globalAlpha=1}
    const by=y-h-o.by,an=shout?16:hurt?-14:mood==='smile'?-5:o.an;stroke([[x-w*.95,by+an],[x+w*.1,by-12],[x+w*1.12,by+4-an*.4]],o.bw*.8,o.bw*1.1,o.brow);g.restore()}
  g.globalAlpha=.7;stroke([[250,o.ey+44],[262,o.ey+54],[268,o.ey+50]],5,4,'#b8674c');g.globalAlpha=1;const my=o.my;
  if(shout){g.fillStyle='#7a1f22';g.beginPath();g.moveTo(256-27,my-8);g.quadraticCurveTo(256,my-15,256+27,my-8);g.quadraticCurveTo(256+17,my+28,256,my+29);g.quadraticCurveTo(256-17,my+28,256-27,my-8);g.fill();g.save();g.clip();g.fillStyle='#fff';g.fillRect(222,my-16,68,11);g.fillStyle='#e2705f';g.beginPath();g.ellipse(256,my+26,18,12,0,0,TAU);g.fill();g.restore()}
  else if(hurt){stroke([[238,my+8],[256,my-9],[275,my+8]],7,7,'#7a2a26')}else if(mood==='smile'){g.fillStyle='#8a2a2a';g.beginPath();g.moveTo(230,my-5);g.quadraticCurveTo(256,my+3,282,my-5);g.quadraticCurveTo(256,my+31,230,my-5);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(236,my-3);g.quadraticCurveTo(256,my+4,276,my-3);g.quadraticCurveTo(256,my+9,236,my-3);g.fill()}
  else{stroke([[256-o.mw,my-o.sm],[256,my+o.sm+3],[256+o.mw,my-o.sm-(o.smirk||0)]],7,7,o.lip);if(o.lips){g.fillStyle=o.lip;g.beginPath();g.ellipse(256,my+5,11,5.5,0,0,TAU);g.fill()}}
  o.extra?.(g);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const FW=.335;function faceMesh(o,jaw){const g=grid(16,20,(u,v)=>head((u-.5)*2.5,lerp(.62,-1.12,v),1.012,jaw)),p=g.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push(p.getX(i)/FW/2+.5,p.getY(i)/FW/2+.55);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const maps={};for(const m of ['calm','blink','shout','hurt','smile'])maps[m]=face(o,m);{const n=g.attributes.normal,q=V();for(let i=0;i<n.count;i++){q.set(n.getX(i)*.3,n.getY(i)*.3+.28,n.getZ(i)*.3+.8).normalize();n.setXYZ(i,q.x,q.y,q.z)}}const me=new T.Mesh(g,new T.MeshToonMaterial({map:maps.calm,gradientMap:grad,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));me.maps=maps;me.renderOrder=1;return me}
/* 공통 부품 */
const ears=(sk,y=-.03)=>[-1,1].map(s=>[ball,sk[1],[s*.365,y,-.02],[0,s*.4,0],[.045,.085,.06]]);
const hand=(sk,s)=>[[ball,sk[1],[0,-.4,.01],[0,0,0],[.07,.085,.062]],...[-1,0,1].map(k=>[tube([[k*.036,-.44,.01,.028],[k*.04,-.5,.025,.027],[k*.034,-.535,.05,.018]],6,5),sk[1]]),[tube([[-s*.055,-.39,.03,.028],[-s*.075,-.44,.06,.024],[-s*.055,-.475,.075,.014]],6,5),sk[1]]];
const shoe=(c,sole,trim)=>[[tube([[0,-.37,-.1,.03],[0,-.375,-.05,.095],[0,-.388,.07,.093],[0,-.392,.15,.075],[0,-.375,.215,.045],[0,-.335,.25,.003]],12,12,1),c],[box,sole,[0,-.445,.045],[0,0,0],[.17,.035,.31]],[tor,trim,[0,-.31,-.015],[PI/2,0,0],[.088,.095,.2],true]];
const flowerAt=(p,s,c,c2='#ffd15c')=>[...Array.from({length:5},(_,i)=>{const a=i/5*TAU;return [ball,c,[p[0]+Math.cos(a)*.055*s,p[1]+Math.sin(a)*.055*s,p[2]],[0,0,0],[.042*s,.042*s,.022*s]]}),[ball,c2,[p[0],p[1],p[2]+.015*s],[0,0,0],.026*s,true]];
// 가슴에서 여미는 깃과 하얀 동정, 고름
const lapel=(R,top,bot,c,w=.085,trim='#fffaf0')=>[[strap(R,t=>[lerp(-.62,.2,t),lerp(top,bot,t**.9)],w),c,,,,true],[strap(R,t=>[lerp(.62,-.05,t),lerp(top,bot+.06,t**.9)],w,1.045),c,,,,true],[strap(R,t=>[lerp(-.5,.02,t),lerp(top+.01,lerp(top,bot,.62),t**.9)],w*.42,1.055),trim,,,,true],[strap(R,t=>[lerp(.5,.02,t),lerp(top+.01,lerp(top,bot,.62),t**.9)],w*.42,1.06),trim,,,,true]];
const ringBand=(R,y,w,c,k=1.04)=>[strap(R,t=>[t*TAU*1.001,y],w,k,40),c,,,,true];
const goreum=(p,c,s=1)=>[[tube([[p[0],p[1],p[2],.022],[p[0]-.02,p[1]-.14*s,p[2]+.045,.032],[p[0]-.05,p[1]-.34*s,p[2]+.04,.03]],6,8,1.4),c],[tube([[p[0],p[1],p[2],.022],[p[0]+.06,p[1]-.1*s,p[2]+.045,.03],[p[0]+.07,p[1]-.25*s,p[2]+.04,.028]],6,8,1.4),c],[tube([[p[0],p[1],p[2]+.015,.02],[p[0]+.08,p[1]+.045,p[2]+.02,.03],[p[0]+.13,p[1]-.005,p[2]-.005,.016]],6,7,1.3),c]];
const RD='#d8412f',GOLD='#efb23e',CREAM='#fff3dc',INK='#1c2329';

/* ── 두리: 풍물패의 상쇠 같은 북재비. 삼색 띠, 북 장갑 ── */
const TD=[[-.12,.3,.25],[.08,.34,.27],[.3,.39,.29,.01],[.52,.46,.32,.02],[.68,.41,.26],[.8,.17,.16],[.86,.14,.14]];
const duri={jaw:.14,neck:1.16,sx:.47,sy:.65,lx:.2,
 face:{ex:78,ey:262,ew:36,eh:25,tilt:.3,iris:25,c1:'#4a1d14',c2:'#d9732e',lash:'#1b1416',brow:'#1c1517',bw:25,by:13,an:9,my:352,mw:23,sm:2,smirk:9,lip:'#7a3327',blush:'#ff7a5c38',extra:g=>{g.strokeStyle='#fff3dc';g.lineWidth=15;g.beginPath();g.moveTo(232,304);g.lineTo(281,300);g.stroke();g.strokeStyle='#d2bf9d';g.lineWidth=2;for(const x of [246,268]){g.beginPath();g.moveTo(x,295);g.lineTo(x,310);g.stroke()}}},
 torso:[[loft(TD),['#a82a20','#e24c35']],[tube([[0,.74,0,.15],[0,.95,.01,.135]],14,4),SKIN],...lapel(TD,.8,.4,'#7d1f1b',.1),
  // 삼색 띠
  [strap(TD,t=>[lerp(-.55,1.15,t),lerp(.72,.06,t)],.12,1.055),'#2f62b5'],[strap(TD,t=>[lerp(.55,-1.15,t),lerp(.72,.06,t)],.12,1.075),GOLD],[strap(TD,t=>[PI+lerp(.55,-1.15,t),lerp(.72,.06,t)],.12,1.055),'#2f62b5'],[strap(TD,t=>[PI+lerp(-.55,1.15,t),lerp(.72,.06,t)],.12,1.075),GOLD],
  ringBand(TD,.07,.15,CREAM,1.09),ringBand(TD,.07,.045,RD,1.11),[cyl,GOLD,[0,.07,.31],[PI/2,0,0],[.085,.05,.085]],[tor,'#8c2a1f',[0,.07,.337],[0,0,0],[.05,.05,.12],true],...flowerAt([-.27,.5,.27],1.15,CREAM),...goreum([.3,.05,.22],RD,.9)],
 skirt:[[loft([[-.36,.42,.36],[-.16,.35,.3],[.06,.33,.26]],36,8,.045,12),['#7d1f1b','#c93a2a']],ringBand([[-.36,.42,.36],[-.16,.35,.3],[.06,.33,.26]],-.315,.035,GOLD,1.05)],
 head:[[skull(.14),SKIN],...ears(SKIN),[hair(a=>Math.abs(a)<.95?.5+.08*Math.cos(a*3):lerp(.28,-.85,cl((Math.abs(a)-.95)/1.2))),['#17161b','#3a333d']],
  ...[-.72,-.42,-.12,.2,.5,.78].map((a,i)=>[lock(a,.075,[0,.42,1.06],[.03,.85,1.2],[.1*(i%2?1:-1),1.22,1.32],[0,1.5,1.36])[0],['#1d1b21','#4a414c']]),...[-1,1].flatMap(s=>[[lock(s*1.25,.05,[0,.25,1.06],[0,-.1,1.1],[-s*.08,-.55,1.07])[0],'#211e24'],[lock(s*1.7,.07,[0,.5,1.08],[s*.08,.3,1.24],[s*.12,.35,1.4])[0],['#1d1b21','#4a414c']]]),
  [ball,['#1d1b21','#4a414c'],[0,.53,-.05],[0,0,0],[.13,.14,.13]],[tube([[0,.6,-.05,.06],[.03,.7,-.07,.075],[.1,.75,-.13,.01]],8,8),['#1d1b21','#4a414c']],[tor,RD,[0,.43,-.05],[PI/2,0,0],[.105,.105,.3]],
  // 이마띠와 수염
  [grid(1,44,(u,v)=>{const a=u*TAU;return head(a,lerp(.5,.31,v)-.1*(1-Math.cos(a))/2,1.125,.1)},true),RD],[grid(1,44,(u,v)=>{const a=u*TAU;return head(a,lerp(.43,.39,v)-.1*(1-Math.cos(a))/2,1.135,.1)},true),GOLD,,,,true],
  ...[-.3,-.1,.1,.3].map((a,i)=>[lock(a,.048,[0,-.92,.97],[0,-1.08,1.07],[-a*.5,-1.16,1.25+.05*(i%3)])[0],['#17161b','#3a333d']]),[ball,RD,[-.02,.36,-.42],[0,0,0],[.07,.05,.05]]],
 armU:[[tube([[0,.04,0,.13],[0,-.04,0,.175],[0,-.18,0,.165],[0,-.27,0,.15]],14,8),['#a82a20','#e24c35']],[tor,GOLD,[0,-.265,0],[PI/2,0,0],[.15,.15,.2],true],[tube([[0,-.22,0,.12],[0,-.34,0,.105]],12,4),SKIN]],
 armF:s=>[[tube([[0,.03,0,.1],[0,-.1,0,.125],[0,-.24,0,.095]],12,8),SKIN],...[0,1,2].map(k=>[tor,CREAM,[0,-.13-k*.045,0],[PI/2+.12*(k-1),0,0],[.115-k*.006,.115-k*.006,.26],true]),
  // 작은 북처럼 생긴 장갑
  [new T.LatheGeometry([[.001,-.25],[.245,-.25],[.285,-.2],[.32,0],[.285,.2],[.245,.25],[.001,.25]].map(p=>new T.Vector2(...p)),26),'#a5321f',[0,-.42,.06],[PI/2,0,0]],...[-1,1].flatMap(k=>[[cyl,'#fbecd0',[0,-.42,.06+k*.255],[PI/2,0,0],[.25,.03,.25]],[tor,GOLD,[0,-.42,.06+k*.225],[0,0,0],[.268,.268,.3]],...Array.from({length:10},(_,i)=>[ball,GOLD,[Math.sin(i/10*TAU)*.285,-.42+Math.cos(i/10*TAU)*.285,.06+k*.185],[0,0,0],.022,true])]),
  ...[[RD,0],['#2f62b5',1],[GOLD,2]].map(([c,i])=>[ball,c,[Math.sin(i/3*TAU)*.062,-.42+Math.cos(i/3*TAU)*.062,.33],[0,0,-i/3*TAU],[.062,.085,.012],true]),...Array.from({length:8},(_,i)=>{const a=(i+.5)/8*TAU;return [box,CREAM,[Math.sin(a)*.312,-.42+Math.cos(a)*.312,.06],[0,i%2?.5:-.5,-a],[.016,.016,.27],true]})],
 legT:[[tube([[0,.06,0,.16],[0,-.1,0,.215],[0,-.28,0,.2],[0,-.4,0,.17]],14,9),['#1d2d38','#34505f']]],
 legS:[[tube([[0,.05,0,.17],[0,-.1,0,.205],[0,-.22,0,.17],[0,-.29,0,.1]],14,9),['#1d2d38','#34505f']],[tor,RD,[0,-.275,0],[PI/2,0,0],[.105,.105,.3]],...shoe('#efe2c8',INK,'#8c2a1f')]};

/* ── 가야: 가야금을 멘 검무꾼. 짧은 저고리, 주름치마, 긴 댕기머리 ── */
const TG=[[-.1,.2,.17],[.1,.185,.155],[.3,.225,.185,.015],[.46,.265,.205,.025],[.62,.25,.165],[.73,.11,.105],[.84,.085,.085]],SG=[[-.6,.6,.56],[-.35,.47,.43],[-.05,.32,.28],[.2,.225,.195],[.34,.245,.21,.02]];
const gaya={jaw:.34,neck:1.12,sx:.265,sy:.6,lx:.12,
 face:{ex:80,ey:272,ew:39,eh:33,tilt:.5,iris:33,c1:'#0f4a4e',c2:'#5fd0b4',lash:'#2a1620',brow:'#3b2530',bw:12,by:17,an:3,my:361,mw:15,sm:2,lip:'#c23a3c',lips:true,long:true,shadow:'#e2574640',blush:'#ff6f7a50',extra:g=>{g.fillStyle='#d8412f';for(let i=0;i<4;i++){g.save();g.translate(256,186);g.rotate(i*PI/2);g.beginPath();g.ellipse(0,-9,4.5,8,0,0,TAU);g.fill();g.restore()}}},
 torso:[[loft(TG),['#e9d3bd','#fff6e6']],[tube([[0,.68,0,.085],[0,.88,.01,.08]],14,4),SKIN2],...lapel(TG,.74,.32,'#c93a4a',.062),ringBand(TG,.31,.05,'#c93a4a',1.05),...goreum([.05,.36,.225],'#d8412f',1.15),
  // 등에 멘 가야금
  [tube([[.5,1.12,-.3,.02],[.46,1.06,-.3,.15],[0,.38,-.31,.17],[-.44,-.28,-.31,.15],[-.48,-.34,-.31,.02]],14,18,.36),['#5b2f1c','#a8683a']],...Array.from({length:6},(_,i)=>[tube([[.42+(i-2.5)*.032,1.0-(i-2.5)*.022,-.375,.005],[-.4+(i-2.5)*.032,-.22-(i-2.5)*.022,-.385,.005]],4,2),'#fff0c8',,,,true]),...Array.from({length:6},(_,i)=>[cone,CREAM,[.2-i*.07+(i%2?.04:-.04),.68-i*.105,-.385],[-PI/2,0,0],[.022,.045,.022],true]),[strap(TG,t=>[lerp(-.7,1.3,t),lerp(.66,.2,t)],.04,1.07),'#7a4326',,,,true],
  // 노리개
  [ball,GOLD,[-.12,.3,.215],[0,0,0],.026,true],[ball,'#4fb79b',[-.125,.23,.235],[0,0,0],[.042,.05,.02]],[tube([[-.125,.18,.24,.012],[-.13,.1,.262,.03],[-.13,-.06,.31,.022]],7,6),RD]],
 skirt:[[loft(SG,72,14,.075,18),['#14545c','#3fae9e']],ringBand(SG,-.5,.022,GOLD,1.1),ringBand(SG,-.545,.05,'#e88f8a',1.1),...Array.from({length:9},(_,i)=>{const a=i/9*TAU,p=on(SG,a,-.36,1.09);return [ball,i%2?'#ffd9cf':'#f7b3a6',p,[0,a,0],[.05,.05,.014],true]}),...Array.from({length:9},(_,i)=>{const a=(i+.35)/9*TAU,p=on(SG,a,-.31,1.09);return [ball,'#cfeadb',p,[0,a,.7],[.035,.014,.012],true]}),ringBand(SG,.26,.07,'#fff6e6',1.05)],
 head:[[skull(.34),SKIN2],...ears(SKIN2,-.05).map(e=>e),[hair(a=>Math.abs(a)<.75?.62-.16*Math.abs(a):lerp(.45,-.9,cl((Math.abs(a)-.75)/1.15)),1.085),['#1f1420','#4b3044']],
  ...[-1,1].flatMap(s=>[[lock(s*.12,.075,[0,1.25,1.08],[s*.28,.78,1.17],[s*.68,.3,1.16],[s*.86,-.12,1.1])[0],['#2a1a29','#5d3c54']],[lock(s*.3,.05,[0,1.1,1.09],[s*.2,.62,1.16],[s*.2,.28,1.13])[0],['#2a1a29','#5d3c54']],[lock(s*1.12,.05,[0,.3,1.1],[s*.03,-.35,1.15],[-s*.12,-1.0,1.24],[-s*.2,-1.18,1.5])[0],['#2a1a29','#5d3c54']],[ball,'#4fb79b',[s*.375,-.19,0],[0,0,0],.026]]),
  // 쪽과 비녀, 꽃
  [ball,['#2a1a29','#5d3c54'],[0,.3,-.33],[.5,0,0],[.2,.15,.15]],[tor,'#5d3c54',[0,.3,-.4],[.25,0,0],[.1,.08,.5]],[cyl,GOLD,[0,.33,-.36],[0,0,PI/2-.12],[.018,.64,.018]],[ball,RD,[.33,.37,-.36],[0,0,0],.045],[ball,GOLD,[-.33,.29,-.36],[0,0,0],.032],...flowerAt([.31,.22,.17],1.5,'#ef6a62').map(p=>p),...flowerAt([.36,.1,.12],.9,'#ffd3c7')],
 armU:[[tube([[0,.03,0,.075],[0,-.05,0,.105],[0,-.2,0,.1],[0,-.32,0,.105]],12,8),['#ecd9c2','#fff6e6']],[tor,'#c93a4a',[0,-.1,0],[PI/2,0,0],[.106,.106,.18],true]],
 // 배래가 둥근 소매
 armF:s=>[[tube([[0,.04,0,.1],[0,-.08,-.015,.135],[0,-.21,-.03,.165],[0,-.33,-.01,.12]],16,10,.8),['#e6cdb2','#fff6e6']],[ball,'#8d6a58',[0,-.318,-.01],[0,0,0],[.094,.012,.115],true],[tor,'#c93a4a',[0,-.325,-.01],[PI/2,0,0],[.1,.122,.3]],...hand(SKIN2,s),...(s<0?[[tor,'#c9fff2',[0,-.46,.06],[0,0,0],[.05,.05,.2],true]]:[])],
 legT:[[tube([[0,.05,0,.11],[0,-.18,0,.12],[0,-.4,0,.09]],12,7),['#e6d5c2','#fff6e6']]],legS:[[tube([[0,.04,0,.09],[0,-.12,0,.1],[0,-.29,0,.066]],12,7),['#e6d5c2','#fff6e6']],[tor,GOLD,[0,-.27,0],[PI/2,0,0],[.07,.07,.25],true],...shoe('#d8412f','#fff3dc',GOLD)]};

/* ── 소슬: 바람을 부리는 떠돌이. 넓은 갓, 도포, 대금 ── */
const TS=[[-.1,.21,.18],[.1,.2,.17],[.32,.255,.2,.01],[.5,.295,.215,.015],[.64,.27,.175],[.75,.115,.11],[.86,.09,.09]],SS=[[-.52,.47,.42],[-.25,.36,.31],[.02,.24,.205],[.16,.215,.185]];
const HATT=[0,.2,-.035],tilt=-.13;
const soseul={jaw:.27,neck:1.13,sx:.3,sy:.61,lx:.135,
 face:{ex:80,ey:270,ew:37,eh:36,tilt:.1,iris:32,c1:'#7a3510',c2:'#ffc04a',lash:'#3a1f16',brow:'#6d3a1f',bw:14,by:15,an:-3,my:356,mw:21,sm:7,lip:'#96402f',blush:'#ff8a5c55',extra:g=>{g.fillStyle='#b5633d99';for(const s of [-1,1])for(const [x,y] of [[52,322],[68,331],[84,321],[99,330]]){g.beginPath();g.arc(256+s*x,y,3.1,0,TAU);g.fill()}}},
 torso:[[loft(TS),['#eadfc6','#fffaf0']],[tube([[0,.7,0,.09],[0,.9,.01,.085]],14,4),SKIN3],...lapel(TS,.76,.22,'#6d4a86',.075),ringBand(TS,.1,.085,'#6d4a86',1.09),ringBand(TS,.1,.022,GOLD,1.11),...goreum([-.05,.12,.215],'#8a62a8',1.25),
  // 목도리와 어깨 덧옷
  [tube(Array.from({length:9},(_,i)=>{const a=i/8*TAU;return [Math.sin(a)*.17,.76+Math.cos(a)*-.025,Math.cos(a)*.16+.01,.06]}),9,26),['#5a3a72','#9a70b8']],[loft([[.44,.36,.28],[.58,.325,.24],[.72,.16,.15]],32,6,.03,10),['#d9942a','#f6c659']],ringBand([[.44,.36,.28],[.58,.325,.24],[.72,.16,.15]],.455,.025,'#6d4a86',1.03),
  [tube([[.2,.02,.12,.07],[.25,-.1,.13,.085],[.24,-.18,.13,.03]],10,8),['#a5321f','#d8412f']],[tor,GOLD,[.21,.0,.12],[PI/2,0,0],[.055,.055,.25],true]],
 skirt:[[loft(SS,56,12,.05,14),['#d9942a','#f9d27a']],ringBand(SS,-.47,.05,'#6d4a86',1.07),ringBand(SS,-.42,.014,'#fff3dc',1.07),...Array.from({length:7},(_,i)=>{const a=i/7*TAU,p=on(SS,a,-.3,1.06);return [[box,'#fffaf0',p,[0,a,.5],[.1,.018,.01],true],[box,'#fffaf0',on(SS,a+.16,-.285,1.06),[0,a,-.45],[.1,.018,.01],true]]}).flat()],
 head:[[skull(.27),SKIN3],...ears(SKIN3),[hair(a=>Math.abs(a)<.9?.45:lerp(.35,-.62,cl((Math.abs(a)-.9)/.9)),1.09),['#6b331a','#b8683a']],
  ...[-.62,-.36,-.1,.18,.46,.72].map((a,i)=>[lock(a,.062,[0,.85,1.08],[.04,.5,1.19],[(i%2?.14:-.1),.12+.07*(i%3),1.15])[0],['#a55a30','#7a3d20']]),...[-1,1].flatMap(s=>[0,1,2].map(k=>[lock(s*(1.15+k*.42),.062,[0,.3,1.09],[s*.05,-.3,1.17],[s*(k?.12:-.05),-.72-.08*k,1.3])[0],['#a55a30','#7a3d20']])),...[-.5,0,.5].map(a=>[lock(PI+a,.075,[0,.2,1.1],[0,-.45,1.16],[a*.2,-.86,1.36])[0],['#a55a30','#7a3d20']]),
  // 갓: 살이 비치는 넓은 양태와 대우, 구슬 끈, 깃털
  [new T.LatheGeometry([[.96,-.075],[.99,-.06],[.97,-.045],[.62,.035],[.33,.075],[.33,.055],[.62,.01],[.96,-.075]].map(p=>new T.Vector2(...p)),48),['#b9822a','#f3cb6a'],HATT,[tilt,0,0]],...[[.5,.052],[.68,.026],[.84,-.012]].map(([q,y])=>[tor,'#a9771f',[0,HATT[1]+y*Math.cos(tilt),HATT[2]+y*Math.sin(tilt)],[PI/2+tilt,0,0],[q,q,.07],true]),
  [new T.LatheGeometry([[.345,.05],[.315,.2],[.285,.36],[.26,.385],[.001,.395]].map(p=>new T.Vector2(...p)),32),['#c9922f','#f8d680'],HATT,[tilt,0,0]],[new T.CylinderGeometry(.332,.35,.085,32,1,true),'#6d4a86',[0,.31,-.05],[tilt,0,0]],[tor,GOLD,[0,.355,-.055],[PI/2+tilt,0,0],[.33,.33,.1],true],
  [tube([[.3,.33,.02,.018],[.42,.52,-.06,.05],[.46,.74,-.2,.045],[.4,.88,-.36,.006]],7,12,.35),['#fff','#d6e8e4']],[tube([[.3,.31,.05,.014],[.44,.43,.02,.036],[.55,.56,-.06,.004]],7,9,.35),['#d8412f','#ff8a5c']],
  ...[-1,1].flatMap(s=>Array.from({length:7},(_,i)=>{const t=i/6;return [ball,i%3===1?'#4fb79b':i%3===2?RD:'#fff3dc',[s*lerp(.39,.05,t**1.6),lerp(.08,-.47,t),lerp(.06,.23,t)],[0,0,0],i%3===1?.03:.02]}))],
 armU:[[tube([[0,.03,0,.08],[0,-.05,0,.115],[0,-.2,0,.115],[0,-.32,0,.12]],12,8),['#eadfc6','#fffaf0']]],
 armF:s=>[[tube([[0,.04,0,.115],[0,-.08,-.012,.15],[0,-.2,-.025,.19],[0,-.32,-.012,.155]],16,10,.72),['#dccfb2','#fffaf0']],[ball,'#6b5564',[0,-.312,-.012],[0,0,0],[.108,.012,.15],true],[tor,'#6d4a86',[0,-.318,-.012],[PI/2,0,0],[.115,.158,.3]],...hand(SKIN3,s),...(s<0?[[tube([[0,-.46,-.42,.036],[0,-.46,.86,.036]],10,3),['#54813a','#8fbf5a']],...[-.3,-.05,.22,.5,.74].map(z=>[tor,'#d9e6a0',[0,-.46,z],[0,0,0],[.037,.037,.16],true]),...[.3,.38,.46,.58,.66].map(z=>[ball,INK,[0,-.426,z],[0,0,0],[.014,.008,.014],true]),[tor,RD,[0,-.46,.8],[0,0,0],[.042,.042,.35],true],[tube([[0,-.49,.8,.01],[.01,-.58,.81,.028],[0,-.72,.8,.02]],7,6),RD]]:[])],
 legT:[[tube([[0,.05,0,.12],[0,-.16,0,.145],[0,-.4,0,.115]],12,7),['#46305c','#7a559a']]],legS:[[tube([[0,.04,0,.115],[0,-.12,0,.135],[0,-.24,0,.1],[0,-.29,0,.07]],12,8),['#46305c','#7a559a']],[tor,GOLD,[0,-.268,0],[PI/2,0,0],[.078,.078,.28],true],...shoe(INK,'#fff3dc','#6d4a86')]};

/* 관절을 이어 붙인다 */
function rig(a){const g=new T.Group(),b=new T.Group(),mat=toon(.42),add=(parts,x,y,to)=>{const o=solid(M(parts),mat,HULL);o.position.set(x,y,0);to.add(o);return o};b.position.y=.84;g.add(b);const r={g,b,mat,torso:add(a.torso,0,0,b),skirt:add(a.skirt,0,0,b),head:add(a.head,0,a.neck,b)};
  r.face=faceMesh(a.face,a.jaw);r.head.add(r.face);for(const [n,s] of [['L',1],['R',-1]]){const A=r['a'+n]=add(a.armU,s*a.sx,a.sy,b);A.f=add(a.armF(s),0,-.31,A);const L=r['l'+n]=add(a.legT,s*a.lx,.84,g);L.k=add(a.legS,0,-.385,L)}scene.add(g);return r}
/* 가야의 땋은 머리: 점 사슬을 따라 마디를 놓는다 */
function braid(anchor,Ribbon){const chain=new Ribbon(scene,anchor,[0,.16,-.42],'#2a1a29',1.0,.01),geo=M([[ball,['#2a1a29','#6b4660'],[-.032,0,0],[0,0,.5],[.062,.085,.058]],[ball,['#2a1a29','#6b4660'],[.032,-.02,.004],[0,0,-.5],[.062,.085,.058]]]),m=toon(.5),a=new T.InstancedMesh(geo,m,15),o=new T.InstancedMesh(geo,HULL,15),D=new T.Object3D(),tail=new T.Object3D();a.castShadow=true;for(const q of [a,o]){q.frustumCulled=false;scene.add(q)}scene.add(tail);
  const ends=[new Ribbon(scene,tail,[0,0,0],'#d8412f',.5,.15),new Ribbon(scene,tail,[0,0,0],'#ff8a70',.4,.1)];return {update(t,dt,v,ry){chain.update(t,dt,v,ry);chain.m.visible=false;a.visible=o.visible=v;if(v)for(let i=0;i<15;i++){const u=i/14*7,k=Math.min(6,Math.floor(u)),p=chain.pt[k],q=chain.pt[k+1],d=V().subVectors(p,q).normalize();D.position.lerpVectors(p,q,u-k);D.quaternion.setFromUnitVectors(V(0,1,0),d);D.rotateY(ry);D.scale.setScalar(1.12-.4*i/14);D.updateMatrix();a.setMatrixAt(i,D.matrix);o.setMatrixAt(i,D.matrix)}a.instanceMatrix.needsUpdate=o.instanceMatrix.needsUpdate=true;tail.position.copy(chain.pt[7]);tail.updateMatrixWorld();ends.forEach(e=>e.update(t,dt,v,ry))}}}
function make(i,Ribbon){const r=rig([duri,gaya,soseul][i]),R1=(p,at,c,l,w)=>new Ribbon(scene,p,at,c,l,w);
  const rib=i===0?[R1(r.head,[-.05,.36,-.44],RD,1.15,.11),R1(r.head,[.03,.36,-.44],GOLD,1.0,.09),R1(r.torso,[-.2,.05,-.29],'#2f62b5',1.0,.13),R1(r.torso,[.2,.05,-.29],GOLD,1.0,.13)]:i===1?[braid(r.head,Ribbon),R1(r.torso,[-.16,.3,-.2],'#f3b9a8',1.25,.12),R1(r.torso,[.16,.3,-.2],'#8fe0cf',1.4,.12)]:[R1(r.torso,[-.1,.76,-.2],'#8a62a8',1.45,.17),R1(r.torso,[.08,.76,-.2],'#a985c4',1.2,.14),R1(r.torso,[-.05,.1,-.2],GOLD,.8,.07)];return {r,rib}}
/* 자세: 달리기, 숨쉬기, 공격. mood 는 표정 */
function pose(h,i,t,run,atk,n,dash,mood){const r=h.r,w=t*13,s=Math.sin(w)*run,c=Math.cos(w),br=Math.sin(t*2.6),side=n%2,k=atk>0?(atk<.22?atk/.22:1-((atk-.22)/.78)**1.6):0,idle=1-run;
  r.b.position.y=.84+Math.abs(c)*.085*run+br*.012*idle-.02;r.b.rotation.set(.2*run+(dash?.5:0),-s*.12,0);r.torso.scale.set(1+br*.008,1+br*.012,1+br*.016);r.head.rotation.set(-.14*run-(dash?.3:0)+br*.02,s*.08+Math.sin(t*.7+i)*.09*idle,Math.sin(t*.9+i*2)*.035*idle);
  r.lL.rotation.set(s*.95-.04*idle,0,.05);r.lR.rotation.set(-s*.95+.05*idle,0,-.05);r.lL.k.rotation.x=(.12+Math.max(0,-c)*1.35)*run+.06*idle;r.lR.k.rotation.x=(.12+Math.max(0,c)*1.35)*run+.03*idle;if(dash){r.lL.rotation.x=-.9;r.lR.rotation.x=.8;r.lL.k.rotation.x=1.1;r.lR.k.rotation.x=.5}
  r.skirt.rotation.set(.1*run+Math.abs(c)*.05*run+(dash?.3:0),0,-s*.1+Math.sin(t*1.7)*.012);if(i===1){r.lL.rotation.x*=.55;r.lR.rotation.x*=.55;r.lL.k.rotation.x*=.75;r.lR.k.rotation.x*=.75}const [a,b]=[r.aL,r.aR];a.rotation.set(-s*.85+.04,0,.13+br*.02);b.rotation.set(s*.85+.04,0,-.13-br*.02);a.f.rotation.set(-.28-run*1.05,0,-.06);b.f.rotation.set(-.28-run*1.05,0,.06);if(dash){a.rotation.x=b.rotation.x=.9;a.f.rotation.x=b.f.rotation.x=-.3}
  if(i===0){a.rotation.x-=.22;b.rotation.x-=.22;a.rotation.z+=.1;b.rotation.z-=.1;a.f.rotation.x-=.5*idle;b.f.rotation.x-=.5*idle;if(k){if(n===2){a.rotation.set(lerp(-3,-.75,cl(atk*3.2)),0,-.12);b.rotation.set(lerp(-3,-.75,cl(atk*3.2)),0,.12);a.f.rotation.x=b.f.rotation.x=-.25;r.b.rotation.x=lerp(-.3,.42,cl(atk*3.2))*k+.05;r.b.position.y-=k*.1;r.lL.rotation.x=-.5*k;r.lL.k.rotation.x=.75*k;r.lR.rotation.x=.35*k;r.lR.k.rotation.x=.4*k}
    else{const f=side?a:b,o=side?b:a;f.rotation.set(-1.5*k-.2,0,(side?-1:1)*.12*k);f.f.rotation.x=-1.7*(1-k)-.05;o.rotation.x=.45*k-.3;o.f.rotation.x=-1.75;r.b.rotation.y=(side?-1:1)*k*.75;r.b.rotation.x+=.18*k;r.lL.rotation.x=(side?.4:-.55)*k;r.lR.rotation.x=(side?-.55:.4)*k;(side?r.lR:r.lL).k.rotation.x=.6*k}}}
  if(i===1&&k){const q=cl(atk*1.6),e=1-(1-q)**3,d=side?-1:1;r.b.rotation.y=d*lerp(1.15,-1.05,e)*(n===2?1.25:1);r.b.rotation.x+=.12*k;b.rotation.set(-1.45,0,d*lerp(-.9,.9,e));b.f.rotation.x=-.15;a.rotation.set(.35*k-.3,0,1.1*k);a.f.rotation.x=-.55;r.skirt.rotation.y=-d*.5*k;r.skirt.scale.set(1+.13*k,1-.05*k,1+.13*k);r.lL.rotation.x=-.3*k;r.lL.k.rotation.x=.4*k;r.lR.rotation.x=.3*k}else r.skirt.scale.set(1+.05*run,1,1+(i===1?.22:0)*run);
  if(i===2){b.rotation.x=-.28+s*.3;b.f.rotation.x=-.45;if(k){const u=Math.min(1,k*1.4);// 대금을 가로로 들어 분다
      b.rotation.set(-1.25*u,.0,.35*u);b.f.rotation.set(-1.25*u,1.3*u,0);a.rotation.set(-1.35*u,0,-.35*u);a.f.rotation.set(-1.0*u,0,-.35*u);r.head.rotation.x=-.16*k;r.head.rotation.z=-.12*k;r.b.rotation.x=-.1*k}}
  const m=mood||((t+i*1.7)%3.6<.11?'blink':'calm');if(r.face.now!==m){r.face.now=m;r.face.material.map=r.face.maps[m]}}
return {make,pose,tube}};
