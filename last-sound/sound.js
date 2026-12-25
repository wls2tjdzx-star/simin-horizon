'use strict';
/* 소리: 녹음 파일 없이 북·장구·꽹과리·징·가야금·대금을 계산으로 만든다. 무대 가락은 새로 지었고, 정박과 합주 때는 전래 민요를 연주한다. */
window.Sound=(()=>{
const TAU=Math.PI*2,R=(a,b)=>a+Math.random()*(b-a);let ac,out,mus,sfx,rev,low,bank={},strings={},vol=1,last={},step=0,song=0,muted=false;
/* 무대마다 장단과 토리가 다르다. sub: 한 박을 나누는 수(3이면 3소박), 한 장단은 네 박.
   jang: 장구 구음. D 덩, K 쿵, T 덕, k 기덕, r 더러러러 / kk: 꽹과리 / tune: 가락(음계의 몇 번째 음, - 는 이어 끌기, . 은 쉼)
   shake: 굵게 떠는 음, bend: 위에서 꺾어 내리는 음 */
const SONGS=[
 {name:'굿거리',sub:3,scale:[0,2,5,7,9],root:146.83,shake:0,bend:3,jang:['D.kK.rK.kK.r','D.kK.rK.kKTr'],kk:'x.xx.xx.xx.x',buk:'x.....x..x..',drone:[0,7],
  tune:'7--8-75--7-- 8--a-87----- 8-78a-b--a-8 7--5-75----- a--a-ba-8-7- 8--7-57--5-- 5-78-a8-75-4 5--------...'},
 {name:'자진모리',sub:3,scale:[0,5,7,8,10],root:130.81,shake:0,bend:3,jang:['D..D..D.TKT.','D..K.TKTKT.T'],kk:'x..x.xx.xx.x',buk:'x..x..x..x.x',drone:[5,12],
  tune:'6--6-87-6--- 5--5-65----- 6-69-87-6-5- 6-----8-7-6- a--a-98-7-6- 9-87-68-7--- 6-8-9-8-76-5 6-----5-----'},
 {name:'휘모리',sub:4,scale:[0,3,5,8,10],root:123.47,shake:0,bend:4,jang:['D...T.T.K.T.K...','D.TTK.T.KTT.K.TT'],kk:'x.xxx.x.x.xxx.x.',buk:'x...x...x.x.x...',drone:[0,5],
  tune:'7---7-8-7-6-5--- 5-6-7-7-8-7-6--- 7---a-9-8-9-7--- 8-7-6-5-7------- a---a-b-a-9-8--- 9-9-8-7-8---7--- 7-8-9-8-7-6-5-6- 7-------7-6-5-6-'}].map(s=>({...s,tune:s.tune.replace(/ /g,'')}));
/* 정박을 이어 치면 부르게 되는 전래 민요. 도에서의 반음:길이, r 은 쉼, | 는 마디. u: 한 박을 나누는 수, ph: 끊겼을 때 되돌아가는 단위(박), dr: 지속음 */
const HU='-3:3 -3:2 0:1 -5:3|',OH='0:4 2:2 0:2|',OL='-8:4 -3:2 -3:2|',EH='0:2 -3:2 0:2 -3:2|'+OL+'-3:2 -3:2 -3:2 -3:2|'+OL+'0:2 -3:2 -3:2 -3:2|-8:4 -3:2 -3:6 r:4|';
const DOR='4:3 4:3 4:3|4:5 2:1 0:3|7:6 9:2 7:1|4:5 2:1 0:3|2:2 4:1 4:6|2:2 4:1 2:2 0:1 -3:1 -5:2|-3:3 0:5 -3:1|-5:6 r:3|',MRE='7:4 9:1 7:1 4:3|',MRN='4:3 2:2 0:1 -3:1 0:2|4:3 2:2 7:1 4:2 2:1|',MRL='0:4 2:1 0:1 -3:1 -5:1 -8:1|-3:5 0:1 -3:3|',MA='9:1 9:2 7:1 9:1 7:1 4:3|',MB='-3:2 -8:1 -3:2 0:1 -3:3|';
const FOLK=[
 {name:'도라지타령',u:3,bar:3,ph:12,doh:392,dr:[-12,-5],s:DOR+DOR+HU+HU+'0:3 0:5 2:1|0:6 2:3|4:3 4:3 4:3|4:5 2:1 0:3|7:2 7:1 7:3 9:2 7:1|4:5 2:1 0:3|2:2 4:1 4:3 4:3|2:2 4:1 2:2 0:1 -3:1 -5:2|-3:3 0:3 -3:3|-5:6 r:3|'},
 {name:'밀양아리랑',u:3,bar:3,ph:12,doh:415.3,dr:[-15,-8],s:MA+MA+'9:3 7:1 9:1 7:1 4:1 2:1 4:1|'+MRE+'4:1 4:2 2:2 0:1 -3:1 0:2|4:1 4:2 2:2 7:1 4:2 2:1|'+MRL+MB+MB+'9:1 9:2 7:1 9:1 7:1 4:1 2:1 4:1|'+MRE+MRN+MRL},
 {name:'옹헤야',u:4,bar:2,ph:4,doh:392,dr:[-15,-8],s:OH+OH+'4:2 2:2 2:2 0:2|'+OH+'4:2 2:2 2:2 0:2|'+OH+'0:2 -3:2 -3:2 -3:2|-8:4 -3:2 -3:6 r:4|'+EH+'4:2 2:2 2:2 2:1 0:1|'+OH+'4:2 2:1 2:1 2:2 2:1 0:1|'+OH+'4:2 2:2 2:2 0:2|'+OH+'0:2 2:1 0:1 -3:2 -3:2|-8:4 -3:2 -3:6 r:4|'+EH}
].map(f=>{let t=0;const n=[];for(const k of f.s.split(/[ |]+/).filter(Boolean)){const [d,m]=k.split(':');if(d!=='r')n.push({t,d:+d,m:+m});t+=+m}return {...f,n,beats:t/f.u}});
const NAME={'-8':'미','-5':'솔','-3':'라',0:'도',2:'레',4:'미',7:'솔',9:'라'};let folkD=0;
const ACC={scale:[0,2,4,7,9]};
const note=d=>{if(ac&&ac.currentTime<ariEnd)return doh()/2*2**((ACC.scale[((d%5)+5)%5]+12*Math.floor(d/5))/12);if(folkD)return folkD/2*2**((ACC.scale[((d%5)+5)%5]+12*Math.floor(d/5))/12);const s=SONGS[song],n=s.scale.length;return s.root*2**((s.scale[((d%n)+n)%n]+12*Math.floor(d/n))/12)};
function make(name,dur,f){const n=Math.ceil(ac.sampleRate*dur),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let pk=0;for(let i=0;i<n;i++){d[i]=f(i/ac.sampleRate,i);pk=Math.max(pk,Math.abs(d[i]))}const e=Math.min(n,400);for(let i=0;i<n;i++)d[i]*=.9/pk*(i>n-e?(n-i)/e:1);bank[name]=b}
const modes=(t,list)=>{let s=0;for(const [f,a,k] of list)s+=Math.sin(TAU*f*t)*a*Math.exp(-t*k);return s};
function setup(ctx){ac=ctx;bank={};strings={};
  const g=v=>{const n=ac.createGain();n.gain.value=v;return n};out=g(vol*1.12);low=ac.createBiquadFilter();low.type='lowpass';low.frequency.value=18000;low.Q.value=.4;
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-15;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.16;
  mus=g(.62);sfx=g(.8);rev=ac.createConvolver();const wet=g(.42),len=Math.floor(ac.sampleRate*1.9),ir=ac.createBuffer(2,len,ac.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let y=0;for(let i=0;i<len;i++){const t=i/ac.sampleRate,k=.65-.4*t/1.9;y+=k*(R(-1,1)-y);d[i]=y*Math.exp(-t*3.3)*(t<.012?t/.012:1)}}rev.buffer=ir;
  const sh=ac.createBiquadFilter(),pr=ac.createBiquadFilter();sh.type='lowshelf';sh.frequency.value=150;sh.gain.value=-4;pr.type='peaking';pr.frequency.value=1900;pr.Q.value=.6;pr.gain.value=4;mus.connect(sh);sh.connect(pr);pr.connect(low);sfx.connect(low);rev.connect(wet);wet.connect(low);low.connect(comp);comp.connect(out);out.connect(ac.destination);
  let ph=0,y=0,z=0;const sr=ac.sampleRate,sweep=(t,a,b,k)=>{if(t===0)ph=0;ph+=TAU*(b+(a-b)*Math.exp(-t*k))/sr;return ph};
  // 북: 가죽의 휜 음높이 + 채가 닿는 소리
  make('buk',.75,t=>{const p=sweep(t,150,62,28);y+=.25*(R(-1,1)-y);return Math.tanh(1.7*(Math.sin(p)*Math.exp(-t*6.5)+.4*Math.sin(p*1.59)*Math.exp(-t*13)+.2*Math.sin(p*2.3)*Math.exp(-t*20)))+y*.9*Math.exp(-t*75)});
  make('deong',.5,t=>{const p=sweep(t,230,112,35);return Math.sin(p)*Math.exp(-t*9)+.45*Math.sin(p*1.6)*Math.exp(-t*17)+R(-1,1)*.3*Math.exp(-t*110)});
  make('deok',.16,t=>{y+=.55*(R(-1,1)-y);return (R(-1,1)-y)*.8*Math.exp(-t*70)+modes(t,[[610,.7,45],[1130,.45,60],[1790,.25,85]])});
  make('kkwaeng',.42,t=>modes(t,[[712,.8,11],[1187,.7,13],[1631,.6,16],[2230,.45,19],[2958,.35,25],[4120,.25,34]])+R(-1,1)*.35*Math.exp(-t*90));
  make('kung',.6,t=>{const p=sweep(t,168,84,30);y+=.2*(R(-1,1)-y);return Math.tanh(1.5*(Math.sin(p)*Math.exp(-t*8)+.4*Math.sin(p*1.51)*Math.exp(-t*14)))+y*.6*Math.exp(-t*60)});
  make('jing',4.2,t=>{const w=1+.0045*Math.sin(TAU*2.1*t);return Math.min(1,t/.02)*(modes(t*w,[[92,1,.85],[93.3,.7,.8],[184,.5,1.3],[241,.38,1.7],[318,.26,2.2],[437,.17,3],[611,.1,4.5]]))+R(-1,1)*.1*Math.exp(-t*24)});
  // 사기그릇 깨지는 소리 세 가지
  for(let v=0;v<3;v++){const p=Array.from({length:13},()=>[R(1500,7200),R(.2,.8),R(16,48),R(0,.13)]);make('break'+v,.55,t=>{let s=R(-1,1)*.75*Math.exp(-t*42);for(const [f,a,k,d] of p)if(t>d)s+=Math.sin(TAU*f*(t-d))*a*Math.exp(-(t-d)*k)*.5;return s})}
  make('hit',.24,t=>{const p=sweep(t,300,74,42);y+=.35*(R(-1,1)-y);return Math.tanh(2.4*Math.sin(p)*Math.exp(-t*17))+y*1.3*Math.exp(-t*48)});
  make('crit',.42,t=>{const p=sweep(t,420,58,30);y+=.5*(R(-1,1)-y);return Math.tanh(3*Math.sin(p)*Math.exp(-t*10))+y*1.2*Math.exp(-t*32)+.25*modes(t,[[1480,1,18],[2217,.7,22]])});
  make('slice',.26,t=>{y+=.75*(R(-1,1)-y);z+=.12*(y-z);return (y-z)*1.2*Math.exp(-t*20)*Math.min(1,t/.006)+modes(t,[[2650,.3,26],[3980,.2,30],[5400,.13,38]])});
  make('thud',.5,t=>{const p=sweep(t,205,41,24);return Math.tanh(3.2*Math.sin(p)*Math.exp(-t*8.5))+R(-1,1)*.55*Math.exp(-t*170)});
  make('chip',.13,t=>modes(t,[[2100,.8,48],[3370,.6,60],[5150,.4,75]])+R(-1,1)*.6*Math.exp(-t*140));
  make('boom',1.5,t=>{const p=sweep(t,115,33,9);y+=(.05+.4*Math.exp(-t*9))*(R(-1,1)-y);return Math.tanh(2.2*Math.sin(p)*Math.exp(-t*3.6))+y*2.4*Math.exp(-t*4.2)});
  make('whoosh',.3,t=>{const e=Math.sin(Math.PI*t/.3)**2,k=.06+.4*e;y+=k*(R(-1,1)-y);z+=.03*(y-z);return (y-z)*e});
  make('hurt',.4,t=>{const p=sweep(t,190,48,14);y+=.18*(R(-1,1)-y);return Math.tanh(3*(Math.sin(p)+.5*Math.sin(p*1.06))*Math.exp(-t*9))+y*1.4*Math.exp(-t*18)});
  make('air',1,()=>{y+=.4*(R(-1,1)-y);return y});step=0}
function live(){if(ac){if(ac.state!=='running')ac.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(C)try{setup(new C())}catch(e){ac=null}}
let ari=null,ariNow=null,ariEnd=0; // 합주 때만 쓰는 통로. 끊어야 할 때 한 번에 줄인다
function chain(src,o){const g=ac.createGain();g.gain.value=o.vol;let n=g;if(o.pan&&ac.createStereoPanner){n=ac.createStereoPanner();n.pan.value=Math.max(-.8,Math.min(.8,o.pan));g.connect(n)}src.connect(g);n.connect(ari||(o.music?mus:sfx));if(o.rev&&!ari){const s=ac.createGain();s.gain.value=o.rev;n.connect(s);s.connect(rev)}return g}
function play(name,o={}){if(!ac)return;o={at:0,vol:.5,rate:1,rev:.12,...o};const t=ac.currentTime+o.at;
  if(!o.music){if(t-(last[name]??-9)<.035)return;last[name]=t}const s=ac.createBufferSource();s.buffer=bank[name];s.playbackRate.value=o.rate*(o.music?1:R(.94,1.06));chain(s,o);s.start(t);
  if(o.duck){const g=mus.gain;g.cancelScheduledValues(t);g.setTargetAtTime(.62*(1-o.duck),t,.008);g.setTargetAtTime(.62,t+.13,.16)}}
// 가야금: 뜯은 줄의 떨림을 지연선으로 흉내 낸다
function string(f){const k=Math.round(f*4);if(strings[k])return strings[k];const sr=ac.sampleRate,N=Math.max(8,Math.round(sr/f-.5)),n=Math.floor(sr*1.7),b=ac.createBuffer(1,n,sr),d=b.getChannelData(0),l=new Float32Array(N);let y=0,m=0;
  for(let i=0;i<N;i++){y+=.62*(R(-1,1)-y);l[i]=y}const pick=Math.floor(N*.17),c=l.slice();for(let i=0;i<N;i++){l[i]=c[i]-.75*c[(i+N-pick)%N];m+=l[i]/N}for(let i=0;i<N;i++)l[i]-=m;
  const damp=Math.min(.9985,.9925+N/sr*1.1);let pk=0;for(let i=0;i<n;i++){const j=i%N,x=l[j];d[i]=x;l[j]=damp*(.56*x+.44*l[(j+1)%N]);pk=Math.max(pk,Math.abs(x))}
  for(let i=0;i<n;i++)d[i]*=.9/pk*Math.min(1,(n-i)/2500);return strings[k]={b,rate:f/(sr/(N+.44))}}
function pluck(at,f,v=.2,o={}){if(!ac)return;const q=string(f),t=ac.currentTime+at,s=ac.createBufferSource();s.buffer=q.b;const p=s.playbackRate;p.setValueAtTime(q.rate*(o.bend||1.012),t);p.setTargetAtTime(q.rate,t,.025);
  if(o.long){const l=ac.createOscillator(),g=ac.createGain();l.frequency.value=5.3;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(q.rate*.013,t+.4);l.connect(g);g.connect(p);l.start(t);l.stop(t+1.7)}chain(s,{vol:v*2.7,rev:.3,...o});s.start(t)}
function flute(at,f,dur,v=.1,o={}){if(!ac)return;const t=ac.currentTime+at,e=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain(),end=t+dur+.14;l.frequency.value=5.1;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.011,t+Math.min(.45,dur));l.connect(lg);l.start(t);l.stop(end);
  for(const [m,a] of [[1,1],[2,.32],[3,.13],[4,.05]]){const x=ac.createOscillator(),g=ac.createGain();x.frequency.setValueAtTime(f*m*.965,t);x.frequency.setTargetAtTime(f*m,t,.03);lg.connect(x.frequency);g.gain.value=a;x.connect(g);g.connect(e);x.start(t);x.stop(end)}
  const n=ac.createBufferSource(),b=ac.createBiquadFilter(),ng=ac.createGain();n.buffer=bank.air;n.loop=true;b.type='bandpass';b.frequency.value=f*2;b.Q.value=2;ng.gain.value=.35;n.connect(b);b.connect(ng);ng.connect(e);n.start(t);n.stop(end);
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+.045);e.gain.setValueAtTime(.85,t+Math.max(.05,dur-.04));e.gain.linearRampToValueAtTime(0,t+dur+.12);chain(e,{vol:v,rev:.45,...o})}
// 활로 긋는 소리. 해금(코맹맹이), 태평소(우렁참), 아쟁(낮고 거침)이 울림통만 다르다
const BODY={hae:{w:['sawtooth'],f:[[850,4,1],[1700,5,.8],[3100,4,.35]],atk:.05},tae:{w:['sawtooth','square'],f:[[1150,3,1],[2300,4,.9],[3600,4,.45]],atk:.025},aj:{w:['sawtooth','sawtooth'],f:[[230,1.4,1.2],[620,2.5,.5]],atk:.09}};
let from=0;
function bow(kind,at,f,dur,v,o={}){const B=BODY[kind],t=ac.currentTime+Math.max(0,at),e=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain(),end=t+dur+.2;l.frequency.value=o.shake?5.4:6;const dep=f*(o.shake?.03:.011);lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(dep,t+Math.min(dur*.7,o.shake?.16:.4));l.connect(lg);l.start(t);l.stop(end);
  const mix=ac.createGain();B.w.forEach((w,i)=>{const x=ac.createOscillator(),p=x.frequency;x.type=w;const f0=(o.from||f*.95)*(1+i*.003),f1=f*(1+i*.003);p.setValueAtTime(f0,t);p.setTargetAtTime(f1,t,.028);if(o.bend){p.setTargetAtTime(o.bend*(1+i*.003),t+Math.min(.16,dur*.4),.03)}lg.connect(p);x.connect(mix);x.start(t);x.stop(end)});
  for(const [fr,q,a] of B.f){const b=ac.createBiquadFilter(),g=ac.createGain();b.type='bandpass';b.frequency.value=fr;b.Q.value=q;g.gain.value=a;mix.connect(b);b.connect(g);g.connect(e)}
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+B.atk);e.gain.setTargetAtTime(.72,t+B.atk,.12);e.gain.setTargetAtTime(0,t+dur*.94,.035);chain(e,{vol:v,rev:.3,music:1,...o})}
// 장단의 한 소박을 예약한다. lv(흥 0~3)가 오를수록 해금, 대금과 꽹과리, 태평소가 차례로 끼어든다
function pulse(at0,n,beat,lv,fight,drum){if(drum===3){if(n%SONGS[song].sub===0)play('buk',{at:at0,vol:.3,music:1,rev:.2});return}
 const s=SONGS[song],len=s.sub*4,k=n%len,bar=Math.floor(n/len)%8,q=beat/s.sub,M=1,on=k%s.sub===0,j=()=>R(.85,1.12),at=at0+(on?0:R(0,.008));
  const soft=fight?1:.45,ja=s.jang[bar%4===3?1:0][k],kung=v=>play('kung',{at,vol:v*soft*j(),music:M,pan:-.25,rev:.16}),deok=(v,d=0)=>play('deok',{at:at+d,vol:v*soft*j(),music:M,pan:.3,rev:.12,rate:R(.96,1.03)});
  if(ja==='D'){kung(.5);deok(.4)}if(ja==='K')kung(.42);if(ja==='T')deok(.34);if(ja==='k'){deok(.16,-Math.min(at,.045));deok(.36)}if(ja==='r')for(let i=0;i<4;i++)deok(.3-.055*i,i*q/4.2);
  if(fight){if(s.buk[k]==='x')play('buk',{at,vol:k?.27:.42,music:M,rev:.18});else if(on)play('buk',{at,vol:.13,music:M});
    if((lv>1||(lv&&bar%4===3))&&s.kk[k]==='x')play('kkwaeng',{at,vol:(k===0?.17:on?.11:.065)*j(),music:M,pan:-.45,rev:.18})}
  if(k===0){if(bar%(fight?2:4)===0)play('jing',{at,vol:fight?.26:.2,music:M,rev:.35});for(const d of s.drone)if(drum!==2)bow('aj',at,s.root/2*2**(d/12),beat*3.6,fight?.05:.035,{shake:0,from:s.root/2*2**(d/12)})}
  if(drum)return; // 노래 가락에 자리를 내준다
  const i=bar*len+k,ch=s.tune[i],L=s.tune.length;if(ch!=='-'&&ch!=='.'){const d=parseInt(ch,16);let m=1;while(s.tune[(i+m)%L]==='-'&&m<len)m++;const f=note(d),du=m*q,c=d%5,shake=c===s.shake&&m>1,bend=c===s.bend&&m>1?note(d-1):0;
    // 가야금은 늘 가락을 잡고, 긴 음 뒤에는 옥타브 아래를 슬기둥으로 받친다
    pluck(at,f,fight?.2:.24,{music:M,long:m>2,pan:-.15,bend:bend?1.06:1.012});if(m>=s.sub){pluck(at+q*(s.sub-1)*.94,f/2,.1,{music:M,pan:-.2});if(on)pluck(Math.max(0,at-.03),note(d-2),.07,{music:M,pan:-.2})}
    if(fight&&(lv||song===2))bow('hae',at,f,du,.085,{shake,bend,from:from||f,pan:.22});
    if((fight&&lv>1&&m>1)||(!fight&&m>1))flute(at,note(d+(fight?5:0)),du*.92,fight?.045:.075,{music:M,pan:.05});
    if(fight&&lv>2)bow('tae',at,note(d+5),du*.95,.04,{shake,bend:bend?note(d+4):0,from:from?from*2:0,pan:-.3});from=bend||f}}
