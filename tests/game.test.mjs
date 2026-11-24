import test from 'node:test';import assert from 'node:assert/strict';import {initialState,step,restore,landing,STOPS,EVENT_TIME} from '../dist/game.mjs';
function reachWish(shared){let s=initialState();for(const type of ['START','TO_TOWER','ARRIVE','ENTER_TOWER'])s=step(s,{type});let taps=0,stops=[];for(let guard=0;guard<200&&s.phase!=='wish';guard++){if(s.phase==='climb'){s=step(s,{type:'TAP'});taps++;if(STOPS[s.taps])stops.push(s.taps);}else {const actions={rest:'REST_DONE',powerup:'POWER_CONTINUE',cider:shared?'SHARE':'SOLO',sun:'MEET_STAR',thanks:'COLLECT',token:'CONTINUE',solo:'CONTINUE',xylitol:'EAT_GUM',danceChoice:'DANCE',dancing:'DANCE_END',gateOpen:'GATE_CONTINUE'};assert.ok(actions[s.phase],s.phase);s=step(s,{type:actions[s.phase]});}}assert.equal(s.phase,'wish');return {s,taps,stops};}
test('single-floor climbing takes 122 taps and stops at all five distinct events',()=>{const {s,taps,stops}=reachWish(true);assert.equal(taps,122);assert.equal(s.taps,123);assert.deepEqual(stops,[22,40,60,83,102]);assert.equal(new Set(Object.values(STOPS)).size,5);assert.equal(s.token,true);let r={...s,phase:'rest',taps:22};assert.deepEqual(step(r,{type:'TAP'}),r);assert.deepEqual(step(s,{type:'TAP'}),s);});
test('arrival passes market and entrance before climbing',()=>{let s=step(initialState(),{type:'START'});assert.equal(s.phase,'market');assert.deepEqual(step(s,{type:'TAP'}),s);s=step(s,{type:'TO_TOWER'});assert.equal(s.phase,'busRide');s=step(s,{type:'ARRIVE'});assert.equal(s.phase,'entrance');assert.equal(step(s,{type:'ENTER_TOWER'}).phase,'climb');});
test('every stride clamps to the next event, including short final jumps',()=>{for(const [floor,speed,target] of [[21,1,22],[39,2,40],[58,3,59],[82,4,83],[100,5,101],[120,6,121]])assert.equal(landing({...initialState(),taps:floor,speed}),target);});
test('102F refusal still requires dance before opening the final door',()=>{let s={...initialState(),phase:'climb',taps:101,speed:5};s=step(s,{type:'TAP'});assert.equal(s.phase,'xylitol');s=step(s,{type:'EAT_GUM'});assert.equal(s.phase,'danceChoice');s=step(s,{type:'DANCE_NO'});assert.equal(s.phase,'danceInsist');assert.equal(step(s,{type:'GATE_CONTINUE'}).phase,'danceInsist');s=step(s,{type:'DANCE'});assert.equal(s.phase,'dancing');assert.equal(step(s,{type:'TAP'}).taps,102);s=step(s,{type:'DANCE_END'});assert.equal(s.phase,'gateOpen');assert.equal(s.speed,1);assert.equal(step(s,{type:'GATE_CONTINUE'}).phase,'climb');});
test('v1 saved progress migrates without losing wishes and token',()=>{const old={version:1,phase:'wait',taps:123,token:true,wish:'행복',hotel:3,coupon:true};const s=restore(JSON.stringify(old));assert.equal(s.version,2);assert.equal(s.speed,1);assert.equal(s.wish,old.wish);assert.equal(s.coupon,true);assert.equal(restore(JSON.stringify({...old,phase:'rest',taps:83})).phase,'cider');assert.equal(restore(JSON.stringify({...old,phase:'rest',taps:102})).phase,'xylitol');});
test('sharing and accepting hotel reaches room; coupon only in hotel and midnight show',()=>{let {s}=reachWish(true);s=step(s,{type:'WISH',value:'모두 건강하기'});assert.equal(s.phase,'hotelChoice');assert.equal(step(s,{type:'COUPON'}).coupon,false);s=step(s,{type:'HOTEL_YES'});for(let i=0;i<3;i++)s=step(s,{type:'NEXT_ROOM'});assert.equal(s.phase,'wait');assert.equal(s.hotel,3);s=step(s,{type:'COUPON'});assert.equal(s.coupon,true);s=step(s,{type:'FIREWORKS'});assert.equal(s.phase,'fireworks');assert.equal(s.wish,'모두 건강하기');});
test('sharing but declining hotel triggers rescue and not snowman',()=>{let {s}=reachWish(true);for(const event of [{type:'WISH',value:'행복'},{type:'HOTEL_NO'},{type:'SNOW'},{type:'SNOW_END'}])s=step(s,event);assert.equal(s.phase,'rescue');s=step(s,{type:'RESCUE'});assert.equal(s.phase,'hotel');assert.equal(s.token,true);});
test('drinking alone leads to snowman, with complete restart at entrance',()=>{let {s}=reachWish(false);assert.equal(s.token,false);s=step(s,{type:'WISH',value:'좋은 새해'});assert.equal(s.phase,'outdoor');s=step(s,{type:'SNOW'});s=step(s,{type:'SNOW_END'});assert.equal(s.phase,'snowman');assert.equal(step(s,{type:'COUPON'}).coupon,false);s=step(s,{type:'RESTART'});assert.equal(s.phase,'climb');assert.equal(s.taps,1);assert.equal(s.token,false);assert.equal(s.wish,'');});
test('empty wishes rejected, long unicode wishes bounded, storage restored or rejected',()=>{let {s}=reachWish(true);assert.deepEqual(step(s,{type:'WISH',value:'  '}),s);let n=step(s,{type:'WISH',value:'⭐'.repeat(40)});assert.equal(Array.from(n.wish).length,24);assert.deepEqual(restore(JSON.stringify(n)),n);assert.deepEqual(restore('not json'),initialState());assert.deepEqual(restore(JSON.stringify({...n,taps:999})),initialState());assert.deepEqual(restore(JSON.stringify({...n,phase:'wait',token:false})),initialState());});
test('event is midnight KST, January 1 2027',()=>assert.equal(new Date(EVENT_TIME).toISOString(),'2026-12-31T15:00:00.000Z'));
import {createEventGate} from '../dist/interaction.mjs';
test('new events block rapid taps and gestures that began on the climbing button',()=>{const g=createEventGate();g.enter(5000);assert.equal(g.allowed(5100,5100),false);assert.equal(g.allowed(6100,4990),false);assert.equal(g.allowed(6100,6050),true);g.enter(6200);assert.equal(g.allowed(6300,6050),false);assert.equal(g.allowed(7300,7250),true);});


