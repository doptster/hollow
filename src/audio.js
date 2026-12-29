// Synthesised sound effects (Web Audio) and the mute toggle.
import {S,save,store} from './state.js';
export let AC=null;
export function sfx(n){if(store.muted)return;try{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C()}if(AC.state==='suspended')AC.resume();const t=AC.currentTime;
 const tone=(f1,f2,dur,type,vol,dl=0)=>{const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.setValueAtTime(f1,t+dl);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dl+dur);gn.gain.setValueAtTime(vol,t+dl);gn.gain.exponentialRampToValueAtTime(.001,t+dl+dur);o.connect(gn).connect(AC.destination);o.start(t+dl);o.stop(t+dl+dur+.02)};
 const noise=(dur,vol,fr)=>{const len=Math.floor(AC.sampleRate*dur),b=AC.createBuffer(1,len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const so=AC.createBufferSource(),fl=AC.createBiquadFilter(),gn=AC.createGain();fl.type='bandpass';fl.frequency.value=fr;gn.gain.value=vol;so.buffer=b;so.connect(fl).connect(gn).connect(AC.destination);so.start(t)};
 const S={swing:()=>noise(.12,.3,1800),hit:()=>tone(320,160,.08,'square',.07),crit:()=>{tone(640,320,.1,'square',.07);tone(960,480,.1,'square',.05,.03)},kill:()=>tone(500,90,.18,'triangle',.12),hurt:()=>tone(170,70,.22,'sawtooth',.1),
  coin:()=>{tone(988,988,.05,'sine',.06);tone(1319,1319,.1,'sine',.06,.05)},heal:()=>tone(523,1047,.25,'sine',.08),door:()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,.12,'triangle',.08,i*.08)),die:()=>tone(440,55,.9,'triangle',.14),
  absorb:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,f*1.01,.18,'sine',.05,i*.05)),skill:()=>{tone(523,1047,.14,'triangle',.07);tone(784,1568,.12,'sine',.04,.05)},gary:()=>tone(110,45,.35,'sawtooth',.13),buy:()=>{tone(1568,1568,.07,'square',.04);tone(2093,2093,.2,'square',.04,.07)},shoot:()=>tone(720,420,.06,'triangle',.035),clang:()=>{tone(1240,1180,.5,'square',.05);tone(1867,1800,.45,'triangle',.07);tone(3010,2950,.25,'sine',.05);noise(.05,.3,3000)},finish:()=>{noise(.2,.28,700);[392,523,784].forEach((f,i)=>tone(f,f*1.02,.22,'triangle',.08,i*.05))},honk:()=>{tone(330,250,.13,'square',.08);tone(330,250,.13,'square',.08,.16)},freeze:()=>{noise(.3,.25,4200);tone(1800,900,.3,'sine',.05)},ult:()=>[262,330,392,523,659].forEach((f,i)=>tone(f,f*1.5,.4,'sawtooth',.04,i*.04))};
 S[n]&&S[n]()}catch(e){}}
export function updMute(){const b=document.getElementById('muteBtn');if(b)b.textContent='Sound: '+(store.muted?'off':'on')}
export function toggleMute(){store.muted=!store.muted;save();updMute();sfx('coin');if(store.muted)music(false)}
// Haptics: short vibrations on phones that support it (Android; iOS Safari ignores it). Off with store.haptics=false.
export function buzz(ms){if(store.haptics===false||store.reduceMotion)return;try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}
// Music: a small procedural loop (a jaunty minor-key dungeon shuffle), scheduled a little ahead. Off with store.music=false.
let mT=null,mNext=0,mStep=0,mGain=null;
const BASS=[45,45,52,45,48,48,43,47],ARP=[[57,60,64],[57,60,64],[52,55,59],[57,60,64],[53,57,60],[53,57,60],[55,59,62],[56,59,64]];
const hz=m=>440*2**((m-69)/12);
function note(f,t,dur,type,vol){const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.value=f;gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(vol,t+.01);gn.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(gn).connect(mGain);o.start(t);o.stop(t+dur+.05)}
function sched(){if(!AC||!mGain)return;const beat=60/104/2;if(mNext<AC.currentTime)mNext=AC.currentTime+.05;while(mNext<AC.currentTime+.6){const bar=Math.floor(mStep/8)%8,s=mStep%8;
 if(s%4===0)note(hz(BASS[bar]-12),mNext,beat*3.5,'triangle',.11);if(s===6)note(hz(BASS[bar]-12),mNext,beat*1.5,'triangle',.07);
 const ch=ARP[bar];if(s%2===1||(mStep*13)%7===0)note(hz(ch[(mStep*7+bar)%3]+(s>5?12:0)),mNext,beat*.9,'square',.018);
 mNext+=beat;mStep++}}
export function music(on){try{if(on&&!store.muted&&store.music!==false){if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C()}if(AC.state==='suspended')AC.resume();if(mT)return;mGain=AC.createGain();mGain.gain.value=.8;mGain.connect(AC.destination);mNext=AC.currentTime+.1;mT=setInterval(sched,150);sched()}
 else if(mT){clearInterval(mT);mT=null;if(mGain){const gn=mGain;gn.gain.setTargetAtTime(0,AC.currentTime,.15);setTimeout(()=>gn.disconnect(),800);mGain=null}}}catch(e){}}
export const musicOn=()=>!!mT;
