/* Real Story combat -> durable result -> next preparation / Story selector. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),screens=process.env.STORY_RESULTS_SCREENSHOT_DIR,startedAt=Date.now();
const errors=[],failedAssets=[],forbiddenCalls=[];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.glb':'model/gltf-binary'};
let browser,page,server,origin,snapshot;
function inject(source,needle,text){assert.equal(source.split(needle).length,2,'unique fixture marker');return source.replace(needle,text+'\n'+needle);}
const clientFixture=`LudusClient.create=()=>({
 auth:{getUser:async()=>({data:{user:{id:'fixture',is_anonymous:false}}})},
 from(name){
  const items=[['main_hand','weapon','gladius'],['off_hand','shield','large'],['helmet','helmet','gold'],['chest','chest','chest_plate'],['gloves','gloves','manica_leather'],['legs','legs','starter']].map(([slot,kind,model])=>({id:'owned-'+slot,kind,model,equipped_by:'test',equipped_slot:slot,stat_version:10,natural_rule_version:2,enhancement:2,natural_stats:LudusItemSystem.baseStats(kind),natural_percentages:{},emeralds:[]}));
  const data=name==='ludus_accounts'?{gold:1000}:name==='ludus_gladiators'?[{id:'test',name:'Test Murmillo',class:'murmillo',overall:50,level:1,status:'available'}]:name==='ludus_items'?items:[];
  const query={select:()=>query,eq:()=>query,single:()=>query,is:()=>query,limit:()=>query,order:()=>query,then(resolve){return Promise.resolve({data}).then(resolve)}};return query;
 },rpc:async name=>{if(/ludus_(start|finish)_battle/.test(name)){await window.recordForbiddenCall(name);throw Error('Story account write');}return {data:null};}
});`;
const arenaFixture=`
for(const method of ['stage','finish'])LudusBattle[method]=function(){window.recordForbiddenCall(method);throw Error('Story account result persistence');};
window.storyResultsTest={combat,models,setPaused,events,showResult,get started(){return started;},get ticket(){return LudusBattle.ticket;}};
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
 page.on('response',r=>{if(r.status()>=400&&/\.(?:glb|js|css|webp|png)(?:\?|$)/.test(r.url()))failedAssets.push(r.url());});
 await page.exposeFunction('recordForbiddenCall',name=>forbiddenCalls.push(name));
 await page.route('https://**',route=>route.abort());
 await page.route('**/savas.html*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:inject(fs.readFileSync(path.join(root,'savas.html'),'utf8'),' const $=id=>document.getElementById(id),client=LudusClient.create',clientFixture)}));
 await page.route('**/arena.html?*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:inject(inject(fs.readFileSync(path.join(root,'arena.html'),'utf8'),'var LudusBattle=',clientFixture),'mainMenu();Promise.all(',arenaFixture)}));
}
async function screenshot(name){if(screens)await page.screenshot({path:path.join(screens,name+'.png')});}
async function enter(id,first=false){
 if(first){
  await page.goto(origin+'/savas.html?story=1',{waitUntil:'domcontentloaded',timeout:45000});
  await page.locator('#enter:enabled').waitFor({timeout:30000});
  assert.equal(await page.locator('#storyTeamCount').innerText(),'1v1');
  await page.locator('#enter').click();
 }else{
  await page.evaluate(({id,snapshot})=>{
   localStorage.setItem(StoryCampaignV303.progressKey('fixture'),JSON.stringify({completed:Array.from({length:id-1},(_,i)=>i+1)}));
   StoryCampaignV303.prepareSelection(sessionStorage,id,snapshot.gladiator,snapshot.items,'fixture',localStorage);
  },{id,snapshot});
  await page.goto(origin+'/arena.html?story='+id,{waitUntil:'domcontentloaded',timeout:45000});
 }
 await page.waitForFunction(()=>window.storyResultsTest?.started,null,{timeout:120000});
 await page.evaluate(()=>storyResultsTest.setPaused(true));
 const current=await page.evaluate(()=>storyResultsTest.ticket.snapshot);
 if(first)snapshot=current;else assert.deepEqual(current,snapshot,'owned equipment survives chapter navigation');
}
async function finish(won,{storageFailure=false}={}){
 const expected=await page.evaluate(({won,storageFailure})=>{
  const t=storyResultsTest,c=t.combat,p=c.fighters[0];
  if(storageFailure){
   window.storyOriginalSetItem=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){if(key===StoryCampaignV303.progressKey('fixture'))throw new DOMException('Fixture quota exhausted','QuotaExceededError');return window.storyOriginalSetItem.call(this,key,value);};
  }
  c.random=()=>.999;c.time=91.28;
  Object.assign(c.stats,{damage:1234,damageTaken:87,hits:11,blocks:3,dodges:4,parries:5});
  t.setPaused(false);
  if(won){for(const f of c.fighters.slice(1))if(c.enemy(p,f))c.damage(p,f,1e6,'chest',false);}
  else{
   const enemy=c.fighters.find(f=>c.enemy(p,f));
   for(const f of c.fighters)if(f.team===0)c.damage(enemy,f,1e6,'chest',false);
  }
  t.events();
  return {snapshot:JSON.stringify(t.ticket.snapshot),stats:{...c.stats},time:c.time};
 },{won,storageFailure});
 await page.locator('#result[data-story-result="true"]:not([hidden])').waitFor({timeout:15000});
 const actual=await page.locator('#resultStats > div').evaluateAll(rows=>rows.map(row=>[row.querySelector('dt').textContent,row.querySelector('dd').textContent]));
 const number=value=>Math.max(0,Number(value)||0).toLocaleString('tr-TR',{maximumFractionDigits:0});
 const stats=expected.stats;
 assert.deepEqual(actual,[['Dövüş süresi',number(expected.time)+' sn'],['Verilen hasar',number(stats.damage)],['Alınan hasar',number(stats.damageTaken)],['İsabetli darbe',number(stats.hits)],['Alt edilen rakip',number(stats.kills)],['Blok',number(stats.blocks)],['Sıyrılma',number(stats.dodges)],['Savuşturma',number(stats.parries)]],'all eight UI statistics are actual combat counters');
 const state=await page.evaluate(()=>({snapshot:JSON.stringify(storyResultsTest.ticket.snapshot),outbox:Object.keys(localStorage).filter(k=>k.startsWith('ludus-result-v9:')),progress:StoryCampaignV303.readProgress(localStorage,'fixture')}));
 assert.equal(state.snapshot,JSON.stringify(snapshot));assert.equal(state.snapshot,expected.snapshot);assert.deepEqual(state.outbox,[]);
 assert.match(await page.locator('#resultTitle').innerText(),won?/ZAFER|TAMAMLANDI/i:/MAĞLUBİYET/i);
 return state;
}
async function responsiveResult(){
 const img=await page.locator('#storyResultImage').evaluate(async image=>{await image.decode();const response=await fetch(image.currentSrc);return {src:image.currentSrc,width:image.naturalWidth,height:image.naturalHeight,type:response.headers.get('content-type'),bytes:(await response.arrayBuffer()).byteLength};});
 assert.match(img.src,/assets\/story-v304\/season-magnus\.webp/);assert.ok(img.width>=800&&img.height>=400&&img.bytes>10000,'season art has real decoded image bytes');assert.match(img.type,/image\/webp/);
 for(const [width,height]of [[852,393],[568,320],[393,852]]){
  await page.setViewportSize({width,height});
  const layout=await page.evaluate(()=>{
   const selectors=['#resultStats > div','#again','#resultMenu','#storyResultChapter','#storyResultNextId','#storyResultNextTitle','#storyResultImage'];
   const boxes=selectors.flatMap(selector=>[...document.querySelectorAll(selector)].filter(n=>n.getClientRects().length).map(n=>{const r=n.getBoundingClientRect();return {text:n.textContent||n.alt,x:r.x,y:r.y,right:r.right,bottom:r.bottom};}));
   const result=document.getElementById('result');
   const summary=getComputedStyle(document.querySelector('#result .result-summary'));
   const colors=['#resultTitle','#storyResultSeason','#storyResultNextTitle','#resultStats dt','#resultStats dd'].map(selector=>({selector,color:getComputedStyle(document.querySelector(selector)).color}));
   return {boxes,colors,summaryBackground:summary.backgroundImage,rows:document.querySelectorAll('#resultStats > div').length,overflowX:document.documentElement.scrollWidth-innerWidth,overflowY:document.documentElement.scrollHeight-innerHeight,resultOverflowX:result.scrollWidth-result.clientWidth,resultOverflowY:result.scrollHeight-result.clientHeight};
  });
  assert.equal(layout.rows,8);
  assert.ok(layout.overflowX<=1&&layout.overflowY<=1&&layout.resultOverflowX<=1&&layout.resultOverflowY<=1,'no result scrolling at '+width+': '+JSON.stringify(layout));
  for(const box of layout.boxes)assert.ok(box.x>=-1&&box.y>=-1&&box.right<=width+1&&box.bottom<=height+1,`${width}×${height}: ${JSON.stringify(box)}`);
  assert.match(layout.summaryBackground,/gradient/,'Story statistics retain their dark panel rather than generic white paper');
  const luminance=color=>{const rgb=color.match(/[\d.]+/g).slice(0,3).map(v=>{v=Number(v)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
  const background=layout.summaryBackground.match(/rgba?\([^)]+\)/)?.[0];assert.ok(background,'panel has an explicit dark gradient');
  assert.ok(luminance(background)<.08,'dark Roman result panel');
  for(const item of layout.colors)assert.ok((luminance(item.color)+.05)/(luminance(background)+.05)>=4.5,'readable Story text contrast: '+JSON.stringify(item));
  assert.ok(await page.locator('#again').isVisible());assert.ok(await page.locator('#resultMenu').isVisible());
  await screenshot('story-result-'+width);
 }
}
async function winAndContinue(){
 await enter(1,true);const state=await finish(true,{storageFailure:true});
 assert.deepEqual(state.progress.completed,[],'failed write cannot unlock chapter 2');
 assert.equal(await page.locator('#again').isDisabled(),true);assert.ok(await page.locator('#rewardRetry').isVisible());
 assert.match(await page.locator('#rewardStatus').innerText(),/kaydedilemedi|kayıt|kaydı/i);
 await page.setViewportSize({width:568,height:320});
 const retryBox=await page.locator('#rewardRetry').boundingBox();assert.ok(retryBox&&retryBox.x>=0&&retryBox.y>=0&&retryBox.x+retryBox.width<=569&&retryBox.y+retryBox.height<=321,'storage retry remains reachable on small landscape');
 await screenshot('story-result-save-failed-568');
 await page.evaluate(()=>{Storage.prototype.setItem=window.storyOriginalSetItem;});
 await page.locator('#rewardRetry').click();await page.locator('#again:enabled').waitFor();
 assert.equal(await page.locator('#again').innerText(),'Devam');assert.equal(await page.locator('#resultMenu').innerText(),'Geri');
 const next=await page.evaluate(()=>({chapter:StorySeasonV303.get(2),progress:StoryCampaignV303.readProgress(localStorage,'fixture')}));
 assert.deepEqual(next.progress.completed,[1]);assert.equal(next.progress.unlocked,2);
 assert.match(await page.locator('#storyResultNextId').innerText(),/2/);
 assert.equal(await page.locator('#storyResultNextTitle').innerText(),next.chapter.title);
 await responsiveResult();
 await page.locator('#again').click();await page.waitForURL(url=>url.pathname.endsWith('/savas.html')&&url.searchParams.get('story')==='2');
 await page.setViewportSize({width:852,height:393});
 await page.locator('#enter:enabled').waitFor({timeout:30000});assert.match(await page.locator('#storyChapterTitle').innerText(),/2/);
 console.log('Chapter 1: real win, eight actual counters, failed write/retry, season bytes, three layouts, Devam -> chapter 2 preparation');
}
async function lossAndBack(){
 await enter(2);const state=await finish(false);
 assert.deepEqual(state.progress.completed,[1]);assert.equal(state.progress.unlocked,2,'loss cannot unlock chapter 3');
 assert.match(await page.locator('#again').innerText(),/Tekrar dene/i);
 await page.locator('#resultMenu').click();await page.waitForURL(url=>url.pathname.endsWith('/savas.html'));
 await page.locator('#storyChapterPicker').waitFor({timeout:30000});
 assert.match(await page.locator('#storyChapterTitle').innerText(),/2/);
 await page.locator('#storyChapterPicker').click();await page.locator('[data-story-chapter="3"]').waitFor();
 assert.match(await page.locator('[data-story-chapter="3"]').innerText(),/3/);
 console.log('Chapter 2: real loss leaves progress unchanged; Geri returns to Story chapter selection');
}
async function finalChapter(){
 await enter(200);const state=await finish(true);
 assert.equal(state.progress.completed.length,200);assert.equal(state.progress.unlocked,200);
 assert.equal(await page.locator('#again').isVisible(),false,'season final has no next battle');
 assert.ok(await page.locator('#resultMenu').isVisible());
 assert.doesNotMatch(await page.locator('#result').innerText(),/Bölüm\s*201|201\.\s*Bölüm|BÖLÜM\s*201/);
 await screenshot('story-result-final-200');
 console.log('Chapter 200: real final victory completes 200 chapters without a chapter 201 action');
}
(async()=>{
 await setup();await winAndContinue();await lossAndBack();await finalChapter();
 assert.deepEqual(forbiddenCalls,[]);assert.deepEqual(failedAssets,[]);assert.deepEqual(errors,[]);
 console.log('V304 Story results browser integration passed in '+((Date.now()-startedAt)/1000).toFixed(1)+' seconds.');
})().catch(async error=>{console.error(error,errors,failedAssets,forbiddenCalls);if(page)try{console.error(await page.locator('body').innerText());await screenshot('failure');}catch{}process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
