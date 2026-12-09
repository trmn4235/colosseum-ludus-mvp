'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('naval-performance-v106.js','utf8');
function runtime(){const warnings=[],c=vm.createContext({console:{warn:(...args)=>warnings.push(args.join(' '))}});vm.runInContext(fs.readFileSync('owner-three-r160.js','utf8'),c);vm.runInContext(source,c);return {c,P:c.NavalPerformance,T:c.THREE,warnings};}
function detail(vertices,indices,levels){const b=new ArrayBuffer(20+levels.reduce((n,a)=>n+a.length*4,0)),a=new Uint32Array(b);a.set([0x10610d,vertices,indices,...levels.map(l=>l.length)]);let offset=5;for(const l of levels){a.set(l,offset);offset+=l.length;}return b;}
const nativeData=()=>detail(3,9,[[0,1,2,0,2,1],[0,1,2]]),legacyData=()=>detail(4,12,[[0,1,2,0,2,3],[0,2,3]]);
const fetchBoth=async name=>name.endsWith('v320.bin')?nativeData():legacyData();
function geometry(T,native=true){
 const n=native?3:4,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:n*3},(_,i)=>i/10),3));g.setAttribute('normal',new T.Float32BufferAttribute(Array(n*3).fill(1),3));g.setAttribute('uv',new T.Float32BufferAttribute(Array(n*2).fill(.5),2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(Array(n*4).fill(0),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(Array.from({length:n*4},(_,i)=>i%4===0?1:0),4));g.setIndex(Array.from({length:native?9:12},(_,i)=>i%n));
 g.morphAttributes.position=[new T.Float32BufferAttribute(Array(n*3).fill(.2),3)];g.morphAttributes.normal=[new T.Float32BufferAttribute(Array(n*3).fill(.1),3)];g.morphTargetsRelative=true;g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function model(T,geometry,native=true){const mesh=new T.SkinnedMesh(geometry,new T.MeshStandardMaterial()),bone=new T.Bone(),visual=new T.Group();if(native)mesh.userData={part:'GladiatorSkin',helmetFitBody:true};mesh.add(bone);mesh.bind(new T.Skeleton([bone]));mesh.morphTargetInfluences[0]=.8;visual.add(mesh);mesh.updateMatrixWorld(true);mesh.skeleton.update();return {visual,mesh};}
test('each optional topology loads independently and cannot match another body',async()=>{
 for(const failed of ['native','legacy']){
  const {P,T,warnings}=runtime();await P.load(async name=>{if(name.endsWith(failed==='native'?'v320.bin':'v217.bin'))throw Error('offline');return fetchBoth(name);});
  const native=model(T,geometry(T)),legacy=model(T,geometry(T,false),false);P.character(native,{id:1},30);P.character(legacy,{id:2},30);
  assert.equal(P.ready,true);assert.equal(warnings.filter(message=>message.startsWith('Naval detail fallback')).length,1);assert.equal(!!native.navalBodies,failed!=='native');assert.equal(!!legacy.navalBodies,failed!=='legacy');
  const wrongTag=model(T,geometry(T),false);P.character(wrongTag,{id:3},30);assert.equal(wrongTag.navalBodies,undefined,'source counts alone cannot reinterpret native body as old topology');
 }
});
test('a model visited before its own detail asset arrives gets LOD after the pending load',async()=>{
 const {P,T}=runtime();let finish;const nativeReady=new Promise(resolve=>finish=resolve),pending=P.load(name=>name.endsWith('v320.bin')?nativeReady:Promise.resolve(legacyData()));await Promise.resolve();
 const m=model(T,geometry(T));P.character(m,{id:1},30);assert.equal(m.navalBodies,undefined);assert.equal(m.navalBodyLevel,undefined);
 finish(nativeData());await pending;P.character(m,{id:1},30);assert.equal(m.mesh.geometry.index.count,3);assert.equal(m.navalBodyLevel,2);
});
test('native index-only LOD preserves morphs, skinning and shared source attributes',async()=>{
 const {P,T}=runtime();await P.load(fetchBoth);const original=geometry(T),a=model(T,original),b=model(T,original),before=a.mesh.getVertexPosition(1,new T.Vector3()).toArray();
 P.character(a,{id:1},30);P.character(b,{id:2},30);const far=a.mesh.geometry;assert.equal(far,b.mesh.geometry);assert.notEqual(far,original);
 for(const [key,value]of Object.entries(original.attributes))assert.equal(far.attributes[key],value,key+' stays shared');
 assert.equal(far.morphAttributes,original.morphAttributes);assert.equal(far.morphTargetsRelative,true);assert.equal(far.boundingBox,original.boundingBox);assert.equal(far.boundingSphere,original.boundingSphere);
 assert.deepEqual(a.mesh.getVertexPosition(1,new T.Vector3()).toArray(),before,'selected morph and skin result must not change with triangle level');
 P.character(a,{id:1},1);assert.equal(a.mesh.geometry,original);P.character(a,{id:1},10);assert.equal(a.mesh.geometry.index.count,6);
});
test('last native geometry owner disposes LOD clones once and leaves template geometry intact',async()=>{
 const {c,P,T}=runtime();vm.runInContext(fs.readFileSync('gladiator-appearance-v320.js','utf8'),c);await P.load(fetchBoth);
 const template=geometry(T),a=model(T,template),b=model(T,template);a.gladiatorAppearance=c.GladiatorAppearance.prepareVisual(T,a.visual,{});b.gladiatorAppearance=c.GladiatorAppearance.prepareVisual(T,b.visual,{});
 P.character(a,{id:1},30);P.character(b,{id:2},30);const owned=a.navalBodies[0].geometries,disposed=Array.from(owned,()=>0);owned.forEach((g,i)=>g.addEventListener('dispose',()=>disposed[i]++));let templateDisposed=0;template.addEventListener('dispose',()=>templateDisposed++);
 c.GladiatorAppearance.release(a);assert.deepEqual(disposed,[0,0,0]);c.GladiatorAppearance.release(b);assert.deepEqual(disposed,[1,1,1]);assert.equal(templateDisposed,0);
 c.GladiatorAppearance.release(b);P.releaseGeometry(owned[0]);assert.deepEqual(disposed,[1,1,1]);
 const fresh=model(T,template);fresh.gladiatorAppearance=c.GladiatorAppearance.prepareVisual(T,fresh.visual,{});P.character(fresh,{id:3},30);assert.notEqual(fresh.mesh.geometry,owned[2],'disposed LOD clone is never reused');c.GladiatorAppearance.release(fresh);
});
test('actual frozen native body gets bounded LODs with identical facial deformation and last-owner cleanup',async()=>{
 const {rigRuntime}=require('./performance-v84.cjs'),c=await rigRuntime();vm.runInContext(fs.readFileSync('gladiator-appearance-v320.js','utf8'),c);await c.ImportedGladiator.load(()=>{});vm.runInContext(source,c);
 const P=c.NavalPerformance,T=c.THREE;await P.load(async name=>{const b=fs.readFileSync(name);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});
 const look={height:186,weight:.8,muscle:.9,jaw:.8,nose:-.7,cheek:.6},a=c.GladiatorAppearance.create(c.ImportedGladiator,1,'murmillo',look),b=c.GladiatorAppearance.create(c.ImportedGladiator,2,'murmillo',look),player=c.GladiatorAppearance.create(c.ImportedGladiator,0,'murmillo',look);
 let body;a.visual.traverse(mesh=>{if(mesh.isSkinnedMesh&&mesh.userData.part==='GladiatorSkin')body=mesh;});const original=body.geometry,skeleton=body.skeleton,influences=body.morphTargetInfluences.slice(),before=body.getVertexPosition(400,new T.Vector3()).toArray();
 assert.equal(body.userData.part,'GladiatorSkin');assert.equal(original.attributes.position.count,15804);assert.equal(original.index.count,79728);
 P.character(a,{id:1},30);P.character(b,{id:2},30);P.character(player,{id:0},30);assert.equal(a.navalBodies.length,1);assert.equal(player.navalBodies,undefined);
 assert.equal(body.geometry.index.count/3,7960);assert.equal(body.geometry,b.navalBodies[0].mesh.geometry);assert.equal(body.skeleton,skeleton);assert.equal(body.geometry.morphAttributes,original.morphAttributes);assert.deepEqual(body.morphTargetInfluences,influences);assert.deepEqual(body.getVertexPosition(400,new T.Vector3()).toArray(),before);
 const crew=Array.from({length:20},(_,id)=>({id,x:id*.2,z:0,hp:100}));P.beginFrame(crew,crew[0],false,19);P.character(a,{id:10},1);assert.equal(body.geometry.index.count/3,13980,'crowded native crew uses its medium topology');P.character(a,{id:19},1);assert.equal(body.geometry,original,'focus restores the native original');
 let releases=0;for(const lod of a.navalBodies[0].geometries.slice(1))lod.addEventListener('dispose',()=>releases++);c.ImportedGladiator.dispose(a);assert.equal(releases,0);c.ImportedGladiator.dispose(b);assert.equal(releases,0,'player still owns this exact native shape');c.ImportedGladiator.dispose(player);assert.equal(releases,2,'both cached LOD clones released after last exact-shape owner');
});
test('actual minimum and maximum bodies keep facing, bounds and posed skin/morph samples through LOD switches',async()=>{
 const {rigRuntime}=require('./performance-v84.cjs'),c=await rigRuntime();vm.runInContext(fs.readFileSync('gladiator-appearance-v320.js','utf8'),c);await c.ImportedGladiator.load(()=>{});vm.runInContext(source,c);
 const P=c.NavalPerformance,T=c.THREE;await P.load(async name=>{const b=fs.readFileSync(name);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});
 for(const look of [{height:170,weight:0,muscle:0,jaw:-1,nose:-1,cheek:-1},{height:186,weight:1,muscle:1,jaw:1,nose:1,cheek:1}]){
  const m=c.GladiatorAppearance.create(c.ImportedGladiator,1,'murmillo',look),f=new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0];let body;m.visual.traverse(mesh=>{if(mesh.isSkinnedMesh&&mesh.userData.part==='GladiatorSkin')body=mesh;});
  const height=c.GladiatorAppearance.bounds(T,m.visual).getSize(new T.Vector3()).y;assert.ok(Math.abs(height-2.08*look.height/178)<2e-5,'selected neutral height survives native facing normalization');
  Object.assign(f,{id:1,appearance:look,x:0,z:0,angle:.7,weapon:'gladius',attackWeapon:'gladius',attackKind:'light',attackProfile:c.ArenaMotion.profile('gladius'),hp:100,move:0,timer:.2,duration:.8});P.beginFrame([f],f,true);
  for(const action of ['idle','attack','dodge']){
   P.character(m,f,1);f.action=action;c.ImportedGladiator.animate(f,m,1,1/60);
   const before=c.GladiatorAppearance.bounds(T,m.visual),samples=[400,8000,15000].map(index=>body.getVertexPosition(index,new T.Vector3()).toArray()),matrix=m.visual.matrixWorld.elements.slice();
   P.character(m,f,30);const after=c.GladiatorAppearance.bounds(T,m.visual);
   assert.equal(body.geometry.index.count/3,7960);assert.deepEqual(after.min.toArray(),before.min.toArray(),action+' minimum bounds');assert.deepEqual(after.max.toArray(),before.max.toArray(),action+' maximum bounds');assert.deepEqual(m.visual.matrixWorld.elements,matrix,action+' facing transform');
   [400,8000,15000].forEach((index,i)=>assert.deepEqual(body.getVertexPosition(index,new T.Vector3()).toArray(),samples[i],action+' skinned morph sample'));assert.deepEqual(Array.from(m.root.scale.toArray()),[1,1,1],'cosmetic height never scales combat root');
  }
  c.ImportedGladiator.dispose(m);
 }
});
