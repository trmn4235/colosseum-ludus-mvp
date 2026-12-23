// Offline real preparation page. No live service, player account or reward.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
function mock(){
 const actor={name:'Titus',id:'a',class:'murmillo',status:'available',level:14,energy:100,stats:{}};
 const tables={ludus_accounts:{},ludus_gladiators:[actor]};
 let collection=[],worn=null;
 window.claims=[];
 window.LudusClient={create:()=>({
  auth:{getUser:async()=>({data:{user:{id:'fixture'}}})},
  from(name){
   const response=Promise.resolve({data:tables[name]||[]});
   for(const key of ['select','eq','is','single','limit','order'])response[key]=()=>response;
   return response;
  },
  rpc(name,p){
   if(name!=='ludus_costumes_v323')return Promise.resolve({data:{}});
   return {async abortSignal(){
    if(window.fail){window.fail=false;throw Error('offline');}
    const {p_action:action,p_chest:n}=p;
    if(action==='open'){
     claims.push(n);
     await new Promise(resolve=>setTimeout(resolve,70));
     collection[n-1]={design:n===1?'kipcak':'samurai',tier:n-1,chest:n};
    }
    if(action==='wear')worn=collection[n-1];
    if(action==='remove')worn=null;
    return {data:structuredClone({worn,collection})};
   }};
  }
 })};
}
test('V323 | preparation, retry, open, skip, replay, wear, switch and remove',async t=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:852,height:393}});
 page.setDefaultTimeout(14000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const shot=async id=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,id+'.png')})};
 t.after(()=>{if(errors.length)console.log(errors.slice(0,4))});
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.hostname!=='test.invalid')return route.abort();
  const file=path.resolve('.'+decodeURIComponent(url.pathname));
  if(!file.startsWith(process.cwd()+path.sep)||!fs.existsSync(file))return route.abort();
  if(file.endsWith('/ludus-client-v84.js'))return route.fulfill({contentType:'text/javascript',body:'('+mock.toString()+')()'});
  return route.fulfill({path:file});
 });
 await page.goto('https://test.invalid/savas.html?choose=1',{waitUntil:'domcontentloaded'});
 const el=s=>page.locator(s),click=s=>el(s).click();
 await click('[data-mode="4x5"]');
 await el('#costumeButton323:enabled').waitFor();
 await shot('preparation');
 const origin=await el('#model').evaluate(e=>e.parentNode.className);
 await page.evaluate(()=>window.fail=true);
 await click('#costumeButton323');
 await click('.c323-open:enabled');
 await el('.c323-open:enabled').waitFor();
 assert.match(await el('.c323-open').textContent(),/2 \/ 2/);
 for(const [width,height] of [[1280,720],[390,844],[852,393]]){
  await page.setViewportSize({width,height});
  await shot('chest-'+width);
  assert.ok(await el('.c323-panel').evaluate(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1),'panel fit '+width);
 }
 // A software WebGL frame can take longer than the reveal itself. Observe
 // the actual opening transition and click in the page before its timer fires.
 const skipOpening=async(selector,twice=false)=>{
  const result=await el(selector).evaluate((button,twice)=>new Promise(resolve=>{
   const stage=document.querySelector('.c323-stage'),skip=document.querySelector('.c323-skip');
   const observer=new MutationObserver(()=>{
    if(stage.dataset.scene!=='opening')return;
    observer.disconnect();clearTimeout(limit);
    if(!skip.getClientRects().length||skip.disabled)return resolve('skip not available');
    skip.click();resolve(stage.dataset.scene);
   });
   const limit=setTimeout(()=>{observer.disconnect();resolve('opening not observed')},12000);
   observer.observe(stage,{attributes:true,attributeFilter:['data-scene']});
   button.click();if(twice)button.click();
  }),twice);
  assert.equal(result,'preview');
 };
 await skipOpening('.c323-open',true);
 await el('.c323-gladiator #model').waitFor();
 await click('.c323-apply');
 await el('.c323-wear input:checked').waitFor();
 await skipOpening('.c323-replay');
 assert.deepEqual(await page.evaluate(()=>claims),[1]);
 await el('#modelStatus').waitFor({state:'hidden',timeout:24000});
 await page.waitForTimeout(950);
 await shot('kipcak');
 await click('.c323-open');
 await el('.c323-stage[data-scene="preview"][data-design="samurai"]').waitFor();
 assert.equal(await el('.c323-wear input').isChecked(),false);
 await click('.c323-wear input');
 await el('.c323-apply').waitFor({state:'hidden'});
 await page.waitForTimeout(600);
 await shot('kuro');
 assert.ok(await el('.c323-open').isHidden());
 await page.keyboard.press('Escape');
 assert.equal(await el('#model').evaluate(e=>e.parentNode.className),origin);
 await click('#costumeButton323');
 await el('.c323-wear input:checked').waitFor();
 await click('.c323-wear input');
 await el('#costumeDialog323').waitFor({state:'hidden'});
 assert.deepEqual(await page.evaluate(()=>claims),[1,2]);
 assert.equal(await el('#costumeButton323').textContent(),'Kostümler');
 assert.deepEqual(errors,[]);
});
