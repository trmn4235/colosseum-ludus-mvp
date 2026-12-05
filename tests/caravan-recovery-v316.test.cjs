// Exercise shipped client actions in a real DOM; no production account or RPC writes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'caravan-battle-v126.js'),'utf8');
const start=source.lastIndexOf(' init().catch(');assert.ok(start>0);
const harness=source.slice(0,start)+`
 window.__battle={finish,restoreCheckpoint,startOrResumeBattle,configure(options={}){
  owner='fixture-owner';storeKey='fixture-checkpoint';ticket={encounter:{seed:17}};
  state={commands:[],steps:0,combat:{finished:options.finished??true,result:'win'}};saved=false;saving=false;abandon=!!options.abandon;settlementStarted=false;
  client={functions:{invoke:async(name,args)=>{window.__invocations.push({name,args});return window.__invoke(name,args);}}};
  sim={replay:(ticket,commands,steps)=>{if(!Array.isArray(commands)||steps<0)throw Error('Invalid replay');return{commands,steps,combat:{finished:false,result:null}};}};
 },snapshot(){return{saved,saving,abandon,steps:state.steps};}};
})();`;
const clan=fs.readFileSync(path.join(root,'ludus-clan-caravans-v268.js'),'utf8');
const raid='00000000-0000-4000-8000-000000000316';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
 try{
  for(const mode of ['raid','defense']){
   const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><head></head><body></body></html>'}));
   await page.goto('https://caravan-recovery.test/?'+mode+'='+raid);
   await page.evaluate(()=>{window.CaravanLoading={hide(){}};window.__invocations=[];window.__remove=Storage.prototype.removeItem;});
   await page.addScriptTag({content:harness});
   await page.evaluate(raid=>{
    __battle.configure();window.__invoke=async()=>({data:{result:{id:raid,status:'resolved',success:true,loot:{wood:60},delivered_at:'2026-12-05T00:00:00Z'}}});
    Storage.prototype.removeItem=function(){throw Error('Storage unavailable after verification');};
   },raid);
   await page.evaluate(()=>__battle.finish());
   assert.equal((await page.evaluate(()=>__battle.snapshot())).saved,true);
   assert.equal(await page.getByRole('heading',{name:mode==='defense'?'Kervan kurtarıldı':'Kervan baskını başarılı',exact:true}).count(),1);
   assert.equal(await page.getByRole('button',{name:'Sonucu yeniden kaydet'}).count(),0,'verified result is final despite cleanup failure');
   await page.evaluate(()=>__battle.finish());assert.equal(await page.evaluate(()=>__invocations.length),1,'no repeated settlement after verified result');
   assert.equal(await page.evaluate(()=>__invocations[0].args.timeout),45000,'settlement request is bounded');
   await page.evaluate(()=>{Storage.prototype.removeItem=__remove;__battle.configure();__invocations=[];window.__invoke=async()=>{throw Error('Lost response');};});
   await page.evaluate(()=>__battle.finish());
   assert.equal((await page.evaluate(()=>__battle.snapshot())).saved,false);
   await page.evaluate(raid=>window.__invoke=async()=>({data:{result:{id:raid,status:'resolved',success:true}}}),raid);
   await page.getByRole('button',{name:'Sonucu yeniden kaydet'}).click();
   assert.equal(await page.evaluate(()=>__invocations.length),2);
   assert.deepEqual(await page.evaluate(()=>__invocations.map(x=>x.args.body)),Array(2).fill({raid,commands:[],steps:0,abandon:false}),'lost-response retry sends the same replay');
   await page.evaluate(()=>{
    __battle.configure();window.__timer=window.setTimeout;window.setTimeout=(fn,ms,...args)=>__timer(fn,ms===3000?20:ms,...args);
    window.__invoke=async()=>({error:{message:'HTTP response failed',context:{json:()=>new Promise(()=>{})}}});
   });
   await page.evaluate(()=>__battle.finish());
   assert.equal(await page.evaluate(()=>__battle.snapshot().saving),false,'stalled HTTP error body releases the pending settlement');
   assert.match(await page.locator('.cb-card').innerText(),/HTTP response failed/,'error body timeout keeps the original message');
   assert.equal(await page.getByRole('button',{name:'Sonucu yeniden kaydet'}).count(),1);
   await page.evaluate(()=>window.setTimeout=__timer);
   await page.evaluate(()=>{__battle.configure();window.__set=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('Storage full');};window.__invoke=async()=>{throw Error('Lost response');};});
   await page.evaluate(()=>__battle.finish());
   assert.match(await page.locator('.cb-card').innerText(),/Bu sayfayı kapatmadan yeniden dene/,'unsaved progress is not incorrectly described as safely stored');
   for(const options of [{finished:true},{finished:false,abandon:true}]){
    await page.evaluate(({raid,options})=>{__battle.configure(options);window.__invocations=[];window.__invoke=async()=>({data:{result:{id:raid,status:'resolved',success:!options.abandon}}});},{raid,options});
    await page.evaluate(()=>__battle.startOrResumeBattle());
    assert.equal(await page.evaluate(()=>__invocations.length),1,'completed or abandoned restored replay settles despite full storage');
    assert.equal(await page.evaluate(()=>__battle.snapshot().saved),true);
   }
   await page.evaluate(()=>{__battle.configure({finished:false});window.__invocations=[];});
   await page.evaluate(()=>__battle.startOrResumeBattle());
   assert.equal(await page.evaluate(()=>__invocations.length),0,'unfinished battle still waits for writable checkpoint storage');
   await page.evaluate(()=>Storage.prototype.setItem=__set);
   for(const record of ['{truncated',JSON.stringify({owner:'fixture-owner',raid,seed:17,commands:null,steps:-1})]){
    await page.evaluate(record=>{__battle.configure();localStorage.setItem('fixture-checkpoint',record);window.__restored=false;window.__restore=__battle.restoreCheckpoint().then(()=>__restored=true);},record);
    await page.getByRole('heading',{name:'Savaş kaydı okunamadı'}).waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('fixture-checkpoint')),record,'damaged progress preserved until explicit restart');
    assert.equal(await page.evaluate(()=>__restored),false);
    await page.getByRole('button',{name:'Savaşı baştan aç'}).click();
    assert.equal(await page.evaluate(()=>__restored),true);
    assert.equal(await page.evaluate(()=>localStorage.getItem('fixture-checkpoint')),null);
   }
   await page.evaluate(raid=>{__battle.configure();localStorage.setItem('fixture-checkpoint',JSON.stringify({owner:'fixture-owner',raid,seed:17,commands:[[0]],steps:3,abandon:true}));},raid);
   await page.evaluate(()=>__battle.restoreCheckpoint());
   assert.deepEqual(await page.evaluate(()=>({steps:__battle.snapshot().steps,abandon:__battle.snapshot().abandon})),{steps:3,abandon:true},'valid checkpoint is preserved');
   assert.deepEqual(errors,[]);await page.close();
  }
  const page=await browser.newPage();await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><main></main></body></html>'}));await page.goto('https://caravan-recovery.test/clan');await page.addScriptTag({content:clan});
  await page.evaluate(()=>{
   window.__calls=[];window.__receipts={};window.__created=0;window.__mode='rejected';window.__data={user_id:'owner',is_leader:true,server_now:new Date().toISOString(),workers:[],professions:[{sku:'iron_ore'}],jobs:[]};
   const ctx={ready:Promise.resolve({user_id:'owner'}),client:{rpc:async(name,args)=>{__calls.push(args);if(__mode==='rejected')return{error:{code:'P0001',message:'Kervan ekibi doldu.'}};if(__mode==='unauthorized')return{error:{code:'42501',message:'Hesabına giriş yap.'}};if(__mode==='config')return{error:{code:'P0001',message:'Toplama henüz açılmadı.'}};if(!__receipts[args.p_request]){__receipts[args.p_request]=true;__created++;}if(__mode==='lost')throw Error('Yanıt alınamadı');return{data:__data};}},onChange(){document.querySelector('main').replaceChildren();__clan.draw(document.querySelector('main'));}};
   window.__clan=LudusClanCaravansV268.create(ctx);__clan.setData(__data);__clan.selectSKU('iron_ore');ctx.onChange();
  });
  await page.getByRole('button',{name:'Kervanı oluştur',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Aynı isteği yeniden dene'}).count(),0,'deterministic rejection must not keep an impossible retry');
  assert.equal(await page.getByRole('button',{name:'Kervanı oluştur',exact:true}).isEnabled(),true,'a rejected request does not permanently lock every future caravan');
  await page.evaluate(()=>__mode='lost');await page.getByRole('button',{name:'Kervanı oluştur',exact:true}).click();
  await page.getByRole('button',{name:'Aynı isteği yeniden dene'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Kervanı oluştur',exact:true}).isDisabled(),true,'uncertain request remains locked');
  for(const mode of ['unauthorized','config']){
   await page.evaluate(mode=>__mode=mode,mode);await page.getByRole('button',{name:'Aynı isteği yeniden dene'}).click();
   assert.equal(await page.getByRole('button',{name:'Aynı isteği yeniden dene'}).count(),1,'errors before receipt lookup keep uncertain requests');
   assert.equal(await page.getByRole('button',{name:'Kervanı oluştur',exact:true}).isDisabled(),true);
  }
  await page.getByRole('button',{name:'Kervanlara dön',exact:true}).click();
  await page.getByRole('button',{name:'Yeni kervan',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Aynı isteği yeniden dene'}).count(),1,'navigation preserves uncertain recovery');
  assert.equal(await page.getByRole('button',{name:'Kervanı oluştur',exact:true}).isDisabled(),true);
  await page.evaluate(()=>__mode='success');await page.getByRole('button',{name:'Aynı isteği yeniden dene'}).click();
  const calls=await page.evaluate(()=>__calls);assert.notEqual(calls[0].p_request,calls[1].p_request);for(const call of calls.slice(2))assert.equal(calls[1].p_request,call.p_request,'uncertain retry retains its original receipt through auth and config failures');assert.equal(await page.evaluate(()=>__created),1,'recovered committed response creates exactly one caravan');
  assert.equal(await page.getByRole('button',{name:'Kervanı oluştur',exact:true}).isEnabled(),true);
  console.log('V316 caravan recovery PASS: raids and defense keep verified results on storage failure, bounded settlement, identical lost-response replay, explicit corrupt-checkpoint recovery, valid resume, rejected clan request unlock and preserved uncertain receipt.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
