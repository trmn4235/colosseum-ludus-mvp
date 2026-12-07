'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),exercise=require('../gladiator-exercise-v46.js');
const read=file=>fs.readFileSync(path.join(root,file),'utf8'),html=read('arena.html');
function runtime(){
 const c=vm.createContext({console,LudusExercise:exercise});
 const load=file=>vm.runInContext(read(file),c,{filename:file});
 for(const file of ['combat-curves-v163.js','combat-motion-v163.js'])load(file);
 const start=html.indexOf('var ArenaClasses='),marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",end="})(typeof window!=='undefined'?window:globalThis);";
 vm.runInContext(html.slice(start,html.indexOf(end,html.indexOf(marker,start))+end.length),c);
 const loadout=html.indexOf('var LudusLoadout='),finish=html.indexOf('})();',html.indexOf('P.damageProjectileV10=',loadout))+5;
 vm.runInContext(html.slice(loadout,finish).replace(/<\/script>[\s\S]*?<script[^>]*>/g,''),c);
 for(const file of ['combat-specials-v261.js','story-gx-v302.js','training-combat-v319.js'])load(file);
 c.HandSpecials.install(c.ArenaCombat);
 let seed=322;const combat=new c.ArenaCombat(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
 return {c,combat};
}
function ticketFor(c,teams){
 const roster=teams.map((team,id)=>{const snapshot=c.StoryGXV302.buildLoadout('gx2');snapshot.gladiator.name='Savaşçı '+(id+1);for(const item of snapshot.items)item.enhancement=id%2?20:8;return {id,team,name:snapshot.gladiator.name,class:snapshot.gladiator.class,...snapshot};});
 return {mode:'4x5',trainingSandbox:true,roster,snapshot:{gladiator:roster[0].gladiator,items:roster[0].items}};
}
test('unequal arbitrary teams and exact custom gear enter real combat without mutating the draft',()=>{
 const {c,combat}=runtime(),ticket=ticketFor(c,[0,0,1,2,2,2]);
 ticket.roster[2].items[0].emeralds=[{id:1,value:65},{id:15,value:90}];
 ticket.roster[2].items[0].natural_percentages={physical_power:75};
 const before=JSON.stringify(ticket);
 c.TrainingCombatV319.setup(combat,ticket,c.LudusLoadout);
 assert.equal(combat.fighters.length,6);assert.equal(combat.alive(0),2);assert.equal(combat.alive(1),1);assert.equal(combat.alive(2),3);
 assert.equal(combat.enemy(combat.fighters[0],combat.fighters[1]),false);assert.equal(combat.enemy(combat.fighters[2],combat.fighters[3]),true);
 assert.equal(combat.fighters[2].itemStats.max_hp,13);assert.equal(combat.fighters[2].itemStats.attack_speed,3.6);
 assert.equal(combat.fighters[2].equipment.weapon.item.natural_percentages.physical_power,75);
 assert.ok(combat.fighters[1].itemStats.physical_power>combat.fighters[0].itemStats.physical_power,'+20 gear is used by real combat');
 const player=combat.fighters[0],dropped=combat.dropWeapon(player);
 assert.ok(dropped,'physical disarm mechanics remain available');assert.equal(dropped.itemEntry.token,null);
 assert.equal(player.weapon,null);assert.equal(JSON.stringify(ticket),before,'draft snapshots untouched by physical equipment changes');
 for(let i=0;i<600&&!combat.finished;i++)combat.tick(1/60,{});
 for(const fighter of combat.fighters){assert.equal(fighter.id,combat.fighters.indexOf(fighter));for(const field of ['hp','stamina','x','z','angle'])assert.ok(Number.isFinite(fighter[field]),field);}
 assert.equal(JSON.stringify(ticket),before,'simulation never rewrites the source configuration');
});
test('twenty one-person teams spawn within the arena and use a compact scoreboard',()=>{
 const {c,combat}=runtime(),ticket=ticketFor(c,Array.from({length:20},(_,i)=>i));
 c.TrainingCombatV319.setup(combat,ticket,c.LudusLoadout);
 assert.equal(combat.fighters.length,20);
 assert.match(c.TrainingCombatV319.score(combat),/20 \/ 20 TAKIM/);
 for(const fighter of combat.fighters){assert.ok(Math.hypot(fighter.x,fighter.z)<=15.7);assert.equal(combat.alive(fighter.team),1);}
 for(let i=0;i<180&&!combat.finished;i++)combat.tick(1/60,{});
 assert.ok(combat.fighters.every(f=>Number.isFinite(f.hp)&&Number.isFinite(f.x)));
});
test('eliminated player spectates remaining allies and match ends only with team elimination',()=>{
 const {c,combat}=runtime();c.TrainingCombatV319.setup(combat,ticketFor(c,[0,0,1,2]),c.LudusLoadout);
 combat.fighters[0].hp=0;combat.tick(1/60,{});assert.equal(combat.finished,false);
 combat.fighters[2].hp=0;combat.tick(1/60,{});assert.equal(combat.finished,false,'third team is still alive');
 combat.fighters[3].hp=0;combat.tick(1/60,{});assert.equal(combat.finished,true);assert.equal(combat.result,'win');
 assert.equal(combat.events.filter(event=>event.type==='finish').length,1);
});
test('a real local duel resolves with finite state and no shared equipment mutation',()=>{
 const {c,combat}=runtime(),ticket=ticketFor(c,[0,1]),before=JSON.stringify(ticket);c.TrainingCombatV319.setup(combat,ticket,c.LudusLoadout);
 for(let i=0;i<60*120&&!combat.finished;i++)combat.tick(1/60,{});
 assert.equal(combat.finished,true);assert.ok(['win','loss'].includes(combat.result));
 assert.ok(combat.events.some(event=>event.type==='hit'));assert.equal(JSON.stringify(ticket),before);
});
test('invalid rosters fail before combat is reconfigured',()=>{
 for(const teams of [[0],[0,0],[0,20],Array.from({length:21},(_,i)=>i%2)]){
  const {c,combat}=runtime(),before=combat.fighters;assert.throws(()=>c.TrainingCombatV319.setup(combat,ticketFor(c,teams),c.LudusLoadout));assert.equal(combat.fighters,before);
 }
});
test('sandbox route never reads, flushes or submits an account battle even with stale story/naval params',async()=>{
 const writes=[],forbidden=name=>()=>{writes.push(name);throw Error('Forbidden account call: '+name);};
 const ticket={trainingSandbox:true,mode:'4x5',roster:[],snapshot:{gladiator:{class:'murmillo'},items:[]}};
 const c=vm.createContext({URL,location:{href:'https://example.test/arena.html?practice=sandbox&story=3&attempt=aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa&naval=1',replace:forbidden('redirect')},sessionStorage:{},ArenaClasses:{murmillo:{}},ARENA_SUPABASE_CONFIG:{},LudusClient:{create:()=>({auth:{getUser:forbidden('auth')},from:forbidden('from'),rpc:forbidden('rpc')})},StoryWeeklyClientV305:{create:()=>({flush:forbidden('weekly flush'),attempt:forbidden('weekly attempt'),stage:forbidden('weekly stage'),finish:forbidden('weekly finish')})},TrainingSandboxV319:{practiceTicket:()=>ticket},TrainingCombatV319:{mode:'sandbox',editHref:'training.html'},LudusResults:{stage:forbidden('stage'),send:forbidden('send'),flush:forbidden('flush')}});
 const start=html.indexOf('var LudusBattle='),end=html.indexOf('})();',start)+5;vm.runInContext(html.slice(start,end),c);
 assert.equal(await c.LudusBattle.load(),ticket);
 assert.throws(()=>c.LudusBattle.stage(true,{}),/Antrenman/);assert.throws(()=>c.LudusBattle.finish(true,{}),/Antrenman/);
 assert.deepEqual(writes,[]);
});
test('ranked invitation bootstrap skips both rehearsal pages and remains active elsewhere',()=>{
 for(const [pathname,search,expected]of [['/training.html','',0],['/arena.html','?practice=sandbox',0],['/arena.html','?battle=real',1],['/savas.html','',1]]){
  const scripts=[],c=vm.createContext({URLSearchParams,location:{pathname,search},supabase:{},document:{readyState:'complete',querySelector:()=>null,createElement:()=>({dataset:{}}),body:{append:script=>scripts.push(script)}}});
  vm.runInContext(read('ludus-client-v84.js'),c);
  assert.equal(scripts.length,expected,pathname+search);
 }
});
