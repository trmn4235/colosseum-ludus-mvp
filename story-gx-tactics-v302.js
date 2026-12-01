/* Story-only GX-5 tactics. Reuses the normal whip motion and thrown inventory item. */
(function(root){
 'use strict';
 const constants=Object.freeze({pullChance:.8,throwChance:.6,focusSeconds:6,pullRange:2,throwRange:9,decisionSeconds:2});
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function eligible(c){return c?.mode==='story'&&c.singlePlayer===true&&!c.ranked&&!c.multiplayer&&!c.naval&&!c.pit&&!c.survival;}
 function active(combat){return combat.storyGXTacticsV302?.enabled===true&&!combat.finished;}
 function gx(f){return f?.storyGX==='gx5'&&f.hp>0;}
 // A rally belongs to the pulling GX-5's team. Opposing teams can rally at once.
 // Keep .focus as a compatibility view, preferring a rally against the player.
 function updateFocusView(state){state.focus=state.focuses.find(f=>f.target===0)||state.focuses.at(-1)||null;}
 function endFocus(combat,focus,emit=true){
  const state=combat.storyGXTacticsV302;
  state.focuses=state.focuses.filter(f=>f!==focus);
  for(const f of combat.fighters)if(f.gxFocusV302===focus){delete f.gxFocusV302;f.target=null;f.think=0;}
  updateFocusView(state);
  if(emit)combat.emit('storygxfocusend',{id:focus.target,source:focus.source,team:focus.team});
 }
 function clearFocus(combat,emit=true){
  const state=combat.storyGXTacticsV302;if(!state)return;
  for(const focus of [...state.focuses])endFocus(combat,focus,emit);
 }
 function cleanup(combat){
  clearFocus(combat,false);
  combat.drops=combat.drops.filter(d=>d.gxOwnerV302===undefined);
  combat.projectiles=combat.projectiles.filter(n=>n.gxOwnerV302===undefined);
  for(const f of combat.fighters)if(f.skillMotion?.gxPullV302)cancelPull(combat,f,f.skillMotion,false);
  if(combat.storyGXTacticsV302)combat.storyGXTacticsV302.enabled=false;
 }
 function focusFor(combat,f){
  const state=combat.storyGXTacticsV302;if(!active(combat))return null;
  for(const focus of [...state.focuses]){
   const source=combat.fighters[focus.source],target=combat.fighters[focus.target];
   if(focus.until<=combat.time||!gx(source)||source.team!==focus.team||!combat.enemy(source,target))endFocus(combat,focus);
  }
  for(const ally of combat.fighters)if(ally.gxFocusV302&&
   (ally.hp<=0||ally.team!==ally.gxFocusV302.team||!combat.enemy(ally,combat.fighters[ally.gxFocusV302.target]))){
   delete ally.gxFocusV302;if(ally.id!==0){ally.target=null;ally.think=0;}
  }
  // The human's target lock and movement remain entirely under player control.
  if(!f||f.id===0||f.hp<=0)return null;
  return state.focuses.find(focus=>focus.team===f.team&&combat.enemy(f,combat.fighters[focus.target]))||null;
 }
 function focusTarget(combat,f){
  const focus=focusFor(combat,f);return focus?combat.fighters[focus.target]:null;
 }
 function startFocus(combat,f,target){
  if(!active(combat)||!gx(f)||!combat.enemy(f,target))return;
  const state=combat.storyGXTacticsV302,until=combat.time+constants.focusSeconds;
  for(const previous of [...state.focuses])if(previous.team===f.team)endFocus(combat,previous,false);
  const focus={target:target.id,source:f.id,team:f.team,until};state.focuses.push(focus);updateFocusView(state);
  for(const ally of combat.fighters)if(ally.id!==0&&ally.hp>0&&ally.team===f.team&&combat.enemy(ally,target)){
   ally.target=target.id;ally.think=constants.focusSeconds;ally.gxFocusV302=focus;
  }
  combat.emit('storygxfocus',{id:target.id,source:f.id,team:f.team,until,seconds:constants.focusSeconds});
 }
 function dangerSpot(combat,f,target){
  const allies=combat.fighters.filter(a=>a!==f&&a.hp>0&&a.team===f.team&&combat.enemy(a,target)&&distance(a,f)<6);
  if(!allies.length)return null;
  const weight=a=>a.animal?3:a.storyGX||a.eliteBotV295?2:1;
  const score=p=>allies.reduce((n,a)=>n+weight(a)*Math.max(0,1-distance(a,p)/3),0);
  let best={x:f.x,z:f.z,score:score(f),current:true};
  for(const a of allies){
   const d=distance(a,target)||1,p={x:a.x+(a.x-target.x)/d*.85,z:a.z+(a.z-target.z)/d*.85};
   combat.bound(p,16.5);p.score=score(p)-distance(p,f)*.12;p.current=false;
   if(p.score>best.score+.12)best=p;
  }
  return best;
 }
 function clearShot(combat,f,target){
  const dx=target.x-f.x,dz=target.z-f.z,d=Math.hypot(dx,dz);if(d<.01)return false;
  for(const other of combat.fighters){
   if(other===f||other===target||other.hp<=0)continue;
   const along=((other.x-f.x)*dx+(other.z-f.z)*dz)/d;
   const side=Math.abs((other.x-f.x)*dz-(other.z-f.z)*dx)/d;
   if(along>.2&&along<d-.25&&side<(other.animal?.7:.48))return false;
  }
  return true;
 }
 // Conservative chest impact: no critical bonus, no lucky minimum-damage roll.
 // It is an AI estimate, not guaranteed damage through a block or dodge.
 function spearDamage(combat,f,target){
  const s=f.itemStats||{},t=target.itemStats||{},defense=Math.max(.1,target.defenseBonus||1);
  let base=f.id===0?30:20;
  const item=f.itemPowerSlots?.main_hand||f.equipment?.weapon?.item;
  if(item?.stat_version===10&&root.LudusItemSystem){
   const power=root.LudusItemSystem.naturalValues(item).physical_power?.effective||0;
   const reference=root.LudusItemSystem.baseStats(item.kind).physical_power||7;
   const other=clamp((s.physical_power||0)-power,0,50),attack=(f.nativeAttackBonus??1)+other/50;
   base*=attack/Math.max(.000001,f.attackBonus??1)*Math.max(.01,power/reference);
  }
  base*=1-clamp(((t.damage_reduction||0)+(t.projectile_resistance||0))/100,0,.55);
  base*=defense/Math.max(.1,defense-clamp(t.physical_defense||0,0,50)/50*clamp((s.armor_penetration||0)/100,0,.6));
  base*=clamp(.8+(s.minimum_damage||0)/100,.8,1);
  base*=(f.team===0?.5:.55)*(f.attackBonus??1)/defense;
  base*=target.chest?.8:1.12;if((target.body?.chest??100)<30)base*=1.5;
  return Math.max(1,Math.round(base));
 }
 function canSpecial(combat,f,index,kind){
  const cost=root.StaffCombatV288?.specialCost(f,26,kind,index?f.offhand:f.weapon,index)??26;
  return f.action==='idle'&&f.cooldown<=0&&f.stunUntil<=combat.time&&f.stamina>=cost&&(f.skillReady?.[index]||0)<=combat.time;
 }
 function tryThrow(combat,f,target,finisherOnly=false){
  if(f.weapon!=='spear'||!canSpecial(combat,f,0,'throw')||target.action==='dodge'||distance(f,target)>constants.throwRange||!clearShot(combat,f,target))return false;
  const finish=target.hp<=spearDamage(combat,f,target);
  if(finisherOnly&&!finish)return false;
  if(!finish){
   if(distance(f,target)<2.4||combat.time<(f.gxThrowDecisionV302||0))return false;
   f.gxThrowDecisionV302=combat.time+constants.decisionSeconds;
   if(combat.random()>=constants.throwChance)return false;
  }
  f.target=target.id;return combat.special(f.id,0);
 }
 function cancelPull(combat,f,m,miss){
  if(f.skillMotion===m)f.skillMotion=null;
  if(f.action==='hook'){f.action='recover';f.timer=0;f.duration=.28;f.cooldown=Math.max(f.cooldown||0,.28);}
  if(miss)combat.emit('storygxpullmiss',{id:f.id,target:m.target});
 }
 function install(combat,context){
  if(!eligible(context)){if(combat.storyGXTacticsV302)cleanup(combat);return false;}
  if(combat.storyGXTacticsV302){combat.storyGXTacticsV302.enabled=true;return true;}
  const state={enabled:true,focus:null,focuses:[],fallbackAI:null};combat.storyGXTacticsV302=state;
  const original=Object.fromEntries(['special','botStep','nearest','tick','reset','landProjectile','canPickup'].map(k=>[k,combat[k]]));
  const oldTarget= combat.storyGXTargetV302;
  combat.storyGXTargetV302=function(f){
   if(!active(this))return typeof oldTarget==='function'?oldTarget.call(this,f):this.fighters[0];
   return focusTarget(this,f)||this.nearest(f);
  };
  combat.nearest=function(f,max=Infinity){
   const target=focusTarget(this,f);
   if(target)return distance(f,target)<max?target:null;
   return original.nearest.call(this,f,max);
  };
  combat.special=function(id=0,index=0){
   const f=this.fighters[id];
   if(!active(this)||!gx(f))return original.special.call(this,id,index);
   const kind=this.specialKind(f,index);
   if(state.fallbackAI===id&&['throw','pull'].includes(kind))return false;
   const ok=original.special.call(this,id,index);
   if(ok&&kind==='pull'&&f.skillMotion){
    f.skillMotion.gxPullV302={success:this.random()<constants.pullChance,focusStarted:false};
   }
   if(ok&&kind==='throw'){
    const projectile=this.projectiles.at(-1);
    if(projectile?.owner===id&&projectile.kind==='spear')projectile.gxOwnerV302=id;
   }
   return ok;
  };
  combat.landProjectile=function(projectile){
   if(projectile.gxOwnerV302===undefined)return original.landProjectile.call(this,projectile);
   if(projectile.gxLandedV302)return;
   projectile.gxLandedV302=true;
   const owner=this.fighters[projectile.gxOwnerV302];
   if(!active(this)||!gx(owner))return;
   // Preserve the same item entry through flight, ground presentation and pickup.
   // This drop is local equipment, never a player reward or a newly minted spear.
   const drop={id:++this.dropSequence,kind:projectile.kind,itemEntry:projectile.itemEntry,slot:'weapon',
    durability:projectile.durability,x:projectile.x,z:projectile.z,gxOwnerV302:owner.id};
   this.bound(drop,16.8);this.drops.push(drop);
  };
  combat.canPickup=function(f,drop){
   if(drop?.gxOwnerV302!==undefined)return active(this)&&gx(f)&&f.id===drop.gxOwnerV302&&!f.weapon&&!drop.shattered;
   return original.canPickup.call(this,f,drop);
  };
  combat.botStep=function(f,dt){
   if(!active(this))return original.botStep.call(this,f,dt);
   const focus=focusFor(this,f),forced=focus?this.fighters[focus.target]:null;
   if(forced){f.target=forced.id;f.think=Math.max(.1,focus.until-this.time);f.gxFocusV302=focus;}
   if(!gx(f))return original.botStep.call(this,f,dt);
   const target=forced||this.nearest(f);if(!target)return;
   f.target=target.id;f.think=.2;
   const spear=!f.weapon&&this.drops.find(d=>d.gxOwnerV302===f.id&&d.kind==='spear');
   if(spear){
    const d=distance(f,spear);f.pickupHand='weapon';
    if(d<=1.8){if(this.pickup(f.id,spear.id))return;}
    else{
     const step=Math.min(d,2.45*(f.speedBonus||1)*(f.body.legs<30?.75:1)*dt);
     f.x+=(spear.x-f.x)/d*step;f.z+=(spear.z-f.z)/d*step;f.move=.75;
     f.angle=Math.atan2(spear.x-f.x,spear.z-f.z);this.bound(f);return;
    }
   }
   const finishingTargets=forced?[forced]:[this.fighters[0],...this.fighters.filter(v=>v.id!==0)];
   const finisher=finishingTargets.find(v=>this.enemy(f,v)&&v.hp<=spearDamage(this,f,v)&&
    v.action!=='dodge'&&distance(f,v)<=constants.throwRange&&clearShot(this,f,v));
   if(finisher&&tryThrow(this,f,finisher,true))return;
   const pullReady=f.offhand==='whip'&&canSpecial(this,f,1,'pull');
   const spot=pullReady?dangerSpot(this,f,target):null;
   if(pullReady&&distance(f,target)<=constants.pullRange&&target.action!=='dodge'&&(!spot||spot.current||distance(f,spot)<.55)){
    if(this.special(f.id,1))return;
   }
   // Retreat toward nearby support before drawing the target in; do not kite forever.
   if(pullReady&&spot&&!spot.current&&distance(f,spot)>.55&&distance(f,target)<6){
    if(this.time>=(f.gxRepositionReadyV302||0)){
     f.gxRepositionUntilV302=this.time+1.6;f.gxRepositionReadyV302=this.time+4;
    }
    if(this.time<(f.gxRepositionUntilV302||0)){
     const d=distance(f,spot),speed=2.1*(f.speedBonus||1)*(f.body.legs<30?.75:1),step=Math.min(d,speed*dt);
     f.x+=(spot.x-f.x)/d*step;f.z+=(spot.z-f.z)/d*step;f.move=.55;
     f.angle=Math.atan2(target.x-f.x,target.z-f.z);this.bound(f);return;
    }
   }
   if(tryThrow(this,f,target))return;
   state.fallbackAI=f.id;try{return original.botStep.call(this,f,dt);}finally{state.fallbackAI=null;}
  };
  combat.tick=function(dt,input){
   if(!state.enabled)return original.tick.call(this,dt,input);
   if(this.finished){cleanup(this);return original.tick.call(this,dt,input);}
   if(!Number.isFinite(dt)||dt<=0)return;
   const step=clamp(dt,0,.05),pulls=[];
   this.drops=this.drops.filter(d=>d.gxOwnerV302===undefined||gx(this.fighters[d.gxOwnerV302]));
   focusTarget(this,this.fighters[1]||this.fighters[0]);
   for(const f of this.fighters){
    const m=f.skillMotion,mark=m?.gxPullV302;if(!mark)continue;
    const t=this.fighters[m.target];
    if(!gx(f)||f.action!=='hook'||f.stunUntil>this.time||!this.enemy(f,t)||f[m.slot]!=='whip'){
     cancelPull(this,f,m,false);continue;
    }
    if(!m.done&&m.age+step>=.18&&(!mark.success||distance(f,t)>constants.pullRange+.25||t.action==='dodge')){
     cancelPull(this,f,m,true);continue;
    }
    pulls.push({f,t,m,mark,x:t.x,z:t.z});
   }
   const result=original.tick.call(this,dt,input);
   for(const p of pulls)if(!p.mark.focusStarted&&p.m.done&&p.mark.success&&p.f.hp>0&&p.t.hp>0&&Math.hypot(p.t.x-p.x,p.t.z-p.z)>.001){
    p.mark.focusStarted=true;startFocus(this,p.f,p.t);
   }
   if(this.finished)cleanup(this);
   else focusTarget(this,this.fighters[1]||this.fighters[0]);
   return result;
  };
  combat.reset=function(...args){cleanup(this);state.fallbackAI=null;return original.reset.apply(this,args);};
  return true;
 }
 const api=Object.freeze({version:302,constants,eligible,install,dangerSpot,spearDamage});
 root.StoryGXTacticsV302=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
