'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const previous=require('../assets/audio-v299/manifest.js');
const oldSnapshot=JSON.stringify(previous);
const manifest=require('../assets/audio-v300/manifest.js');
const sourceManifest=require('../assets/audio-v300/manifest.json');
const {create}=require('../arena-audio-v299.js');

class Param{constructor(value=0){this.value=value;}cancelScheduledValues(){}setTargetAtTime(value){this.value=value;}}
class Node{
 constructor(){this.connections=[];this.gain=new Param();this.pan=new Param();this.playbackRate=new Param(1);}
 connect(node){this.connections.push(node);return node;}disconnect(){this.connections=[];}
}
class Context{
 static latest;
 constructor(){this.currentTime=1;this.state='suspended';this.sampleRate=44100;this.destination=new Node();this.sources=[];Context.latest=this;}
 createGain(){return new Node();}createStereoPanner(){return new Node();}
 createDynamicsCompressor(){const node=new Node();for(const k of ['threshold','knee','ratio','attack','release'])node[k]=new Param();return node;}
 createBuffer(){return {duration:.00002};}
 createBufferSource(){const source=new Node();source.start=at=>{source.at=at??this.currentTime;this.sources.push(source);};source.stop=()=>{source.stopped=true;source.onended?.();};return source;}
 decodeAudioData(bytes,done){const buffer={duration:1,file:new TextDecoder().decode(bytes)};done(buffer);return Promise.resolve(buffer);}
 resume(){this.state='running';this.onstatechange?.();return Promise.resolve();}close(){this.state='closed';return Promise.resolve();}
}
const files=group=>Object.values(group).flat();
const base=path.resolve(__dirname,'../assets/audio-v299');
const requested=[];
const audio=create({manifest,environment:{AudioContext:Context,random:()=>.5,fetch:async url=>{
 requested.push(url);return {ok:true,arrayBuffer:async()=>new TextEncoder().encode(url).buffer};
}}});
const player={id:0,x:0,z:0},archer={id:1,x:2,z:-3,archerV300:true},beast={id:2,x:0,z:-3,animal:'rhino'};
const fighters=[player,archer,beast],view={player,cameraYaw:Math.PI};
const event=e=>audio.handle(e,fighters,view);

