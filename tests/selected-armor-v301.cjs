const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {rigRuntime}=require('./performance-v84.cjs');
const visuals=require('../item-visuals-v199.js'),production=require('../ludus-production-v119.js');
const specs=[['roman_chest','roman-chest','chest','chest-plate',496],['manica_support','manica-support','gloves','manica-leather',992]];

test('selected armor keeps exact inventory identity and existing enhancement, sapphire and four-emerald rules',()=>{
 const c=vm.createContext({});vm.runInContext(fs.readFileSync('clan-equipment-v35.js','utf8'),c);const system=c.LudusItemSystem;
 for(const [model,sku,kind,equivalent]of specs){
  const base=system.baseStats(kind),key=system.statsFor(kind)[0].key;
  const item=JSON.parse(JSON.stringify({id:'owned-'+model,kind,model,sku:'stale-sku',stat_version:10,enhancement:7,natural_stats:base,natural_percentages:{[key]:100},emeralds:[1,2,3,4].map(id=>({id,value:80}))}));
  const before=JSON.stringify(item),record=visuals.entry(item),recipe=production.recipes.find(r=>r.sku===sku);
  assert.equal(record.sku,sku);assert.equal(record.model,model);assert.equal(production.skuForItem(item),sku);
  assert.equal(recipe.kind,kind);assert.equal(recipe.model,model);assert.equal(recipe.output_quantity,1);
  assert.deepEqual(recipe.ingredients,production.recipes.find(r=>r.sku===equivalent).ingredients);
  assert.equal(system.validateItem(item),true);assert.equal(system.canSocket(item,5),false);
  assert.ok(Math.abs(system.naturalValues(item)[key].effective-base[key]*1.7*2)<1e-8);
  assert.equal(system.enhancementChance(item),system.enhancementChance({...item,model:equivalent}));
  assert.throws(()=>system.validateItem({...item,emeralds:[...item.emeralds,{id:5,value:80}]}),/dört/);
  assert.throws(()=>system.validateItem({...item,emeralds:[{id:1,value:80},{id:1,value:80}]}),/farklı/);
  assert.ok(visuals.artwork(item).includes(record.icon));assert.ok(visuals.artwork(item).includes('+7'));
  assert.equal(JSON.stringify(item),before,'rendering and validation preserve stored socket data');
  assert.ok(fs.statSync(record.icon).size<35000,'real rendered inventory icon fits existing transfer budget');
 }
});

