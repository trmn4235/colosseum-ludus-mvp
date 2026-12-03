/* npm install --no-save playwright; npx playwright install --only-shell chromium; node tests/arena-audio-browser-v299.cjs */
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp','.json':'application/json'};
let browser,server;
(async()=>{
 server=http.createServer((req,res)=>{
  const relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,''),roots=[root,process.env.AUDIO_TEST_FALLBACK_ROOT].filter(Boolean);
  if(relative.split('/').includes('..')){res.writeHead(403).end();return;}
  const file=roots.map(r=>path.join(r,relative)).find(p=>fs.existsSync(p)&&fs.statSync(p).isFile());
  if(!file){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const launch={headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']};
 if(process.env.CHROMIUM_EXECUTABLE_PATH)launch.executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
 else if(process.env.AUDIO_TEST_PORTABLE==='1'){const {default:portable}=await import(require.resolve('@sparticuz/chromium'));launch.executablePath=await portable.executablePath();launch.args=[...portable.args,...launch.args];}
 browser=await chromium.launch(launch);
 const page=await browser.newPage({viewport:{width:852,height:393},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const errors=[],failedAudio=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('audio-v299'))failedAudio.push(r.url());});
 await page.addInitScript(()=>{
  // Inspect the output signal after the limiter, without changing game routing.
  const proto=window.AudioContext?.prototype;if(!proto)return;
  const original=proto.createDynamicsCompressor;
  proto.createDynamicsCompressor=function(){const node=original.call(this),analyser=this.createAnalyser();analyser.fftSize=256;node.connect(analyser);const samples=new Float32Array(256);window.audioPeak=0;setInterval(()=>{analyser.getFloatTimeDomainData(samples);for(const n of samples)window.audioPeak=Math.max(window.audioPeak,Math.abs(n));},20);return node;};
 });
 await page.route('https://**',route=>route.abort());
 await page.route('**/arena.html?*',route=>{
  const source=fs.readFileSync(path.join(root,'arena.html'),'utf8'),marker='mainMenu();Promise.all(';
  assert.equal(source.split(marker).length,2,'audio inspection attaches once to the real arena startup');
  return route.fulfill({contentType:'text/html; charset=utf-8',body:source.replace(marker,
   'window.audioTest={combat,arenaSound,events,setPaused,showResult,get started(){return started;}};'+marker)});
 });
 await page.route('**/savas.html*',route=>{
  const fixture=`LudusClient.create=()=>({auth:{getUser:async()=>({data:{user:{id:'fixture',is_anonymous:false}}})},from(name){const data=name==='ludus_accounts'?{gold:1000}:name==='ludus_gladiators'?[{id:'test',name:'Test Murmillo',class:'murmillo',overall:50,level:1,status:'available'}]:[];const query={select:()=>query,eq:()=>query,single:()=>query,is:()=>query,limit:()=>query,order:()=>query,then(resolve){return Promise.resolve({data}).then(resolve)}};return query;},rpc:async(name)=>{if(name.startsWith('ludus_start_battle'))throw Error('Practice called production start');return {data:null};}});`;
  return route.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(path.join(root,'savas.html'),'utf8').replace(' const $=id=>document.getElementById(id),client=LudusClient.create',fixture+'\n const $=id=>document.getElementById(id),client=LudusClient.create')});
 });
 await page.goto(`http://127.0.0.1:${server.address().port}/savas.html`,{waitUntil:'domcontentloaded',timeout:45000});
 await page.locator('.arena-practice > summary').click();
 await page.getByRole('button',{name:'Hayvan Arenası',exact:true}).click();
 await page.locator('#enter:enabled').waitFor({timeout:25000});
 await page.locator('#animalPracticeSelect').selectOption('elephant');await page.locator('#enter').click();
 await page.waitForFunction(()=>window.audioTest?.started,null,{timeout:100000});
 assert.equal(await page.evaluate(()=>audioTest.arenaSound.getStatus().unlocked),false,'fresh arena document waits for a gesture');
 await page.evaluate(()=>{const [p,a]=audioTest.combat.fighters;p.hp=p.maxHp=10000;a.hp=a.maxHp=10000;a.cooldown=100;});
 await page.keyboard.press('KeyK');
 await page.waitForFunction(()=>audioTest.arenaSound.getStatus().loaded.length===Object.values(ArenaAudioManifestV299.common).flat().length+Object.values(ArenaAudioManifestV299.animals.elephant).flat().length,null,{timeout:20000});
 let status=await page.evaluate(()=>audioTest.arenaSound.getStatus());
 assert.equal(status.state,'running');assert.equal(status.selected,'elephant');assert.equal(status.crowd,true);assert.equal(status.failed.length,0);
 assert.ok(status.loaded.every(p=>p.startsWith('combat/')||p.startsWith('animals/elephant-')||p.startsWith('../audio-v300/archer/')));
 await page.keyboard.press('KeyJ');
 await page.waitForFunction(()=>audioTest.arenaSound.getStatus().played.attack>0,null,{timeout:5000});
 await page.waitForFunction(()=>audioTest.combat.fighters[0].action==='idle');
 await page.keyboard.press('KeyL');
 await page.waitForFunction(()=>audioTest.arenaSound.getStatus().played.roll>0,null,{timeout:5000});
 // Real combat damage events pass through the same drain used by the visible match.
 await page.evaluate(()=>{const t=audioTest,[p,a]=t.combat.fighters;t.combat.damage(p,a,5,'chest',false);t.events();});
 assert.ok(await page.evaluate(()=>audioTest.arenaSound.getStatus().played['elephant-hurt']>0));
 await page.waitForFunction(()=>window.audioPeak>.0001,null,{timeout:5000});
 await page.getByRole('button',{name:'Duraklat',exact:true}).click();
 status=await page.evaluate(()=>audioTest.arenaSound.getStatus());assert.equal(status.voices,0);assert.equal(status.crowd,false);
 for(const [width,height]of [[1536,706],[932,430],[874,402],[852,393],[667,375],[568,320]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  for(const open of [false,true]){
   await page.locator('.pause-help').evaluate((e,open)=>{e.open=open;},open);
   for(const id of ['arenaSoundEnabled','arenaEffectsVolume','arenaCrowdVolume','resume','restart','menu']){
    const b=await page.locator('#'+id).boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,id+' fits '+width+' with guide '+open);
   }
   if(open){const guide=await page.locator('.pause-help').evaluate(e=>{const p=e.querySelector('p'),a=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {bottom:b.bottom,parentBottom:a.bottom,height:b.height,client:p.clientHeight,scroll:p.scrollHeight};});assert.ok(guide.height>=20&&guide.bottom<=guide.parentBottom+1,'guide text stays readable and scrollable '+width);}
  }
 }
 await page.setViewportSize({width:852,height:393});await page.locator('.pause-help').evaluate(e=>{e.open=false;});
 await page.locator('#arenaEffectsVolume').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#arenaEffectsVolume').inputValue(),'81','keyboard can adjust paused sound slider');
 await page.locator('#arenaCrowdVolume').fill('0');await page.locator('#arenaSoundEnabled').selectOption('off');
 await page.locator('#resume').click();assert.equal(await page.evaluate(()=>audioTest.arenaSound.getStatus().voices),0);
 await page.getByRole('button',{name:'Sesleri aç',exact:true}).click();
 status=await page.evaluate(()=>audioTest.arenaSound.getStatus());assert.equal(status.enabled,true);assert.equal(status.crowd,false,'crowd slider remains zero');
 // Decode every species using the real browser MP3 decoder; no full-model reload required.
 for(const species of await page.evaluate(()=>Object.keys(ArenaAudioManifestV299.animals))){
  status=await page.evaluate(async key=>{await audioTest.arenaSound.preload(key);return audioTest.arenaSound.getStatus();},species);
  assert.equal(status.failed.length,0,species);assert.equal(status.loaded.length,await page.evaluate(key=>Object.values(ArenaAudioManifestV299.common).flat().length+Object.values(ArenaAudioManifestV299.animals[key]).flat().length,species),species);
 }
 await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));});
 assert.equal(await page.evaluate(()=>audioTest.arenaSound.getStatus().voices),0);
 await page.evaluate(()=>{audioTest.combat.finished=true;audioTest.combat.result='win';audioTest.showResult();});
 await page.keyboard.press('KeyK');
 assert.equal(await page.evaluate(()=>audioTest.arenaSound.getStatus().voices),0,'result interaction cannot restart crowd');
 assert.deepEqual(failedAudio,[]);assert.deepEqual(errors,[]);
 console.log('Arena Chromium: all 54 samples decoded; real attack/roll/hurt events, nonzero audio output, mobile controls, mute, pause, background, result silence passed.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
