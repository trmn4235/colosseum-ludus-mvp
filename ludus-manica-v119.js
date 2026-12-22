/* Shared, batched forearm guards. No extra model download or per-frame allocation. */
var LudusManica=(()=>{
 let cached;const caps196=new WeakMap(),kuroFits322=new WeakMap();
 function get(T){
  if(cached)return cached;
  const bronze=new T.MeshStandardMaterial({color:0xa77d39,metalness:.72,roughness:.42,side:T.DoubleSide});
  const leather=new T.MeshStandardMaterial({color:0x4a2d1c,roughness:.9,side:T.DoubleSide});
  const guard=new T.Group(),plates=[],straps=[];
  for(let i=0;i<7;i++){
   const r=.064+i*.0058,g=new T.CylinderGeometry(r,r+.002,.035,12,1,true,.25,Math.PI*1.8);
   g.translate(0,-.108+i*.036,0);plates.push(g);
  }
  for(const y of [-.075,.075]){const r=.085+y*.14,g=new T.CylinderGeometry(r,r,.015,12,1,true);g.translate(0,y,0);straps.push(g);}
  for(const [parts,material]of [[plates,bronze],[straps,leather]]){
   const joined=typeof ArenaGeometryUtils!=='undefined'?ArenaGeometryUtils.mergeGeometries(parts,false):null;
   for(const geometry of joined?[joined]:parts){const mesh=new T.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;guard.add(mesh);}
   if(joined)parts.forEach(g=>g.dispose());
  }
  guard.userData.armourModel='manica';
  const whole=new T.Group();for(const x of [-.085,.085]){const g=guard.clone(true);g.position.x=x;whole.add(g);}
  whole.userData.armourModel='manica';cached={single:guard,whole};return cached;
 }
 // V196: two permanent bind-pose mounts; imported segments share catalog buffers.
 function imported(id){return !!globalThis.LudusEquipmentCatalog?.entry(id)?.armour;}
 function mount(T,m,fitLimb){
  for(const side of ['Left','Right']){const slot=fitLimb(m,side+'ForeArm',side+'Hand',get(T).single,.25);slot.group.visible=false;m.gear[side+'manica']=slot;}
  for(const [key,start,end]of [['armUpper','RightArm','RightForeArm'],['armFore','RightForeArm','RightHand']]){
   const slot=fitLimb(m,start,end,new T.Group(),.25);slot.group.scale.y/=.84;slot.group.userData.bindScaleY=slot.group.scale.y;slot.group.visible=false;m.gear[key]=slot;
  }
  for(const [key,start,end,span] of [['kuroUpperL','LeftArm','LeftForeArm',.25],['kuroForeL','LeftForeArm','LeftHand',.25],['kuroThighL','LeftUpLeg','LeftLeg',.45],['kuroThighR','RightUpLeg','RightLeg',.45]]){
   const slot=fitLimb(m,start,end,new T.Group(),span);slot.group.scale.y/=.84;slot.group.visible=false;m.gear[key]=slot;
  }
  for(const side of ['Left','Right']){
   const foot=m.bones[side+'Foot'],group=new T.Group(),s=foot.getWorldScale(new T.Vector3());
   group.quaternion.copy(foot.getWorldQuaternion(new T.Quaternion())).invert().normalize();
   group.scale.set(1/s.x,1/s.y,1/s.z);group.visible=false;foot.add(group);
   m.gear[side+'Tabi322']={group,anchor:foot};
  }
  m.kuroUpperScale322=kuroUpperFit(T,m);
 }
 // Capture body width while the rig is still neutral, before any delayed GLB request.
 // The sleeve's tapered inner wall follows the V320 upper arm's forward centreline.
 function kuroUpperFit(T,m){
  if(!m.gladiatorAppearance)return 1;
  let body;m.visual.traverse(o=>{if(!body&&o.isSkinnedMesh&&o.userData.helmetFitBody)body=o;});
  if(!body)return 1;if(kuroFits322.has(body.geometry))return kuroFits322.get(body.geometry);
  m.root.updateMatrixWorld(true);body.skeleton.update();
  const inverse=m.gear.armUpper.group.matrixWorld.clone().invert(),a=body.geometry.attributes,methods=['getX','getY','getZ','getW'],points=[],p=new T.Vector3();
  for(let i=0;i<a.position.count;i++){
   let weight=0;for(let k=0;k<4;k++)if(body.skeleton.bones[a.skinIndex[methods[k]](i)]?.name.includes('RightArm'))weight+=a.skinWeight[methods[k]](i);
   if(weight<.5)continue;body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld).applyMatrix4(inverse);
   if(Math.abs(p.y)>.115||Math.abs(Math.atan2(p.x,p.z))>2.3)continue;
   const t=(p.y+.125)/.25,r=.078+.015*t+.003*Math.sin(Math.PI*t);points.push([p.x,p.z,.007*t,.020*t,r-.001,.92*r-.001]);
  }
  const fits=scale=>points.every(([x,z,cx,cz,rx,rz])=>Math.hypot((x/scale-cx)/rx,(z/scale-cz)/rz)<=.975);
  let low=1,high=1.6;if(fits(low))high=low;else for(let i=0;i<18;i++){const middle=(low+high)/2;if(fits(middle))high=middle;else low=middle;}
  kuroFits322.set(body.geometry,high);return high;
 }
 function sync(T,m,f){
  const id=imported(f.shoulderModel)?f.shoulderModel:null,visible=f.shoulders!==false&&!!id;
  const catalog=globalThis.LudusEquipmentCatalog;if(visible)catalog.request(T,id);const loaded=id&&catalog.get(id),revision=catalog?.revision||0;
  if(m.manicaId196!==id||m.manicaRevision196!==revision||m.manicaLoaded196!==!!loaded){
   m.manicaId196=id;m.manicaRevision196=revision;m.manicaLoaded196=!!loaded;
   for(const [key,name]of [['kuroUpperL','upper'],['kuroForeL','fore']]){
    const g=m.gear[key].group;g.clear();
    const part=id==='kuro_manica'&&loaded?.getObjectByName(name);
    if(part){const clone=part.clone(true);clone.position.set(0,0,0);const r=name==='upper'?m.kuroUpperScale322||1:1;clone.scale.set(-r,1,r);clone.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});g.add(clone);}
   }
   for(const [key,name]of [['armUpper','upper'],['armFore','fore']]){
    const group=m.gear[key].group;group.clear();group.userData.catalogId=id;const radial=id==='kuro_manica'&&key==='armUpper'?(m.kuroUpperScale322||1):1;group.scale.set(radial,group.userData.bindScaleY,radial);
    const part=loaded?.getObjectByName(name);if(part){const clone=part.clone(true);clone.position.set(0,0,0);clone.traverse(o=>{if(o.isMesh)o.frustumCulled=false});group.add(clone);}
   }
  }
  for(const key of ['armUpper','armFore','kuroUpperL','kuroForeL'])m.gear[key].group.visible=visible&&m.gear[key].group.children.length>0;
 }
 function cap(T,id){const template=globalThis.LudusEquipmentCatalog?.get(id),part=template?.getObjectByName('cap');if(!part)return null;if(!caps196.has(template)){const g=new T.Group(),clone=part.clone(true);
  // V259: remove the extra lift and enlargement on the segmented shoulder cap.
  // It overlaps the upper-arm sleeve at the shoulder instead of floating above it.
  clone.position.set(id==='manica_segmented'?0:-.015,id==='manica_segmented'?.005:.05,id==='manica_segmented'?-.075:-.05);
  g.add(clone);g.userData.rigidArmour196=true;caps196.set(template,g);}return caps196.get(template);}
 return{get,imported,mount,sync,cap};
})();


