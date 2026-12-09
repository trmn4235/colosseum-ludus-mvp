/* Real pages/assets with isolated account fixtures; never creates a production battle. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright')),exercise=require('../gladiator-exercise-v46.js');
const root=path.resolve(process.env.LUDUS_TEST_ROOT||path.join(__dirname,'..')),out=process.env.LUDUS_TEST_OUTPUT||'/tmp/arena-v96',owner='00000000-0000-4000-8000-000000000001',battle='00000000-0000-4000-8000-000000000078';
// These historical suites verify fixes to the V213–218 source skin (finger
// rebasing, sleeve orientation and the V214/V217 texture comparison). Keep
// their original source model; current gameplay and V320 suites use Male Muscle.
const legacyCharacterTest=['LUDUS_CHARACTER_TEST','LUDUS_V214_TEST','LUDUS_V215_TEST','LUDUS_V216_TEST','LUDUS_V217_TEST','LUDUS_V218_TEST'].some(key=>process.env[key]==='1');
const fighters=Object.keys(exercise.profiles).map((type,i)=>({id:'g'+i,name:i?'Gladyatör '+i:'Cassius',class:type,owner_id:owner,overall:50,level:1,status:'available',session:null,stat_version:46,base_stats:exercise.profile(type),fatigue_value:0,exercise_units:0}));
const receipt={gold:100,diamonds:1,stone:{name:'Safir II'},kind:'legs',ludus_exp:100,extracted:Array.from({length:6},()=>({}))};
const fixture=`const fixtureUser={id:${JSON.stringify(owner)},is_anonymous:false,user_metadata:{}},fixtureFighters=${JSON.stringify(fighters)};window.__receipt=${JSON.stringify(receipt)};window.__finishCalls=[];
window.__fixtureClient={auth:{getUser:async()=>({data:{user:fixtureUser}}),getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({})},from:name=>{const value=name==='ludus_accounts'?{user_id:fixtureUser.id,ludus_name:'Tırman',gold:3760,diamonds:1}:name==='ludus_gladiators'?fixtureFighters:name==='ludus_battles'?{id:${JSON.stringify(battle)},owner_id:fixtureUser.id,mode:'solo20',rule_version:2,snapshot:{elite_v296:{version:296,sequence:1,commander:${JSON.stringify(process.env.LUDUS_COMMANDER_V296==='none'?null:process.env.LUDUS_COMMANDER_V296||'legatus')}},gladiator:{...fixtureFighters[0],combat_morale:90,combat_stamina_bonus:12},items:[]},loot:[]}:[];const b={select:()=>b,eq:()=>b,order:()=>b,single:async()=>({data:value}),then:(r,j)=>Promise.resolve({data:value}).then(r,j)};return b;},rpc:async(name,args)=>{if(name.startsWith('ludus_finish_battle')){__finishCalls.push({name,args});await new Promise(r=>setTimeout(r,700));return{data:__receipt};}return{data:name==='ludus_clan'||name==='ludus_clan_vault'?{server_now:new Date().toISOString(),clan:null,gladiators:fixtureFighters}:name==='ludus_progress'?{level:3,current_exp:0,next_exp:3000,claimable_count:0}:name==='ludus_imperial'?{server_now:new Date().toISOString(),missions:[],assignments:[],gladiators:fixtureFighters,is_admin:false,today:'2026-10-11'}:name==='ludus_daily_state'?{missions:[],claimed_count:0,bonus_claimed:false}:{server_now:new Date().toISOString(),gladiators:fixtureFighters}};}};`;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
let cleanup=async()=>{};
async function main(){
 fs.mkdirSync(out,{recursive:true});const current=fs.existsSync(root+'/arena-runtime-v96.js');
 const server=http.createServer((req,res)=>{
  const filename=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);
  if(!filename.startsWith(root+'/')||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404).end();return;}
  let body=fs.readFileSync(filename);
  if(filename.endsWith('/arena.html')&&legacyCharacterTest){
   const source=body.toString(),legacy=source.replace(/<script\b[^>]*src=["']gladiator-appearance-v320\.js[^"']*["'][^>]*><\/script>/g,'');
   assert.notEqual(legacy,source,'historical character fixture must explicitly select the legacy model');
   body=Buffer.from(legacy);
  }
  if(filename.endsWith('/arena.html'))body=Buffer.from(body.toString()
   .replace('function frame(now){const cpuStart','function frame(now){if(window.__stopLoop)return;const cpuStart')
   .replace('var LudusBattle=(function(){',fixture+'\nLudusClient.create=()=>window.__fixtureClient;var LudusBattle=(function(){')
   .replace('mainMenu();Promise.all([ticketReady',`window.__arena={renderScale:adaptiveQuality,get now(){return last;},combat,renderer,scene,camera,models,events,showResult,hud,saveReward,begin,setPaused,dropBatch,animateCharacter,renderWeapons,
    freeze:()=>{paused=true;window.__stopLoop=true;},
    step:(dt,run=true)=>{paused=!run;window.__stopLoop=false;frame(last+dt*1000);paused=true;window.__stopLoop=true;},
    resetResult:()=>{resultAt=0;$('result').hidden=true;resultRecorded=false;},
    get started(){return started;}};let drawCount=0;const originalRender=renderer.render;renderer.render=function(...args){drawCount++;return originalRender.apply(this,args)};window.__drawCount=()=>drawCount;
    mainMenu();Promise.all([ticketReady`));
  res.writeHead(200,{'content-type':mime[path.extname(filename)]||'application/octet-stream','cache-control':'no-store'}).end(body);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=process.env.LUDUS_TEST_ENGINE==='webkit'?await webkit.launch({headless:true}):await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--in-process-gpu','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 cleanup=async()=>{await browser.close();await new Promise(r=>server.close(r));};
 const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,deviceScaleFactor:2});await context.route('https://**',r=>r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/arena.html?battle='+battle,{waitUntil:'domcontentloaded'});
 if(current){assert.equal(await page.locator('#intro').count(),0);assert.ok(!await page.getByText('Arena hazırlanıyor',{exact:false}).count());}
 await page.waitForFunction(()=>window.__arena?.started&&__arena.combat.time>.05,null,{timeout:60000});await page.evaluate(()=>__arena.freeze());
 if(process.env.LUDUS_V296_TEST==='1'){
  await require('./elite-browser-v296.cjs')(page,out);
  assert.deepEqual(errors,[]);await cleanup();return;
 }
 if(process.env.LUDUS_V295_TEST==='1'){
  await require('./free-armour-browser-v295.cjs')(page,out);
  assert.deepEqual(errors,[]);await cleanup();return;
 }
 if(process.env.LUDUS_CHARACTER_TEST==='1'){
  const source=require('./character-motion-v213.cjs').runMotionCases.toString();
  const character=await page.evaluate(source=>new Function('return ('+source+')(window,{rates:[30,60],directions:8,hands:[false]})')(),source);
  fs.writeFileSync(out+'/character-v213.json',JSON.stringify(character,null,2));console.log(JSON.stringify({characterV213:character}));
 }
 if(process.env.LUDUS_V214_TEST==='1'){await require('./character-browser-v214.cjs')(page,out);if(process.env.LUDUS_V214_ONLY==='1'){assert.deepEqual(errors,[]);await cleanup();return;}}
 if(process.env.LUDUS_V215_TEST==='1'){await require('./character-browser-v215.cjs')(page,out);if(process.env.LUDUS_V215_ONLY==='1'){assert.deepEqual(errors,[]);await cleanup();return;}}
 if(process.env.LUDUS_V216_TEST==='1'){await require('./character-browser-v216.cjs')(page,out);if(process.env.LUDUS_V216_ONLY==='1'){assert.deepEqual(errors,[]);await cleanup();return;}}
 if(process.env.LUDUS_V217_TEST==='1'){await require('./character-browser-v217.cjs')(page,out);await require('./free-armour-browser-v295.cjs')(page,out);await require('./elite-browser-v296.cjs')(page,out);if(process.env.LUDUS_V217_ONLY==='1'){assert.deepEqual(errors,[]);await cleanup();return;}}
 if(process.env.LUDUS_V218_TEST==='1'){await require('./character-browser-v218.cjs')(page,out);if(process.env.LUDUS_V218_ONLY==='1'){assert.deepEqual(errors,[]);await cleanup();return;}}
 if(process.env.LUDUS_PERFORMANCE_TEST==='1')await require('./arena-budget-v187.cjs')(page);
 if(process.env.LUDUS_RENDER_SCALE_TEST==='1')await require('./render-scale-browser-v188.cjs')(page,'arena');
 if(process.env.LUDUS_FIT_TEST==='1'){await require('./armour-grip-browser-v166.cjs')(page,out);if(process.env.LUDUS_FIT_ONLY==='1'){assert.deepEqual(errors,[]);await cleanup();return;}}
 // Render exactly the same twenty fighters, camera, shadow mode and resolution in both revisions.
 const comparison=await page.evaluate(()=>{
  const a=__arena;a.renderer.setPixelRatio(1.25);a.renderer.shadowMap.enabled=true;a.renderer.shadowMap.autoUpdate=true;
  a.camera.position.set(0,6,12);a.camera.lookAt(0,1,0);
  let bodyMeshes=0,skeletons=0,poses=0;const bodies=[];
  const originalAnimate=ImportedGladiator.animate;ImportedGladiator.animate=function(...args){poses++;return originalAnimate.apply(this,args)};
  for(let i=0;i<a.models.length;i++){
   const f=a.combat.fighters[i],m=a.models[i];f.x=(i%5-2)*2.8;f.z=(Math.floor(i/5)-2)*3;f.action='idle';f.move=0;f.angle=0;
   ImportedGladiator.animate(f,m,0,1/60);m.root.visible=true;
   const own={elite:!!f.eliteBotV295,native:!!m.gladiatorAppearance,meshes:0,visible:0,bodies:0,visibleBodies:0,rigs:new Set()};
   m.visual.traverse(o=>{if(o.isSkinnedMesh&&!o.userData.wornEquipment164){own.meshes++;own.rigs.add(o.skeleton.bones[0]);if(o.visible)own.visible++;if(o.userData.part==='GladiatorSkin'){own.bodies++;if(o.visible)own.visibleBodies++;}}});
   skeletons+=own.rigs.size;bodyMeshes+=own.visible;bodies.push({...own,rigs:own.rigs.size});
  }
  a.renderer.render(a.scene,a.camera);const info={calls:a.renderer.info.render.calls,triangles:a.renderer.info.render.triangles,bodyMeshes,skeletons,geometries:a.renderer.info.memory.geometries,textures:a.renderer.info.memory.textures};
  const actual=a.renderer.render;a.renderer.render=()=>{};poses=0;
  for(let i=0;i<120;i++)a.step(1/60,false);
  const pausedPoses=poses;a.renderer.render=actual;ImportedGladiator.animate=originalAnimate;
  return {...info,bodies,pausedPoses};
 });
 console.log(JSON.stringify({current,comparison}));
 if(current){
  assert.equal(comparison.bodies.length,20);assert.equal(comparison.skeletons,20);
  for(const body of comparison.bodies){
   assert.equal(body.rigs,1);
   if(body.elite)assert.ok(body.visible>=1 && body.visible===body.meshes);
   else if(body.native){assert.equal(body.bodies,1);assert.equal(body.visibleBodies,1);assert.ok(body.visible>=4&&body.visible<=6,'one body with selected eyes, wrap, brow, hair and beard');}
   else {assert.equal(body.visible,1);assert.equal(body.meshes,1);}
  }
  assert.equal(comparison.pausedPoses,0);
 }
 await page.screenshot({path:out+'/arena-844.png'});
 for(const [w,h]of [[667,375],[932,430],[1024,768]]){await page.setViewportSize({width:w,height:h});await page.evaluate(()=>__arena.step(1/60));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:out+'/arena-'+w+'.png'});}
 await page.setViewportSize({width:844,height:390});
 if(process.env.LUDUS_AUTHORED_TEST==='1')await require('./combat-motion-browser-v163.cjs')(page,out);
 if(process.env.LUDUS_GEAR_TEST==='1')await require('./equipment-stability-browser-v164.cjs')(page,out);
 if(process.env.LUDUS_REALISM_TEST==='1')await require('./arena-realism-visual-v114.cjs')(page,out);
 if(process.env.LUDUS_STABILITY_TEST==='1')await require('./arena-stability-browser-v115.cjs')(page,out);
 if(process.env.LUDUS_FLOW_TEST==='1')await require('./combat-flow-browser-v165.cjs')(page,out);
 if(process.env.LUDUS_INPUT_TEST==='1'||process.env.LUDUS_FLOW_TEST==='1')await require('./combat-input-recovery-v165.cjs')(page);
 if(current){
  const stopped=await page.evaluate(()=>{__arena.step(1/60,false);const before=__drawCount(),time=__arena.combat.time;for(let i=0;i<60;i++)__arena.step(1/60,false);return {draws:__drawCount()-before,seconds:__arena.combat.time-time};});
  assert.equal(stopped.draws,0);assert.equal(stopped.seconds,0);
  await page.evaluate(()=>__arena.setPaused(false));await page.locator('#pause').click();await page.screenshot({path:out+'/pause.png'});await page.locator('#quality').selectOption('high');assert.equal(await page.evaluate(()=>__arena.renderer.getPixelRatio()),1.6);await page.locator('#quality').selectOption('low');assert.equal(await page.evaluate(()=>__arena.renderer.getPixelRatio()),1);await page.locator('#resume').click();await page.evaluate(()=>__arena.freeze());
 }
 await page.evaluate(()=>{__arena.combat.finished=true;__arena.combat.result='win';__arena.showResult();});
 await page.waitForFunction(()=>window.__finishCalls.length===1&&document.querySelector('#rewardStatus').textContent.includes('Ödüller'),null,{timeout:10000});
 await page.screenshot({path:out+'/result.png'});assert.equal(await page.locator('#resultMenu').isEnabled(),true);
 assert.deepEqual(errors,[]);
 // Missing critical assets still have a retry path; removing the old intro must not hide errors.
 if(current){const failedContext=await browser.newContext({viewport:{width:844,height:390}});await failedContext.route('https://**',r=>r.abort());const failed=await failedContext.newPage();await failed.route('**/Colosseum.glb',r=>r.fulfill({status:503,body:'unavailable'}));await failed.goto(base+'/arena.html?battle='+battle);await failed.waitForFunction(()=>getComputedStyle(document.querySelector('#fatal')).display!=='none',null,{timeout:20000});assert.equal(await failed.locator('#fatal button').isVisible(),true);await failedContext.close();}
 if(process.env.LUDUS_PERFORMANCE_TEST==='1')await require('./multiplayer-browser-v252.cjs')(context,base,out);
 fs.writeFileSync(out+'/report.json',JSON.stringify({current,comparison,errors,engine:process.env.LUDUS_TEST_ENGINE||'chromium',note:'Software-rendered browser, deterministic scene. Draw counts are not phone FPS.'},null,2));console.log(JSON.stringify({current,comparison,errors,out}));await cleanup();
}
main().catch(async e=>{console.error(e);await cleanup();process.exit(1)});
