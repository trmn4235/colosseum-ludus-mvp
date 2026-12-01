/* Exercise the prepared Story actor directly. This does not register it in any arena roster. */
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {rigRuntime}=require('./performance-v84.cjs');
const {runMotionCases}=require('./character-motion-v213.cjs');
const root=path.resolve(__dirname,'..');

test('Story assets require explicit single-player Story context and never activate arena modes',()=>{
 const source=fs.readFileSync(path.join(root,'story-enemies-v301.js'),'utf8');
 function fixture(ready,rigVerified){
  const context={fetch(){throw Error('Registry must not fetch assets');}};
  vm.runInNewContext(source.replace(/ready:(true|false)/,'ready:'+ready).replace(/rigVerified:(true|false)/,'rigVerified:'+rigVerified),context);
  return context.StoryEnemyAssetsV301;
 }
 const api=fixture(true,true),valid={mode:'story',singlePlayer:true};
 assert.equal(api.version,301);assert.equal(api.campaignAvailable,false);
 assert.equal(api.definitions.length,1);assert.equal(api.definitions[0].key,'hoplite');
 assert.equal(api.definitions[0].encounterAssigned,false);
 assert.ok(Object.isFrozen(api)&&Object.isFrozen(api.definitions)&&Object.isFrozen(api.definitions[0]));
 assert.equal(api.get('hoplite',valid),api.definitions[0]);assert.equal(api.list(valid).length,1);
 assert.equal(api.get('missing',valid),null);
 for(const context of [undefined,null,{}, {mode:'story'}, {mode:'story',singlePlayer:false},
  ...['solo20','4x5','survival','ranked','multiplayer','pit','naval4x5'].map(mode=>({mode,singlePlayer:true})),
  ...['ranked','naval','pit'].map(flag=>({...valid,[flag]:true}))]){
  assert.equal(api.eligible(context),false);assert.equal(api.list(context).length,0);assert.equal(api.get('hoplite',context),null);
 }
 for(const [ready,rigVerified] of [[false,false],[false,true],[true,false]]){
  const gated=fixture(ready,rigVerified);assert.equal(gated.list(valid).length,0);assert.equal(gated.get('hoplite',valid),null);
 }
 const actual=require('../story-enemies-v301.js');
 assert.equal(actual.list(valid).length,actual.definitions[0].ready&&actual.definitions[0].rigVerified?1:0);
 assert.ok(!require('../arena-elite-bots-v295.js').definitions.some(d=>d.key==='hoplite'),'Story asset is absent from the ordinary arena enemy pool');
});

// Surface-area checks catch linear-skin collapse. Swing checks independently catch
// excess axial twist, which can rotate a rigid limb while preserving every triangle.
function armSurfaceRegions(T,model,mesh){
 model.root.updateMatrixWorld(true);mesh.skeleton.update();
 const rest=[],v=new T.Vector3(),indices=Array.from(mesh.geometry.index.array),regions=[];
 for(let i=0;i<mesh.geometry.attributes.position.count;i++){
  mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);model.root.worldToLocal(v);rest.push(v.clone());
 }
 const area=(points,ids)=>new T.Vector3().subVectors(points[ids[1]],points[ids[0]])
  .cross(new T.Vector3().subVectors(points[ids[2]],points[ids[0]])).length()*.5;
 const triangles=[];for(let i=0;i<indices.length;i+=3)triangles.push(indices.slice(i,i+3));
 for(const side of ['Left','Right']){
  const elbow=model.root.worldToLocal(model.bones[side+'ForeArm'].getWorldPosition(new T.Vector3()));
  const wrist=model.root.worldToLocal(model.bones[side+'Hand'].getWorldPosition(new T.Vector3()));
  const axis=wrist.clone().sub(elbow),lengthSquared=axis.lengthSq();
  const predicates={
   elbow:p=>p.distanceTo(elbow)<.14,
   forearm:p=>{const delta=p.clone().sub(elbow),t=delta.dot(axis)/lengthSquared;return t>=.15&&t<=1.1&&delta.addScaledVector(axis,-t).length()<.11;}
  };
  for(const [name,predicate]of Object.entries(predicates)){
   const faces=triangles.filter(ids=>ids.every(i=>predicate(rest[i]))).map(ids=>({ids,area:area(rest,ids)})).filter(f=>f.area>1e-9);
   assert.ok(faces.length>=20,side+' '+name+' has a meaningful surface sample');regions.push({name:side+' '+name,faces});
  }
 }
 return {regions,area};
}
function assertSwingOnly(T,model,label){
 for(const side of ['Left','Right'])for(const [part,end] of [['Arm','ForeArm'],['ForeArm','Hand']]){
  const bone=model.bones[side+part],child=model.bones[side+end],rest=model.rest.get(side+part).q;
  const parentInverse=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();
  const target=child.getWorldPosition(new T.Vector3()).sub(bone.getWorldPosition(new T.Vector3())).normalize().applyQuaternion(parentInverse);
  const restAxis=child.position.clone().normalize().applyQuaternion(rest);
  const expected=new T.Quaternion().setFromUnitVectors(restAxis,target).multiply(rest);
  const agreement=Math.abs(expected.dot(bone.quaternion));
  assert.ok(agreement>1-1e-6,label+' '+side+part+' has excess axial twist: quaternion agreement '+agreement);
 }
}

