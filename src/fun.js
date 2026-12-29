// One night of ideas for more fun per minute. Every idea has a switch here (the test panel can turn them off one by one).
// This file holds the rules; pictures are in draw.js (2D) and r3d/night3d.js (3D), music is in audio.js.
import {store} from './state.js';
import {g,p} from './game.js';

export const FUN={aim:1,mage:1};
export const NAMES={aim:['Fairer arrows','Goblins stand still and aim before they shoot, a few at a time, never from off screen'],
 mage:['Chain reactions','Monsters the Mage kills burst and hurt the ones next to them. A hit on the Mage throws everybody nearby back']};
export const fun=k=>!!FUN[k]&&!(store.fun&&store.fun[k]===0);

// ---------------------------------------------------------------- goblins take aim
// aim: seconds between lifting the bow and the shot, lock: the last part, when the line no longer follows you;
// most: how many aim at the same time, gap: seconds between two of them starting, d: arrow damage
export const AIM={aim:.8,lock:.28,most:{easy:2,normal:2,cursed:3},gap:.42,d:.8,bite:1.3,x:172,up:330,down:250};
export const inView=(e,m=0)=>!g.big||Math.abs(e.x-p.x)<AIM.x+m&&e.y-p.y>-AIM.up-m&&e.y-p.y<AIM.down+m;
export function mayAim(e){if(!inView(e)||g.t<(g.aimT||0))return false;let n=0;for(const o of g.en)if(o.type==='gob'&&o.mode==='aim'&&!o.dead)n++;if(n>=(AIM.most[store.diff]||2))return false;g.aimT=g.t+AIM.gap;return true}

// ---------------------------------------------------------------- the Mage: chain reactions
// r, d: reach and strength (times weapon damage) of the burst when a monster dies; push, pr, cd: the flare when the Mage is hit
export const SPARK={r:46,d:.5,wait:.07,pr:92,push:430,pd:.6,cd:3.5};
export const isMage=()=>!!p.w&&p.w.cls==='mage'&&!p.w.beast&&fun('mage');
