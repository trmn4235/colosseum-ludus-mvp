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

function sceneDocument(){
 function element(tag){return {tag,children:[],dataset:{},attributes:{},listeners:{},style:{setProperty(){}},
  append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},
  querySelector(selector){return this.children.find(node=>selector==='.'+node.className)||null;},
  setAttribute(name,value){this.attributes[name]=value;},addEventListener(name,callback){this.listeners[name]=callback;}};}
 const ids=Object.fromEntries(['storyResultPrevious','storyResultLineup','storyResultImage','storyResultLineupImage'].map(id=>[id,element(id.includes('Image')?'img':'div')]));
 return {getElementById:id=>ids[id],createElement:element,ids};
}
function identities(units){return Array.from(units,unit=>[unit.kind,unit.key,unit.name,unit.art,unit.loadout,unit.champion]);}
function rendered(doc,id){return doc.ids[id].querySelector('.story-lineup-roster').children;}

test('After 13 and 14 wins, the exact waiting team moves right to left with defeated art and the next team replaces it',()=>{
 const chapters=weekly.chaptersFor(START),doc=sceneDocument();
 const state13={chapter:chapters[12],next:chapters[13],won:true},first=lineup.showResult(doc,state13);
 assert.deepEqual(identities(first.previous),identities(lineup.roster(chapters[12])));
 assert.deepEqual(identities(first.next),identities(lineup.roster(chapters[13])));
 assert.equal(doc.ids.storyResultPrevious.dataset.lineupChapter,'13');assert.equal(doc.ids.storyResultLineup.dataset.lineupChapter,'14');
 assert.equal(doc.ids.storyResultPrevious.dataset.lineupState,'defeated');assert.equal(doc.ids.storyResultLineup.dataset.lineupState,'standing');
 for(const picture of rendered(doc,'storyResultPrevious'))assert.match(picture.src,/arena-sisi-v318\/defeated\//);
 for(const picture of rendered(doc,'storyResultLineup'))assert.match(picture.src,/arena-sisi-v317\/units\//);
 const rightImages=rendered(doc,'storyResultLineup'),leftImages=rendered(doc,'storyResultPrevious');
 lineup.showResult(doc,{...state13,saved:true});
 assert.equal(rendered(doc,'storyResultLineup'),rightImages,'receipt repaint preserves existing image nodes');
 assert.equal(rendered(doc,'storyResultPrevious'),leftImages,'completed team does not reload on settlement');
 const second=lineup.showResult(doc,{chapter:chapters[13],next:chapters[14],won:true});
 assert.deepEqual(identities(second.previous),identities(first.next),'stage14 waiting identities become stage14 defeated identities');
 assert.deepEqual(identities(second.next),identities(lineup.roster(chapters[14])));
 assert.equal(doc.ids.storyResultPrevious.dataset.lineupChapter,'14');assert.equal(doc.ids.storyResultLineup.dataset.lineupChapter,'15');
 assert.ok(second.previous.every(unit=>unit.pose==='defeated'));assert.ok(second.next.every(unit=>unit.pose==='standing'));
});

test('Defeated animal and special-warrior teams preserve every real opponent and role',()=>{
 const chapters=weekly.chaptersFor(START),doc=sceneDocument();
 for(const kind of ['animal','gx','elite','archer','javelin']){
  const chapter=chapters.find(ch=>ch.enemies.some(unit=>unit.kind===kind));assert.ok(chapter,kind);
  const shown=lineup.showResult(doc,{chapter,next:chapters[chapter.id]||null,won:true});
  assert.deepEqual(identities(shown.previous),identities(lineup.roster(chapter)));
  assert.equal(rendered(doc,'storyResultPrevious').length,chapter.enemies.length);
  assert.ok(shown.previous.filter(unit=>unit.kind===kind).every(unit=>unit.pose==='defeated'&&unit.src.includes('/defeated/')));
 }
});

test('Losses do not depict a defeated enemy; final, cancelled and unknown-new-week results do not invent a next team',()=>{
 const chapters=weekly.chaptersFor(START),doc=sceneDocument(),chapter=chapters[13];
 const loss=lineup.showResult(doc,{chapter,next:chapter,won:false});
 assert.ok(loss.previous.every(unit=>unit.pose==='standing'));assert.deepEqual(identities(loss.previous),identities(loss.next));
 const final=lineup.showResult(doc,{chapter:chapters[199],next:null,won:true,final:true});
 assert.ok(final.previous.length>0);assert.ok(final.previous.every(unit=>unit.pose==='defeated'));assert.equal(final.next.length,0);
 const cancelled=lineup.showResult(doc,{chapter,next:chapters[14],won:true,cancelled:true});
 assert.ok(cancelled.previous.every(unit=>unit.pose==='standing'));assert.equal(cancelled.next.length,0);
 const changed=lineup.showResult(doc,{chapter,next:null,won:true,changedWeek:true});assert.equal(changed.next.length,0);
 const fresh=weekly.chaptersFor(START+WEEK)[0],known=lineup.showResult(doc,{chapter,next:fresh,won:true,changedWeek:true});
 assert.deepEqual(identities(known.previous),identities(lineup.roster(chapter)));assert.deepEqual(identities(known.next),identities(lineup.roster(fresh)));
});

test('Both poses have shipped optimized WebP art for every human and animal type',()=>{
 const assets=new Set();
 for(const chapter of weekly.chaptersFor(START))for(const unit of lineup.roster(chapter,{defeated:true}))assets.add(unit.src);
 assert.equal(assets.size,18);
 for(const asset of assets){
  const bytes=fs.readFileSync(path.join(root,asset));assert.ok(bytes.length>1000,asset);
  assert.equal(bytes.toString('ascii',0,4),'RIFF',asset);assert.equal(bytes.toString('ascii',8,12),'WEBP',asset);
 }
});
