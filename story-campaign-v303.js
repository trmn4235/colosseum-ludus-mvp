/* Authored Story combat. V305 weekly tickets select a server-dated roster;
 * equipment remains an encounter copy. Legacy local progress is archive-only. */
(function(root){
 'use strict';
 const selectionKey='colosseum:story-selection:v303',context=Object.freeze({mode:'story',singlePlayer:true});
 const clone=value=>JSON.parse(JSON.stringify(value));
 const chapter=(id,week)=>week?root.StoryWeeklyV305?.get(Number(id),week)||null:root.StorySeasonV303?.get(Number(id))||null;
 const progressKey=owner=>'colosseum:story-progress:v303:'+encodeURIComponent(String(owner||''));
 function readProgress(storage,owner){
  let value;try{value=JSON.parse(storage?.getItem(progressKey(owner))||'null');}catch{}
  const valid=new Set(Array.isArray(value?.completed)?value.completed.filter(n=>Number.isInteger(n)&&n>=1&&n<=200):[]);
  const completed=[];for(let id=1;id<=200&&valid.has(id);id++)completed.push(id);
  return {completed,unlocked:Math.min(200,completed.length+1)};
 }
 function canEnter(storage,owner,id){return !!owner&&!!chapter(id)&&Number(id)<=readProgress(storage,owner).unlocked;}
 function complete(storage,owner,id,won){
  const progress=readProgress(storage,owner);id=Number(id);
  if(!won||!canEnter(storage,owner,id)||progress.completed.includes(id))return progress;
  progress.completed.push(id);progress.completed.sort((a,b)=>a-b);progress.unlocked=Math.min(200,progress.completed.length+1);
  storage.setItem(progressKey(owner),JSON.stringify({version:303,completed:progress.completed}));return progress;
 }
 function prepareSelection(storage,id,gladiator,items,ownerId,progressStorage=root.localStorage){
  id=Number(id);
  if(!canEnter(progressStorage,ownerId,id))throw Error('Bu bölüme girmek için önceki bölümü tamamla.');
  if(!gladiator?.class||!Array.isArray(items))throw Error('Gladyatörünü ve ekipmanlarını seç.');
  storage.setItem(selectionKey,JSON.stringify({chapterId:id,ownerId,gladiator,items}));
 }
 function ticket(storage,classes,progressStorage=root.localStorage,requestedId){
  try{
   const value=JSON.parse(storage.getItem(selectionKey)||'null');
   if(!value||!Object.hasOwn(classes,value.gladiator?.class)||!Array.isArray(value.items)||
      !canEnter(progressStorage,value.ownerId,value.chapterId)||Number(requestedId)!==value.chapterId)return null;
   return {mode:'4x5',storyChapter:value.chapterId,storyOwner:value.ownerId,snapshot:{gladiator:value.gladiator,items:value.items}};
  }catch{return null;}
 }
 function localLoadout(fighter,loadout,snapshot){
  const copy=clone(snapshot);fighter.type=copy.gladiator.class;fighter.gearBase=copy.gladiator;
  fighter.equipment=Object.fromEntries(copy.items.map(item=>[loadout.combatSlot(item.equipped_slot,item),{item,token:null}]));
  loadout.refresh(fighter,true);
 }
 const slots={weapon:'main_hand',shield:'off_hand',helmet:'helmet',chest:'chest',gloves:'gloves',legs:'legs'};
 const leftWeapons=new Set(['net','whip','scissor','gladius','sica','spatha','spear','trident','trident_gladiator','mace','heavy_mace','warhammer','axe','halberd']);
 function buildLoadout(unit){
  if(unit.kind==='gx')return root.StoryGXV302.buildLoadout(unit.key);
  const preset=root.StorySeasonV303.presets[unit.loadout];
  if(!preset)throw Error('Bölüm ekipmanı eksik: '+unit.loadout);
  const type=preset.class||'murmillo',stats={...root.LudusExercise.profile(type)};
  const gladiator={name:unit.name,class:type,level:1,stat_version:46,base_stats:stats,overall:root.LudusExercise.mean(stats),combat_morale:50,combat_stamina_bonus:0};
  const items=Object.entries(preset.slots).filter(([slot,model])=>model&&!(unit.kind==='archer'&&['weapon','shield'].includes(slot))).map(([slot,model])=>{
   const kind=slot==='weapon'||slot==='shield'&&leftWeapons.has(model)?'weapon':slot;
   const item={id:'story-'+unit.key+'-'+slot,sku:'story-'+model,name:root.LudusEquipmentCatalog?.entry(model)?.name||model,
    kind,model,equipped_slot:slots[slot],stat_version:10,natural_rule_version:2,enhancement:Math.max(0,Math.min(15,Number(unit.upgrade)||0)),
    natural_stats:{...root.LudusItemSystem.baseStats(kind)},natural_percentages:{},emeralds:[]};
   root.LudusItemSystem.validateItem(item);return item;
  });
  return {gladiator,items};
 }
 const eliteFiles={victor:{key:'hoplomachus',file:'assets/armor-v295/hoplomachus-v295.glb'},imperator:{key:'aegis',file:'assets/armor-v295/aegis.glb'},legatus:{key:'aegis',file:'assets/armor-v295/aegis.glb'},hoplite:{key:'hoplite',file:'assets/armor-v301/hoplite_story.glb'}};
 function units(id,week){const c=chapter(id,week);return c?[...c.allies,...c.enemies]:[];}
 async function loadAssets(T,id,assetLoader,week){
  const templates=new Map(),animals=new Map(),requests=new Map();
  for(const unit of units(id,week)){
   if(unit.kind==='elite'){
    const info=eliteFiles[unit.key];if(!info)throw Error('Özel savaşçı bulunamadı.');
    if(!requests.has('elite:'+info.key))requests.set('elite:'+info.key,async()=>templates.set(info.key,await root.ArenaEliteBotsV295.readModel(info.file)));
   }else if(unit.kind==='animal'&&!requests.has('animal:'+unit.key))requests.set('animal:'+unit.key,async()=>animals.set(unit.key,await root.ArenaAnimalsV298.load(T,unit.key,assetLoader)));
  }
  await Promise.all([...requests.values()].map(load=>load()));return {templates,animals};
 }
 function equipAnimal(f,key){
  const s=root.ArenaAnimalsV298.species[key];if(!s)throw Error('Hayvan bulunamadı: '+key);
  Object.assign(f,{animal:key,name:s.name,hp:s.hp,maxHp:s.hp,defenseBonus:s.armor,target:null,weapon:null,offhand:null,leftGear:null,
   shield:false,helmet:false,chest:false,greaves:false,shoulders:false,equipment:{},itemStats:{},itemPowerSlots:{},
   attackIndex:0,cooldown:s.pounce?.2:1.25,attackBonus:1,speedBonus:1,spareSword:false});
 }
 function setup(combat,id,loadout,playerSnapshot,options={}){
  const c=chapter(id,options.week),count=c&&1+c.allies.length+c.enemies.length;
  if(!c||!count||count>combat.fighters.length||!loadout?.refresh)throw Error('Story savaş kadrosu hazır değil.');
  root.ArenaEliteBotsV295?.detach(combat);
  combat.fighters=combat.fighters.slice(0,count);combat.allowDrops=false;
  for(const fighter of combat.fighters)delete fighter.storyChampionV305;
  localLoadout(combat.fighters[0],loadout,playerSnapshot);
  Object.assign(combat.fighters[0],{team:0,x:0,z:6,angle:Math.PI});
  root.StoryGXCombatV302.install(combat,context,{loadout});
  const roster=[...c.allies.map(unit=>({unit,team:0})),...c.enemies.map(unit=>({unit,team:1}))],eliteRows=[];
  const teamIndexes=[0,0];
  for(let i=0;i<roster.length;i++){
   const f=combat.fighters[i+1],{unit,team}=roster[i];
   f.storyUnitV303=unit.key;f.storyRoleV303=unit.kind;
   if(unit.kind==='animal')equipAnimal(f,unit.key);
   else if(unit.kind==='gx')root.StoryGXCombatV302.apply(combat,f,unit.key);
   else{
    if(unit.kind==='archer')root.ArenaArcherV300.equip(f,{name:unit.name});
    localLoadout(f,loadout,buildLoadout(unit));
    if(unit.kind==='javelin')f.storyJavelinV303=true;
    if(unit.kind==='elite'){
     const info=eliteFiles[unit.key];if(options.templates&&!options.templates.has(info.key))throw Error(unit.name+' modeli yüklenemedi.');
     f.storyModelV303=info.key;
     if(unit.key!=='hoplite')eliteRows.push({fighterId:f.id,key:unit.key});
    }
   }
   const n=teamIndexes[team]++,members=team===0?c.allies.length:c.enemies.length;
   const x=team===0?((n%2?-1:1)*(Math.floor(n/2)+1)*1.9):(n-(members-1)/2)*2;
   Object.assign(f,{name:unit.kind==='gx'?root.StoryGXV302.get(unit.key,context).name:unit.name||f.name,team,x,z:team===0?6.8:-5.5,angle:team===0?Math.PI:0,cooldown:1});
  }
  if(eliteRows.length)root.ArenaEliteBotsV295.attachStory(combat,eliteRows,{...context,loadout});
  if(roster.some(row=>row.unit.kind==='archer'))root.ArenaArcherV300.install(combat,{radius:17.1});
  root.StoryGXTacticsV302.install(combat,context);
  if(options.week){
   const championIndex=c.champion?.enemyIndex,unit=c.enemies[championIndex];
   if(!Number.isInteger(championIndex)||!unit?.champion||unit.kind==='animal')throw Error('Haftalık karşılaşmanın şampiyonu eksik.');
   const fighter=combat.fighters[1+c.allies.length+championIndex];
   fighter.storyChampionV305={...c.champion};
   fighter.name=(unit.name||fighter.name)+' · '+c.champion.cityName+' Şampiyonu';
  }
  installCampaignCombat(combat);combat.storyCampaignV303={chapterId:c.id,active:true,weekId:options.week?c.weekId:null};
  return combat;
 }
 function clear(combat){
  combat.drops=combat.drops.filter(d=>d.storyOwnerV303===undefined);
  combat.projectiles=combat.projectiles.filter(d=>d.storyOwnerV303===undefined);
  for(const fighter of combat.fighters)delete fighter.storyChampionV305;
  if(combat.storyCampaignV303)combat.storyCampaignV303.active=false;
 }
 function active(combat){return combat.storyCampaignV303?.active===true&&!combat.finished;}
 function clearShot(combat,f,t){
  const dx=t.x-f.x,dz=t.z-f.z,d=Math.hypot(dx,dz)||1;
  return !combat.fighters.some(other=>{if(other===f||other===t||other.hp<=0)return false;
   const along=((other.x-f.x)*dx+(other.z-f.z)*dz)/d,side=Math.abs((other.x-f.x)*dz-(other.z-f.z)*dx)/d;
   return along>.3&&along<d-.3&&side<(other.animal?.85:.5);
  });
 }
 function installCampaignCombat(combat){
  if(combat._storyCampaignInstalledV303)return;
  combat._storyCampaignInstalledV303=true;
  const original=Object.fromEntries(['reset','tick','botStep','special','landProjectile','canPickup','pickup','damage'].map(key=>[key,combat[key]]));
  // Item damage recalculates attackBonus. Scale the incoming base once instead,
  // so melee, arrows, thrown weapons and GX sweeps share the displayed factor.
  combat.damage=function(attacker,victim,base,...args){
   const fixedAnimal=attacker?.animal&&['base','net'].includes(args[3]?.animalDamage);
   const champion=!fixedAnimal&&active(this)&&this.storyCampaignV303.weekId&&attacker?.storyChampionV305;
   return original.damage.call(this,attacker,victim,base*(champion?champion.multiplier:1),...args);
  };
  combat.special=function(id=0,index=0){
   const before=this.projectiles.length,result=original.special.call(this,id,index);
   if(active(this)&&result&&this.projectiles.length>before){const p=this.projectiles.at(-1);if(p.gxOwnerV302===undefined){p.storyOwnerV303=id;p.storySlotV303=index===1?'offhand':'weapon';}}
   return result;
  };
  combat.landProjectile=function(p){
   if(p.storyOwnerV303===undefined)return original.landProjectile.call(this,p);
   if(p.storyLandedV303)return;p.storyLandedV303=true;
   const owner=this.fighters[p.storyOwnerV303];if(!active(this)||!owner||owner.hp<=0)return;
   const drop={id:++this.dropSequence,kind:p.kind,itemEntry:p.itemEntry,slot:p.storySlotV303||'weapon',durability:p.durability,x:p.x,z:p.z,storyOwnerV303:owner.id};
   this.bound(drop,16.8);this.drops.push(drop);
  };
  combat.canPickup=function(f,d){
   if(d?.storyOwnerV303!==undefined)return active(this)&&f.id===d.storyOwnerV303&&f.hp>0&&!f[d.slot]&&
    (d.slot!=='offhand'||!f.shield&&!f.leftGear)&&!d.shattered;
   return original.canPickup.call(this,f,d);
  };
  combat.pickup=function(id,dropId){
   const f=this.fighters[id],d=this.drops.find(row=>row.id===dropId);
   if(d?.storyOwnerV303===undefined||!f)return original.pickup.call(this,id,dropId);
   const hand=f.pickupHand;f.pickupHand=d.slot;
   try{return original.pickup.call(this,id,dropId);}finally{f.pickupHand=hand;}
  };
  combat.botStep=function(f,dt){
   if(!active(this)||!f.storyJavelinV303)return original.botStep.call(this,f,dt);
   const t=this.nearest(f);if(!t)return;f.target=t.id;f.think=.2;
   const drop=!f.weapon&&this.drops.find(d=>d.storyOwnerV303===f.id);
   if(drop){
    const d=Math.hypot(drop.x-f.x,drop.z-f.z)||1;f.pickupHand='weapon';
    if(d<=1.8){if(this.pickup(f.id,drop.id))return;}
    else{const step=Math.min(d,2.45*(f.speedBonus||1)*dt);f.x+=(drop.x-f.x)/d*step;f.z+=(drop.z-f.z)/d*step;f.angle=Math.atan2(drop.x-f.x,drop.z-f.z);f.move=.7;this.bound(f);return;}
   }
   const dx=t.x-f.x,dz=t.z-f.z,d=Math.hypot(dx,dz)||1;
   f.angle=Math.atan2(dx,dz);
   const blocked=!clearShot(this,f,t);
   if(f.weapon==='spear'&&d>2.5&&d<8.5&&f.cooldown<=0&&!blocked&&this.special(f.id,0))return;
   if(d<2.5)return original.botStep.call(this,f,dt);
   const radial=d>7.8?1:d<4.5?-1:0,side=blocked?(f.id%2?1:-1)*.65:0,step=2.15*(f.speedBonus||1)*dt;
   f.x+=(dx/d*radial+dz/d*side)*step;f.z+=(dz/d*radial-dx/d*side)*step;f.move=(radial||side)?.55:0;this.bound(f);
  };
  combat.tick=function(dt,...args){
   if(this.storyCampaignV303?.active){
    if(this.finished)clear(this);
    else this.drops=this.drops.filter(d=>d.storyOwnerV303===undefined||this.fighters[d.storyOwnerV303]?.hp>0);
   }
   const value=original.tick.call(this,dt,...args);if(this.finished)clear(this);return value;
  };
  combat.reset=function(...args){clear(this);root.ArenaEliteBotsV295?.detach(this);return original.reset.apply(this,args);};
 }
 async function preload(T,combat){
  const officer=root.ArenaEquipmentFit?.officer;
  const models=new Set(combat.fighters.map(f=>f.chestModel).filter(model=>officer?.has(model)));
  await Promise.all([root.StoryGXPracticeV302.preload(T,combat),...[...models].map(model=>officer.load(model))]);
 }
 const api=Object.freeze({version:303,selectionKey,context,progressKey,readProgress,canEnter,complete,prepareSelection,ticket,
  buildLoadout,loadAssets,setup,preload,units});
 root.StoryCampaignV303=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
