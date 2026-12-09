/* Real V320 editor and GLB preview in an isolated browser fixture.
 * The only save target is an in-memory test record; all off-origin traffic is
 * blocked. Browser screenshots are evidence of this fixture, not a live account.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),screens=process.env.GLADIATOR_SCREENSHOT_DIR||'/tmp/gladiator-customizer-v320';
const errors=[],failedAssets=[],blockedRequests=[],loadedAssets=[];
let server,browser,page,origin;
function inline(pageName){return [...fs.readFileSync(path.join(root,pageName),'utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);}
function fixture(){
 const combat=inline('arena.html').find(s=>s.includes('var ArenaClasses='));
 const marker="if(typeof module!=='undefined')module.exports=install;else install(root.ArenaCombat,root.ArenaClasses);",ending="})(typeof window!=='undefined'?window:globalThis);";
 const combatStart=combat.indexOf('var ArenaClasses='),combatEnd=combat.indexOf(ending,combat.indexOf(marker,combatStart))+ending.length;
 const graphics=inline('ludus.html').find(s=>s.includes('var ImportedGladiator='));
 const rigMarker='return {load,create,animate,dispose,get loaded(){return !!template;}};',rigEnd=graphics.indexOf('})();',graphics.indexOf(rigMarker))+5;
 assert.ok(combatStart>=0&&combatEnd>combatStart&&graphics.indexOf(rigMarker)>=0,'extract exact production rig and combat scripts');
 const before=['owner-three-r160.js','ludus-manica-v119.js','arena-runtime-v96.js','combat-curves-v163.js','combat-motion-v163.js','arena-authored-data-v163.js','arena-authored-motion-v163.js','arena-anatomy-v166.js','arena-equipment-fit-v164.js','arena-motion-stability-v165.js','equipment-catalog-v167.js','gladiator-appearance-v320.js'];
 const after=['arena-fall-motion-v39.js','arena-ground-fall-v39.js','arena-roll-motion-v72.js','arena-roll-v72.js','arena-locomotion-data-v91.js','arena-locomotion-v91.js','training-motion-v50.js','gladiator-preview-v320.js','gladiator-customizer-v320.js'];
 const tag=file=>'<script src="/'+file+'"></script>';
 return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/gladiator-customizer-v320.css"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#e7e3db}</style></head><body>'+before.map(tag).join('')+'<script>'+combat.slice(combatStart,combatEnd)+'</script><script>'+graphics.slice(0,rigEnd)+'</script><script>async function ArenaAssetLoad(name){const response=await fetch(new URL(name,location.href));if(!response.ok)throw Error("Asset "+response.status+": "+name);return response.arrayBuffer();}ArenaAssets.warmArena=()=>{};</script>'+after.map(tag).join('')+`<script>
 window.qa={attempts:[],saved:[],notifications:[],failNext:false,record:{id:'00000000-0000-0000-0000-000000000320',name:'TITUS',class:'murmillo',appearance:null,appearance_revision:0}};
 window.editor=GladiatorCustomizer.create({appearance:GladiatorAppearance,createPreview:GladiatorPreviewV320.create,
  async save(payload){
   qa.attempts.push(JSON.parse(JSON.stringify(payload)));
   if(qa.failNext){qa.failNext=false;throw new Error('Deneme bağlantı hatası; seçimler korunmalı.');}
   qa.record={...qa.record,name:payload.name,appearance:JSON.parse(JSON.stringify(payload.appearance)),appearance_revision:qa.record.appearance_revision+1};
   const result={gladiator:qa.record,name:qa.record.name,appearance:qa.record.appearance,revision:qa.record.appearance_revision};
   qa.saved.push(JSON.parse(JSON.stringify(result)));return result;
  },onSaved(result){qa.notifications.push(JSON.parse(JSON.stringify(result)));}
 });
 window.openEditor=()=>editor.open({record:qa.record,type:'murmillo'});openEditor();
 </script></body></html>`;
}
async function setup(){
 const html=fixture();fs.mkdirSync(screens,{recursive:true});
 const mime={'.js':'application/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
 server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/fixture'){res.writeHead(200,{'Content-Type':mime['.html']});return res.end(html);}
  const file=path.resolve(root,'.'+decodeURIComponent(pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 const safari=process.env.LUDUS_WEBKIT_TEST==='1',options={headless:true};
 if(!safari){options.args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'];const executable=process.env.CHROMIUM_EXECUTABLE_PATH||process.env.CHROMIUM_PATH;if(executable)options.executablePath=executable;}
 browser=await(safari?webkit:chromium).launch(options);
 page=await browser.newPage({viewport:{width:874,height:402},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(/\.(?:glb|cme|js|css|webp|png|jpg)(?:\?|$)/.test(response.url())){if(response.status()>=400)failedAssets.push(response.url());else loadedAssets.push(response.url());}});
 await page.route('**/*',route=>{
  const url=route.request().url();if(url.startsWith(origin+'/')||url.startsWith('data:')||url.startsWith('blob:'))return route.continue();
  blockedRequests.push(url);return route.abort();
 });
 await page.goto(origin+'/fixture',{waitUntil:'domcontentloaded'});
}
const dialog=()=>page.locator('.gladiator-customizer');
const save=()=>page.locator('.gladiator-customizer [data-action="save"]');
async function ready(){await dialog().waitFor({state:'visible'});await page.waitForFunction(()=>{const b=document.querySelector('.gladiator-customizer [data-action="save"]');return b&&!b.disabled;},null,{timeout:120000});}
async function screenshot(name){await page.screenshot({path:path.join(screens,name+'.png')});}
async function tab(name){await page.locator('.gladiator-customizer [data-tab="'+name+'"]').click();}
async function field(name,value){
 const input=page.locator('.gladiator-customizer [name="'+name+'"]');
 const kind=await input.evaluate(el=>({tag:el.tagName,type:el.type}));
 if(kind.tag==='SELECT')await input.selectOption(String(value));
 else if(kind.type==='range')await input.evaluate((el,value)=>{el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},value);
 else{await input.fill(String(value));await input.press('Tab');}
}
async function bounds(){
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const dimensions=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));
 assert.ok(dimensions.sw<=dimensions.w+1&&dimensions.sh<=dimensions.h+1,'editor fits viewport '+JSON.stringify(dimensions));
 for(const selector of ['[data-action="save"]','.gladiator-customizer-header [data-action="close"]','canvas']){
  const box=await dialog().locator(selector).boundingBox();
  assert.ok(box&&box.width>0&&box.height>0&&box.x>=-1&&box.y>=-1&&box.x+box.width<=dimensions.w+1&&box.y+box.height<=dimensions.h+1,selector+' remains inside viewport '+JSON.stringify(box));
 }
 const fields=await dialog().locator('.gladiator-customizer-fields').evaluate(panel=>{
  const bounds=panel.getBoundingClientRect();return [...panel.querySelectorAll('input,select')].map(input=>{const b=input.getBoundingClientRect();return {name:input.name,width:b.width,height:b.height,inside:b.left>=bounds.left-1&&b.right<=bounds.right+1&&b.top>=bounds.top-1&&b.bottom<=bounds.bottom+1};});
 });
 assert.ok(fields.length>0&&fields.every(field=>field.width>0&&field.height>0&&field.inside),'all current-tab fields remain visible without scrolling: '+JSON.stringify(fields));
}
async function combatEvidence(){
 const evidence=await page.evaluate(async()=>{
  const T=THREE,engine=ImportedGladiator,api=GladiatorAppearance,canvas=document.createElement('canvas'),shots=[],rows=[];
  const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});renderer.setSize(720,720);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.05,30);scene.background=new T.Color('#e9e4db');camera.position.set(2.4,1.45,4.1);camera.lookAt(0,1.05,0);
  scene.add(new T.HemisphereLight(0xfff7e7,0x818b96,2.1));const key=new T.DirectionalLight(0xfff5df,2.7);key.position.set(2,3,4);scene.add(key);const fill=new T.DirectionalLight(0xd8e6ff,1.25);fill.position.set(-3,2,1);scene.add(fill);
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const scenarios=[['shield-guard','murmillo','guard'],['sica-attack','thraex','attack'],['running','retiarius','run'],['net-cast','retiarius','netcast'],['scissor-pickup-net','scissor','pickup']];
  try{
   for(const [name,type,action]of scenarios){
    const appearance=api.normalize({...qa.record.appearance,hair:'short',beard:'scruffy'}),m=api.create(engine,320100,type,appearance),f=new ArenaCombat(()=>.999).reset('normal',type).fighters[0];scene.add(m.root);
    try{
     check(!!m.gladiatorAppearance,name+' must use the native Male Muscle model');
     Object.assign(f,{x:0,z:0,angle:0,hp:100,action:'idle',timer:0,move:0,walk:0,motionVersion:163,blocking:false,reaction:0,guardFlash:0,passiveEvade:0,helmet:false,appearance});
     let time=0;const draw=()=>{const before=JSON.stringify([f.x,f.z,f.hp,f.stamina,f.action,f.timer]);time+=1/60;engine.animate(f,m,time,1/60);check(before===JSON.stringify([f.x,f.z,f.hp,f.stamina,f.action,f.timer]),name+' altered combat state');};
     for(let i=0;i<18;i++)draw();
     const idle=m.boneEntries.map(([,bone])=>bone.quaternion.toArray());
     if(action==='guard')f.blocking=true;
     else if(action==='run'){f.move=1.6;f.running=true;}
     else if(action==='attack'){Object.assign(f,{action:'attack',attackLeft:false,attackWeapon:f.weapon,attackKind:'light',attackRegion:'chest',attackProfile:ArenaMotion.profile(f.weapon)});f.duration=f.attackProfile.duration;}
     else if(action==='netcast')Object.assign(f,{action:'netcast',duration:.9,netBusy:true});
     else {Object.assign(f,{action:'hook',duration:.55,attackLeft:true});for(let i=0;i<15;i++){f.timer=i/60;draw();}Object.assign(f,{action:'idle',timer:0,leftGear:'net',attackLeft:false});}
     for(let i=0;i<24;i++){f.timer=action==='attack'?(i+1)/24*f.duration*.45:(i+1)/60;if(f.move){f.walk+=7/60;f.z+=2.8/60;}draw();}
     await RomanVisualAssets.ready();m.root.position.set(0,0,0);m.teamMark.visible=false;m.root.updateMatrixWorld(true);
     let skin=0,visible=0; m.visual.traverse(o=>{if(o.isSkinnedMesh&&o.visible){visible++;if(o.userData.part==='GladiatorSkin')skin++;}});check(skin===1,name+' needs exactly one visible source body');
     const poseDifference=m.boneEntries.reduce((sum,[,bone],i)=>sum+bone.quaternion.toArray().reduce((n,v,j)=>n+Math.abs(v-idle[i][j]),0),0);
     check(poseDifference>.001,name+' must visibly advance beyond idle');check(m.boneEntries.every(([,bone])=>bone.matrixWorld.elements.every(Number.isFinite)),name+' finite rig pose');
     renderer.render(scene,camera);check(renderer.info.render.triangles>10000,name+' must render actual geometry');
     shots.push({name:'combat-'+name,png:canvas.toDataURL('image/png').split(',')[1]});rows.push({name,type,action:f.action,leftGear:f.leftGear,visibleMeshes:visible,poseDifference,triangles:renderer.info.render.triangles});
    }finally{engine.dispose(m);m.root.removeFromParent();}
   }
  }finally{renderer.dispose();}
  return {shots,rows};
 });
 for(const shot of evidence.shots)fs.writeFileSync(path.join(screens,shot.name+'.png'),Buffer.from(shot.png,'base64'));
 fs.writeFileSync(path.join(screens,'combat-poses.json'),JSON.stringify(evidence.rows,null,2));
}
async function run(){
 await setup();await ready();
 assert.ok(loadedAssets.some(url=>url.includes('gladiator-male-muscle-v320.glb')),'preview must load the actual new Male Muscle GLB');
 const rendered=await dialog().locator('canvas').evaluate(canvas=>{const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');return {width:canvas.width,height:canvas.height,webgl:!!gl};});
 assert.ok(rendered.width>0&&rendered.height>0&&rendered.webgl,'actual WebGL preview is active');
 for(const [label,width,height]of [['phone-landscape',874,402],['phone-portrait',393,852],['desktop',1440,900]]){
  await page.setViewportSize({width,height});
  for(const name of ['identity','body','face','hair']){await tab(name);await bounds();await screenshot(label+'-'+name);}
 }
 await page.setViewportSize({width:874,height:402});await tab('identity');await field('name','MARCUS');
 await tab('body');await field('height',182);await field('weight',.7);await field('muscle',.8);await field('skinTone',.65);
 await tab('face');await field('jaw',.5);await field('nose',-.3);await field('cheek',.25);
 await tab('hair');await field('hair','ponytail');await field('beard','full');await field('hairColor','#211b18');await field('beardColor','#ded9d0');await ready();await screenshot('custom-appearance');
 await save().click();await dialog().waitFor({state:'hidden'});
 const result=await page.evaluate(()=>({saved:qa.saved,notifications:qa.notifications,attempts:qa.attempts}));
 assert.equal(result.saved.length,1);assert.equal(result.notifications.length,1);assert.equal(result.saved[0].name,'MARCUS');
 assert.equal(result.attempts[0].expectedRevision,0,'save uses the opened owned-record revision');
 const appearance=result.saved[0].appearance;
 for(const [name,value]of Object.entries({height:182,weight:.7,muscle:.8,skinTone:.65,jaw:.5,nose:-.3,cheek:.25,hair:'ponytail',beard:'full',hairColor:'#211b18',beardColor:'#ded9d0'}))assert.equal(appearance[name],value,'saved '+name);
 assert.equal(appearance.model,'male_muscle');
 await page.evaluate(()=>openEditor());await ready();await tab('identity');assert.equal(await page.locator('[name="name"]').inputValue(),'MARCUS');
 await field('name','UNSAVED');await page.locator('.gladiator-customizer-header [data-action="close"]').click();await dialog().waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>qa.saved.length),1,'cancel must not save');
 await page.evaluate(()=>openEditor());await ready();await tab('identity');assert.equal(await page.locator('[name="name"]').inputValue(),'MARCUS','cancel discards draft name');
 await field('name','LUCIUS');await page.evaluate(()=>{qa.failNext=true;});await save().click();
 await page.waitForFunction(()=>qa.attempts.length===2);await dialog().waitFor({state:'visible'});
 assert.equal(await page.locator('[name="name"]').inputValue(),'LUCIUS','failed save retains draft');assert.equal(await page.evaluate(()=>qa.saved.length),1);
 await ready();await screenshot('save-failure-retains-draft');await save().click();await dialog().waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>qa.saved.at(-1).name),'LUCIUS','retry saves the same draft');
 assert.deepEqual(await page.evaluate(()=>qa.attempts.map(attempt=>attempt.expectedRevision)),[0,1,1],'reopen uses canonical revision and failed request preserves it');
 await combatEvidence();
 assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);assert.deepEqual(blockedRequests,[],'fixture must not contact a remote account or asset service');
 console.log('V320 real Male Muscle preview/editor browser PASS: responsive portrait/landscape/desktop, identity and cosmetic save, cancel, failed-save draft retention, isolated account writes.');
}
if(require.main===module)run().catch(async error=>{console.error(error,{errors,failedAssets,blockedRequests});if(page)try{await screenshot('failure');console.error((await page.locator('body').innerText()).slice(0,5000));}catch{}process.exitCode=1;}).finally(async()=>{await browser?.close();server?.closeAllConnections();server?.close();});
module.exports={fixture};
