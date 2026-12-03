/* NODE_PATH=/path/to/playwright:/path/to/portable/chromium AUDIO_TEST_PORTABLE=1 node tests/arena-expansion-browser-v300.cjs */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),screens=process.env.EXPANSION_SCREENSHOT_DIR;
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.glb':'model/gltf-binary'};
const errors=[],failedAssets=[],forbiddenCalls=[];
let browser,server,page;
let preparationChecked=false;

function injectBefore(source,needle,injection){
 assert.equal(source.split(needle).length,2,'fixture has one stable injection point: '+needle);
 return source.replace(needle,injection+'\n'+needle);
}
const clientFixture=`LudusClient.create=()=>({
 auth:{getUser:async()=>({data:{user:{id:'fixture',is_anonymous:false}}})},
 from(name){
  const data=name==='ludus_accounts'?{gold:1000}:name==='ludus_gladiators'?[{id:'test',name:'Test Murmillo',class:'murmillo',overall:50,level:1,status:'available'}]:[];
  const query={select:()=>query,eq:()=>query,single:()=>query,is:()=>query,limit:()=>query,order:()=>query,then(resolve){return Promise.resolve({data}).then(resolve)}};
  return query;
 },
 rpc:async(name,args)=>{
  if(/ludus_(start|finish)_battle/.test(name)){await window.recordForbiddenCall(name);throw Error('Practice attempted an account battle write: '+name);}
  return {data:null};
 }
});`;
const arenaFixture=`
const observed=[];
const originalDrain=combat.drain;
combat.drain=function(){const items=originalDrain.call(this);for(const e of items)observed.push({...e,time:this.time});if(observed.length>1000)observed.splice(0,observed.length-1000);return items;};
for(const method of ['stage','finish'])LudusBattle[method]=function(){window.recordForbiddenCall(method);throw Error('Practice attempted result persistence: '+method);};
window.expansionTest={combat,models,scene,camera,renderer,arenaSound,events,setPaused,showResult,observed,get started(){return started;},get paused(){return paused;},get ticket(){return LudusBattle.ticket;},get arrowViewCount(){return archerView.count;}};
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
 const launch={headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']};
 if(process.env.CHROMIUM_EXECUTABLE_PATH)launch.executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
 else if(process.env.AUDIO_TEST_PORTABLE==='1'){
  const {default:portable}=await import(require.resolve('@sparticuz/chromium'));
  launch.executablePath=await portable.executablePath();launch.args=[...portable.args,...launch.args];
 }
 browser=await chromium.launch(launch);
 page=await browser.newPage({viewport:{width:852,height:393},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 page.on('pageerror',e=>errors.push({url:page.url(),message:e.message}));
 page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource: net::ERR_FAILED/.test(m.text()))errors.push({url:page.url(),message:m.text()});});
 page.on('response',r=>{if(r.status()>=400&&/\.(?:glb|mp3|js|webp|png)(?:\?|$)/.test(r.url()))failedAssets.push(r.url());});
 await page.exposeFunction('recordForbiddenCall',name=>forbiddenCalls.push(name));
 await page.addInitScript(()=>{
  const proto=window.AudioContext?.prototype;if(!proto)return;
  const original=proto.createDynamicsCompressor;
  proto.createDynamicsCompressor=function(){
   const node=original.call(this),analyser=this.createAnalyser();analyser.fftSize=256;node.connect(analyser);
   const samples=new Float32Array(256);window.audioPeak=0;
   setInterval(()=>{analyser.getFloatTimeDomainData(samples);for(const n of samples)window.audioPeak=Math.max(window.audioPeak,Math.abs(n));},20);
   return node;
  };
 });
 // Every preparation-screen query is a local fixture. An accidental live account request cannot leave this browser.
 await page.route('https://**',route=>route.abort());
 await page.route('**/arena.html?*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:injectBefore(fs.readFileSync(path.join(root,'arena.html'),'utf8'),'mainMenu();Promise.all(',arenaFixture)}));
 await page.route('**/savas.html*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:injectBefore(fs.readFileSync(path.join(root,'savas.html'),'utf8'),' const $=id=>document.getElementById(id),client=LudusClient.create',clientFixture)}));
}

async function start(mode,key){
 await page.setViewportSize({width:852,height:393});
 await page.goto(`http://127.0.0.1:${server.address().port}/savas.html`,{waitUntil:'domcontentloaded',timeout:45000});
 if(!preparationChecked){
  for(const [width,height]of [[852,393],[568,320]]){
   await page.setViewportSize({width,height});
   const boxes=await page.locator('#modePage .heading h1, #storyEntry').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {text:n.textContent,x:b.x,y:b.y,right:b.right,bottom:b.bottom};}));
   assert.equal(boxes.length,2,'heading and weekly chapter hero remain visible');
   for(const b of boxes)assert.ok(b.x>=0&&b.y>=0&&b.right<=width&&b.bottom<=height,b.text+' fits preparation '+width);
   for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];assert.ok(a.right<=b.x||b.right<=a.x||a.bottom<=b.y||b.bottom<=a.y,'preparation headings and entries do not overlap '+width);}
   await page.locator('.arena-practice > summary').click();
   const practice=await page.locator('.arena-practice > summary, .arena-practice-list [data-mode]').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {text:n.textContent,x:b.x,y:b.y,right:b.right,bottom:b.bottom};}));
   assert.equal(practice.length,4,'practice menu retains all three entries');
   for(const b of practice)assert.ok(b.x>=-1&&b.y>=-1&&b.right<=width+1&&b.bottom<=height+1,b.text+' fits practice menu '+width);
   for(let i=0;i<practice.length;i++)for(let j=i+1;j<practice.length;j++){const a=practice[i],b=practice[j];assert.ok(a.right<=b.x+1||b.right<=a.x+1||a.bottom<=b.y+1||b.bottom<=a.y+1,'practice controls do not overlap '+width);}
   await page.locator('.arena-practice > summary').click();
   await screenshot('preparation-'+width);
  }
  await page.locator('.arena-practice > summary').click();
  await page.locator('#tab-multi').click();
  assert.equal(await page.locator('.arena-practice').isVisible(),false,'open practice drawer hides outside singleplayer');
  assert.equal(await page.locator('[data-mode="archers"]').isVisible(),false,'practice remains in singleplayer');
  assert.equal(await page.locator('[data-mode="animals"]').isVisible(),false);
  await page.locator('#tab-single').click();
  if(await page.locator('.arena-practice').getAttribute('open')!==null)await page.locator('.arena-practice > summary').click();
  await page.setViewportSize({width:852,height:393});preparationChecked=true;
 }
 await page.locator('.arena-practice > summary').click();
 await page.getByRole('button',{name:mode==='animals'?'Hayvan Arenası':'Okçu Görevi',exact:true}).click();
 await page.locator('#enter:enabled').waitFor({timeout:25000});
 const select=mode==='animals'?'#animalPracticeSelect':'#archerPracticeSelect';
 await page.locator(select).selectOption(key);
 for(const [width,height]of [[852,393],[568,320]]){
  await page.setViewportSize({width,height});
  const b=await page.locator(select).boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width&&b.y+b.height<=height,'practice selector fits '+width);
 }
 await page.setViewportSize({width:852,height:393});
 await page.locator('#enter').click();
 await page.waitForFunction(()=>window.expansionTest?.started,null,{timeout:120000});
 assert.ok(page.url().includes('practice='+mode));
 assert.equal(await page.evaluate(()=>expansionTest.arenaSound.getStatus().unlocked),false,'fresh arena document needs a gesture');
 await page.evaluate(()=>{for(const f of expansionTest.combat.fighters){f.hp=f.maxHp=10000;} });
 await page.keyboard.press('KeyK');
 await page.waitForFunction(()=>{const s=expansionTest.arenaSound.getStatus();return s.unlocked&&s.state==='running'&&s.loaded.length>20&&!s.loading;},null,{timeout:30000});
 const status=await page.evaluate(()=>expansionTest.arenaSound.getStatus());
 assert.equal(status.failed.length,0,'all requested samples decode');assert.equal(status.crowd,true);
 return status;
}