const scenes=[['arena.html'],['savas.html'],['multiplayer.html'],['ludus.html'],['arena.html','caravan-rig-v126.js'],['arena.html','ranked-gladiator-runtime-v253.js']];
for(const [page,rigFile]of scenes)test((rigFile||page)+': selected chest and forearm load lazily, share buffers and stay attached across actions',async()=>{
 const c=await rigRuntime(page,rigFile?{rigFile}:{}),T=c.THREE,requests=[],fallbackRequests=[];
 c.fetch=async url=>{requests.push(url);fallbackRequests.push(url);return new Response(fs.readFileSync(url));};
 vm.runInContext(fs.readFileSync('equipment-catalog-v167.js','utf8'),c);
 const assetLoad=c.ArenaAssetLoad;c.ArenaAssetLoad=async url=>{requests.push(url);return assetLoad(url);};
 const models=[c.ImportedGladiator.create(301,'murmillo'),c.ImportedGladiator.create(302,'murmillo')];
 const fighters=models.map(()=>Object.assign(new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0],{x:0,z:0,angle:0,hp:100,chest:true,chestModel:'roman_chest',shoulders:true,shoulderModel:'manica_support',shield:false,weapon:'gladius',motionVersion:163}));
 assert.equal(requests.length,0);
 models.forEach((m,i)=>c.ImportedGladiator.animate(fighters[i],m,0,1/60));
 await Promise.all([c.ArenaEquipmentFit.officer.load('roman_chest'),c.LudusEquipmentCatalog.load(T,'manica_support')]);
 models.forEach((m,i)=>c.ImportedGladiator.animate(fighters[i],m,.1,1/60));
 assert.equal(requests.filter(u=>u.endsWith('roman_chest.glb')).length,1);assert.equal(requests.filter(u=>u.endsWith('manica_support.glb')).length,1);
 assert.equal(fallbackRequests.length,0,'GLB equipment uses the shared asset/CDN loader when available');
 const meshes=m=>{const a=[];m.gear.chest.group.traverse(o=>{if(o.isMesh)a.push(o);});return a;};
 const chest=meshes(models[0]),second=meshes(models[1]);assert.ok(chest.length);assert.equal(chest.reduce((n,o)=>n+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0),496);
 const rigid=c.ArenaEquipmentFit.officer.peek('roman_chest'),rigidSize=new T.Box3().setFromObject(rigid).getSize(new T.Vector3());assert.ok(Math.abs(rigidSize.x-.62)<1e-5,'worn fitting leaves the original item preview width intact');
 chest.forEach((o,i)=>{assert.equal(o.geometry,second[i].geometry);assert.notEqual(o.skeleton,second[i].skeleton);assert.equal(o.skeleton,models[0].equipmentFit164.body.skeleton);});
 if(page==='arena.html'&&!rigFile){
  // Regression for a curved breastplate cutting through the sternum: inspect
  // vertices and triangle centres on the actual posed front torso surface.
  const body=models[0].equipmentFit164.body,positions=new Float32Array(body.geometry.attributes.position.count*3),p=new T.Vector3();models[0].root.updateMatrixWorld(true);
  for(let i=0;i<body.geometry.attributes.position.count;i++){body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld);p.toArray(positions,i*3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setIndex(body.geometry.index);const shell=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));shell.updateMatrixWorld(true);
  const ray=new T.Raycaster(),direction=new T.Vector3(0,0,-1),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();let checked=0;
  function outside(point){if(Math.abs(point.x)>.17||point.y<1.2||point.y>1.58)return;ray.set(new T.Vector3(point.x,point.y,1),direction);const hit=ray.intersectObject(shell,false)[0];if(hit){checked++;assert.ok(point.z-hit.point.z>.001,'front plate must clear the torso at '+point.toArray().join(','));}}
  for(const mesh of chest){const ix=mesh.geometry.index;for(let i=0;i<mesh.geometry.attributes.position.count;i++){mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);outside(p);}for(let i=0;i<ix.count;i+=3){mesh.getVertexPosition(ix.getX(i),a).applyMatrix4(mesh.matrixWorld);mesh.getVertexPosition(ix.getX(i+1),b).applyMatrix4(mesh.matrixWorld);mesh.getVertexPosition(ix.getX(i+2),d).applyMatrix4(mesh.matrixWorld);outside(p.copy(a).add(b).add(d).multiplyScalar(1/3));}}
  assert.ok(checked>20,'enough front plate samples to detect sternum penetration');g.dispose();shell.material.dispose();
 }
 const template=c.LudusEquipmentCatalog.get('manica_support'),fore=template.getObjectByName('fore');assert.ok(fore);assert.equal(template.getObjectByName('upper'),undefined);assert.equal(template.getObjectByName('cap'),undefined);
 assert.equal(c.LudusEquipmentCatalog.entry('manica_support').triangles,992);
 for(const m of models){assert.equal(m.gear.armFore.group.children[0].geometry,fore.geometry);assert.equal(m.gear.armFore.anchor.parent,m.bones.RightForeArm);assert.equal(m.gear.armUpper.group.visible,false);assert.equal(m.gear.shoulder.group.children.length,0);}
 const m=models[0],f=fighters[0],point=new T.Vector3(),spine=new T.Vector3();let stable;
 for(const pose of ['idle','walk','run','attack','guard','duck','jump','roll','fall']){
  Object.assign(f,{action:'idle',move:0,blocking:false,deadTime:0,hp:100,walk:0,timer:0});
  if(pose==='walk'||pose==='run'){f.move=pose==='walk'?.55:1;f.walk=1.2;}
  if(pose==='attack')Object.assign(f,{action:'attack',attackWeapon:'gladius',attackProfile:c.ArenaMotion.profile('gladius'),attackKind:'light',attackRegion:'chest',attackLeft:false,duration:.65});
  if(pose==='guard')f.blocking=true;
  if(['duck','jump','roll'].includes(pose))Object.assign(f,{action:pose==='roll'?'dodge':'evade',evadeKind:pose,duration:.65});
  if(pose==='fall')Object.assign(f,{action:'down',hp:0});
  for(let n=0;n<=12;n++){
   f.walk+=.07;f.timer=n/20;f.deadTime=n/20;c.ImportedGladiator.animate(f,m,n/30,1/30);m.root.updateMatrixWorld(true);
   const local=new T.Matrix4().copy(m.bones.RightForeArm.matrixWorld).invert().multiply(m.gear.armFore.group.matrixWorld).elements;if(!stable)stable=local.slice();assert.ok(local.every((v,i)=>Number.isFinite(v)&&Math.abs(v-stable[i])<1e-6),pose+' forearm does not slide');
   m.bones.Spine2.getWorldPosition(spine);for(const mesh of chest)for(let i=0;i<mesh.geometry.attributes.position.count;i+=17){mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld);assert.ok(point.distanceTo(spine)<.8,pose+' chest remains on torso');}
  }
 }
 Object.assign(f,{hp:100,action:'idle',chest:false,shoulders:false});c.ImportedGladiator.animate(f,m,1,1/60);assert.equal(m.gear.chest.group.visible,false);assert.equal(m.gear.armFore.group.visible,false);
 assert.equal(c.ClassEquipment.item({kind:'chest',itemEntry:{item:{kind:'chest',model:'roman_chest'}}}).userData.armourModel,'roman_chest');
 models.forEach(m=>c.ImportedGladiator.dispose(m));
});

test('the selected forearm falls back to its normalized local GLB path without the asset helper',async()=>{
 const c=await rigRuntime(),requests=[];c.ArenaAssetLoad=undefined;c.fetch=async url=>{requests.push(url);return new Response(fs.readFileSync(url));};vm.runInContext(fs.readFileSync('equipment-catalog-v167.js','utf8'),c);
 const group=await c.LudusEquipmentCatalog.load(c.THREE,'manica_support');assert.ok(group.getObjectByName('fore'));assert.deepEqual(requests,['assets/armor-v301/manica_support.glb']);
});
