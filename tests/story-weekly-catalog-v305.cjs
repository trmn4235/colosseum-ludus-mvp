'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const weekly=require('../story-weekly-v305.js'),source=require('../story-season-v303.js'),visuals=require('../item-visuals-v199.js');
const START=Date.parse('2026-11-29T21:00:00.000Z'),WEEK=7*86400000;
const species=['lion','tiger','jaguar','elephant','boar','bear','rhino','hyena','crocodile'].sort();
const offhandWeapons=new Set(['net','whip','scissor']);
const allUnits=chapters=>chapters.flatMap(chapter=>[...chapter.allies,...chapter.enemies]);
const gearKind=(slot,model)=>slot==='weapon'||slot==='shield'&&offhandWeapons.has(model)?'weapon':slot;

test('Istanbul Monday midnight is the shared weekly boundary, including year changes and the eight-theme cycle',()=>{
 const before=weekly.week('2026-11-29T20:59:59.999Z'),after=weekly.week('2026-11-29T21:00:00.000Z');
 assert.equal(before.id,'2026-11-23');assert.equal(before.themeIndex,7);
 assert.equal(after.id,'2026-11-30');assert.equal(after.themeIndex,0);assert.equal(after.seed,0);
 assert.equal(after.startsAt,'2026-11-29T21:00:00.000Z');assert.equal(after.endsAt,'2026-12-06T21:00:00.000Z');
 assert.deepEqual(weekly.week('2026-12-02T14:30:00+03:00'),after);
 assert.deepEqual(weekly.week({week_id:'2026-11-30'}),after);
 assert.deepEqual(weekly.week(new Date(START)),after);
 assert.deepEqual(weekly.week({id:after.id,seed:999,themeIndex:7}),after,'Client-supplied seed and theme do not override the calendar.');
 for(let offset=0;offset<16;offset++)assert.equal(weekly.week(START+offset*WEEK).themeIndex,offset%8);
 assert.equal(weekly.week('2027-01-03T20:59:59.999Z').id,'2026-12-28');
 assert.equal(weekly.week('2027-01-03T21:00:00.000Z').id,'2027-01-04');
 assert.throws(()=>weekly.week('not-a-date'),TypeError);
});

test('city ranges cover exactly 200 continuous stages and Capua carries the requested 1.18 champion factor',()=>{
 assert.deepEqual(weekly.cities.map(city=>city.id),['capua','ostia','korint','efes','antakya','iskenderiye','kartaca','roma']);
 assert.deepEqual(weekly.cities.map(city=>city.multiplier),[1.18,1.22,1.26,1.30,1.34,1.38,1.44,1.50]);
 assert.deepEqual(weekly.cities.map(city=>[city.from,city.to]),[[1,18],[19,42],[43,67],[68,93],[94,120],[121,147],[148,174],[175,200]]);
 assert.equal(weekly.cityFor(1),weekly.cityById('capua'));assert.equal(weekly.cityFor(190),weekly.cityById('roma'));
 for(let id=1;id<=200;id++)assert.equal(weekly.cities.filter(city=>id>=city.from&&id<=city.to).length,1);
 for(const invalid of [0,201,1.5,'unknown',null])assert.equal(weekly.cityFor(invalid),null);
 assert.equal(weekly.cityById('unknown'),null);
});

test('all eight weekly schedules have variable early and late team sizes, three opening duels, and a small team at stage190',()=>{
 for(let offset=0;offset<8;offset++){
  const current=weekly.week(START+offset*WEEK),chapters=weekly.chaptersFor(current);
  assert.equal(chapters.length,200);assert.deepEqual(chapters.map(c=>c.id),Array.from({length:200},(_,i)=>i+1));
  for(const chapter of chapters){
   assert.equal(chapter.weekId,current.id);assert.equal(chapter.theme,current.theme);
   assert.equal(chapter.playerCount,chapter.allies.length+1);assert.equal(chapter.enemyCount,chapter.enemies.length);
   assert.ok(chapter.playerCount>=1&&chapter.playerCount<=10);assert.ok(chapter.enemyCount>=1&&chapter.enemyCount<=10);
   assert.ok(chapter.allies.length+chapter.enemies.length+1<=20);
  }
  assert.deepEqual(chapters.slice(0,3).map(c=>[c.playerCount,c.enemyCount]),[[1,1],[1,1],[1,1]]);
  assert.ok(chapters[189].playerCount===2||chapters[189].playerCount===3);assert.equal(chapters[189].enemyCount,chapters[189].playerCount);
  for(const slice of [chapters.slice(3,50),chapters.slice(150)]){
   assert.ok(slice.some(c=>c.playerCount<=2));assert.ok(slice.some(c=>c.playerCount>=8));
  }
  assert.ok(chapters.some(c=>c.playerCount===10&&c.enemyCount===10),'A large match can occur without making every late encounter large.');
  assert.ok(chapters.slice(150).some(c=>c.playerCount===1),'Late duels remain possible.');
 }
});

