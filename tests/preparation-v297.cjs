// Actual preparation page and decoded models, with isolated local account data.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const sharp=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/sharp':'sharp');
const root=path.resolve(__dirname,'..'),out=process.env.LUDUS_TEST_OUTPUT||'/tmp/preparation-v297';
const types=['murmillo','thraex','hoplomachus','secutor','retiarius','provocator','scissor'];
const roster=types.map((type,i)=>({id:'g'+i,class:type,name:type,level:1,status:'available',overall:50,experience:0}));
const items=['halberd','mace','spear','heavy_mace','gladius','trident','sica','whip','warhammer'].map(model=>({id:model,model,kind:'weapon',name:model,enhancement:0}));
items.push(...['shield_viridis','shield_aquila','small','round'].map(model=>({id:model,model,kind:'shield',name:model,enhancement:0})),{id:'helmet',kind:'helmet',model:'gladiator',name:'Miğfer'},{id:'legs',kind:'legs',model:'greaves',name:'Bacaklık'});
const fixture=`window.__fixture={auth:{getUser:async()=>({data:{user:{id:'test',is_anonymous:false}}})},from:name=>{const data=name==='ludus_accounts'?{gold:1000}:name==='ludus_gladiators'?${JSON.stringify(roster)}:name==='ludus_items'?${JSON.stringify(items)}:[];const b={select:()=>b,eq:()=>b,is:()=>b,limit:()=>b,order:()=>b,single:async()=>({data}),then:(r,j)=>Promise.resolve({data}).then(r,j)};return b;},rpc:async name=>({data:name==='ludus_training_state'?{gladiators:${JSON.stringify(roster)}}:null})};LudusClient.create=()=>__fixture;`;
const expose=`window.__prep={get slots(){return getSlots()},get model(){return model},get state(){return state},get renderer(){return renderer},get scene(){return scene},get camera(){return camera},select(type,weapon,shield){selected=roster.find(g=>g.class===type);drafts.set(selected.id,{main_hand:weapon,off_hand:shield,helmet:'helmet',legs:'legs'});render();updatePreview();}};`;
let browser;const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();let body=fs.readFileSync(f);if(f.endsWith('/savas.html'))body=Buffer.from(body.toString().replace(" const $=id=>document.getElementById(id),client=LudusClient.create",fixture+"\n const $=id=>document.getElementById(id),client=LudusClient.create").replace(' load();\n})();',expose+'\n load();\n})();').replace('function frame(t){requestAnimationFrame(frame);','function frame(t){requestAnimationFrame(frame);if(window.__freeze224)return;'));res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(body);});
(async()=>{try{
 fs.mkdirSync(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1536,height:706}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**',r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/savas.html',{waitUntil:'domcontentloaded'});
 await page.locator('[data-mode="solo20"]').click();await page.waitForFunction(()=>window.__prep?.model,null,{timeout:60000});
 assert.equal(await page.locator('#modeTitle').innerText(),'SOLO 20');
 assert.equal(await page.locator('#inventory .item').count(),8);
 assert.equal(await page.locator('#fighters .fighter').count(),6);
 await page.locator('#inventory .item').filter({hasText:'Mızrak'}).click();assert.equal(await page.evaluate(()=>__prep.slots.main_hand),'spear');
 await page.locator('#nextItems').click();assert.equal(await page.locator('#inventory .item').count(),1);await page.locator('#previousItems').click();
 await page.locator('#nextFighters').click();assert.equal(await page.locator('#fighters .fighter').count(),1);await page.locator('#previousFighters').click();
 for(const [width,height]of [[1536,706],[844,390],[667,375]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(100);
  const dims=await page.evaluate(()=>{const rect=id=>{const r=document.querySelector(id).getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom,r:r.right}};return{roster:rect('#setupPage .roster'),inventory:rect('#setupPage .inventory'),start:rect('#enter'),stats:rect('#weeklyStatsButton'),icon:rect('#weeklyStatsButton svg'),width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight}});
  assert.ok(Math.abs(dims.roster.b-dims.inventory.b)<2,'side panels align');
  assert.ok(Math.abs(dims.stats.w-dims.stats.h)<2,'stats square');
  assert.ok(Math.abs((dims.stats.x+dims.stats.w/2)-(dims.icon.x+dims.icon.w/2))<1,'icon centered X');
  assert.ok(Math.abs((dims.stats.y+dims.stats.h/2)-(dims.icon.y+dims.icon.h/2))<1,'icon centered Y');
  assert.ok(dims.stats.r<=width&&dims.stats.b<=height&&dims.start.h>=28,'buttons visible');
  assert.ok(dims.scrollWidth<=width+1&&dims.scrollHeight<=height+1,'viewport fits');
  await page.screenshot({path:out+'/preparation-'+width+'.png'});
 }
 await page.locator('#weeklyStatsButton').click();await page.waitForSelector('#weeklyStatsV297[open]');
 await page.keyboard.press('Escape');
 await page.locator('#back').click();await page.locator('[data-mode="survival"]').click();assert.equal(await page.locator('#modeTitle').innerText(),'SURVIVAL');assert.equal(await page.locator('.prep-subtitle-v297').isVisible(),false);assert.equal(await page.locator('#weeklyStatsButton').innerText(),'');
 await page.locator('#back').click();await page.locator('[data-mode="4x5"]').click();assert.equal(await page.locator('#modeTitle').innerText(),'TAKIMLI ARENA');assert.match(await page.locator('.prep-subtitle-v297').innerText(),/TOPLAM 20/);
 assert.deepEqual(errors,[]);console.log('V297 preparation: real 3D model, gear selections, 8-item/6-fighter pagination, three landscape sizes, centered statistics icon, all modes passed.');
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
