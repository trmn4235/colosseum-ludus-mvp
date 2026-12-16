/* Execute the actual Ludus account/roster/editor glue with isolated account rows.
 * The resident smoke uses the real Male Muscle GLB and CPU rig, not a fake model.
 */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{execFileSync}=require('node:child_process');
const appearance=require('../gladiator-appearance-v320.js'),exercise=require('../gladiator-exercise-v46.js');
const {rigRuntime}=require('./performance-v84.cjs');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8'),source=read('ludus.html'),plain=value=>JSON.parse(JSON.stringify(value));
function between(text,start,end){const a=text.indexOf(start),b=text.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,'production glue markers: '+start);return text.slice(a,b);}
const residentSource=between(source,'function residentState(g,i){','async function loadResidents()');
const loadSource=between(source,'async function loadResidents(){',"$('residentStatus').onclick=loadResidents;");
const profileSource=between(source,'function updateResidentProfile(g,row){','async function refreshTraining()');
const accountRows=between(source,'for(const old of roster){scene.remove(old.body);old.label.remove();}','const stoneWallet=');
const entrySource=between(source,'let customizingGladiator=null;','const courtyardTrainingProps=');
function row(overrides={}){return {id:'gladiator-a',owner_id:'owner-a',name:'TITUS',class:'murmillo',overall:61.5,level:7,status:'available',base_stats:exercise.profile('murmillo'),appearance:appearance.normalize({height:182,hair:'braid',beard:'goatee'}),appearance_revision:4,...overrides};}
function makeContext(extra={}){
 const c=vm.createContext({GladiatorAppearance:appearance,LudusExercise:exercise,console:{warn(){},log(){},error(){}},...extra});
 vm.runInContext(read('owner-three-r160.js'),c);c.T=c.THREE;c.scene=new c.T.Scene();
 c.roster=[];c.residentHomeFrontZ=6;c.labels=[];c.label=text=>{const label={textContent:text,hidden:false,removed:false,remove(){this.removed=true;}};c.labels.push(label);return label;};c.showGladiator=()=>{};
 c.ArenaClasses={murmillo:{weapon:'gladius',shield:true,armor:true},retiarius:{weapon:'trident',net:true}};
 vm.runInContext(read('gladiator-profile-v320.js'),c);vm.runInContext(residentSource,c);
 return c;
}
function reloadRows(c,records,items=[]){c.g={data:records};c.items={data:items};vm.runInContext(accountRows,c);return c.roster;}

test('authenticated row construction and resident state retain per-gladiator saved identity through reload',()=>{
 const c=makeContext(),a=row(),b=row({id:'gladiator-b',name:'LUCIUS',class:'retiarius',appearance:appearance.normalize({hair:'bald',height:170}),appearance_revision:9});
 const inventory=[{id:'sword-a',equipped_by:a.id,equipped_slot:'main_hand',model:'gladius'},{id:'spear-b',equipped_by:b.id,equipped_slot:'main_hand',model:'trident'}];
 reloadRows(c,[a,b],inventory);
 assert.equal(c.roster.length,2);
 for(const [i,g]of c.roster.entries()){
  const saved=i?b:a,state=c.residentState(g,i);g.state=state;
  assert.equal(g.name,saved.name);assert.equal(g.label.textContent,saved.name+' '+exercise.format(saved.overall));assert.equal(g.type,saved.class);
  assert.equal(state.gladiatorId,saved.id);assert.equal(state.name,saved.name);assert.equal(state.appearanceRevision,saved.appearance_revision);assert.deepEqual(plain(state.appearance),saved.appearance);
  assert.notEqual(state.appearance,saved.appearance,'mutable render state does not alias a server snapshot');assert.equal(g.items.length,1);assert.equal(g.items[0].equipped_by,saved.id);
 }
 c.roster[0].state.appearance.hair='short';assert.equal(a.appearance.hair,'braid');
 const oldLabels=c.roster.map(g=>g.label),canonical=row({name:'MARCUS',appearance:appearance.normalize({hair:'ponytail',beard:'full'}),appearance_revision:5});
 reloadRows(c,[plain(canonical),plain(b)],inventory);
 assert.ok(oldLabels.every(label=>label.removed),'old labels leave the scene on account reload');
 const restored=c.residentState(c.roster[0],0);assert.equal(restored.name,'MARCUS');assert.equal(restored.appearance.hair,'ponytail');assert.equal(restored.appearance.beard,'full');assert.equal(restored.appearanceRevision,5);
});