test('every five consecutive stages contain exactly one additional enemy, independent of city boundaries and themes',()=>{
 for(let offset=0;offset<8;offset++){
  const chapters=weekly.chaptersFor(START+offset*WEEK);
  assert.equal(chapters.filter(c=>c.enemyCount===c.playerCount+1).length,40);
  for(let start=0;start<200;start+=5){
   const block=chapters.slice(start,start+5);
   assert.equal(block.filter(c=>c.enemyCount===c.playerCount+1).length,1,`week${offset}, stages${start+1}–${start+5}`);
   assert.equal(block.filter(c=>c.enemyCount===c.playerCount).length,4);
  }
 }
});

test('every match has exactly one human city champion; only that unit receives the champion metadata',()=>{
 for(let offset=0;offset<8;offset++)for(const chapter of weekly.chaptersFor(START+offset*WEEK)){
  const champions=chapter.enemies.filter(unit=>unit.champion);
  assert.equal(champions.length,1,`${offset}:${chapter.id}`);assert.notEqual(champions[0].kind,'animal');
  assert.equal(champions[0],chapter.enemies[chapter.champion.enemyIndex]);
  assert.equal(champions[0].champion,chapter.champion);assert.equal(weekly.championFor(chapter),chapter.champion);
  assert.equal(chapter.champion.cityId,chapter.city.id);assert.equal(chapter.champion.cityName,chapter.city.name);
  assert.equal(chapter.champion.multiplier,chapter.city.multiplier);
  assert.ok(chapter.champion.title.includes(chapter.city.name));assert.equal(chapter.champion.name,champions[0].name);
  assert.ok(chapter.allies.every(unit=>!unit.champion),'Player allies do not inherit the opposing city buff.');
 }
 assert.equal(weekly.championFor(null),null);
});

test('each species appears once per hundred, in animal parties of two or three with only approved human escorts',()=>{
 for(let offset=0;offset<8;offset++){
  const chapters=weekly.chaptersFor(START+offset*WEEK),animals=chapters.filter(c=>c.enemies.some(u=>u.kind==='animal'));
  assert.equal(animals.length,18);
  assert.deepEqual(animals.map(c=>c.id),[11,22,33,44,55,66,77,88,100,111,122,133,144,155,166,177,188,200]);
  for(const from of [1,101])assert.deepEqual(animals.filter(c=>c.id>=from&&c.id<from+100).map(c=>c.enemies.find(u=>u.kind==='animal').key).sort(),species);
  for(const chapter of animals){
   assert.ok(chapter.enemies.length===2||chapter.enemies.length===3);assert.equal(chapter.enemies.filter(u=>u.kind==='animal').length,1);
   assert.equal(chapter.allies.filter(u=>u.kind==='animal').length,0);
   for(const escort of chapter.enemies.filter(u=>u.kind!=='animal'))assert.ok(escort.kind==='archer'||escort.kind==='javelin'||escort.kind==='gx'&&escort.key==='gx5');
  }
  const escorts=new Set(animals.flatMap(c=>c.enemies.filter(u=>u.kind!=='animal').map(u=>u.kind)));
  assert.deepEqual([...escorts].sort(),['archer','gx','javelin']);
 }
});

