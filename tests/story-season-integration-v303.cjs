'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),exercise=require('../gladiator-exercise-v46.js');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
function runtime(){
 const html=read('arena.html'),c=vm.createContext({console,LudusExercise:exercise});
 const load=file=>vm.runInContext(read(file),c,{filename:file});
 for(const file of ['combat-curves-v163.js','combat-motion-v163.js'])load(file);
 const start=html.indexOf('var ArenaClasses='),marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",end="})(typeof window!=='undefined'?window:globalThis);";
 vm.runInContext(html.slice(start,html.indexOf(end,html.indexOf(marker,start))+end.length),c);
 const loadout=html.indexOf('var LudusLoadout='),finish=html.indexOf('})();',html.indexOf('P.damageProjectileV10=',loadout))+5;
 vm.runInContext(html.slice(loadout,finish).replace(/<\/script>[\s\S]*?<script[^>]*>/g,''),c);
 for(const file of ['combat-specials-v261.js','arena-animals-v298.js','assets/animals-v298/strikes.js','assets/animals-v300/strikes.js','arena-archer-v300.js','arena-elite-bots-v295.js','story-gx-v302.js','story-gx-combat-v302.js','story-gx-tactics-v302.js','story-gx-practice-v302.js','story-season-v303.js','story-campaign-v303.js'])load(file);
 c.HandSpecials.install(c.ArenaCombat);return c;
}
function encounter(c,id){
 let seed=344+id;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const combat=new c.ArenaCombat(random).reset('normal','murmillo','4x5'),snapshot=c.StoryGXV302.buildLoadout('gx2');
 const original=JSON.stringify(snapshot);
 c.StoryCampaignV303.setup(combat,id,c.LudusLoadout,snapshot);
 return {combat,snapshot,original};
}
const finite=combat=>{
 for(const f of combat.fighters){
  for(const key of ['hp','maxHp','stamina','maxStamina','x','z','angle'])assert.ok(Number.isFinite(f[key]),f.name+'.'+key+' remains finite');
  assert.ok(f.hp>=0&&f.stamina>=0,'resources remain nonnegative');
 }
};
test('Every authored chapter builds its real team and equipment through the combat engine',()=>{
 const c=runtime();
 for(const chapter of c.StorySeasonV303.chapters){
  const {combat,snapshot,original}=encounter(c,chapter.id);
  assert.equal(combat.alive(0),chapter.allies.length+1,'chapter '+chapter.id+' allied roster');
  assert.equal(combat.alive(1),chapter.enemies.length,'chapter '+chapter.id+' enemy roster');
  for(let frame=0;frame<3;frame++)combat.tick(1/60,{});
  finite(combat);assert.equal(JSON.stringify(snapshot),original);
  assert.equal(combat.allowDrops,false);
 }
});
for(const id of [100,200])test('Rare chapter '+id+' composes animal, support and gladiator AI without friendly damage',()=>{
 const c=runtime(),{combat,snapshot,original}=encounter(c,id),damage=combat.damage;
 const friendlyHits=[];let contacts=0;
 combat.damage=function(attacker,victim,...args){
  if(!this.enemy(attacker,victim))friendlyHits.push([attacker.id,victim.id]);
  else contacts++;
  return damage.call(this,attacker,victim,...args);
 };
 for(let frame=0;frame<30*90&&!combat.finished;frame++){combat.tick(1/30,{});finite(combat);}
 assert.ok(contacts>0,'authored combat produces real damage');
 assert.ok(combat.events.some(e=>e.type==='animalTell'),'animal executes its real attack sequence');
 assert.ok(combat.events.some(e=>e.type==='bowshot'),'escort archer finds a clear firing lane');
 assert.deepEqual(friendlyHits,[],'no friendly damage attempt from animal, archer or melee hooks');
 assert.equal(JSON.stringify(snapshot),original,'owned loadout stays immutable');
 combat.finished=true;combat.tick(1/60,{});
 assert.equal(combat.drops.length,0);assert.equal(combat.projectiles.length,0);assert.equal(combat.archeryV300.arrows.length,0);
 assert.equal(combat.storyCampaignV303.active,false);assert.equal(combat.storyGXTacticsV302.focus,null);
});
test('Animal escort targets the nearest living opposing fighter, including player allies',()=>{
 const c=runtime(),{combat}=encounter(c,100),animal=combat.fighters.find(f=>f.animal),ally=combat.fighters.find(f=>f.id&&f.team===0);
 assert.ok(ally,'rare chapter has a player ally');
 Object.assign(animal,{x:0,z:0,angle:0,cooldown:1});
 for(const f of combat.fighters)if(f!==animal)Object.assign(f,{x:f.team===0?10:0,z:f.team===0?10:.5});
 Object.assign(ally,{x:0,z:1.5});
 c.ArenaAnimalsV298.botStep(combat,animal,1/60);
 assert.equal(animal.target,ally.id,'closer same-team escort does not steal animal target');
 ally.hp=0;c.ArenaAnimalsV298.botStep(combat,animal,1/60);
 assert.notEqual(animal.target,ally.id,'dead ally is no longer targeted');
 assert.equal(combat.fighters[animal.target].team,0);
});
