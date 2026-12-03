'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {create}=require('../arena-audio-v299.js');
const manifest=require('../assets/audio-v299/manifest.js');

class Param{
 constructor(value=0){this.value=value;}
 cancelScheduledValues(){}
 setTargetAtTime(value){this.value=value;}
}
class AudioNode{
 constructor(){this.connections=[];this.gain=new Param();this.pan=new Param();this.playbackRate=new Param(1);}
 connect(node){this.connections.push(node);return node;}
 disconnect(){this.connections=[];}
}
class Context{
 constructor(){this.currentTime=1;this.state='running';this.sampleRate=44100;this.destination=new AudioNode();this.sources=[];}
 createGain(){return new AudioNode();}
 createStereoPanner(){return new AudioNode();}
 createBuffer(){return {duration:0};}
 createDynamicsCompressor(){const node=new AudioNode();for(const key of ['threshold','knee','ratio','attack','release'])node[key]=new Param();return node;}
 createBufferSource(){
  const source=new AudioNode();
  source.start=()=>this.sources.push(source);
  source.stop=()=>{source.stopped=true;source.onended?.();};
  return source;
 }
 decodeAudioData(bytes,done){const buffer={duration:1,file:new TextDecoder().decode(bytes)};done(buffer);return Promise.resolve(buffer);}
 close(){this.state='closed';return Promise.resolve();}
}
async function fixture(){
 let context;
 const audio=create({manifest,environment:{AudioContext:class extends Context{constructor(){super();context=this;}},
  random:()=>.5,fetch:async url=>({ok:true,arrayBuffer:async()=>new TextEncoder().encode(url).buffer})}});
 audio.setScene({active:true,crowd:false});await audio.unlock();
 return {audio,context};
}
const player={id:0,x:0,z:0};
const view={player,cameraYaw:Math.PI};
const aliveSources=context=>context.sources.filter(s=>s.buffer?.file&&!s.stopped);
const vocals=context=>aliveSources(context).filter(s=>/attack-breath|gladiator-hurt/.test(s.buffer.file));

test('combat distance bands include their exact outer boundary and silence beyond 20m',async()=>{
 const {audio,context}=await fixture();
 try{
  const samples=[[0,.60],[5,.60],[5.001,.40],[10,.40],[10.001,.20],[15,.20],[15.001,.10],[20,.10],[20.001,0]];
  for(const [distance,volume]of samples){
   audio.stop();context.currentTime+=1;
   const actor={id:1,x:distance,z:0},before=context.sources.length;
   assert.equal(audio.handle({type:'block',id:1},[player,actor],view),volume>0,'distance '+distance);
   if(volume)assert.ok(Math.abs(context.sources.at(-1).connections[0].gain.value-.78*volume)<1e-9,'gain at '+distance);
   else assert.equal(context.sources.length,before,'no distant source allocated');
  }
  audio.stop();
  audio.handle({type:'block',id:0},[player],view);
  assert.equal(context.sources.at(-1).connections[0].gain.value,.78,'player contact keeps full reference level');
  audio.stop();
  const diagonal={id:1,x:12,z:16};
  assert.equal(audio.handle({type:'block',id:1},[player,diagonal],view),true);
  assert.ok(Math.abs(context.sources.at(-1).connections[0].gain.value-.078)<1e-9,'distance is radial, not per-axis');
 }finally{audio.dispose();}
});

test('nearby gladiator voices cannot pile up and player reactions retain their own lane',async()=>{
 const {audio,context}=await fixture();
 try{
  const far={id:1,x:18,z:0},near={id:2,x:3,z:0},other={id:3,x:4,z:0};
  const fighters=[player,far,near,other];
  assert.equal(audio.handle({type:'special',id:1},fighters,view),true);
  const distantVoice=context.sources.at(-1);
  assert.equal(audio.handle({type:'special',id:2},fighters,view),true);
  assert.equal(distantVoice.stopped,true,'close threat preempts distant breath');
  assert.equal(audio.handle({type:'special',id:3},fighters,view),false,'equal-priority new speaker waits');
  assert.equal(vocals(context).length,1);
  assert.equal(audio.handle({type:'special',id:0},fighters,view),true,'player breath is not suppressed by an NPC');
  assert.equal(vocals(context).length,2,'only player plus one NPC vocal');
  const playerBreath=context.sources.at(-1);
  assert.equal(audio.handle({type:'hit',id:0,source:2,damage:25},fighters,view),true);
  assert.equal(playerBreath.stopped,true,'own hurt replaces own attack breath');
  assert.equal(vocals(context).length,2);
  assert.equal(audio.getStatus().played.flesh,1,'impact cue still plays beside the voice');
  for(let id=4;id<40;id++){
   const actor={id,x:4,z:0};
   audio.handle({type:'swing',id},[...fighters,actor],view);
   assert.ok(vocals(context).length<=2,'busy battle keeps vocal cap');
   assert.ok(audio.getStatus().voices<=8,'all sound sources remain bounded');
  }
  assert.equal(playerBreath.stopped,true);
  assert.ok(aliveSources(context).some(s=>/gladiator-hurt/.test(s.buffer.file)),'player reaction survives background attacks');
 }finally{audio.dispose();}
});

test('all three big cats roar on pounce without doubling a simultaneous tell',async()=>{
 const {audio,context}=await fixture();
 try{
  for(const species of ['lion','tiger','jaguar']){
   audio.stop();context.currentTime+=2;await audio.preload(species);
   const animal={id:1,x:5,z:0,animal:species};
   assert.equal(audio.handle({type:'animalPounce',id:1,target:0},[player,animal],view),true,species);
   assert.ok(context.sources.at(-1).buffer.file.includes(species+'-call-'),'existing '+species+' roar sample');
   const count=context.sources.length;
   assert.equal(audio.handle({type:'animalTell',id:1,target:0},[player,animal],view),false);
   assert.equal(context.sources.length,count,'one call for a pounce/tell pair');
  }
  audio.stop();
  const before=context.sources.length;
  assert.equal(audio.handle({type:'special',id:99},[player],view),false,'missing fighter cannot become a full-volume voice at player position');
  assert.equal(context.sources.length,before);
 }finally{audio.dispose();}
});
