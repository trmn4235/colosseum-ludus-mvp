/* Real WebGL weekly route: RPC fixtures replace only the authenticated service. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),screens=process.env.STORY_WEEKLY_SCREENSHOT_DIR,startedAt=Date.now();
const OWNER='11111111-1111-4111-8111-111111111111',OTHER='99999999-9999-4999-8999-999999999999',GLADIATOR='22222222-2222-4222-8222-222222222222';
const errors=[],failedAssets=[],forbiddenCalls=[],calls=[],attempts=new Map(),requests=new Map(),accounts=new Map();
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.glb':'model/gltf-binary'};
let browser,page,server,origin,catalog,owner=OWNER,serverNow=Date.now(),failFinish=false,firstSnapshot,leaderboardMode='full';
const clone=value=>JSON.parse(JSON.stringify(value));
function account(id){if(!accounts.has(id))accounts.set(id,{gold:1000,weeks:new Map(),recognition:Object.create(null)});return accounts.get(id);}
function week(){return catalog.week(serverNow);}
function progress(id){const a=account(id),key=week().id;if(!a.weeks.has(key))a.weeks.set(key,{highest:0,times:new Map()});return a.weeks.get(key);}
function completed(n){return Array.from({length:n},(_,i)=>i+1);}
function state(id){const a=account(id),p=progress(id),w=week();return {version:305,owner_id:id,server_time:new Date(serverNow).toISOString(),week_id:w.id,week_start:w.startsAt,week_end:w.endsAt,theme_index:w.themeIndex,completed:completed(p.highest),highest_completed:p.highest,unlocked:Math.min(200,p.highest+1),cities:catalog.cities.map(c=>({...c,recognition:a.recognition[c.id]||0})),active_attempt:[...attempts.values()].find(a=>a.owner_id===id&&!a.finished&&a.week_id===w.id)?.id||null,gold:a.gold};}
function rpcFailure(message){return {data:null,error:{code:'P0001',message}};}
async function rpc({name,args={},id,snapshot}){
 calls.push({name,args:clone(args),owner:id});
 if(/ludus_(start|finish)_battle/.test(name)){forbiddenCalls.push(name);return rpcFailure('Weekly route must not settle ordinary arena rewards.');}
 if(name==='ludus_story_state_v305')return {data:state(id)};
 if(name==='ludus_story_leaderboard_v305'){
  const p=progress(id),self={rank:25,owner_id:id,ludus_name:'Ludus Test',highest_completed:p.highest,total_time_ms:[...p.times.values()].reduce((a,b)=>a+b,0)};
  const entries=Array.from({length:50},(_,index)=>index===24?self:{rank:index+1,owner_id:'fixture-rival-'+index,ludus_name:index===0?'Ludus Aquila':'Ludus Romanus '+(index+1),highest_completed:Math.max(1,p.highest),total_time_ms:80000+index*1000});
  return {data:{week_id:week().id,entries:leaderboardMode==='single'?[{...self,rank:1}]:entries,self:leaderboardMode==='single'?{...self,rank:1}:self}};
 }
 if(name==='ludus_story_start_v305'){
  if(args.p_gladiator!==GLADIATOR||!Number.isInteger(args.p_stage)||args.p_stage<1||args.p_stage>200||args.p_stage>state(id).unlocked)return rpcFailure('Bölüm kilitli.');
  const request=id+':'+args.p_request;if(requests.has(request))return {data:clone(attempts.get(requests.get(request)))};
  for(const a of attempts.values())if(a.owner_id===id&&!a.finished)a.finished=true;
  const chapter=catalog.get(args.p_stage,week().id),attempt={id:crypto.randomUUID(),owner_id:id,week_id:week().id,stage:args.p_stage,storyChapter:args.p_stage,storyOwner:id,mode:'4x5',snapshot:clone(snapshot),city_id:chapter.city.id,champion_multiplier:chapter.champion.multiplier,started_at:new Date(serverNow-120000).toISOString(),expires_at:new Date(serverNow+7200000).toISOString(),finished:false};
  attempts.set(attempt.id,attempt);requests.set(request,attempt.id);return {data:clone(attempt)};
 }
 if(name==='ludus_story_attempt_v305'){
  const a=attempts.get(args.p_attempt);return !a||a.owner_id!==id?rpcFailure('Savaş kaydı bulunamadı.'):{data:clone(a)};
 }
 if(name==='ludus_story_finish_v305'){
  if(failFinish)return rpcFailure('Fixture: bağlantı kesildi; sonuç henüz kaydedilmedi.');
  const a=attempts.get(args.p_attempt);if(!a||a.owner_id!==id)return rpcFailure('Savaş kaydı bulunamadı.');
  if(a.receipt)return {data:clone(a.receipt)};
  const current=a.week_id===week().id,p=progress(id),ac=account(id),won=!!args.p_won,firstClear=current&&won&&a.stage===p.highest+1,before=ac.recognition[a.city_id]||0;
  if(firstClear){p.highest=a.stage;ac.gold+=5;ac.recognition[a.city_id]=Math.min(100,before+2);}
  if(current&&won){const old=p.times.get(a.stage)||Infinity;p.times.set(a.stage,Math.min(old,Math.round(args.p_stats.duration*1000)));}
  a.finished=true;a.receipt={attempt_id:a.id,week_id:a.week_id,stage:a.stage,won:current&&won,accepted:current,expired:!current,first_clear:firstClear,denarius:firstClear?5:0,gold:firstClear?5:0,balance:ac.gold,city_id:a.city_id,recognition_before:before,recognition_after:ac.recognition[a.city_id]||0,recognition_gain:firstClear?Math.min(2,100-before):0,stats:clone(args.p_stats),completed:completed(p.highest),highest_completed:p.highest,unlocked:Math.min(200,p.highest+1)};
  return {data:clone(a.receipt)};
 }
 return {data:null};
}
function inject(source,needle,text){assert.equal(source.split(needle).length,2,'unique fixture marker '+needle);return source.replace(needle,text+'\n'+needle);}
const clientFixture=`
function weeklyFixtureSnapshot(){
 const gladiator={id:'${GLADIATOR}',name:'Test Murmillo',class:'murmillo',overall:50,level:1,status:'available',stat_version:46,base_stats:LudusExercise.profile('murmillo'),combat_morale:50,combat_stamina_bonus:0};
 const items=[['main_hand','weapon','gladius'],['off_hand','shield','large'],['helmet','helmet','gold'],['chest','chest','chest_plate'],['gloves','gloves','manica_leather'],['legs','legs','starter']].map(([slot,kind,model],index)=>({id:'33333333-3333-4333-8333-'+String(index+1).padStart(12,'0'),kind,model,equipped_by:'${GLADIATOR}',equipped_slot:slot,stat_version:10,natural_rule_version:2,enhancement:2,natural_stats:LudusItemSystem.baseStats(kind),natural_percentages:{},emeralds:[]}));
 return {gladiator,items};
}
LudusClient.create=()=>({
 auth:{getUser:async()=>({data:{user:{id:await window.weeklyFixtureAuth(),is_anonymous:false}}})},
 from(name){
  const snapshot=weeklyFixtureSnapshot(),data=name==='ludus_accounts'?{gold:1000,ludus_name:'Ludus Test'}:name==='ludus_gladiators'?[snapshot.gladiator]:name==='ludus_items'?snapshot.items:[];
  const query={select:()=>query,eq:()=>query,single:()=>query,is:()=>query,limit:()=>query,order:()=>query,then(resolve){return Promise.resolve({data}).then(resolve)}};return query;
 },rpc:async(name,args)=>window.weeklyFixtureRpc({name,args,id:await window.weeklyFixtureAuth(),snapshot:weeklyFixtureSnapshot()})
});`;
const arenaFixture=`window.weeklyTest={combat,models,scene,camera,renderer,setPaused,events,showResult,get started(){return started;},get ticket(){return LudusBattle.ticket;},get client(){return LudusBattle.storyWeekly;},cancelAuto(){storyContinuation?.cancel();}};`;
async function setup(){
 catalog=require('../story-weekly-v305.js');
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
 browser=await chromium.launch(launch);page=await browser.newPage({viewport:{width:852,height:393},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&/\.(?:glb|js|css|webp|png)(?:\?|$)/.test(r.url()))failedAssets.push(r.url());});
 await page.exposeFunction('weeklyFixtureAuth',()=>owner);await page.exposeFunction('weeklyFixtureRpc',rpc);
 await page.route('https://**',route=>route.abort());
 await page.route('**/savas.html*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:inject(fs.readFileSync(path.join(root,'savas.html'),'utf8'),' const $=id=>document.getElementById(id),client=LudusClient.create',clientFixture)}));
 await page.route('**/arena.html?*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:inject(inject(fs.readFileSync(path.join(root,'arena.html'),'utf8'),'var LudusBattle=',clientFixture),'mainMenu();Promise.all(',arenaFixture)}));
}
async function screenshot(name){if(screens)await page.screenshot({path:path.join(screens,name+'.png'),timeout:60000});}
async function bounds(selectors,label,{result=false}={}){
 // The arena resizes its paused WebGL canvas on the next animation frame.
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const layout=await page.evaluate(({selectors,result})=>{
  const boxes=selectors.flatMap(selector=>[...document.querySelectorAll(selector)].filter(n=>n.getClientRects().length).map(n=>{const r=n.getBoundingClientRect();return {selector,text:(n.textContent||n.alt||'').slice(0,80),x:r.x,y:r.y,right:r.right,bottom:r.bottom};}));
  const panel=result?document.getElementById('result'):document.documentElement;
  return {boxes,x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight,panelX:panel.scrollWidth-panel.clientWidth,panelY:panel.scrollHeight-panel.clientHeight};
 },{selectors,result});
 const viewport=page.viewportSize();assert.ok(layout.boxes.length,'visible controls '+label);
 assert.ok(layout.x<=1&&layout.y<=1&&layout.panelX<=1&&layout.panelY<=1,label+' has no scrolling '+JSON.stringify(layout));
 for(const b of layout.boxes)assert.ok(b.x>=-1&&b.y>=-1&&b.right<=viewport.width+1&&b.bottom<=viewport.height+1,label+' bounds '+JSON.stringify(b));
}
async function preparation(id=1){
 await page.goto(origin+'/savas.html?story='+id,{waitUntil:'domcontentloaded',timeout:45000});
 await page.locator('#storyChapterTitle').waitFor({timeout:30000});
 await page.locator('#enter:enabled').waitFor({timeout:30000});
 await page.locator('#modelStatus').waitFor({state:'hidden',timeout:90000});
 const c=catalog.get(id,week().id);assert.match(await page.locator('#storyChapterTitle').innerText(),new RegExp(String(id)));
 assert.equal(await page.locator('#storyTeamCount').innerText(),c.playerCount+'v'+c.enemyCount);
 assert.match(await page.locator('#storyChampionPower').innerText(),new RegExp(c.champion.multiplier.toFixed(2).replace('.', '[,.]')));
 assert.match(await page.locator('#storyCityName').innerText(),new RegExp(c.city.name));
 return c;
}
async function containedCells(selector,label){
 const issues=await page.locator(selector).evaluateAll(rows=>rows.flatMap(row=>{
  const box=row.getBoundingClientRect(),issues=[],cells=[];
  for(const cell of row.children){
   const r=cell.getBoundingClientRect();
   if(r.left<box.left-1||r.top<box.top-1||r.right>box.right+1||r.bottom>box.bottom+1)issues.push({text:cell.textContent,issue:'cell exceeds row'});
   const range=document.createRange();range.selectNodeContents(cell);
   for(const text of range.getClientRects())if(text.top<box.top-1||text.bottom>box.bottom+1)issues.push({text:cell.textContent,issue:'text exceeds row height'});
   cells.push({text:cell.textContent,box:r});
  }
  for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++){
   const a=cells[i].box,b=cells[j].box;
   if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)issues.push({text:cells[i].text+' / '+cells[j].text,issue:'cells overlap'});
  }
  return issues;
 }));
 assert.deepEqual(issues,[],label+' text stays inside its own background');
}
async function responsivePreparation(){
 for(const [width,height]of [[852,393],[568,320],[393,852]]){
  await page.setViewportSize({width,height});
  await bounds(['#enter','#storyChapterPicker','#storyChapterTitle','#model','#storyChampionPower','#storyCityRecognitionBar'],'preparation '+width);
  await screenshot('weekly-preparation-'+width);
 }
 await page.setViewportSize({width:852,height:393});
 assert.equal(await page.locator('#storyCitiesPanel,#storyCitiesTab,#storyRankTab').count(),0,'removed city multiplier overview has no remaining entry points');
 await page.locator('#storyWeeklyInfo').click();await page.locator('#storyLeaderboard li').first().waitFor({timeout:15000});
 assert.match(await page.locator('#storyLeaderboard').innerText(),/Ludus Aquila/);assert.ok(await page.locator('#storyLeaderboard li').count()<=10,'single-screen ranking limits visible rows');assert.equal(await page.locator('#storyOwnRank').innerText(),'#25','own rank is available beyond the first ranking page');
 assert.deepEqual(await page.locator('#storyRankColumns > span').allTextContents(),['Sıra','Ludus','Karşılaşma','Süre']);
 for(const [width,height]of [[852,393],[568,320],[393,852]]){await page.setViewportSize({width,height});await bounds(['#storyWeeklyClose','#storyLeaderboard li','#storyRankSummary','#storyRankColumns'],'weekly ranking dialog '+width);await containedCells('#storyLeaderboard li','full ranking '+width);}
 await page.setViewportSize({width:852,height:393});
 await page.locator('#storyWeeklyClose').click();
 leaderboardMode='single';await page.locator('#storyWeeklyInfo').click();await page.locator('#storyLeaderboard li.self').waitFor();
 assert.equal(await page.locator('#storyLeaderboard li').count(),1,'sparse ranking reproduces the reported one-row case');
 for(const [width,height]of [[852,393],[568,320],[393,852]]){await page.setViewportSize({width,height});await bounds(['#storyWeeklyClose','#storyLeaderboard li','#storyRankSummary','#storyRankColumns'],'one-row ranking '+width);await containedCells('#storyLeaderboard li','one-row ranking '+width);}
 await screenshot('weekly-ranking-single-row');await page.locator('#storyWeeklyClose').click();leaderboardMode='full';
 await page.setViewportSize({width:852,height:393});await page.locator('#storyChapterPicker').click();await page.locator('#storyChapterPageSelect').selectOption('9');
 assert.equal(await page.locator('#storyChapterGrid .story-chapter').count(),20,'twenty chapters remain available per page');
 for(const [width,height]of [[852,393],[568,320],[393,852]]){
  await page.setViewportSize({width,height});await bounds(['#storyChapterClose','#storyChapterPageSelect','#storyChapterGrid .story-chapter'],'chapter picker '+width);await containedCells('#storyChapterGrid .story-chapter','chapter picker '+width);
  const cards=await page.locator('#storyChapterGrid .story-chapter').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {width:r.width,height:r.height};}));
  for(const card of cards)assert.ok(Math.abs(card.width-cards[0].width)<1&&Math.abs(card.height-cards[0].height)<1,'chapter cells have equal dimensions');
 }
 await page.setViewportSize({width:852,height:393});await screenshot('weekly-chapter-picker');await page.locator('[data-story-chapter="190"]').click();
 assert.equal(await page.locator('#enter').isDisabled(),true,'future stage is inspectable, not enterable');
 assert.match(await page.locator('#storyTeamCount').innerText(),/^[23]v[23]$/,'stage 190 has a small team');
 await page.goto(origin+'/savas.html?story=1',{waitUntil:'domcontentloaded',timeout:45000});await page.locator('#enter:enabled').waitFor({timeout:30000});
}
async function enter(id,{ready=false}={}){
 if(!ready)await preparation(id);
 await page.locator('#enter').click();
 await page.waitForFunction(()=>window.weeklyTest?.started,null,{timeout:120000});
 await page.evaluate(()=>weeklyTest.setPaused(true));
 const ticket=await page.evaluate(()=>weeklyTest.ticket);assert.equal(ticket.storyChapter,id);assert.equal(ticket.week_id,week().id);assert.equal(ticket.storyOwner,owner);
 assert.ok(new URL(page.url()).searchParams.get('attempt'),'route contains server-issued attempt');
 if(!firstSnapshot)firstSnapshot=ticket.snapshot;else assert.deepEqual(ticket.snapshot,firstSnapshot,'owned equipment survives route changes');
 return inspectActors(id);
}
async function inspectActors(id){
 const result=await page.evaluate(()=>{
  const t=weeklyTest,c=StoryWeeklyV305.get(t.ticket.storyChapter,t.ticket.week_id);
  return {chapter:c,actors:t.combat.fighters.map((f,i)=>{
   const m=t.models[i];m.root.updateMatrixWorld(true);let vertices=0,finite=true,meshes=0;
   m.root.traverse(o=>{if(o.isMesh){vertices+=o.geometry.attributes.position?.count||0;finite&&=o.matrixWorld.elements.every(Number.isFinite);meshes++;}});
   const visibleMeshes=node=>{let count=0;node?.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position?.count)return;for(let p=o;p;p=p.parent)if(!p.visible)return;count++;});return count;};
   return {id:f.id,team:f.team,name:f.name,champion:f.storyChampionV305||null,animal:f.animal||null,archer:!!f.archerV300,javelin:!!f.storyJavelinV303,gx:f.storyGX||null,storyModel:f.storyModelV303||null,renderElite:m.eliteModelV295||null,vertices,finite,meshes,weapon:f.weapon,shield:!!f.shield,weaponMeshes:visibleMeshes(m.weaponAnchor),shieldMeshes:visibleMeshes(m.gear?.shield?.group),bowMeshes:visibleMeshes(m.archerBowV300),renderAnimal:m.animal||null,clips:m.clips?[...m.clips.keys()]:[],equipment:Object.values(f.equipment||{}).map(e=>e.item?.enhancement)};
  }),snapshot:JSON.stringify(t.ticket.snapshot),drops:t.combat.allowDrops};
 });
 const c=catalog.get(id,week().id),units=[...c.allies,...c.enemies];
 assert.equal(result.actors.length,c.playerCount+c.enemyCount,'exact weekly roster');
 assert.deepEqual(result.actors.map(f=>f.id),result.actors.map((_,i)=>i),'fighter/model ids stay contiguous');
 assert.equal(result.actors.filter(f=>f.team===0).length,c.playerCount);assert.equal(result.actors.filter(f=>f.team===1).length,c.enemyCount);
 const champions=result.actors.filter(f=>f.champion);assert.equal(champions.length,1,'one human enemy champion');assert.equal(champions[0].team,1);assert.equal(champions[0].champion.multiplier,c.champion.multiplier);
 assert.equal(result.drops,false,'gear remains battle-only');
 for(const f of result.actors){
  assert.ok(f.vertices>500&&f.meshes&&f.finite,'real finite geometry: '+f.name);
  if(!f.storyModel&&!f.animal){if(f.weapon)assert.ok(f.weaponMeshes>0,'visible equipped weapon: '+f.name);if(f.shield)assert.ok(f.shieldMeshes>0,'visible equipped shield: '+f.name);}
  if(f.archer)assert.ok(f.bowMeshes>0,'archer bow is rendered');
  if(f.storyModel)assert.equal(f.renderElite,f.storyModel,'actual special actor model');
  if(f.gx)assert.deepEqual(f.equipment,[7,7,7,7,7,7],'GX equipment stays +7');
 }
 for(const unit of units.filter(u=>u.kind==='animal')){
  const actor=result.actors.find(f=>f.animal===unit.key);assert.ok(actor,'authored animal spawned');assert.equal(actor.renderAnimal,unit.key);
  for(const clip of ['idle','walk','run','hit','death'])assert.ok(actor.clips.includes(clip),'real animal animation '+clip);
 }
 assert.deepEqual(result.actors[0].equipment,[2,2,2,2,2,2]);return result;
}
async function finish(won,{expired=false}={}){
 const expected=await page.evaluate(won=>{
  const t=weeklyTest,c=t.combat,p=c.fighters[0];c.random=()=>.999;c.time=91.28;
  Object.assign(c.stats,{damage:1234,damageTaken:87,hits:11,blocks:3,dodges:4,parries:5});t.setPaused(false);
  if(won){for(const f of c.fighters.slice(1))if(c.enemy(p,f))c.damage(p,f,1e6,'chest',false);}
  else{const enemy=c.fighters.find(f=>c.enemy(p,f));for(const f of c.fighters)if(f.team===0)c.damage(enemy,f,1e6,'chest',false);}
  t.events();return {snapshot:JSON.stringify(t.ticket.snapshot),stats:{...c.stats},time:c.time};
 },won);
 await page.locator('#result[data-story-result="true"]:not([hidden])').waitFor({timeout:15000});
 const rows=await page.locator('#resultStats > div').evaluateAll(nodes=>nodes.map(n=>[n.querySelector('dt').textContent,n.querySelector('dd').textContent]));
 const n=value=>Math.max(0,Number(value)||0).toLocaleString('tr-TR',{maximumFractionDigits:0}),s=expected.stats;
 assert.deepEqual(rows,[['Dövüş süresi',n(expected.time)+' sn'],['Verilen hasar',n(s.damage)],['Alınan hasar',n(s.damageTaken)],['İsabetli darbe',n(s.hits)],['Alt edilen rakip',n(s.kills)],['Blok',n(s.blocks)],['Sıyrılma',n(s.dodges)],['Savuşturma',n(s.parries)]],'all eight stats show actual combat counters');
 assert.equal(await page.locator('#storyResultDamage').textContent(),n(s.damage),'compatibility counter still uses actual damage');
 assert.equal(await page.locator('#storyResultDamage').isVisible(),false,'damage is shown once in the statistics');
 assert.equal(await page.evaluate(()=>JSON.stringify(weeklyTest.ticket.snapshot)),expected.snapshot,'combat did not mutate owned snapshot');
 assert.match(await page.locator('#resultTitle').innerText(),expired?/ZAFER|YENİ HAFTA/i:won?/ZAFER|TAMAMLANDI/i:/MAĞLUBİYET/i);return expected;
}
async function responsiveResult(){
 const img=await page.locator('#storyResultImage').evaluate(async image=>{await image.decode();return {width:image.naturalWidth,height:image.naturalHeight,src:image.currentSrc};});
 assert.ok(img.width>=600&&img.height>=400,'empty Colosseum backdrop decoded');assert.match(img.src,/assets\/arena-sisi-v317\/lineup\.webp/);
 const chapter=await page.evaluate(()=>weeklyTest.ticket.storyChapter),previous=catalog.get(chapter,week().id),next=catalog.get(chapter+1,week().id);
 assert.equal(await page.locator('#storyResultPrevious .story-lineup-unit').count(),previous.enemies.length,'left shows the actual defeated roster');
 assert.equal(await page.locator('#storyResultLineup .story-lineup-unit').count(),next.enemies.length,'right shows the actual upcoming roster');
 for(const unit of await page.locator('#storyResultPrevious .story-lineup-unit').evaluateAll(async images=>Promise.all(images.map(async image=>{await image.decode();return {src:image.currentSrc,pose:image.dataset.pose,width:image.naturalWidth};})))){
  assert.match(unit.src,/assets\/arena-sisi-v318\/defeated\//);assert.equal(unit.pose,'defeated');assert.ok(unit.width>=300,'actual defeated pose decoded');
 }
 for(const [width,height]of [[852,393],[568,320],[393,852]]){
  await page.setViewportSize({width,height});
  await bounds(['#resultStats > div','#again','#resultMenu','#storyResultChapter','#storyResultNextId','#storyResultNextTitle','#storyResultDamage','#storyResultReward','#storyResultRecognition'],'result '+width,{result:true});
  const colors=await page.evaluate(()=>{const panel=getComputedStyle(document.querySelector('#result .result-summary'));return {background:panel.backgroundImage,text:['#resultTitle','#storyResultNextTitle','#resultStats dt','#resultStats dd','#rewardStatus'].map(s=>getComputedStyle(document.querySelector(s)).color)};});
  const luminance=color=>{const rgb=color.match(/[\d.]+/g).slice(0,3).map(v=>{v=Number(v)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
  const bg=colors.background.match(/rgba?\([^)]+\)/)?.[0];assert.ok(bg&&luminance(bg)<.08,'dark Roman result panel');for(const color of colors.text)assert.ok((luminance(color)+.05)/(luminance(bg)+.05)>=4.5,'readable result text '+color);
  await screenshot('weekly-result-'+width);
 }
 await page.setViewportSize({width:852,height:393});
}
async function roundRosterContinuity(){
 const render=async id=>page.evaluate(async id=>{
  weeklyTest.cancelAuto();
  const ticket={...weeklyTest.ticket,id:'round-flow-'+id,stage:id,storyChapter:id};
  const receipt={attempt_id:ticket.id,week_id:ticket.week_id,stage:id,accepted:true,won:true,completed:[id],unlocked:id+1,denarius:5};
  const options={receipt,weeklyState:{...weeklyTest.client.state,unlocked:id+1}};
  StoryResultsV304.show(document,{result:'win',stats:{damage:98}},ticket,options);
  const images=[...document.querySelectorAll('.story-lineup-unit')];await Promise.all(images.map(image=>image.decode()));
  StoryResultsV304.show(document,{result:'win',stats:{damage:98}},ticket,options);
  const roster=selector=>[...document.querySelectorAll(selector+' .story-lineup-unit')].map(image=>({kind:image.dataset.kind,key:image.dataset.key,art:image.dataset.art,name:image.alt,champion:image.dataset.champion,pose:image.dataset.pose,src:image.currentSrc}));
  return {left:roster('#storyResultPrevious'),right:roster('#storyResultLineup'),next:document.getElementById('storyResultNextId').textContent,stable:images.every((image,index)=>image===document.querySelectorAll('.story-lineup-unit')[index])};
 },id);
 const after13=await render(13);await screenshot('weekly-result-after-13');
 const after14=await render(14);await screenshot('weekly-result-after-14');
 const identity=unit=>({kind:unit.kind,key:unit.key,art:unit.art,name:unit.name,champion:unit.champion});
 assert.deepEqual(after14.left.map(identity),after13.right.map(identity),'the exact stage 14 team moves from right to left, preserving order and identities');
 assert.equal(after13.next,'Sıradaki 14/200');assert.equal(after14.next,'Sıradaki 15/200');
 for(const [stage,view]of [[13,after13],[14,after14]]){
  assert.equal(view.stable,true,'same-state repaint retains decoded images');
  for(const [side,id,pose]of [['left',stage,'defeated'],['right',stage+1,'standing']]){
   const expected=catalog.get(id,week().id).enemies;
   assert.deepEqual(view[side].map(unit=>[unit.kind,unit.key,unit.name]),expected.map(unit=>[unit.kind||'class',unit.key,unit.name]),'actual stage '+id+' roster on '+side);
   for(const unit of view[side]){assert.equal(unit.pose,pose);assert.match(unit.src,pose==='defeated'?/arena-sisi-v318\/defeated\//:/arena-sisi-v317\/units\//);}
  }
 }
 await page.evaluate(()=>{weeklyTest.showResult();weeklyTest.cancelAuto();});
 console.log('Arena Sisi round flow: actual 13 → 14 → 15 teams, right team becomes defeated left, no image reload on receipt repaint.');
}
async function firstWinAndRetry(){
 await preparation(1);await responsivePreparation();await enter(1,{ready:true});failFinish=true;await finish(true);
 await page.locator('#rewardRetry:not([hidden])').waitFor({timeout:15000});
 assert.equal(progress(owner).highest,0);assert.equal(account(owner).gold,1000);assert.equal(await page.locator('#again').isDisabled(),true,'network failure cannot unlock next stage');
 await page.setViewportSize({width:568,height:320});await bounds(['#rewardRetry','#resultMenu','#storyResultDamage'],'retry result',{result:true});await screenshot('weekly-result-retry');
 failFinish=false;await page.locator('#rewardRetry').click();await page.locator('#again:enabled').waitFor({timeout:15000});
 assert.equal(progress(owner).highest,1);assert.equal(account(owner).gold,1005);assert.equal(account(owner).recognition.capua,2);
 await page.evaluate(()=>weeklyTest.cancelAuto());
 assert.equal(await page.locator('#rewardStatus').innerText(),'5 denarius hesabına eklendi.');
 assert.equal(await page.locator('#storyResultNextId').innerText(),'Sıradaki 2/200');
 assert.equal(await page.locator('#storyResultNextTitle').innerText(),'Capua Şampiyonunu yendin.');
 assert.doesNotMatch(await page.locator('#result').innerText(),/HAFTANIN HİKÂYESİ|Kumdaki İlk Yemin|İlk zaferin kaydedildi|ARENA YOLU|Şampiyon ×/);
 assert.equal(await page.locator('#storyResultReward').isVisible(),false);
 assert.match(await page.locator('#storyResultRecognitionValue').innerText(),/2/);
 assert.equal(await page.locator('#storyResultRecognition').getAttribute('aria-valuenow'),'2');
 const duplicate=await page.evaluate(async()=>{const t=weeklyTest;return t.client.finish(t.ticket,true,{duration:91.28,damage:0,damageTaken:0,hits:0,kills:1,blocks:0,dodges:0,parries:0});});
 assert.equal(duplicate.denarius,5);assert.equal(account(owner).gold,1005,'duplicate delivery does not pay twice');
 await responsiveResult();await roundRosterContinuity();await page.locator('#again').click();await page.waitForURL(url=>url.pathname.endsWith('/savas.html')&&url.searchParams.get('story')==='2');
 await page.locator('#enter:enabled').waitFor({timeout:30000});assert.match(await page.locator('#storyChapterTitle').innerText(),/2/);
 console.log('Weekly 1: real champion fight, eight counters, Arena Sisi content, retry/idempotency, +5 denarius/+2 recognition, three layouts, Devam.');
}
async function lossAndReplay(){
 await enter(2,{ready:true});await finish(false);await page.waitForFunction(()=>document.getElementById('rewardRetry').hidden&&document.getElementById('again').disabled===false,null,{timeout:15000});
 assert.equal(progress(owner).highest,1);assert.equal(account(owner).gold,1005);assert.match(await page.locator('#again').innerText(),/Tekrar dene/i);
 await page.locator('#resultMenu').click();await page.waitForURL(url=>url.pathname.endsWith('/savas.html'));await page.locator('#storyChapterPicker').waitFor({timeout:30000});
 await enter(1);await finish(true);await page.locator('#again:enabled').waitFor({timeout:15000});
 assert.equal(account(owner).gold,1005,'replay has no new reward');assert.equal(account(owner).recognition.capua,2,'replay has no recognition farming');assert.match(await page.locator('#rewardStatus').innerText(),/önce|alındı/i);
 console.log('Weekly loss/replay: no progress on defeat, Geri returns to preparation, first-clear reward remains unique.');
}

async function automaticNextMatch(){
 await enter(1);await finish(true);await page.locator('#again[data-story-autofill="waiting"]').waitFor({timeout:15000});
 const initial=page.url(),before=calls.filter(c=>c.name==='ludus_story_start_v305').length;
 assert.equal(await page.locator('#again').innerText(),'Devam');
 await page.waitForTimeout(700);assert.equal(page.url(),initial,'initial review does not navigate immediately');
 await page.locator('#again[data-story-autofill="filling"]').waitFor({timeout:3000});assert.equal(await page.locator('#again').innerText(),'2');
 await page.waitForFunction(()=>Number(document.getElementById('again')?.style.getPropertyValue('--arena-sisi-progress'))>.4,null,{timeout:4000});
 assert.equal(page.url(),initial,'partial gold fill stays on result');
 await page.waitForURL(url=>url.pathname.endsWith('/arena.html')&&url.searchParams.get('story')==='2',{timeout:60000});
 await page.waitForFunction(()=>window.weeklyTest?.started,null,{timeout:120000});await page.evaluate(()=>weeklyTest.setPaused(true));
 const actual=await page.evaluate(()=>weeklyTest.ticket);assert.equal(actual.storyChapter,2);assert.deepEqual(actual.snapshot,firstSnapshot);
 assert.equal(calls.filter(c=>c.name==='ludus_story_start_v305').length,before+1,'one authenticated next-stage attempt');
 assert.equal(await page.evaluate(()=>Object.keys(sessionStorage).some(k=>k.startsWith('colosseum:story-next:v317:'))),false,'handoff is consumed once');
 console.log('Arena Sisi: 1.5 second review, six second gold fill, automatic authenticated next battle with same equipment.');
}
async function lateAndLarge(){
 const large=catalog.chaptersFor(week().id).find(c=>c.playerCount===10&&c.enemyCount===10);assert.ok(large,'weekly route includes at least one 10v10');
 for(const id of [large.id,190,200]){
  progress(owner).highest=id-1;const actors=await enter(id);
  if(id===190)assert.ok(actors.actors.filter(f=>f.team===0).length<=3,'190 remains a small team');
  await screenshot('weekly-battle-'+id);await finish(true);
  if(id===200){await page.waitForFunction(()=>document.getElementById('result').dataset.storySaved==='true',null,{timeout:15000});assert.equal(await page.locator('#again').isVisible(),false);assert.doesNotMatch(await page.locator('#result').innerText(),/Bölüm\s*201|201\.\s*Bölüm|BÖLÜM\s*201/);}
  else await page.locator('#again:enabled').waitFor({timeout:15000});
  assert.equal(progress(owner).highest,id);console.log('Weekly '+id+': exact real models, champion, '+actors.chapter.playerCount+'v'+actors.chapter.enemyCount+', safe result navigation.');
 }
}
async function weekAndOwnerGuards(){
 const previousGold=account(owner).gold,previousRecognition={...account(owner).recognition},oldWeek=week().id;
 serverNow+=7*86400000;await preparation(1);assert.notEqual(week().id,oldWeek);assert.equal(progress(owner).highest,0);assert.equal(account(owner).gold,previousGold);assert.deepEqual({...account(owner).recognition},previousRecognition);
 assert.match(await page.locator('#storyProgress').innerText(),/^0\s*\/\s*200$/);
 await page.evaluate(()=>localStorage.setItem(StoryCampaignV303.progressKey('11111111-1111-4111-8111-111111111111'),JSON.stringify({completed:Array.from({length:200},(_,i)=>i+1)})));
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#enter:enabled').waitFor({timeout:30000});assert.match(await page.locator('#storyProgress').innerText(),/^0\s*\/\s*200$/,'old local progress cannot unlock weekly path');
 await enter(1,{ready:true});serverNow+=7*86400000;await finish(true,{expired:true});await page.locator('#again:enabled').waitFor({timeout:15000});
 assert.match(await page.locator('#resultTitle').innerText(),/YENİ HAFTA/i);assert.equal(account(owner).gold,previousGold,'expired old-week fight cannot pay a new-week reward');assert.equal(progress(owner).highest,0);
 await page.locator('#again').click();await page.waitForURL(url=>url.pathname.endsWith('/savas.html')&&url.searchParams.get('story')==='1');await page.locator('#enter:enabled').waitFor({timeout:30000});
 await enter(1,{ready:true});const guardedUrl=page.url();owner=OTHER;
 await page.goto(guardedUrl,{waitUntil:'domcontentloaded',timeout:45000});
 await page.waitForFunction(()=>!location.pathname.endsWith('/arena.html')||document.querySelector('#fatal')?.textContent?.match(/kaydı|hesap|giriş|bulunamadı/i),null,{timeout:30000});
 assert.equal(progress(OTHER).highest,0);assert.equal(progress(OWNER).highest,0);assert.equal(account(OWNER).gold,previousGold);
 console.log('Weekly guards: new week starts at 1, currency/recognition persist, in-flight old-week win expires without rewards, legacy local clears ignored, another account cannot consume an attempt.');
}
(async()=>{
 await setup();await firstWinAndRetry();await lossAndReplay();await automaticNextMatch();await lateAndLarge();await weekAndOwnerGuards();
 assert.deepEqual(forbiddenCalls,[]);assert.deepEqual(failedAssets,[]);assert.deepEqual(errors,[]);
 console.log('V305 weekly browser integration passed in '+((Date.now()-startedAt)/1000).toFixed(1)+' seconds.');
})().catch(async error=>{console.error(error,errors,failedAssets,forbiddenCalls);if(page)try{console.error((await page.locator('body').innerText()).slice(0,12000));await screenshot('failure');}catch{}process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