async function screenshot(name){if(screens)await page.screenshot({path:path.join(screens,name+'.png')});}
async function animalInspection(name){
 if(!screens)return;
 // Capture the real animated scene from its side. Restore the player's camera in this same JS turn.
 // This keeps short death clips and small animals visible in QA, even when the result modal is already open.
 const data=await page.evaluate(()=>{
  const t=expansionTest,m=t.models[1],spec=ArenaAnimalsV298.species[m.animal],p=t.camera.position.clone(),q=t.camera.quaternion.clone();
  const d=m.animal==='rhino'?4.5:m.animal==='crocodile'?3.5:2.8;
  t.camera.position.copy(m.root.position).add(new THREE.Vector3(d,Math.max(1.4,spec.height*1.25),d*.35));
  t.camera.lookAt(m.root.position.x,spec.height*.4,m.root.position.z);t.renderer.render(t.scene,t.camera);
  const image=t.renderer.domElement.toDataURL('image/png');
  t.camera.position.copy(p);t.camera.quaternion.copy(q);t.renderer.render(t.scene,t.camera);return image.split(',')[1];
 });
 fs.writeFileSync(path.join(screens,name+'-inspection.png'),Buffer.from(data,'base64'));
}

async function sampleAnimal(){
 return page.evaluate(()=>{
  const t=expansionTest,model=t.models.find(m=>m.animal),points=[],bones=[];
  model.root.updateMatrixWorld(true);
  model.root.traverse(n=>{
   if(n.isBone)bones.push(...n.matrixWorld.elements);
   if(!n.isSkinnedMesh)return;
   n.skeleton.update();const attr=n.geometry.attributes.position,step=Math.max(1,Math.floor(attr.count/128));
   for(let i=0;i<attr.count;i+=step){const v=new THREE.Vector3().fromBufferAttribute(attr,i);(n.applyBoneTransform||n.boneTransform).call(n,i,v);v.applyMatrix4(n.matrixWorld);points.push(v.x,v.y,v.z);}
  });
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<points.length;i++) {min[i%3]=Math.min(min[i%3],points[i]);max[i%3]=Math.max(max[i%3],points[i]);}
  return {state:model.state,clips:[...model.clips.keys()],sampledVertices:points.length/3,bones:bones.length/16,finite:[...points,...bones].every(Number.isFinite),min,max,dimensions:max.map((x,i)=>x-min[i]),time:model.current.time};
 });
}

