/* Four real armor items, existing item rules and bounded self-contained assets.
   Pose/attachment checks live in medusa-runtime-v321; SQL executes in its own gate. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const visuals=require('../item-visuals-v199.js'),production=require('../ludus-production-v119.js'),training=require('../training-sandbox-v319.js');
const specs=[
 ['helmet-medusa','medusa_helmet','helmet','helmet-gold'],
 ['chest-medusa','medusa_chest','chest','chest-plate'],
 ['manica-medusa','medusa_manica','gloves','manica-segmented'],
 ['legs-medusa','medusa_greaves','legs','legs']
];
const context=()=>{const c=vm.createContext({});for(const f of ['clan-equipment-v35.js','equipment-catalog-v167.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);return c;};
test('Medusa has exactly four independent armor choices and preserves existing upgrades and sockets',()=>{
 const c=context(),system=c.LudusItemSystem;
 assert.deepEqual(Object.values(visuals.records).filter(r=>r.model.startsWith('medusa_')).map(r=>r.sku).sort(),specs.map(r=>r[0]).sort());
 assert.deepEqual(Object.values(c.LudusEquipmentCatalog.records).filter(r=>r.setId==='medusa').map(r=>r.id).sort(),specs.map(r=>r[1]).sort());
 const fighter=training.createFighter(),hands=JSON.stringify([fighter.items.main_hand,fighter.items.off_hand]);
 for(const [sku,model,kind,baseline]of specs){
  const base=system.baseStats(kind),stat=system.statsFor(kind)[0].key;
  const item={id:'owned-'+model,kind,model,sku:'stale-sku',stat_version:10,enhancement:7,natural_stats:base,natural_percentages:{[stat]:100},emeralds:[1,2,3,4].map(id=>({id,value:80}))};
  const before=JSON.stringify(item),record=visuals.entry(item),recipe=production.recipes.find(r=>r.sku===sku),old=production.recipes.find(r=>r.sku===baseline);
  assert.equal(record.sku,sku);assert.equal(record.kind,kind);assert.equal(record.model,model);
  assert.equal(production.skuForItem(item),sku);assert.equal(production.nameForItem(item),record.name);
  assert.equal(recipe.kind,kind);assert.equal(recipe.model,model);assert.equal(recipe.output_type,'equipment');assert.equal(recipe.output_quantity,1);assert.deepEqual(recipe.ingredients,old.ingredients);
  assert.equal(system.validateItem(item),true);assert.equal(system.canSocket(item,5),false);
  assert.ok(Math.abs(system.naturalValues(item)[stat].effective-base[stat]*1.7*2)<1e-8);
  assert.deepEqual(system.effectiveStats(item),system.effectiveStats({...item,model:old.model}));
  assert.equal(system.enhancementChance(item),system.enhancementChance({...item,model:old.model}));
  assert.throws(()=>system.validateItem({...item,emeralds:[...item.emeralds,{id:5,value:80}]}),/dört/);
  assert.throws(()=>system.validateItem({...item,emeralds:[{id:1,value:80},{id:1,value:80}]}),/farklı/);
  assert.ok(visuals.artwork(item).includes(record.icon));assert.ok(visuals.artwork(item).includes('+7'));assert.equal(JSON.stringify(item),before);
  assert.ok(training.catalogForSlot(kind).some(r=>r.sku===sku));fighter.items[kind]=training.createItem(sku,kind);
  for(const hand of ['main_hand','off_hand']){assert.ok(!training.catalogForSlot(hand).some(r=>r.sku===sku));assert.throws(()=>training.createItem(sku,hand),/yuva/);}
 }
 assert.equal(JSON.stringify([fighter.items.main_hand,fighter.items.off_hand]),hands);
 const config=training.createDefault();config.teams[0].fighters[0].items=fighter.items;assert.equal(training.validate(config),true);
 assert.deepEqual(training.roster(config)[0].items.filter(i=>i.model.startsWith('medusa_')).map(i=>i.equipped_slot).sort(),['chest','gloves','helmet','legs']);
});
test('additive server catalog and recipes map to the same four obtainable items',()=>{
 const files=fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('_medusa_armor_set_v321.sql'));assert.equal(files.length,1);
 const sql=fs.readFileSync('supabase/migrations/'+files[0],'utf8');
 const catalog=sql.slice(sql.indexOf('insert into public.ludus_shop_catalog'),sql.indexOf('insert into ludus_supply_private.production_recipes_v118'));
 const recipes=sql.slice(sql.indexOf('insert into ludus_supply_private.production_recipes_v118'),sql.indexOf('insert into ludus_supply_private.recipes'));
 const rows=[...catalog.matchAll(/\('([^']+)','([^']+)','([^']+)','([^']+)'\)/g)].map(m=>m.slice(1));assert.equal(rows.length,4);
 for(const [sku,model,kind,baseline]of specs){const row=rows.find(r=>r[0]===sku);assert.ok(row,sku);assert.equal(row[1],visuals.records[sku].name);assert.equal(row[2],model);assert.equal(row[3],baseline);assert.equal(production.recipes.find(r=>r.sku===baseline).kind,kind);assert.match(recipes,new RegExp("\\('"+sku+"','"+baseline+"',\\d+\\)"));}
});
test('learned armor protection applies to all four equipped pieces and never to the bare left arm',()=>{
 const staff=require('../staff-combat-v288.js');
 const f={helmet:true,chest:true,shoulders:true,shoulderModel:'medusa_manica',greaves:true,staffCombatV288:{role:'trainer',kind:'gladiator',learned:['doctore_012','doctore_013','doctore_014','doctore_015']}};
 for(const [region,flag]of [['head','helmet'],['chest','chest'],['rightArm','shoulders'],['leftLeg','greaves'],['rightLeg','greaves']]){
  assert.equal(staff.damage({},f,100,region),99.8);assert.equal(staff.damage({},{...f,[flag]:false},100,region),100);assert.equal(staff.damage({},{...f,staffCombatV288:undefined},100,region),100);
 }
 assert.equal(staff.damage({},f,100,'leftArm'),100);
 assert.equal(fs.readFileSync('staff-combat-v288.js','utf8'),fs.readFileSync('supabase/functions/caravan-defense-v230/staff-combat-v288.js','utf8'));
});
function model(file){
 const bytes=fs.readFileSync(file);assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
 const jsonLength=bytes.readUInt32LE(12);assert.equal(bytes.readUInt32LE(16),0x4e4f534a);const doc=JSON.parse(bytes.subarray(20,20+jsonLength));
 const meshTriangles=doc.meshes.map(m=>m.primitives.reduce((sum,p)=>{assert.equal(p.mode??4,4);const count=doc.accessors[p.indices??p.attributes.POSITION].count;assert.equal(count%3,0);return sum+count/3;},0));
 const nodes=new Set();function visit(i){assert.ok(!nodes.has(i),'scene has no duplicate/cyclic node');nodes.add(i);for(const child of doc.nodes[i].children||[])visit(child);}for(const i of doc.scenes[doc.scene||0].nodes)visit(i);
 const triangles=[...nodes].reduce((sum,i)=>sum+(doc.nodes[i].mesh===undefined?0:meshTriangles[doc.nodes[i].mesh]),0),draws=[...nodes].reduce((sum,i)=>sum+(doc.nodes[i].mesh===undefined?0:doc.meshes[doc.nodes[i].mesh].primitives.length),0);
 assert.ok(doc.buffers.every(b=>!b.uri),'no external buffers');assert.ok((doc.images||[]).every(i=>Number.isInteger(i.bufferView)&&!i.uri),'no external textures');
 assert.equal(doc.animations?.length||0,0);assert.equal(doc.skins?.length||0,0);
 for(const m of doc.meshes)for(const p of m.primitives){assert.ok(!p.attributes.JOINTS_0&&!p.attributes.WEIGHTS_0);assert.ok(doc.accessors[p.attributes.POSITION].min.every(Number.isFinite));assert.ok(doc.accessors[p.attributes.POSITION].max.every(Number.isFinite));}
 return {bytes:bytes.length,doc,triangles,draws};
}
test('the four shipped GLBs and inventory icons stay within explicit Medusa transfer and scene budgets',()=>{
 const c=context();let bytes=0,triangles=0,draws=0;
 for(const [sku,id,kind]of specs){
  const record=c.LudusEquipmentCatalog.entry(id),asset=model(record.asset);assert.equal(record.kind,kind);assert.equal(record.format,'glb');assert.equal(record.triangles,asset.triangles,id+' catalog reports instantiated scene triangles');
  assert.ok(asset.bytes<=(kind==='helmet'?600000:400000),id+' transfer');assert.ok(asset.triangles<=(kind==='helmet'?10000:7000),id+' triangles');assert.ok(asset.draws<=12,id+' draw calls');
  if(kind==='helmet')assert.equal(record.preserveHeadFrame,true);if(kind==='chest')assert.equal(record.preserveBodyFrame,true);
  if(kind==='gloves')for(const name of ['upper','fore'])assert.ok(asset.doc.nodes.some(n=>n.name===name));
  if(kind==='legs')for(const name of ['greave','greave_pair'])assert.ok(asset.doc.nodes.some(n=>n.name===name));
  const icon=fs.readFileSync(visuals.records[sku].icon);assert.ok(icon.length<35000,sku+' icon');assert.equal(icon.toString('ascii',0,4),'RIFF');assert.equal(icon.toString('ascii',8,12),'WEBP');
  bytes+=asset.bytes;triangles+=asset.triangles;draws+=asset.draws;
 }
 assert.ok(bytes<=1300000,'whole set transfer');assert.ok(triangles<=30000,'whole equipped set scene triangles');assert.ok(draws<=36,'whole equipped set draw calls');
});