test('training refresh uses actual profile merge while preserving newer identity and render state',()=>{
 const c=makeContext();reloadRows(c,[row({appearance_revision:6,name:'NEW NAME'})]);const g=c.roster[0];g.state=c.residentState(g,0);g.state.hp=73;
 c.trainingServerAt=0;c.trainingOffset=0;c.trainingLoaded=false;c.hudCalls=0;c.renderCalls=0;c.exercisePanel={render:()=>c.renderCalls++};c.updateGladiatorHud=()=>c.hudCalls++;
 vm.runInContext(profileSource,c);
 const stale=row({appearance_revision:5,name:'OLD NAME',appearance:appearance.normalize({hair:'short'}),level:8,overall:64.25,session:{id:'training-new'}});
 c.applyTraining({server_now:'2026-12-09T18:00:00Z',gladiators:[stale]});
 assert.equal(g.record.name,'NEW NAME');assert.equal(g.name,'NEW NAME');assert.equal(g.state.name,'NEW NAME');assert.equal(g.state.appearance.hair,'braid');assert.equal(g.state.appearanceRevision,6);assert.equal(g.state.gladiatorId,g.record.id);assert.equal(g.state.hp,73);
 assert.equal(g.record.level,8);assert.equal(g.record.session.id,'training-new');assert.equal(g.label.textContent,'NEW NAME '+exercise.format(64.25));assert.equal(c.hudCalls,1);assert.equal(c.renderCalls,1);
 c.applyTraining({server_now:'2026-12-09T17:00:00Z',gladiators:[row({level:1})]});assert.equal(g.record.level,8,'older training response cannot replace current stats');
 const fresh=row({name:'CANONICAL',appearance_revision:7,appearance:appearance.normalize({hair:'bald',beard:'full'})});
 c.applyTraining({server_now:'2026-12-09T19:00:00Z',gladiators:[fresh]});assert.equal(g.name,'CANONICAL');assert.equal(g.state.appearance.hair,'bald');assert.equal(g.state.appearanceRevision,7);
 assert.throws(()=>c.applyTraining({server_now:'invalid',gladiators:[]}),/durumu alınamadı/);
});

test('real courtyard resident loader waits for the account and creates the new rig with saved appearance',async()=>{
 const c=await rigRuntime('ludus.html'),T=c.THREE,requests=[],load=c.ArenaAssetLoad;
 c.ArenaAssetLoad=async(...args)=>{requests.push(args[0]);return load(...args);};
 vm.runInContext(read('gladiator-appearance-v320.js'),c);
 // Reset only the actual factory closure so this smoke exercises its first load.
 const start=source.indexOf('var ImportedGladiator='),marker='return {load,create,animate,dispose,get loaded(){return !!template;}};',end=source.indexOf('})();',source.indexOf(marker,start))+5;
 vm.runInContext(source.slice(start,end),c);
 let releaseAccount;const status={};Object.assign(c,{roster:[],residentLoading:false,accountReady:new Promise(resolve=>releaseAccount=resolve),scene:new T.Scene(),$:()=>status});
 const saved=row({appearance:appearance.normalize({height:181,weight:.63,muscle:.7,hair:'ponytail',beard:'full'})}),body=new T.Group();body.position.set(3,0,5);body.rotation.y=.4;c.scene.add(body);
 c.roster.push({record:saved,name:saved.name,type:saved.class,body,items:[],label:{textContent:saved.name},path:[]});
 vm.runInContext(residentSource+'\n'+loadSource,c);
 const loading=c.loadResidents();await Promise.resolve();assert.equal(status.disabled,true);assert.equal(c.roster[0].model,undefined,'private model creation waits for account rows');
 releaseAccount();await loading;
 const g=c.roster[0];
 try{
  assert.ok(requests.includes('gladiator-male-muscle-v320.glb'),'production factory requests the real new asset');assert.ok(g.model?.gladiatorAppearance,'new native rig is mounted');
  assert.equal(g.body,g.model.root);assert.equal(g.body.parent,c.scene);assert.equal(body.parent,null);assert.equal(status.hidden,true);assert.equal(c.residentLoading,false);
  assert.equal(g.state.name,saved.name);assert.equal(g.state.gladiatorId,saved.id);assert.deepEqual(plain(g.state.appearance),saved.appearance);assert.deepEqual(plain(g.model.gladiatorAppearance.appearance),saved.appearance);
  assert.equal(g.state.x,3);assert.equal(g.state.z,5);assert.equal(g.state.angle,.4);assert.equal(g.model.teamMark.visible,false);assert.equal(g.state.helmet,false,'empty actual loadout is respected');
  assert.ok(g.model.boneEntries.every(([,bone])=>bone.matrixWorld.elements.every(Number.isFinite)),'real first-frame pose has finite transforms');
 }finally{if(g.model)c.ImportedGladiator.dispose(g.model);}
});

