const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const catalog=require('../story-gx-v302.js'),exercise=require('../gladiator-exercise-v46.js'),visuals=require('../item-visuals-v199.js');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'arena.html'),'utf8');
function runtime(){
 const c=vm.createContext({console,LudusExercise:exercise});
 const start=html.indexOf('var ArenaClasses='),marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",end="})(typeof window!=='undefined'?window:globalThis);";
 vm.runInContext(html.slice(start,html.indexOf(end,html.indexOf(marker,start))+end.length),c);
 const load=html.indexOf('var LudusLoadout='),finish=html.indexOf('})();',html.indexOf('P.damageProjectileV10=',load))+5;
 vm.runInContext(html.slice(load,finish).replace(/<\/script>[\s\S]*?<script[^>]*>/g,''),c);
 return c;
}
const options=c=>({itemSystem:c.LudusItemSystem,exercise});
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);

test('GX definitions resolve to real current item artwork and source models, including both screenshot outfits',()=>{
 const c=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(root,'equipment-catalog-v167.js'),'utf8'),c);
 const helmetFiles=JSON.parse(html.match(/var LUDUS_HELMET_DATA=(\{[^;]+\});/)[1]);
 const armourFiles=JSON.parse(html.match(/var LUDUS_ARMOUR_DATA=(\{[^;]+\});/)[1]);
 for(const definition of catalog.definitions){
  assert.ok(fs.existsSync(path.join(root,definition.body)));
  for(const piece of definition.equipment){
   const visual=visuals.records[piece.sku];
   assert.ok(visual,`Missing exact SKU ${piece.sku}`);
   assert.equal(visual.model,piece.model);assert.equal(visual.kind,piece.kind);
   assert.ok(fs.statSync(path.join(root,visual.icon)).size>0);
   const selected=c.LudusEquipmentCatalog.entry(piece.model);
   const file=selected?(selected.asset||path.join('assets/equipment-v167',selected.file)):
    piece.kind==='helmet'?helmetFiles[piece.model==='gold'?'gladiator':piece.model]:armourFiles[piece.model];
   if(file)assert.ok(fs.statSync(path.join(root,file)).size>0,`Missing model ${file}`);
   else assert.ok(['gladius','large','spear','whip','net','starter'].includes(piece.model),`Unresolved model ${piece.model}`);
  }
 }
 const models=key=>catalog.definitions.find(row=>row.key===key).equipment.map(piece=>piece.model);
 assert.deepEqual(models('gx3'),['halberd','shield_viridis','winged','chest_plate','manica_leather','starter']);
 assert.deepEqual(models('gx4'),['heavy_mace','shield_aquila','steel_helmet','chest_plate','armor_shoulder','starter']);
});

for(const definition of catalog.definitions)test(`${definition.name}: six actual +7 items retain their stats through damage, equipment refresh and removal`,()=>{
 const c=runtime(),snapshot=catalog.buildLoadout(definition.key,options(c));
 const fighter=new c.ArenaCombat(()=>.999).reset('normal',definition.class,'4x5').fighters[5];
 assert.equal(snapshot.items.length,6);assert.equal(new Set(snapshot.items.map(item=>item.equipped_slot)).size,6);
 assert.equal(snapshot.gladiator.overall,exercise.mean(exercise.profile(definition.class)));
 fighter.type=definition.class;fighter.gearBase=snapshot.gladiator;fighter.equipment={};
 for(const item of snapshot.items){
  assert.equal(item.enhancement,7);assert.equal(item.stat_version,10);
  assert.equal(c.LudusItemSystem.validateItem(item),true);
  fighter.equipment[c.LudusLoadout.combatSlot(item.equipped_slot,item)]={item};
  const upgraded=c.LudusItemSystem.effectiveStats(item),plain=c.LudusItemSystem.effectiveStats({...item,enhancement:0});
  for(const key of Object.keys(upgraded))close(upgraded[key],plain[key]*1.7);
 }
 c.LudusLoadout.refresh(fighter,true);
 const upgraded={...fighter.itemStats};fighter.hp-=7;const damagedHP=fighter.hp;
 for(let i=0;i<3;i++){
  c.LudusLoadout.refresh(fighter);assert.equal(fighter.hp,damagedHP);
  assert.deepEqual({...fighter.itemStats},upgraded);
 }
 const plain=snapshot.items.map(item=>({...item,enhancement:0}));
 c.LudusLoadout.apply(fighter,snapshot.gladiator,plain);
 for(const key of Object.keys(upgraded))close(upgraded[key],fighter.itemStats[key]*1.7);
 c.LudusLoadout.refresh(fighter,true);
 const defense=fighter.itemStats.physical_defense,chest=fighter.equipment.chest.item;
 delete fighter.equipment.chest;c.LudusLoadout.refresh(fighter);
 assert.equal(fighter.chest,false);
 close(fighter.itemStats.physical_defense,defense-c.LudusItemSystem.effectiveStats(chest).physical_defense);
 assert.ok(Object.values(fighter.equipment).every(entry=>entry.item.enhancement===7));
});

test('the catalogue never activates in an unrelated or ambiguous mode',()=>{
 assert.equal(catalog.campaignAvailable,false);
 assert.equal(catalog.list({mode:'story',singlePlayer:true}).length,5);
 for(const mode of ['solo20','4x5','ranked','naval4x5','animals','archers','pit','survival','multiplayer',undefined]){
  assert.deepEqual(catalog.list({mode,singlePlayer:true}),[]);
  assert.equal(catalog.get('gx1',{mode,singlePlayer:true}),null);
 }
 for(const flag of ['ranked','multiplayer','naval','pit','survival'])assert.deepEqual(catalog.list({mode:'story',singlePlayer:true,[flag]:true}),[]);
 for(const value of [false,undefined,1,'true'])assert.deepEqual(catalog.list({mode:'story',singlePlayer:value}),[]);
 assert.ok(catalog.definitions.every(row=>row.encounterAssigned===false));
});

test('each loadout is isolated from templates, other fighters and prior fight mutations',()=>{
 const c=runtime(),a=catalog.buildLoadout('gx3',options(c)),b=catalog.buildLoadout('gx3',options(c));
 assert.ok(Object.isFrozen(catalog.definitions));assert.ok(Object.isFrozen(catalog.definitions[2].equipment[0]));
 a.gladiator.base_stats.muscle=999;a.items[0].enhancement=0;a.items[0].natural_stats.physical_power=999;a.items[0].emeralds.push({id:1,value:100});a.items.pop();
 const fresh=catalog.buildLoadout('gx3',options(c));assert.deepEqual(fresh,b);
 const other=catalog.buildLoadout('gx4',options(c));assert.ok(other.items.every(item=>item.enhancement===7&&!item.emeralds.length));
 for(const item of fresh.items){assert.equal(item.owner_id,undefined);assert.equal(item.token,undefined);}
 assert.throws(()=>catalog.buildLoadout('unknown',options(c)),/Bilinmeyen/);
});
