/* Real preparation -> arena smoke and visual verification. No live account traffic. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),screens=process.env.STORY_GX_SCREENSHOT_DIR;
const errors=[],failedAssets=[],forbiddenCalls=[];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.glb':'model/gltf-binary'};
let browser,page,server;
function inject(source,needle,text){assert.equal(source.split(needle).length,2);return source.replace(needle,text+'\n'+needle);}
const clientFixture=`LudusClient.create=()=>({
 auth:{getUser:async()=>({data:{user:{id:'fixture',is_anonymous:false}}})},
 from(name){
  const items=[['main_hand','weapon','gladius'],['off_hand','shield','large'],['helmet','helmet','gold'],['chest','chest','chest_plate'],['gloves','gloves','manica_leather'],['legs','legs','starter']].map(([slot,kind,model])=>({id:'owned-'+slot,kind,model,equipped_by:'test',equipped_slot:slot,stat_version:10,natural_rule_version:2,enhancement:2,natural_stats:LudusItemSystem.baseStats(kind),natural_percentages:{},emeralds:[]}));
  const data=name==='ludus_accounts'?{gold:1000}:name==='ludus_gladiators'?[{id:'test',name:'Test Murmillo',class:'murmillo',overall:50,level:1,status:'available'}]:name==='ludus_items'?items:[];
  const query={select:()=>query,eq:()=>query,single:()=>query,is:()=>query,limit:()=>query,order:()=>query,then(resolve){return Promise.resolve({data}).then(resolve)}};return query;
 },rpc:async name=>{if(/ludus_(start|finish)_battle/.test(name)){await window.recordForbiddenCall(name);throw Error('Practice account write');}return {data:null};}
});`;
const arenaFixture=`
for(const method of ['stage','finish'])LudusBattle[method]=function(){window.recordForbiddenCall(method);throw Error('Practice result persistence');};
window.storyGXTest={combat,models,scene,camera,renderer,setPaused,events,showResult,get started(){return started;},get paused(){return paused;},get ticket(){return LudusBattle.ticket;}};
`;
async function setup(){
 if(screens)fs.mkdirSync(screens,{recursive:true});
 server=http.createServer((req,res)=>{
  const relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,''),file=path.join(root,relative);
  if(relative.split('/').includes('..')){res.writeHead(403).end();return;}
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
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
 await page.route('**/arena.html?*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:inject(fs.readFileSync(path.join(root,'arena.html'),'utf8'),'mainMenu();Promise.all(',arenaFixture)}));
}
async function screenshot(name){if(screens)await page.screenshot({path:path.join(screens,name+'.png')});}
async function checkBounds(selector){
 const viewport=page.viewportSize(),boxes=await page.locator(selector).evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {text:n.textContent,x:b.x,y:b.y,right:b.right,bottom:b.bottom};}));
 for(const b of boxes)assert.ok(b.x>=-1&&b.y>=-1&&b.right<=viewport.width+1&&b.bottom<=viewport.height+1,b.text+' fits '+JSON.stringify(b));
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];assert.ok(a.right<=b.x||b.right<=a.x||a.bottom<=b.y||b.bottom<=a.y,'controls do not overlap: '+a.text+' / '+b.text);}
}
async function inspectModel(key){
 const result=await page.evaluate(()=>{
  const t=storyGXTest,m=t.models[1],f=t.combat.fighters[1];m.root.updateMatrixWorld(true);
  let vertices=0,finite=true;m.root.traverse(o=>{if(o.isMesh){vertices+=o.geometry.attributes.position?.count||0;finite&&=o.matrixWorld.elements.every(Number.isFinite);}});
  const meshCount=node=>{let count=0;node?.traverse(o=>{
   if(!o.isMesh||!o.geometry.attributes.position?.count)return;
   for(let parent=o;parent;parent=parent.parent)if(!parent.visible)return;
   const size=new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
   if(Number.isFinite(size.length())&&size.length()>.01)count++;
  });return count;};
  const savedPosition=t.camera.position.clone(),savedQuaternion=t.camera.quaternion.clone();
  t.camera.position.set(m.root.position.x+1.5,1.6,m.root.position.z+3.6);t.camera.lookAt(m.root.position.x,1.1,m.root.position.z);t.renderer.render(t.scene,t.camera);
  const image=t.renderer.domElement.toDataURL('image/png').split(',')[1];
  t.camera.position.copy(savedPosition);t.camera.quaternion.copy(savedQuaternion);t.renderer.render(t.scene,t.camera);
  return {vertices,finite,image,modelType:m.type,weapon:f.weapon,shield:f.shieldStyle,helmet:f.helmetModel,chest:f.chestModel,arm:f.shoulderModel,weaponMeshes:meshCount(m.weaponAnchor),shieldMeshes:meshCount(m.gear.shield.group),helmetMeshes:meshCount(m.gear.helmet.group),weaponModel:m.weaponAnchor.children[0]?.userData.catalogId,shieldModel:m.gear.shield.group.userData.catalogId,helmetModel:m.gear.helmet.group.userData.catalogId,shieldVisible:m.gear.shield.group.visible};
 });
 assert.ok(result.vertices>1000&&result.finite,'real equipped model is rendered');
 assert.ok(result.weaponMeshes>0,'selected weapon geometry is loaded before combat starts');
 if(['gx2','gx3','gx4'].includes(key))assert.ok(result.shieldMeshes>0&&result.shieldVisible,'selected shield is physically rendered');
 if(key==='gx3'){assert.equal(result.weapon,'halberd');assert.equal(result.shield,'shield_viridis');assert.equal(result.weaponModel,'halberd');assert.equal(result.shieldModel,'shield_viridis');}
 if(key==='gx4'){assert.equal(result.weapon,'heavy_mace');assert.equal(result.shield,'shield_aquila');assert.equal(result.helmet,'steel_helmet');assert.equal(result.weaponModel,'heavy_mace');assert.equal(result.shieldModel,'shield_aquila');assert.equal(result.helmetModel,'steel_helmet');assert.ok(result.helmetMeshes>0);}
 if(screens)fs.writeFileSync(path.join(screens,key+'-model.png'),Buffer.from(result.image,'base64'));
}
async function runCase(key,index){
 await page.setViewportSize({width:852,height:393});
 await page.goto(`http://127.0.0.1:${server.address().port}/savas.html?choose=1`,{waitUntil:'domcontentloaded',timeout:45000});
 if(index===0){
  for(const [width,height]of [[852,393],[568,320]]){await page.setViewportSize({width,height});await checkBounds('#modePage .heading h1, #storyEntry');await page.locator('.arena-practice > summary').click();assert.equal(await page.locator('.arena-practice-list [data-mode]').count(),3);await checkBounds('.arena-practice > summary, .arena-practice-list [data-mode]');await page.locator('.arena-practice > summary').click();await screenshot('preparation-'+width);}
  await page.locator('.arena-practice > summary').click();await page.locator('#tab-multi').click();assert.equal(await page.locator('.arena-practice').isVisible(),false,'open practice drawer hides outside singleplayer');assert.equal(await page.locator('[data-mode="story-gx"]').isVisible(),false,'Story rehearsal is singleplayer only');
  await page.locator('#tab-single').click();if(await page.locator('.arena-practice').getAttribute('open')!==null)await page.locator('.arena-practice > summary').click();await page.setViewportSize({width:852,height:393});
 }
 await page.locator('.arena-practice > summary').click();
 await page.getByRole('button',{name:'Story savaşçıları',exact:true}).click();
 await page.locator('#enter:enabled').waitFor({timeout:25000});
 await page.locator('#storyGXPracticeSelect').selectOption(key);
 assert.equal(await page.locator('#storyGXPracticeSelect option').count(),5);
 for(const [width,height]of [[852,393],[568,320]]){await page.setViewportSize({width,height});await checkBounds('#modeTitle, #storyGXPracticeChoice');}
 await page.setViewportSize({width:852,height:393});await screenshot('selection-'+key);
 await page.locator('#enter').click();
 await page.waitForFunction(()=>window.storyGXTest?.started,null,{timeout:120000});
 await page.evaluate(()=>storyGXTest.setPaused(true));
 assert.ok(page.url().includes('practice=story-gx'));
 const state=await page.evaluate(()=>{const t=storyGXTest;return {key:t.ticket.storyGXPractice,items:Object.values(t.combat.fighters[1].equipment).map(e=>e.item.enhancement),tags:t.combat.fighters.map(f=>f.storyGX||null),teams:t.combat.fighters.map(f=>f.team),ids:t.combat.fighters.map(f=>f.id),drops:t.combat.allowDrops,enabled:t.combat.storyGXCombatV302.enabled,tactics:t.combat.storyGXTacticsV302.enabled,snapshot:JSON.stringify(t.ticket.snapshot),playerItems:Object.values(t.combat.fighters[0].equipment).map(e=>e.item.enhancement)};});
 assert.equal(state.key,key);assert.deepEqual(state.items,[7,7,7,7,7,7]);assert.equal(state.tags[1],key);
 assert.equal(state.enabled,true);assert.equal(state.tactics,true);assert.equal(state.drops,false);assert.deepEqual(state.playerItems,[2,2,2,2,2,2]);
 assert.deepEqual(state.ids,state.ids.map((_,i)=>i));assert.equal(state.ids.length,key==='gx5'?5:key==='gx3'?4:2);
 if(key==='gx3')assert.deepEqual(state.teams,[0,1,0,0]);if(key==='gx5')assert.deepEqual(state.teams,[0,1,1,1,0]);
 await inspectModel(key);await screenshot(key+'-paused');
 await page.evaluate(()=>{const t=storyGXTest,p=t.combat.fighters[0];t.combat.random=()=>.999;t.setPaused(false);for(const f of t.combat.fighters.slice(1))if(t.combat.enemy(p,f))t.combat.damage(p,f,1e6,'chest',false);t.events();});
 await page.locator('#result:not([hidden])').waitFor({timeout:12000});
 assert.equal(await page.locator('#resultMode').innerText(),'STORY SAVAŞÇILARI');
 assert.match(await page.locator('#rewardStatus').innerText(),/Antrenman/);
 assert.equal(await page.evaluate(()=>JSON.stringify(storyGXTest.ticket.snapshot)),state.snapshot,'combat never mutates saved player loadout');
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('ludus-result-v9:'))),[]);
 console.log(key+': owned loadout, +7 opponent, real equipped render, reward-free result');
}
(async()=>{
 await setup();let index=0;
 for(const key of (process.env.STORY_GX_CASES||'gx1,gx2,gx3,gx4,gx5').split(','))await runCase(key,index++);
 assert.deepEqual(forbiddenCalls,[]);assert.deepEqual(failedAssets,[]);assert.deepEqual(errors,[]);
 console.log('V302 Story rehearsal browser integration passed.');
})().catch(async error=>{console.error(error,errors,failedAssets,forbiddenCalls);if(page)try{console.error(await page.locator('body').innerText());await screenshot('failure');}catch{}process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