test('actual detail/customizer glue applies canonical state before queued detail reopen',async()=>{
 const c=makeContext(),saved=row();reloadRows(c,[saved]);const g=c.roster[0];g.state=c.residentState(g,0);
 const events=[],microtasks=[];let exerciseOptions,customizerOptions;
 c.T=c.THREE;c.ImportedGladiator={};c.paused=false;c.beginnerGuide=null;c.playerAccount={user_id:saved.owner_id};c.playerItems=[];c.trainingLoaded=true;
 c.clear=()=>events.push('clear');c.queueMicrotask=fn=>microtasks.push(fn);c.trainingNow=()=>0;c.trainingPhase=()=> 'available';c.trainingTime=()=>'';
 c.applyTraining=()=>{};c.refreshTraining=async()=>{};c.detailPreview=()=>{};c.equipDetailItem=async()=>{};
 c.syncDetailGear=fighter=>events.push(['gear',fighter.state.name,fighter.state.appearance.hair]);c.updateGladiatorHud=()=>events.push('hud');
 c.LudusExercise={...exercise,create:options=>{exerciseOptions=options;return {close(){events.push('detail-close');options.onClose();},open(fighter){events.push(['detail-open',fighter.name,fighter.state.appearance.hair]);options.onOpen();},invalidatePreview(fighter){events.push(['invalidate',fighter.name]);}};}};
 c.GladiatorPreviewV320={create:options=>options};c.GladiatorCustomizer={create:options=>{customizerOptions=options;return {open(fighter){events.push(['editor-open',fighter.record.id]);options.onOpen();}};}};
 const canonical={...saved,name:'MARCUS',appearance:appearance.normalize({hair:'long',beard:'full'}),appearance_revision:5};
 c.accountClient={rpc:async(name,args)=>{assert.equal(name,'ludus_save_gladiator_appearance_v320');assert.equal(args.p_expected_revision,4);return {data:{gladiator:canonical,name:canonical.name,appearance:canonical.appearance,revision:5},error:null};}};
 vm.runInContext(entrySource,c);
 exerciseOptions.customize(g);assert.equal(c.paused,true);assert.deepEqual(events.filter(Array.isArray)[0],['editor-open',saved.id]);
 const result=await customizerOptions.save({id:saved.id,name:'MARCUS',appearance:canonical.appearance,expectedRevision:4});
 assert.equal(g.name,'TITUS','save waits for canonical apply');
 // Real editor closes in sync(), then calls onSaved in the same stack.
 customizerOptions.onClose();customizerOptions.onSaved(result);
 assert.equal(g.name,'MARCUS');assert.equal(g.state.name,'MARCUS');assert.equal(g.state.appearance.hair,'long');assert.equal(g.label.textContent,'MARCUS '+exercise.format(61.5));assert.equal(microtasks.length,1);
 microtasks.shift()();assert.ok(events.some(event=>Array.isArray(event)&&event[0]==='detail-open'&&event[1]==='MARCUS'&&event[2]==='long'),'detail reopens after canonical state/preview invalidation');assert.equal(c.paused,true);
 const preview=customizerOptions.createPreview({canvas:'fixture'});assert.equal(preview.T,c.T);assert.equal(preview.engine,c.ImportedGladiator,'Ludus lexical engine is passed explicitly');
 exerciseOptions.customize(g);customizerOptions.onClose();c.roster.length=0;microtasks.shift()();assert.equal(c.paused,false,'removed roster entry does not reopen stale details');
});

