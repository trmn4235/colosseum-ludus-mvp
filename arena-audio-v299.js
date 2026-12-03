/* Sampled arena sound. Audio is optional: unavailable files never delay combat. */
(function(root,factory){
  'use strict';
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.ArenaAudioV299=api;
})(typeof globalThis==='object'?globalThis:this,function(root){
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const finite=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
  const list=value=>Array.isArray(value)?value.filter(x=>typeof x==='string'&&x.length):[];
  const allFiles=group=>Object.values(group||{}).flatMap(list);
  function create(options={}){
    const manifest=options.manifest||{},env=options.environment||{};
    const AudioContext=env.AudioContext||root.AudioContext||root.webkitAudioContext;
    const fetchFile=env.fetch||root.fetch?.bind(root),random=env.random||Math.random;
    const later=env.setTimeout||root.setTimeout?.bind(root),cancel=env.clearTimeout||root.clearTimeout?.bind(root);
    const base=String(options.baseUrl||'assets/audio-v299/').replace(/\/?$/,'/');
    const maxVoices=clamp(Math.floor(options.maxVoices||8),4,20);
    const buffers=new Map(),pending=new Map(),failed=new Map(),active=new Set(),cooldowns=new Map(),lastClips=new Map(),requests=new Set();
    const scene={active:false,paused:false,hidden:false,crowd:true};
    const volume={effects:.78,crowd:.20};
    const played={};
    let enabled=options.enabled!==false,unlocked=false,disposed=false,context=null,buses=null,selected=null;
    let crowdVoice=null,loadGeneration=0,lastError='',startedCount=0;
    const common=manifest.common||{};
    const canPlay=()=>!disposed&&enabled&&unlocked&&context?.state==='running'&&scene.active&&!scene.paused&&!scene.hidden;
    const wanted=()=>new Set([...allFiles(common),...allFiles(manifest.animals?.[selected])]);
    const now=()=>finite(context?.currentTime);
    function setGain(node,value,time=.035){
      if(!node||!context)return;
      try{node.gain.cancelScheduledValues(now());node.gain.setTargetAtTime(value,now(),time);}
      catch{node.gain.value=value;}
    }
    function updateVolumes(){
      if(!buses)return;
      setGain(buses.effects,volume.effects);setGain(buses.crowd,volume.crowd);
      setGain(buses.master,enabled?0.8:0);
    }
    function release(voice){
      if(!active.delete(voice))return;
      if(crowdVoice===voice)crowdVoice=null;
      for(const node of voice.nodes){try{node.disconnect();}catch{}}
    }
    function stopVoice(voice){
      try{voice.source.stop();}catch{}
      release(voice);
    }
    function stop(){
      for(const voice of [...active])stopVoice(voice);
      cooldowns.clear();
    }
    function makeContext(){
      if(context)return context;
      if(!AudioContext)return null;
      context=new AudioContext({latencyHint:'interactive'});
      const effects=context.createGain(),crowd=context.createGain(),master=context.createGain(),limiter=context.createDynamicsCompressor();
      limiter.threshold.value=-9;limiter.knee.value=8;limiter.ratio.value=10;limiter.attack.value=.003;limiter.release.value=.16;
      effects.connect(master);crowd.connect(master);master.connect(limiter);limiter.connect(context.destination);
      buses={effects,crowd,master,limiter};updateVolumes();
      context.onstatechange=()=>{if(context.state!=='running')stop();else syncCrowd();};
      return context;
    }
    function decode(data){
      // Both callback-only WebKit and modern Promise implementations are supported.
      return new Promise((resolve,reject)=>{
        const result=context.decodeAudioData(data,resolve,reject);
        if(result?.then)result.then(resolve,reject);
      });
    }
    function load(file){
      if(buffers.has(file))return Promise.resolve();
      if(pending.has(file))return pending.get(file);
      const work=Promise.resolve().then(async()=>{
        let timer,controller;
        try{
          controller=typeof root.AbortController==='function'?new root.AbortController():null;
          if(controller)requests.add(controller);
          if(controller&&later)timer=later(()=>controller.abort(),15000);
          const url=/^(?:https?:|\/)/.test(file)?file:base+file;
          const response=await fetchFile(url,controller?{signal:controller.signal}:undefined);
          if(!response.ok)throw Error('HTTP '+response.status);
          const bytes=await response.arrayBuffer();
          if(disposed)return;
          const buffer=await decode(bytes);
          if(!disposed&&wanted().has(file)){buffers.set(file,buffer);failed.delete(file);}
        }catch(error){
          if(!disposed&&wanted().has(file)){lastError=String(error?.message||error);failed.set(file,lastError);}
        }finally{
          if(timer)cancel?.(timer);
          if(controller)requests.delete(controller);
          pending.delete(file);
        }
      });
      pending.set(file,work);
      return work;
    }
    function preload(species=selected){
      selected=Object.hasOwn(manifest.animals||{},species)?species:null;
      const needed=wanted();
      for(const file of buffers.keys())if(!needed.has(file))buffers.delete(file);
      for(const file of failed.keys())if(!needed.has(file))failed.delete(file);
      if(!enabled||!unlocked||!context||!fetchFile||disposed)return Promise.resolve(getStatus());
      const generation=++loadGeneration,queue=[...needed].filter(file=>!buffers.has(file));
      let cursor=0;
      const worker=async()=>{
        while(cursor<queue.length&&!disposed&&enabled&&generation===loadGeneration){
          await load(queue[cursor++]);
          syncCrowd();
        }
      };
      return Promise.all(Array.from({length:Math.min(3,queue.length)},worker)).then(()=>getStatus());
    }
    function unlock(){
      if(disposed||!enabled)return Promise.resolve(false);
      if(unlocked&&context?.state==='running')return Promise.resolve(true);
      try{
        const ctx=makeContext();if(!ctx)return Promise.resolve(false);
        // These calls must remain synchronous inside the trusted pointer/key handler.
        const resume=ctx.state==='running'?Promise.resolve():ctx.resume();
        const silent=ctx.createBufferSource();silent.buffer=ctx.createBuffer(1,1,ctx.sampleRate);
        silent.connect(buses.master);silent.onended=()=>{try{silent.disconnect();}catch{}};silent.start();
        unlocked=true;
        const loading=preload();
        return Promise.resolve(resume).then(()=>{syncCrowd();return loading;}).then(()=>ctx.state==='running').catch(error=>{
          lastError=String(error?.message||error);return false;
        });
      }catch(error){lastError=String(error?.message||error);return Promise.resolve(false);}
    }
    function choose(files,key){
      const ready=list(files).filter(file=>buffers.has(file));
      if(!ready.length)return null;
      const alternatives=ready.filter(file=>file!==lastClips.get(key));
      const candidates=alternatives.length?alternatives:ready;
      const file=candidates[Math.min(candidates.length-1,Math.floor(random()*candidates.length))];
      return file;
    }
    function play(files,kind,settings={}){
      if(!canPlay())return false;
      const bus=settings.bus||'effects';
      if(volume[bus]<=0)return false;
      const clock=now(),key=settings.key||kind;
      if(clock<(cooldowns.get(key)||0))return false;
      const file=choose(files,key);if(!file)return false;
      const priority=settings.priority??2;
      // Keep one nearby gladiator voice beside the player's own voice. An equal
      // or quieter new speaker waits for the current phrase; a more important
      // warning/reaction may replace it. Contact sounds use separate lanes.
      const mixed=settings.mixGroup?[...active].filter(voice=>voice.mixGroup===settings.mixGroup):[];
      if(mixed.some(voice=>voice.priority>priority||voice.priority===priority&&voice.voiceGroup!==settings.voiceGroup))return false;
      if(settings.voiceGroup){
        for(const voice of active)if(voice.voiceGroup===settings.voiceGroup){
          if(voice.priority>priority)return false;
          stopVoice(voice);
        }
      }
      for(const voice of mixed)stopVoice(voice);
      if(active.size>=maxVoices){
        const oldest=[...active].filter(v=>!v.loop&&v.priority<=priority).sort((a,b)=>a.priority-b.priority||a.at-b.at)[0];
        if(!oldest)return false;
        stopVoice(oldest);
      }
      let source,gain,panner;
      try{
        source=context.createBufferSource();source.buffer=buffers.get(file);source.loop=!!settings.loop;
        source.playbackRate.value=settings.loop?1:1+(random()-.5)*(settings.pitch??.07);
        gain=context.createGain();gain.gain.value=clamp(settings.gain??.7,0,1.5);
        source.connect(gain);
        if(context.createStereoPanner&&Number.isFinite(settings.pan)){
          panner=context.createStereoPanner();panner.pan.value=clamp(settings.pan,-.8,.8);gain.connect(panner);panner.connect(buses[bus]);
        }else gain.connect(buses[bus]);
        const voice={source,nodes:[source,gain,...(panner?[panner]:[])],kind,file,priority,at:clock,loop:!!settings.loop,voiceGroup:settings.voiceGroup,mixGroup:settings.mixGroup};
        source.onended=()=>release(voice);active.add(voice);
        // A short flight layer follows the bow release; scheduled nodes still belong
        // to active, so pause/mute/disposal cancels them before they can sound.
        if(settings.delay)source.start(clock+clamp(settings.delay,0,.12));else source.start();
        lastClips.set(key,file);cooldowns.set(key,clock+(settings.cooldown||0));
        played[kind]=(played[kind]||0)+1;startedCount++;
        if(settings.loop)crowdVoice=voice;
        return true;
      }catch(error){
        lastError=String(error?.message||error);
        const voice=[...active].find(v=>v.source===source);if(voice)stopVoice(voice);
        else for(const node of [source,gain,panner]){try{node?.disconnect();}catch{}}
        return false;
      }
    }
    function syncCrowd(){
      const allowed=canPlay()&&scene.crowd&&volume.crowd>0;
      if(!allowed&&crowdVoice)stopVoice(crowdVoice);
      if(allowed&&!crowdVoice)play(common.crowd,'crowd',{bus:'crowd',loop:true,gain:.65,priority:10});
    }
    function setEnabled(value){
      if(enabled===!!value)return enabled;
      enabled=!!value;updateVolumes();
      if(!enabled){loadGeneration++;stop();}
      else if(unlocked){void preload();syncCrowd();}
      return enabled;
    }
    function setVolumes(values={}){
      for(const key of ['effects','crowd'])if(Number.isFinite(values[key]))volume[key]=clamp(values[key],0,1);
      updateVolumes();syncCrowd();return {...volume};
    }
    function setScene(values={}){
      for(const key of ['active','paused','hidden','crowd'])if(Object.hasOwn(values,key))scene[key]=!!values[key];
      if(!canPlay())stop();else syncCrowd();
    }
    function spatial(actor,player,cameraYaw){
      if(!actor)return null;
      if(!player||actor===player||actor.id!=null&&actor.id===player.id)return {gain:1,pan:0,near:true,distance:0};
      const dx=finite(actor.x)-finite(player.x),dz=finite(actor.z)-finite(player.z),distance=Math.hypot(dx,dz);
      if(distance>20)return null;
      const gain=distance<=5?.60:distance<=10?.40:distance<=15?.20:.10;
      // cameraYaw is the player's camera forward heading in arena.html.
      const right=-Math.cos(cameraYaw)*dx+Math.sin(cameraYaw)*dz;
      return {gain,pan:clamp(right/Math.max(3,distance),-.75,.75),near:distance<=5,distance};
    }
    function handle(event,fighters=[],view={}){
      if(!event||!canPlay())return false;
      const actor=event.survivalFighter||(fighters[event.id]?.id===event.id?fighters[event.id]:fighters.find(f=>f?.id===event.id));
      const playerId=view.player??0;
      const player=typeof playerId==='object'?playerId:(fighters[playerId]?.id===playerId?fighters[playerId]:fighters.find(f=>f?.id===playerId));
      const source=fighters[event.source]?.id===event.source?fighters[event.source]:fighters.find(f=>f?.id===event.source);
      const location=event.type==='arrowimpact'&&Number.isFinite(event.point?.x)&&Number.isFinite(event.point?.z)
        ?{x:event.point.x,z:event.point.z}:actor||(event.type==='finish'?player:null);
      const pos=spatial(location,player,finite(view.cameraYaw,Math.PI));if(!pos)return false;
      const id=actor?.id??event.id??0,self=id===player?.id;
      const personal=self||event.source===player?.id||event.target===player?.id;
      const priority=personal?6:pos.distance<=5?4:pos.distance<=10?3:pos.distance<=15?2:1;
      const level=(name,fallback)=>finite(manifest.levels?.[name],fallback);
      const arrowImpact=event.projectile==='arrow'&&list(common.arrowHit).some(file=>buffers.has(file));
      const opts=(name,gain=.7,cooldown=.09,extra={})=>({gain:gain*pos.gain,pan:pos.pan,key:name+':'+id,cooldown,priority,...extra});
      const effect=(name,gain,cooldown,extra)=>play(common[name],name,opts(name,gain,cooldown,extra));
      const voice=(kind)=>{
        if(actor?.animal)return play(manifest.animals?.[actor.animal]?.[kind],actor.animal+'-'+kind,
          opts('voice-'+kind,level(actor.animal+(kind==='hurt'?'Hurt':'Call'),kind==='hurt'?.85:.9),kind==='hurt'?.45:1.35,{voiceGroup:'voice:'+id,priority:kind==='hurt'?priority+1:priority,pitch:.045}));
        return effect(kind==='hurt'?'hurt':'attack',kind==='hurt'?.7:.5,kind==='hurt'?.40:self?.28:.75,
          {voiceGroup:'voice:'+id,mixGroup:self?'player-voice':'nearby-gladiator-voice',priority:kind==='hurt'?priority+1:priority});
      };
      switch(event.type){
        case 'animalIntro':case 'animalTell':case 'animalPounce':return actor?.animal?voice('call'):false;
        case 'bowdraw':return effect('bowDraw',level('bowDraw',.28),.28,{voiceGroup:'bow:'+id,pitch:.035});
        case 'bowshot':{
          const release=effect('bowRelease',level('bowRelease',.55),.25,{voiceGroup:'bow:'+id,pitch:.035});
          const flight=effect('arrowFlight',level('arrowFlight',.24),.25,{delay:.06,priority:priority-1,pitch:.045});
          return release||flight;
        }
        case 'arrowimpact':{
          if(!['flesh','shield','ground','ally'].includes(event.surface))return false;
          const surfaceGain=event.surface==='ground'?.48:event.surface==='ally'?.58:event.surface==='shield'?1.15:1;
          return effect('arrowHit',level('arrowHit',.55)*surfaceGain,.065,{pitch:.04});
        }
        case 'swing':{
          if(actor?.animal)return false;
          const swish=effect('swing',event.heavy?.65:.45,.12,{priority:priority-1});
          const breath=voice('attack');return swish||breath;
        }
        case 'netthrow':return effect('swing',.42,.12,{priority:priority-1});
        case 'special':return !actor?.animal&&voice('attack');
        case 'dodge':return !actor?.animal&&effect('roll',.65,.38);
        case 'hit':{
          if(!(event.damage>0))return false;
          const impact=!arrowImpact&&effect(event.metal&&!source?.animal?'metal':'flesh',.78,.075);
          const hurt=voice('hurt');
          if(event.critical&&pos.near&&scene.crowd)play(common.cheer,'cheer',{bus:'crowd',gain:.45,cooldown:8,key:'cheer',priority:1});
          return impact||hurt;
        }
        case 'block':case 'bashhit':return !arrowImpact&&effect('shield',event.heavy?.95:.78,.10);
        case 'parry':return !arrowImpact&&effect(event.perfect?'shield':'metal',.85,.10);
        case 'knockdown':return effect('flesh',.65,.18);
        case 'finish':return scene.crowd&&play(common.cheer,'cheer',{bus:'crowd',gain:.65,cooldown:5,key:'cheer',priority:3});
        default:return false;
      }
    }
    function getStatus(){
      return {enabled,unlocked,state:context?.state||'locked',selected,scene:{...scene},volumes:{...volume},
        loaded:[...buffers.keys()],loading:pending.size,failed:[...failed].map(([file,error])=>({file,error})),
        voices:active.size,maxVoices,crowd:!!crowdVoice,started:startedCount,played:{...played},lastError,disposed};
    }
    function dispose(){
      if(disposed)return;
      disposed=true;loadGeneration++;stop();buffers.clear();lastClips.clear();
      for(const controller of requests)controller.abort();requests.clear();
      if(context){context.onstatechange=null;try{Promise.resolve(context.close()).catch(()=>{});}catch{}}
      for(const node of Object.values(buses||{})){try{node.disconnect();}catch{}}
    }
    return Object.freeze({unlock,preload,setEnabled,setVolumes,setScene,handle,stop,dispose,getStatus});
  }
  return Object.freeze({version:299,create});
});