test('menu restart shows plaza and tower before climbing; snowman retry stays at floor one',()=>{const saved={...initialState(),phase:'wait',taps:123,token:true,wish:'행복'};let s=step(saved,{type:'NEW_JOURNEY'});assert.equal(s.phase,'market');assert.equal(s.taps,0);assert.equal(s.token,false);s=step(s,{type:'TO_TOWER'});assert.equal(s.phase,'busRide');s=step(s,{type:'ARRIVE'});assert.equal(s.phase,'entrance');s=step(s,{type:'ENTER_TOWER'});assert.equal(s.phase,'climb');assert.equal(step({...saved,phase:'snowman'},{type:'RESTART'}).phase,'climb');});

import {hipOffset,DANCE_DURATION} from '../dist/dance.mjs';
test('hip wiggle anchors face and boots and performs four full left-right cycles',()=>{for(let cycle=0;cycle<4;cycle++){const left=cycle*1100+275,right=cycle*1100+825;assert.ok(hipOffset(.68,left)>15);assert.ok(hipOffset(.68,right)<-15);assert.equal(hipOffset(.3,left),0);assert.equal(hipOffset(.98,left),0);}assert.equal(hipOffset(.68,4400),0);assert.ok(DANCE_DURATION>8000);});

test('all saved v2 speed multipliers normalize to one without losing progress',()=>{for(let speed=2;speed<=6;speed++){const s=restore(JSON.stringify({...initialState(),phase:'climb',taps:85,speed}));assert.equal(s.speed,1);assert.equal(s.taps,85);assert.equal(landing(s),86);}});
test('away threshold is inclusive at ten seconds and only applies before summit while climbing',()=>{
 const base={...initialState(),phase:'climb',taps:82,token:true};
 let s=step(base,{type:'LEAVE',now:1000});
 assert.equal(step(s,{type:'RETURN',now:10999}).phase,'climb');
 assert.equal(step(s,{type:'RETURN',now:11000}).phase,'freezeChoice');
 assert.equal(step(s,{type:'LEAVE',now:9000}).awayAt,1000);
 for(const phase of ['intro','market','rest','cider','dancing','powerup','gateOpen','wish','hotel','wait','fireworks']){
  const a=step({...base,phase},{type:'LEAVE',now:1000});
  assert.equal(a.awayAt,undefined);assert.equal(step(a,{type:'RETURN',now:99999}).phase,phase);
 }
 assert.equal(step({...base,taps:123},{type:'LEAVE',now:1}).awayAt,undefined);
});
test('five deliberate candy hits rescue Roy at the same floor with token intact',()=>{
 let s={...initialState(),phase:'climb',taps:103,token:true};
 s=step(s,{type:'LEAVE',now:10});s=restore(JSON.stringify(s));s=step(s,{type:'RETURN',now:10010});
 assert.equal(s.phase,'freezeChoice');assert.equal(s.awayAt,undefined);
 assert.equal(step(s,{type:'ICE_HIT'}).phase,'freezeChoice');
 s=step(s,{type:'ICE_YES'});
 for(let i=1;i<=5;i++){s=step(s,{type:'ICE_HIT'});assert.equal(s.iceHits,i);assert.equal(s.phase,i===5?'thaw':'iceBreak');s=restore(JSON.stringify(s));}
 assert.equal(step(s,{type:'ICE_HIT'}).iceHits,5);
 s=step(s,{type:'THAW_DONE'});assert.equal(s.phase,'climb');assert.equal(s.taps,103);assert.equal(s.token,true);
 s=step(s,{type:'TAP'});assert.equal(s.taps,104);
});
test('declining rescue shows snowman and restart clears the entire journey',()=>{
 let s={...initialState(),phase:'freezeChoice',taps:90,token:true,iceHits:0};
 s=step(s,{type:'ICE_NO'});assert.equal(s.phase,'awaySnowman');
 assert.equal(step(s,{type:'TAP'}).taps,90);
 assert.deepEqual(step(s,{type:'ICE_RESTART'}),initialState());
});
import {createMusic} from '../dist/music.mjs';
test('music starts on gesture, remembers mute, and pauses while away',async()=>{
 const audio={paused:true,play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;},addEventListener(){}};
 let stored=null;const m=createMusic(audio,{write:v=>stored=v});
 assert.equal(audio.paused,true);assert.equal(audio.loop,true);
 m.toggle();assert.equal(audio.paused,false);
 m.toggle();assert.equal(audio.paused,true);assert.equal(stored,'true');
 m.start();assert.equal(audio.paused,true);
 m.toggle();assert.equal(audio.paused,false);assert.equal(stored,'false');
 m.suspend();assert.equal(audio.paused,true);m.start();assert.equal(audio.paused,true);
 m.resume();assert.equal(audio.paused,false);
 const muted=createMusic(audio,{read:()=> 'true'});muted.start();assert.equal(audio.paused,true);
});
test('blocked music playback can retry without stopping gameplay',async()=>{
 let calls=0;const audio={paused:true,play(){calls++;return Promise.reject(new Error('autoplay blocked'));},pause(){},addEventListener(){}};
 const m=createMusic(audio);m.start();await Promise.resolve();m.start();await Promise.resolve();assert.equal(calls,2);
});
