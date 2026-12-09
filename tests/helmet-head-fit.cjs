/* Geometry-only regression: custom heads must not borrow another actor's fit or an animation pose. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const pages=['arena.html','savas.html','multiplayer.html','ludus.html','caravan-rig-v126.js','ranked-gladiator-runtime-v253.js'];
function runtime(page){
 const c=vm.createContext({console:{warn(){}}});vm.runInContext(fs.readFileSync('owner-three-r160.js','utf8'),c);
 const text=fs.readFileSync(page,'utf8'),start=text.indexOf('var LudusHelmets='),end=text.indexOf('\n})();',start)+6;
 assert.ok(start>=0&&end>start);vm.runInContext(text.slice(start,end),c);return c;
}
function actor(T,size=[.2,.27,.225]){
 const root=new T.Group(),visual=new T.Group(),hips=new T.Bone(),head=new T.Bone();hips.name='Hips';head.name='Head';head.position.y=1.5;hips.add(head);visual.add(hips);root.add(visual);
 const skeleton=new T.Skeleton([hips,head]);
 function skin(name,dimensions){const geometry=new T.BoxGeometry(...dimensions).translate(0,1.6,0),count=geometry.attributes.position.count;
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(Array.from({length:count*4},(_,i)=>i%4===0?1:0),4));geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(Array.from({length:count*4},(_,i)=>i%4===0?1:0),4));
  const mesh=new T.SkinnedMesh(geometry,new T.MeshBasicMaterial());mesh.name=name;visual.add(mesh);root.updateMatrixWorld(true);mesh.bind(skeleton);return mesh;
 }
 const body=skin('Body_Skin',size);root.updateMatrixWorld(true);return {root,visual,bones:{Head:head,Hips:hips},body,skin};
}
function fitted(c,m){const slot={group:new c.THREE.Group()};c.LudusHelmets.fit(slot,m);return slot.group.userData.headFit;}
function close(actual,expected,label){assert.equal(actual.length,expected.length);actual.forEach((n,i)=>assert.ok(Math.abs(n-expected[i])<2e-6,`${label}[${i}] ${n} != ${expected[i]}`));}
for(const page of pages){
 test(page+': two heads keep independent dimensions; hair, beard, eyes and equipment do not inflate fit',()=>{
  const c=runtime(page),T=c.THREE,a=actor(T),b=actor(T,[.28,.30,.25]);
  // Older Three.js hosts expose getX/Y/Z/W but not getComponent.
  for(const m of [a,b])for(const key of ['skinIndex','skinWeight'])m.body.geometry.attributes[key].getComponent=undefined;
  const baseline=fitted(c,a);
  close(baseline.headSize,[.2,.27,.225],'baseline dimensions');close(baseline.offset,[0,.1,0],'baseline offset');
  for(const name of ['Hair_long','Beard_full','Brow_thick','OwnerEyes','eyelashes','teeth','helmet_geo'])b.skin(name,[4,5,6]);
  const excluded=b.skin('customAccessory',[8,9,10]);excluded.userData.helmetFitBody=false;
  const equipment=b.skin('unknownGear',[9,10,11]);equipment.userData.replaceGear=true;
  const next=fitted(c,b);close(next.headSize,[.28,.30,.25],'second head dimensions');assert.notEqual(next,baseline);close(fitted(c,a).headSize,[.2,.27,.225],'first head unchanged');
 });
 test(page+': repeating or changing the head fit preserves Roman shell clearance exactly once',()=>{
  const c=runtime(page),T=c.THREE,m=actor(T),slot={group:new T.Group()};vm.runInContext(fs.readFileSync('arena-equipment-fit-v164.js','utf8'),c);
  m.gear={helmet:slot};m.helmetStyle='roman';c.LudusHelmets.fit(slot,m);c.ArenaEquipmentFit.sync(m);
  const before={scale:slot.group.scale.toArray(),position:slot.group.position.toArray()};assert.equal(slot.group.userData.romanFit259,true);
  c.LudusHelmets.fit(slot,m);assert.equal(slot.group.userData.romanFit259,undefined,'refit resets the shell correction lifecycle');c.ArenaEquipmentFit.sync(m);
  close(slot.group.scale.toArray(),before.scale,'repeat fit shell scale');close(slot.group.position.toArray(),before.position,'repeat fit shell position');
  const p=m.body.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*1.3);p.needsUpdate=true;
  c.LudusHelmets.fit(slot,m);c.ArenaEquipmentFit.sync(m);close(slot.group.scale.toArray(),[before.scale[0]*1.3,before.scale[1],before.scale[2]],'wider head shell scale');
  const once=slot.group.scale.toArray();c.ArenaEquipmentFit.sync(m);close(slot.group.scale.toArray(),once,'repeated sync cannot compound clearance');
 });
 test(page+': morph and geometry edits refit from neutral skin transforms even during head/root motion',()=>{
  const c=runtime(page),T=c.THREE,m=actor(T),geometry=m.body.geometry,position=geometry.attributes.position;
  const deltas=[];for(let i=0;i<position.count;i++)deltas.push(position.getX(i)*.2,(position.getY(i)-1.6)*.25+.02,position.getZ(i)*.1);
  geometry.morphAttributes.position=[new T.Float32BufferAttribute(deltas,3)];geometry.morphTargetsRelative=true;m.body.updateMorphTargets();
  const original=fitted(c,m);m.bones.Head.rotation.set(.65,-.8,.3);m.root.position.set(7,3,-4);m.root.rotation.y=1.3;m.root.scale.setScalar(1.4);m.root.updateMatrixWorld(true);
  assert.equal(fitted(c,m),original,'motion alone reuses the actor fit');
  m.body.morphTargetInfluences[0]=1;const morphed=fitted(c,m);close(morphed.headSize,[.24,.3375,.2475],'morphed neutral dimensions');close(morphed.offset,[0,.12,0],'morphed neutral offset');
  for(let i=0;i<position.count;i++)position.setX(i,position.getX(i)*1.1);position.needsUpdate=true;
  const edited=fitted(c,m);close(edited.headSize,[.26,.3375,.2475],'edited geometry dimensions');assert.notEqual(edited,morphed);
  const replacement=geometry.clone();m.body.geometry=replacement;m.body.morphTargetInfluences[0]=0;
  close(fitted(c,m).headSize,[.22,.27,.225],'replacement geometry dimensions');
  const beforePosition=replacement.attributes.position,newPosition=new T.Float32BufferAttribute(beforePosition.array.slice(),3);
  for(let i=0;i<newPosition.count;i++)newPosition.setX(i,newPosition.getX(i)*1.5);
  assert.equal(beforePosition.version,0);assert.equal(newPosition.version,0);replacement.setAttribute('position',newPosition);
  close(fitted(c,m).headSize,[.33,.27,.225],'same-geometry replacement position attribute');
  m.body.morphTargetInfluences[0]=1;const beforeMorph=fitted(c,m),oldMorph=replacement.morphAttributes.position[0],newMorph=new T.Float32BufferAttribute(oldMorph.array.slice(),3);
  for(let i=0;i<newMorph.count;i++)newMorph.setX(i,newMorph.getX(i)*2);
  assert.equal(oldMorph.version,0);assert.equal(newMorph.version,0);replacement.morphAttributes.position[0]=newMorph;
  const afterMorph=fitted(c,m);assert.notEqual(afterMorph,beforeMorph);close(afterMorph.headSize,[.41,.3375,.2475],'same-geometry replacement morph attribute');
 });
}
test('shipped gladiator keeps its calibrated neutral head size and offset',async()=>{
 const {rigRuntime}=require('./performance-v84.cjs'),c=await rigRuntime('arena.html',{skipEquipment:true}),m=c.ImportedGladiator.create(1,'murmillo');
 close(m.helmetFit.headSize,[.19787649840907073,.27027289652327124,.22554744675637312],'legacy head dimensions');
 close(m.helmetFit.offset,[-.010851628713000112,.10879552779662438,.04214525027783877],'legacy head offset');
 close(m.helmetFit.scale,[1,1,1],'legacy calibration');c.ImportedGladiator.dispose(m);
});
for(const page of pages)test(page+': appearance refit reaches the worn helmet through normal animation sync, then returns to the fast path',async()=>{
 const {rigRuntime}=require('./performance-v84.cjs');
 const c=await rigRuntime(page.endsWith('.js')?'arena.html':page,page.endsWith('.js')?{rigFile:page}:{}),T=c.THREE;
 const m=c.ImportedGladiator.create(320,'murmillo'),f=new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0];
 Object.assign(f,{x:0,z:0,angle:0,helmet:true,helmetModel:'roman',weapon:null,shield:false,shoulders:false,chest:false,greaves:false,offhand:null,leftGear:null});
 c.ImportedGladiator.animate(f,m,0,1/60);
 const worn=m.gear.helmet.group,originalFit=m.helmetFit,originalScale=worn.scale.toArray(),originalPosition=worn.position.toArray(),originalRevision=m.gearRevisionV84;
 let body;m.visual.traverse(o=>{if(o.isSkinnedMesh&&o.visible&&!o.userData.replaceGear)body=o;});assert.ok(body,'the shipped weighted body is present');
 const geometry=body.geometry.clone(),position=geometry.attributes.position,deltas=new Float32Array(position.count*3);
 for(let i=0;i<position.count;i++)deltas[i*3]=position.getX(i)*.25;
 geometry.morphAttributes.position=[new T.Float32BufferAttribute(deltas,3)];geometry.morphTargetsRelative=true;body.geometry=geometry;body.updateMorphTargets();body.morphTargetInfluences[0]=1;
 let fits=0;const fit=c.LudusHelmets.fit;c.LudusHelmets.fit=(...args)=>{fits++;return fit(...args);};
 c.LudusHelmets.requestRefit(m);f.angle=.7;c.ImportedGladiator.animate(f,m,1/60,1/60);
 assert.equal(m.gear.helmet.group,worn,'appearance edits retain the worn model and shared helmet geometry');
 assert.notEqual(m.helmetFit,originalFit);assert.ok(m.helmetFit.headSize[0]>originalFit.headSize[0]*1.2,'the changed real body morph reaches the head measurement');
 assert.equal(fits,1);assert.equal(m.gearRevisionV84,originalRevision+1,'the explicit request invalidates equipment sync once');
 close(worn.scale.toArray(),m.helmetFit.scale.map((v,i)=>v*[1.15,1.03,1.08][i]),'Roman clearance applies once after refit');
 close(worn.position.toArray(),m.helmetFit.offset.map((v,i)=>v+[0,.016,.004][i]*m.helmetFit.scale[i]),'Roman offset follows the resized head');
 const resizedScale=worn.scale.toArray(),resizedPosition=worn.position.toArray();
 for(let i=0;i<12;i++){f.walk=i/12;c.ImportedGladiator.animate(f,m,(i+2)/60,1/60);}
 assert.equal(fits,1,'steady frames do not traverse/refit the head');assert.equal(m.gearRevisionV84,originalRevision+1,'steady frames retain equipment fast path');
 close(worn.scale.toArray(),resizedScale,'steady Roman scale');close(worn.position.toArray(),resizedPosition,'steady Roman offset');
 body.morphTargetInfluences[0]=0;c.LudusHelmets.requestRefit(m);c.ImportedGladiator.animate(f,m,1,1/60);
 assert.equal(fits,2);assert.equal(m.gear.helmet.group,worn);close(worn.scale.toArray(),originalScale,'reverting appearance restores original Roman scale');close(worn.position.toArray(),originalPosition,'reverting appearance restores original Roman offset');
 c.ImportedGladiator.dispose(m);geometry.dispose();
});