test('entry pages load the new module before their runtime and invalidate changed script URLs',()=>{
 const {assertCacheRevision}=require('./cache-url.cjs');
 for(const file of ['ludus.html','arena.html','savas.html','multiplayer.html','ranked-team-v244.html']){
  const html=read(file),scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map(m=>({index:m.index,attrs:m[1],text:m[2],src:m[1].match(/\bsrc=["']([^"']+)/)?.[1]}));
  const module=scripts.find(script=>script.src?.split('?')[0]==='gladiator-appearance-v320.js');assert.ok(module,file+' loads cosmetic module');assertCacheRevision(module.src,'gladiator-appearance-v320.js',320,file);
  const rig=scripts.find(script=>script.text.includes('var ImportedGladiator=')||script.src?.startsWith('ranked-gladiator-runtime-v253.js'));assert.ok(rig&&module.index<rig.index,file+' module precedes factory');
  for(const script of scripts.filter(script=>script.src&&/^(gladiator-(?:appearance|preview|profile|customizer)-v320|gladiator-exercise-v46|arena-equipment-fit-v164|ranked-(?:gladiator-runtime|lineup)-v253)\.js/.test(script.src))){
   assertCacheRevision(script.src,script.src.split('?')[0],320,file+' cache revision');assert.ok(fs.existsSync(path.join(root,script.src.split('?')[0])));
  }
 }
 const sheet=[...source.matchAll(/<link\b[^>]*href=["']([^"']+)/g)].map(m=>m[1]).find(href=>href.startsWith('gladiator-customizer-v320.css'));
 assertCacheRevision(sheet,'gladiator-customizer-v320.css',320,'customizer stylesheet');
});

test('caravan lazy loader requests the new module before rig and retains versioned loading order',async()=>{
 const text=read('caravan-battle-v126.js'),chunk=between(text,"const files=['assets/runtime/",'  if(defense){await script('),requests=[],progress=[];
 const c=vm.createContext({script:async name=>requests.push(name),CaravanLoading:{set:(...args)=>progress.push(args)}});
 await vm.runInContext('(async()=>{'+chunk+'})()',c);
 const appearanceIndex=requests.findIndex(url=>url.split('?')[0]==='gladiator-appearance-v320.js'),rigIndex=requests.findIndex(url=>url.split('?')[0]==='caravan-rig-v126.js');assert.ok(appearanceIndex>=0&&rigIndex>appearanceIndex);
 for(const name of ['gladiator-appearance-v320.js','caravan-rig-v126.js','caravan-core-v126.js','caravan-assets-v126.js','arena-equipment-fit-v164.js'])require('./cache-url.cjs').assertCacheRevision(requests.find(url=>url.split('?')[0]===name),name,320,name+' uses new cache revision');
 assert.equal(progress.length,requests.length);assert.equal(progress.at(-1)[1],1);
 for(const file of requests){
  const relative=file.split('?')[0];if(fs.existsSync(path.join(root,relative)))continue;
  // A sparse development checkout may omit an unchanged tracked dependency.
  // The full CI checkout must still contain it; ordinary missing files fail.
  const tracked=execFileSync('git',['ls-files','-v','--',relative],{cwd:root,encoding:'utf8'});
  assert.ok(tracked.startsWith('S '+relative+'\n'),'local or sparse-tracked lazy dependency exists: '+file);
 }
});