test('Hoplite skin remains finite through real combat poses, with normalized weights and bounded geometry',async()=>{
 const c=await rigRuntime('arena.html'),T=c.THREE;
 const bytes=fs.readFileSync(path.join(root,'assets/armor-v301/hoplite_story.glb'));
 const asset=await new T.GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const model=c.ImportedGladiator.create(301,'hoplomachus',asset.scene,'hoplite');
 const meshes=[];model.visual.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);});
 assert.equal(meshes.length,4,'Authored body, outfit, eyes and eyelashes remain skinned');
 assert.ok(meshes.reduce((n,o)=>n+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0)<=10000);
 for(const mesh of meshes){
  const a=mesh.geometry.attributes;assert.ok(a.skinIndex&&a.skinWeight);
  for(let i=0;i<a.position.count;i++){
   let sum=0;
   for(let k=0;k<4;k++){
    const w=a.skinWeight.getComponent(i,k),j=a.skinIndex.getComponent(i,k);sum+=w;
    assert.ok(Number.isFinite(w)&&w>=0&&w<=1,'Finite nonnegative weight');
    if(w>0)assert.ok(j>=0&&j<mesh.skeleton.bones.length,'Weight references an existing joint');
   }
   assert.ok(Math.abs(sum-1)<.002,'Skin weight sum is normalized');
  }
 }
 const body=meshes.find(m=>m.name==='Body_Body_0');assert.ok(body);
 const surface=armSurfaceRegions(T,model,body);
 // The source's raised hand was near its face: head/helmet weights must not leak onto that arm.
 const head=model.root.worldToLocal(model.bones.Head.getWorldPosition(new T.Vector3()));let headVertices=0;
 for(const mesh of meshes){mesh.skeleton.update();const attrs=mesh.geometry.attributes;
  for(let i=0;i<attrs.position.count;i++){
   const p=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld);model.root.worldToLocal(p);
   if(Math.abs(p.x-head.x)>.14||p.y<head.y-.07||Math.abs(p.z-head.z)>.17)continue;
   headVertices++;
   for(let k=0;k<4;k++)if(attrs.skinWeight.getComponent(i,k)>.001){
    const bone=mesh.skeleton.bones[attrs.skinIndex.getComponent(i,k)].name;
    assert.ok(!/(Arm|Hand|Shoulder)/.test(bone),'Head/helmet is weighted to nearby source arm: '+bone);
   }
  }
 }
 assert.ok(headVertices>60,'Head leakage test examines real head/helmet vertices');
 const f=Object.assign(new c.ArenaCombat(()=>.999).reset('normal','hoplomachus').fighters[0],{
  id:301,x:0,z:0,angle:0,hp:100,maxHp:100,weapon:'spear',offhand:null,leftGear:null,shield:true,shieldStyle:'hoplomachus',move:0,motionVersion:163
 });
 const v=new T.Vector3();let time=0;
 try{
  for(const pose of ['idle','walk','run','sword','spear','block','hurt','roll','death']){
   Object.assign(f,{hp:100,action:'idle',reaction:0,passiveEvade:0,blocking:false,move:0,timer:0,deadTime:0,
    weapon:pose==='sword'?'gladius':'spear',x:0,z:0,angle:0,absoluteBlockUntil:0,guardFlash:0});
   if(['walk','run'].includes(pose))f.move=1;
   if(['sword','spear'].includes(pose)){
    f.action='attack';f.attackWeapon=f.weapon;f.attackKind='light';f.attackRegion='chest';f.attackLeft=false;
    f.attackProfile=c.ArenaMotion.profile(f.weapon);f.duration=f.attackProfile.duration;
   }
   if(pose==='block')f.blocking=true;
   if(pose==='hurt'){f.action='hurt';f.lastRegion='chest';f.reaction=.2;}
   if(pose==='roll'){f.action='dodge';f.duration=.46;}
   if(pose==='death'){f.hp=0;f.action='down';}
   for(let n=0;n<=42;n++){
    time+=1/60;f.walk=n/8;f.timer=['sword','spear'].includes(pose)?n/42*f.duration:n/60;f.deadTime=n/60;
    f.z+=(pose==='run'?4.8:pose==='walk'?1.4:0)/60;c.ImportedGladiator.animate(f,model,time,1/60);
    if(n%7)continue;
    model.root.updateMatrixWorld(true);const box=new T.Box3(),bodyPoints=[];
    for(const mesh of meshes){
     mesh.skeleton.update();
     for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);model.root.worldToLocal(v);
      assert.ok(Number.isFinite(v.lengthSq()),pose+' has a finite skinned vertex');box.expandByPoint(v);if(mesh===body)bodyPoints.push(v.clone());
     }
    }
    assert.ok(box.getSize(new T.Vector3()).toArray().every(n=>n>=0&&n<5),pose+' geometry stays bounded');
    if(['idle','walk','run'].includes(pose)&&n>=14){
     assertSwingOnly(T,model,pose+' frame '+n);
     for(const region of surface.regions){
      const ratios=region.faces.map(f=>surface.area(bodyPoints,f.ids)/f.area).sort((a,b)=>a-b);
      const p05=ratios[Math.floor((ratios.length-1)*.05)];
      assert.ok(p05>.30,pose+' frame '+n+' '+region.name+' loses skin volume: area p05 '+p05);
     }
    }
   }
  }
 }finally{c.ImportedGladiator.dispose(model);}
 // Existing motion checks verify real palm contact, foot separation and grounding,
 // root preservation, attack entry and distance-based cadence at both frame rates.
 const create=c.ImportedGladiator.create;
 c.ImportedGladiator.create=(id,type)=>create(id,type,asset.scene,'hoplite');
 const report=runMotionCases(c,{rates:[30,60],directions:8,hands:[false]});
 assert.equal(report.scenarios,48);assert.equal(report.frames,6000);
});
