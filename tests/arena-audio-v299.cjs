'use strict';
const assert=require('node:assert/strict');
const {create}=require('../arena-audio-v299.js');

class Param{
 constructor(value=0){this.value=value;}
 cancelScheduledValues(){}
 setTargetAtTime(value){this.value=value;}
}
class Node{
 constructor(){this.connections=[];this.gain=new Param();this.pan=new Param();this.playbackRate=new Param(1);}
 connect(node){this.connections.push(node);return node;}
 disconnect(){this.connections=[];}
}
class MockAudioContext{
 static instances=[];
 constructor(){this.currentTime=1;this.state='suspended';this.sampleRate=44100;this.destination=new Node();this.sources=[];this.resumes=0;MockAudioContext.instances.push(this);}
 createGain(){return new Node();}
 createDynamicsCompressor(){const node=new Node();for(const k of ['threshold','knee','ratio','attack','release'])node[k]=new Param();return node;}
 createStereoPanner(){return new Node();}
 createBuffer(){return {duration:.00002};}
 createBufferSource(){
  const source=new Node();source.start=()=>{source.started=true;this.sources.push(source);};
  source.stop=()=>{source.stopped=true;source.onended?.();};return source;
 }
 decodeAudioData(bytes,success){const buffer={duration:1,file:Buffer.from(bytes).toString()};success(buffer);return Promise.resolve(buffer);}
 resume(){this.resumes++;this.state='running';this.onstatechange?.();return Promise.resolve();}
 close(){this.state='closed';return Promise.resolve();}
}
const manifest={common:{
 swing:['swing1.mp3','swing2.mp3'],attack:['attack1.mp3','attack2.mp3'],hurt:['hurt1.mp3','hurt2.mp3'],
 roll:['roll1.mp3','roll2.mp3'],flesh:['body1.mp3','body2.mp3'],metal:['metal1.mp3','metal2.mp3'],
 shield:['shield1.mp3','shield2.mp3'],crowd:['crowd.mp3'],cheer:['cheer.mp3']
},animals:{lion:{call:['lion-call.mp3'],hurt:['lion-hurt.mp3']},elephant:{call:['elephant-call.mp3'],hurt:['elephant-hurt.mp3']}}};
function fixture(extra={}){
 const requests=[];let failures=new Set();
 const audio=create({manifest,baseUrl:'/audio/',environment:{AudioContext:MockAudioContext,random:()=>.2,
  fetch:async url=>{requests.push(url);return {ok:!failures.has(url),status:failures.has(url)?503:200,arrayBuffer:async()=>new TextEncoder().encode(url).buffer};}},...extra});
 return {audio,requests,fail:(...urls)=>{failures=new Set(urls);},get context(){return MockAudioContext.instances.at(-1);}};
}
const player={id:0,x:0,z:0,hp:100},lion={id:1,x:1,z:-3,hp:100,animal:'lion'},foe={id:2,x:2,z:-1,hp:100};
const fighters=[player,lion,foe];
const view={player,cameraYaw:Math.PI};
async function ready(f,species='lion'){
 f.audio.setScene({active:true});await f.audio.preload(species);await f.audio.unlock();
}

