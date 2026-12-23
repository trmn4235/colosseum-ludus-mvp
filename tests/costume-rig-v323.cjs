'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {rigRuntime}=require('./performance-v84.cjs');
for(const page of ['savas.html','arena.html','multiplayer.html'])test(page+' | two costumes on one rig, real weapons and undyed restores',async()=>{
 const c=await rigRuntime(page);
 for(const file of ['gladiator-appearance-v320.js','equipment-catalog-v167.js','costume-visuals-v323.js']){
  vm.runInContext(fs.readFileSync(file,'utf8'),c);
 }
 await c.ImportedGladiator.load(()=>{});
 const gear=c.ArenaCostumeV323, T=c.THREE;
 const m=c.GladiatorAppearance.create(c.ImportedGladiator,0,'murmillo',{});
 const f=new c.ArenaCombat(()=>.5).reset('normal','murmillo').fighters[0];
 Object.assign(f,{x:0,z:0,angle:0,helmet:false,chest:false,greaves:false,shoulders:false,weapon:'gladius',shield:true});
 const meta=()=>[f.weapon,f.shield,f.helmet,f.chest,f.shoulders,f.greaves,f.hp,f.stamina,f.maxHp,f.helmetModel,f.chestModel];
 const before=meta();
 const frame=()=>{c.ImportedGladiator.animate(f,m,1,1/60);m.root.updateMatrixWorld(true)};
 const materials=group=>{const a=[];group.traverse(o=>{if(o.isMesh)a.push(o.material)});return a};
 const looks=()=>materials(m.gear.chest.group).map(x=>x.color.getHex());
 gear.bind(f,{design:'kipcak',tier:0});frame();
 await Promise.all(['kuro_helmet','kuro_chest','kuro_manica','kuro_greaves'].map(k=>c.LudusEquipmentCatalog.load(T,k)));
 frame();
 assert.equal(m.helmetStyle,'kipcak_helmet');assert.ok(materials(m.gear.helmet.group).length>=5);
 assert.ok(m.equipmentFit164.underlayer?.length);assert.ok(m.gear.armFore.group.visible);
 assert.equal(gear.view(f).weapon,f.weapon);assert.equal(gear.view(f).shield,true);
 const brown=looks();assert.ok(brown.includes(0x685045));
 gear.bind(f,{design:'samurai',tier:1});frame();
 assert.equal(m.helmetStyle,'kuro_helmet');assert.ok(looks().includes(0x2159a1));
 assert.ok(!looks().includes(0x685045));assert.deepEqual(before,meta());
 for(let tier=0;tier<6;tier++){
  gear.bind(f,{design:'samurai',tier});frame();assert.ok(looks().includes(gear.grades[tier][3]));
 }
 gear.bind(f,null);frame();assert.equal(gear.view(f),f);assert.equal(m.gear.chest.group.visible,false);
 assert.equal(m.gear.helmet.group.visible,false);assert.ok(!m.equipmentFit164.underlayer);
 assert.deepEqual(before,meta());
 gear.bind(f,{design:'other',tier:0});assert.equal(gear.view(f),f);
 gear.bind(f,{design:'kipcak',tier:6});assert.equal(gear.view(f),f);
 assert.match(fs.readFileSync(page,'utf8'),/ArenaCostumeV323\?\.bind\(f,g.costume_v323\)/);
});
