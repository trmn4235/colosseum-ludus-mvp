(function(root){
'use strict';

const mode='animals';
const selectionKey='colosseum:animal-practice:v298';
const species=Object.freeze({
  lion:{name:'Aslan',hp:98,height:1.33,gait:[1.16,7.74],width:.34,halfLength:.81,speed:4.1,walk:1.9,turn:5.6,armor:1,near:1.48,rest:.54,attacks:['swipe','bite']},
  tiger:{name:'Kaplan',hp:106,height:1.25,gait:[.67,7.03],width:.35,halfLength:.76,speed:4.5,walk:1.9,turn:5.3,armor:1.04,near:1.47,rest:.60,attacks:['bite','swipe']},
  jaguar:{name:'Jaguar',hp:83,height:.96,gait:[.77,4.70],width:.27,halfLength:.62,speed:4.8,walk:1.7,turn:6.7,armor:.97,near:1.20,rest:.44,attacks:['swipe','bite']},
  elephant:{name:'Fil',hp:210,height:2.75,gait:[1.27,4.43],width:.79,halfLength:1.47,speed:2.9,walk:1.55,turn:2.3,armor:1.23,near:2.60,rest:.92,attacks:['trunkWhip','sweep','trunkWhip','charge']},
  boar:{name:'Yaban domuzu',hp:88,height:.88,gait:[.66,1.88],width:.27,halfLength:.57,speed:3.9,walk:1.25,turn:3.0,armor:1.08,near:1.23,rest:.66,attacks:['charge','bite']},
  bear:{name:'Ayı',hp:145,height:1.66,gait:[.98,7.68],width:.51,halfLength:.82,speed:3.55,walk:1.65,turn:4.0,armor:1.13,near:1.8,rest:.77,attacks:['swipe','charge']},
  rhino:{name:'Gergedan',hp:170,height:1.65,gait:[1.65,2.23],width:.55,halfLength:1.25,speed:3.7,walk:1.65,turn:2.4,armor:1.18,near:2.1,rest:.90,attacks:['horn','charge'],assetPath:'assets/animals-v300/rhino.glb'},
  hyena:{name:'Sırtlan',hp:76,height:.95,gait:[.90,3.15],width:.23,halfLength:.52,speed:4.0,walk:1.45,turn:6.3,armor:.96,near:1.20,rest:.50,attacks:['bite'],assetPath:'assets/animals-v300/hyena.glb'},
  crocodile:{name:'Timsah',hp:125,height:.42,gait:[.74,1.75],width:.38,halfLength:.72,speed:2.0,walk:.80,turn:2.6,armor:1.20,near:1.70,rest:.85,attacks:['bite','stomp'],assetPath:'assets/animals-v300/crocodile.glb'}
});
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
    greaves:false,shoulders:false,attackIndex:0,cooldown:1.25
  });
}