function validAnimal(sample,key){
 assert.ok(sample.sampledVertices>0&&sample.bones>0,key+' uses a skinned model');
 assert.ok(sample.finite,key+' skin and bone transforms are finite');
 assert.ok(sample.dimensions.every(n=>n>.04&&n<12),key+' has sensible world dimensions: '+JSON.stringify(sample.dimensions));
 assert.ok(sample.min[1]>-1&&sample.max[1]<7,key+' stays near the arena floor: '+JSON.stringify([sample.min[1],sample.max[1]]));
 for(const clip of ['idle','walk','run','hit','death'])assert.ok(sample.clips.includes(clip),key+' provides '+clip);
}

async function animalCase(key){
 const status=await start('animals',key);
 assert.equal(status.selected,key);
 assert.equal(await page.evaluate(()=>expansionTest.combat.fighters.length),2);
 assert.equal(await page.evaluate(()=>expansionTest.models[1].animal),key);
 validAnimal(await sampleAnimal(),key);
 await page.waitForFunction(()=>expansionTest.observed.some(e=>e.type==='animalTell'),null,{timeout:25000});
 await page.waitForFunction(()=>expansionTest.models[1].state===expansionTest.combat.fighters[1].animalStrike);
 const attack=await sampleAnimal();validAnimal(attack,key);await screenshot(key+'-attack');await animalInspection(key+'-attack');
 await page.waitForFunction(()=>expansionTest.observed.some(e=>e.type==='hit'&&e.source===1&&e.id===0),null,{timeout:25000});
 await page.waitForFunction(k=>expansionTest.arenaSound.getStatus().played[k+'-call']>0,key,{timeout:10000});
 await page.evaluate(()=>{const t=expansionTest,[p,a]=t.combat.fighters;t.combat.damage(p,a,5,'chest',false);t.events();});
 await page.waitForFunction(()=>expansionTest.models[1].state==='hit',null,{timeout:5000});
 validAnimal(await sampleAnimal(),key+'-hit');
 assert.ok(await page.evaluate(k=>expansionTest.arenaSound.getStatus().played[k+'-hurt']>0,key));
 await page.waitForFunction(()=>window.audioPeak>.0001,null,{timeout:5000});
 await page.evaluate(()=>{const t=expansionTest,[p,a]=t.combat.fighters;t.combat.damage(p,a,1e6,'chest',false);t.events();});
 await page.waitForFunction(()=>expansionTest.models[1].state==='death'&&expansionTest.combat.fighters[1].deadTime>.5,null,{timeout:8000});
 validAnimal(await sampleAnimal(),key+'-death');await screenshot(key+'-death');
 await page.locator('#result:not([hidden])').waitFor({timeout:15000});
 assert.ok(await page.evaluate(()=>{const m=expansionTest.models[1];return m.state==='death'&&m.current.time>=m.clips.get('death').duration-1e-6;}),'result waits for the complete rendered animal death clip');
 validAnimal(await sampleAnimal(),key+'-death-complete');await animalInspection(key+'-death-complete');
 assert.equal(await page.evaluate(()=>expansionTest.arenaSound.getStatus().voices),0,'animal result is silent');
 const result=await page.locator('#result').innerText();
 assert.ok(!/kaydediliyor/.test(result),'practice does not queue account persistence');
 console.log(key+': visible skinned attack/hit/death, decoded call/hurt, silent practice result');
}