// 정박 한 번에 부르는 한 박. late: 정박보다 늦게(+) 또는 이르게(-) 친 시간. 첫 음은 곧바로 울린다
const cut=(i,b)=>{const F=FOLK[i],k=((b%F.beats)+F.beats)%F.beats;return F.n.filter(n=>Math.floor(n.t/F.u)===k).map(n=>({o:n.t%F.u,d:n.d,m:n.m}))};
function sing(i,b,late,beat,who){const F=FOLK[i],ns=cut(i,b),q=beat/F.u;if(!ac)return ns.map(n=>NAME[n.d]).join(' ');
  if(!ns.length){const k=((b%F.beats)+F.beats)%F.beats*F.u,h=F.n.filter(n=>n.t<k).at(-1),f=F.doh*2**(h.d/12);pluck(0,f/2,.26);pluck(.03,f,.16);return ''}
  ns.forEach(n=>{const at=n.o?Math.max(.03,n.o*q-late):0,f=F.doh*2**(n.d/12),du=n.m*q,o={music:0};pluck(at,f,who===1?.36:.25,{long:n.m>3});if(who===1)pluck(at+.012,f*2,.13);if(who===0){pluck(at,f/2,.2);if(!n.o)play('kkwaeng',{vol:.1,rev:.2})}if(who===2)flute(at,f*2,Math.min(du,.5),.12,o)});return ns.map(n=>NAME[n.d]).join(' ')}
