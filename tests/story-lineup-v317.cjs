'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function browserCatalogue(){
 const context=vm.createContext({});
 for(const file of ['story-gx-v302.js','story-season-v303.js','story-weekly-v305.js','story-result-lineup-v317.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
 return context;
}
const context=browserCatalogue(),lineup=context.StoryLineupV317,weekly=context.StoryWeeklyV305,season=context.StorySeasonV303,gx=context.StoryGXV302;
const START=Date.parse('2026-11-29T21:00:00.000Z'),WEEK=7*86400000;

test('Arena Sisi uses the real GX classes and canonical keys, including axe GX3 and breaker GX4',()=>{
 assert.deepEqual(Array.from(gx.definitions,x=>x.key),['gx1','gx2','gx3','gx4','gx5']);
 for(const definition of gx.definitions){
  const unit={kind:'gx',key:definition.key,loadout:definition.key,name:definition.name},visual=lineup.describe(unit);
  assert.equal(visual.art,definition.class,definition.key+' must use its combat class');
  assert.equal(visual.key,definition.key);assert.equal(visual.name,definition.name);
  assert.equal(visual.art,season.presets[definition.key].class,'Story preset and combat definition agree');
 }
});

test('Arena Sisi preserves each actual weekly roster, champion and order for all eight 200-match schedules',()=>{
 const sizes=new Set(),seenKinds=new Set();
 for(let week=0;week<8;week++)for(const chapter of weekly.chaptersFor(START+week*WEEK)){
  // No injected presets: this uses the same browser globals as arena.html.
  const result=lineup.roster(chapter);assert.equal(result.length,chapter.enemies.length);sizes.add(result.length);
  result.forEach((visual,index)=>{
   const unit=chapter.enemies[index];seenKinds.add(unit.kind);
   assert.equal(visual.kind,unit.kind);assert.equal(visual.key,unit.key);assert.equal(visual.name,unit.name);
   assert.equal(visual.champion,!!unit.champion);assert.equal(visual.loadout,unit.loadout||'');
   const expected=unit.kind==='animal'?unit.key:unit.kind==='archer'?'archer':unit.kind==='javelin'?'javelin':season.presets[unit.loadout].class;
   assert.equal(visual.art,expected,`week ${week}, stage ${chapter.id}, ${unit.key}`);
  });
  assert.equal(result.filter(unit=>unit.champion).length,1,'Exactly the catalogue champion stays marked');
 }
 assert.deepEqual([...sizes].sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9,10]);
 assert.deepEqual([...seenKinds].sort(),['animal','archer','class','elite','gx','javelin']);
});

test('archer and javelin have distinct role art; all selected sprites and class fallbacks are real local WebP files',()=>{
 const archer=lineup.describe({kind:'archer',key:'archer',loadout:'archer'}),javelin=lineup.describe({kind:'javelin',key:'javelin',loadout:'javelin'});
 assert.equal(archer.art,'archer');assert.equal(javelin.art,'javelin');assert.notEqual(archer.src,javelin.src);
 const images=new Set(),fallbacks=new Set();
 for(const chapter of weekly.chaptersFor(START))for(const visual of lineup.roster(chapter)){
  images.add(visual.src);if(visual.fallback)fallbacks.add(visual.fallback);
 }
 assert.equal(images.size,18,'Nine human roles and nine actual animal models');
 for(const asset of new Set([...images,...fallbacks])){
  const bytes=fs.readFileSync(path.join(root,asset));assert.ok(bytes.length>1000,asset+' must not be an empty render');
  assert.equal(bytes.toString('ascii',0,4),'RIFF',asset);assert.equal(bytes.toString('ascii',8,12),'WEBP',asset);
 }
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/arena-sisi-v317/units/animal-source-manifest.json'),'utf8'));
 assert.equal(manifest.files.length,9);assert.ok(manifest.files.every(file=>images.has(file.path)));
 assert.ok(!fs.readdirSync(path.join(root,'assets/arena-sisi-v317/units')).some(file=>file.endsWith('.png')),'Only optimized final sprites are shipped');
});

test('completed or absent route has no fabricated next opponent',()=>{
 assert.equal(lineup.roster(null).length,0);assert.equal(lineup.roster(undefined).length,0);assert.equal(lineup.roster({enemies:[]}).length,0);
});
