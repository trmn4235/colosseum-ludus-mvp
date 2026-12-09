/* CPU scene-graph regression on the shipped gladiator-mobile-v217 rig.
 * This does not validate the unrigged Male Muscle fixture, hairstyle clearance,
 * rendered pixels, skin intersections, or device performance.
 */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const {rigRuntime}=require('./performance-v84.cjs');
const pages=['arena.html','savas.html','multiplayer.html','ludus.html','caravan-rig-v126.js','ranked-gladiator-runtime-v253.js'];
const helmets=['gladiator','knights','winged','roman','sylvain_helmet','viking_helmet','steel_helmet'];
const actions=['idle','walk','run','attack','guard','dodge','hurt','down'];
const meshes=group=>{const result=[];group.traverse(o=>{if(o.isMesh)result.push(o);});return result;};
function hashGeometry(g){
 const hash=crypto.createHash('sha256');
 for(const name of Object.keys(g.attributes).sort()){
  const a=g.attributes[name],array=a.isInterleavedBufferAttribute?a.data.array:a.array;
  hash.update(name).update(Buffer.from(array.buffer,array.byteOffset,array.byteLength));
 }
 if(g.index){const a=g.index.array;hash.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}
 return hash.digest('hex');
}
function snapshotTemplate(group){
 const nodes=[];group.traverse(o=>{nodes.push({object:o,position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray(),visible:o.visible});});
 return {nodes,meshes:meshes(group).map(o=>({object:o,geometry:o.geometry,hash:hashGeometry(o.geometry),materials:(Array.isArray(o.material)?o.material:[o.material]).map(m=>({material:m,color:m.color?.getHex(),map:m.map,opacity:m.opacity,visible:m.visible}))}))};
}
function unchangedTemplate(group,snapshot,label){
 const current=snapshotTemplate(group);
 assert.deepEqual(current.nodes,snapshot.nodes,label+' template transforms stay unchanged');
 assert.deepEqual(current.meshes,snapshot.meshes,label+' template geometry and materials stay unchanged');
}
function relative(T,m){return new T.Matrix4().copy(m.bones.Head.matrixWorld).invert().multiply(m.gear.helmet.group.matrixWorld).elements.slice();}
function close(actual,expected,label){assert.ok(actual.every((value,i)=>Number.isFinite(value)&&Math.abs(value-expected[i])<1e-6),label);}
function fighter(c,id){
 const f=new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0];
 return Object.assign(f,{id,x:0,z:0,angle:0,helmet:true,helmetModel:'gladiator',weapon:null,shield:false,shoulders:false,chest:false,greaves:false,offhand:null,leftGear:null});
}
function neutral(f){Object.assign(f,{hp:100,action:'idle',blocking:false,move:0,reaction:0,passiveEvade:0,timer:0,deadTime:0,weapon:null,corpseEquipment:undefined});}

for(const page of pages)test(page+': shipped rig keeps seven helmets attached throughout motion and replacement',async t=>{
 const c=await rigRuntime(page.endsWith('.js')?'arena.html':page,page.endsWith('.js')?{rigFile:page}:{}),T=c.THREE;
 c.crypto=crypto.webcrypto;vm.runInContext(fs.readFileSync('equipment-catalog-v167.js','utf8'),c);
 for(const id of helmets.slice(4)){
  const entry=c.LudusEquipmentCatalog.entry(id);
  await c.LudusEquipmentCatalog.load(T,id,{bytes:fs.readFileSync('assets/equipment-v167/'+entry.file)});
 }
 const templates=new Map(helmets.map(id=>[id,{object:c.LudusHelmets.get(id),snapshot:snapshotTemplate(c.LudusHelmets.get(id))}]));
 const m=c.ImportedGladiator.create(320,'murmillo'),f=fighter(c,320),expected=new Map();
 let time=0,totalSamples=0;
 try{
  for(const id of helmets)await t.test(id+': idle, walk, run, attack, guard, roll, hurt and down',()=>{
   neutral(f);f.helmetModel=id;c.ImportedGladiator.animate(f,m,time,1/20);m.root.updateMatrixWorld(true);
   const stable=m.gear.helmet.group,initialFit=m.helmetFit,headStart=m.bones.Head.matrixWorld.elements.slice(),baseline=relative(T,m);
   expected.set(id,baseline);assert.equal(m.helmetStyle,id);assert.equal(m.gear.helmet.anchor.parent,m.bones.Head);
   assert.equal(stable.userData.catalogId||stable.userData.helmetModel,id);
   let observedMotion=false;
   for(const action of actions){
    neutral(f);const profile=c.ArenaMotion.profile('gladius'),duration=action==='dodge'?.46:profile.duration;
    Object.assign(f,{action:['walk','run','guard'].includes(action)?'idle':action,weapon:action==='attack'?'gladius':null,attackWeapon:'gladius',attackKind:'light',attackProfile:profile,duration,blocking:action==='guard',move:['walk','run'].includes(action)?1:0,hp:action==='down'?0:100,reaction:action==='hurt'?.2:0,lastRegion:'chest'});
    for(let n=0;n<12;n++){
     const dt=1/20;time+=dt;f.timer=n/11*duration*.99;f.walk+=.13;f.deadTime=n/11*2;
     f.z+=(action==='run'?6:action==='walk'?1.5:0)*dt;
     c.ImportedGladiator.animate(f,m,time,dt);m.root.updateMatrixWorld(true);totalSamples++;
     assert.equal(m.gear.helmet.group,stable,id+' '+action+' must not rebuild every frame');
     assert.equal(stable.visible,true);assert.equal(m.helmetFit,initialFit,'motion must not recalculate neutral head dimensions');
     close(relative(T,m),baseline,id+' '+action+' must not slip relative to the head');
     if(m.bones.Head.matrixWorld.elements.some((v,i)=>Math.abs(v-headStart[i])>1e-4))observedMotion=true;
    }
   }
   assert.equal(observedMotion,true,'exercise actual animated head/world transforms');
   const source=meshes(templates.get(id).object),worn=meshes(stable);assert.equal(worn.length,source.length);
   worn.forEach((mesh,i)=>{assert.equal(mesh.geometry,source[i].geometry,'retain immutable shared geometry');assert.equal(mesh.frustumCulled,false);});
   unchangedTemplate(templates.get(id).object,templates.get(id).snapshot,id);
  });
  neutral(f);
  for(const id of helmets.slice().reverse()){
   f.helmetModel=id;c.ImportedGladiator.animate(f,m,time+=.05,.05);m.root.updateMatrixWorld(true);
   assert.equal(m.helmetStyle,id);close(relative(T,m),expected.get(id),id+' fit survives switching back');
  }
  const stable=m.gear.helmet.group;f.helmet=false;c.ImportedGladiator.animate(f,m,time+=.05,.05);
  assert.equal(stable.visible,false,'unequipping hides worn helmet only');
  f.helmet=true;c.ImportedGladiator.animate(f,m,time+=.05,.05);m.root.updateMatrixWorld(true);
  assert.equal(m.gear.helmet.group,stable);assert.equal(stable.visible,true);close(relative(T,m),expected.get(f.helmetModel),'reequipping preserves fit');
  for(const [id,{object,snapshot}]of templates)unchangedTemplate(object,snapshot,id);
  assert.equal(totalSamples,7*8*12);
 }finally{c.ImportedGladiator.dispose(m);}
});