async function mobilePause(){
 await page.getByRole('button',{name:'Duraklat',exact:true}).click();
 assert.equal(await page.evaluate(()=>expansionTest.arenaSound.getStatus().voices),0);
 assert.equal(await page.evaluate(()=>expansionTest.arenaSound.getStatus().crowd),false);
 const frozen=await page.evaluate(()=>({time:expansionTest.combat.time,arrows:expansionTest.combat.archeryV300.arrows}));
 assert.equal(await page.evaluate(()=>expansionTest.arrowViewCount),0,'paused projectiles are hidden');
 for(const [width,height]of [[1536,706],[932,430],[874,402],[852,393],[667,375],[568,320]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  for(const open of [false,true]){
   await page.locator('.pause-help').evaluate((e,value)=>{e.open=value;},open);
   for(const id of ['arenaSoundEnabled','arenaEffectsVolume','arenaCrowdVolume','resume','restart','menu']){
    const b=await page.locator('#'+id).boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,id+' fits '+width+' guide='+open);
   }
  }
 }
 await screenshot('archer-pause-568');
 assert.deepEqual(await page.evaluate(()=>({time:expansionTest.combat.time,arrows:expansionTest.combat.archeryV300.arrows})),frozen,'pause freezes combat and projectile positions while settings are used');
 await page.setViewportSize({width:852,height:393});await page.locator('.pause-help').evaluate(e=>{e.open=false;});
 await page.locator('#resume').click();
}

