const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),exercise=require('../gladiator-exercise-v46.js');
const read=file=>fs.readFileSync(path.join(root,file),'utf8'),story={mode:'story',singlePlayer:true};
function fixture(random=()=>.999,passive=true){
 const html=read('arena.html'),c=vm.createContext({console,LudusExercise:exercise});
 for(const file of ['combat-curves-v163.js','combat-motion-v163.js'])vm.runInContext(read(file),c);
 const start=html.indexOf('var ArenaClasses='),marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",end="})(typeof window!=='undefined'?window:globalThis);";
 vm.runInContext(html.slice(start,html.indexOf(end,html.indexOf(marker,start))+end.length),c);
 const load=html.indexOf('var LudusLoadout='),finish=html.indexOf('})();',html.indexOf('P.damageProjectileV10=',load))+5;
 vm.runInContext(html.slice(load,finish).replace(/<\/script>[\s\S]*?<script[^>]*>/g,''),c);
 for(const file of ['combat-specials-v261.js','story-gx-v302.js','story-gx-tactics-v302.js','arena-animals-v298.js','assets/animals-v298/strikes.js','assets/animals-v300/strikes.js'])vm.runInContext(read(file),c);
 c.HandSpecials.install(c.ArenaCombat);
 const sim=new c.ArenaCombat(random).reset('normal','murmillo','4x5');sim.fighters=sim.fighters.slice(0,5);
 if(passive)sim.botStep=()=>{};
 const snapshot=c.StoryGXV302.buildLoadout('gx5'),f=sim.fighters[1],p=sim.fighters[0];
 f.gearBase=snapshot.gladiator;f.equipment=Object.fromEntries(snapshot.items.map(item=>[c.LudusLoadout.combatSlot(item.equipped_slot,item),{item,token:null}]));c.LudusLoadout.refresh(f,true);
 Object.assign(f,{storyGX:'gx5',team:1,x:0,z:0,angle:0,target:0,action:'idle',cooldown:0,stunUntil:0,skillReady:[0,0],stamina:100,maxStamina:100});
 Object.assign(p,{team:0,x:0,z:1.9,angle:Math.PI,hp:10000,maxHp:10000,cooldown:999,shield:false,chest:false,itemStats:{},defenseBonus:1});
 for(const [i,other]of sim.fighters.entries())if(i>1)Object.assign(other,{team:i===4?0:1,x:i===4?8:i*2,z:i===4?8:-2,hp:10000,maxHp:10000,cooldown:999});
 c.StoryGXTacticsV302.install(sim,story);
 return {c,api:c.StoryGXTacticsV302,sim,f,p};
}
function advance(sim,seconds,dt=1/60){for(let t=0;t<seconds-1e-8;t+=dt)sim.tick(dt,{});}
function noAI(v){v.sim.botStep=()=>{};}
function pull(v){assert.equal(v.sim.special(1,1),true);}
function equipGX5(v,f,overrides={}){
 const snapshot=v.c.StoryGXV302.buildLoadout('gx5');
 f.gearBase=snapshot.gladiator;f.equipment=Object.fromEntries(snapshot.items.map(item=>[v.c.LudusLoadout.combatSlot(item.equipped_slot,item),{item,token:null}]));v.c.LudusLoadout.refresh(f,true);
 Object.assign(f,{storyGX:'gx5',action:'idle',cooldown:0,stunUntil:0,skillReady:[0,0],stamina:100,maxStamina:100,...overrides});
}

