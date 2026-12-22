/* Actual model/rig checks. No browser GPU or physical-device claim. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {rigRuntime}=require('./performance-v84.cjs');
const scenes=['arena.html','savas.html','multiplayer.html','ludus.html','caravan-rig-v126.js','ranked-gladiator-runtime-v253.js'];
const ids=['kuro_helmet','kuro_chest','kuro_manica','kuro_greaves'];
async function runtime(page){
 const c=await rigRuntime(page.endsWith('.js')?'arena.html':page,page.endsWith('.js')?{rigFile:page}:{});
 vm.runInContext(fs.readFileSync('gladiator-appearance-v320.js','utf8'),c);await c.ImportedGladiator.load(()=>{});
 vm.runInContext(fs.readFileSync('equipment-catalog-v167.js','utf8'),c);return c;
}
function meshes(root){const result=[];root.traverse(o=>{if(o.isMesh)result.push(o);});return result;}
for(const page of scenes)test(page+': Kuro four-slot visuals load once, stay attached and swap independently',async()=>{
 const c=await runtime(page),T=c.THREE,requests=[],load=c.ArenaAssetLoad;
 c.ArenaAssetLoad=async url=>{requests.push(url);return load(url);};
 const m=c.GladiatorAppearance.create(c.ImportedGladiator,321,'murmillo',{}),other=c.GladiatorAppearance.create(c.ImportedGladiator,322,'murmillo',{});
 const f=new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0];
 Object.assign(f,{x:0,z:0,angle:0,helmet:true,helmetModel:ids[0],chest:true,chestModel:ids[1],shoulders:true,shoulderModel:ids[2],greaves:true,greaveModel:ids[3],shield:false,leftGear:null,offhand:null});
 assert.equal(requests.length,0);
 c.ImportedGladiator.animate(f,m,0,1/60);
 assert.equal(meshes(m.gear.Leftgreave.group).length,0,'unloaded distinct model must not display a legacy greave');
 const drops=ids.map((id,i)=>({id:i+1,kind:['helmet','chest','shoulders','greaves'][i],itemEntry:{item:{model:id}},x:i,z:0})),batch=new c.ArenaRuntime.DropBatch(T,new T.Scene());
 batch.update(drops,d=>c.ClassEquipment.item(d),true);assert.equal(batch.pending.length,4,'early dropped models remain pending while files load');
 await Promise.all([c.ArenaEquipmentFit.officer.load(ids[1]),...ids.filter(x=>x!==ids[1]).map(x=>c.LudusEquipmentCatalog.load(T,x))]);
 c.ImportedGladiator.animate(f,m,.1,1/60);c.ImportedGladiator.animate(f,other,.1,1/60);
 batch.update(drops,d=>c.ClassEquipment.item(d),true);assert.equal(batch.pending.length,0);assert.ok(batch.meshes.length>0,'same drop IDs gain actual geometry after delayed loading');batch.clear();
 for(const id of ids)assert.equal(requests.filter(x=>x.endsWith(id+'.glb')).length,1,id+' loads once');
 assert.equal(c.LudusHelmets.model(ids[0]),ids[0]);assert.equal(c.LudusArmour.model('chest',ids[1]),ids[1]);
 assert.equal(m.gear.helmet.group.userData.catalogId,ids[0]);assert.equal(m.gear.chest.group.userData.armourModel,ids[1]);
 assert.deepEqual(Array.from(m.gear.chest.group.position.toArray()),[0,0,0],'authored chest pivot preserved');
 assert.ok(meshes(m.gear.chest.group).every(o=>o.isSkinnedMesh),'cuirass shares the actual actor skeleton');
 const a=meshes(m.gear.chest.group),b=meshes(other.gear.chest.group);
 a.forEach((mesh,i)=>{assert.equal(mesh.geometry,b[i].geometry);assert.notEqual(mesh.skeleton,b[i].skeleton);});
 const template=c.LudusEquipmentCatalog.get(ids[3]),one=template.getObjectByName('greave');
 assert.ok(one);assert.ok(template.getObjectByName('greave_pair'));
 for(const side of ['Left','Right']){
  const worn=meshes(m.gear[side+'greave'].group),source=meshes(one);
  assert.equal(worn.length,source.length,'one guard mounted per shin');worn.forEach((mesh,i)=>assert.equal(mesh.geometry,source[i].geometry));
  assert.equal(m.gear[side+'greave'].anchor.parent,m.bones[side+'Leg']);
 }
 assert.equal(m.gear.armUpper.anchor.parent,m.bones.RightArm);assert.equal(m.gear.armFore.anchor.parent,m.bones.RightForeArm);
 for(const k of ['kuroUpperL','kuroForeL','kuroThighL','kuroThighR','LeftTabi322','RightTabi322'])assert.ok(m.gear[k].group.visible&&meshes(m.gear[k].group).length>0,k);
 assert.ok(m.equipmentFit164.underlayer?.length);
 const originalSkin=m.equipmentFit164.underlayer.find(([o])=>o===m.equipmentFit164.body)[1];
 const wrap=m.visual.getObjectByName('GladiatorWrap');assert.equal(wrap.visible,false);
 const matrices=new Map();
 for(const pose of ['idle','walk','run','attack','guard','roll','fall'])for(let i=0;i<5;i++){
  Object.assign(f,{hp:100,action:'idle',move:0,blocking:false,timer:i/10,deadTime:0,walk:i/5});
  if(pose==='walk'||pose==='run'){f.move=pose==='walk'?.55:1;f.z+=(pose==='walk'?1.6:4)/60;}
  if(pose==='attack')Object.assign(f,{action:'attack',attackWeapon:'gladius',attackProfile:c.ArenaMotion.profile('gladius'),attackKind:'light',attackRegion:'chest',attackLeft:false,duration:.65});
  if(pose==='guard')f.blocking=true;
  if(pose==='roll')Object.assign(f,{action:'dodge',evadeKind:'roll',duration:.65});
  if(pose==='fall')Object.assign(f,{action:'down',hp:0,deadTime:i/10});
  c.ImportedGladiator.animate(f,m,i/10,1/60);m.root.updateMatrixWorld(true);
  for(const [slot,bone]of [['helmet','Head'],['armUpper','RightArm'],['armFore','RightForeArm'],['kuroUpperL','LeftArm'],['kuroForeL','LeftForeArm'],['kuroThighL','LeftUpLeg'],['kuroThighR','RightUpLeg'],['LeftTabi322','LeftFoot'],['RightTabi322','RightFoot'],['Leftgreave','LeftLeg'],['Rightgreave','RightLeg']]){
   const matrix=new T.Matrix4().copy(m.bones[bone].matrixWorld).invert().multiply(m.gear[slot].group.matrixWorld).elements;
   if(!matrices.has(slot))matrices.set(slot,matrix.slice());
   assert.ok(matrix.every((v,j)=>Number.isFinite(v)&&Math.abs(v-matrices.get(slot)[j])<1e-5),pose+' '+slot+' does not slide');
  }
  for(const mesh of a)for(let j=0;j<mesh.geometry.attributes.position.count;j+=37){const p=mesh.getVertexPosition(j,new T.Vector3()).applyMatrix4(mesh.matrixWorld),spine=m.bones.Spine2.getWorldPosition(new T.Vector3());assert.ok(p.distanceTo(spine)<.9,'chest stays near torso during '+pose);}
 }
 const chest=m.gear.chest.group,helmet=m.gear.helmet.group;
 Object.assign(f,{hp:100,action:'idle',greaveModel:'legs',move:0});c.ImportedGladiator.animate(f,m,1,1/60);
 assert.equal(m.gear.chest.group,chest);assert.equal(m.gear.helmet.group,helmet);assert.notEqual(meshes(m.gear.Leftgreave.group)[0].geometry,meshes(one)[0].geometry,'changing legs model without changing enabled flag refreshes actual mesh');
 f.greaveModel=ids[3];c.ImportedGladiator.animate(f,m,1.1,1/60);assert.equal(meshes(m.gear.Leftgreave.group)[0].geometry,meshes(one)[0].geometry);
 assert.equal(c.ClassEquipment.item({kind:'greaves',itemEntry:{item:{model:ids[3]}}}),template,'drop uses actual pair template');
 for(const [flag,slot]of [['helmet','helmet'],['chest','chest'],['shoulders','armFore'],['greaves','Leftgreave']]){f[flag]=false;c.ImportedGladiator.animate(f,m,2,1/60);assert.equal(m.gear[slot].group.visible,false);assert.equal(m.equipmentFit164.body.material,originalSkin);assert.equal(wrap.visible,true);
 if(flag==='shoulders')assert.equal(m.gear.kuroUpperL.group.visible,false);
 if(flag==='greaves')assert.equal(m.gear.kuroThighL.group.visible,false);
 f[flag]=true;}
 c.ImportedGladiator.animate(f,m,3,1/60);const rev=m.gearRevisionV84;for(let i=0;i<5;i++)c.ImportedGladiator.animate(f,m,4+i/60,1/60);assert.equal(m.gearRevisionV84,rev,'stationary loadout does not rebuild');
 c.ImportedGladiator.dispose(m);c.ImportedGladiator.dispose(other);
});
test('Kuro neutral fits follow body dimensions with separate shell and shoulder-strap weights',async()=>{
 const c=await runtime('arena.html'),T=c.THREE;await Promise.all(ids.map(id=>c.LudusEquipmentCatalog.load(T,id)));await c.ArenaEquipmentFit.officer.load(ids[1]);
 const variants=[{}, {height:170,weight:0,muscle:0,jaw:-1,nose:-1,cheek:-1}, {weight:.65,muscle:.9}, {weight:.85,muscle:.55}, {height:186,weight:1,muscle:1,jaw:1,nose:1,cheek:1}],fits=[];
 for(const appearance of variants){
  const m=c.GladiatorAppearance.create(c.ImportedGladiator,321,'murmillo',appearance),f=new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0];
  Object.assign(f,{helmet:true,helmetModel:ids[0],chest:true,chestModel:ids[1],shoulders:true,shoulderModel:ids[2],greaves:true,greaveModel:ids[3],shield:false});c.ClassEquipment.sync(m,f);m.root.updateMatrixWorld(true);
  const fit=m.equipmentFit164.kuroChestScale322;fits.push(fit);assert.equal(fit.height,(appearance.height||178)/178);assert.ok(fit.radial>=1&&fit.radial<1.5);
  const upper=m.gear.armUpper.group,body=m.equipmentFit164.body,attr=body.geometry.attributes,inverse=upper.matrixWorld.clone().invert(),methods=['getX','getY','getZ','getW'];body.skeleton.update();
  for(let i=0;i<attr.position.count;i++){
   let weight=0;for(let k=0;k<4;k++)if(body.skeleton.bones[attr.skinIndex[methods[k]](i)].name.includes('RightArm'))weight+=attr.skinWeight[methods[k]](i);
   if(weight<.5)continue;const p=body.getVertexPosition(i,new T.Vector3()).applyMatrix4(body.matrixWorld).applyMatrix4(inverse);
   if(Math.abs(p.y)>.115||Math.abs(Math.atan2(p.x,p.z))>2.3)continue;
   const t=(p.y+.125)/.25,r=.078+.015*t+.003*Math.sin(Math.PI*t);assert.ok(Math.hypot((p.x-.007*t)/(r-.001),(p.z-.020*t)/(.92*r-.001))<=.976,'upper skin clears actual tapered inner wall');
  }
  assert.ok(meshes(m.gear.chest.group).some(mesh=>mesh.userData.kuroBridge322),'separate leather strap node uses its own fitting branch');
  for(const mesh of meshes(m.gear.chest.group)){
   const a=mesh.geometry.attributes;for(let i=0;i<a.position.count;i++)for(let k=0;k<4;k++)if(a.skinWeight[methods[k]](i)>1e-6)assert.ok(!(mesh.userData.kuroBridge322?/(Left|Right)(ForeArm|Hand)|Neck/:/(Left|Right)(Shoulder|Arm|ForeArm|Hand)|Neck/).test(mesh.skeleton.bones[a.skinIndex[methods[k]](i)].name),'shell follows torso; leather straps exclude forearm, hand and neck weights');
  }
  const radial=m.kuroUpperScale322;Object.assign(f,{x:0,z:0,angle:0,blocking:true});c.ImportedGladiator.animate(f,m,.5,1/60);assert.equal(m.kuroUpperScale322,radial,'guard cannot resample a bent pose');assert.equal(m.equipmentFit164.kuroChestScale322,fit);
  c.ImportedGladiator.dispose(m);
 }
 assert.ok(fits[0].radial>=1.09&&fits[0].radial<1.1,'default keeps smooth cloth clearance');assert.ok(fits[2].radial>1.07);assert.ok(fits[3].radial>=1.24);assert.ok(fits[4].radial>=1.32);
});
function combatRuntime(page){
 const source=fs.readFileSync(page,'utf8'),c=vm.createContext({console});
 if(page==='caravan-core-v126.js'){vm.runInContext(source,c);return c;}
 const start=source.indexOf('var ArenaClasses='),marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",ending="})(typeof window!=='undefined'?window:globalThis);",end=source.indexOf(ending,source.indexOf(marker,start))+ending.length;
 vm.runInContext(source.slice(start,end),c);
 const load=source.indexOf('var LudusLoadout='),finish=source.includes('P.damageProjectileV10=')?source.indexOf('})();',source.indexOf('P.damageProjectileV10=',load))+5:source.length;
 vm.runInContext(source.slice(load,finish).replace(/<\/script>[\s\S]*?<script[^>]*>/g,''),c);return c;
}
const slots=[['helmet','helmetModel','kuro_helmet','helmet'],['chest','chestModel','kuro_chest','chest'],['shoulders','shoulderModel','kuro_manica','gloves'],['greaves','greaveModel','kuro_greaves','legs']];
for(const page of ['arena.html','savas.html','multiplayer.html','ranked-gladiator-runtime-v253.js','caravan-core-v126.js'])test(page+': loadout, death, drop and pickup preserve four identities and item tokens',()=>{
 const c=combatRuntime(page),combat=new c.ArenaCombat(()=>.999).reset('normal','murmillo'),f=combat.fighters[0],attacker=combat.fighters[5];combat.allowDrops=true;
 // Practice drops have no server inventory token. The appearance metadata is still required.
 for(const [slot,key,id]of slots){
  Object.assign(f,{hp:100,action:'idle',stunUntil:0,x:0,z:0,[slot]:true,[key]:id});const drop=combat.dropEquipment(f,slot);assert.equal(drop[key],id);f[key]=undefined;assert.equal(combat.pickup(0,drop.id),true);assert.equal(f[key],id);
 }
 // Equipped server items must retain their individual token while the wearer loses the item.
 f.gearBase={class:'murmillo',overall:50,level:1};f.equipment={};
 for(const [slot,,id,kind]of slots)f.equipment[slot]={token:'token-'+id,item:{kind,model:id,stat_version:10,natural_rule_version:2,natural_stats:c.LudusItemSystem?.baseStats(kind)||{},enhancement:0,natural_percentages:{},emeralds:[],rubies:[]}};
 c.LudusLoadout.refresh(f,true);for(const [slot,key,id]of slots){assert.equal(f[key],id);assert.equal(f[slot],true);}
 for(const [slot,key,id]of slots){
  Object.assign(f,{action:'idle',stunUntil:0,x:0,z:0});const token=f.equipment[slot],drop=combat.dropEquipment(f,slot);assert.equal(drop.itemEntry,token);assert.equal(f[slot],false);assert.equal(f.equipment[slot],undefined);assert.equal(combat.pickup(0,drop.id),true);assert.equal(f.equipment[slot],token);assert.equal(f[key],id);
 }
 Object.assign(f,{hp:1,shield:false,blocking:false});for(const [slot]of slots)f.wear[slot]=1000000;combat.damage(attacker,f,100000,'chest',false);assert.equal(f.hp,0);
 for(const [slot,key,id]of slots){assert.equal(f.corpseEquipment[key],id);assert.equal(f.corpseEquipment[slot],true);assert.equal(f[slot],false);const drop=combat.drops.find(d=>d.kind===slot&&d.itemEntry?.token==='token-'+id);assert.ok(drop,id+' actual death drop');assert.equal(drop[key],id);}
});
