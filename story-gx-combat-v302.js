/* Five authored Story opponents share ordinary fighters and real +7 equipment.
 * Hooks belong to one explicit single-player Story combat instance only. */
(function(root){
 'use strict';
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const armorSlots=['shield','chest','helmet','shoulders','greaves'];
 function eligible(context){return root.StoryGXV302?.eligible(context)===true;}
 function active(combat,f,key){return combat.storyGXCombatV302?.enabled===true&&!combat.finished&&f?.hp>0&&(!key||f.storyGX===key);}
 function definition(key){return root.StoryGXV302?.definitions.find(d=>d.key===key);}
 function ability(key){return definition(key)?.ability||{};}
 function cleanup(combat){
  const state=combat.storyGXCombatV302;if(!state)return;
  state.enabled=false;state.positions.clear();state.wearTarget=null;
  combat.nets=combat.nets.filter(n=>!n.storyGX302);
  for(const f of combat.fighters){delete f.storyGXSweep;delete f.storyGXNetAt;if(f.storyGX==='gx1')f.netBusy=false;}
 }
 function apply(combat,f,key,options={}){
  const state=combat.storyGXCombatV302,def=definition(key);
  if(!state?.enabled||!def||!combat.fighters.includes(f)||f.id===0)return false;
  const snapshot=root.StoryGXV302.buildLoadout(key,options),loadout=state.loadout;
  if(!snapshot||!loadout?.apply||!loadout?.refresh||!loadout?.combatSlot)return false;
  f.type=snapshot.gladiator.class;f.gearBase=snapshot.gladiator;
  f.equipment=Object.fromEntries(snapshot.items.map(item=>[loadout.combatSlot(item.equipped_slot,item),{item,token:null}]));
  loadout.refresh(f,true);f.storyGX=key;f.name=def.name;
  f.skillReady=[0,0];f.nextNet=0;f.netBusy=false;f.specialUntil=0;f.shieldHeldBy=null;
  f.handSpecial261=null;f.skillMotion=null;f.action='idle';f.timer=0;f.cooldown=0;
  f.stunUntil=0;f.knockedUntil=0;f.corpseEquipment=null;
  f.wear={...f.wear,...Object.fromEntries(Object.keys(f.equipment).map(slot=>[slot,100]))};
  return f;
 }
 function breakPiece(combat,attacker,victim,slot){
  if(!slot||!victim[slot])return false;
  const hp=victim.hp,stamina=victim.stamina;
  // Delete only this encounter's references. Never edit an inventory item or token.
  victim.equipment={...(victim.equipment||{})};delete victim.equipment[slot];
  victim[slot]=false;victim.wear[slot]=0;
  if(slot==='shield'){victim.blocking=false;victim.shieldHeldBy=null;victim.brokenShield=null;victim.shieldBreakerHits=0;}
  combat.storyGXCombatV302.loadout?.refresh(victim);
  victim.hp=Math.min(hp,victim.maxHp);victim.stamina=Math.min(stamina,victim.maxStamina||100);
  victim[slot]=false;victim.wear[slot]=0;
  combat.emit('gxbreak',{id:victim.id,source:attacker.id,slot});
  return true;
 }
 function inSweep(f,v){
  const spec=ability('gx3'),radius=spec.radius??2.5,arc=spec.arc??Math.PI*2/3;
  return distance(f,v)<=radius&&Math.abs(angle(Math.atan2(v.x-f.x,v.z-f.z),f.angle))<=arc/2;
 }
 function lineClear(combat,from,to,owner,target){
  const state=combat.storyGXCombatV302;
  if(state.lineOfSight&&state.lineOfSight(from,to,owner,target)===false)return false;
  const dx=to.x-from.x,dz=to.z-from.z,length=dx*dx+dz*dz;
  if(length<1e-8)return true;
  return !combat.fighters.some(f=>{
   if(f===owner||f===target||f.hp<=0)return false;
   const t=((f.x-from.x)*dx+(f.z-from.z)*dz)/length;
   return t>0&&t<1&&Math.hypot(from.x+t*dx-f.x,from.z+t*dz-f.z)<.38;
  });
 }
 function install(combat,context,options={}){
  if(!eligible(context)){if(combat.storyGXCombatV302)cleanup(combat);return false;}
  const loadout=options.loadout||root.LudusLoadout;
  if(!loadout?.apply||!loadout?.refresh)return false;
  if(combat.storyGXCombatV302){Object.assign(combat.storyGXCombatV302,{enabled:true,loadout,lineOfSight:options.lineOfSight});combat.allowDrops=false;return combat;}
  const state={enabled:true,loadout,lineOfSight:options.lineOfSight,positions:new Map(),wearTarget:null};
  combat.storyGXCombatV302=state;combat.allowDrops=false;
  const originals=Object.fromEntries(['damage','wearEquipment','shieldBreakerHit','hit','attack','special','updateNets','botStep','tick','reset'].map(k=>[k,combat[k]]));
  combat.wearEquipment=function(f,slot,...args){
   if(state.enabled&&state.wearTarget===f&&armorSlots.includes(slot))return;
   return originals.wearEquipment.call(this,f,slot,...args);
  };
  combat.damage=function(a,v,...args){
   if(!active(this,a)||!a.storyGX||!this.enemy(a,v))return originals.damage.call(this,a,v,...args);
   const hp=v.hp,slot=a.storyGX==='gx4'?armorSlots.find(k=>v[k]):null,previous=state.wearTarget;
   if(a.storyGX==='gx4')state.wearTarget=v;
   let result;try{result=originals.damage.call(this,a,v,...args);}finally{state.wearTarget=previous;}
   const dealt=Math.max(0,hp-v.hp);
   if(dealt>0&&a.storyGX==='gx2'&&a.hp>0){
    const amount=Math.min(Math.max(0,a.maxHp-a.hp),dealt*(ability('gx2').ratio??.5));
    if(amount>0){a.hp+=amount;this.emit('gxheal',{id:a.id,target:v.id,amount});}
   }
   if(dealt>0&&a.storyGX==='gx4'&&v.hp>0)breakPiece(this,a,v,slot);
   return result;
  };
  combat.shieldBreakerHit=function(a,v){
   if(active(this,a,'gx4')&&v.shield&&!v.guardRegion&&['mace','heavy_mace','warhammer'].includes(a.attackWeapon??a.weapon))return breakPiece(this,a,v,'shield');
   return originals.shieldBreakerHit.call(this,a,v);
  };
  combat.attack=function(id,...args){
   const result=originals.attack.call(this,id,...args),f=this.fighters[id];
   if(result&&active(this,f,'gx3')&&f.attackWeapon==='halberd')f.storyGXSweep={victims:new Set(),start:f.lastAttack};
   return result;
  };
  combat.hit=function(a,v,...args){
   const sweep=active(this,a,'gx3')&&a.attackWeapon==='halberd'&&a.storyGXSweep;
   if(sweep&&(!inSweep(a,v)||sweep.victims.has(v.id)))return false;
   const result=originals.hit.call(this,a,v,...args);
   if(sweep&&result){sweep.victims.add(v.id);a.hitVictims.add(v.id);}
   return result;
  };
  combat.special=function(id=0,index=0){
   const f=this.fighters[id];
   if(active(this,f,'gx3')&&index===0&&f.weapon==='halberd'){
    if(f.stamina<26||(f.skillReady?.[0]||0)>this.time)return false;
    const cost=f.stamina;if(!this.attack(id,false,'chest'))return false;
    f.stamina=Math.max(0,cost-26);f.skillReady??=[0,0];f.skillReady[0]=this.time+8;
    this.emit('special',{id,target:f.target,kind:'sweep'});return true;
   }
   const before=this.netSequence,result=originals.special.call(this,id,index);
   if(result&&active(this,f,'gx1')&&this.netSequence>before){
    for(const n of this.nets)if(n.owner===id&&n.id>before){
     n.storyGX302={allowed:this.random()<(ability('gx1').captureChance??.8),aimed:false};
     n.retractAt=.3+6.2/7.5;
    }
   }
   return result;
  };
  combat.updateNets=function(dt){
   if(state.enabled)for(const n of this.nets){
    const gx=n.storyGX302,owner=this.fighters[n.owner],target=this.fighters[n.target];if(!gx)continue;
    if(!gx.allowed||!this.enemy(owner,target)||distance(owner,target)>6.2){
     for(const f of this.fighters)if(f!==owner&&!n.ignored.includes(f.id))n.ignored.push(f.id);
    }else if(n.age<.3){
     const p=state.positions.get(target.id),lead=Math.min(.6,distance(owner,target)/7.5);
     const x=target.x+(p?.vx||0)*lead,z=target.z+(p?.vz||0)*lead;
     const aim=Math.atan2(x-n.ox,z-n.oz);n.dx=Math.sin(aim);n.dz=Math.cos(aim);owner.angle=aim;
    }
    // Interception is checked on the next traveled segment, not a remote catch.
    if(n.victim===null&&n.age+dt>=.3&&n.age<n.retractAt){
     const travel=Math.max(0,n.age+dt-.3)*7.5,next={x:n.ox+n.dx*travel,z:n.oz+n.dz*travel};
     if(!lineClear(this,{x:n.x,z:n.z},next,owner,target)){n.retractAt=n.age;gx.allowed=false;}
    }
   }
   return originals.updateNets.call(this,dt);
  };
  combat.botStep=function(f,dt){
   if(active(this,f,'gx1')&&f.action==='idle'&&f.stamina>=26&&!f.netBusy&&this.time>=Math.max(f.nextNet||0,f.storyGXNetAt||0)){
    const selected=this.fighters[f.target],target=this.enemy(f,selected)?selected:this.nearest(f,6.2);
    if(target&&distance(f,target)>=1.3&&distance(f,target)<=6.2&&lineClear(this,f,target,f,target)){
     f.target=target.id;f.storyGXNetAt=this.time+.6;
     if(this.special(f.id,1))return;
    }
   }
   return originals.botStep.call(this,f,dt);
  };
  combat.tick=function(dt,input={}){
   if(!state.enabled)return originals.tick.call(this,dt,input);
   if(this.finished){cleanup(this);return;}
   if(!Number.isFinite(dt)||dt<=0)return;
   dt=clamp(dt,0,.05);
   for(const f of this.fighters){
    const old=state.positions.get(f.id),elapsed=old?this.time-old.time:0;
    state.positions.set(f.id,{x:f.x,z:f.z,time:this.time,vx:elapsed>0?clamp((f.x-old.x)/elapsed,-7,7):0,vz:elapsed>0?clamp((f.z-old.z)/elapsed,-7,7):0});
    if(!active(this,f,'gx3')||f.action!=='attack'||!f.storyGXSweep||f.attackWeapon!=='halberd'||f.stunUntil>this.time)continue;
    const p=f.attackProfile;if(f.timer+dt<p.wind||f.timer>p.wind+p.active)continue;
    const timer=f.timer,targets=[];f.timer=Math.max(timer,p.wind);
    for(const v of this.fighters){
     if(f.action!=='attack')break;
     if(this.enemy(f,v)&&inSweep(f,v)&&!f.storyGXSweep.victims.has(v.id)&&this.hit(f,v,false))targets.push(v.id);
    }
    if(f.action==='attack')f.timer=timer;
    if(targets.length)this.emit('gxsweep',{id:f.id,targets});
   }
   const result=originals.tick.call(this,dt,input);
   if(this.finished)cleanup(this);
   return result;
  };
  combat.reset=function(...args){cleanup(this);return originals.reset.apply(this,args);};
  return combat;
 }
 const api=Object.freeze({version:302,install,apply,eligible,cleanup});
 root.StoryGXCombatV302=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
