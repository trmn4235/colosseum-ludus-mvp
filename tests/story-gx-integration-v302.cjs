'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),exercise=require('../gladiator-exercise-v46.js');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');

function rehearsal(key){
 const html=read('arena.html'),c=vm.createContext({console,LudusExercise:exercise});
 const load=file=>vm.runInContext(read(file),c,{filename:file});
 for(const file of ['combat-curves-v163.js','combat-motion-v163.js'])load(file);
 const start=html.indexOf('var ArenaClasses='),marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",end="})(typeof window!=='undefined'?window:globalThis);";
 vm.runInContext(html.slice(start,html.indexOf(end,html.indexOf(marker,start))+end.length),c);
 const loadout=html.indexOf('var LudusLoadout='),finish=html.indexOf('})();',html.indexOf('P.damageProjectileV10=',loadout))+5;
 vm.runInContext(html.slice(loadout,finish).replace(/<\/script>[\s\S]*?<script[^>]*>/g,''),c);
 for(const file of ['combat-specials-v261.js','story-gx-v302.js','story-gx-combat-v302.js','story-gx-tactics-v302.js','story-gx-practice-v302.js'])load(file);
 c.HandSpecials.install(c.ArenaCombat);
 let seed=344;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const combat=new c.ArenaCombat(random),snapshot=c.StoryGXV302.buildLoadout('gx2');
 const original=JSON.stringify(snapshot);
 c.StoryGXPracticeV302.setup(combat,key,c.LudusLoadout,snapshot);
 return {combat,snapshot,original};
}

// Keep the real autonomous AI, both GX hook layers, canonical equipment and
// normal hand specials together. Isolated ability fixtures cannot catch an
// interaction that prevents the actual rehearsal from finishing.
for(const key of ['gx1','gx3','gx5'])for(const hz of [20,60,120]){
 test(`${key} autonomous rehearsal completes with finite state at ${hz} Hz`,()=>{
  const {combat,snapshot,original}=rehearsal(key);
  for(let frame=0;frame<hz*120&&!combat.finished;frame++){
   combat.tick(1/hz,{});
   for(const fighter of combat.fighters){
    for(const field of ['hp','stamina','x','z','angle'])assert.ok(Number.isFinite(fighter[field]),`${fighter.name}.${field} remains finite`);
    assert.ok(fighter.hp>=0&&fighter.stamina>=0,'combat resources remain nonnegative');
   }
  }
  assert.equal(combat.finished,true,'ordinary AI can resolve the encounter');
  assert.ok(['win','loss'].includes(combat.result));
  assert.equal(combat.events.filter(event=>event.type==='finish').length,1);
  assert.ok(combat.events.some(event=>event.type==='hit'),'real combat contacts occur');
  if(key==='gx1'){
   assert.ok(combat.events.some(event=>event.type==='netthrow'));
   assert.ok(combat.events.some(event=>event.type==='netcatch'));
  }else if(key==='gx3'){
   assert.ok(combat.events.some(event=>event.type==='gxsweep'));
  }else{
   assert.ok(combat.events.some(event=>event.type==='storygxfocus'));
   assert.ok(combat.events.some(event=>event.type==='special'&&event.id===1&&event.kind==='throw'));
   assert.ok(combat.events.some(event=>event.type==='pickup'&&event.id===1&&event.kind==='spear'),'the autonomous fighter recovers its actual spear');
  }
  assert.equal(combat.nets.length,0);
  assert.equal(combat.projectiles.length,0);
  assert.equal(combat.drops.length,0);
  assert.equal(combat.storyGXTacticsV302.focus,null);
  assert.equal(combat.storyGXCombatV302.enabled,false);
  assert.equal(combat.storyGXTacticsV302.enabled,false);
  assert.equal(JSON.stringify(snapshot),original,'player snapshot is never rewritten');
 });
}
