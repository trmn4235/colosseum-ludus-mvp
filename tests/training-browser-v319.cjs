/* Real editor -> actual combat rehearsal, with every account write intercepted. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),screens=process.env.TRAINING_SCREENSHOT_DIR;
const errors=[],failedAssets=[],accountCalls=[];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.glb':'model/gltf-binary'};
let browser,page,server,origin;
const preservedKey='ludus-result-v9:existing-owner:existing-battle',preservedValue='{"owner":"existing-owner","payload":{"p_battle":"existing-battle","p_won":true,"p_stats":{}},"rpc":"ludus_finish_battle_v2"}';
function inject(source,needle,text){assert.equal(source.split(needle).length,2,'unique fixture injection: '+needle);return source.replace(needle,text+'\n'+needle);}
const clientFixture=`
LudusClient.create=()=>({
 auth:{getUser:async()=>{window.recordAccountCall('auth:getUser');return {data:{user:{id:'existing-owner',is_anonymous:false}}};},onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
 from(name){window.recordAccountCall('from:'+name);throw Error('Sandbox queried account inventory');},
 rpc(name){window.recordAccountCall('rpc:'+name);throw Error('Sandbox attempted account operation');}
});`;
const arenaFixture=`
window.trainingTest={combat,models,scene,camera,renderer,setPaused,events,showResult,saveReward,
 get started(){return started;},get paused(){return paused;},get ticket(){return LudusBattle.ticket;},
 stage:(...args)=>LudusBattle.stage(...args),finish:(...args)=>LudusBattle.finish(...args)};`;
async function setup(){
 if(screens)fs.mkdirSync(screens,{recursive:true});
 server=http.createServer((req,res)=>{
  const relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,''),file=path.join(root,relative);
  if(relative.split('/').includes('..')){res.writeHead(403).end();return;}
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 const options={headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
 if(process.env.CHROMIUM_EXECUTABLE_PATH)options.executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
 browser=await chromium.launch(options);
 page=await browser.newPage({viewport:{width:852,height:393},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&/\.(?:glb|cme|js|css|webp|png)(?:\?|$)/.test(r.url()))failedAssets.push(r.url());});
 await page.exposeFunction('recordAccountCall',name=>accountCalls.push(name));
 await page.route('https://**',route=>route.abort());
 await page.route('**/arena.html?*',route=>{
  let html=fs.readFileSync(path.join(root,'arena.html'),'utf8');
  html=inject(html,'var LudusBattle=(function(){',clientFixture);
  html=inject(html,'mainMenu();Promise.all(',arenaFixture);
  return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
 });
}
async function screenshot(name){if(screens)await page.screenshot({timeout:90000,path:path.join(screens,name+'.png')});}
async function checkPageBounds(){
 const b=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));
 assert.ok(b.sw<=b.w+1,'editor has no horizontal page overflow: '+JSON.stringify(b));
 assert.ok(b.sh<=b.h+1,'editor fits one viewport: '+JSON.stringify(b));
}
async function draft(){return page.evaluate(()=>TrainingSandboxV319.loadDraft(localStorage));}
async function settleEditor(){await page.waitForFunction(()=>!!globalThis.TrainingSandboxV319&&document.querySelector('select'));}
// Commit through a real blur: synthetic change leaves a second native change pending.
async function changeField(selector,value){const input=page.locator(selector);await input.fill(String(value));await input.press('Tab');}
async function chooseFighter(id){await page.locator('.fighter-choice[data-fighter-id="'+id+'"]').click();}
function firstFighter(config){return config.teams[0].fighters[0];}
async function beginArena(){
 await page.waitForURL('**/arena.html?practice=sandbox*',{timeout:15000});
 await page.waitForFunction(()=>window.trainingTest?.started,null,{timeout:120000});
 await page.evaluate(()=>trainingTest.setPaused(true));
}
async function battleState(){return page.evaluate(()=>({
 sandbox:trainingTest.ticket.trainingSandbox,
 fighters:trainingTest.combat.fighters.map(f=>({id:f.id,team:f.team,name:f.name,type:f.type,hp:f.hp,maxHp:f.maxHp,items:Object.values(f.equipment).map(e=>e.item),tokens:Object.values(f.equipment).map(e=>e.token),stats:f.itemStats,x:f.x,z:f.z})),
 snapshot:JSON.stringify(trainingTest.ticket),
 saved:sessionStorage.getItem(TrainingSandboxV319.selectionKey)
}));}
async function finishBattle(win){
 await page.evaluate(win=>{
  const t=trainingTest;t.combat.random=()=>.999;
  for(const f of t.combat.fighters)if(win?f.team!==0:f.team===0)f.hp=0;
  t.setPaused(false);t.combat.tick(1/60,{x:0,z:0,block:false});t.events();
 },win);
 await page.locator('#result:not([hidden])').waitFor({timeout:15000});
 assert.equal(await page.locator('#resultMode').innerText(),'ANTRENMAN');
 assert.equal(await page.locator('#resultRewards').innerText(),'');
 assert.equal(await page.locator('#rewardRetry').isVisible(),false);
 assert.equal(await page.locator('#again').isEnabled(),true);
 assert.equal(await page.locator('#resultMenu').isEnabled(),true);
 const guard=await page.evaluate(async()=>{
  const messages=[];for(const method of ['stage','finish'])try{await trainingTest[method](true,{});messages.push(null);}catch(error){messages.push(error.message);}
  await trainingTest.saveReward();dispatchEvent(new Event('online'));return messages;
 });
 assert.ok(guard.every(message=>/Antrenman/.test(message)),'native reward entry points reject practice');
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),preservedKey),preservedValue,'existing pending reward survives');
}

