'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {rigRuntime}=require('./performance-v84.cjs');
const runtime=rigRuntime('arena.html',{skipEquipment:true}).then(c=>{
  for(const file of ['arena-animals-v298.js','assets/animals-v298/strikes.js','assets/animals-v300/strikes.js'])
    vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'..',file),'utf8'),c,{filename:file});
  return c;
});
function duel(c,key){
 const combat=new c.ArenaCombat(()=>.999).reset('normal','murmillo','animals');
 c.ArenaAnimalsV298.setup(combat,key);
 const [p,a]=combat.fighters;
 Object.assign(p,{x:0,z:5,hp:10000,maxHp:10000,chest:false,helmet:false,greaves:false,shield:false});
 Object.assign(a,{x:0,z:0,angle:0,cooldown:0});combat.botStep=()=>{};
 return {combat,p,a};
}
test('Requested dimensions and speeds apply once; elephant starts with1000HP',async()=>{
 const c=await runtime,api=c.ArenaAnimalsV298;
 for(const [key,scale,height,speed] of [['lion',2.5,1.33,4.1*1.35],['tiger',2.5,1.25,4.5*1.35],
   ['bear',2.5,1.66,3.55*2],['elephant',3,2.75,2.9],['jaguar',2,.96,4.8*2],['boar',2,.88,3.9*2],['hyena',2,.95,4*2]]){
  assert.equal(api.species[key].scale,scale);assert.equal(api.species[key].height,height*scale);assert.equal(api.species[key].speed,speed);
 }
 assert.equal(duel(c,'elephant').a.hp,1000);
});
test('Cats naturally open the practice encounter with a pounce while approaching5m',async()=>{
 const c=await runtime;
 for(const key of ['lion','tiger','jaguar']){
  const combat=new c.ArenaCombat(()=>.999).reset('normal','murmillo','animals');c.ArenaAnimalsV298.setup(combat,key);
  for(let i=0;i<80;i++)combat.tick(1/60,{});
  assert.ok(combat.events.some(e=>e.type==='animalPounce'),key+' naturally pounces');
 }
});
test('Each cat leaps from5m with visible airborne height and knocks either a player or bot for2seconds',async()=>{
 const c=await runtime;
 for(const key of ['lion','tiger','jaguar'])for(const bot of [false,true]){
  const {combat,p,a}=duel(c,key);
  const victim=bot?{...p,id:2,name:'Ally bot',body:{...p.body},wear:{...p.wear}}:p;
  if(bot){Object.assign(p,{x:10,z:-10});combat.fighters.push(victim);a.target=2;}
  combat.tick(1/60,{});assert.equal(a.animalStrike,'pounce',key);
  assert.equal(combat.events.filter(e=>e.type==='animalPounce').length,1);
  let airborne=false;
  for(let i=0;i<42;i++){combat.tick(1/60,{});airborne ||= a.animalAirborne&&a.animalLift>.3;}
  assert.equal(airborne,true,key+' genuinely leaves ground');
  assert.equal(a.animalAirborne,false);assert.equal(a.animalLift,0);
  assert.equal(victim.action,'knocked',key+' target knocked');assert.equal(victim.duration,2);
  assert.equal(victim.crawlKnockdown,true);assert.ok(victim.hp<10000);
  assert.equal(combat.events.filter(e=>e.type==='animalPounceHit'&&e.id===victim.id).length,1);
  if(key==='tiger')assert.equal(victim.hp,9975);
 }
});
test('A committed pounce can miss a lateral escape and cannot strike beyond5m',async()=>{
 const c=await runtime;
 for(const key of ['lion','tiger','jaguar']){
  const {combat,p,a}=duel(c,key);p.z=5.01;c.ArenaAnimalsV298.botStep(combat,a,0);
  assert.notEqual(a.animalStrike,'pounce');
  p.z=5;combat.tick(1/60,{});assert.equal(a.animalStrike,'pounce');
  p.x=4;
  for(let i=0;i<60;i++)combat.tick(1/60,{});
  assert.equal(p.hp,10000);assert.notEqual(p.action,'knocked');assert.equal(a.animalAirborne,false);
 }
});
test('A dead pounce target does not leave its attacker airborne',async()=>{
 const c=await runtime,{combat,p,a}=duel(c,'tiger');
 const victim={...p,id:2,body:{...p.body},wear:{...p.wear}};
 Object.assign(p,{x:10,z:-10});combat.fighters.push(victim);a.target=2;
 combat.tick(1/60,{});victim.hp=0;
 for(let i=0;i<45;i++)combat.tick(1/60,{});
 assert.equal(a.animalAirborne,false);assert.equal(a.animalLift,0);
 assert.equal(combat.events.some(e=>e.type==='animalPounceHit'),false);
});
test('Enlarged elephant connects its visible foot strike and player swords reach front and rear legs',async()=>{
 const c=await runtime,{combat,p,a}=duel(c,'elephant');p.z=6;
 for(let i=0;i<100;i++)combat.tick(1/60,{});
 assert.ok(combat.events.some(e=>e.type==='hit'&&e.source===a.id&&e.id===p.id&&e.damage===40));
 for(const angle of [0,Math.PI/2,Math.PI]){
  const d=duel(c,'elephant'),radius=c.ArenaAnimalsV298.minimumDistance(d.a,{x:Math.sin(angle),z:Math.cos(angle)});
  Object.assign(d.a,{cooldown:999,x:0,z:0});Object.assign(d.p,{x:Math.sin(angle)*radius,z:Math.cos(angle)*radius,angle:angle+Math.PI});
  for(let i=0;i<360;i++){
   if(d.p.action==='idle')d.combat.attack(0,false,'chest');
   d.combat.tick(1/60,{faceAngle:angle+Math.PI});
  }
  assert.ok(d.combat.stats.hits>0,'sword reaches elephant at heading '+angle);
 }
});
