'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const season=require('../story-season-v303.js'),visuals=require('../item-visuals-v199.js'),gx=require('../story-gx-v302.js');
const root=path.resolve(__dirname,'..');
const classes=new Set(['murmillo','thraex','hoplomachus','secutor','retiarius','provocator','scissor']);
const kinds=new Set(['class','gx','elite','archer','javelin','animal']);
const offhandWeapons=new Set(['net','whip','scissor']);
const pieceKind=(slot,model)=>slot==='weapon'||slot==='shield'&&offhandWeapons.has(model)?'weapon':slot;
const allUnits=()=>season.chapters.flatMap(chapter=>[...chapter.allies,...chapter.enemies]);
const signature=chapter=>[chapter.allies,chapter.enemies].map(team=>team.map(unit=>[unit.kind,unit.key,unit.loadout,unit.upgrade].join(':')).sort().join(',')).join('|');

test('200 authored encounters have contiguous IDs, valid lookup, distinct actual team builds, and complete Turkish briefing',()=>{
 assert.equal(season.chapters.length,200);assert.equal(season.acts.length,10);
 assert.deepEqual(season.chapters.map(row=>row.id),Array.from({length:200},(_,i)=>i+1));
 assert.equal(new Set(season.chapters.map(row=>row.title)).size,200);
 assert.equal(new Set(season.chapters.map(signature)).size,200,'Different names alone cannot make a different encounter.');
 for(const chapter of season.chapters){
  assert.equal(season.get(chapter.id),chapter);assert.equal(chapter.act,Math.floor((chapter.id-1)/20)+1);
  for(const field of ['title','briefing','objective','hint'])assert.ok(typeof chapter[field]==='string'&&chapter[field].trim().length>=4,`${chapter.id}:${field}`);
  assert.equal(chapter.objective,'Rakip takımın bütün savaşçılarını yen.');
  assert.ok(chapter.enemies.length>0);assert.ok(1+chapter.allies.length+chapter.enemies.length<=10);
 }
 for(const value of [0,-1,201,1.5,'unknown',NaN,null,undefined])assert.equal(season.get(value),null);
 assert.equal(season.get('1'),season.chapters[0]);
 assert.equal(season.chapters[0].allies.length,0);assert.equal(season.chapters[0].enemies.length,1);
 assert.equal(season.chapters[0].enemies[0].kind,'class');
 assert.ok(Object.isFrozen(season.chapters));assert.ok(Object.isFrozen(season.chapters[0].enemies[0]));
});

test('each of nine animal species appears exactly once per hundred chapters, with approved escorts in groups of two or three',()=>{
 const encounters=season.chapters.filter(c=>[...c.allies,...c.enemies].some(u=>u.kind==='animal'));
 const species=['lion','tiger','jaguar','elephant','boar','bear','rhino','hyena','crocodile'];
 assert.equal(encounters.length,18);
 assert.deepEqual(encounters.map(c=>c.id),[11,22,33,44,55,66,77,88,100,111,122,133,144,155,166,177,188,200]);
 for(const first of [1,101]){
  const block=encounters.filter(c=>c.id>=first&&c.id<first+100);
  assert.equal(block.length,9);
  assert.deepEqual(block.map(c=>c.enemies.find(u=>u.kind==='animal').key).sort(),[...species].sort());
 }
 assert.equal(season.get(100).enemies.find(u=>u.kind==='animal').key,'lion');
 assert.equal(season.get(200).enemies.find(u=>u.kind==='animal').key,'elephant');
 for(const chapter of encounters){
  assert.equal(chapter.allies.filter(u=>u.kind==='animal').length,0);
  assert.equal(chapter.enemies.filter(u=>u.kind==='animal').length,1);
  assert.ok(chapter.enemies.length===2||chapter.enemies.length===3);
  for(const escort of chapter.enemies.filter(u=>u.kind!=='animal'))assert.ok(escort.kind==='archer'||escort.kind==='javelin'||escort.kind==='gx'&&escort.key==='gx5');
 }
 assert.ok(encounters.some(c=>c.enemies.some(u=>u.key==='gx5')));
 assert.ok(encounters.some(c=>c.enemies.some(u=>u.kind==='javelin')));
 assert.ok(encounters.some(c=>c.enemies.some(u=>u.kind==='archer')));
 assert.ok(encounters.some(c=>c.enemies.length===2));
 assert.ok(encounters.some(c=>c.enemies.length===3));
});