async function run(){
 await setup();
 await page.goto(origin+'/training.html?v=revision319',{waitUntil:'domcontentloaded'});await settleEditor();
 await page.evaluate(({key,value})=>localStorage.setItem(key,value),{key:preservedKey,value:preservedValue});
 for(const [width,height]of [[852,393],[874,402],[1440,900],[393,852]]){
  await page.setViewportSize({width,height});await checkPageBounds();
  const start=await page.locator('#startTraining').boundingBox();assert.ok(start&&start.y>=0&&start.y+start.height<=height+1,'launch remains visible');
  await screenshot('editor-'+width+'x'+height);
 }
 await page.setViewportSize({width:874,height:402});
 await changeField('#teamCount',20);
 assert.equal((await draft()).teams.length,20,'all twenty distinct teams can be configured');
 assert.equal(await page.locator('.fighter-choice').count(),20);await checkPageBounds();
 await changeField('#teamCount',3);
 await page.locator('.team-size[data-team-index="0"]').fill('2');
 await page.locator('.team-size[data-team-index="1"]').click();
 assert.deepEqual((await draft()).teams.map(team=>team.fighters.length),[2,1,1],'own-team size commits on blur');
 assert.equal(await page.locator('.team-size[data-team-index="1"]').evaluate(el=>document.activeElement===el),true,'first click after a team-size edit focuses the next input');
 await changeField('.team-size[data-team-index="1"]',2);
 assert.deepEqual((await draft()).teams.map(team=>team.fighters.length),[2,2,1]);
 await page.locator('#fighterName').fill('QA Titus');
 // A real click blurs the name input before the checkbox receives its click.
 // The blur save must not replace that checkbox and swallow the first action.
 await page.locator('#fighterQuickEnabled').click();
 assert.equal(firstFighter(await draft()).name,'QA Titus','blur saves edited name');
 assert.equal(firstFighter(await draft()).quick.enabled,true,'first click after name edit enables quick set');
 await page.locator('#fighterQuickEnabled').uncheck();
 await page.locator('#fighterClass').selectOption('hoplomachus');
 await changeField('#fighterLevel',24);assert.equal(firstFighter(await draft()).level,24);
 await page.locator('.gear-slot[data-slot="main_hand"]').click();
 await page.locator('#itemSelect').selectOption('gladius');
 await page.locator('#enhancement').selectOption('3');
 await changeField('[data-stat-base="physical_power"]',19.5);
 await page.locator('[data-stat-percent="physical_power"]').selectOption('65');
 await page.locator('#tab-emeralds').click();
 await page.locator('[data-emerald-index="0"]').selectOption('1');
 await page.locator('[data-emerald-percent="0"]').selectOption('75');
 await page.locator('[data-emerald-index="1"]').selectOption('15');
 await page.locator('[data-emerald-percent="1"]').selectOption('40');
 const custom=firstFighter(await draft()).items;
 assert.equal(custom.main_hand.enhancement,3);assert.equal(custom.main_hand.natural_stats.physical_power,19.5);
 assert.equal(custom.main_hand.natural_percentages.physical_power,65);
 assert.deepEqual(custom.main_hand.emeralds,[{id:1,value:75},{id:15,value:40}]);
 await page.locator('#fighterQuickLevel').selectOption('8');await page.locator('#fighterQuickEnabled').check();
 let resolved=await page.evaluate(()=>{const c=TrainingSandboxV319.loadDraft(localStorage);return TrainingSandboxV319.effectiveItems(c.teams[0].fighters[0],c.quick);});
 assert.ok(resolved.every(item=>item.enhancement===8&&item.emeralds.length===0&&Object.keys(item.natural_percentages).length===0),'quick +8 is a plain full equipped set');
 assert.deepEqual(firstFighter(await draft()).items,custom,'quick overlay preserves all custom objects');
 await page.locator('#globalQuickLevel').selectOption('12');await page.locator('#globalQuickEnabled').check();
 resolved=await page.evaluate(()=>TrainingSandboxV319.roster(TrainingSandboxV319.loadDraft(localStorage)).flatMap(row=>row.items));
 assert.ok(resolved.every(item=>item.enhancement===12&&item.emeralds.length===0),'global quick overrides every team');
 await page.locator('#globalQuickEnabled').uncheck();
 resolved=await page.evaluate(()=>{const c=TrainingSandboxV319.loadDraft(localStorage);return TrainingSandboxV319.effectiveItems(c.teams[0].fighters[0],c.quick);});
 assert.ok(resolved.every(item=>item.enhancement===8),'global off restores per-fighter quick state');
 await page.locator('#fighterQuickEnabled').uncheck();
 assert.deepEqual(firstFighter(await draft()).items,custom,'individual off restores the exact custom loadout');
 const current=await draft(),opponentId=current.teams[1].fighters[0].id;
 await chooseFighter(opponentId);
 await changeField('#fighterName','QA Rival');
 await page.locator('.gear-slot[data-slot="main_hand"]').click();await page.locator('#itemSelect').selectOption('heavy_mace');
 await page.locator('#fighterQuickLevel').selectOption('6');await page.locator('#fighterQuickEnabled').check();
 const savedDraft=await draft();
 await page.reload({waitUntil:'domcontentloaded'});await settleEditor();
 assert.deepEqual(await draft(),savedDraft,'draft persists through reload');
 const expected=await page.evaluate(()=>TrainingSandboxV319.roster(TrainingSandboxV319.loadDraft(localStorage)));
 await screenshot('custom-teams');await page.locator('#startTraining').click();await beginArena();
 let live=await battleState();
 assert.equal(live.sandbox,true);assert.deepEqual(live.fighters.map(f=>f.team),[0,0,1,1,2]);
 assert.deepEqual(live.fighters.map(f=>f.id),[0,1,2,3,4]);
 assert.equal(live.fighters[0].name,'QA Titus');assert.equal(live.fighters[0].type,'hoplomachus');
 for(let i=0;i<expected.length;i++){
  assert.deepEqual(live.fighters[i].items,expected[i].items,'configured equipment used by actual fighter '+i);
  assert.ok(live.fighters[i].tokens.every(token=>token===null),'no owned inventory token reaches combat');
  assert.ok(Number.isFinite(live.fighters[i].x)&&Number.isFinite(live.fighters[i].z));
 }
 assert.ok(live.fighters[0].stats.max_hp>=15,'emerald HP enters actual combat stats');
 assert.ok(live.fighters[0].stats.attack_speed>=1.6,'emerald attack speed enters actual combat stats');
 const render=await page.evaluate(()=>trainingTest.models.slice(0,trainingTest.combat.fighters.length).map(model=>{
  let vertices=0;model.root.traverse(o=>{if(o.isMesh)vertices+=o.geometry.attributes.position?.count||0;});return vertices;
 }));
 assert.ok(render.length===5&&render.every(vertices=>vertices>1000),'all five configured fighters have real rendered models');
 await screenshot('arena-paused');
 const beforeCombat=live.snapshot,selectionBefore=live.saved;
 await finishBattle(true);await screenshot('result-win');
 live=await battleState();assert.equal(live.snapshot,beforeCombat,'combat does not mutate ticket');assert.equal(live.saved,selectionBefore,'combat does not mutate stored selection');
 await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),page.locator('#again').click()]);await beginArena();
 live=await battleState();assert.equal(live.snapshot,beforeCombat,'retry restores initial full health and loadout snapshot');
 assert.ok(live.fighters.every(f=>f.hp===f.maxHp),'retry restores every fighter to full health');
 assert.deepEqual(live.fighters.map(f=>f.items),expected.map(f=>f.items));
 await finishBattle(false);await screenshot('result-loss');
 await page.locator('#resultMenu').click();await page.waitForURL('**/training.html*');await settleEditor();
 assert.deepEqual(await draft(),savedDraft,'edit from result restores original draft');
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),preservedKey),preservedValue);
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('ludus-result-v9:'))),[preservedKey],'practice never stages a reward');
}
(async()=>{
 await run();assert.deepEqual(accountCalls,[]);assert.deepEqual(failedAssets,[]);assert.deepEqual(errors,[]);
 console.log('V319 editor, live combat and account isolation browser regression passed.');
})().catch(async error=>{console.error(error,errors,failedAssets,accountCalls);if(page)try{console.error((await page.locator('body').innerText()).slice(0,12000));await screenshot('failure');}catch{}process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