// 악단이 받아 부르는 한 박. lv 가 오를수록 악기가 는다
function band(at,i,b,beat,lv){const F=FOLK[i],q=beat/F.u,M=1,c=b%F.bar;for(const n of cut(i,b)){const t=at+n.o*q,f=F.doh*2**(n.d/12),du=n.m*q,sh=n.m>=F.u;bow('hae',t,f,du*.96,.105,{shake:sh,pan:.25});pluck(t,f,.2,{music:M,long:n.m>3,pan:-.15});flute(t,f*2,du*.92,lv>1?.055:.035,{music:M,pan:.05});if(lv>1)bow('tae',t,f*2,du*.95,lv>2?.05:.032,{shake:sh,pan:-.3})}
  if(c===0)for(const d of F.dr)bow('aj',at,F.doh*2**(d/12),beat*F.bar*.95,.055,{from:F.doh*2**(d/12)});if(b%F.ph===0)play('jing',{at,vol:.26,music:M,rev:.35});if(F.u!==3)return;
  // 세마치: 덩 · · 덩 · 덕 쿵 덕 ·
  const P=['D..','D.T','KT.'][c];for(let k=0;k<3;k++){const t=at+k*q;if(P[k]==='D'||P[k]==='K')play('kung',{at:t,vol:.46,music:M,pan:-.25,rev:.16});if(P[k]==='D'||P[k]==='T')play('deok',{at:t,vol:.34,music:M,pan:.3,rev:.12})}play('buk',{at,vol:c?.22:.44,music:M,rev:.18});if(lv>1)for(const k of c===2?[0,1]:[0,2])play('kkwaeng',{at:at+k*q,vol:k||c?.06:.13,music:M,pan:-.45,rev:.18})}
