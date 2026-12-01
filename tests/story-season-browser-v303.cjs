/* Authenticated preparation -> local Story campaign, with real rendered actors. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),screens=process.env.STORY_SEASON_SCREENSHOT_DIR;
const errors=[],failedAssets=[],forbiddenCalls=[];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.glb':'model/gltf-binary'};
let browser,page,server,origin,playerSnapshot;
function inject(source,needle,text){assert.equal(source.split(needle).length,2,'unique injection marker');return source.replace(needle,text+'\n'+needle);}
const clientFixture=`LudusClient.create=()=>({
 auth:{getUser:async()=>({data:{user:{id:window.storyFixtureOwner||'fixture',is_anonymous:false}}})},
 from(name){
  const items=[['main_hand','weapon','gladius'],['off_hand','shield','large'],['helmet','helmet','gold'],['chest','chest','chest_plate'],['gloves','gloves','manica_leather'],['legs','legs','starter']].map(([slot,kind,model])=>({id:'owned-'+slot,kind,model,equipped_by:'test',equipped_slot:slot,stat_version:10,natural_rule_version:2,enhancement:2,natural_stats:LudusItemSystem.baseStats(kind),natural_percentages:{},emeralds:[]}));
  const data=name==='ludus_accounts'?{gold:1000}:name==='ludus_gladiators'?[{id:'test',name:'Test Murmillo',class:'murmillo',overall:50,level:1,status:'available'}]:name==='ludus_items'?items:[];
  const query={select:()=>query,eq:()=>query,single:()=>query,is:()=>query,limit:()=>query,order:()=>query,then(resolve){return Promise.resolve({data}).then(resolve)}};return query;
 },rpc:async name=>{if(/ludus_(start|finish)_battle/.test(name)){await window.recordForbiddenCall(name);throw Error('Story account write');}return {data:null};}
});`;
const arenaFixture=`
for(const method of ['stage','finish'])LudusBattle[method]=function(){window.recordForbiddenCall(method);throw Error('Story account result persistence');};
window.storySeasonTest={combat,models,scene,camera,renderer,setPaused,events,showResult,get started(){return started;},get paused(){return paused;},get ticket(){return LudusBattle.ticket;}};
`;
async function setup(){
 if(screens)fs.mkdirSync(screens,{recursive:true});
 server=http.createServer((req,res)=>{
  const relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,''),file=path.join(root,relative);
  if(relative.split('/').includes('..')){res.writeHead(403).end();return;}
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin=`http://127.0.0.1:${server.address().port}`;
 const launch={headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
 if(process.env.CHROMIUM_EXECUTABLE_PATH)launch.executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
 else if(process.env.AUDIO_TEST_PORTABLE==='1'){
  const {default:portable}=await import(require.resolve('@sparticuz/chromium'));
  launch.executablePath=await portable.executablePath();launch.args=[...portable.args,...launch.args];
 }
 browser=await chromium.launch(launch);
 page=await browser.newPage({viewport:{width:852,height:393},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&/\.(?:glb|js|webp|png)(?:\?|$)/.test(r.url()))failedAssets.push(r.url());});
 await page.exposeFunction('recordForbiddenCall',name=>forbiddenCalls.push(name));
 await page.route('https://**',route=>route.abort());
 await page.route('**/savas.html*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:inject(fs.readFileSync(path.join(root,'savas.html'),'utf8'),' const $=id=>document.getElementById(id),client=LudusClient.create',clientFixture)}));
 await page.route('**/arena.html?*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:inject(inject(fs.readFileSync(path.join(root,'arena.html'),'utf8'),'var LudusBattle=',clientFixture),'mainMenu();Promise.all(',arenaFixture)}));
}
async function screenshot(name){if(screens)await page.screenshot({path:path.join(screens,name+'.png')});}
async function checkBounds(selector){
 const viewport=page.viewportSize(),boxes=await page.locator(selector).evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length).map(n=>{const b=n.getBoundingClientRect();return {text:n.textContent,x:b.x,y:b.y,right:b.right,bottom:b.bottom};}));
 assert.ok(boxes.length>0,'expected visible controls');
 for(const b of boxes)assert.ok(b.x>=-1&&b.y>=-1&&b.right<=viewport.width+1&&b.bottom<=viewport.height+1,b.text+' fits '+JSON.stringify(b));
}
async function checkPreparation(){
 await page.goto(origin+'/savas.html?choose=1',{waitUntil:'domcontentloaded',timeout:45000});
 await page.locator('[data-mode="story"]').click();
 await page.locator('#enter:enabled').waitFor({timeout:25000});
 await page.locator('#modelStatus').waitFor({state:'hidden',timeout:90000});
 assert.match(await page.locator('#storyChapterTitle').innerText(),/1/);
 assert.equal(await page.locator('#storyTeamCount').innerText(),'1v1');
 assert.ok((await page.locator('#storyBriefing').innerText()).length>20);
 for(const [width,height]of [[852,393],[568,320],[393,852]]){
  await page.setViewportSize({width,height});
  await checkBounds('#enter,#storyChapterPicker,#storyChapterTitle,#model');
  const overflow=await page.evaluate(()=>({x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight}));
  assert.ok(overflow.x<=1&&overflow.y<=1,'Story stays on one screen: '+JSON.stringify({width,height,...overflow}));
  await screenshot('story-preparation-'+width);
 }
 await page.setViewportSize({width:852,height:393});
 await page.locator('#storyChapterPicker').click();
 await page.locator('#storyChapterPageSelect').selectOption('9');
 await page.locator('[data-story-chapter="200"]').click();
 assert.match(await page.locator('#storyChapterTitle').innerText(),/200/);
 assert.equal(await page.locator('#enter').isDisabled(),true,'locked chapter can be inspected but not entered');
 assert.ok((await page.locator('#storyTeams').innerText()).length>20,'enemy and allied teams are readable before entry');
 await page.locator('#storyTeams .story-unit').filter({hasText:/Gx-5/i}).click();
 assert.equal(await page.locator('#storyUnitItems .story-unit-item').count(),6,'GX equipment exposes all six slots');
 assert.ok((await page.locator('#storyUnitItems .story-unit-item strong').allTextContents()).every(t=>t&&t!=='Boş'),'GX preview resolves real equipped items');
 await page.locator('#storyUnitBack').click();
 await screenshot('story-chapter-200-locked');
 await page.goto(origin+'/savas.html?story=1',{waitUntil:'domcontentloaded',timeout:45000});
 await page.locator('#enter:enabled').waitFor({timeout:25000});
 const progress=await page.evaluate(()=>{
  const before=StoryCampaignV303.readProgress(localStorage,'fixture');
  const loss=StoryCampaignV303.complete(localStorage,'fixture',1,false);
  return {before,loss,other:StoryCampaignV303.readProgress(localStorage,'different-owner')};
 });
 assert.deepEqual(progress.before.completed,[]);assert.deepEqual(progress.loss.completed,[]);assert.equal(progress.loss.unlocked,1);
 assert.deepEqual(progress.other.completed,[],'other account progress is separate');
 await page.locator('#enter').click();
}
async function inspectActors(chapterId){
 const result=await page.evaluate(id=>{
  const t=storySeasonTest,chapter=StorySeasonV303.get(id),units=[...chapter.allies,...chapter.enemies];
  return {chapter,actors:t.combat.fighters.map((f,i)=>{
   const m=t.models[i];m.root.updateMatrixWorld(true);let vertices=0,finite=true,meshes=0;
   m.root.traverse(o=>{if(o.isMesh){vertices+=o.geometry.attributes.position?.count||0;finite&&=o.matrixWorld.elements.every(Number.isFinite);meshes++;}});
   const visibleMeshes=node=>{let count=0;node?.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position?.count)return;for(let p=o;p;p=p.parent)if(!p.visible)return;count++;});return count;};
   return {id:f.id,team:f.team,name:f.name,animal:f.animal||null,archer:!!f.archerV300,javelin:!!f.storyJavelinV303,gx:f.storyGX||null,elite:f.eliteBotV295?.key||null,storyModel:f.storyModelV303||null,renderElite:m.eliteModelV295||null,vertices,finite,meshes,weapon:f.weapon,shield:!!f.shield,weaponMeshes:visibleMeshes(m.weaponAnchor),shieldMeshes:visibleMeshes(m.gear?.shield?.group),bowMeshes:visibleMeshes(m.archerBowV300),renderAnimal:m.animal||null,clips:m.clips?[...m.clips.keys()]:[],equipment:Object.values(f.equipment||{}).map(e=>e.item?.enhancement)};
  }),snapshot:JSON.stringify(t.ticket.snapshot),drops:t.combat.allowDrops};
 },chapterId);
 const units=[...result.chapter.allies,...result.chapter.enemies];
 assert.equal(result.actors.length,1+units.length,'exact authored roster');
 assert.deepEqual(result.actors.map(f=>f.id),result.actors.map((_,i)=>i),'fighter ids align with model indices');
 assert.equal(result.actors.filter(f=>f.team===0).length,1+result.chapter.allies.length);
 assert.equal(result.actors.filter(f=>f.team===1).length,result.chapter.enemies.length);
 assert.equal(result.drops,false,'story equipment is battle-only');
 for(const actor of result.actors){
  assert.ok(actor.vertices>500&&actor.meshes&&actor.finite,'real model has finite rendered geometry: '+actor.name);
  if(!actor.storyModel&&!actor.animal){
   if(actor.weapon)assert.ok(actor.weaponMeshes>0,'equipped weapon visible before start: '+actor.name);
   if(actor.shield)assert.ok(actor.shieldMeshes>0,'equipped shield visible before start: '+actor.name);
  }
  if(actor.archer)assert.ok(actor.bowMeshes>0,'archer actually carries a rendered bow');
  if(actor.storyModel)assert.equal(actor.renderElite,actor.storyModel,'special actor uses its actual imported body');
 }
 for(const unit of units){
  if(unit.kind==='animal'){
   const actor=result.actors.find(f=>f.animal===unit.key);assert.ok(actor,'authored animal spawned');
   assert.equal(actor.renderAnimal,unit.key);for(const clip of ['idle','walk','run','hit','death'])assert.ok(actor.clips.includes(clip),'animal real clip '+clip);
  }
  if(unit.kind==='archer')assert.ok(result.actors.some(f=>f.archer),'archer escort uses bow AI');
  if(unit.kind==='javelin')assert.ok(result.actors.some(f=>f.javelin),'javelin escort uses real throw AI');
  if(unit.kind==='gx'){
   const actor=result.actors.find(f=>f.gx===unit.key);assert.ok(actor,'GX special instantiated');
   assert.deepEqual(actor.equipment,[7,7,7,7,7,7],'GX full equipment stays +7');
  }
 }
 assert.deepEqual(result.actors[0].equipment,[2,2,2,2,2,2],'selected owned loadout survives preparation');
 return result;
}
async function finishChapter(id,state){
 await page.evaluate(()=>{const t=storySeasonTest,p=t.combat.fighters[0];t.combat.random=()=>.999;t.setPaused(false);for(const f of t.combat.fighters.slice(1))if(t.combat.enemy(p,f))t.combat.damage(p,f,1e6,'chest',false);t.events();});
 await page.locator('#result:not([hidden])').waitFor({timeout:12000});
 assert.match(await page.locator('#resultMode').innerText(),/STORY/i);
 const result=await page.evaluate(()=>({progress:StoryCampaignV303.readProgress(localStorage,'fixture'),snapshot:JSON.stringify(storySeasonTest.ticket.snapshot),outbox:Object.keys(localStorage).filter(k=>k.startsWith('ludus-result-v9:'))}));
 assert.ok(result.progress.completed.includes(id),'winning saves chapter progress');
 assert.equal(result.snapshot,state.snapshot,'battle never mutates owned snapshot');assert.deepEqual(result.outbox,[]);
 const before=result.progress.completed.length;
 const replay=await page.evaluate(id=>StoryCampaignV303.complete(localStorage,'fixture',id,true),id);
 assert.equal(replay.completed.length,before,'repeat completion is idempotent');
 await screenshot('story-result-'+id);
}
async function runChapter(id,first=false){
 if(!first){
  await page.goto(origin+'/savas.html?story='+id,{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(()=>window.StoryCampaignV303&&window.StorySeasonV303);
  await page.evaluate(({id,snapshot})=>{
   localStorage.setItem(StoryCampaignV303.progressKey('fixture'),JSON.stringify({completed:Array.from({length:id-1},(_,i)=>i+1)}));
   StoryCampaignV303.prepareSelection(sessionStorage,id,snapshot.gladiator,snapshot.items,'fixture',localStorage);
  },{id,snapshot:playerSnapshot});
  await page.goto(origin+'/arena.html?story='+id,{waitUntil:'domcontentloaded',timeout:45000});
 }
 await page.waitForFunction(()=>window.storySeasonTest?.started,null,{timeout:120000});
 await page.evaluate(()=>storySeasonTest.setPaused(true));
 assert.ok(page.url().includes('story='+id));
 if(first)playerSnapshot=await page.evaluate(()=>storySeasonTest.ticket.snapshot);
 const state=await inspectActors(id);
 await screenshot('story-chapter-'+id+'-paused');
 await finishChapter(id,state);
 console.log('Story '+id+': exact roster, real models, owned equipment, local completion and no account writes');
}
async function checkOwnerGuard(){
 const before=await page.evaluate(snapshot=>{
  StoryCampaignV303.prepareSelection(sessionStorage,1,snapshot.gladiator,snapshot.items,'fixture',localStorage);
  return localStorage.getItem(StoryCampaignV303.progressKey('fixture'));
 },playerSnapshot);
 await page.addInitScript(()=>{window.storyFixtureOwner='different-owner';});
 await page.goto(origin+'/arena.html?story=1',{waitUntil:'domcontentloaded',timeout:45000});
 await page.waitForURL(url=>url.pathname.endsWith('/savas.html'),{timeout:20000});
 await page.waitForFunction(()=>window.StoryCampaignV303);
 const result=await page.evaluate(()=>({old:localStorage.getItem(StoryCampaignV303.progressKey('fixture')),other:StoryCampaignV303.readProgress(localStorage,'different-owner')}));
 assert.equal(result.old,before,'changing authenticated owner cannot consume prior owner ticket');
 assert.deepEqual(result.other.completed,[],'new owner starts with separate campaign progress');
 console.log('Story account guard: prior account ticket rejected after account change');
}
(async()=>{
 await setup();await checkPreparation();await runChapter(1,true);
 const catalog=require('../story-season-v303.js');
 const elite=catalog.chapters.find(c=>[...c.allies,...c.enemies].some(u=>u.kind==='elite'&&u.key==='hoplite'))?.id;
 for(const id of [...new Set([elite,100,200].filter(Boolean))])await runChapter(id);
 await checkOwnerGuard();
 assert.deepEqual(forbiddenCalls,[]);assert.deepEqual(failedAssets,[]);assert.deepEqual(errors,[]);
 console.log('V303 Story campaign browser integration passed.');
})().catch(async error=>{console.error(error,errors,failedAssets,forbiddenCalls);if(page)try{console.error(await page.locator('body').innerText());await screenshot('failure');}catch{}process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
