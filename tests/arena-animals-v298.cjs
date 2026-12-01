const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {rigRuntime}=require('./performance-v84.cjs');
const root=path.resolve(__dirname,'..');
const load=(n)=>fs.readFileSync(path.join(root,n),'utf8');
const runtime=rigRuntime('arena.html',{root,skipEquipment:true}).then(c=>{
  for(const file of ['arena-animals-v298.js','assets/animals-v298/strikes.js','assets/animals-v300/strikes.js']){
    vm.runInContext(load(file),c,{filename:file});
  }
  return c;
});

function duel(c,key,random=()=>.76){
  const combat=new c.ArenaCombat(random).reset('normal','murmillo','animals');
  c.ArenaAnimalsV298.setup(combat,key);
  const [p,a]=combat.fighters;
  return {combat,p,a};
}

test('nine single-opponent encounters use player combat, finite movement and species attack contact',async()=>{
  const c=await runtime;
  for(const key of Object.keys(c.ArenaAnimalsV298.species)){
    const {combat,p,a}=duel(c,key);
    assert.equal(combat.fighters.length,2);
    assert.equal(combat.allowDrops,false);
    let tells=0,hits=0;
    for(let i=0;i<60*42&&!combat.finished;i++){
      combat.tick(1/60,{});
      const events=combat.drain();
      tells+=events.filter(e=>e.type==='animalTell').length;
      hits+=events.filter(e=>e.type==='hit'&&e.id===0&&e.source===1).length;
      assert.ok([p.x,p.z,a.x,a.z,a.hp,p.hp].every(Number.isFinite),key);
    }
    assert.ok(tells>=1,key+' starts an attack');
    assert.ok(hits>=1,key+' makes contact against a stationary player');
    assert.ok(p.hp<p.maxHp,key+' damages the player through ArenaCombat');
    const result=duel(c,key);
    result.a.cooldown=100;
    result.a.z=-1.45;
    result.p.z=0;
    result.p.hp=500;
    for(let i=0;i<60*6&&!result.combat.finished;i++){
      if(result.p.action==='idle')result.combat.attack(0,false,'leftLeg');
      result.combat.tick(1/60,{faceAngle:Math.PI});
    }
    assert.ok(result.combat.stats.hits>0,key+' can receive player weapon damage');
  }
});

test('nine GLBs load in the arena Three.js version with playable skin animations',async()=>{
  const c=await runtime;
  for(const key of Object.keys(c.ArenaAnimalsV298.species)){
    const asset=await c.ArenaAnimalsV298.load(c.THREE,key,c.ArenaAssetLoad);
    const view=c.ArenaAnimalsV298.create(c.THREE,key,asset);
    const {a}=duel(c,key);
    const meshes=[];
    view.root.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m);});
    assert.ok(meshes.length>0,key);
    const limit=key==='elephant'?1500000:2500000;
    assert.ok(fs.statSync(path.join(root,c.ArenaAnimalsV298.species[key].assetPath||'assets/animals-v298/'+key+'.glb')).size<=limit,key+' model size');
    if(key==='elephant')assert.ok(Math.abs(view.clips.get('trunkWhip').duration-6)<.01);
    const stride=[{action:'idle',move:0,state:'idle'},{action:'idle',move:.5,state:'walk'},{action:'idle',move:1,state:'run'}];
    const attacks=c.ArenaAnimalsV298.species[key].attacks.map(clip=>({
      action:'animalAttack',animalStrike:clip,timer:view.clips.get(clip).duration*.38,state:clip
    }));
    for(const scenario of [...stride,...attacks,{action:'hurt',duration:.4,timer:.22,state:'hit'},
      {hp:0,deadTime:10,state:'death'}]){
      Object.assign(a,scenario);
      for(let i=0;i<15;i++)c.ArenaAnimalsV298.animate(c.THREE,a,view,1/60);
      view.root.updateMatrixWorld(true);
      assert.equal(view.state,scenario.state);
      assert.ok(meshes.every(m=>m.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite))),key);
    }
    c.ArenaAnimalsV298.dispose(view);
  }
});

test('practice requires a valid class and species, creates zero reward records, and leaves normal roster intact',async()=>{
  const c=await runtime;
  const storage=new Map();
  const session={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)};
  const api=c.ArenaAnimalsV298;
  assert.equal(api.practiceTicket(session,c.ArenaClasses),null);
  api.prepareSelection(session,'elephant',{name:'Lucius',class:'murmillo'},[]);
  const request=api.practiceTicket(session,c.ArenaClasses);
  assert.equal(request.animal,'elephant');
  assert.equal(request.snapshot.gladiator.name,'Lucius');
  assert.equal(request.rule_version,undefined);
  assert.equal(new c.ArenaCombat().reset('normal','murmillo','4x5').fighters.length,20);
  assert.match(load('arena.html'),/if\(!LudusBattle.ticket.animal&&!LudusBattle.ticket.archerPractice\)LudusBattle.stage/);
  assert.match(load('arena.html'),/if\(LudusBattle.ticket\?\.animal\|\|LudusBattle.ticket\?\.archerPractice\|\|rewardSaving\|\|rewardSaved\)return/);
  assert.match(load('savas.html'),/if\(mode==='animals'\)[\s\S]+?travel\('arena.html\?practice=animals/);
});
