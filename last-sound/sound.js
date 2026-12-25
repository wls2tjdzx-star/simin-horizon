'use strict';
/* 소리: 녹음 파일 없이 북·장구·꽹과리·징·가야금·대금을 계산으로 만든다. 가락은 모두 새로 지었다. */
window.Sound=(()=>{
const TAU=Math.PI*2,R=(a,b)=>a+Math.random()*(b-a);let ac,out,mus,sfx,rev,low,bank={},strings={},vol=1,last={},step=0,song=0,muted=false;
// 무대별 음계(반음), 으뜸음, 가락(8분음 8칸 × 8마디, 숫자는 음계의 몇 번째 음), 마디별 낮은음
const SONGS=[
 {scale:[0,2,5,7,9],root:146.83,tune:'5-7898-7 5-4-5--- 5-7898-a 9-7-8--- a-a98-7- 8-9-7-5- 4-5-7898 5-----45',bass:[0,0,2,3,4,2,3,0],buk:'x..x..x.x..x..x.',hi:'..x.x..x..x.x.xx'},
 {scale:[0,3,5,7,10],root:146.83,tune:'5--67-8- 7-6-5-3- 5--67-a- 9-8-7--- a-a9-8-7 8-87-6-5 3-5-6-78 5---5-6-',bass:[0,4,0,3,2,3,4,0],buk:'x...x.x.x..x..x.',hi:'x.xx.x.xx.xx.xxx'},
 {scale:[0,1,5,7,8],root:130.81,tune:'5-56-5-8 7-7-6-5- 5-56-8-a 9-8-7-6- a-ab-a-8 9-98-7-6 5-6-7-8- 9-8-6-5-',bass:[0,0,1,0,3,3,1,0],buk:'x.x.x..xx.x.x.xx',hi:'x.xxx.xxx.xxx.xx'}];
const note=d=>{const s=SONGS[song],n=s.scale.length;return s.root*2**((s.scale[((d%n)+n)%n]+12*Math.floor(d/n))/12)};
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
  make('jing',4.2,t=>{const w=1+.0045*Math.sin(TAU*2.1*t);return Math.min(1,t/.02)*(modes(t*w,[[92,1,.85],[93.3,.7,.8],[184,.5,1.3],[241,.38,1.7],[318,.26,2.2],[437,.17,3],[611,.1,4.5]]))+R(-1,1)*.1*Math.exp(-t*24)});
  // 사기그릇 깨지는 소리 세 가지
  for(let v=0;v<3;v++){const p=Array.from({length:13},()=>[R(1500,7200),R(.2,.8),R(16,48),R(0,.13)]);make('break'+v,.55,t=>{let s=R(-1,1)*.75*Math.exp(-t*42);for(const [f,a,k,d] of p)if(t>d)s+=Math.sin(TAU*f*(t-d))*a*Math.exp(-(t-d)*k)*.5;return s})}
  make('hit',.24,t=>{const p=sweep(t,300,74,42);y+=.35*(R(-1,1)-y);return Math.tanh(2.4*Math.sin(p)*Math.exp(-t*17))+y*1.3*Math.exp(-t*48)});
  make('crit',.42,t=>{const p=sweep(t,420,58,30);y+=.5*(R(-1,1)-y);return Math.tanh(3*Math.sin(p)*Math.exp(-t*10))+y*1.2*Math.exp(-t*32)+.25*modes(t,[[1480,1,18],[2217,.7,22]])});
  make('boom',1.5,t=>{const p=sweep(t,115,33,9);y+=(.05+.4*Math.exp(-t*9))*(R(-1,1)-y);return Math.tanh(2.2*Math.sin(p)*Math.exp(-t*3.6))+y*2.4*Math.exp(-t*4.2)});
  make('whoosh',.3,t=>{const e=Math.sin(Math.PI*t/.3)**2,k=.06+.4*e;y+=k*(R(-1,1)-y);z+=.03*(y-z);return (y-z)*e});
  make('hurt',.4,t=>{const p=sweep(t,190,48,14);y+=.18*(R(-1,1)-y);return Math.tanh(3*(Math.sin(p)+.5*Math.sin(p*1.06))*Math.exp(-t*9))+y*1.4*Math.exp(-t*18)});
  make('air',1,()=>{y+=.4*(R(-1,1)-y);return y});step=0}
function live(){if(ac){if(ac.state!=='running')ac.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(C)try{setup(new C())}catch(e){ac=null}}
function chain(src,o){const g=ac.createGain();g.gain.value=o.vol;let n=g;if(o.pan&&ac.createStereoPanner){n=ac.createStereoPanner();n.pan.value=Math.max(-.8,Math.min(.8,o.pan));g.connect(n)}src.connect(g);n.connect(o.music?mus:sfx);if(o.rev){const s=ac.createGain();s.gain.value=o.rev;n.connect(s);s.connect(rev)}return g}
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
function bass(at,f,dur,v){const t=ac.currentTime+at,x=ac.createOscillator(),y=ac.createOscillator(),b=ac.createBiquadFilter(),e=ac.createGain();x.type='triangle';y.type='sawtooth';x.frequency.value=f;y.frequency.value=f*1.004;b.type='lowpass';b.frequency.setValueAtTime(900,t);b.frequency.setTargetAtTime(220,t,.09);const yg=ac.createGain();yg.gain.value=.3;x.connect(b);y.connect(yg);yg.connect(b);b.connect(e);
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+.012);e.gain.setTargetAtTime(0,t+dur*.6,.09);chain(e,{vol:v,rev:0,music:1});for(const o of [x,y]){o.start(t);o.stop(t+dur+.4)}}
function pad(at,f,dur,v){const t=ac.currentTime+at,b=ac.createBiquadFilter(),e=ac.createGain();b.type='lowpass';b.frequency.value=620;for(const m of [1,1.006,1.4983,2.004]){const x=ac.createOscillator();x.type='sawtooth';x.frequency.value=f*m;x.connect(b);x.start(t);x.stop(t+dur+1)}b.connect(e);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+dur*.35);e.gain.setTargetAtTime(0,t+dur*.8,.25);chain(e,{vol:v,rev:.5,music:1})}
// 열여섯째 음 하나를 예약한다. lv(흥 0~3)가 오를수록 악기가 더해진다
function sixteenth(at,n,beat,lv,fight){const s=SONGS[song],k=n%16,bar=(n>>4)%8,q=beat/4,M=1,j=()=>R(.85,1.1);
  if(s.buk[k]==='x')play('buk',{at,vol:(k?.3:.44)*(fight?1:.4),music:M,rev:.14});
  if(fight){if(k%4===0)play('deok',{at,vol:.2,rate:.82,music:M,pan:.25,rev:.08});if(s.hi[k]==='x')play(k%8===4?'deong':'deok',{at,vol:(k%4?.17:.27)*j()*(lv?1.25:1),music:M,pan:.35,rev:.1});
    if(lv>1&&(k%4===0||k===6||k===14||(lv>2&&k%2===0)))play('kkwaeng',{at,vol:(k%8===0?.15:.085)*j(),music:M,pan:-.4,rev:.16});
    if(lv&&bar===7&&k>7)play(k%2?'deok':'deong',{at,vol:.16+.03*(k-8),music:M,pan:(k-12)/8});
    const br=s.root/2*2**(s.scale[s.bass[bar]]/12);if(k===0||k===6||k===8||(lv>1&&k%4===2))bass(at,k===14?br*1.5:br,q*(k?1.7:3),.11+lv*.012)}
  if(k===0){pad(at,s.root*2**(s.scale[s.bass[bar]]/12),beat*4,fight?.018:.028);if(bar===0||(song===2&&bar===4))play('jing',{at,vol:.27,music:M,rev:.3})}
  if(k%2===0){const c=s.tune.replace(/ /g,''),i=bar*8+k/2,ch=c[i];if(ch!=='-'){const d=parseInt(ch,16),long=c[(i+1)%64]==='-';pluck(at,note(d),fight?.2:.24,{music:M,long,pan:-.15});if(lv>2)pluck(at+.012,note(d+s.scale.length),.09,{music:M,pan:.2});
      if(fight&&(lv>1||song===2&&lv)&&k%4===0)flute(at,note(d+s.scale.length),q*(long?3.4:1.8),.055,{music:M,pan:.1})}
    else if(fight&&lv&&k%4===2)pluck(at,note([0,2,3,4][(bar+k/2)%4]),.07,{music:M,pan:.3})}}
function tick(bt,beat,lv,fight){if(!ac||ac.state!=='running'){step=Math.ceil(bt/beat*4);return}if(step*beat/4<bt-.3)step=Math.ceil(bt/beat*4);while(step*beat/4<bt+.13){sixteenth(Math.max(0,step*beat/4-bt),step,beat,lv,fight);step++}}
return {live,note,play,pluck,flute,tick,suspend:()=>ac?.suspend(),
 song(i){song=i;step=0},
 hush(on){muted=on;if(ac)low.frequency.setTargetAtTime(on?230:18000,ac.currentTime,on?.18:.08)},
 volume(v){vol=v;if(ac)out.gain.setTargetAtTime(v*1.12,ac.currentTime,.03)},
 async bounce(i,lv,beat,bars,fx){const keep=[ac,out,mus,sfx,rev,low,bank,strings,step,song,last],o=new OfflineAudioContext(2,44100*(beat*4*bars+1),44100);last={};setup(o);song=i;if(fx)fx();else for(let n=0;n<bars*16;n++)sixteenth(n*beat/4,n,beat,lv,true);const p=o.startRendering();[ac,out,mus,sfx,rev,low,bank,strings,step,song,last]=keep;return p} // 시험용 녹음
}})();
