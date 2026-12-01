const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {runtime}=require('./combat-stats-v73.cjs');
const root=path.resolve(__dirname,'..');
function context(){
 const c=runtime();
 for(const file of ['combat-curves-v163.js','combat-motion-v163.js','arena-archer-v300.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c);
 c.ArenaAuthoredCombat.install(c.ArenaCombat,c.ArenaMotion);
 return c;
}
function duel(){
 const c=context(),sim=new c.ArenaCombat(()=>.999).reset('normal','murmillo','4x5'),api=c.ArenaArcherV300;
 api.setupPractice(sim,'enemy');sim.botStep=()=>{};api.install(sim);
 const [player,shooter]=sim.fighters;
 Object.assign(player,{x:0,z:2,angle:Math.PI,hp:1000,maxHp:1000,shield:false,chest:false,helmet:false,stamina:100});
 Object.assign(shooter,{x:0,z:-6,angle:0,cooldown:0,nextArrowV300:0});
 return {c,api,sim,player,shooter};
}
function advance(sim,seconds,dt=1/60,input={}){for(let t=0;t<seconds-1e-8;t+=dt)sim.tick(dt,input);}
function singleShot(v){assert.equal(v.api.shoot(v.sim,v.shooter,v.player),true);v.shooter.nextArrowV300=100;}

test('hostile archer telegraphs once, releases at the authored string event, and damages once',()=>{
 const v=duel();singleShot(v);
 assert.equal(v.sim.drain().filter(e=>e.type==='bowdraw').length,1);
 advance(v.sim,.8);assert.equal(v.sim.archeryV300.arrows.length,0);assert.equal(v.player.hp,1000);
 advance(v.sim,.05);assert.equal(v.sim.drain().filter(e=>e.type==='bowshot').length,1);
 assert.equal(v.sim.archeryV300.arrows.length,1);
 advance(v.sim,1);assert.ok(v.player.hp<1000);assert.equal(v.sim.archeryV300.arrows.length,0);
 const hp=v.player.hp;advance(v.sim,1);assert.equal(v.player.hp,hp);
});
test('swept projectiles hit consistently at 120, 60 and 20 Hz',()=>{
 const damages=[];
 for(const dt of [1/120,1/60,.05]){const v=duel();singleShot(v);advance(v.sim,1.6,dt);damages.push(1000-v.player.hp);}
 assert.ok(damages[0]>0);assert.equal(new Set(damages).size,1);
});
test('an ally blocks firing and intercepts an existing arrow without friendly damage',()=>{
 const v=duel(),ally={...v.player,id:2,team:v.shooter.team,x:.1,z:-2,hp:1000,body:{...v.player.body},wear:{...v.player.wear}};
 v.sim.fighters.push(ally);
 assert.equal(v.api.shoot(v.sim,v.shooter,v.player),false,'AI respects allied line of sight');
 ally.x=5;singleShot(v);advance(v.sim,.85);ally.x=.1;advance(v.sim,1);
 assert.equal(v.player.hp,1000);assert.equal(ally.hp,1000);assert.equal(v.sim.archeryV300.arrows.length,0);
 assert.ok(v.sim.events.some(e=>e.type==='arrowimpact'&&e.surface==='ally'));
});
test('shield and early roll stop arrow damage through existing combat defenses',()=>{
 const blocked=duel();blocked.player.shield=true;singleShot(blocked);
 advance(blocked.sim,1.6,1/60,{block:true});assert.equal(blocked.player.hp,1000);
 assert.ok(blocked.sim.stats.blocks>0);assert.ok(blocked.sim.events.some(e=>e.type==='arrowimpact'&&e.surface==='shield'));
 const rolling=duel();singleShot(rolling);advance(rolling.sim,1.15);
 Object.assign(rolling.player,{action:'dodge',timer:0,duration:1,dx:0,dz:0});advance(rolling.sim,.25);
 assert.equal(rolling.player.hp,1000);assert.ok(rolling.sim.stats.dodges>0);
});
test('draw interruption, pause, completion and reset cannot emit late arrows',()=>{
 for(const cause of ['death','hurt','stun']){
  const v=duel();singleShot(v);advance(v.sim,.2);
  if(cause==='death')v.shooter.hp=0;
  else if(cause==='hurt')Object.assign(v.shooter,{action:'hurt',timer:0,duration:.25});
  else v.shooter.stunUntil=10;
  advance(v.sim,1.4);assert.equal(v.player.hp,1000);assert.equal(v.sim.events.some(e=>e.type==='bowshot'),false,cause);
 }
 const v=duel();singleShot(v);advance(v.sim,.25);const time=v.sim.time;
 v.sim.archeryV300.paused=true;advance(v.sim,3);assert.equal(v.sim.time,time);assert.equal(v.sim.archeryV300.arrows.length,0);
 v.sim.archeryV300.paused=false;advance(v.sim,.61);assert.equal(v.sim.archeryV300.arrows.length,1);
 v.sim.finished=true;v.sim.tick(1/60);assert.equal(v.sim.archeryV300.arrows.length,0);assert.equal(v.shooter.pendingArrowV300,null);
 v.sim.reset();assert.equal(v.sim.archeryV300.arrows.length,0);assert.ok(v.sim.fighters.every(f=>!f.archerV300));
});
test('solid obstacles and arena boundary stop arrows; aim supports animal-height targets',()=>{
 const v=duel();v.sim.archeryV300.options.obstacles=[{minX:-1,maxX:1,minZ:-3,maxZ:-2,minY:0,maxY:3}];
 assert.equal(v.api.shoot(v.sim,v.shooter,v.player),false);
 const q=v.api.trace(v.sim,1,{x:0,y:1,z:0},{x:1,y:0,z:0},40,{radius:17.1});assert.ok(q.wall);assert.equal(q.distance,17.1);
 const lower={...v.player,x:0,z:4};const target=v.c.ArenaMotion.target;
 v.c.ArenaMotion.target=(f,region)=>f===lower?{x:f.x,y:.35,z:f.z,r:.2}:target(f,region);
 const a=v.api.aim(v.sim,v.shooter,lower);assert.ok(a.dir.y<0);
});
test('friendly archer selects opponents, keeps range, and preserves player equipment',()=>{
 const c=context(),sim=new c.ArenaCombat(()=>.999).reset('normal','murmillo','4x5'),api=c.ArenaArcherV300;
 const equipment={weapon:{id:'owned'}};sim.fighters[0].equipment=equipment;
 api.setupPractice(sim,'ally');api.install(sim);
 const [p,a,e1,e2]=sim.fighters;assert.equal(p.equipment,equipment);assert.equal(sim.allowDrops,false);
 assert.equal(a.team,p.team);assert.equal(sim.fighters.length,4);
 Object.assign(p,{x:8,z:8,hp:10000,maxHp:10000});Object.assign(e1,{hp:10000,maxHp:10000});Object.assign(e2,{hp:10000,maxHp:10000});
 const hp=p.hp;advance(sim,8);
 assert.ok(sim.events.some(e=>e.type==='bowshot'&&e.id===a.id));
 assert.ok(sim.events.some(e=>e.type==='hit'&&e.source===a.id&&[e1.id,e2.id].includes(e.id)));
 assert.equal(p.hp,hp);assert.ok(sim.fighters.every(f=>Number.isFinite(f.x)&&Number.isFinite(f.z)));
});
test('practice selection is validated and authored bow pose stays aligned with release',()=>{
 const c=context(),api=c.ArenaArcherV300,map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 assert.equal(api.practiceTicket(storage,c.ArenaClasses),null);
 api.prepareSelection(storage,'ally',{class:'murmillo',name:'Cassius'},[]);
 const t=api.practiceTicket(storage,c.ArenaClasses);assert.equal(t.archerPractice,'ally');assert.equal(t.mode,'4x5');assert.equal(t.id,undefined);
 map.set(api.selectionKey,'{"role":"evil","gladiator":{"class":"murmillo"},"items":[]}');assert.equal(api.practiceTicket(storage,c.ArenaClasses),null);
 const f={archerV300:true,hp:100,action:'bowshot',timer:.7};assert.equal(api.authoredChoice(f)[0],'bowDraw');assert.equal(api.authoredChoice(f)[1],1);assert.equal(api.drawWeight(f),1);
 f.timer=api.constants.releaseAt+.10;assert.equal(api.authoredChoice(f)[0],'bowRelease');assert.equal(api.drawWeight(f),0);
 f.timer=api.constants.duration;assert.equal(api.authoredChoice(f)[2],0);
});
test('existing gladiator skin uses authored bow clips, a seated grip, and one visible nocked arrow',async()=>{
 const {rigRuntime}=require('./performance-v84.cjs');
 const c=await rigRuntime('arena.html',{root,skipEquipment:true});
 vm.runInContext(fs.readFileSync(path.join(root,'arena-archer-v300.js'),'utf8'),c);
 const sim=new c.ArenaCombat(()=>.999).reset('normal','murmillo','4x5'),api=c.ArenaArcherV300;
 api.setupPractice(sim,'enemy');
 const f=sim.fighters[1],m=c.ImportedGladiator.create(1,f.type),T=c.THREE;
 try{
  for(const time of [0,.20,.65,.82,.84,1.10,1.38]){
   Object.assign(f,{action:'bowshot',timer:time,move:0});
   for(let i=0;i<12;i++)c.ImportedGladiator.animate(f,m,time,1/60);
   m.root.updateMatrixWorld(true);
   assert.ok(m.archerBowV300);
   assert.equal(m.archerBowV300.userData.arrow.visible,time<api.constants.releaseAt);
   assert.equal(m.authored163Clip,time<api.constants.releaseAt?'Ranged_Bow_Draw':'Ranged_Bow_Release');
   assert.ok(m.boneEntries.every(([,b])=>b.matrixWorld.elements.every(Number.isFinite)));
   const hand=m.bones.LeftHand.getWorldPosition(new T.Vector3()),bow=m.offhandAnchor.getWorldPosition(new T.Vector3());
   assert.ok(hand.distanceTo(bow)<.12,'bow grip stays inside the palm at '+time);
   if(time===.65){
    const finger=m.bones.RightHandIndex3.getWorldPosition(new T.Vector3()),string=m.archerBowV300.localToWorld(new T.Vector3(0,0,-.36));
    assert.ok(finger.distanceTo(string)<.10,'draw fingers stay beside the nock');
   }
  }
  const scene=new T.Scene(),view=api.view(T,scene);sim.archeryV300={arrows:[{id:1,x:0,y:1,z:0,dir:{x:0,y:0,z:1}}]};
  view.update(sim,true);assert.equal(view.count,1);sim.finished=true;view.update(sim,true);assert.equal(view.count,0);view.dispose();
 }finally{api.disposeModel(m);c.ImportedGladiator.dispose(m);}
});