function botStep(combat,f,dt){
  const player=typeof combat.storyGXTargetV302==='function'?combat.storyGXTargetV302(f):combat.fighters[0];
  f.target=player?.id??null;
  const spec=species[f.animal];
  if(!combat.enemy(f,player))return;
  const dx=player.x-f.x,dz=player.z-f.z;
  const distance=Math.hypot(dx,dz);
  const direction=Math.atan2(dx,dz);
  f.angle+=clamp(turn(direction,f.angle),-spec.turn*dt,spec.turn*dt);
  const facing=Math.abs(turn(direction,f.angle));
  const key=spec.attacks[f.attackIndex%spec.attacks.length];
  const strike=root.ArenaAnimalStrikesV298[f.animal][key];
  if(distance<=strike.reach&&facing<.36&&f.cooldown===0){
    Object.assign(f,{action:'animalAttack',timer:0,duration:strike.duration,hitTime:strike.start,
      animalStrike:key,strikeConnected:false,hitDone:false});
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
  advance(f,Math.min(speed*dt,distance-spec.halfLength-.38));
  f.gaitSpeed=speed;
  f.move=speed===spec.speed?1:.49;
}

function toWorld(f,point){
  const [x,y,z]=point;
  const c=Math.cos(f.angle),s=Math.sin(f.angle);
  return {x:f.x+c*x+s*z,y,z:f.z-s*x+c*z};
}

function strikePoint(f,strike,time){
  const i=clamp((time-strike.start)/(strike.end-strike.start),0,1)*(strike.samples.length-1);
  const a=strike.samples[Math.floor(i)],b=strike.samples[Math.ceil(i)];
  return toWorld(f,a.map((x,j)=>mix(x,b[j],i%1)));
}

function attackStep(combat,f,before,dt,motion){
  const strike=root.ArenaAnimalStrikesV298[f.animal][f.animalStrike];
  const player=typeof combat.storyGXTargetV302==='function'?combat.fighters[f.target]:combat.fighters[0];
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
  combat.damage(f,player,strike.damage,region,heavy,point);
}

function minimumDistance(a,b){
  const animal=a.animal?a:b.animal?b:null;
  if(!animal)return .82;
  const other=animal===a?b:a;
  const spec=species[animal.animal];
  const angle=Math.atan2(other.x-animal.x,other.z-animal.z)-animal.angle;
  return .38+1/Math.hypot(Math.sin(angle)/spec.width,Math.cos(angle)/spec.halfLength);
}

function volumes(f){
  const spec=species[f.animal];
  const y=spec.height,L=spec.halfLength,W=spec.width;
  const hit=f.action==='knocked';
  const lean=hit?.62:1;
  return [
    {key:'chest',radius:Math.max(W,y*.21),point:toWorld(f,[0,y*.61*lean,L*.30])},
    {key:'chest',radius:Math.max(W,y*.22),point:toWorld(f,[0,y*.62*lean,-L*.52])},
    {key:'head',radius:Math.max(W*.62,y*.16),point:toWorld(f,[0,y*.66*lean,L*.86])},
    {key:'leftLeg',radius:W*.53+.09,point:toWorld(f,[-W*.62,y*.28*lean,L*.48])},
    {key:'rightLeg',radius:W*.53+.09,point:toWorld(f,[W*.62,y*.28*lean,L*.48])}
  ];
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
  const sceneRoot=new T.Group();
  sceneRoot.add(asset.scene);
  asset.scene.traverse(node=>{
    if(!node.isMesh)return;
    node.castShadow=true;
    node.receiveShadow=true;
    if(node.isSkinnedMesh)node.frustumCulled=false;
  });
  const mixer=new T.AnimationMixer(asset.scene);
  const clips=new Map(asset.animations.map(clip=>[clip.name,clip]));
  for(const required of ['idle','walk','run','hit','death',...species[key].attacks]){
    if(!clips.has(required))throw Error(species[key].name+' animasyonu eksik: '+required);
  }
  return {root:sceneRoot,animal:key,asset,mixer,clips,actions:{},current:null,state:null};
}

function animate(T,f,model,dt){
  model.root.position.set(f.x,0,f.z);
  model.root.rotation.y=f.angle;
  const hurt=f.action==='hurt'||f.action==='knocked'||f.action==='stunned';
  const hit=f.animal==='elephant'&&Math.abs(f.impactDirection||0)>.66
    ? (f.impactDirection<0?'hitLeft':'hitRight'):'hit';
  const state=f.hp<=0?'death':f.action==='animalAttack'?f.animalStrike:hurt?hit:f.move>.75?'run':f.move>.05?'walk':'idle';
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
    const time=state==='death'?f.deadTime:f.action==='animalAttack'?f.timer:
      f.action==='stunned'?clip.duration:f.timer*clip.duration/Math.max(.3,f.duration);
    model.current.paused=false;
    model.current.time=clamp((time||0)-dt,0,clip.duration);
  }
  model.lastTimer=f.timer;
  model.mixer.update(dt);
}

function dispose(model){
  model.mixer.stopAllAction();
  model.mixer.uncacheRoot(model.asset.scene);
  const disposed=new Set();
  const release=obj=>{if(obj?.dispose&&!disposed.has(obj)){disposed.add(obj);obj.dispose();}};
  model.asset.scene.traverse(node=>{
    release(node.geometry);
    release(node.skeleton);
    for(const material of [].concat(node.material||[])){
      for(const item of Object.values(material))if(item?.isTexture)release(item);
      release(material);
    }
  });
}

const api={mode,species,prepareSelection,practiceTicket,setup,botStep,attackStep,minimumDistance,
  volumes,target,fighterContact,projectileContact,load,create,animate,dispose};
if(typeof module==='object')module.exports=api;
else root.ArenaAnimalsV298=api;
})(globalThis);
