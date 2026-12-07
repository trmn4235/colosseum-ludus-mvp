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
    assert.equal(view.root.scale.x,c.ArenaAnimalsV298.species[key].scale,key+' model and collision share scale');
    assert.equal(view.root.scale.y,view.root.scale.x);
    assert.equal(view.root.scale.z,view.root.scale.x);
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

test('same-species fighters and retries keep independent bones without disposing shared GPU assets',async()=>{
  const c=await runtime,T=c.THREE,api=c.ArenaAnimalsV298;
  const asset=await api.load(T,'tiger',c.ArenaAssetLoad),original=asset.scene;
  const first=api.create(T,'tiger',asset),second=api.create(T,'tiger',asset);
  assert.equal(original.parent,null,'the cached template stays detached');
  assert.equal(first.root.children.length,1,'a second tiger cannot steal the first mesh');
  assert.notEqual(first.visual,second.visual);
  const meshes=model=>{const rows=[];model.traverse(node=>{if(node.isSkinnedMesh)rows.push(node);});return rows;};
  const sourceMeshes=meshes(original),a=meshes(first.visual),b=meshes(second.visual);
  assert.ok(a.length>0);
  let sharedDisposals=0,instanceDisposals=0;
  const shared=new Set();
  sourceMeshes.forEach((mesh,i)=>{
    assert.equal(a[i].geometry,mesh.geometry);assert.equal(b[i].geometry,mesh.geometry);
    assert.equal(a[i].material,mesh.material);assert.equal(b[i].material,mesh.material);
    assert.notEqual(a[i].skeleton,mesh.skeleton);assert.notEqual(a[i].skeleton,b[i].skeleton);
    a[i].skeleton.bones.forEach((bone,j)=>{
      assert.notEqual(bone,b[i].skeleton.bones[j]);assert.notEqual(bone,mesh.skeleton.bones[j]);
    });
    shared.add(mesh.geometry);shared.add(mesh.skeleton);
    for(const material of [].concat(mesh.material||[])){
      shared.add(material);for(const value of Object.values(material))if(value?.isTexture)shared.add(value);
    }
  });
  for(const resource of shared)resource.addEventListener?.('dispose',()=>sharedDisposals++);
  const skeletons=new Set(a.map(mesh=>mesh.skeleton));
  for(const skeleton of skeletons){const dispose=skeleton.dispose.bind(skeleton);skeleton.dispose=()=>{instanceDisposals++;dispose();};}
  const bonePose=model=>meshes(model).flatMap(mesh=>mesh.skeleton.bones.flatMap(bone=>[...bone.position.toArray(),...bone.quaternion.toArray(),...bone.scale.toArray()]));
  const sourcePose=bonePose(original),secondPose=bonePose(second.visual);
  const fighter=duel(c,'tiger').a;
  Object.assign(fighter,{action:'animalAttack',animalStrike:'bite',timer:.35});
  api.animate(T,fighter,first,1/30);
  assert.notDeepEqual(bonePose(first.visual),sourcePose,'first tiger has its own animated pose');
  assert.deepEqual(bonePose(original),sourcePose,'animation leaves the cached pose unchanged');
  assert.deepEqual(bonePose(second.visual),secondPose,'animation leaves the other tiger unchanged');
  api.dispose(first);api.dispose(first);
  assert.equal(instanceDisposals,skeletons.size,'instance skeletons are released once');
  assert.equal(sharedDisposals,0,'another fighter and the retry template retain their GPU resources');
  api.animate(T,fighter,second,1/30);
  const retry=api.create(T,'tiger',asset);
  assert.deepEqual(bonePose(retry.visual),sourcePose,'retry starts from the unmodified template');
  assert.equal(second.root.children.length,1);
  api.dispose(second);api.dispose(retry);
  assert.equal(sharedDisposals,0);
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
  assert.ok(/if\(!LudusBattle.ticket.trainingSandbox&&!LudusBattle.ticket.animal&&!LudusBattle.ticket.archerPractice&&!LudusBattle.ticket.storyGXPractice&&!LudusBattle.ticket.storyChapter\)LudusBattle.stage/.test(load('arena.html')),'all practice and local Story routes exclude account result staging');
  assert.ok(/if\(LudusBattle.ticket\?\.animal\|\|LudusBattle.ticket\?\.archerPractice\|\|LudusBattle.ticket\?\.storyGXPractice\|\|LudusBattle.ticket\?\.storyChapter\|\|rewardSaving\|\|rewardSaved\)return/.test(load('arena.html')),'practice and local Story routes exclude reward writes');
  assert.match(load('savas.html'),/if\(mode==='animals'\)[\s\S]+?travel\('arena.html\?practice=animals/);
});


test('animal results await rendered death completion at low FPS and exclude hidden or paused time',async()=>{
  const c=await runtime,html=load('arena.html');
  const frameStart=html.indexOf('function frame(now)'),frameEnd=html.indexOf(' const renderAlpha=',frameStart);
  assert.ok(frameStart>=0&&frameEnd>frameStart);
  const frame=html.slice(frameStart,frameEnd)+'return {dt,presentationDt};}';
  const ready=html.slice(html.indexOf('function resultAnimationComplete(){'),html.indexOf('function showResult(){'));
  const visibility=html.match(/document\.addEventListener\('visibilitychange',\(\)=>\{(.*?)\}\);/)[1];
  for(const key of ['rhino','hyena','crocodile']){
    const asset=await c.ArenaAnimalsV298.load(c.THREE,key,c.ArenaAssetLoad);
    for(const interval of [1/60,.5,2]){
      const model=c.ArenaAnimalsV298.create(c.THREE,key,asset),{combat,p,a}=duel(c,key);
      Object.assign(a,{hp:0,deadTime:0,action:'down'});Object.assign(combat,{finished:true,result:'win'});
      const clock={now:1000},context=vm.createContext({
        combat,models:[null,model],started:true,paused:false,portrait:false,last:1000,renderRequested:false,
        document:{hidden:false},performance:{now:()=>clock.now},requestAnimationFrame(){},
        ArenaRuntime:c.ArenaRuntime,perfMeter:{suspend(){}},adaptiveQuality:{reset(){}},
        $:()=>({hidden:true}),active:()=>false,clearInput(){},setPaused(){},syncArenaSound(){}
      });
      vm.runInContext(frame+';'+ready+';function visibility(){'+visibility+'}',context);
      assert.equal(context.resultAnimationComplete(),false,'unrendered death is not complete');
      const step=seconds=>{
        clock.now+=seconds*1000;const delta=context.frame(clock.now);
        if(delta)c.ArenaAnimalsV298.animate(c.THREE,a,model,delta.dt);
        return delta;
      };
      // A tab can receive no animation frames while hidden. Both visibility edges reset the clock.
      context.document.hidden=true;context.visibility();clock.now+=30000;
      context.document.hidden=false;context.visibility();step(1/60);
      assert.ok(Math.abs(a.deadTime-1/60)<1e-8,'background time is excluded');
      const before=a.deadTime;context.paused=true;step(10);
      assert.equal(a.deadTime,before,'paused time is excluded');
      context.paused=false;step(1/60);
      assert.ok(Math.abs(a.deadTime-before-1/60)<1e-8,'resume advances one visible frame');
      const duration=model.clips.get('death').duration;
      for(let i=0;i<Math.ceil(duration/interval)+2&&!context.resultAnimationComplete();i++){
        const before=a.deadTime;step(interval);
        assert.ok(Math.abs(a.deadTime-before-interval)<1e-8,'animal presentation is not slowed by the combat delta cap');
        if(a.deadTime<duration-1e-6)assert.equal(context.resultAnimationComplete(),false,'partial clip cannot open results');
      }
      assert.equal(context.resultAnimationComplete(),true,key+' completes at '+1/interval+' FPS');
      assert.ok(model.current.time>=duration-1e-6,'final death pose was actually applied');
      // Normal match timing keeps the existing capped delta and has no animal result gate.
      p.hp=0;p.deadTime=0;delete a.animal;context.models=[{},{}];step(2);
      assert.equal(p.deadTime,.25);assert.equal(context.resultAnimationComplete(),true);
      c.ArenaAnimalsV298.dispose(model);
    }
    const final=c.ArenaAnimalsV298.create(c.THREE,key,asset);c.ArenaAnimalsV298.dispose(final);
  }
});
