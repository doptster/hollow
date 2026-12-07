// Synthesised sound effects (Web Audio) and the mute toggle.
import {S,save,store} from './state.js';
export let AC=null;
export function sfx(n){if(store.muted)return;try{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C()}if(AC.state==='suspended')AC.resume();const t=AC.currentTime;
 const tone=(f1,f2,dur,type,vol,dl=0)=>{const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.setValueAtTime(f1,t+dl);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dl+dur);gn.gain.setValueAtTime(vol,t+dl);gn.gain.exponentialRampToValueAtTime(.001,t+dl+dur);o.connect(gn).connect(AC.destination);o.start(t+dl);o.stop(t+dl+dur+.02)};
 const noise=(dur,vol,fr)=>{const len=Math.floor(AC.sampleRate*dur),b=AC.createBuffer(1,len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const so=AC.createBufferSource(),fl=AC.createBiquadFilter(),gn=AC.createGain();fl.type='bandpass';fl.frequency.value=fr;gn.gain.value=vol;so.buffer=b;so.connect(fl).connect(gn).connect(AC.destination);so.start(t)};
 const S={swing:()=>noise(.12,.3,1800),hit:()=>tone(320,160,.08,'square',.07),crit:()=>{tone(640,320,.1,'square',.07);tone(960,480,.1,'square',.05,.03)},kill:()=>tone(500,90,.18,'triangle',.12),hurt:()=>tone(170,70,.22,'sawtooth',.1),
  coin:()=>{tone(988,988,.05,'sine',.06);tone(1319,1319,.1,'sine',.06,.05)},heal:()=>tone(523,1047,.25,'sine',.08),door:()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,.12,'triangle',.08,i*.08)),die:()=>tone(440,55,.9,'triangle',.14),
  absorb:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,f*1.01,.18,'sine',.05,i*.05)),skill:()=>{tone(523,1047,.14,'triangle',.07);tone(784,1568,.12,'sine',.04,.05)},gary:()=>tone(110,45,.35,'sawtooth',.13),buy:()=>{tone(1568,1568,.07,'square',.04);tone(2093,2093,.2,'square',.04,.07)},shoot:()=>tone(720,420,.06,'triangle',.035),honk:()=>{tone(330,250,.13,'square',.08);tone(330,250,.13,'square',.08,.16)},freeze:()=>{noise(.3,.25,4200);tone(1800,900,.3,'sine',.05)},ult:()=>[262,330,392,523,659].forEach((f,i)=>tone(f,f*1.5,.4,'sawtooth',.04,i*.04))};
 S[n]&&S[n]()}catch(e){}}
export function updMute(){const b=document.getElementById('muteBtn');if(b)b.textContent='Sound: '+(store.muted?'off':'on')}
export function toggleMute(){store.muted=!store.muted;save();updMute();sfx('coin')}
