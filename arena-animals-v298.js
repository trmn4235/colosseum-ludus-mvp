(function(root){
'use strict';

const mode='animals';
const selectionKey='colosseum:animal-practice:v298';
const baseSpecies={
  lion:{name:'Aslan',hp:98,height:1.33,gait:[1.16,7.74],width:.34,halfLength:.81,speed:4.1,walk:1.9,turn:5.6,armor:1,near:1.48,rest:.54,attacks:['swipe','bite']},
  tiger:{name:'Kaplan',hp:106,height:1.25,gait:[.67,7.03],width:.35,halfLength:.76,speed:4.5,walk:1.9,turn:5.3,armor:1.04,near:1.47,rest:.60,attacks:['bite','swipe']},
  jaguar:{name:'Jaguar',hp:83,height:.96,gait:[.77,4.70],width:.27,halfLength:.62,speed:4.8,walk:1.7,turn:6.7,armor:.97,near:1.20,rest:.44,attacks:['swipe','bite']},
  elephant:{name:'Fil',hp:210,height:2.75,gait:[1.27,4.43],width:.79,halfLength:1.47,speed:2.9,walk:1.55,turn:2.3,armor:1.23,near:2.60,rest:.92,attacks:['trunkWhip','sweep','trunkWhip','charge']},
  boar:{name:'Yaban domuzu',hp:88,height:.88,gait:[.66,1.88],width:.27,halfLength:.57,speed:3.9,walk:1.25,turn:3.0,armor:1.08,near:1.23,rest:.66,attacks:['charge','bite']},
  bear:{name:'Ayı',hp:145,height:1.66,gait:[.98,7.68],width:.51,halfLength:.82,speed:3.55,walk:1.65,turn:4.0,armor:1.13,near:1.8,rest:.77,attacks:['swipe','charge']},
  rhino:{name:'Gergedan',hp:170,height:1.65,gait:[1.65,2.23],width:.55,halfLength:1.25,speed:3.7,walk:1.65,turn:2.4,armor:1.18,near:2.1,rest:.90,attacks:['horn','charge'],assetPath:'assets/animals-v300/rhino.glb'},
  hyena:{name:'Sırtlan',hp:76,height:.95,gait:[.90,3.15],width:.23,halfLength:.52,speed:4.0,walk:1.45,turn:6.3,armor:.96,near:1.20,rest:.50,attacks:['bite'],assetPath:'assets/animals-v300/hyena.glb'},
  crocodile:{name:'Timsah',hp:125,height:.42,gait:[.74,1.75],width:.38,halfLength:.72,speed:2.0,walk:.80,turn:2.6,armor:1.20,near:1.70,rest:.85,attacks:['bite','stomp'],assetPath:'assets/animals-v300/crocodile.glb'}
};
// Scaling is applied once to the model, combat envelope, and sampled attack paths.
const tuning={
  lion:{scale:2.5,speedScale:1.35,walkScale:1.35,turn:7.2,rest:.36,pounce:true},
  tiger:{scale:2.5,speedScale:1.35,walkScale:1.35,turn:7.2,rest:.36,pounce:true,damage:25},
  jaguar:{scale:2,speedScale:2,walkScale:2,pounce:true},
  elephant:{scale:3,hp:1000,netDamage:40},
  bear:{scale:2.5,speedScale:2,walkScale:2,netDamage:30,knockback:1},
  hyena:{scale:2,speedScale:2,walkScale:2},
  boar:{scale:2,speedScale:2,walkScale:2}
};
const species=Object.freeze(Object.fromEntries(Object.entries(baseSpecies).map(([key,base])=>{
  const change=tuning[key]||{},scale=change.scale||1;
  return [key,Object.freeze({...base,...change,scale,height:base.height*scale,width:base.width*scale,
    halfLength:base.halfLength*scale,near:base.near*scale,speed:base.speed*(change.speedScale||1),
    walk:base.walk*(change.walkScale||1),gait:base.gait.map(v=>v*scale)})];
})));
const own=(o,k)=>Object.hasOwn(o,k);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const turn=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const mix=(a,b,t)=>a+(b-a)*t;
const advance=(f,distance)=>{
  f.x+=Math.sin(f.angle)*distance;
  f.z+=Math.cos(f.angle)*distance;
};

function prepareSelection(storage,speciesId,gladiator,items){
  if(!own(species,speciesId)||!gladiator?.class||!Array.isArray(items))throw Error('Hazırlık seçimini kontrol et.');
  storage.setItem(selectionKey,JSON.stringify({speciesId,gladiator,items}));
}

function practiceTicket(storage,classes){
  try{
    const selection=JSON.parse(storage.getItem(selectionKey)||'null');
    if(!own(species,selection?.speciesId)||!own(classes,selection?.gladiator?.class)||!Array.isArray(selection.items))return null;
    return {mode,animal:selection.speciesId,snapshot:{gladiator:selection.gladiator,items:selection.items}};
  }catch{
    return null;
  }
}

function setup(combat,key){
  const spec=species[key];
  const [player,animal]=combat.fighters;
  combat.fighters=[player,animal];
  combat.allowDrops=false;
  Object.assign(player,{x:0,z:4.5,angle:Math.PI,team:0});
  Object.assign(animal,{
    animal:key, name:spec.name, x:0,z:-2.1,angle:0,team:1,
    hp:spec.hp,maxHp:spec.hp,defenseBonus:spec.armor,target:0,
    weapon:null,offhand:null,leftGear:null,shield:false,helmet:false,chest:false,
    greaves:false,shoulders:false,attackIndex:0,cooldown:spec.pounce?.2:1.25,
    animalPounce:null,animalAirborne:false,animalLift:0,nextPounce:0
  });
}

function selectedTarget(combat,f){
  const current=combat.fighters.find(v=>v.id===f.target);
  if(combat.enemy(f,current))return current;
  const story=typeof combat.storyGXTargetV302==='function'?combat.storyGXTargetV302(f):null;
  if(combat.enemy(f,story))return story;
  return combat.fighters.filter(v=>combat.enemy(f,v)).sort((a,b)=>
    Math.hypot(a.x-f.x,a.z-f.z)-Math.hypot(b.x-f.x,b.z-f.z))[0]||null;
}

const strikeCache=new Map();
function strikeFor(key,name){
  const cacheKey=key+':'+name;
  if(strikeCache.has(cacheKey))return strikeCache.get(cacheKey);
  if(name==='pounce')return {name:'Üzerine atlama',start:.64,end:.64,duration:.92,reach:5,damage:species[key].damage??strikeFor(key,'bite').damage};
  const raw=root.ArenaAnimalStrikesV298[key][name],spec=species[key],scale=spec.scale;
  const samples=raw.samples.map(p=>p.map(v=>v*scale));
  // The elephant's original reach was shorter than its sampled trunk. Use the
  // actual front of the animated trunk so the enlarged animal does not overshoot.
  const reach=key==='elephant'&&name!=='charge'?Math.max(raw.reach*scale,...samples.map(p=>Math.hypot(p[0],p[2]))):raw.reach*scale;
  const result={...raw,samples,radius:raw.radius*scale,reach,lunge:raw.lunge*scale,
    damage:spec.netDamage??spec.damage??raw.damage,aimOffset:key==='elephant'&&name==='charge'?.24:0};
  strikeCache.set(cacheKey,result);return result;
}

function startPounce(combat,f,v){
  const distance=Math.hypot(v.x-f.x,v.z-f.z),stop=minimumDistance(f,v);
  const travel=Math.max(0,distance-stop+.12);
  f.angle=Math.atan2(v.x-f.x,v.z-f.z);
  Object.assign(f,{action:'animalAttack',timer:0,duration:.92,hitTime:.64,animalStrike:'pounce',
    strikeConnected:false,hitDone:false,animalAirborne:false,animalLift:0,nextPounce:combat.time+4.2,
    animalPounce:{x:f.x,z:f.z,dx:Math.sin(f.angle),dz:Math.cos(f.angle),travel,target:v.id}});
  combat.emit('animalTell',{id:f.id,name:'Üzerine atlama',pounce:true});
  combat.emit('animalPounce',{id:f.id,target:v.id});
}

function botStep(combat,f,dt){
  const player=selectedTarget(combat,f);
  f.target=player?.id??null;
  const spec=species[f.animal];
  f.animalAirborne=false;f.animalLift=0;
  if(!combat.enemy(f,player))return;
  const dx=player.x-f.x,dz=player.z-f.z;
  const distance=Math.hypot(dx,dz);
  const direction=Math.atan2(dx,dz);
  const key=f.animal==='elephant'&&distance<8.5?'charge':spec.attacks[f.attackIndex%spec.attacks.length];
  const strike=strikeFor(f.animal,key);
  const aim=direction-(strike.aimOffset||0);
  f.angle+=clamp(turn(aim,f.angle),-spec.turn*dt,spec.turn*dt);
  const facing=Math.abs(turn(aim,f.angle));
  if(spec.pounce&&distance<=5&&distance>minimumDistance(f,player)+.3&&facing<.36&&
      f.cooldown===0&&combat.time>=(f.nextPounce||0)){
    startPounce(combat,f,player);return;
  }
  if(distance<=strike.reach&&facing<(strike.aimOffset?.06:.36)&&f.cooldown===0){
    Object.assign(f,{action:'animalAttack',timer:0,duration:strike.duration,hitTime:strike.start,
      animalStrike:key,strikeConnected:false,hitDone:false,animalPounce:null});
    f.attackIndex++;
    combat.emit('animalTell',{id:f.id,name:strike.name});
    return;
  }
  if(facing>1.12)return;
  const flank=f.cooldown>0&&distance<spec.near+.22;
  if(flank&&!['elephant','boar','rhino','crocodile'].includes(f.animal)){
    const sign=f.attackIndex%2?1:-1;
    f.x+=Math.cos(direction)*sign*spec.walk*.65*dt;
    f.z-=Math.sin(direction)*sign*spec.walk*.65*dt;
    f.gaitSpeed=spec.walk*.65;
    f.move=.32;
    return;
  }
  if(distance<=Math.min(spec.near,strike.reach-.10))return;
  const speed=distance>strike.reach+1?spec.speed:spec.walk;
  const travel=Math.max(0,Math.min(speed*dt,distance-minimumDistance(f,player)));
  f.x+=Math.sin(direction)*travel;f.z+=Math.cos(direction)*travel;
  f.gaitSpeed=speed;
  f.move=speed===spec.speed?1:.49;
}

function toWorld(f,point){
  const [x,y,z]=point;
  const c=Math.cos(f.angle),s=Math.sin(f.angle);
  return {x:f.x+c*x+s*z,y:y+(f.animalLift||0),z:f.z-s*x+c*z};
}

function strikePoint(f,strike,time){
  const i=clamp((time-strike.start)/(strike.end-strike.start),0,1)*(strike.samples.length-1);
  const a=strike.samples[Math.floor(i)],b=strike.samples[Math.ceil(i)];
  return toWorld(f,a.map((x,j)=>mix(x,b[j],i%1)));
}

function attackStep(combat,f,before,dt,motion){
  if(f.animalStrike==='pounce')return pounceStep(combat,f,before,dt,motion);
  const strike=strikeFor(f.animal,f.animalStrike);
  const player=combat.fighters.find(v=>v.id===f.target);
  if(!combat.enemy(f,player))return;
  if(f.timer<=strike.end&&f.timer>=strike.start*.48){
    // A committed attack moves along its original facing. Range still comes from the animated limb.
    const distance=Math.hypot(player.x-f.x,player.z-f.z);
    advance(f,clamp(distance-minimumDistance(f,player),0,
      strike.lunge*dt/Math.max(.14,strike.end-strike.start*.48)));
  }
  if(f.hitDone||f.timer<strike.start||before>strike.end||!combat.enemy(f,player))return;
  const a=strikePoint(f,strike,Math.max(before,strike.start));
  const b=strikePoint(f,strike,Math.min(f.timer,strike.end));
  const regions=strike.region==='legs'?['leftLeg','rightLeg','chest']:['chest','head','leftLeg','rightLeg'];
  const region=regions.find(key=>{
    const point=motion.target(player,key);
    return motion.segmentDistance(a,b,point)<=point.r+strike.radius;
  });
  if(!region)return;
  f.hitDone=true;
  if(player.action==='dodge'&&player.timer<.37){
    if(player.id===0)combat.stats.dodges++;
    combat.emit('evade',{id:player.id,source:f.id});
    return;
  }
  f.attackRegion=region;
  const point=motion.target(player,region);
  const heavy=strike.damage>=39;
  if(combat.guard(f,player,heavy,point)){
    f.action='hurt';
    f.timer=0;
    f.duration=.30;
    const recent=combat.time-player.guardPressedAt;
    if(recent>=0&&recent<=.20){
      f.duration=.56;
      player.counterTarget=f.id;
      player.counterUntil=combat.time+.70;
    }
    return;
  }
  dealDamage(combat,f,player,strike.damage,region,heavy,point);
}

function dealDamage(combat,f,v,amount,region,heavy,point){
  const spec=species[f.animal];
  const options=spec.netDamage?{animalDamage:'net',knockback:spec.knockback}:spec.damage?{animalDamage:'base'}:undefined;
  return combat.damage(f,v,amount,region,heavy,point,options);
}

function pounceStep(combat,f,before,dt,motion){
  const leap=f.animalPounce;
  if(!leap){f.animalAirborne=false;f.animalLift=0;return;}
  // The landing point is committed at takeoff: lateral dodges can avoid the cat.
  const takeoff=.16,landing=.64,phase=clamp((f.timer-takeoff)/(landing-takeoff),0,1);
  f.animalAirborne=phase>0&&phase<1;
  f.animalLift=f.animalAirborne?Math.sin(phase*Math.PI)*.9:0;
  if(!f.hitDone){
    f.x=leap.x+leap.dx*leap.travel*phase;
    f.z=leap.z+leap.dz*leap.travel*phase;
  }
  if(f.hitDone||f.timer<landing||before>landing)return;
  f.hitDone=true;f.animalAirborne=false;f.animalLift=0;
  const victim=combat.fighters.find(v=>v.id===leap.target);
  if(!combat.enemy(f,victim))return;
  const forward=(victim.x-f.x)*leap.dx+(victim.z-f.z)*leap.dz;
  const lateral=Math.abs((victim.x-f.x)*leap.dz-(victim.z-f.z)*leap.dx);
  const spec=species[f.animal];
  if(forward<0||forward>spec.halfLength+.8||lateral>spec.width+.38)return;
  if(victim.action==='dodge'&&victim.timer<.37){
    if(victim.id===0)combat.stats.dodges++;
    combat.emit('evade',{id:victim.id,source:f.id});return;
  }
  const point=motion.target(victim,'chest');f.attackRegion='chest';
  const hp=victim.hp;
  if(!dealDamage(combat,f,victim,spec.damage??strikeFor(f.animal,'bite').damage,'chest',false,point)||victim.hp>=hp)return;
  if(victim.hp>0){
    const origin={x:victim.x,z:victim.z};
    combat.knock(victim,2,{crawl:true});
    victim.knockOrigin=origin;victim.knockAngle=f.angle+Math.PI;
    victim.lastRegion='chest';victim.reaction=.3;
    combat.emit('animalPounceHit',{id:victim.id,source:f.id,point});
  }
}

function bodyRadius(animal,other){
  const spec=species[animal.animal];
  const angle=Math.atan2(other.x-animal.x,other.z-animal.z)-animal.angle;
  // The tall elephant's head/trunk are above a gladiator. Its lower legs,
  // rather than its overhead silhouette, set walking clearance.
  const width=spec.width*(animal.animal==='elephant'?.72:1);
  const length=spec.halfLength*(animal.animal==='elephant'?.76:1);
  return 1/Math.hypot(Math.sin(angle)/width,Math.cos(angle)/length);
}

function minimumDistance(a,b){
  if(a.animal&&b.animal)return bodyRadius(a,b)+bodyRadius(b,a);
  if(a.animal)return .38+bodyRadius(a,b);
  if(b.animal)return .38+bodyRadius(b,a);
  return .82;
}

function volumes(f){
  const spec=species[f.animal];
  const y=spec.height,L=spec.halfLength,W=spec.width;
  const hit=f.action==='knocked';
  const lean=hit?.62:1;
  const parts=[
    {key:'chest',radius:Math.max(W,y*.21),point:toWorld(f,[0,y*.61*lean,L*.30])},
    {key:'chest',radius:Math.max(W,y*.22),point:toWorld(f,[0,y*.62*lean,-L*.52])},
    {key:'head',radius:Math.max(W*.62,y*.16),point:toWorld(f,[0,y*.66*lean,L*.86])},
    {key:'leftLeg',radius:W*.53+.09,point:toWorld(f,[-W*.62,y*.28*lean,L*.48])},
    {key:'rightLeg',radius:W*.53+.09,point:toWorld(f,[W*.62,y*.28*lean,L*.48])}
  ];
  if(f.animal==='elephant'){
    // Ankle locations sampled from the shipped idle skeleton, in source meters.
    // Separate front/rear legs keep normal sword swings reachable without
    // inventing a low chest hitbox in the empty space under the belly.
    for(const [x,z] of [[.327,.79],[-.327,.77],[.29,-1.01],[-.29,-1]]){
      for(const h of [.24,.48,.72])parts.push({key:x<0?'leftLeg':'rightLeg',radius:.31*spec.scale,
        point:toWorld(f,[x*spec.scale,h*spec.scale*lean,z*spec.scale])});
    }
  }
  return parts;
}

function target(f,region){
  const all=volumes(f);
  const match=all.find(v=>v.key===region)||all[0];
  return {...match.point,r:match.radius};
}

function fighterContact(motion,attacker,victim,from,to){
  const before=motion.sample(attacker,from),after=motion.sample(attacker,to);
  const pointsA=before.points?.length?before.points:[before.tip];
  const pointsB=after.points?.length?after.points:[after.tip];
  const a=pointsA.map(p=>motion.world(attacker,p));
  const b=pointsB.map(p=>motion.world(attacker,p));
  const contacts=volumes(victim);
  contacts.sort((x,y)=>Number(y.key===attacker.attackRegion)-Number(x.key===attacker.attackRegion));
  for(const v of contacts){
    const limit=v.radius+.13;
    for(let i=0;i<Math.min(a.length,b.length);i++){
      if(Math.min(motion.segmentDistance(a[i],b[i],v.point),
                  motion.segmentDistance(b[Math.max(0,i-1)],b[i],v.point),
                  motion.segmentDistance(a[Math.max(0,i-1)],a[i],v.point))<=limit){
        return {region:v.key,point:v.point};
      }
    }
  }
  return null;
}

function projectileContact(motion,a,b,f){
  return volumes(f).some(v=>motion.segmentDistance(a,b,v.point)<=v.radius+.1);
}

function load(T,key,loadBytes){
  return loadBytes(species[key].assetPath||'assets/animals-v298/'+key+'.glb',()=>{},species[key].name)
    .then(bytes=>new T.GLTFLoader().parseAsync(bytes,''));
}

function create(T,key,asset){
  const clips=new Map(asset.animations.map(clip=>[clip.name,clip]));
  for(const required of ['idle','walk','run','hit','death',...species[key].attacks]){
    if(!clips.has(required))throw Error(species[key].name+' animasyonu eksik: '+required);
  }
  // A cached species is a template. Each fighter needs its own bones and mixer;
  // moving the template into a second group steals the first fighter's mesh.
  // Geometry, materials and textures stay shared, as with the gladiator rigs.
  const visual=asset.scene.clone(true),sources=[],copies=[];
  asset.scene.traverse(node=>sources.push(node));visual.traverse(node=>copies.push(node));
  const nodes=new Map(sources.map((node,i)=>[node,copies[i]])),skeletons=new Map();
  asset.scene.traverse(source=>{
    if(!source.isSkinnedMesh)return;
    const node=nodes.get(source);
    if(!skeletons.has(source.skeleton)){
      const skeleton=source.skeleton.clone();
      skeleton.bones=source.skeleton.bones.map(bone=>nodes.get(bone));
      skeletons.set(source.skeleton,skeleton);
    }
    node.skeleton=skeletons.get(source.skeleton);
    node.bindMatrix.copy(source.bindMatrix);node.bindMatrixInverse.copy(source.bindMatrixInverse);
  });
  const sceneRoot=new T.Group();
  sceneRoot.add(visual);
  sceneRoot.scale.setScalar(species[key].scale);
  visual.traverse(node=>{
    if(!node.isMesh)return;
    node.castShadow=true;
    node.receiveShadow=true;
    if(node.isSkinnedMesh)node.frustumCulled=false;
  });
  const mixer=new T.AnimationMixer(visual);
  return {root:sceneRoot,visual,animal:key,asset,mixer,clips,actions:{},current:null,state:null};
}

function animate(T,f,model,dt){
  const pouncing=f.hp>0&&f.action==='animalAttack'&&f.animalStrike==='pounce';
  model.root.position.set(f.x,pouncing?(f.animalLift||0):0,f.z);
  model.root.rotation.y=f.angle;
  const hurt=f.action==='hurt'||f.action==='knocked'||f.action==='stunned';
  const hit=f.animal==='elephant'&&Math.abs(f.impactDirection||0)>.66
    ? (f.impactDirection<0?'hitLeft':'hitRight'):'hit';
  const state=f.hp<=0?'death':f.action==='animalAttack'?(pouncing?'bite':f.animalStrike):hurt?hit:f.move>.75?'run':f.move>.05?'walk':'idle';
  const loop=state==='idle'||state==='walk'||state==='run';
  const clip=model.clips.get(state);
  if(state!==model.state||hurt&&f.action!=='stunned'&&f.timer+.06<(model.lastTimer||0)){
    const next=model.mixer.clipAction(clip);
    if(next===model.current)next.stop();
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
    next.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);
    next.clampWhenFinished=!loop;
    next.play();
    if(model.current&&model.current!==next){
      const previous=model.current;
      for(const action of Object.values(model.actions))if(action!==previous&&action!==next)action.stop();
      next.crossFadeFrom(previous,state==='death'?.08:loop?.16:.10,false);
    }
    model.actions[state]=next;
    model.state=state;
    model.current=next;
  }
  if(loop){
    const spec=species[f.animal];
    const prototypeSpeed=state==='run'?spec.gait[1]:spec.gait[0];
    const distanceRate=f.gaitSpeed|| (state==='run'?spec.speed:spec.walk);
    model.current.setEffectiveTimeScale(state==='idle'?1:clamp(distanceRate/prototypeSpeed,.66,1.6));
  }else{
    const time=state==='death'?f.deadTime:f.action==='animalAttack'?(pouncing?f.timer/Math.max(.01,f.duration)*clip.duration:f.timer):
      f.action==='stunned'?clip.duration:f.timer*clip.duration/Math.max(.3,f.duration);
    model.current.paused=false;
    model.current.time=clamp((time||0)-dt,0,clip.duration);
  }
  model.lastTimer=f.timer;
  model.mixer.update(dt);
}

function dispose(model){
  if(model.disposed)return;
  model.disposed=true;
  model.mixer.stopAllAction();
  model.mixer.uncacheRoot(model.visual);
  const disposed=new Set();
  model.visual.traverse(node=>{
    if(node.skeleton&&!disposed.has(node.skeleton)){
      disposed.add(node.skeleton);node.skeleton.dispose();
    }
  });
  model.root.removeFromParent();
}

const api={mode,species,prepareSelection,practiceTicket,setup,botStep,attackStep,minimumDistance,
  volumes,target,fighterContact,projectileContact,load,create,animate,dispose,strikeFor};
if(typeof module==='object')module.exports=api;
else root.ArenaAnimalsV298=api;
})(globalThis);
