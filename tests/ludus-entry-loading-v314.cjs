// The real Ludus document must paint its arrival screen before later scripts load.
// Every remote request and external photograph is blocked; no account is accessed.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),useWebkit=process.env.LUDUS_WEBKIT_TEST==='1';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://fixture').pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 const browser=await(useWebkit?webkit:chromium).launch({headless:true,...(!useWebkit&&process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),...(!useWebkit?{args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
 const context=await browser.newContext({viewport:{width:852,height:393},hasTouch:true,isMobile:true,serviceWorkers:'block'}),page=await context.newPage();
 const requests=[],errors=[],held=[];page.on('pageerror',error=>errors.push(error.message));
 try{
  await context.route('**/*',route=>{
   const request=route.request(),url=new URL(request.url());requests.push(url.pathname);
   if(url.origin!==base)return route.abort();
   // This is the first substantial dependency after the arrival controller.
   if(url.pathname==='/imperial-missions-v31.js'){held.push(route);return;}
   if(request.resourceType()==='image'||/\.(glb|gltf)$/.test(url.pathname))return route.abort();
   return route.continue();
  });
  await page.clock.install();
  const pendingScript=page.waitForRequest('**/imperial-missions-v31.js*');
  await page.goto(base+'/ludus.html?v=revision314',{waitUntil:'commit'});
  await pendingScript;
  // Timer polling also works before the parser has reached the body or painted a frame.
  await page.waitForFunction(()=>document.querySelector('#romeTravelLoading h1')?.textContent==='Ludus',null,{polling:100});
  const overlay=page.locator('#romeTravelLoading');await overlay.waitFor({state:'visible'});
  await page.waitForFunction(()=>document.readyState==='loading'&&!document.getElementById('scene'),null,{polling:100});
  assert.ok(held.length>0,'a later parser-blocking script is still pending');
  assert.equal(requests.some(url=>url.includes('rome-destinations-v148.js')),false,'Ludus arrival does not download the all-destinations preview bundle');
  const image=await page.evaluate(async()=>{
   const value=getComputedStyle(document.documentElement).getPropertyValue('--rome-travel-photo');
   const match=value.match(/url\(["']?(data:image\/webp;base64,[A-Za-z0-9+/=]+)/);
   if(!match)return{inline:false,value:value.slice(0,100)};
   const img=new Image();img.src=match[1];await img.decode();
   return{inline:true,width:img.naturalWidth,height:img.naturalHeight};
  });
  assert.equal(image.inline,true,'the arrival background reuses the already embedded photograph');assert.ok(image.width>0&&image.height>0);
  assert.equal(await overlay.locator('.rome-travel-recovery').isVisible(),false);
  await page.clock.fastForward(26000);
  assert.equal(await overlay.locator('.rome-travel-recovery').isVisible(),true,'a stalled script exposes recovery without restarting the app');
  assert.match(await overlay.locator('.rome-travel-stage').textContent(),/Yükleme uzadı/);
  assert.equal(await overlay.locator('button').isEnabled(),true);
  assert.equal(await overlay.locator('a').isVisible(),true);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pass:true,browser:useWebkit?'webkit':'chromium',pendingDependency:'imperial-missions-v31.js',inlineImage:image,recoveryVisible:true},null,2));
 }finally{await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
