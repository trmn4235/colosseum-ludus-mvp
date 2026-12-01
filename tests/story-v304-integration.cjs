'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),exercise=require('../gladiator-exercise-v46.js'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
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
 let seed=344+id;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const combat=new c.ArenaCombat(random).reset('normal','murmillo','4x5'),snapshot=c.StoryGXV302.buildLoadout('gx2'),original=JSON.stringify(snapshot);
 c.StoryCampaignV303.setup(combat,id,c.LudusLoadout,snapshot);return {combat,snapshot,original};
}
function finite(combat){for(const f of combat.fighters){for(const key of ['hp','maxHp','stamina','maxStamina','x','z','angle'])assert.ok(Number.isFinite(f[key]),f.name+'.'+key);assert.ok(f.hp>=0&&f.stamina>=0);}}
function advance(combat,seconds){for(let t=0;t<seconds-1e-8;t+=1/60)combat.tick(1/60,{});}
const species=['lion','tiger','jaguar','elephant','boar','bear','rhino','hyena','crocodile'];
test('All 18 authored animal chapters instantiate exact two- or three-member opposing teams',()=>{
 const c=runtime(),chapters=c.StorySeasonV303.chapters.filter(ch=>ch.enemies.some(u=>u.kind==='animal'));
 assert.equal(chapters.length,18);
 for(const start of [1,101])assert.deepEqual(Array.from(chapters.filter(ch=>ch.id>=start&&ch.id<start+100).flatMap(ch=>ch.enemies.filter(u=>u.kind==='animal').map(u=>u.key))).sort(),species.slice().sort());
 for(const chapter of chapters){
  const {combat,snapshot,original}=encounter(c,chapter.id);
  assert.equal(combat.alive(0),chapter.allies.length+1);assert.equal(combat.alive(1),chapter.enemies.length);assert.ok([2,3].includes(combat.alive(1)));
  assert.equal(combat.fighters.filter(f=>f.animal).length,1);
  for(let i=0;i<3;i++)combat.tick(1/60,{});finite(combat);assert.equal(JSON.stringify(snapshot),original);
  for(const f of combat.fighters.filter(f=>f.storyGX))assert.ok(Object.values(f.equipment).every(e=>e.item.enhancement===7));
 }
});
for(const speciesKey of species)test(speciesKey+' runs mixed animal/support AI without friendly damage or invalid state',()=>{
 const c=runtime(),chapter=c.StorySeasonV303.chapters.find(ch=>ch.enemies.some(u=>u.kind==='animal'&&u.key===speciesKey));
 const {combat,snapshot,original}=encounter(c,chapter.id),damage=combat.damage,friendly=[];let contacts=0;
 combat.damage=function(a,v,...args){if(!this.enemy(a,v))friendly.push([a.id,v.id]);else contacts++;return damage.call(this,a,v,...args);};
 for(let frame=0;frame<30*90&&!combat.finished;frame++){combat.tick(1/30,{});finite(combat);}
 assert.ok(contacts>0,'mixed AI makes real contact');assert.ok(combat.events.some(e=>e.type==='animalTell'),'species executes its authored attack');
 if(chapter.enemies.some(u=>u.kind==='archer'))assert.ok(combat.events.some(e=>e.type==='bowshot'),'archer escort really fires');
 assert.deepEqual(friendly,[]);assert.equal(JSON.stringify(snapshot),original);
 combat.finished=true;combat.tick(1/60,{});assert.equal(combat.projectiles.length,0);assert.equal(combat.drops.length,0);assert.equal(combat.archeryV300?.arrows.length||0,0);
});
function allied(key){
 const c=runtime(),chapter=c.StorySeasonV303.chapters.find(ch=>ch.allies.some(u=>u.key===key)),state=encounter(c,chapter.id),{combat}=state;
 const a=combat.fighters.find(f=>f.storyGX===key&&f.team===0),p=combat.fighters[0],enemies=combat.fighters.filter(f=>f.team===1&&!f.animal),v=enemies[0],second=enemies[1];
 assert.ok(a&&v&&second,'authored chapter supplies allied GX and real hostile fighters');
 combat.botStep=()=>{};combat.random=()=>.999;
 for(const f of combat.fighters)Object.assign(f,{hp:0,cooldown:999});
 for(const f of [p,v,second])Object.assign(f,{hp:1000,maxHp:1000,action:'idle',stunUntil:0,shield:false,chest:false,helmet:false,shoulders:false,greaves:false,weapon:null,offhand:null,leftGear:null,itemStats:{},archerV300:false,storyJavelinV303:false});
 Object.assign(p,{x:-2,z:1.8,angle:Math.PI});Object.assign(v,{x:0,z:1.7,angle:Math.PI});Object.assign(second,{x:.8,z:1.8,angle:Math.PI});
 Object.assign(a,{hp:1000,maxHp:1000,x:0,z:0,angle:0,action:'idle',cooldown:0,stunUntil:0,skillReady:[0,0],stamina:100,maxStamina:100,target:v.id});
 return {c,...state,a,p,v,second};
}
test('Allied GX1 nets a hostile fighter while the player remains free',()=>{
 const {combat,a,p,v}=allied('gx1');v.z=3.5;combat.random=()=>0;
 assert.equal(combat.special(a.id,1),true);combat.random=()=>.999;advance(combat,1.3);
 assert.ok(combat.events.some(e=>e.type==='netcatch'&&e.id===v.id));assert.ok(v.stunUntil>combat.time);assert.equal(p.stunUntil,0);assert.equal(p.hp,1000);
});
test('Allied GX2 heals half of real critical HP damage, including lethal overkill cap',()=>{
 for(const hp of [1000,17]){
  const {combat,a,p,v}=allied('gx2');a.hp=20;a.maxHp=1000;a.itemStats.critical_rate=35;v.hp=hp;combat.random=()=>0;
  const before=v.hp;combat.damage(a,v,hp===17?10000:20,'chest',false);
  assert.ok(combat.events.some(e=>e.type==='critical'&&e.source===a.id));assert.equal(a.hp,20+(before-v.hp)*.5);
  assert.equal(combat.events.filter(e=>e.type==='gxheal').length,1);assert.equal(p.hp,1000);
 }
});
test('Allied GX3 sweep damages both hostile targets once and excludes its player teammate',()=>{
 const {combat,a,p,v,second}=allied('gx3');Object.assign(p,{x:-.8,z:1.8});
 assert.equal(combat.attack(a.id),true);advance(combat,1.5);
 for(const target of [v,second]){assert.ok(target.hp<1000);assert.equal(combat.events.filter(e=>e.type==='hit'&&e.source===a.id&&e.id===target.id).length,1);}
 assert.equal(p.hp,1000);
});
test('Allied GX4 strips hostile equipment in order while owned player equipment remains intact',()=>{
 const {c,combat,a,p,v,snapshot,original}=allied('gx4'),gear=c.StoryGXV302.buildLoadout('gx3');
 c.LudusLoadout.apply(v,gear.gladiator,gear.items);v.hp=v.maxHp=10000;
 const playerGear=JSON.stringify(p.equipment),order=['shield','chest','helmet','shoulders','greaves'];
 for(const [index,slot]of order.entries()){
  v.action='hurt';combat.damage(a,v,4,'chest',false);assert.equal(v[slot],false);assert.equal(v.equipment[slot],undefined);
  assert.equal(combat.events.filter(e=>e.type==='gxbreak').length,index+1);
 }
 assert.equal(JSON.stringify(p.equipment),playerGear);assert.equal(JSON.stringify(snapshot),original);assert.equal(combat.drops.length,0);
});
test('Allied GX5 pull rallies its own bots against the enemy for six seconds without controlling the player',()=>{
 const {combat,a,p,v,second}=allied('gx5'),ally=combat.fighters.find(f=>f.team===0&&f!==a&&f!==p);
 assert.ok(ally);Object.assign(ally,{hp:1000,maxHp:1000,x:8,z:8,cooldown:999,action:'idle'});Object.assign(second,{x:8,z:9});v.z=1.9;
 const playerTarget=p.target,playerPosition={x:p.x,z:p.z};combat.random=()=>0;
 assert.equal(combat.special(a.id,1),true);advance(combat,.25);
 assert.ok(v.z<1.9,'enemy is physically pulled');assert.equal(combat.storyGXTargetV302(ally),v);assert.equal(combat.nearest(ally),v);
 assert.equal(p.target,playerTarget);assert.equal(p.hp,1000);assert.equal(p.stunUntil,0);assert.deepEqual({x:p.x,z:p.z},playerPosition);
 assert.equal(combat.events.filter(e=>e.type==='storygxfocus'&&e.id===v.id).length,1);
 advance(combat,6.1);assert.equal(combat.nearest(ally),second,'bot returns to the nearest hostile after focus expires');
});
