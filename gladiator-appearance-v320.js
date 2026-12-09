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
  const closed=helmet&&!['roman','winged','viking_helmet'].includes(style),a=state.appearance;
  for(const {mesh,part}of state.parts){
   if(part.startsWith('Hair_'))mesh.visible=!helmet&&part==='Hair_'+a.hair;
   if(part.startsWith('Beard_'))mesh.visible=!closed&&part==='Beard_'+a.beard;
   if(part.startsWith('Brow_'))mesh.visible=part==='Brow_'+a.brows;
  }
 }
 function helmet(model,f){
  const state=model.gladiatorAppearance;if(!state)return;
  if(state.suppressShadows&&state.shadowRevision!==model.gearRevisionV84){model.root.traverse(o=>{if(o.isMesh)o.castShadow=false;});state.shadowRevision=model.gearRevisionV84;}
  maskParts(state,f.helmet!==false||!!f.navalUniform?.helmet,model.helmetStyle||'');
 }
 function release(model){
  const state=model.gladiatorAppearance;if(!state||state.released)return;state.released=true;
  for(const entry of state.entries)if(--entry.refs===0){globalThis.ArenaEquipmentFit?.releaseBody?.(entry.geometry);entry.geometry.dispose();entry.rows.delete(entry.key);}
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
 return {modelUrl,defaults,choices,colors,hairColors:colors,presets,normalize,preset,signature,native,prepareVisual,bounds,prepareRig,helmet,release,sync,create};
})();
if(typeof module!=='undefined')module.exports=GladiatorAppearance;
