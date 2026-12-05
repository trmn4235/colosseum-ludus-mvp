// Real touch input during the intro fade: locator.click() would hide the inert bug by waiting.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),project='lryeeidutnlpgdesjxje',baseline=!!process.env.LOGIN_FIRST_TAP_BASELINE;
const user={id:'00000000-0000-4000-8000-000000000314',aud:'authenticated',role:'authenticated',email:'first-tap@example.test',is_anonymous:false,user_metadata:{},app_metadata:{provider:'email'}};
const b64=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
function session(){const now=Math.floor(Date.now()/1000),exp=now+3600;return{access_token:b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub:user.id,role:'authenticated',aud:'authenticated',iat:now-120,exp})+'.fixture',refresh_token:'fixture-refresh-token',token_type:'bearer',expires_in:3600,expires_at:exp,user};}
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://fixture');
 // Navigation is real, but the destination cannot read or mutate any game account.
 if(url.pathname==='/ludus.html'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><title>Ludus destination fixture</title><p id="arrived">Ludus</p>');return;}
 const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 const body=baseline&&url.pathname==='/login-intro-v40.js'?execFileSync('git',['show','HEAD:login-intro-v40.js'],{cwd:root}):fs.readFileSync(file);
 res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(body);
});
async function setup(browser,base,{portrait=false,reduced=false,holdAccount=false}={}){
 const context=await browser.newContext({viewport:portrait?{width:393,height:852}:{width:852,height:393},hasTouch:true,isMobile:true,reducedMotion:reduced?'reduce':'no-preference'}),page=await context.newPage();
 const state={reads:0,errors:[],release:null};page.on('pageerror',e=>state.errors.push(e.message));
 await context.addInitScript(({key,value})=>{
  localStorage.setItem(key,JSON.stringify(value));
  window.addEventListener('pointerdown',event=>sessionStorage.setItem('firstTapFixture',JSON.stringify({state:document.body.dataset.introState,inert:document.getElementById('entryPanel').inert,mainInert:document.querySelector('main.stage').inert,gateHidden:document.getElementById('landscapeGate').hidden,target:event.target.id})),true);
 },{key:'sb-'+project+'-auth-token',value:session()});
 await page.route('https://'+project+'.supabase.co/**',async route=>{
  const request=route.request(),url=new URL(request.url());
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':request.headers()['access-control-request-headers']||'authorization, apikey, content-type, x-client-info'};
  const reply=(status,body)=>route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(body)});
  if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(url.pathname==='/auth/v1/user')return reply(200,user);
  if(url.pathname==='/rest/v1/ludus_accounts'){
   assert.equal(request.method(),'GET');assert.equal(url.searchParams.get('user_id'),'eq.'+user.id);state.reads++;
   if(holdAccount)await new Promise(resolve=>{state.release=resolve;});
   return reply(200,{ludus_name:'First Tap Fixture'});
  }
  if(url.pathname.startsWith('/rest/v1/rpc/'))return reply(200,{friends:[]});
  return reply(400,{error:'Unexpected fixture endpoint'});
 });
 await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
 return{context,page,state};
}
async function welcome(page){await page.waitForFunction(()=>document.getElementById('welcomeName').textContent==='First Tap Fixture'&&!document.getElementById('enter').disabled);}
async function revealing(page,minOpacity=.35){await page.waitForFunction(min=>document.body.dataset.introState==='revealing'&&matchMedia('(orientation: landscape)').matches&&document.getElementById('landscapeGate').hidden&&!document.querySelector('main.stage').inert&&Number(getComputedStyle(document.getElementById('entryPanel')).opacity)>=min,minOpacity);}
async function tap(page){const point=await page.locator('#enter').evaluate(el=>{const r=el.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});await page.touchscreen.tap(point.x,point.y);}
async function arrived(f,expected='revealing'){
 await f.page.waitForURL('**/ludus.html*',{timeout:2000});
 const touch=await f.page.evaluate(()=>JSON.parse(sessionStorage.getItem('firstTapFixture')));
 assert.equal(touch.state,expected,'the physical tap happened during the intended intro phase');assert.equal(touch.inert,false);assert.equal(touch.mainInert,false);assert.equal(touch.gateHidden,true);assert.equal(touch.target,'enter');assert.equal(f.state.reads,1);assert.deepEqual(f.state.errors,[]);
 await f.context.close();
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 const useWebkit=!!process.env.LUDUS_WEBKIT_TEST;
 const browser=await(useWebkit?webkit:chromium).launch({headless:true,...(!useWebkit&&process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),...(!useWebkit?{args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
 const passed=[];
 try{
  let f=await setup(browser,base);await welcome(f.page);await revealing(f.page);await tap(f.page);
  if(baseline){
   await f.page.waitForTimeout(150);assert.ok(new URL(f.page.url()).pathname.endsWith('/index.html'),'the first physical tap is lost');
   const touch=await f.page.evaluate(()=>JSON.parse(sessionStorage.getItem('firstTapFixture')));assert.equal(touch.state,'revealing');assert.equal(touch.inert,true);assert.notEqual(touch.target,'enter');
   await f.page.waitForFunction(()=>document.body.dataset.introState==='ready');await tap(f.page);await arrived(f,'ready');
   console.log('PASS baseline reproduction: first touch during the visible fade is discarded; second touch after ready enters Ludus.');return;
  }
  await arrived(f);passed.push('stored account enters Ludus on one physical tap during the visible fade');

  f=await setup(browser,base,{portrait:true});await welcome(f.page);await f.page.waitForFunction(()=>document.body.dataset.introState==='artwork');
  assert.equal(await f.page.locator('#landscapeGate').isVisible(),true);await f.page.setViewportSize({width:852,height:393});await revealing(f.page);await tap(f.page);await arrived(f);passed.push('portrait launch then landscape enters on the first tap during reveal');

  f=await setup(browser,base);await welcome(f.page);await revealing(f.page,.05);
  await f.page.setViewportSize({width:393,height:852});
  // WebKit may resolve viewport resizing before its orientation listeners run.
  await f.page.waitForFunction(()=>!document.getElementById('landscapeGate').hidden&&document.querySelector('main.stage').inert);
  assert.equal(await f.page.locator('#landscapeGate').isVisible(),true);
  await f.page.setViewportSize({width:852,height:393});await revealing(f.page);await tap(f.page);await arrived(f);passed.push('rotation during the fade does not leave the visible panel inert');

  f=await setup(browser,base,{reduced:true});await welcome(f.page);await f.page.waitForFunction(()=>document.body.dataset.introState==='ready');await tap(f.page);await arrived(f,'ready');passed.push('reduced motion accepts its first tap');

  f=await setup(browser,base,{holdAccount:true});await revealing(f.page);assert.equal(await f.page.locator('#enter').isDisabled(),true);await tap(f.page);assert.ok(new URL(f.page.url()).pathname.endsWith('/index.html'));
  f.state.release();await welcome(f.page);await f.page.waitForFunction(()=>document.body.dataset.introState==='ready');await tap(f.page);await arrived(f,'ready');passed.push('account loading remains blocked; its first enabled tap enters');
  console.log(JSON.stringify({pass:true,passed},null,2));
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