/* 아리랑(전래 민요, 본조아리랑 가락). 세마치장단 9/8, [도에서의 반음, 소박 길이]. 0절은 후렴, 1절은 메기는 소리 */
const TAIL=[[0,5],[2,1],[0,2],[2,1], [4,2],[2,1],[0,2],[-3,1],[-5,2],[-3,1], [0,5],[2,1],[0,3], [0,9]];
const ARI=[[[-5,5],[-3,1],[-5,2],[-3,1], [0,5],[2,1],[0,2],[2,1], [4,2],[2,1],[4,2],[0,1],[-3,2],[-5,1], [-5,5],[-3,1],[-5,2],[-3,1],...TAIL],
 [[7,6],[7,3], [7,3],[4,5],[2,1], [4,2],[2,1],[4,2],[0,1],[-3,2],[-5,1], [-5,5],[-3,1],[-5,2],[-3,1],...TAIL]];
const doh=()=>[293.66,261.63,277.18][song];
function arirang(verse,bar){if(!ac)return;const q=bar/9,t0=.05,D=doh();ariEnd=0;ari=ac.createGain();ari.gain.value=.56;ari.connect(low);const s=ac.createGain();s.gain.value=.3;ari.connect(s);s.connect(rev);ariNow=ari;
  try{let n=0,prev=0;for(const [d,m] of ARI[verse%2]){const f=D*2**(d/12),at=t0+n*q,du=m*q,big=n>=36;
      bow('tae',at,f*2,du*.96,.075,{from:prev?prev*2:0,shake:m>4,pan:-.2});bow('hae',at,f,du,.1,{from:prev,shake:m>4,pan:.25});if(m>1)flute(at,f*2,du*.92,.06,{pan:.05});
      pluck(at,f,.24,{long:m>3,pan:-.1});if(m>4){pluck(at+3*q,f/2,.13,{pan:-.2});pluck(at+4.5*q,f,.1,{pan:-.2})}if(big)pluck(at+.012,f*2,.13,{pan:.15});prev=f;n+=m}
    const root=[0,0,-3,-5,0,-3,-5,0];for(let b=0;b<8;b++){const at=t0+b*bar,L=v=>({at:at+v*q,rev:.2});for(const x of [root[b]-12,root[b]-5])bow('aj',at,D*2**(x/12),bar*.95,.075,{from:D*2**(x/12)});
      // 세마치: 덩 · · 덩 · 덕 쿵 덕 ·
      for(const v of [0,3]){play('kung',{...L(v),vol:.5,pan:-.25,music:1});play('deok',{...L(v),vol:.36,pan:.3,music:1})}play('deok',{...L(5),vol:.3,pan:.3,music:1});play('kung',{...L(6),vol:.42,pan:-.25,music:1});play('deok',{...L(7),vol:.34,pan:.3,music:1});
      play('buk',{...L(0),vol:.6,music:1});if(b>3)for(const v of [0,2,3,5,6,8])play('kkwaeng',{...L(v),vol:v?.07:.15,pan:-.45,music:1});if(b%2===0)play('jing',{...L(0),vol:.34,music:1});if(b===7)for(let k=0;k<9;k++)play(k%2?'deok':'kung',{...L(k),vol:.14+.035*k,music:1})}
    play('jing',{at:t0+8*bar,vol:.5,music:1})}finally{ari=null}
  ariEnd=ac.currentTime+t0+8*bar+.1;mus.gain.cancelScheduledValues(ac.currentTime);mus.gain.setTargetAtTime(.62,ac.currentTime,.05)}
