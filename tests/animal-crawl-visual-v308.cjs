const test=require('node:test');
const assert=require('node:assert/strict');
const {rigRuntime}=require('./performance-v84.cjs');
const runtime=rigRuntime('arena.html',{skipEquipment:true});

test('pounce stays down for the full lock, then visually rises without changing gameplay',async()=>{
 const c=await runtime;
 const f=new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0];
 Object.assign(f,{hp:100,action:'knocked',duration:2,crawlKnockdown:true,crawlRecovery:0,x:1,z:2,knockOrigin:{x:0,z:1}});
 for(const timer of [.7,1.4,1.7,1.999]){
  f.timer=timer;const fall=c.GroundFall.pose(f);
  assert.equal(fall.up,null,'no early standing while the pounce lock is active');
  assert.equal(fall.recovery,0);
  assert.equal(fall.x,f.x);assert.equal(fall.z,f.z);
 }
 f.crawlKnockdown=false;
 assert.ok(c.GroundFall.pose(f).up,'ordinary shield knock retains its existing early rise');
 f.action='idle';f.timer=0;
 for(const remaining of [.45,.3,.15,.001]){
  f.crawlRecovery=remaining;const before=JSON.stringify(f),fall=c.GroundFall.pose(f);
  assert.ok(fall.crawlRecovery);
  if(remaining<.45)assert.ok(fall.up);
  assert.ok(fall.recovery>=0&&fall.recovery<=1);
  assert.equal(JSON.stringify(f),before,'visual recovery cannot extend the gameplay lock');
 }
 f.crawlRecovery=0;assert.equal(c.GroundFall.pose(f),null);
 f.crawlRecovery=.3;f.action='attack';assert.equal(c.GroundFall.pose(f),null,'the next attack owns its pose immediately');
 f.hp=0;f.action='down';f.deadTime=1;assert.equal(c.GroundFall.pose(f).up,null,'stale recovery cannot stand a corpse up');
});

test('skinned pounce victim remains low while crawling and returns to standing',async()=>{
 const c=await runtime,T=c.THREE;
 const f=new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0],m=c.ImportedGladiator.create(308,'murmillo');
 Object.assign(f,{hp:100,x:0,z:0,angle:0,motionVersion:163,action:'idle',move:0,timer:0,walk:0,blocking:false,reaction:0,guardFlash:0,passiveEvade:0,absoluteBlockUntil:0,shieldHeldBy:null});
 try{
  for(let frame=0;frame<20;frame++)c.ImportedGladiator.animate(f,m,frame/60,1/60);
  const point=new T.Vector3(),standing=m.bones.Head.getWorldPosition(point).y;
  Object.assign(f,{action:'knocked',duration:2,crawlKnockdown:true,crawlRecovery:0,knockOrigin:{x:0,z:0},knockAngle:0});
  for(let frame=0;frame<120;frame++){
   f.timer=frame/60;f.x=f.timer*.65;f.move=.2;
   c.ImportedGladiator.animate(f,m,f.timer,1/60);
   if(frame>60)assert.ok(m.bones.Head.getWorldPosition(point).y<.8,'full two-second prone hold');
   assert.ok(m.bones.Head.matrixWorld.elements.every(Number.isFinite));
  }
  assert.ok(Math.abs(m.root.position.x-f.x)<1e-9,'the fallen body follows the crawl position');
  Object.assign(f,{action:'idle',timer:0,crawlKnockdown:false,move:0});
  for(let frame=0;frame<27;frame++){
   f.crawlRecovery=.45-frame/60;
   const before=JSON.stringify([f.action,f.timer,f.x,f.z,f.hp]);
   c.ImportedGladiator.animate(f,m,2+frame/60,1/60);
   assert.equal(JSON.stringify([f.action,f.timer,f.x,f.z,f.hp]),before);
  }
  f.crawlRecovery=0;
  for(let frame=0;frame<20;frame++)c.ImportedGladiator.animate(f,m,2.5+frame/60,1/60);
  assert.ok(m.bones.Head.getWorldPosition(point).y>standing-.15,'the character returns to the standing height');
 }finally{c.ImportedGladiator.dispose(m);}
});
