const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),exercise=require('../gladiator-exercise-v46.js');
const memory=()=>{const values=new Map();return {getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};};
function fixture(enemies=[{kind:'class',key:'murmillo',name:'Rakip',loadout:'sword',upgrade:2}],allies=[]){
 const html=fs.readFileSync(path.join(root,'arena.html'),'utf8'),c=vm.createContext({console,LudusExercise:exercise});
 for(const file of ['combat-curves-v163.js','combat-motion-v163.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c);
 const start=html.indexOf('var ArenaClasses='),marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",end="})(typeof window!=='undefined'?window:globalThis);";
 vm.runInContext(html.slice(start,html.indexOf(end,html.indexOf(marker,start))+end.length),c);
 const load=html.indexOf('var LudusLoadout='),finish=html.indexOf('})();',html.indexOf('P.damageProjectileV10=',load))+5;
 vm.runInContext(html.slice(load,finish).replace(/<\/script>[\s\S]*?<script[^>]*>/g,''),c);
 const presets={sword:{class:'murmillo',slots:{weapon:'gladius',shield:'large',helmet:'gold',chest:'chest_plate',gloves:'manica_leather',legs:'starter'}},
  spear:{class:'hoplomachus',slots:{weapon:'spear',shield:'round',helmet:'winged',chest:'chest_plate',gloves:'manica_leather',legs:'starter'}},
  bow:{class:'murmillo',slots:{weapon:null,shield:null,helmet:'gold',chest:'roman_chest',gloves:'manica_support',legs:'starter'}}};
 c.StorySeasonV303={presets,get:id=>Number.isInteger(id)&&id>=1&&id<=200?{id,title:'Bölüm '+id,allies,enemies}:null};
 for(const file of ['combat-specials-v261.js','arena-animals-v298.js','assets/animals-v298/strikes.js','assets/animals-v300/strikes.js','arena-archer-v300.js','arena-elite-bots-v295.js','story-gx-v302.js','story-gx-combat-v302.js','story-gx-tactics-v302.js','story-gx-practice-v302.js','story-campaign-v303.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c);
 c.HandSpecials.install(c.ArenaCombat);
 const combat=new c.ArenaCombat(()=>.999).reset('normal','murmillo','4x5'),api=c.StoryCampaignV303,snapshot=c.StoryGXV302.buildLoadout('gx2');
 return {c,combat,api,snapshot,setup:()=>api.setup(combat,1,c.LudusLoadout,snapshot)};
}
const unit=(kind,key,loadout='sword',upgrade=3)=>({kind,key,name:key,loadout,upgrade});
const advance=(combat,seconds)=>{for(let time=0;time<seconds;time+=1/60)combat.tick(1/60,{});};

test('Story progression is account-scoped, contiguous, win-only and capped at 200',()=>{
 const {api}=fixture(),store=memory();
 assert.equal(api.readProgress(store,'one').unlocked,1);
 assert.equal(api.canEnter(store,'one',2),false);
 api.complete(store,'one',2,true);api.complete(store,'one',1,false);assert.equal(api.readProgress(store,'one').completed.length,0);
 api.complete(store,'one',1,true);api.complete(store,'one',1,true);assert.equal(api.readProgress(store,'one').completed.length,1);
 assert.equal(api.readProgress(store,'one').unlocked,2);assert.equal(api.readProgress(store,'two').unlocked,1);
 for(let id=2;id<=200;id++)api.complete(store,'one',id,true);
 assert.equal(api.readProgress(store,'one').completed.length,200);assert.equal(api.readProgress(store,'one').unlocked,200);
 assert.equal(api.canEnter(store,'one',201),false);
 store.setItem(api.progressKey('bad'),JSON.stringify({completed:[200,4,1,1,-1,'2']}));assert.equal(api.readProgress(store,'bad').unlocked,2);
 store.setItem(api.progressKey('bad'),'{bad');assert.equal(api.readProgress(store,'bad').unlocked,1);
});

test('Story selection rejects locked or mismatched routes and carries no reward ticket',()=>{
 const {api,c,snapshot}=fixture(),store=memory(),session=memory();
 assert.throws(()=>api.prepareSelection(session,2,snapshot.gladiator,snapshot.items,'owner',store));
 api.prepareSelection(session,1,snapshot.gladiator,snapshot.items,'owner',store);
 assert.equal(api.ticket(session,c.ArenaClasses,store,2),null);
 const ticket=api.ticket(session,c.ArenaClasses,store,1);assert.equal(ticket.storyChapter,1);assert.equal(ticket.storyOwner,'owner');
 assert.equal(ticket.id,undefined);assert.equal(ticket.rule_version,undefined);assert.equal(ticket.loot,undefined);
});

test('Mixed Story roster preserves every authored team and deep-copies all equipment',()=>{
 const f=fixture([unit('gx','gx4'),unit('animal','lion'),unit('archer','archer','bow'),unit('javelin','javelin','spear')],[unit('elite','victor','spear'),unit('elite','hoplite','spear')]);
 const original=JSON.stringify(f.snapshot);f.setup();
 assert.equal(f.combat.fighters.length,7);assert.equal(f.combat.alive(0),3);assert.equal(f.combat.alive(1),4);
 f.combat.fighters.forEach((actor,i)=>assert.equal(actor.id,i));
 const gx=f.combat.fighters[3],animal=f.combat.fighters[4],archer=f.combat.fighters[5],javelin=f.combat.fighters[6];
 assert.equal(gx.storyGX,'gx4');assert.ok(Object.values(gx.equipment).every(entry=>entry.item.enhancement===7));
 assert.equal(animal.animal,'lion');assert.equal(animal.weapon,null);assert.equal(Object.keys(animal.equipment).length,0);
 assert.equal(archer.archerV300,true);assert.equal(archer.weapon,null);assert.equal(archer.shield,false);assert.equal(archer.chestModel,'roman_chest');assert.equal(archer.equipment.shoulders.item.model,'manica_support');
 assert.equal(javelin.storyJavelinV303,true);assert.equal(javelin.weapon,'spear');
 assert.equal(f.combat.fighters[1].eliteBotV295.name,'Victor');assert.equal(f.combat.fighters[2].storyModelV303,'hoplite');
 f.combat.fighters[0].equipment.weapon.item.enhancement=0;delete f.combat.fighters[0].equipment.helmet;
 assert.equal(JSON.stringify(f.snapshot),original);assert.equal(f.combat.allowDrops,false);
});

test('Ciritçi launches and retrieves the exact finite spear using real flight',()=>{
 const f=fixture([unit('javelin','javelin','spear')]);f.setup();
 const [p,j]=f.combat.fighters;Object.assign(p,{x:0,z:6,hp:10000,maxHp:10000,shield:false,chest:false});Object.assign(j,{x:0,z:0,cooldown:0,angle:0});
 const entry=j.equipment.weapon;f.combat.botStep(j,1/60);
 assert.equal(f.combat.projectiles.length,1);assert.equal(j.weapon,null);assert.equal(f.combat.projectiles[0].itemEntry,entry);assert.equal(f.combat.projectiles[0].storyOwnerV303,j.id);
 advance(f.combat,.2);assert.equal(f.combat.projectiles[0].launched,false);
 advance(f.combat,.15);assert.equal(f.combat.projectiles[0].launched,true);assert.ok(f.combat.projectiles[0].z>0);
 advance(f.combat,3.5);assert.equal(j.weapon,'spear');assert.equal(j.equipment.weapon,entry);assert.equal(f.combat.drops.length,0);
 assert.ok(f.combat.events.some(e=>e.type==='pickup'&&e.id===j.id));
});

test('Player can recover the original thrown item into either hand without displacing other gear',()=>{
 for(const index of [0,1]){
  const f=fixture();f.snapshot=f.c.StoryGXV302.buildLoadout(index?'gx2':'gx5');
  if(index){const off=f.snapshot.items.find(i=>i.equipped_slot==='off_hand');off.kind='weapon';off.model='spear';off.natural_stats={...f.c.LudusItemSystem.baseStats('weapon')};}
  else{const off=f.snapshot.items.find(i=>i.equipped_slot==='off_hand');off.kind='shield';off.model='large';off.natural_stats={...f.c.LudusItemSystem.baseStats('shield')};}
  f.api.setup(f.combat,1,f.c.LudusLoadout,f.snapshot);
  const [p,e]=f.combat.fighters;Object.assign(p,{x:0,z:0,cooldown:0,angle:0,stamina:500});Object.assign(e,{x:0,z:6,cooldown:999});
  const slot=index?'offhand':'weapon',other=index?'weapon':'shield',entry=p.equipment[slot],otherEntry=p.equipment[other];
  assert.equal(f.combat.special(0,index),true);const projectile=f.combat.projectiles[0];assert.equal(projectile.storySlotV303,slot);
  projectile.x=p.x;projectile.z=p.z;f.combat.landProjectile(projectile);f.combat.projectiles.length=0;
  const drop=f.combat.drops[0];Object.assign(p,{action:'idle',stunUntil:0,pickupHand:index?'weapon':'offhand'});
  assert.equal(f.combat.canPickup(e,drop),false);assert.equal(f.combat.pickup(0,drop.id),true);
  assert.equal(p.equipment[slot],entry);assert.equal(p.equipment[other],otherEntry);assert.equal(p[slot],'spear');assert.equal(f.combat.drops.length,0);
 }
});

test('Story reset clears local recovery and elite hooks do not assign elites to ordinary battles',()=>{
 const f=fixture([unit('elite','legatus','spear'),unit('javelin','javelin','spear')]);f.setup();
 assert.equal(f.combat.fighters[1].eliteBotV295.variant,'legatus');
 f.combat.drops.push({id:300,storyOwnerV303:2});f.combat.projectiles.push({id:400,storyOwnerV303:2});
 f.combat.reset('normal','murmillo','4x5');
 assert.equal(f.combat.storyCampaignV303.active,false);assert.equal(f.combat.drops.length,0);assert.equal(f.combat.projectiles.length,0);
 assert.ok(f.combat.fighters.every(actor=>!actor.eliteBotV295&&!actor.storyJavelinV303&&!actor.storyGX));
 assert.equal(f.c.ArenaEliteBotsV295.attachStory(f.combat,[{fighterId:1,key:'victor'}],{mode:'ranked',singlePlayer:true,loadout:f.c.LudusLoadout}).active,false);
});

test('Campaign preload waits for catalog items and both new officer chest model paths',async()=>{
 const f=fixture();const seen=[];
 f.c.StoryGXPracticeV302={preload:async()=>seen.push('catalog')};f.c.ArenaEquipmentFit={officer:{has:key=>['roman_chest','officer_chest_black'].includes(key),load:async key=>seen.push(key)}};
 await f.api.preload({}, {fighters:[{chestModel:'roman_chest'},{chestModel:'roman_chest'},{chestModel:'officer_chest_black'}]});
 assert.deepEqual(seen.sort(),['catalog','officer_chest_black','roman_chest']);
});

test('All 200 authored chapters instantiate exact teams and canonical item snapshots',()=>{
 const f=fixture();vm.runInContext(fs.readFileSync(path.join(root,'story-season-v303.js'),'utf8'),f.c);
 const source=JSON.stringify(f.c.StorySeasonV303.chapters),snapshot=JSON.stringify(f.snapshot);
 for(const row of f.c.StorySeasonV303.chapters){
  f.combat.reset('normal','murmillo','4x5');f.api.setup(f.combat,row.id,f.c.LudusLoadout,f.snapshot);
  assert.equal(f.combat.fighters.length,1+row.allies.length+row.enemies.length,'roster '+row.id);
  assert.equal(f.combat.alive(0),1+row.allies.length,'allies '+row.id);assert.equal(f.combat.alive(1),row.enemies.length,'enemies '+row.id);
  for(const actor of f.combat.fighters){assert.ok(Number.isFinite(actor.hp)&&actor.hp>0,'HP '+row.id);assert.ok(Number.isFinite(actor.attackBonus),'attack '+row.id);
   for(const entry of Object.values(actor.equipment||{})){assert.equal(entry.item.stat_version,10);if(actor.storyGX)assert.equal(entry.item.enhancement,7);}
  }
 }
 assert.equal(JSON.stringify(f.c.StorySeasonV303.chapters),source);assert.equal(JSON.stringify(f.snapshot),snapshot);
});
