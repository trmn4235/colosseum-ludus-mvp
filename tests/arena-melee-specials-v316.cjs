'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
function runtime(){
 const html=read('arena.html'),c=vm.createContext({console});
 const start=html.indexOf('var ArenaClasses='),marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",end="})(typeof window!=='undefined'?window:globalThis);";
 vm.runInContext(html.slice(start,html.indexOf(end,html.indexOf(marker,start))+end.length),c);
 for(const file of ['combat-specials-v261.js','arena-animals-v298.js','assets/animals-v298/strikes.js','assets/animals-v300/strikes.js'])vm.runInContext(read(file),c,{filename:file});
 c.HandSpecials.install(c.ArenaCombat);return c;
}
function duel(c,key,weapon='gladius',locked=true){
 const combat=new c.ArenaCombat(()=>.999).reset('normal','murmillo','animals');
 c.ArenaAnimalsV298.setup(combat,key);combat.botStep=()=>{};
 const [player,animal]=combat.fighters;
 Object.assign(animal,{x:0,z:0,angle:0,cooldown:999,hp:10000,maxHp:10000});
 const clearance=c.ArenaAnimalsV298.minimumDistance(animal,{x:0,z:1});
 Object.assign(player,{x:0,z:clearance,angle:Math.PI,cooldown:0,stamina:100,weapon});
 combat.lockedTarget=locked?animal.id:null;
 return {combat,player,animal};
}
function advance(combat,frames=50){for(let i=0;i<frames;i++)combat.tick(1/60,{});}

test('Sword specials reach enlarged animal bodies in both locked and automatic targeting',()=>{
 const c=runtime();
 for(const key of ['lion','tiger','elephant','bear'])for(const locked of [true,false]){
  const {combat,player,animal}=duel(c,key,'gladius',locked);
  assert.ok(Math.hypot(player.x-animal.x,player.z-animal.z)>1.6,'centre is beyond sword special range');
  assert.equal(combat.special(0,0),true,key+' special starts at body contact');
  advance(combat);
  assert.equal(combat.stats.hits,2,key+' both timed strikes connect');
  assert.ok(animal.hp<10000);
 }
});

test('A moving animal can leave the special range between its two strikes',()=>{
 const c=runtime(),{combat,animal}=duel(c,'elephant');
 assert.equal(combat.special(0,0),true);advance(combat,14);
 assert.equal(combat.stats.hits,1);const hp=animal.hp;
 animal.z=-8;advance(combat);
 assert.equal(combat.stats.hits,1);assert.equal(animal.hp,hp);
});

test('Sword and axe specials reject an animal outside its actual melee range',()=>{
 const c=runtime();
 for(const weapon of ['gladius','axe','halberd','warhammer']){
  const {combat,player}=duel(c,'elephant',weapon),kind=c.HandSpecials.kind({model:weapon});
  player.z+=c.HandSpecials.range(kind,weapon)+.1;
  assert.equal(combat.special(0,0),false);assert.equal(player.stamina,100);
 }
});

test('Axe and hammer specials resolve once against a large animal',()=>{
 const c=runtime();
 for(const weapon of ['axe','halberd','warhammer']){
  const {combat,animal}=duel(c,'elephant',weapon);
  assert.equal(combat.special(0,0),true);advance(combat);
  assert.equal(combat.stats.hits,1);assert.ok(animal.hp<10000);
 }
});

test('Human special range remains unchanged',()=>{
 const c=runtime();
 for(const distance of [1.5,1.7]){
  const {combat,player,animal}=duel(c,'lion');delete animal.animal;
  Object.assign(player,{x:0,z:distance});
  assert.equal(combat.special(0,0),distance<=1.6);
 }
});

test('Mixed animal encounters use both bodies and separate identically in either roster order',()=>{
 const c=runtime(),api=c.ArenaAnimalsV298;
 for(const keys of [['tiger','tiger'],['elephant','lion'],['bear','boar']]){
  const a={animal:keys[0],x:0,z:0,angle:0},b={animal:keys[1],x:0,z:1,angle:Math.PI};
  const expected=api.species[keys[0]].halfLength*(keys[0]==='elephant'?.76:1)+api.species[keys[1]].halfLength;
  assert.ok(Math.abs(api.minimumDistance(a,b)-expected)<1e-9,'both physical lengths contribute');
  assert.equal(api.minimumDistance(a,b),api.minimumDistance(b,a),'roster order cannot change clearance');
 }
 const {combat,player,animal}=duel(c,'tiger');
 Object.assign(player,{animal:'tiger',x:0,z:1,angle:Math.PI,cooldown:999,action:'hurt',duration:999});
 Object.assign(animal,{action:'hurt',duration:999});
 combat.tick(1/60,{});
 assert.ok(Math.hypot(player.x-animal.x,player.z-animal.z)>=3.8-1e-9,'two tigers do not overlap');
});

test('Animal spacing correction preserves ordinary gladiator clearance',()=>{
 const c=runtime(),api=c.ArenaAnimalsV298;
 assert.equal(api.minimumDistance({x:0,z:0},{x:0,z:1}),.82);
 const tiger={animal:'tiger',x:0,z:0,angle:0},human={x:0,z:3};
 assert.ok(Math.abs(api.minimumDistance(tiger,human)-2.28)<1e-9);
 assert.equal(api.minimumDistance(tiger,human),api.minimumDistance(human,tiger));
 human.x=3;human.z=0;assert.ok(Math.abs(api.minimumDistance(tiger,human)-1.255)<1e-9);
});

test('A net interrupting a cat leap clears airborne collision and raised hitbox state',()=>{
 const c=runtime(),{combat,player,animal}=duel(c,'tiger');
 Object.assign(player,{x:0,z:0,angle:0,leftGear:'net',netBusy:true,action:'netcast',timer:.4,duration:.9});
 Object.assign(animal,{x:0,z:.9,animalAirborne:true,animalLift:.8,action:'animalAttack',animalStrike:'pounce',timer:.4,duration:.92});
 combat.nets.push({id:1,owner:0,target:1,age:.4,x:0,z:.75,ox:0,oz:0,dx:0,dz:1,victim:null,retractAt:1.02,ignored:[],holdUntil:0});
 combat.tick(1/60,{});
 assert.equal(animal.action,'stunned');assert.ok(combat.events.some(e=>e.type==='netcatch'));
 assert.equal(animal.animalAirborne,false);assert.equal(animal.animalLift,0);
 const ground={...animal,animalLift:0};
 assert.equal(c.ArenaAnimalsV298.target(animal,'chest').y,c.ArenaAnimalsV298.target(ground,'chest').y);
});