function stopArirang(){if(ac&&ac.currentTime<ariEnd&&ariNow)ariNow.gain.setTargetAtTime(0,ac.currentTime,.12);ariEnd=0}
function tick(bt,beat,lv,fight,folk){const sub=SONGS[song].sub,q=beat/sub;folkD=folk&&(folk.on||folk.run>0)?FOLK[folk.i].doh:0;if(ac&&ac.currentTime<ariEnd-.12){step=Math.ceil((bt+.12)/q);return}if(!ac||ac.state!=='running'){step=Math.ceil(bt/q);return}if(step*q<bt-.3)step=Math.ceil(bt/q);while(step*q<bt+.13){const B=Math.floor(step/sub),at=Math.max(0,step*q-bt);if(folk&&folk.on&&B>=folk.from){if(step%sub===0)band(at,folk.i,folk.p0+B-folk.from,beat,lv);if(FOLK[folk.i].u===4)pulse(at,step,beat,lv,fight,2)}else pulse(at,step,beat,lv,fight,folk?.duel?3:folk&&folk.run>0?1:0);step++}}
return {FOLK,sing,arirang,stopArirang,live,note,play,pluck,flute,tick,suspend:()=>ac?.suspend(),
 song(i){song=i;step=0;from=0},
 hush(on){muted=on;if(ac)low.frequency.setTargetAtTime(on?230:18000,ac.currentTime,on?.18:.08)},
 volume(v){vol=v;if(ac)out.gain.setTargetAtTime(v*1.12,ac.currentTime,.03)},
 async bounce(i,lv,beat,bars,fx){const keep=[ac,out,mus,sfx,rev,low,bank,strings,step,song,last],o=new OfflineAudioContext(2,44100*(beat*4*bars+1),44100);last={};setup(o);song=i;if(fx==='ari')arirang(lv,beat);else if(fx==='folk'){for(let b=0;b<bars*4;b++){band(.05+b*beat,i,b,beat,lv);if(SONGS[i].sub===4)for(let k=0;k<4;k++)pulse(.05+(b+k/4)*beat,b*4+k,beat,lv,true,2)}}else if(fx)fx();else{const u=SONGS[i].sub;for(let n=0;n<bars*u*4;n++)pulse(n*beat/u,n,beat,lv,true)};const p=o.startRendering();[ac,out,mus,sfx,rev,low,bank,strings,step,song,last]=keep;ariEnd=0;return p} // 시험용 녹음
}})();
