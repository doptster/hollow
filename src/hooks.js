// Test-only hook: exposes game internals to the Playwright scripts in tests/. Only included in `npm run build:test`.
import {sfx} from './audio.js';
import {UP,GOO,ACH,EXTRA,PROMO,SHELF,SK,WEARERS,skill,MINI,FEAT,soulNeed} from './data.js';
import {SPEC,BASELINE,HUMAN,decode,encode,playRun} from './policy.js';
import {blank,bondUp,spawn,D,fire,floorDone,gainSoul,rollRarity,maxHp,spd,g,hit,newRun,offers,p,startFloor,ult,update} from './game.js';
import {floorAt} from './data.js';
import * as GEM from './gems.js';
import * as OWN from './own.js';
import * as HELPERS from './help.js';
import * as WILD from './wild.js';
import * as TOYS from './toys.js';
import {AIMS,fightStep,toyPlan} from './policy.js';
import * as BIG from './big.js';
import * as AUDIO from './audio.js';
import * as NIGHT from './fun.js';
import {setField} from './state.js';
import * as SWAP from './swap.js';
import {SX} from './swap6.js';
import * as DARE from './dare.js';
import * as BOSS from './boss.js';
import * as CLIP from './clip.js';
import {store} from './state.js';
import {charge,allyFrames,allyPowerFrames,monFrames,powerFrames,powerStage,spriteFrames,tintFrames} from './draw.js';
import {showChoose,showDoors,showPause,showMini,checkAch,gameOver,postcardCanvas,renderSide,showBetween,showDaily,showHall,showSettings,showTitle,showWardrobe,startRun,win} from './ui.js';
export function installHooks(){window.T={UP,AUDIO,blank,NIGHT,FUN:NIGHT.FUN,charge,BOSS,WILD,TOYS,AIMS,toyPlan,fightStep,BIG,setField,OWN,HELPERS,SWAP,SX,GOO,DARE,GEM,CLIP,get spriteFrames(){return spriteFrames},get tintFrames(){return tintFrames},get monFrames(){return monFrames},get allyFrames(){return allyFrames},get powerFrames(){return powerFrames},get allyPowerFrames(){return allyPowerFrames},powerStage,PROMO,ACH,EXTRA,WALL:WEARERS.concat(SHELF),get g(){return g},get p(){return p},get store(){return store},floorDone,gainSoul,rollRarity,showDoors,showPause,bondUp,spawnE:spawn,maxHp,spd,showMini,MINI,FEAT,soulNeed,startFloor,update,newRun,startRun,hit,offers,win,showHall,gameOver,checkAch,postcardCanvas,showBetween,showDaily,showSettings,showTitle,showWardrobe,showChooseT:showChoose,floorAt,D,ult,fire,renderSide,skill,sfx,get SK(){return SK},SPEC,BASELINE,HUMAN,decode,encode,playRun:(P,o)=>playRun(P,{update,newRun,store,...o})}}