/* V322: independent model-aware greaves. A pair is one inventory item; each
   worn guard reuses the authored single node on its captured shin mount. */
var LudusGreaves=(()=>{
 const singles=new WeakMap();let empty;
 function imported(id){return globalThis.LudusEquipmentCatalog?.entry(id)?.kind==='legs';}
 function item(T,id,fallback){return imported(id)?globalThis.LudusEquipmentCatalog.request(T,id):fallback;}
 function sync(T,m,f,fallback,replacePart,uniform=false,uniformPart=part=>part){
  const id=imported(f.greaveModel)?f.greaveModel:null,naval=!!uniform&&!f.greaves;
  const catalog=globalThis.LudusEquipmentCatalog;
  if(id&&f.greaves!==false)catalog.request(T,id);
  const loaded=id&&catalog.get(id);
  // Independently follow both femurs. A single paired item owns the hanging lames.
  for(const key of ['kuroThighL','kuroThighR']){
   const g=m.gear[key]?.group;if(!g)continue;
   const part=id==='kuro_greaves'&&loaded?.getObjectByName('haidate');
   if(g.userData.thighSource!==part){
    g.clear();g.userData.thighSource=part;
    if(part){const v=part.clone(true);v.position.set(0,0,0);if(key==='kuroThighL')v.scale.x=-1;g.add(v);}
   }
   g.visible=!!part&&f.greaves!==false&&!naval;
  }
  for(const side of ['Left','Right']){
   const g=m.gear[side+'Tabi322']?.group;if(!g)continue;
   const part=id==='kuro_greaves'&&loaded?.getObjectByName('tabi');
   if(g.userData.bootSource!==part){
    g.clear();g.userData.bootSource=part;
    if(part){const boot=part.clone(true);boot.position.set(0,0,0);if(side==='Left')boot.scale.x=-1;g.add(boot);}
   }
   g.visible=!!part&&f.greaves!==false&&!naval;
  }
  if(m.greaveModel321===undefined&&!id&&!naval){m.greaveModel321=id;m.greaveSource321=loaded;m.navalGreaves=false;return;}
  if(m.greaveModel321===id&&m.greaveSource321===loaded&&m.navalGreaves===naval)return;
  m.greaveModel321=id;m.greaveSource321=loaded;m.navalGreaves=naval;
  let part=fallback;
  if(id&&!naval){
   if(loaded&&!singles.has(loaded)){
    const authored=loaded.getObjectByName('greave'),single=new T.Group();
    if(authored){const clone=authored.clone(true);clone.position.set(0,0,0);clone.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});single.add(clone);}
    single.userData.armourModel=id;singles.set(loaded,single);
   }
   part=loaded?singles.get(loaded):(empty||(empty=new T.Group()));
  }else if(naval)part=uniformPart(fallback);
  for(const side of ['Left','Right']){
   const slot=m.gear[side+'greave'],scale=slot.group.scale.clone();replacePart(slot,part);slot.group.scale.copy(scale);
  }
 }
 return{imported,item,sync};
})();