(async()=>{
 assert.equal(manifest.version,300);assert.equal(previous.version,299);
 assert.equal(JSON.stringify(previous),oldSnapshot,'extension does not mutate the old manifest');
 for(const [key,value]of Object.entries(previous.common))assert.deepEqual(manifest.common[key],value);
 for(const [key,value]of Object.entries(previous.animals))assert.deepEqual(manifest.animals[key],value);
 assert.equal(Object.keys(manifest.animals).length,9);
 const extras=[];
 for(const [species,group]of Object.entries(sourceManifest.animals)){
  const relative=Object.fromEntries(Object.entries(group).map(([k,v])=>[k,v.map(f=>'../audio-v300/'+f)]));
  assert.deepEqual(manifest.animals[species],relative);extras.push(...files(relative));
 }
 for(const [from,to]of Object.entries({draw:'bowDraw',release:'bowRelease',flight:'arrowFlight',hit:'arrowHit'})){
  const relative=sourceManifest.archer[from].map(f=>'../audio-v300/'+f);
  assert.deepEqual(manifest.common[to],relative);extras.push(...relative);
 }
 assert.equal(extras.length,13);
 for(const file of extras)assert.ok(fs.statSync(path.resolve(base,file)).size>100,'referenced audio exists: '+file);
 audio.setScene({active:true,crowd:false});await audio.preload('rhino');
 assert.equal(requested.length,0,'new assets remain gesture-gated');await audio.unlock();
 assert.equal(audio.getStatus().loaded.length,files(manifest.common).length+3);
 assert.ok(!requested.some(f=>/hyena|crocodile|lion-call/.test(f)),'only selected species requested');
 for(const species of ['rhino','hyena','crocodile']){
  audio.stop();await audio.preload(species);beast.animal=species;Context.latest.currentTime+=2;
  assert.equal(event({type:'animalTell',id:2}),true);
  assert.equal(event({type:'hit',id:2,source:0,damage:10}),true);
  assert.equal(audio.getStatus().played[species+'-call'],1);assert.equal(audio.getStatus().played[species+'-hurt'],1);
 }
 assert.equal(new Set(requested.filter(f=>f.includes('../audio-v300/'))).size,13,'all nine species additions and four archer files load across selections');
 assert.equal(audio.getStatus().loaded.filter(f=>f.includes('../audio-v300/animals/')).length,3,'previous species buffers are released');

 audio.stop();Context.latest.currentTime+=2;
 assert.equal(event({type:'bowdraw',id:1,target:0}),true);
 assert.equal(event({type:'bowdraw',id:1,target:0}),false,'draw is throttled');
 assert.equal(audio.getStatus().played.bowDraw,1);
 Context.latest.currentTime+=.83;
 assert.equal(event({type:'bowshot',id:1,target:0}),true);
 assert.equal(audio.getStatus().played.bowRelease,1);assert.equal(audio.getStatus().played.arrowFlight,1);
 const flight=Context.latest.sources.at(-1);
 assert.ok(flight.buffer.file.endsWith('/archer/arrow-flight-1.mp3'));
 assert.ok(Math.abs(flight.at-Context.latest.currentTime-.06)<1e-7,'flight follows release on audio clock');
 assert.equal(event({type:'bowshot',id:1,target:0}),false,'release and flight do not repeat in same frame');
 audio.setScene({paused:true});assert.equal(flight.stopped,true,'pause cancels scheduled flight');
 assert.equal(audio.getStatus().voices,0);assert.equal(event({type:'bowdraw',id:1,target:0}),false);
 audio.setScene({paused:false});

 const bodyBefore=audio.getStatus().played.flesh||0,metalBefore=audio.getStatus().played.metal||0;
 assert.equal(event({type:'hit',id:0,source:1,damage:10,metal:true,projectile:'arrow'}),true);
 assert.equal(audio.getStatus().played.hurt,1,'arrow damage retains gladiator hurt voice');
 assert.equal(audio.getStatus().played.flesh||0,bodyBefore);assert.equal(audio.getStatus().played.metal||0,metalBefore,'generic hit does not double arrow impact');
 assert.equal(event({type:'block',id:0,source:1,projectile:'arrow'}),false,'generic shield event does not double arrow impact');
 for(const surface of ['flesh','shield','ground','ally']){
  Context.latest.currentTime+=.1;
  assert.equal(event({type:'arrowimpact',id:0,source:1,target:0,point:{x:.25,z:0},surface}),true);
 }
 assert.equal(audio.getStatus().played.arrowHit,4);
 assert.equal(event({type:'arrowimpact',id:0,source:1,point:{x:.25,z:0},surface:'flesh'}),false,'duplicate impact throttled');
 assert.equal(event({type:'arrowimpact',id:0,source:1,point:{x:.25,z:0},surface:'miss'}),false,'dodge miss has no impact');
 Context.latest.currentTime+=1;archer.x=50;
 assert.equal(event({type:'arrowimpact',id:1,source:1,point:{x:1,z:0},surface:'ground'}),true,'impact is located at arrow point, not distant shooter');
 Context.latest.currentTime+=1;
 assert.equal(event({type:'arrowimpact',id:0,source:1,point:{x:30,z:0},surface:'ground'}),false,'distant impact is quiet even when event actor is player');
 audio.setEnabled(false);assert.equal(audio.getStatus().voices,0);assert.equal(event({type:'bowshot',id:1}),false);audio.dispose();

 const legacy=create({manifest:previous,environment:{AudioContext:Context,fetch:async url=>({ok:true,arrayBuffer:async()=>new TextEncoder().encode(url).buffer})}});
 legacy.setScene({active:true,crowd:false});await legacy.unlock();
 assert.equal(legacy.handle({type:'bowshot',id:0},[player],view),false,'old manifest without V300 stays valid');
 assert.equal(legacy.handle({type:'hit',id:0,source:1,damage:10,projectile:'arrow'},[player,archer],view),true);
 assert.equal(legacy.getStatus().played.flesh,1,'old manifest keeps generic impact fallback');legacy.dispose();
 console.log('V300 audio: additive manifest, 13 asset paths, selected-species loading, all bow phases, impact deduplication/location and pause/mute passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