(async()=>{
 const f=fixture(),a=f.audio;
 await a.preload('lion');a.setScene({active:true});
 assert.equal(f.requests.length,0,'no sound network or AudioContext before gesture');
 assert.equal(a.handle({type:'swing',id:0},fighters,view),false);
 const unlock=a.unlock();
 assert.equal(f.context.resumes,1,'resume is synchronous in gesture handler');
 await unlock;
 const afterUnlock={sources:f.context.sources.length,requests:f.requests.length};
 await a.unlock();a.setEnabled(true);
 assert.deepEqual({sources:f.context.sources.length,requests:f.requests.length},afterUnlock,'repeated input/unchanged settings do not create sources or reload');
 assert.ok(f.requests.some(x=>x.includes('lion-call')));
 assert.ok(!f.requests.some(x=>x.includes('elephant')),'only selected species loads');
 assert.equal(a.getStatus().crowd,true,'crowd starts once after decode');
 const initial=a.getStatus().started;
 assert.equal(a.handle({type:'swing',id:0},fighters,view),true);
 assert.equal(a.getStatus().started,initial+2,'swing has swish and breath');
 assert.equal(a.getStatus().played.flesh,undefined,'a miss never makes contact sound');
 a.handle({type:'swing',id:0},fighters,view);
 assert.equal(a.getStatus().started,initial+2,'per-actor cooldown prevents duplicate frame events');
 f.context.currentTime+=.6;
 a.handle({type:'swing',id:0},fighters,view);
 const swishes=f.context.sources.filter(s=>s.buffer?.file?.includes('swing'));
 assert.equal(swishes.length,2);assert.notEqual(swishes[0].buffer.file,swishes[1].buffer.file,'same actor does not immediately repeat a clip');
 a.handle({type:'animalTell',id:1},fighters,view);
 const call=f.context.sources.at(-1);assert.ok(call.buffer.file.includes('lion-call'));
 a.handle({type:'hit',id:1,source:0,damage:10},fighters,view);
 assert.equal(call.stopped,true,'damage reaction can interrupt a long animal call');
 assert.equal(a.getStatus().played['lion-hurt'],1);
 a.handle({type:'parry',id:0,source:2,perfect:false},fighters,view);
 assert.equal(a.getStatus().played.metal,1,'weapon parry uses metal');
 a.handle({type:'parry',id:0,source:2,perfect:true},fighters,view);
 assert.equal(a.getStatus().played.shield,1,'perfect shield parry uses shield impact');
 f.context.currentTime+=.6;
 const clangs=a.getStatus().played.metal;
 a.handle({type:'hit',id:0,source:1,damage:10,metal:true},fighters,view);
 assert.equal(a.getStatus().played.metal,clangs,'animal teeth/claws on armor do not clang like swords');
 assert.equal(a.getStatus().played.hurt,1);
 assert.equal(a.handle({type:'hit',id:1,source:0,damage:0},fighters,view),false);
 a.handle({type:'dodge',id:0},fighters,view);
 assert.equal(a.getStatus().played.roll,1);
 assert.equal(a.handle({type:'evadeStart',id:0,kind:'stepLeft'},fighters,view),false,'sidestep is not a roll');
 const prior=a.getStatus().started;
 a.handle({type:'hit',id:8,source:0,damage:20},[...fighters,{id:8,x:99,z:99}],view);
 assert.equal(a.getStatus().started,prior,'distant combat is silent');
 a.setScene({paused:true});assert.equal(a.getStatus().voices,0);assert.equal(a.getStatus().crowd,false);
 assert.equal(a.handle({type:'swing',id:0},fighters,view),false);
 a.setScene({paused:false});assert.equal(a.getStatus().voices,1,'only one ambience loop resumes');
 a.setScene({hidden:true});assert.equal(a.getStatus().voices,0);
 a.setScene({hidden:false});assert.equal(a.getStatus().voices,1);
 f.context.state='interrupted';f.context.onstatechange();
 assert.equal(a.getStatus().voices,0,'iOS interruption silences outstanding voices');
 await a.unlock();assert.equal(f.context.resumes,2,'next trusted gesture resumes interrupted context');
 assert.equal(a.getStatus().voices,1,'gesture recovery starts exactly one crowd loop');
 a.setVolumes({crowd:0});assert.equal(a.getStatus().crowd,false);
 a.setVolumes({crowd:.3,effects:0});assert.equal(a.getStatus().crowd,true);
 assert.equal(a.handle({type:'swing',id:0},fighters,view),false);
 a.setEnabled(false);assert.equal(a.getStatus().voices,0);
 const before=f.requests.length;await a.preload('elephant');assert.equal(f.requests.length,before,'muted preload performs no requests');
 a.setEnabled(true);await a.preload('elephant');
 assert.ok(a.getStatus().loaded.some(x=>x.includes('elephant')));
 assert.ok(!a.getStatus().loaded.some(x=>x.includes('lion')),'previous species buffers are released');
 a.setScene({active:false});assert.equal(a.getStatus().voices,0,'result screen silences crowd');
 a.dispose();assert.equal(a.getStatus().disposed,true);assert.equal(f.context.state,'closed');

 const cap=fixture({maxVoices:6});await ready(cap);cap.audio.setScene({crowd:false});
 for(let id=1;id<30;id++){
  const actor={id,x:1,z:1};cap.audio.handle({type:'hit',id,source:0,damage:2},[player,actor],view);
  assert.ok(cap.audio.getStatus().voices<=6,'busy arena bounded source count');
 }
 assert.ok(cap.audio.getStatus().started>6,'nearby impacts replace old low priority voices');cap.audio.dispose();

 const retry=fixture();retry.fail('/audio/lion-call.mp3');await ready(retry);
 assert.equal(retry.audio.getStatus().failed.length,1,'one bad download does not reject all sounds');
 assert.equal(retry.audio.handle({type:'animalTell',id:1},fighters,view),false,'unloaded event is dropped, never queued');
 const oldStarted=retry.audio.getStatus().started;
 retry.fail();await retry.audio.preload('lion');
 assert.equal(retry.audio.getStatus().failed.length,0,'explicit preload retries failed files');
 assert.equal(retry.audio.getStatus().started,oldStarted,'recovered sound does not replay stale event');
 assert.equal(retry.audio.handle({type:'animalTell',id:1},fighters,view),true);retry.audio.dispose();

 const missing=create({manifest,environment:{AudioContext:()=>{throw Error('unavailable');}}});
 assert.equal(await missing.unlock(),false,'unsupported context is nonfatal');missing.dispose();
 console.log('V299 audio: gesture/load gating, event mapping, variants, distance, bounded voices, pause/mute/result cleanup and failed-asset retry passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
