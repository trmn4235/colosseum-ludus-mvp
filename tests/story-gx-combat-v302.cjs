const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),exercise=require('../gladiator-exercise-v46.js');
const context={mode:'story',singlePlayer:true};
function fixture(key='gx2',enabled=true){
 const html=fs.readFileSync(path.join(root,'arena.html'),'utf8'),c=vm.createContext({console,LudusExercise:exercise});
 for(const file of ['combat-curves-v163.js','combat-motion-v163.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c);
 const start=html.indexOf('var ArenaClasses='),marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",end="})(typeof window!=='undefined'?window:globalThis);";
 vm.runInContext(html.slice(start,html.indexOf(end,html.indexOf(marker,start))+end.length),c);
 const load=html.indexOf('var LudusLoadout='),finish=html.indexOf('})();',html.indexOf('P.damageProjectileV10=',load))+5;
 vm.runInContext(html.slice(load,finish).replace(/<\/script>[\s\S]*?<script[^>]*>/g,''),c);
 for(const file of ['combat-specials-v261.js','story-gx-v302.js','story-gx-combat-v302.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c);
 c.HandSpecials.install(c.ArenaCombat);
 const combat=new c.ArenaCombat(()=>.999).reset('normal','murmillo','4x5'),api=c.StoryGXCombatV302;
 const [v,a]=combat.fighters;combat.botStep=()=>{};
 for(const f of combat.fighters){f.hp=0;f.cooldown=999;}
 Object.assign(v,{hp:1000,maxHp:1000,x:0,z:1.7,angle:Math.PI,team:0,shield:false,chest:false,helmet:false,shoulders:false,greaves:false,itemStats:{},action:'idle'});
 Object.assign(a,{hp:1000,maxHp:1000,x:0,z:0,angle:0,team:1,action:'idle',target:0,cooldown:0});
 if(enabled){api.install(combat,context,{loadout:c.LudusLoadout});api.apply(combat,a,key);}
 return {c,combat,api,a,v};
}
function advance(combat,seconds,dt=1/60){for(let t=0;t<seconds-1e-8;t+=dt)combat.tick(dt,{});}
function plain(f,extra={}){Object.assign(f,{hp:1000,maxHp:1000,action:'idle',stunUntil:0,cooldown:999,shield:false,chest:false,helmet:false,shoulders:false,greaves:false,weapon:null,offhand:null,leftGear:null,itemStats:{},...extra});return f;}

test('only explicit single-player Story can install; all five loadouts use genuine +7 item stats',()=>{
 for(const bad of [{},{mode:'story'},{mode:'4x5',singlePlayer:true},{...context,ranked:true},{...context,naval:true},{...context,pit:true},{...context,multiplayer:true}]){
  const f=fixture('gx1',false),damage=f.combat.damage;assert.equal(f.api.install(f.combat,bad,{loadout:f.c.LudusLoadout}),false);assert.equal(f.combat.damage,damage);
 }
 for(const key of ['gx1','gx2','gx3','gx4','gx5']){
  const f=fixture(key),items=Object.values(f.a.equipment).map(e=>e.item);
  assert.equal(items.length,6);assert.ok(items.every(i=>i.enhancement===7&&i.stat_version===10));assert.equal(f.a.storyGX,key);assert.equal(f.combat.allowDrops,false);
  const expected=f.c.StoryGXV302.buildLoadout(key),b={...f.a};f.c.LudusLoadout.apply(b,expected.gladiator,expected.items);
  assert.equal(f.a.attackBonus,b.attackBonus);assert.equal(f.a.defenseBonus,b.defenseBonus);assert.equal(f.a.maxHp,b.maxHp);
  const stats=JSON.stringify(f.a.itemStats);f.c.LudusLoadout.refresh(f.a);assert.equal(JSON.stringify(f.a.itemStats),stats);
  const damage=f.combat.damage;assert.equal(f.api.install(f.combat,context,{loadout:f.c.LudusLoadout}),f.combat);assert.equal(f.combat.damage,damage);
 }
});

test('GX1 chance gate yields eight captures for ten evenly spaced rolls, with visible travel and normal hold',()=>{
 let caught=0;
 for(let i=0;i<10;i++){
  const f=fixture('gx1');f.v.z=3.5;f.combat.random=()=>.05+i/10;
  assert.equal(f.combat.special(f.a.id,1),true);f.combat.random=()=>.999;
  assert.equal(f.combat.nets.length,1);assert.equal(f.combat.nets[0].victim,null);
  advance(f.combat,.25);assert.equal(f.combat.events.some(e=>e.type==='netcatch'),false);
  advance(f.combat,1);
  if(f.combat.events.some(e=>e.type==='netcatch')){caught++;assert.ok(f.v.stunUntil>f.combat.time);}
  assert.equal(f.combat.events.filter(e=>e.type==='netcatch').length,i<8?1:0);
 }
 assert.equal(caught,8);
});

test('GX1 never captures a dead, distant, rolling, or physically occluded target',()=>{
 for(const cause of ['dead-owner','dead-target','range','roll','occluded']){
  const f=fixture('gx1');f.v.z=3.5;f.combat.random=()=>0;assert.equal(f.combat.special(1,1),true);f.combat.random=()=>.999;
  if(cause==='dead-owner')f.a.hp=0;
  if(cause==='dead-target')f.v.hp=0;
  if(cause==='range')f.v.z=9;
  if(cause==='occluded')plain(f.combat.fighters[2],{team:1,x:0,z:1.5});
  if(cause==='roll'){advance(f.combat,.65);Object.assign(f.v,{action:'dodge',timer:0,duration:1,dx:0,dz:0});}
  advance(f.combat,1.5);assert.equal(f.combat.events.some(e=>e.type==='netcatch'),false,cause);
 }
});

test('GX1 direct throwNet and special share exactly one roll; rejected casts consume no chance',()=>{
 for(const direct of [false,true])for(const chance of [.799999,.8]){
  const f=fixture('gx1');f.v.z=3;let rolls=0;f.combat.random=()=>{rolls++;return chance;};
  const cast=()=>direct?f.combat.throwNet(f.a.id,f.v.id):f.combat.special(f.a.id,1);
  f.v.z=8;assert.equal(cast(),false);assert.equal(rolls,0);
  f.v.z=3;assert.equal(cast(),true);assert.equal(rolls,1);
  assert.equal(f.combat.nets[0].storyGX302.allowed,chance<.8);
  assert.equal(cast(),false);assert.equal(rolls,1);
 }
});

test('GX2 heals half of actual removed HP, capped by missing HP, once for thrown and lethal hits',()=>{
 for(const projectile of [false,true]){
  const f=fixture('gx2');f.a.hp=20;f.a.maxHp=100;f.v.hp=17;
  const item=f.a.equipment.weapon.item;
  if(projectile)f.combat.damageProjectileV10(f.a,f.v,{kind:'gladius',itemEntry:{item}},10000,'chest',false);
  else f.combat.damage(f.a,f.v,10000,'chest',false);
  assert.equal(f.v.hp,0);assert.equal(f.a.hp,28.5);assert.equal(f.combat.events.filter(e=>e.type==='gxheal').length,1);
 }
 const f=fixture('gx2');f.a.hp=f.a.maxHp-1;const before=f.a.hp;f.combat.damage(f.a,f.v,100,'chest',false);assert.equal(f.a.hp,before+1);
 const ally=plain(f.combat.fighters[2],{team:1});const hp=f.a.hp;f.combat.damage(f.a,ally,100,'chest',false);assert.equal(f.a.hp,hp);
});

test('GX2 blocked hits and passive evades grant no healing',()=>{
 const f=fixture('gx2');f.a.hp=20;Object.assign(f.a,{action:'attack',attackWeapon:'gladius',attackRegion:'chest',attackKind:'light',attackProfile:f.c.ArenaMotion.profile('gladius')});
 Object.assign(f.v,{shield:true,blocking:true,stamina:1000,guardPressedAt:-99});
 f.combat.hit(f.a,f.v,false);assert.equal(f.a.hp,20);assert.equal(f.combat.events.some(e=>e.type==='gxheal'),false);
 f.v.shield=false;f.v.action='idle';f.v.itemStats={dodge_rate:20};f.combat.random=()=>0;
 f.combat.damage(f.a,f.v,100,'chest');assert.equal(f.a.hp,20);
});

test('GX3 cuts several nearby frontal enemies once per swing at 120, 60 and 20 Hz',()=>{
 for(const dt of [1/120,1/60,.05]){
  const f=fixture('gx3');f.a.hp=f.a.maxHp=1000;
  const second=plain(f.combat.fighters[2],{team:0,x:.8,z:1.8}),ally=plain(f.combat.fighters[3],{team:1,x:-.8,z:1.8});
  const far=plain(f.combat.fighters[4],{team:0,x:0,z:3.3}),behind=plain(f.combat.fighters[5],{team:0,x:0,z:-1.8});
  assert.equal(f.combat.attack(f.a.id),true);assert.equal(f.a.attackWeapon,'halberd');assert.ok(['swordA','swordB','chop'].includes(f.a.authoredAttack));
  const wind=f.a.attackProfile.wind;advance(f.combat,Math.max(0,wind-dt),dt);assert.equal(f.v.hp,1000);assert.equal(second.hp,1000);
  advance(f.combat,1,dt);
  for(const target of [f.v,second]){assert.ok(target.hp<1000);assert.equal(f.combat.events.filter(e=>e.type==='hit'&&e.source===1&&e.id===target.id).length,1);}
  for(const target of [ally,far,behind])assert.equal(target.hp,1000);
 }
});

test('GX3 area attacks respect a roll and an active shield instead of bypassing defenses',()=>{
 for(const blocked of [false,true]){
  const f=fixture('gx3');f.v.z=1.7;assert.equal(f.combat.attack(1),true);
  f.a.timer=f.a.attackProfile.wind-.005;
  if(blocked)Object.assign(f.v,{blocking:true,shield:true,guardPressedAt:-99,stamina:1000});
  else Object.assign(f.v,{action:'dodge',timer:0,duration:1,dx:0,dz:0});
  f.combat.tick(.01,{block:blocked});assert.equal(f.v.hp,1000);assert.ok(f.combat.events.some(e=>e.type===(blocked?'block':'evade')));
 }
});

test('GX4 breaks one piece per landed hit in requested order without mutating inventory or making drops',()=>{
 const f=fixture('gx4'),snapshot=f.c.StoryGXV302.buildLoadout('gx3');
 f.v.gearBase=snapshot.gladiator;f.v.equipment=Object.fromEntries(snapshot.items.map(item=>[f.c.LudusLoadout.combatSlot(item.equipped_slot,item),{item,token:'owned-'+item.equipped_slot}]));
 f.c.LudusLoadout.refresh(f.v,true);f.v.hp=f.v.maxHp=10000;f.v.wear=Object.fromEntries(Object.keys(f.v.wear).map(k=>[k,1]));
 const original=JSON.stringify(snapshot.items),order=['shield','chest','helmet','shoulders','greaves'];
 for(const [i,slot]of order.entries()){
  f.v.action='hurt';f.combat.damage(f.a,f.v,4,'chest');
  assert.equal(f.v[slot],false);assert.equal(f.v.equipment[slot],undefined);
  assert.equal(f.combat.events.filter(e=>e.type==='gxbreak').length,i+1);
  for(const remaining of order.slice(i+1))assert.equal(f.v[remaining],true);
 }
 assert.equal(JSON.stringify(snapshot.items),original);assert.equal(f.combat.drops.length,0);assert.equal(f.v.weapon,'halberd');
});

test('GX4 breaks a shield on first contact, but a miss or dodge cannot strip armor',()=>{
 const f=fixture('gx4');Object.assign(f.a,{action:'attack',attackWeapon:'heavy_mace',attackKind:'light',attackRegion:'chest',attackProfile:f.c.ArenaMotion.profile('heavy_mace')});
 Object.assign(f.v,{shield:true,chest:true,helmet:true,blocking:true,stamina:1000,guardPressedAt:-99});
 assert.equal(f.combat.hit(f.a,f.v,false),true);assert.equal(f.v.shield,false);assert.equal(f.v.chest,true);assert.equal(f.v.hp,1000);assert.equal(f.combat.events.filter(e=>e.type==='gxbreak').length,1);
 Object.assign(f.a,{action:'attack',timer:0});Object.assign(f.v,{action:'dodge',timer:0,blocking:false});
 f.combat.hit(f.a,f.v,false);assert.equal(f.v.chest,true);assert.equal(f.combat.events.filter(e=>e.type==='gxbreak').length,1);
});

test('reset, ineligible reuse and finish disable GX hooks and clear pending nets',()=>{
 const f=fixture('gx1');f.combat.random=()=>0;f.v.z=3;f.combat.special(1,1);assert.equal(f.combat.nets.length,1);
 f.combat.reset();assert.equal(f.combat.storyGXCombatV302.enabled,false);assert.equal(f.combat.nets.length,0);assert.ok(f.combat.fighters.every(x=>!x.storyGX));
 assert.equal(f.api.apply(f.combat,f.combat.fighters[1],'gx2'),false);
 f.api.install(f.combat,context,{loadout:f.c.LudusLoadout});assert.ok(f.api.apply(f.combat,f.combat.fighters[1],'gx2'));
 f.api.install(f.combat,{mode:'ranked',singlePlayer:true});assert.equal(f.combat.storyGXCombatV302.enabled,false);
 const done=fixture('gx1');done.combat.random=()=>0;done.v.z=3;done.combat.special(1,1);done.combat.finished=true;done.combat.tick(.01,{});assert.equal(done.combat.nets.length,0);assert.equal(done.combat.storyGXCombatV302.enabled,false);
});
