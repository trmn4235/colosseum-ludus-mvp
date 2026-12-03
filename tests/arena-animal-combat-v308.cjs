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
 for(const file of ['combat-specials-v261.js','arena-animals-v298.js','assets/animals-v298/strikes.js','assets/animals-v300/strikes.js','staff-combat-v288.js'])load(file);
 c.HandSpecials.install(c.ArenaCombat);return c;
}
function duel(c,key,random=()=>.01){
 const combat=new c.ArenaCombat(random).reset('normal','murmillo','animals');c.ArenaAnimalsV298.setup(combat,key);
 const [p,a]=combat.fighters;Object.assign(p,{x:0,z:0,hp:10000,maxHp:10000,shield:false,chest:false,helmet:false,greaves:false});
 Object.assign(a,{x:0,z:-10,cooldown:999});return {combat,p,a};
}
test('Tiger deals25 without armor; armor reduces it without random/team/critical inflation',()=>{
 const c=runtime();
 for(const roll of [.001,.5,.999])for(const team of [1,2]){
  const {combat,p,a}=duel(c,'tiger',()=>roll);a.team=team;a.attackBonus=9;a.itemStats={critical_rate:100,critical_damage:100};p.defenseBonus=3;p.body.chest=1;
  combat.damage(a,p,25,'chest',false,null,{animalDamage:'base'});assert.equal(10000-p.hp,25);
  p.hp=10000;p.chest=true;p.itemStats={physical_defense:30,damage_reduction:20};
  combat.damage(a,p,25,'chest',false,null,{animalDamage:'base'});assert.ok(10000-p.hp<25);
 }
});
test('Elephant40 and bear30 net damage survive real item/staff wrappers; bear pushes exactly1m',()=>{
 const c=runtime();
 for(const [key,amount] of [['elephant',40],['bear',30]]){
  const {combat,p,a}=duel(c,key);p.chest=true;p.defenseBonus=9;p.itemStats={physical_defense:50,damage_reduction:55,dodge_rate:100,recovery_speed:100};a.attackBonus=10;a.itemStats={critical_rate:100};
  const x=p.x,z=p.z;combat.damage(a,p,amount,'chest',true,null,{animalDamage:'net',knockback:key==='bear'?1:undefined});
  assert.equal(10000-p.hp,amount);assert.equal(combat.stats.damageTaken,amount);
  assert.equal(combat.events.find(e=>e.type==='hit').damage,amount);
  if(key==='bear')assert.ok(Math.abs(Math.hypot(p.x-x,p.z-z)-1)<1e-9);
  if(key==='elephant')assert.equal(a.maxHp,1000);
 }
});
test('Pounce holds2 seconds despite recovery gear and subsequent hits, allowing only slow crawl',()=>{
 const c=runtime(),{combat,p,a}=duel(c,'tiger');p.itemStats={recovery_speed:100};p.shield=true;
 combat.knock(p,2,{crawl:true});assert.equal(p.duration,2);
 for(let i=0;i<119;i++){
  assert.equal(combat.attack(0),false);assert.equal(combat.dodge(0,1,0),false);assert.equal(combat.special(0,1),false);
  if(i===60)combat.damage(a,p,25,'chest',false,null,{animalDamage:'base'});
  if(i===75){combat.knock(p,.62,'pull');assert.equal(p.knockedUntil,2);assert.equal(p.crawlKnockdown,true);}
  combat.tick(1/60,{x:1,z:0,block:true});assert.equal(p.action,'knocked');assert.equal(p.blocking,false);
 }
 assert.ok(p.x>1.1&&p.x<1.4,'slow crawl, not ordinary4.2m/s movement');
 for(let i=0;i<3;i++)combat.tick(1/60,{});
 assert.equal(p.crawlKnockdown,false);assert.equal(p.action,'idle');assert.ok(p.crawlRecovery>0);
 assert.equal(combat.attack(0),true,'actions resume after full2 seconds');
});
test('Gladiator bots reach attack state at an enlarged animal surface; player lock faces it',()=>{
 const c=runtime(),{combat,p,a}=duel(c,'elephant');
 Object.assign(a,{x:0,z:0,angle:0});Object.assign(p,{x:0,z:c.ArenaAnimalsV298.minimumDistance(a,p)+.2,angle:0,cooldown:0,stamina:100});
 combat.lockedTarget=a.id;assert.equal(combat.attack(0),true);assert.ok(Math.abs(Math.abs(p.angle)-Math.PI)<1e-9);
 const bot={...p,id:2,team:0,action:'idle',cooldown:0,stamina:100,think:10,target:a.id};combat.fighters.push(bot);
 combat.botStep(bot,1/60);assert.equal(bot.action,'attack');
});