test('all five GX fight on either side at exactly +7, while regular equipment improves independently of roster size',()=>{
 for(let offset=0;offset<8;offset++){
  const chapters=weekly.chaptersFor(START+offset*WEEK);
  for(const side of ['allies','enemies'])assert.deepEqual([...new Set(chapters.flatMap(c=>c[side]).filter(u=>u.kind==='gx').map(u=>u.key))].sort(),['gx1','gx2','gx3','gx4','gx5']);
  for(const chapter of chapters){
   const sides=chapter.allies.filter(u=>u.kind==='gx').map(u=>u.key);
   for(const unit of [...chapter.allies,...chapter.enemies]){
    if(unit.kind==='gx')assert.equal(unit.upgrade,7);
    else if(unit.kind==='animal')assert.equal(unit.upgrade,0);
    else assert.equal(unit.upgrade,[1,2,3,4,5,6,7,7,8,9][Math.floor((chapter.id-1)/20)]);
   }
   assert.ok(chapter.enemies.filter(u=>u.kind==='gx').every(u=>!sides.includes(u.key)),'One named GX cannot fight against his own duplicate.');
  }
  assert.ok(chapters[189].enemies.some(u=>u.kind==='gx'||u.upgrade===9));
 }
});

test('all 40 authored season models and all 25 presets remain represented in every weekly route',()=>{
 // New independently obtainable armor does not rewrite the approved season presets.
 const laterItems=new Set(['medusa_helmet','medusa_chest','medusa_manica','medusa_greaves']);
 const equipment=Object.values(visuals.records).filter(row=>row.kind!=='supply'&&!laterItems.has(row.model));assert.equal(equipment.length,40);
 for(let offset=0;offset<8;offset++){
  const used=new Set(),presets=new Set();
  for(const unit of allUnits(weekly.chaptersFor(START+offset*WEEK))){
   if(unit.kind==='animal'){assert.equal(unit.loadout,null);continue;}
   const preset=source.presets[unit.loadout];assert.ok(preset,unit.loadout);presets.add(unit.loadout);
   if(unit.kind==='class')assert.equal(unit.key,preset.class);
   for(const [slot,model]of Object.entries(preset.slots))if(model)used.add(gearKind(slot,model)+':'+model);
  }
  assert.deepEqual([...presets].sort(),Object.keys(source.presets).sort());
  for(const item of equipment)assert.ok(used.has(item.kind+':'+item.model),`week${offset} omits ${item.name}`);
 }
});

test('catalog is immutable, deterministic per week, varies between weeks and leaves the original local season untouched',()=>{
 const original=JSON.stringify(source),a=weekly.chaptersFor(START),b=weekly.chaptersFor(START+100000),next=weekly.chaptersFor(START+WEEK);
 assert.equal(a,b);assert.notDeepEqual(a.map(c=>[c.playerCount,c.enemies.map(u=>u.key)]),next.map(c=>[c.playerCount,c.enemies.map(u=>u.key)]));
 assert.equal(JSON.stringify(source),original);assert.equal(source.get(190).allies.length,3);
 assert.ok(Object.isFrozen(a)&&Object.isFrozen(a[0])&&Object.isFrozen(a[0].enemies[0])&&Object.isFrozen(a[0].champion));
 const view=weekly.forWeek(START);assert.equal(view.get(190),a[189]);assert.equal(view.presets,source.presets);assert.equal(view.week.id,'2026-11-30');
 for(const value of [0,-1,201,1.5,'unknown',NaN,null,undefined]){assert.equal(weekly.get(value,START),null);assert.equal(view.get(value),null);}
 for(const chapter of a){assert.ok(chapter.sourceTitle);assert.ok(chapter.sourceBriefing);assert.ok(chapter.briefing.includes(chapter.champion.name));assert.ok(chapter.briefing.includes(chapter.city.name));}
 assert.equal(new Set(a.map(c=>c.title)).size,200);
});

test('browser UMD contract resolves the existing catalog without Node globals',()=>{
 const context=vm.createContext({});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../story-season-v303.js'),'utf8'),context);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../story-weekly-v305.js'),'utf8'),context);
 assert.equal(context.StoryWeeklyV305.get(1,'2026-11-30').champion.multiplier,1.18);
 assert.equal(context.StorySeasonV303.get(190).allies.length,3);
 assert.equal(context.StoryWeeklyV305.get(190,'2026-11-30').allies.length,1);
});

// The result illustration must stay tied to the canonical weekly opponents.
require('./story-lineup-v317.cjs');
