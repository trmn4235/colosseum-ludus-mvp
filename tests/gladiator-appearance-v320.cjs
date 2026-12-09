const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const appearance=require('../gladiator-appearance-v320.js');
test('appearance schema bounds cosmetics and never carries account/combat fields',()=>{
 const input={version:999,model:'old',height:999,weight:-2,muscle:NaN,jaw:4,nose:-4,cheek:.23456,skinTone:2,hair:'invalid',beard:'full',hairColor:'#211b18',beardColor:'#ded9d0',attack:999,user_id:'x'};
 const result=appearance.normalize(input);assert.equal(result.version,1);assert.equal(result.model,'male_muscle');assert.equal(result.height,186);assert.equal(result.weight,0);assert.equal(result.muscle,.65);assert.equal(result.jaw,1);assert.equal(result.nose,-1);assert.equal(result.cheek,.235);assert.equal(result.skinTone,1);assert.equal(result.hair,'short');assert.equal(result.beard,'full');assert.equal(result.hairColor,'#211b18');assert.equal(result.beardColor,'#ded9d0');assert.equal(result.attack,undefined);assert.equal(result.user_id,undefined);assert.equal(input.height,999);
 assert.deepEqual(appearance.normalize(null),appearance.defaults);assert.equal(appearance.normalize({height:false,weight:null,muscle:''}).height,178);
});
test('body presets preserve facial and palette selections, while manual parameters remain independent',()=>{
 const selected={jaw:.8,nose:-.4,cheek:.5,skinTone:.7,hair:'braid',beard:'handlebar',hairColor:'#34251e',beardColor:'#a8a3a0'};
 for(const [name,pair]of Object.entries(appearance.presets)){const result=appearance.preset(selected,name);assert.equal(result.bodyType,name);assert.equal(result.weight,pair.weight);assert.equal(result.muscle,pair.muscle);for(const key of Object.keys(selected))assert.equal(result[key],selected[key]);}
 assert.equal(appearance.normalize({bodyType:'custom',weight:.73,muscle:.31}).weight,.73);
 assert.equal(appearance.choices.hair.length,11);assert.equal(appearance.choices.beard.length,6);assert.equal(appearance.choices.brows.length,7);
});
test('runtime helmet profiles match calibrated actual-asset evidence and bypass legacy actors',()=>{
 const evidence=JSON.parse(fs.readFileSync('tools/gladiator-v320/helmet-fit-profiles.json','utf8'));
 for(const row of evidence.profiles){const p=appearance.helmetProfiles[row.id];assert.deepEqual(p.scale,row.additional_scale);assert.deepEqual(p.offset,row.offset_m);assert.deepEqual(appearance.helmetReference,row.reference_head_size);assert.equal(Object.keys(row.intersections).length,43);assert.ok(Object.values(row.intersections).every(n=>n===0));if(row.local_deformations){const relief=row.local_deformations[0];assert.deepEqual(p.relief,relief.type==='rear_neck_clearance'?{height:relief.height_fade_m,rear:relief.rear_fade_m,up:relief.up_m}:{height:relief.height_fade_m,front:relief.front_fade_m,forward:relief.forward_m});}}
 const legacy={helmetStyle:'roman',helmetFit:{headSize:[1,1,1]}};assert.doesNotThrow(()=>appearance.fitHelmet(legacy));assert.deepEqual(Object.keys(legacy),['helmetStyle','helmetFit']);
});
function context(){const c=vm.createContext({console});vm.runInContext(fs.readFileSync('owner-three-r160.js','utf8'),c);vm.runInContext(fs.readFileSync('gladiator-appearance-v320.js','utf8'),c);return c;}
function visual(T,geometry){const root=new T.Group(),body=new T.SkinnedMesh(geometry,new T.MeshStandardMaterial());body.userData={part:'GladiatorSkin',helmetFitBody:true};root.add(body);for(const part of ['Hair_short','Hair_long','Beard_full','Beard_goatee','Brow_natural']){const mesh=new T.Mesh(new T.BoxGeometry(.1,.1,.1),new T.MeshStandardMaterial());mesh.userData.part=part;root.add(mesh);}return root;}
test('identical shapes share owned geometry until last disposal; hair/beard masking restores choices',()=>{
 const c=context(),T=c.THREE,source=new T.BoxGeometry(.2,.3,.2),a=visual(T,source),b=visual(T,source),value={hair:'long',beard:'full',hairColor:'#211b18',beardColor:'#ded9d0'};
 const first=c.GladiatorAppearance.prepareVisual(T,a,value),second=c.GladiatorAppearance.prepareVisual(T,b,value),model={gladiatorAppearance:first,helmetStyle:'knights'};
 assert.notEqual(a.children[0].geometry,source);assert.equal(a.children[0].geometry,b.children[0].geometry);let disposed=0,released=0,lodReleased=0;a.children[0].geometry.addEventListener('dispose',()=>disposed++);c.ArenaEquipmentFit={releaseBody:()=>released++};c.NavalPerformance={releaseGeometry:geometry=>{assert.equal(geometry,a.children[0].geometry);lodReleased++;}};
 const visible=part=>a.children.find(o=>o.userData.part===part).visible;
 assert.equal(visible('Hair_long'),true);assert.equal(visible('Hair_short'),false);assert.equal(visible('Beard_full'),true);
 c.GladiatorAppearance.helmet(model,{helmet:true});assert.equal(visible('Hair_long'),false);assert.equal(visible('Beard_full'),false);
 model.helmetStyle='winged';c.GladiatorAppearance.helmet(model,{helmet:true});assert.equal(visible('Beard_full'),false,'closed winged face plate hides beard');
 model.helmetStyle='viking_helmet';c.GladiatorAppearance.helmet(model,{helmet:true});assert.equal(visible('Beard_full'),true,'open Viking face retains beard');assert.equal(visible('Hair_long'),false);
 model.helmetStyle='roman';c.GladiatorAppearance.helmet(model,{helmet:true});assert.equal(visible('Hair_long'),false);assert.equal(visible('Beard_full'),true);
 c.GladiatorAppearance.helmet(model,{helmet:false});assert.equal(visible('Hair_long'),true);assert.equal(visible('Beard_full'),true);assert.equal(visible('Beard_goatee'),false);
 c.GladiatorAppearance.release(model);assert.equal(disposed,0);assert.equal(released,0);assert.equal(lodReleased,0);
 c.GladiatorAppearance.release({gladiatorAppearance:second});assert.equal(disposed,1);assert.equal(released,1);assert.equal(lodReleased,1);c.GladiatorAppearance.release(model);assert.equal(disposed,1);assert.equal(lodReleased,1);
 const third=visual(T,source);c.GladiatorAppearance.prepareVisual(T,third,value);assert.notEqual(third.children[0].geometry,a.children[0].geometry,'a disposed cache entry is not reused');
});
