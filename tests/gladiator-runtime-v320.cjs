/* Actual new asset + six production renderers. CPU geometry/contact checks, not phone FPS. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
const {rigRuntime}=require('./performance-v84.cjs');
const pages=['arena.html','savas.html','multiplayer.html','ludus.html','caravan-rig-v126.js','ranked-gladiator-runtime-v253.js'];
const ids=['gladiator','knights','winged','roman','sylvain_helmet','viking_helmet','steel_helmet'];
const low={height:170,weight:0,muscle:0,jaw:-1,nose:-1,cheek:-1,hair:'braid',beard:'full',bodyType:'custom'},high={height:186,weight:1,muscle:1,jaw:1,nose:1,cheek:1,hair:'long',beard:'handlebar',bodyType:'custom'};
async function runtime(page){const c=await rigRuntime(page.endsWith('.js')?'arena.html':page,page.endsWith('.js')?{rigFile:page}:{});vm.runInContext(fs.readFileSync('gladiator-appearance-v320.js','utf8'),c);await c.ImportedGladiator.load(()=>{});c.crypto=webcrypto;vm.runInContext(fs.readFileSync('equipment-catalog-v167.js','utf8'),c);for(const id of ids.slice(4)){const entry=c.LudusEquipmentCatalog.entry(id);await c.LudusEquipmentCatalog.load(c.THREE,id,{bytes:fs.readFileSync('assets/equipment-v167/'+entry.file)});}return c;}
function fighter(c){const f=new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0];Object.assign(f,{x:0,z:0,angle:0,helmet:true,helmetModel:'roman',weapon:'gladius',shield:false,chest:false,shoulders:false,greaves:false,offhand:null,leftGear:null});return f;}
const close=(a,b,label)=>assert.ok(Math.abs(a-b)<2e-5,`${label}: ${a} != ${b}`);
for(const page of pages)test(page+': actual Male Muscle choices keep combat coordinates, fit and appearance lifecycle independent',async()=>{
 const c=await runtime(page),T=c.THREE,m=c.GladiatorAppearance.create(c.ImportedGladiator,320,'murmillo',low),f=fighter(c),root=m.root;
 assert.ok(m.gladiatorAppearance);assert.equal(Object.keys(m.bones).length,52);assert.equal(m.bones.RightHand.userData.anatomy166,true);
 close(c.GladiatorAppearance.bounds(T,m.visual).getSize(new T.Vector3()).y,2.08*170/178,'body-only selected height');assert.deepEqual(Array.from(root.scale.toArray()),[1,1,1]);
 const before=JSON.stringify({hp:f.hp,maxHp:f.maxHp,stamina:f.stamina,speed:f.speed,stats:f.stats}),firstHead=m.helmetFit.headSize.slice();f.appearance=low;c.ImportedGladiator.animate(f,m,0,1/60);
 for(const id of ids){f.helmetModel=id;let relative;for(const action of ['idle','walk','attack','guard','dodge','hurt','down'])for(let i=0;i<3;i++){
  const profile=c.ArenaMotion.profile('gladius');Object.assign(f,{action:['walk','guard'].includes(action)?'idle':action,weapon:action==='attack'?'gladius':null,attackWeapon:'gladius',attackProfile:profile,duration:action==='dodge'?.46:profile.duration,blocking:action==='guard',move:action==='walk'?1:0,hp:action==='down'?0:100,reaction:action==='hurt'?.2:0,timer:i/12,walk:i/8,deadTime:i/12});c.ImportedGladiator.animate(f,m,i/12,1/60);m.root.updateMatrixWorld(true);
  const local=new T.Matrix4().copy(m.bones.Head.matrixWorld).invert().multiply(m.gear.helmet.group.matrixWorld).elements;relative||=local.slice();assert.ok(local.every((n,j)=>Number.isFinite(n)&&Math.abs(n-relative[j])<1e-6),id+' follows actual new head');
  assert.ok(m.boneEntries.every(([,bone])=>bone.matrixWorld.elements.every(Number.isFinite)),'no invalid new-rig pose');assert.equal(m.teamBand.group.visible,false,'native wrap replaces the legacy waist band');
 }}
 Object.assign(f,{hp:100,action:'idle',weapon:'gladius',move:0,blocking:false,reaction:0,helmetModel:'roman',appearance:{...high}});const originalStats={hp:f.hp,maxHp:f.maxHp,stamina:f.stamina,speed:f.speed,stats:f.stats},sample=JSON.stringify(c.ArenaMotion.sample({...f,action:'attack',timer:.2,attackProfile:c.ArenaMotion.profile('gladius')}));
 root.traverse(o=>{if(o.isMesh)o.castShadow=false;});
 c.ImportedGladiator.animate(f,m,2,1/60);assert.equal(m.root,root);assert.equal(m.gladiatorAppearance.appearance.height,186);assert.ok(m.helmetFit.headSize[0]>firstHead[0]);assert.deepEqual(Array.from(root.scale.toArray()),[1,1,1]);assert.equal(m.teamBand.group.visible,false,'native waist band stays hidden after rebuild');root.traverse(o=>{if(o.isMesh)assert.equal(o.castShadow,false,'courtyard shadow opt-out survives appearance rebuild');});
 assert.deepEqual({hp:f.hp,maxHp:f.maxHp,stamina:f.stamina,speed:f.speed,stats:f.stats},originalStats);assert.equal(JSON.stringify(c.ArenaMotion.sample({...f,action:'attack',timer:.2,attackProfile:c.ArenaMotion.profile('gladius')})),sample,'cosmetic rebuild cannot change collision/weapon contact samples');
 const revision=m.gearRevisionV84,visual=m.visual;for(let i=0;i<8;i++)c.ImportedGladiator.animate(f,m,3+i/60,1/60);assert.equal(m.visual,visual);assert.equal(m.gearRevisionV84,revision,'unchanged appearance does not rebuild/re-equip each frame');
 f.appearance.height=178;c.ImportedGladiator.animate(f,m,4,1/60);assert.equal(m.root,root);assert.equal(m.gladiatorAppearance.appearance.height,178,'in-place appearance edits are observed');c.ImportedGladiator.dispose(m);
});
test('repeated appearance edits release body-dependent fitted armor after the last shared actor',async()=>{
 const c=await runtime('arena.html'),a=c.GladiatorAppearance.create(c.ImportedGladiator,1,'murmillo',{}),b=c.GladiatorAppearance.create(c.ImportedGladiator,2,'murmillo',{}),f=fighter(c);f.chest=true;f.chestModel='chest_plate';c.ImportedGladiator.animate(f,a,0,1/60);c.ImportedGladiator.animate(f,b,0,1/60);
 assert.equal(a.equipmentFit164.restGeometry,b.equipmentFit164.restGeometry);const owned=[a.equipmentFit164.restGeometry,a.equipmentFit164.shell.mesh.geometry],fitted=[];a.gear.chest.group.traverse(o=>{if(o.isSkinnedMesh)fitted.push(o.geometry);});assert.ok(fitted.length);owned.push(...fitted);const counts=new Map();for(const geometry of owned){counts.set(geometry,0);geometry.addEventListener('dispose',()=>counts.set(geometry,counts.get(geometry)+1));}
 c.ImportedGladiator.dispose(a);assert.ok([...counts.values()].every(n=>n===0));c.ImportedGladiator.dispose(b);assert.ok([...counts.values()].every(n=>n===1));
 for(let i=0;i<4;i++){const m=c.GladiatorAppearance.create(c.ImportedGladiator,i+3,'murmillo',{bodyType:'custom',weight:i/3}),state=fighter(c);state.chest=true;state.chestModel='chest_plate';c.ImportedGladiator.animate(state,m,0,1/60);let disposed=0;m.equipmentFit164.restGeometry.addEventListener('dispose',()=>disposed++);c.ImportedGladiator.dispose(m);assert.equal(disposed,1);}
});
test('actual helmet profiles transform every vertex once, preserve inventory buffers and share releasable knight relief',async()=>{
 const c=await runtime('arena.html'),T=c.THREE,api=c.GladiatorAppearance,apply=api.fitHelmet,profileData=JSON.parse(fs.readFileSync('tools/gladiator-v320/helmet-fit-profiles.json','utf8'));
 api.fitHelmet=()=>{};const baseline=api.create(c.ImportedGladiator,1001,'murmillo',high);api.fitHelmet=apply;const fitted=api.create(c.ImportedGladiator,1002,'murmillo',high),f=fighter(c);
 const meshes=m=>{const rows=[];m.gear.helmet.group.traverse(o=>{if(o.isMesh)rows.push(o);});return rows;};
 const points=m=>{m.root.updateMatrixWorld(true);const inverse=new T.Matrix4().copy(m.bones.Head.matrixWorld).invert(),p=new T.Vector3();return meshes(m).map(mesh=>{const out=[];for(let i=0;i<mesh.geometry.attributes.position.count;i++){p.fromBufferAttribute(mesh.geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);out.push(p.clone());}return out;});};
 const smooth=(range,value)=>{const v=Math.max(0,Math.min(1,(value-range[0])/(range[1]-range[0])));return v*v*(3-2*v);};
 for(const id of ids){
  f.helmetModel=id;api.fitHelmet=()=>{};c.ClassEquipment.sync(baseline,f);api.fitHelmet=apply;c.ClassEquipment.sync(fitted,f);
  const source=points(baseline),actual=points(fitted),evidence=profileData.profiles.find(row=>row.id===id),center=fitted.helmetFit.offset,ratio=fitted.helmetFit.headSize.map((n,i)=>n/evidence.reference_head_size[i]),copies=meshes(baseline).map(mesh=>Array.from(mesh.geometry.attributes.position.array));
  for(let j=0;j<source.length;j++)for(let i=0;i<source[j].length;i++){
   const expected=source[j][i].toArray().map((n,k)=>(n-center[k])*evidence.additional_scale[k]+center[k]+evidence.offset_m[k]*ratio[k]),relief=evidence.local_deformations?.[0];
   if(relief){const lower=1-smooth(relief.height_fade_m,(expected[1]-center[1])/ratio[1]),z=(expected[2]-center[2])/ratio[2];if(relief.type==='rear_neck_clearance')expected[1]+=relief.up_m*lower*(1-smooth(relief.rear_fade_m,z))*ratio[1];else expected[2]+=relief.forward_m*lower*smooth(relief.front_fade_m,z)*ratio[2];}
   actual[j][i].toArray().forEach((n,k)=>close(n,expected[k],id+' calibrated vertex'));
  }
  const group=fitted.gear.helmet.group,transform=[...group.position.toArray(),...group.scale.toArray()],geometry=meshes(fitted).map(mesh=>mesh.geometry);
  for(let n=0;n<3;n++){c.LudusHelmets.requestRefit(fitted);c.ClassEquipment.sync(fitted,f);c.ArenaEquipmentFit.sync(fitted);assert.deepEqual([...group.position.toArray(),...group.scale.toArray()],transform,id+' refit does not accumulate corrections');}
  assert.deepEqual(meshes(fitted).map(mesh=>mesh.geometry),geometry,id+' refit reuses relief');meshes(baseline).forEach((mesh,i)=>assert.deepEqual(Array.from(mesh.geometry.attributes.position.array),copies[i],'inventory geometry remains unchanged'));
 }
 f.helmetModel='knights';c.ClassEquipment.sync(fitted,f);const sibling=api.create(c.ImportedGladiator,1003,'murmillo',high);c.ClassEquipment.sync(sibling,f);const relieved=meshes(fitted).map(mesh=>mesh.geometry);assert.deepEqual(meshes(sibling).map(mesh=>mesh.geometry),relieved,'identical heads share knight relief');let released=0;relieved[0].addEventListener('dispose',()=>released++);
 f.helmetModel='roman';c.ClassEquipment.sync(fitted,f);assert.equal(released,0);c.ImportedGladiator.dispose(sibling);assert.equal(released,1,'last relief user disposes its clone');c.ImportedGladiator.dispose(fitted);c.ImportedGladiator.dispose(baseline);
});