test('every deployed unit uses a canonical class and supported role; every loadout resolves to real current equipment',()=>{
 const seenRoles=new Set(),seenClasses=new Set();
 for(const unit of allUnits()){
  assert.ok(kinds.has(unit.kind));seenRoles.add(unit.kind);
  assert.ok(Number.isInteger(unit.upgrade)&&unit.upgrade>=0&&unit.upgrade<=9);
  if(unit.kind==='animal'){assert.equal(unit.loadout,null);assert.equal(unit.upgrade,0);continue;}
  const preset=season.presets[unit.loadout];assert.ok(preset,`${unit.kind}:${unit.key} has no preset`);assert.ok(classes.has(preset.class));
  assert.deepEqual(Object.keys(preset.slots).sort(),['weapon','shield','helmet','chest','gloves','legs'].sort());
  if(unit.kind==='class'){assert.equal(unit.key,preset.class);seenClasses.add(unit.key);}
  if(unit.kind==='elite')assert.ok(['victor','legatus','imperator','hoplite'].includes(unit.key));
  if(unit.kind==='archer'){assert.equal(preset.slots.weapon,null);assert.equal(preset.slots.shield,null);}
  if(unit.kind==='javelin')assert.equal(preset.slots.weapon,'spear');
  for(const [slot,model]of Object.entries(preset.slots)){
   if(model===null){assert.equal(unit.kind,'archer');assert.ok(['weapon','shield'].includes(slot));continue;}
   const kind=pieceKind(slot,model),record=Object.values(visuals.records).find(row=>row.kind===kind&&row.model===model);
   assert.ok(record,`${unit.loadout} ${kind}:${model} is not canonical`);assert.ok(fs.statSync(path.join(root,record.icon)).size>0);
  }
 }
 assert.deepEqual([...seenClasses].sort(),[...classes].sort());assert.deepEqual([...seenRoles].sort(),[...kinds].sort());
});

test('all 40 V303 wearable/weapon items appear on actual season teams; arena-only pit props stay outside Story',()=>{
 const used=new Set(),presetsUsed=new Set;
 for(const unit of allUnits())if(unit.loadout){presetsUsed.add(unit.loadout);for(const [slot,model]of Object.entries(season.presets[unit.loadout].slots))if(model)used.add(pieceKind(slot,model)+':'+model);}
 // V321 adds independently obtainable armor without rewriting the authored season.
 const laterItems=new Set(['medusa_helmet','medusa_chest','medusa_manica','medusa_greaves']);
 const equipment=Object.values(visuals.records).filter(row=>row.kind!=='supply'&&!laterItems.has(row.model));assert.equal(equipment.length,40);
 for(const record of equipment)assert.ok(used.has(record.kind+':'+record.model),`${record.name} never appears in a chapter`);
 assert.deepEqual([...presetsUsed].sort(),Object.keys(season.presets).sort());
 const catalogContext=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(root,'equipment-catalog-v167.js'),'utf8'),catalogContext);
 for(const row of Object.values(catalogContext.LudusEquipmentCatalog.records).filter(row=>row.venue==='pit'))assert.ok(!used.has(row.kind+':'+row.id));
 assert.ok(allUnits().some(unit=>unit.kind==='archer'),'The bow remains an actual archer role rather than a fake melee equipment item.');
});

test('all five GX keep the exact approved six-piece +7 outfits on either team',()=>{
 const deployed=new Set;
 const slots={main_hand:'weapon',off_hand:'shield',helmet:'helmet',chest:'chest',gloves:'gloves',legs:'legs'};
 for(const unit of allUnits().filter(unit=>unit.kind==='gx')){
  deployed.add(unit.key);assert.equal(unit.upgrade,7);
  const definition=gx.definitions.find(row=>row.key===unit.key),preset=season.presets[unit.loadout];assert.ok(definition);
  assert.equal(preset.class,definition.class);
  assert.deepEqual(preset.slots,Object.fromEntries(definition.equipment.map(piece=>[slots[piece.slot],piece.model])));
 }
 assert.deepEqual([...deployed].sort(),['gx1','gx2','gx3','gx4','gx5']);
 for(const side of ['allies','enemies']){
  const sideGX=new Set(season.chapters.flatMap(chapter=>chapter[side]).filter(unit=>unit.kind==='gx').map(unit=>unit.key));
  assert.deepEqual([...sideGX].sort(),['gx1','gx2','gx3','gx4','gx5'],`Every GX must appear among ${side}.`);
 }
});
