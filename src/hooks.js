// Test-only hook: exposes game internals to the Playwright scripts in tests/. Only included in `npm run build:test`.
import {sfx} from './audio.js';
import {SK,skill} from './data.js';
import {SPEC,BASELINE,HUMAN,decode,encode,playRun} from './policy.js';
import {D,floorDone,g,hit,newRun,offers,p,startFloor,ult,update} from './game.js';
import {floorAt} from './data.js';
import {store} from './state.js';
import {checkAch,gameOver,postcardCanvas,renderSide,showBetween,showDaily,showHall,showSettings,showTitle,showWardrobe,startRun,win} from './ui.js';
export function installHooks(){window.T={get g(){return g},get p(){return p},get store(){return store},floorDone,startFloor,update,newRun,startRun,hit,offers,win,showHall,gameOver,checkAch,postcardCanvas,showBetween,showDaily,showSettings,showTitle,showWardrobe,floorAt,D,ult,renderSide,skill,sfx,get SK(){return SK},SPEC,BASELINE,HUMAN,decode,encode,playRun:(P,o)=>playRun(P,{update,newRun,store,...o})}}
