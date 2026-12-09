/* Cosmetic Male Muscle appearance. No account, combat-state or collider writes. */
var GladiatorAppearance = (() => {
 'use strict';
 const modelUrl='gladiator-male-muscle-v320.glb';
 const choices={
  hair:[['short','Kısa'],['crop','Kısa kesim'],['curls','Kıvırcık'],['long','Uzun'],['swept','Geri taranmış'],['parted','Yandan ayrık'],['bob','Küt kesim'],['waves','Dalgalı'],['ponytail','At kuyruğu'],['braid','Örgülü'],['bald','Kel']],
  beard:[['clean','Sakalsız'],['full','Dolgun sakal'],['goatee','Keçi sakalı'],['moustache','Bıyık'],['scruffy','Dağınık sakal'],['handlebar','Burma bıyık']],
  brows:[['natural','Doğal'],['fine','İnce'],['thick','Kalın'],['arched','Kavisli'],['straight','Düz'],['wide','Geniş'],['angled','Köşeli']],
  bodyType:[['slim','İnce'],['athletic','Atletik'],['broad','Geniş'],['stocky','İri'],['custom','Özel']]
 };
 const colors=[['#211b18','Siyah'],['#34251e','Koyu kahve'],['#74513b','Kahve'],['#b99a65','Kumral'],['#d6c59b','Sarı'],['#9e5636','Kızıl'],['#a8a3a0','Gri'],['#ded9d0','Beyaz']];
 const presets={slim:{weight:.2,muscle:.35},athletic:{weight:.5,muscle:.65},broad:{weight:.65,muscle:.9},stocky:{weight:.85,muscle:.55}};
 const defaults=Object.freeze({version:1,model:'male_muscle',height:178,weight:.5,muscle:.65,bodyType:'athletic',jaw:0,nose:0,cheek:0,skinTone:.25,hair:'short',beard:'clean',brows:'natural',hairColor:'#34251e',beardColor:'#34251e'});
 const keys=Object.keys(defaults),shapeKeys=['height','weight','muscle','jaw','nose','cheek'],geometries=new WeakMap();
 // Actual adult Male Muscle head; generated from tools/gladiator-v320/helmet-fit-profiles.json.
 // These corrections follow the existing Roman-shell correction and exclude legacy/elite rigs.
 const helmetReference=[.20552505552768707,.2786503732204437,.2628173530101776];
 const helmetProfiles={
  gladiator:{scale:[1.3,1,1.3],offset:[0,0,.01]},
  knights:{scale:[1.2,1.05,1.25],offset:[0,-.045,.022],relief:{height:[-.08,-.025],front:[0,.06],forward:.037}},
  winged:{scale:[1.22,1,1.15],offset:[0,.008,.02]},roman:{scale:[1.1,1,1.1],offset:[0,0,0]},
  sylvain_helmet:{scale:[1.1,1,1],offset:[0,0,0]},viking_helmet:{scale:[1.05,1,1.05],offset:[0,.025,0]},steel_helmet:{scale:[1.15,1,1.15],offset:[0,-.02,0],relief:{height:[-.17,-.11],rear:[-.045,.015],up:.020}}
 };
 const helmetGeometries=new WeakMap(),helmetGeometrySources=new WeakMap();
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function normalize(value){
  const v=value&&typeof value==='object'?value:{},a={...defaults};
  for(const key of Object.keys(choices))if(choices[key].some(([id])=>id===v[key]))a[key]=v[key];
  for(const key of ['hairColor','beardColor'])if(colors.some(([id])=>id===v[key]))a[key]=v[key];
  for(const key of ['height','weight','muscle','jaw','nose','cheek','skinTone']){
   if(v[key]===null||v[key]===undefined||v[key]===''||typeof v[key]==='boolean')continue;
   const n=Number(v[key]);if(!Number.isFinite(n))continue;
   a[key]=key==='height'?Math.round(clamp(n,170,186)):Math.round(clamp(n,['jaw','nose','cheek'].includes(key)?-1:0,1)*1000)/1000;
  }
  return a;
 }
 function preset(value,type){return normalize({...normalize(value),...(presets[type]||{}),bodyType:type});}
 function signature(a){return keys.map(key=>a[key]).join('|');}
 function native(visual){let found=visual.userData.gladiatorModel==='male_muscle';visual.traverse(o=>{if(o.isSkinnedMesh&&o.userData.helmetFitBody===true&&o.userData.part==='GladiatorSkin')found=true;});return found;}
 function acquire(source,key){
  let rows=geometries.get(source);if(!rows)geometries.set(source,rows=new Map());
  let entry=rows.get(key);if(!entry){entry={geometry:source.clone(),refs:0,rows,key};rows.set(key,entry);}
  entry.refs++;return entry;
 }
 function prepareVisual(T,visual,value){
  if(!native(visual))return null;
  const appearance=normalize(value),shape=shapeKeys.map(key=>appearance[key]).join('|'),entries=[],parts=[];
  const morphs={Thin:Math.max(0,1-appearance.weight*2),Heavy:Math.max(0,appearance.weight*2-1),Muscular:Math.max(0,(appearance.muscle-.45)/.55),Soft:Math.max(0,(.45-appearance.muscle)/.45),JawWide:Math.max(0,appearance.jaw),JawNarrow:Math.max(0,-appearance.jaw),NoseLong:Math.max(0,appearance.nose),NoseShort:Math.max(0,-appearance.nose),CheekFull:Math.max(0,appearance.cheek),CheekLean:Math.max(0,-appearance.cheek)};
  visual.traverse(o=>{
   if(!o.isMesh)return;
   const part=o.userData.part||o.name,skin=o.userData.helmetFitBody===true;
   // The head already casts the face silhouette. Separate eyes and flat brows
   // stay fully rendered but do not need their own crowded-scene shadow draws.
   if(part==='GladiatorEyes'||part.startsWith('Brow_')){o.userData.noCastShadow=true;o.castShadow=false;}
   if(skin){const entry=acquire(o.geometry,shape);entries.push(entry);o.geometry=entry.geometry;}
   if(o.morphTargetDictionary)for(const [name,index]of Object.entries(o.morphTargetDictionary))o.morphTargetInfluences[index]=morphs[name]||0;
   if(part.startsWith('Hair_')||part.startsWith('Beard_')||part.startsWith('Brow_'))parts.push({mesh:o,part});
   const materials=Array.isArray(o.material)?o.material:[o.material];
   for(const material of materials){
    if(skin){material.color.set('#ffffff').lerp(new T.Color('#62402f'),appearance.skinTone);material.roughness=.82;material.metalness=0;}
    if(part.startsWith('Hair_')||part.startsWith('Brow_'))material.color.set(appearance.hairColor);
    if(part.startsWith('Beard_'))material.color.set(appearance.beardColor);
   }
  });
  const state={appearance,signature:signature(appearance),entries,parts,source:value,raw:keys.map(key=>value?.[key]),mask:null};
  maskParts(state,false,'');return state;
 }
 function bounds(T,visual){
  visual.updateMatrixWorld(true);const box=new T.Box3(),p=new T.Vector3();
  visual.traverse(o=>{if(!o.isSkinnedMesh||o.userData.helmetFitBody!==true)return;o.skeleton.update();for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld);box.expandByPoint(p);}});
  if(box.isEmpty())throw Error('Gladyatör beden ölçüleri bulunamadı.');return box;
 }
 function prepareRig(bones){
  if(!bones.RightHand||!bones.LeftArm||!bones.RightArm)throw Error('Gladyatör iskeleti eksik.');
  bones.RightHand.userData.anatomy166=true;
  for(const side of ['Left','Right'])bones[side+'Arm'].userData.anatomyRestPosition=bones[side+'Arm'].position.clone();
 }
 function maskParts(state,helmet,style){
  const key=helmet+':'+style;if(state.mask===key)return;state.mask=key;
  const closed=helmet&&!['roman','viking_helmet'].includes(style),a=state.appearance;
  for(const {mesh,part}of state.parts){
   if(part.startsWith('Hair_'))mesh.visible=!helmet&&part==='Hair_'+a.hair;
   if(part.startsWith('Beard_'))mesh.visible=!closed&&part==='Beard_'+a.beard;
   if(part.startsWith('Brow_'))mesh.visible=part==='Brow_'+a.brows;
  }
 }
 function helmet(model,f){
  const state=model.gladiatorAppearance;if(!state)return;
  // The native wrap already includes its cord; the legacy dark hip band protrudes through it.
  if(model.teamBand)model.teamBand.group.visible=false;
  if(state.suppressShadows&&state.shadowRevision!==model.gearRevisionV84){model.root.traverse(o=>{if(o.isMesh)o.castShadow=false;});state.shadowRevision=model.gearRevisionV84;}
  maskParts(state,f.helmet!==false||!!f.navalUniform?.helmet,model.helmetStyle||'');
 }
 function releaseHelmet(entries){for(const entry of entries||[])if(--entry.refs===0){entry.geometry.dispose();entry.rows.delete(entry.key);}}
 function fittedHelmetGeometry(T,geometry,matrix,relief){
  const source=helmetGeometrySources.get(geometry)?.source||geometry;
  let rows=helmetGeometries.get(source);if(!rows)helmetGeometries.set(source,rows=new Map());
  // Equivalent head-normalized transforms share relief. Rounding removes inversion noise.
  const key=matrix.elements.map(n=>Math.round(n*1e8)).join(':');let entry=rows.get(key);
  if(!entry){
   const fitted=source.clone(),position=fitted.attributes.position,p=new T.Vector3(),inverse=matrix.clone().invert();
   const smooth=(range,value)=>{const x=clamp((value-range[0])/(range[1]-range[0]),0,1);return x*x*(3-2*x);};
   for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(matrix);const lower=1-smooth(relief.height,p.y),z=p.z;
    if(relief.forward)p.z+=relief.forward*lower*smooth(relief.front,z);
    if(relief.up)p.y+=relief.up*lower*(1-smooth(relief.rear,z));
    p.applyMatrix4(inverse);position.setXYZ(i,p.x,p.y,p.z);
   }
   position.needsUpdate=true;fitted.computeVertexNormals();fitted.computeBoundingBox();fitted.computeBoundingSphere();
   entry={source,geometry:fitted,refs:0,rows,key};rows.set(key,entry);helmetGeometrySources.set(fitted,entry);
  }
  entry.refs++;return entry;
 }
 function fitHelmet(model){
  const state=model.gladiatorAppearance,profile=helmetProfiles[model.helmetStyle],fit=model.helmetFit;
  if(!state||!profile||!fit?.headSize)return;
  const group=model.gear.helmet.group,T=globalThis.THREE;
  const current=()=>[...group.position.toArray(),...group.quaternion.toArray(),...group.scale.toArray()].join('|');
  if(state.fittedHelmet===group&&state.helmetTransform===current())return;
  const center=new T.Vector3().fromArray(fit.offset),extra=new T.Vector3().fromArray(profile.scale),ratio=fit.headSize.map((n,i)=>n/helmetReference[i]);
  group.updateWorldMatrix(true,false);
  const anchor=new T.Matrix4().copy(model.bones.Head.matrixWorld).invert().multiply(group.parent.matrixWorld),offset=new T.Vector3(...profile.offset.map((n,i)=>n*ratio[i]));
  const correction=new T.Matrix4().makeTranslation(center.x+offset.x,center.y+offset.y,center.z+offset.z).multiply(new T.Matrix4().makeScale(extra.x,extra.y,extra.z)).multiply(new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z));
  // Helmet anchors undo the authored head rotation and body scale. Conjugation
  // preserves the calibrated Head-frame transform, including its small shear.
  // Keep position/scale as neutral-fit inputs so a later refit can reset them.
  group.updateMatrix();group.matrix.premultiply(anchor).premultiply(correction).premultiply(anchor.clone().invert());group.matrixAutoUpdate=false;group.matrixWorldNeedsUpdate=true;
  const entries=[];
  if(profile.relief){
   group.updateWorldMatrix(true,true);
   const normalized=new T.Matrix4().makeScale(...ratio.map(n=>1/n)).multiply(new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z)).multiply(new T.Matrix4().copy(model.bones.Head.matrixWorld).invert());
   group.traverse(mesh=>{if(!mesh.isMesh)return;const entry=fittedHelmetGeometry(T,mesh.geometry,new T.Matrix4().multiplyMatrices(normalized,mesh.matrixWorld),profile.relief);entries.push(entry);mesh.geometry=entry.geometry;});
  }
  releaseHelmet(state.helmetGeometryEntries);state.helmetGeometryEntries=entries;state.fittedHelmet=group;state.helmetTransform=current();
 }
 function release(model){
  const state=model.gladiatorAppearance;if(!state||state.released)return;state.released=true;
  releaseHelmet(state.helmetGeometryEntries);
  for(const entry of state.entries)if(--entry.refs===0){globalThis.ArenaEquipmentFit?.releaseBody?.(entry.geometry);globalThis.NavalPerformance?.releaseGeometry?.(entry.geometry);entry.geometry.dispose();entry.rows.delete(entry.key);}
 }
 function sync(model,f,create,dispose){
  const state=model.gladiatorAppearance;if(!state)return;
  const source=f.appearance!==undefined?f.appearance:f.gearBase?.appearance;if(source===undefined)return;
  let unchanged=source===state.source;
  if(unchanged)for(let i=0;i<keys.length;i++)if(source?.[keys[i]]!==state.raw[i]){unchanged=false;break;}
  if(unchanged)return;
  const appearance=normalize(source),next=signature(appearance);
  if(next===state.signature){state.source=source;state.raw=keys.map(key=>source?.[key]);return;}
  // Rebuild in neutral coordinates, keeping the public actor/root identities.
  // Never capture bind/fit data from whichever combat pose was last visible.
  const replacement=create(model.id,model.type,appearance),root=model.root,external={};
  let castsShadow=false;model.visual.traverse(o=>{if(o.isMesh&&o.castShadow)castsShadow=true;});
  replacement.gladiatorAppearance.suppressShadows=!castsShadow;
  if(!castsShadow)replacement.root.traverse(o=>{if(o.isMesh)o.castShadow=false;});
  if(model.survivalFighter!==undefined)external.survivalFighter=model.survivalFighter;
  const owned=[model.body,model.shadow,model.trail,model.teamMark];
  dispose(model);for(const child of owned)if(child?.parent===root)root.remove(child);
  for(const child of [...replacement.root.children])root.add(child);
  globalThis.LudusHelmets?.transferFit?.(replacement,model);
  for(const key of Object.keys(model))delete model[key];
  Object.assign(model,replacement,external,{root});
  model.gladiatorAppearance.source=source;model.gladiatorAppearance.raw=keys.map(key=>source?.[key]);
  root.updateMatrixWorld(true);
 }
 function create(engine,id,type,value){return engine.create(id,type,undefined,undefined,normalize(value));}
 return {modelUrl,defaults,choices,colors,hairColors:colors,presets,helmetProfiles,helmetReference,normalize,preset,signature,native,prepareVisual,bounds,prepareRig,helmet,fitHelmet,release,sync,create};
})();
if(typeof module!=='undefined')module.exports=GladiatorAppearance;
