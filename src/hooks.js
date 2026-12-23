// Test-only hook: exposes game internals to the Playwright scripts in tests/. Only included in `npm run build:test`.
import {sfx} from './audio.js';
import {SK,skill,MINI,soulNeed} from './data.js';
import {SPEC,BASELINE,HUMAN,decode,encode,playRun} from './policy.js';
import {bondUp,spawn,D,fire,floorDone,gainSoul,rollRarity,maxHp,g,hit,newRun,offers,p,startFloor,ult,update} from './game.js';
import {floorAt} from './data.js';
import {store} from './state.js';
import {allyFrames,allyPowerFrames,m3Frames,monFrames,powerFrames,powerStage,r3Back,r3Frames,spriteFrames,tintFrames} from './draw.js';
import {showDoors,showMini,checkAch,gameOver,postcardCanvas,renderSide,showBetween,showDaily,showHall,showSettings,showTitle,showWardrobe,startRun,win} from './ui.js';
export function installHooks(){window.T={get spriteFrames(){return spriteFrames},get r3Frames(){return r3Frames},get r3Back(){return r3Back},get m3Frames(){return m3Frames},get tintFrames(){return tintFrames},get monFrames(){return monFrames},get allyFrames(){return allyFrames},get powerFrames(){return powerFrames},get allyPowerFrames(){return allyPowerFrames},powerStage,get g(){return g},get p(){return p},get store(){return store},floorDone,gainSoul,rollRarity,showDoors,bondUp,spawnE:spawn,maxHp,showMini,MINI,soulNeed,startFloor,update,newRun,startRun,hit,offers,win,showHall,gameOver,checkAch,postcardCanvas,showBetween,showDaily,showSettings,showTitle,showWardrobe,floorAt,D,ult,fire,renderSide,skill,sfx,get SK(){return SK},SPEC,BASELINE,HUMAN,decode,encode,playRun:(P,o)=>playRun(P,{update,newRun,store,...o})}}