async function archerCase(role){
 await start('archers',role);
 assert.equal(await page.evaluate(()=>expansionTest.ticket.archerPractice),role);
 const roster=await page.evaluate(()=>expansionTest.combat.fighters.map(f=>({id:f.id,team:f.team,archer:!!f.archerV300,weapon:f.weapon,shield:f.shield})));
 assert.equal(roster.length,role==='ally'?4:2);assert.equal(roster[1].archer,true);
 assert.equal(roster[1].team,role==='ally'?roster[0].team:1);
 assert.equal(roster[1].weapon,null);assert.equal(roster[1].shield,false);
 await page.waitForFunction(()=>expansionTest.models[1].archerBowV300?.userData.arrow.visible,null,{timeout:25000});
 const draw=await page.evaluate(()=>{
  const t=expansionTest,f=t.combat.fighters[1],m=t.models[1],bow=m.archerBowV300;
  return {action:f.action,draw:ArenaArcherV300.drawWeight(f),attached:bow.parent===m.offhandAnchor,finite:bow.matrixWorld.elements.every(Number.isFinite),authored:ArenaArcherV300.authoredChoice(f),stringPoints:bow.userData.string.geometry.attributes.position.count};
 });
 assert.equal(draw.action,'bowshot');assert.equal(draw.attached,true);assert.equal(draw.finite,true);assert.equal(draw.authored[0],'bowDraw');assert.equal(draw.stringPoints,3);
 await screenshot('archer-'+role+'-draw');
 await page.waitForFunction(()=>expansionTest.observed.some(e=>e.type==='bowshot'),null,{timeout:25000});
 await page.waitForFunction(()=>expansionTest.observed.some(e=>e.type==='hit'&&e.projectile==='arrow'),null,{timeout:40000});
 await page.waitForFunction(()=>expansionTest.observed.some(e=>e.type==='arrowimpact'&&e.surface==='flesh'),null,{timeout:10000});
 await screenshot('archer-'+role);
 // The final integration exposes archer combat state through its installed module; inspect actual events, never inject impacts.
 const events=await page.evaluate(()=>expansionTest.observed.filter(e=>['bowdraw','bowshot','arrowimpact','hit'].includes(e.type)));
 assert.ok(events.some(e=>e.type==='bowdraw'));assert.ok(events.some(e=>e.type==='bowshot'));assert.ok(events.some(e=>e.type==='arrowimpact'));
 const arrowHits=events.filter(e=>e.type==='hit'&&e.projectile==='arrow');
 assert.ok(arrowHits.length>0);
 for(const e of arrowHits){assert.equal(e.source,roster[1].id);assert.notEqual(roster.find(f=>f.id===e.id).team,roster[1].team,'arrows only hurt the opposing team');}
 if(role==='enemy'){
  assert.ok(arrowHits.some(e=>e.id===0),'enemy archer damages the player');
  await page.waitForFunction(()=>expansionTest.combat.archeryV300.arrows.length>0&&expansionTest.arrowViewCount>0,null,{timeout:15000});
  await mobilePause();
 }
 const sound=await page.evaluate(()=>expansionTest.arenaSound.getStatus());
 assert.equal(sound.failed.length,0);assert.ok(sound.loaded.some(f=>/bow-draw/.test(f))&&sound.loaded.some(f=>/arrow-hit/.test(f)),'archer samples are decoded');
 await page.evaluate(()=>{const t=expansionTest,p=t.combat.fighters[0];for(const f of t.combat.fighters.slice(1))if(t.combat.enemy(p,f))t.combat.damage(p,f,1e6,'chest',false);t.events();});
 await page.locator('#result:not([hidden])').waitFor({timeout:10000});
 assert.equal(await page.evaluate(()=>expansionTest.combat.archeryV300.arrows.length),0,'result clears projectile simulation');
 assert.equal(await page.evaluate(()=>expansionTest.arrowViewCount),0,'result clears projectile meshes');
 await page.keyboard.press('KeyK');
 assert.equal(await page.evaluate(()=>expansionTest.arenaSound.getStatus().voices),0,'result interaction cannot restart sound');
 console.log('archer '+role+': actual preparation route, draw/release/projectile impact');
}

(async()=>{
 await setup();
 for(const name of (process.env.EXPANSION_CASES||'rhino,hyena,crocodile,archer-enemy,archer-ally').split(',')){
  assert.ok(['rhino','hyena','crocodile','archer-enemy','archer-ally'].includes(name),'known test case');
  if(name.startsWith('archer-'))await archerCase(name.slice(7));else await animalCase(name);
 }
 assert.deepEqual(forbiddenCalls,[],'practice never creates or saves an account battle');
 assert.deepEqual(failedAssets,[],'every referenced local asset exists');assert.deepEqual(errors,[],'no browser runtime errors');
 console.log('V300 browser integration passed.');
})().catch(async e=>{
 console.error(e);
 if(page){
  console.error('Browser errors:',errors,'Missing assets:',failedAssets,'Forbidden calls:',forbiddenCalls);
  try{console.error('Last arena state:',await page.evaluate(()=>window.expansionTest?{
   fighters:expansionTest.combat.fighters.map(f=>({id:f.id,animal:f.animal,archer:f.archerV300,hp:f.hp,action:f.action,timer:f.timer,deadTime:f.deadTime,x:f.x,z:f.z})),
   models:expansionTest.models.filter(m=>m.animal).map(m=>({animal:m.animal,state:m.state,time:m.current?.time,deathDuration:m.clips.get('death')?.duration})),recent:expansionTest.observed.slice(-15),sound:expansionTest.arenaSound.getStatus(),started:expansionTest.started
  }:document.body.innerText.slice(-1200)));await screenshot('failure');}catch{}
 }
 process.exitCode=1;
}).finally(async()=>{await browser?.close();server?.close();});