test('strict single-player Story eligibility never hooks ordinary modes',()=>{
 for(const context of [{mode:'solo20',singlePlayer:true},{mode:'story'},{...story,ranked:true},{...story,multiplayer:true},{...story,naval:true},{...story,pit:true},{...story,survival:true}]){
  const v=fixture(),sim=new v.c.ArenaCombat(),before=sim.botStep;
  assert.equal(v.api.install(sim,context),false);assert.equal(sim.botStep,before);assert.equal(sim.storyGXTacticsV302,undefined);
 }
});
test('eight of ten controlled eligible whip rolls capture, travel visibly, and start one focus event',()=>{
 let captures=0;
 for(let i=0;i<10;i++){
  const v=fixture(()=>i/10);noAI(v);pull(v);assert.equal(v.p.z,1.9,'no teleport at cast');
  advance(v.sim,.16);assert.equal(v.p.z,1.9,'wind-up preserves target position');
  advance(v.sim,.06);const events=v.sim.events.filter(e=>e.type==='storygxfocus');
  if(i<8){captures++;assert.ok(v.p.z<1.9&&v.p.z>.85);assert.equal(events.length,1);assert.equal(events[0].seconds,6);}
  else{assert.equal(v.p.z,1.9);assert.equal(events.length,0);assert.ok(v.sim.events.some(e=>e.type==='storygxpullmiss'));}
  advance(v.sim,.8);assert.ok(v.sim.events.filter(e=>e.type==='storygxfocus').length<=1);
 }
 assert.equal(captures,8);
});
test('interrupted, evaded, and out-of-range windups never pull or focus',()=>{
 for(const cause of ['death','hurt','stun','dodge','range']){
  const v=fixture(()=>0);noAI(v);pull(v);advance(v.sim,.1);
  if(cause==='death')v.f.hp=0;
  if(cause==='hurt')Object.assign(v.f,{action:'hurt',timer:0,duration:.5});
  if(cause==='stun')v.f.stunUntil=10;
  if(cause==='dodge')Object.assign(v.p,{action:'dodge',timer:0,duration:.5,dx:0,dz:0});
  if(cause==='range')v.p.z=5;
  const z=v.p.z;advance(v.sim,.5);assert.equal(v.p.z,z,cause);assert.equal(v.sim.storyGXTacticsV302.focus,null,cause);
 }
});
test('a non-player enemy pull rallies only the pulling team against the captured opponent',()=>{
 const v=fixture(()=>0);noAI(v);const ally=v.sim.fighters[4],other=v.sim.fighters[3];
 Object.assign(ally,{x:0,z:1.9});Object.assign(other,{team:2,x:8,z:8});v.p.x=10;v.f.target=4;
 pull(v);advance(v.sim,.3);assert.ok(ally.z<1.9);assert.equal(v.sim.storyGXTacticsV302.focus.target,4);
 assert.equal(v.sim.nearest(v.sim.fighters[2]),ally);assert.equal(other.gxFocusV302,undefined,'third-party enemies are not rallied');
 assert.equal(v.p.gxFocusV302,undefined);assert.equal(ally.gxFocusV302,undefined);
 assert.ok(v.sim.events.some(e=>e.type==='storygxfocus'&&e.id===4&&e.team===1));
});
test('allied GX-5 rallies allied bots and animals without forcing the player target or controls',()=>{
 const v=fixture(()=>0);noAI(v);const target=v.sim.fighters[2],enemy=v.sim.fighters[3],ally=v.sim.fighters[4];
 Object.assign(v.f,{team:0,target:2});Object.assign(target,{x:0,z:1.9});Object.assign(enemy,{x:8,z:9});
 Object.assign(ally,{animal:'hyena',x:8,z:8,cooldown:999,attackIndex:0});
 Object.assign(v.p,{x:8,z:10,target:3,think:.7});v.sim.lockedTarget=3;
 pull(v);advance(v.sim,.25);const focus=v.sim.storyGXTacticsV302.focus;
 assert.equal(focus.team,0);assert.equal(focus.target,2);assert.equal(focus.until-v.sim.events.find(e=>e.type==='storygxfocus').time,6);
 assert.equal(v.sim.nearest(ally),target);assert.equal(v.sim.storyGXTargetV302(ally),target);
 assert.equal(v.sim.nearest(v.p),enemy,'human nearest selection is not forced to the rally target');
 assert.equal(v.p.target,3);assert.equal(v.sim.lockedTarget,3);assert.equal(v.p.gxFocusV302,undefined);
 assert.equal(target.gxFocusV302,undefined);assert.equal(enemy.gxFocusV302,undefined);
 v.c.ArenaAnimalsV298.botStep(v.sim,ally,.01);assert.equal(ally.target,2);assert.equal(v.sim.enemy(ally,v.sim.fighters[ally.target]),true);
 Object.assign(target,{team:0});v.sim.tick(.01);
 assert.equal(v.sim.storyGXTacticsV302.focus,null,'a target becoming friendly cancels the rally');
 assert.equal(ally.gxFocusV302,undefined);assert.equal(v.sim.nearest(ally),enemy);
});
test('opposing GX-5 rallies coexist and each expiry releases only its own team',()=>{
 const v=fixture(()=>0);noAI(v);const target=v.sim.fighters[2],allyGX=v.sim.fighters[4],enemy=v.sim.fighters[3];
 Object.assign(v.f,{x:-4,z:0});Object.assign(v.p,{x:-4,z:1.9});Object.assign(target,{x:4,z:1.9});Object.assign(enemy,{x:0,z:-6});
 equipGX5(v,allyGX,{team:0,x:4,z:0,target:2});
 pull(v);advance(v.sim,.25);const enemyFocus=v.sim.storyGXTacticsV302.focus;
 assert.equal(v.sim.special(4,1),true);advance(v.sim,.25);
 const state=v.sim.storyGXTacticsV302,alliedFocus=state.focuses.find(f=>f.team===0);
 assert.equal(state.focuses.length,2);assert.equal(state.focus,enemyFocus,'.focus retains the player-target compatibility view');
 assert.equal(v.sim.nearest(enemy),v.p);assert.equal(v.sim.nearest(allyGX),target);
 assert.equal(enemy.gxFocusV302,enemyFocus);assert.equal(allyGX.gxFocusV302,alliedFocus);assert.equal(v.p.gxFocusV302,undefined);
 for(const f of v.sim.fighters.filter(f=>f.gxFocusV302))assert.equal(v.sim.enemy(f,v.sim.fighters[f.target]),true,'rally never targets a teammate');
 v.sim.time=enemyFocus.until+.001;v.sim.tick(.01);
 assert.equal(state.focuses.length,1);assert.equal(state.focus,alliedFocus);assert.equal(enemy.gxFocusV302,undefined);
 assert.equal(allyGX.gxFocusV302,alliedFocus);assert.equal(v.sim.nearest(allyGX),target);
 v.sim.time=alliedFocus.until+.001;v.sim.tick(.01);assert.equal(state.focus,null);assert.equal(state.focuses.length,0);
 assert.ok(v.sim.fighters.every(f=>!f.gxFocusV302));
 const ended=v.sim.events.filter(e=>e.type==='storygxfocusend');assert.equal(ended.length,2);assert.equal(ended[0].id,0);assert.equal(ended[1].id,2);
});
test('allied rally source death, target death, finish and reset clear markers and active records',()=>{
 for(const cause of ['source','target','finish','reset']){
  const v=fixture(()=>0);noAI(v);const target=v.sim.fighters[2];
  Object.assign(v.f,{team:0,target:2});Object.assign(target,{x:0,z:1.9});v.p.x=10;
  pull(v);advance(v.sim,.25);const state=v.sim.storyGXTacticsV302;assert.equal(state.focuses.length,1);
  if(cause==='source')v.f.hp=0;
  if(cause==='target')target.hp=0;
  if(cause==='finish')v.sim.finished=true;
  if(cause==='reset')v.sim.reset();else v.sim.tick(.01);
  assert.equal(state.focus,null,cause);assert.equal(state.focuses.length,0,cause);assert.ok(v.sim.fighters.every(f=>!f.gxFocusV302),cause);
  if(cause==='finish'||cause==='reset')assert.equal(state.enabled,false,cause);
 }
});
test('all living player-enemies focus for six simulation seconds and then select nearest again, including animals',()=>{
 const v=fixture(()=>0);noAI(v);const enemy=v.sim.fighters[2],animal=v.sim.fighters[3],ally=v.sim.fighters[4];
 Object.assign(enemy,{x:8,z:8,storyGX:'gx2'});Object.assign(ally,{x:8,z:9});Object.assign(animal,{animal:'hyena',x:-8,z:-8,cooldown:999,attackIndex:0});
 pull(v);advance(v.sim,.25);const focus=v.sim.storyGXTacticsV302.focus;assert.ok(focus);
 assert.equal(v.sim.nearest(enemy),v.p);assert.equal(v.sim.storyGXTargetV302(animal),v.p);assert.equal(v.sim.nearest(enemy,1),null,'range gates still apply');assert.notEqual(ally.target,0);
 const startTime=v.sim.time;v.sim.tick(0);assert.equal(v.sim.time,startTime,'pause does not consume focus');
 v.sim.time=focus.until-.02;v.sim.tick(.01);assert.equal(v.sim.nearest(enemy),v.p);
 v.sim.tick(.02);assert.equal(v.sim.storyGXTacticsV302.focus,null);assert.equal(v.sim.nearest(enemy),ally);assert.equal(enemy.think,0);
 Object.assign(animal,{x:7,z:9});assert.equal(v.sim.storyGXTargetV302(animal),ally);
 v.c.ArenaAnimalsV298.botStep(v.sim,animal,.01);assert.equal(animal.target,ally.id,'actual animal AI uses the scoped target callback');
});
test('ordinary throws use a 60% decision roll and cooldown, carry the real +7 item, and never replace it for free',()=>{
 for(const roll of [.599999,.6]){
  let calls=0;const v=fixture(()=>{calls++;return roll;});v.p.z=5;v.f.offhand=null;
  const held=v.f.equipment.weapon.item;v.sim.botStep(v.f,1/60);
  assert.equal(v.sim.projectiles.length,roll<.6?1:0);
  if(roll<.6){assert.equal(v.sim.projectiles[0].itemEntry.item,held);assert.equal(held.enhancement,7);assert.equal(v.f.weapon,null);assert.equal(v.f.equipment.weapon,undefined);advance(v.sim,1);assert.ok(v.p.hp<10000);assert.equal(v.f.weapon,null);}
  else{const count=calls;for(let i=0;i<50;i++)v.sim.botStep(v.f,1/60);assert.equal(calls,count,'no per-frame rerolls');v.sim.time=2;v.sim.botStep(v.f,1/60);assert.equal(calls,count+1);}
 }
});
test('the same +7 spear lands visibly, can only be recovered by its owner, and can be thrown again',()=>{
 const v=fixture(()=>0);v.sim.allowDrops=false;v.p.z=5;v.f.offhand=null;
 const item=v.f.equipment.weapon.item,entry=v.f.equipment.weapon,botStep=v.sim.botStep;
 v.sim.botStep(v.f,1/60);const projectile=v.sim.projectiles[0];assert.ok(projectile);
 v.sim.botStep=()=>{};advance(v.sim,1);
 assert.equal(v.sim.drops.length,1);const drop=v.sim.drops[0];
 assert.equal(drop.itemEntry,entry);assert.equal(drop.itemEntry.item,item);assert.equal(v.sim.canPickup(v.p,drop),false);assert.equal(v.sim.canPickup(v.sim.fighters[2],drop),false);assert.equal(v.sim.canPickup(v.f,drop),true);
 v.sim.landProjectile(projectile);assert.equal(v.sim.drops.length,1,'landing is once-only');
 const start={x:v.f.x,z:v.f.z};v.sim.botStep=botStep;v.sim.tick(.05);assert.ok(Math.hypot(v.f.x-start.x,v.f.z-start.z)>0,'owner walks to grounded spear');
 for(let i=0;i<240&&!v.f.weapon;i++)v.sim.tick(1/60);
 assert.equal(v.f.weapon,'spear');assert.equal(v.f.equipment.weapon.item,item);assert.equal(v.sim.drops.length,0);assert.equal(v.sim.projectiles.length,0);
 Object.assign(v.f,{x:0,z:0,action:'idle',cooldown:0,stamina:100});v.p.z=5;v.sim.time=8.1;v.sim.botStep(v.f,1/60);
 assert.equal(v.sim.projectiles.length,1);assert.equal(v.sim.projectiles[0].itemEntry.item,item);assert.equal(v.f.weapon,null);
 v.sim.botStep=()=>{};advance(v.sim,1);assert.equal(v.sim.drops.length,1);
 v.f.hp=0;v.sim.tick(.01);assert.equal(v.sim.drops.length,0,'owner death clears local recoverable spear');
});
test('a predicted finishing spear takes priority even on a losing random roll; obstruction still blocks the shot',()=>{
 const v=fixture(()=>.999);v.p.z=5;v.p.hp=1;v.f.offhand=null;Object.assign(v.sim.fighters[4],{x:1.5,z:1});
 assert.ok(v.api.spearDamage(v.sim,v.f,v.p)>=1);v.sim.botStep(v.f,1/60);assert.equal(v.sim.projectiles.length,1);advance(v.sim,1);assert.equal(v.p.hp,0);
 const blocked=fixture(()=>0);blocked.p.z=5;blocked.p.hp=1;blocked.f.offhand=null;Object.assign(blocked.sim.fighters[2],{x:0,z:2.5});blocked.sim.botStep(blocked.f,1/60);assert.equal(blocked.sim.projectiles.length,0);
});
test('danger positioning chooses living allied support, stays inside bounds, and excludes hostile characters',()=>{
 const v=fixture(()=>.999),ally=v.sim.fighters[2],hostile=v.sim.fighters[3];v.p.z=4;
 Object.assign(ally,{x:1,z:-2,animal:'hyena'});Object.assign(hostile,{x:0,z:1,team:2,storyGX:'gx4'});
 const spot=v.api.dangerSpot(v.sim,v.f,v.p);assert.ok(spot&&spot.z<0);const before=Math.hypot(v.f.x-spot.x,v.f.z-spot.z);
 v.sim.botStep(v.f,.05);assert.ok(Math.hypot(v.f.x-spot.x,v.f.z-spot.z)<before);assert.ok(Math.hypot(v.f.x,v.f.z)<=17.1);
 ally.hp=0;assert.equal(v.api.dangerSpot(v.sim,v.f,v.p),null);
});
test('death, finish and reset clear rally state and pending pulls; repeated install stays idempotent',()=>{
 const v=fixture(()=>0);noAI(v);pull(v);advance(v.sim,.25);assert.ok(v.sim.storyGXTacticsV302.focus);
 v.p.hp=0;v.sim.tick(.01);assert.equal(v.sim.storyGXTacticsV302.focus,null);
 v.sim.reset();assert.equal(v.sim.storyGXTacticsV302.enabled,false);assert.ok(v.sim.fighters.every(f=>!f.storyGX&&!f.gxFocusV302));
 const tick=v.sim.tick;v.api.install(v.sim,story);v.api.install(v.sim,story);assert.equal(v.sim.tick,tick);
 assert.equal(v.api.install(v.sim,{mode:'ranked',singlePlayer:false}),false);assert.equal(v.sim.storyGXTacticsV302.enabled,false);
 const w=fixture(()=>0);noAI(w);pull(w);w.sim.finished=true;w.sim.tick(.05);assert.equal(w.f.skillMotion,null);assert.equal(w.sim.storyGXTacticsV302.enabled,false);
});
