'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),appearance=require('../gladiator-appearance-v320.js'),exercise=require('../gladiator-exercise-v46.js');
const files=['arena.html','savas.html','multiplayer.html','ranked-gladiator-runtime-v253.js','caravan-core-v126.js'];
const read=file=>fs.readFileSync(path.join(root,file),'utf8'),plain=value=>JSON.parse(JSON.stringify(value));
const stats={health:70,stamina:60,strength:55,defense:50,agility:45,speed:65};
function loadout(file,normalize=true){
 const source=read(file),start=source.indexOf('var LudusLoadout={apply(f,g,items){'),end=source.indexOf('}};',start)+3;
 assert(start>=0&&end>start,file+' loadout must exist');
 const c=vm.createContext({LudusExercise:exercise,ArenaClasses:{secutor:{stats}},...(normalize?{GladiatorAppearance:appearance}:{})});
 vm.runInContext(source.slice(start,end),c,{filename:file});return c;
}
const record=()=>({id:'fighter-a',name:'TİTUS',class:'secutor',overall:67,level:11,stat_version:46,
 base_stats:Object.fromEntries(exercise.attributes.map(([key],i)=>[key,40+i*5])),
 appearance:{height:183,weight:.87,muscle:.93,bodyType:'custom',hair:'braid',beard:'goatee',hairColor:'#211b18',beardColor:'#ded9d0'},appearance_revision:8});
const equipment=[{id:'sword',kind:'weapon',model:'gladius',equipped_slot:'main_hand',enhancement:4,base_stats:{strength:7}},{id:'helmet',kind:'helmet',model:'roman',equipped_slot:'helmet'}];
const strip=f=>Object.fromEntries(Object.entries(plain(f)).filter(([key])=>!['appearance','appearanceRevision','gladiatorId'].includes(key)));
for(const file of files)test(file+': cosmetic snapshots are cloned and do not alter stats or gear',()=>{
 const c=loadout(file),g=record(),original=plain(g),a={type:'secutor'},b={type:'secutor'};
 c.LudusLoadout.apply(a,g,equipment);c.LudusLoadout.apply(b,{...g,appearance:{height:170,weight:0,muscle:0,hair:'bald',beard:'clean'}},equipment);
 assert.deepEqual(plain(a.appearance),appearance.normalize(g.appearance));assert.equal(a.appearanceRevision,8);assert.equal(a.gladiatorId,g.id);
 assert.deepEqual(strip(a),strip(b),'body dimensions and muscle cosmetics cannot influence calculations');
 assert.equal(a.weapon,'gladius');assert.equal(a.helmetModel,'roman');assert.equal(a.name,g.name);assert.deepEqual(g,original,'source snapshot is immutable');
 a.appearance.hair='short';assert.equal(g.appearance.hair,'braid');assert.equal(b.appearance.hair,'bald');
 c.LudusLoadout.apply(a,{...g,appearance:undefined,appearance_revision:undefined},[]);
 assert.deepEqual(plain(a.appearance),appearance.normalize({}));assert.equal(a.appearanceRevision,0);assert.equal(a.weapon,null,'new snapshot clears prior gear');
});
test('headless Edge Function copies stay identical and clone cosmetics without browser normalizer',()=>{
 const source=read('caravan-core-v126.js');
 for(const name of ['caravan-combat-v126','caravan-defense-v230','bot-runner-v233'])assert.equal(read('supabase/functions/'+name+'/caravan-core-v126.js'),source,name+' byte parity');
 const c=loadout('caravan-core-v126.js',false),g=record(),f={type:'secutor'};
 c.LudusLoadout.apply(f,g,equipment);assert.deepEqual(plain(f.appearance),g.appearance);f.appearance.hair='bald';assert.equal(g.appearance.hair,'braid');
});
test('ranked lineup passes nested cosmetics to model and retains equipment envelope',async()=>{
 const c=loadout('ranked-gladiator-runtime-v253.js'),created=[],fighters=[],disposed=[];
 class Scene{add(){}remove(){}}
 class Light{constructor(){this.position={set(){}};}}
 class Box{union(){return this;}applyMatrix4(){return this;}}
 Object.assign(c,{console,THREE:{Scene,OrthographicCamera:class{},HemisphereLight:Light,DirectionalLight:Light,Box3:Box},
  ArenaCreateRenderer:()=>({setClearColor(){},dispose(){}}),RomanVisualAssets:{environment(){}},
  ImportedGladiator:{load:async()=>{},create:(id,type,source,elite,cosmetics)=>{const model={root:{updateMatrixWorld(){},traverseVisible(){}},teamMark:{}};created.push({cosmetics,model});return model;},animate:f=>{if(!fighters.includes(f))fighters.push(f);},dispose:model=>disposed.push(model)},
  ArenaCombat:class{reset(){this.fighters=[{type:'secutor'}];return this;}},LudusEquipmentCatalog:{entry:()=>null},
  document:{hidden:false,addEventListener(){},removeEventListener(){}},window:{addEventListener(){},removeEventListener(){}},
  requestAnimationFrame:()=>1,cancelAnimationFrame(){},ResizeObserver:class{observe(){}disconnect(){}}});
 vm.runInContext(read('ranked-lineup-v253.js'),c,{filename:'ranked-lineup-v253.js'});
 const status={},lineup=c.RankedLineup.create({},status),g=record(),envelope={gladiator:g,items:equipment};
 await lineup.update([{user_id:'owner-a',gladiator_id:g.id,appearance:envelope}]);
 assert.equal(status.textContent,'');assert.equal(created.length,1);assert.deepEqual(created[0].cosmetics,g.appearance);
 assert.deepEqual(plain(fighters[0].appearance),appearance.normalize(g.appearance));assert.equal(fighters[0].weapon,'gladius');
 assert.deepEqual(Object.keys(envelope).sort(),['gladiator','items'],'top-level appearance remains equipment envelope');
 await lineup.update([{user_id:'owner-a',gladiator_id:g.id,appearance:{...envelope,gladiator:{...g,appearance:{...g.appearance,hair:'bald'},appearance_revision:9}}}]);
 assert.equal(created.length,2);assert.equal(created[1].cosmetics.hair,'bald');assert.equal(disposed.length,1,'changed cosmetics rebuild only current visual');lineup.dispose();
});
