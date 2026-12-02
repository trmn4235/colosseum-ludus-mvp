'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
function runtime(){
 const html=read('arena.html'),c=vm.createContext({console,LudusExercise:require('../gladiator-exercise-v46.js')});
 const load=file=>vm.runInContext(read(file),c,{filename:file});
 for(const file of ['combat-curves-v163.js','combat-motion-v163.js'])load(file);
 const start=html.indexOf('var ArenaClasses='),marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",end="})(typeof window!=='undefined'?window:globalThis);";
 vm.runInContext(html.slice(start,html.indexOf(end,html.indexOf(marker,start))+end.length),c);
 const loadout=html.indexOf('var LudusLoadout='),finish=html.indexOf('})();',html.indexOf('P.damageProjectileV10=',loadout))+5;
 vm.runInContext(html.slice(loadout,finish).replace(/<\/script>[\s\S]*?<script[^>]*>/g,''),c);
 for(const file of ['combat-specials-v261.js','arena-animals-v298.js','assets/animals-v298/strikes.js','assets/animals-v300/strikes.js','arena-archer-v300.js','arena-elite-bots-v295.js','story-gx-v302.js','story-gx-combat-v302.js','story-gx-tactics-v302.js','story-gx-practice-v302.js','story-season-v303.js','story-weekly-v305.js','story-campaign-v303.js'])load(file);
 c.HandSpecials.install(c.ArenaCombat);return c;
}
function encounter(c,id,week='2026-11-30'){
 const combat=new c.ArenaCombat(()=>.999).reset('normal','murmillo','4x5'),snapshot=c.StoryGXV302.buildLoadout('gx2');
 c.StoryCampaignV303.setup(combat,id,c.LudusLoadout,snapshot,{week});
 return {combat,snapshot,champion:combat.fighters.find(f=>f.storyChampionV305),chapter:c.StoryWeeklyV305.get(id,week)};
}
function measure(c,id,{factor=true,projectile=false,refresh=false}={}){
 const {combat,champion,chapter}=encounter(c,id),victim=combat.fighters[0];
 if(refresh)c.LudusLoadout.refresh(champion);
 if(!factor)delete champion.storyChampionV305;
 Object.assign(victim,{hp:10000,maxHp:10000,action:'hurt'});victim.body.chest=100;
 if(projectile){
  const item=champion.equipment.weapon?.item||c.StoryGXV302.buildLoadout('gx5').items.find(i=>i.equipped_slot==='main_hand');
  combat.damageProjectileV10(champion,victim,{kind:'spear',itemEntry:{item}},80,'chest',false);
 }else combat.damage(champion,victim,80,'chest',false);
 return {damage:10000-victim.hp,multiplier:chapter.champion.multiplier,combat,champion};
}
test('All 200 weekly encounters build exact variable teams and one human champion',()=>{
 const c=runtime();
 for(const week of ['2026-11-30','2026-12-07'])for(const chapter of c.StoryWeeklyV305.chaptersFor(week)){
  const {combat,snapshot}=encounter(c,chapter.id,week);
  assert.equal(combat.alive(0),chapter.playerCount,'player roster '+chapter.id);assert.equal(combat.alive(1),chapter.enemyCount,'enemy roster '+chapter.id);
  assert.ok(combat.fighters.length<=20);assert.equal(combat.fighters.filter(f=>f.storyChampionV305).length,1);
  const champ=combat.fighters.find(f=>f.storyChampionV305);assert.equal(champ.team,1);assert.ok(!champ.animal);assert.equal(champ.storyChampionV305.multiplier,chapter.champion.multiplier);
  assert.equal(combat.storyCampaignV303.weekId,chapter.weekId);
  assert.equal(snapshot.items.every(item=>item.enhancement===7),true,'owned items unchanged');
  for(const fighter of combat.fighters){assert.ok(Number.isFinite(fighter.hp)&&fighter.hp>0);if(fighter.storyGX)assert.equal(Object.values(fighter.equipment).every(e=>e.item.enhancement===7),true);}
 }
 for(const week of ['2026-11-30','2026-12-07']){const {combat}=encounter(c,190,week);assert.ok([2,3].includes(combat.alive(0)));}
});
test('All eight city factors affect actual HP damage once without changing health or armor',()=>{
 const c=runtime();
 for(const city of c.StoryWeeklyV305.cities){
  const normal=measure(c,city.from,{factor:false}),champ=measure(c,city.from),refreshed=measure(c,city.from,{refresh:true});
  assert.ok(Math.abs(champ.damage-normal.damage*city.multiplier)<=1.5,city.name+' exact damage factor');
  assert.equal(refreshed.damage,champ.damage,city.name+' factor survives item refresh');
  assert.equal(champ.champion.maxHp,normal.champion.maxHp);assert.equal(champ.champion.defenseBonus,normal.champion.defenseBonus);
 }
});
test('Thrown canonical weapons keep the same champion factor after equipment refresh',()=>{
 const c=runtime();
 for(const id of [1,50,150,190]){
  const normal=measure(c,id,{factor:false,projectile:true,refresh:true}),champ=measure(c,id,{projectile:true,refresh:true});
  assert.ok(Math.abs(champ.damage-normal.damage*champ.multiplier)<=1.5,'stage '+id+' projectile ratio');
 }
});
test('A champion archer retains the city factor through real arrow flight and its copied source actor',()=>{
 const c=runtime(),chapter=c.StoryWeeklyV305.chaptersFor('2026-11-30').find(row=>row.enemies[row.champion.enemyIndex].kind==='archer');assert.ok(chapter);
 function arrow(factor){
  const {combat,champion}=encounter(c,chapter.id);if(!factor)delete champion.storyChampionV305;
  combat.botStep=()=>{};combat.random=()=>.999;
  for(const fighter of combat.fighters)Object.assign(fighter,{x:12,z:-10,cooldown:999});
  Object.assign(champion,{x:0,z:0,angle:0,cooldown:0,stamina:500});
  const target=combat.fighters[0];Object.assign(target,{x:0,z:6,hp:10000,maxHp:10000,shield:false,blocking:false});
  assert.equal(combat.attack(champion.id),true);
  for(let frame=0;frame<100;frame++)combat.tick(1/60,{});
  const hits=combat.events.filter(event=>event.type==='hit'&&event.projectile==='arrow'&&event.source===champion.id&&event.id===target.id);
  assert.equal(hits.length,1);return 10000-target.hp;
 }
 const normal=arrow(false),boosted=arrow(true);assert.ok(normal>0);assert.ok(Math.abs(boosted-normal*chapter.champion.multiplier)<=1.5);
});
test('A GX2 champion heals half actual dealt damage including the city factor, capped by maximum HP',()=>{
 const c=runtime(),chapter=c.StoryWeeklyV305.chaptersFor('2026-11-30').find(row=>row.enemies[row.champion.enemyIndex].key==='gx2');assert.ok(chapter);
 const {combat,champion}=encounter(c,chapter.id),victim=combat.fighters[0];
 champion.hp=10;Object.assign(victim,{hp:10000,maxHp:10000,action:'hurt'});
 combat.damage(champion,victim,80,'chest',false);const dealt=10000-victim.hp;
 assert.equal(champion.hp,Math.min(champion.maxHp,10+dealt*.5));
 const hp=champion.hp;victim.hp=1;combat.damage(champion,victim,800,'chest',false);assert.equal(champion.hp,Math.min(champion.maxHp,hp+.5),'overkill cannot heal beyond lost HP');
});
test('GX3 champion area sweep damages each hostile once with its city factor and no ally damage',()=>{
 const c=runtime(),chapter=c.StoryWeeklyV305.chaptersFor('2026-11-30').find(row=>row.enemies[row.champion.enemyIndex].key==='gx3'&&row.allies.length>0);assert.ok(chapter);
 function sweep(factor){
  const {combat,champion}=encounter(c,chapter.id);if(!factor)delete champion.storyChampionV305;
  combat.random=()=>.999;Object.assign(champion,{x:0,z:0,angle:0,cooldown:0,stamina:500});
  for(const f of combat.fighters)if(f!==champion)Object.assign(f,{x:f.team===0?(f.id===0?-.5:.5):7,z:f.team===0?1.3:7,hp:10000,maxHp:10000,action:'hurt'});
  const friends=combat.fighters.filter(f=>f.team===1&&f!==champion),targets=combat.fighters.filter(f=>f.team===0).slice(0,2);
  assert.equal(combat.special(champion.id,0),true);champion.timer=champion.attackProfile.wind;
  combat.botStep=()=>{};
  for(let i=0;i<3;i++)combat.tick(1/60,{});
  const events=combat.events.filter(e=>e.type==='hit'&&e.source===champion.id);
  for(const f of friends)assert.equal(f.hp,10000);
  for(const target of targets)assert.equal(events.filter(e=>e.id===target.id).length,1);
  return targets.map(f=>10000-f.hp);
 }
 const normal=sweep(false),boosted=sweep(true);assert.equal(normal.length,2);
 for(let i=0;i<2;i++)assert.ok(Math.abs(boosted[i]-normal[i]*chapter.champion.multiplier)<=1.5);
});
test('Reset and a legacy encounter remove weekly champion damage and metadata',()=>{
 const c=runtime(),{combat,snapshot}=encounter(c,190);
 combat.reset('normal','murmillo','4x5');assert.ok(combat.fighters.every(f=>!f.storyChampionV305));assert.equal(combat.storyCampaignV303.active,false);
 c.StoryCampaignV303.setup(combat,1,c.LudusLoadout,snapshot);assert.ok(combat.fighters.every(f=>!f.storyChampionV305));assert.equal(combat.storyCampaignV303.weekId,null);
});
test('Production arena requires a server attempt and persists precise duration before results',()=>{
 const source=read('arena.html');
 assert.ok(source.includes("ticket=await storyWeekly.attempt(route.get('attempt'))"));
 assert.ok(!source.includes('ticket=StoryCampaignV303.ticket('));
 assert.ok(source.includes('duration:Math.round(combat.time*1000)/1000'));
 assert.ok(source.includes('week:ticket.week_id'));assert.ok(source.includes('paintStoryResult();'));
});
