// Controlled cold navigation failures must recover in the same app instance.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..'),project='lryeeidutnlpgdesjxje';
const user={id:'00000000-0000-4000-8000-000000000314',aud:'authenticated',role:'authenticated',email:'entry@example.test',is_anonymous:false,user_metadata:{},app_metadata:{provider:'email'}};
const b64=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
function session(){const now=Math.floor(Date.now()/1000),exp=now+3600;return{access_token:b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub:user.id,role:'authenticated',aud:'authenticated',iat:now-120,exp})+'.fixture',refresh_token:'fixture-refresh-token',token_type:'bearer',expires_in:3600,expires_at:exp,user};}
let holdDestination=false,documentRequests=0;const pendingDocuments=new Set();
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://fixture');
 if(url.pathname==='/ludus.html'){
  documentRequests++;
  if(holdDestination){pendingDocuments.add(res);res.on('close',()=>pendingDocuments.delete(res));return;}
  res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><title>Ludus destination fixture</title><p id="arrived">Ludus</p>');return;
 }
 const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));
});
async function until(fn,timeout=3000){const end=Date.now()+timeout;while(!fn()){if(Date.now()>end)throw Error('Fixture condition timed out');await new Promise(r=>setTimeout(r,25));}}
async function setup(browser,base,scenario=''){
 documentRequests=0;const context=await browser.newContext({viewport:{width:852,height:393},hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[],snapshots=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',message=>{if(message.text().startsWith('ENTRY_FIXTURE:'))snapshots.push(JSON.parse(message.text().slice(14)));});
 await context.addInitScript(({key,value,scenario})=>{
  localStorage.setItem(key,JSON.stringify(value));
  addEventListener('pagehide',()=>{const button=document.getElementById('enter');if(button)sessionStorage.setItem('entryBeforeHide',JSON.stringify({label:button.textContent,disabled:button.disabled,busy:button.getAttribute('aria-busy'),message:document.getElementById('accountMessage').textContent}));});
  document.addEventListener('click',event=>{if(event.target.id!=='enter'||!scenario)return;setTimeout(()=>{
   if(scenario==='initial')dispatchEvent(new PageTransitionEvent('pageshow',{persisted:false}));
   if(scenario==='resume')dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
   if(scenario==='logout'){document.getElementById('logout').click();setTimeout(()=>document.getElementById('enter').click(),25);}
   const button=document.getElementById('enter');console.log('ENTRY_FIXTURE:'+JSON.stringify({label:button.textContent,disabled:button.disabled,busy:button.getAttribute('aria-busy'),message:document.getElementById('accountMessage').textContent}));
  },350);},true);
 },{key:'sb-'+project+'-auth-token',value:session(),scenario});
 await page.route('https://'+project+'.supabase.co/**',async route=>{
  const request=route.request(),url=new URL(request.url()),headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':request.headers()['access-control-request-headers']||'authorization,apikey,content-type,x-client-info'};
  const reply=(status,body)=>route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(body)});
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(url.pathname==='/auth/v1/user')return reply(200,user);
  if(url.pathname==='/auth/v1/logout'){await new Promise(r=>setTimeout(r,100));return route.fulfill({status:204,headers});}
  if(url.pathname==='/rest/v1/ludus_accounts'){assert.equal(request.method(),'GET');return reply(200,{ludus_name:'Navigation Fixture'});}
  if(url.pathname.startsWith('/rest/v1/rpc/'))return reply(200,{friends:[]});
  return reply(400,{error:'Unexpected fixture endpoint'});
 });
 await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.dataset.introState==='ready'&&!document.getElementById('enter').disabled);
 const point=await page.locator('#enter').evaluate(el=>{const r=el.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});
 return{context,page,point,errors,snapshots,tap:()=>page.touchscreen.tap(point.x,point.y),close:async()=>{assert.deepEqual(errors,[]);await context.close();}};
}
const snapshot="JSON.stringify({label:document.getElementById('enter').textContent,disabled:document.getElementById('enter').disabled,busy:document.getElementById('enter').getAttribute('aria-busy'),message:document.getElementById('accountMessage').textContent})";
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const passed=[];
 try{
  let f=await setup(browser,base);await f.tap();await f.page.waitForURL(url=>url.pathname==='/ludus.html'&&/^revision\d+$/.test(url.searchParams.get('v')||''));
  const leaving=await f.page.evaluate(()=>JSON.parse(sessionStorage.getItem('entryBeforeHide')));assert.equal(leaving.label,'Ludus açılıyor…');assert.equal(leaving.disabled,true);assert.equal(leaving.busy,'true');
  await f.page.goBack({waitUntil:'domcontentloaded'});await f.page.waitForFunction(()=>document.body.dataset.introState==='ready'&&!document.getElementById('enter').disabled);
  assert.equal(await f.page.locator('#enter').textContent(),'LUDUS’A GİR');assert.equal(await f.page.locator('#accountMessage').textContent(),'');
  await f.tap();await f.page.waitForURL('**/ludus.html*');assert.equal(documentRequests,2);await f.close();passed.push('first open paints progress; history return is immediately usable');

  holdDestination=true;f=await setup(browser,base,'initial');const firstTap=f.tap();await until(()=>documentRequests===1);const repeatedTap=f.tap();await until(()=>f.snapshots.length);
  const pending=f.snapshots[0];assert.equal(pending.label,'Ludus açılıyor…');assert.equal(pending.disabled,true);assert.equal(pending.busy,'true');assert.equal(pendingDocuments.size,1,'late initial pageshow does not cancel a genuine entry');
  assert.equal(documentRequests,1,'repeat touches do not restart the pending document download');
  await until(()=>pendingDocuments.size===0,16000);await Promise.all([firstTap,repeatedTap]);
  const recovered=JSON.parse(await f.page.evaluate(snapshot));assert.equal(recovered.disabled,false);assert.equal(recovered.busy,null);assert.match(recovered.message,/Yeniden denemek/);assert.ok(f.page.url().endsWith('/index.html'));
  holdDestination=false;await f.tap();await f.page.waitForURL('**/ludus.html*');assert.equal(documentRequests,2);await f.close();passed.push('stalled first document times out and retries in the same app; duplicate taps are ignored');

  holdDestination=true;f=await setup(browser,base,'resume');const resumeTap=f.tap();await until(()=>documentRequests===1);await until(()=>f.snapshots.length);
  await until(()=>pendingDocuments.size===0);await resumeTap;
  assert.equal(await f.page.locator('#enter').isDisabled(),false);assert.equal(await f.page.locator('#accountMessage').textContent(),'');
  holdDestination=false;await f.tap();await f.page.waitForURL('**/ludus.html*');await f.close();passed.push('restored pages cancel stale pending navigation and allow a fresh entry');

  holdDestination=true;f=await setup(browser,base,'logout');const logoutTap=f.tap();await until(()=>documentRequests===1);await until(()=>f.snapshots.length);
  await until(()=>pendingDocuments.size===0);await logoutTap;await f.page.waitForSelector('#login',{state:'visible'});
  assert.equal(await f.page.locator('#enter').isDisabled(),true);assert.equal(documentRequests,1);await f.close();passed.push('sign-out cancels pending entry and cannot leave an enabled account button');

  holdDestination=false;f=await setup(browser,base);await f.page.evaluate(()=>{window.requestAnimationFrame=()=>0;});await f.tap();await f.page.waitForURL('**/ludus.html*');assert.equal(documentRequests,1);await f.close();passed.push('bounded paint fallback enters even if animation-frame callbacks pause');
  console.log(JSON.stringify({pass:true,passed},null,2));
 }finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1;});
