// Actual workshop DOM and assets. Account data and RPC transactions are isolated fixtures.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright'));
const root=path.resolve(__dirname,'..'),out=process.env.LUDUS_TEST_OUTPUT||'/tmp/workshop-v309';
const raw=fs.readFileSync(path.join(root,'gelistirmeler.html'),'utf8'),context=vm.createContext({});
vm.runInContext(raw.slice(raw.indexOf('var LudusItemSystem ='),raw.indexOf('if(typeof module!==')),context);
const rules=context.LudusItemSystem;
const items=['legs','weapon','shield','helmet','chest','gloves'].flatMap(kind=>Array.from({length:41},(_,n)=>({
 id:kind+'-'+n,kind,model:kind==='weapon'?'gladius':kind==='shield'?'round':kind==='helmet'?'roman':kind,
 enhancement:n===0?9:n===1?10:n===2?15:0,stat_version:10,natural_rule_version:2,natural_stats:rules.baseStats(kind),
 natural_percentages:Object.fromEntries(rules.statsFor(kind).map((s,i)=>[s.key,[30,30,0,10,20,0][i]])),
 emeralds:n===1?[9,11,13,4].map(id=>({id,value:100})):[],equipped_by:null,locked_battle_id:null
})));
// V312 communicates outcomes with equipment art instead of scene text. Retry errors
// remain visible and actionable above the bottom-anchored enhancement button.
async function forgeLayout(page,label,{expectReset=false,error=false}={}){
 const failures=await page.evaluate(({expectReset,error})=>{
  const shown=e=>{
   if(!e||!e.getClientRects().length||e.closest('[hidden]'))return false;
   const r=e.getBoundingClientRect();if(r.width<=1||r.height<=1)return false;
   for(let n=e;n&&n.nodeType===1;n=n.parentElement){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||Number(s.opacity)===0)return false;const b=n.getBoundingClientRect();if(b.width<=1&&b.height<=1&&(s.overflow==='hidden'||s.clipPath!=='none'))return false;}
   return true;
  };
  const operation=document.querySelector('.operation'),o=operation.getBoundingClientRect(),style=getComputedStyle(operation),cta=document.getElementById('enhance'),c=cta.getBoundingClientRect(),stage=document.querySelector('.forge-stage').getBoundingClientRect(),status=document.getElementById('status'),bad=[];
  const bottom=o.bottom-parseFloat(style.borderBottomWidth||0)-parseFloat(style.paddingBottom||0);
  if(Math.abs(c.bottom-bottom)>2)bad.push({ctaNotBottomAnchored:{actual:c.bottom,expected:bottom}});
  const edgeTolerance=Math.max(8,o.width*.03),innerLeft=o.left+parseFloat(style.borderLeftWidth||0),innerRight=o.right-parseFloat(style.borderRightWidth||0);
  if(stage.left-innerLeft>edgeTolerance+.5||innerRight-stage.right>edgeTolerance+.5||stage.left<innerLeft-1||stage.right>innerRight+1)bad.push({narrowWorkScene:{operation:[o.left,o.right],stage:[stage.left,stage.right]}});
  for(const selector of['.forge-heading>span','.forge-heading h2','#levelBadge','.forge-caption-v309','.material-cost','#operationNote']){
   if(shown(document.querySelector(selector)))bad.push({sceneTextVisible:selector});
  }
  if(error){
   if(status.dataset.kind!=='error'||!shown(status))bad.push({retryErrorHidden:true});
   const r=status.getBoundingClientRect();if(r.bottom>c.top+1||r.top<o.top)bad.push({retryErrorNotAboveAction:true});
  }else if(shown(status))bad.push({routineStatusVisible:true});
  if(status.getAttribute('aria-live')!=='polite')bad.push({resultAnnouncementMissing:true});
  const reset=document.getElementById('resetMaterial');
  if(expectReset&&!shown(reset))bad.push({resetIconMissing:true});
  if(shown(reset)){
   const r=reset.getBoundingClientRect(),name=reset.getAttribute('aria-label')||'';
   if(r.width<32||r.height<32)bad.push({resetTargetTooSmall:[r.width,r.height]});
   if(r.left<o.left||r.right>o.right+.5||r.top<o.top||r.bottom>o.bottom||r.left<o.left+o.width*.5||r.top>o.top+Math.max(48,o.height*.2))bad.push({resetNotTopRight:[r.left,r.top,r.right,r.bottom]});
   if(!/Elmas.*dön/i.test(name))bad.push({resetMissingAccessibleName:name});
   if(!reset.querySelector('svg')||[...reset.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim()))bad.push({resetNotIconOnly:true});
  }
  const walker=document.createTreeWalker(operation,NodeFilter.SHOW_TEXT);let node;
  while((node=walker.nextNode())){
   if(!node.textContent.trim()||!shown(node.parentElement))continue;
   const range=document.createRange();range.selectNodeContents(node);
   for(const r of range.getClientRects())if(r.width>0&&r.height>0&&r.top>=c.bottom-.5)bad.push({textBelowAction:node.textContent.trim().slice(0,70)});
  }
  return bad;
 },{expectReset,error});
 assert.deepEqual(failures,[],label+' expanded work scene and minimal controls');
}
async function workingEffects(page,label){
 const effects=await page.evaluate(()=>{
  const stage=document.querySelector('.forge-stage'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const selectors=['.forge-tool-right','.forge-smoke-left','.forge-smoke-right','.forge-dust','.forge-particles'];
  const missing=[],motion=[];
  for(const selector of selectors){
   const e=stage.querySelector(selector);if(!e){missing.push(selector);continue;}
   const names=[e,...e.querySelectorAll('*')].map(n=>getComputedStyle(n).animationName);
   motion.push({selector,animated:names.some(name=>name.split(',').some(n=>n.trim()!=='none'))});
  }
  const anvil=stage.querySelector('.forge-workbench svg'),r=anvil?.getBoundingClientRect();
  return {scene:stage.dataset.forgeScene,state:stage.dataset.forgeState,hasItem:stage.dataset.hasItem==='true',reduced,missing,motion,hammers:stage.querySelectorAll('.forge-tool').length,anvilVisible:!!r&&r.width>0&&r.height>0};
 });
 assert.equal(effects.scene,'smithing',label+' smithing scene mounted');assert.equal(effects.state,'working',label+' neutral working state while RPC held');assert.deepEqual(effects.missing,[]);assert.equal(effects.anvilVisible,true);assert.equal(effects.hammers,1,label+' single large hammer');
 if(effects.hasItem)for(const effect of effects.motion)assert.equal(effect.animated,!effects.reduced,label+' '+effect.selector+' respects motion preference');
}
// The selected equipment and selected material must remain easy to locate in
// their separate grids, including at phone sizes and after changing selection.
async function selectionAppearance(page,label){
 const result=await page.evaluate(()=>{
  const inspect=(selectedSelector,peerSelector)=>{
   const selected=[...document.querySelectorAll(selectedSelector)],peer=document.querySelector(peerSelector);
   if(selected.length!==1||!peer)return {count:selected.length,missingPeer:!peer};
   const element=selected[0],a=getComputedStyle(element),b=getComputedStyle(peer),r=element.getBoundingClientRect();
   const edge=style=>[style.borderTopColor,style.borderRightColor,style.borderBottomColor,style.borderLeftColor].join('|');
   return {count:selected.length,visible:r.width>0&&r.height>0&&a.visibility==='visible'&&Number(a.opacity)>0,
    edge:edge(a),differentEdge:edge(a)!==edge(b)||a.outlineColor!==b.outlineColor,
    additionalEmphasis:a.boxShadow!=='none'&&a.boxShadow!==b.boxShadow||parseFloat(a.outlineWidth)>0};
  };
  return {equipment:inspect('#inventory .item[aria-pressed="true"]','#inventory .item[aria-pressed="false"]'),
   stone:inspect('#usableMaterials .material-stone[aria-pressed="true"]','#usableMaterials .material-stone[aria-pressed="false"]:enabled')};
 });
 for(const[kind,state]of Object.entries(result)){
  assert.equal(state.count,1,label+' one selected '+kind);
  assert.equal(state.visible,true,label+' selected '+kind+' is visible');
  assert.equal(state.differentEdge,true,label+' selected '+kind+' has a distinct edge');
  assert.equal(state.additionalEmphasis,true,label+' selected '+kind+' has additional visual emphasis');
 }
 assert.equal(result.equipment.edge,result.stone.edge,label+' equipment and material share the selection treatment');
}
async function layout(page,label){
 const failures=await page.evaluate(()=>{
  const visible=e=>e.getClientRects().length&&!e.closest('[hidden]');
  const bad=[...document.querySelectorAll('.game-shell,.top,.workspace,.layout,.item-panel,.operation,.inventory-panel,#inventory,#materialsPanel,.materials-head,#usableMaterials,.stats,.sockets')].filter(visible).flatMap(e=>{
   const r=e.getBoundingClientRect();return e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5?[{element:e.id||e.className,client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],rect:[r.left,r.top,r.right,r.bottom]}]:[];
  });
  for(const id of['enhance','openPouch','openCombatInfo','previousItems','nextItems','previousMaterials','nextMaterials']){
   const e=document.getElementById(id),r=e.getBoundingClientRect();if(!visible(e)||r.width<=0||r.height<18||r.right>innerWidth+.5||r.bottom>innerHeight+.5)bad.push({unreachable:id});
  }
  const cards=[...document.querySelectorAll('#inventory button.item')];
  for(const card of cards){
   const icon=card.querySelector('.equipment-icon'),r=icon?.getBoundingClientRect();
   if(!r||r.width<=0||r.height<=0)bad.push({invisibleEquipmentImage:card.title,rect:r?[r.width,r.height]:null});
   if(icon){const art=icon.querySelector('image');if(art){const a=art.getBoundingClientRect();if(a.width<=0||a.height<=0)bad.push({invisibleImageContent:card.title});}}
  }
  const cta=document.getElementById('enhance').getBoundingClientRect();if(cta.height<44||cta.width<130)bad.push({smallAction:[cta.width,cta.height]});return bad;
 });
 assert.deepEqual(failures,[],label+' content and controls fit');
 const geometry=await page.evaluate(()=>{
  const positions=[...document.querySelectorAll('#inventory > *')].map(e=>e.getBoundingClientRect()),distinct=values=>new Set(values.map(v=>Math.round(v))).size;
  const stones=[...document.querySelectorAll('#usableMaterials > *')].map(e=>e.getBoundingClientRect());
  const r=s=>document.querySelector(s).getBoundingClientRect(),forge=r('.operation'),stats=r('.item-panel'),inventory=r('.inventory-panel'),dock=r('#materialsPanel');
  return {inventoryColumns:distinct(positions.map(r=>r.left)),inventoryRows:distinct(positions.map(r=>r.top)),stoneColumns:distinct(stones.map(r=>r.left)),stoneRows:distinct(stones.map(r=>r.top)),forgeWiderThanStats:forge.width>stats.width,sidePanelsSymmetric:Math.abs(stats.width-inventory.width)<2,panelsOrdered:stats.right<=forge.left+1&&forge.right<=inventory.left+1,dockBelow:dock.top>=inventory.bottom-1};
 });
 assert.deepEqual(geometry,{inventoryColumns:4,inventoryRows:5,stoneColumns:12,stoneRows:1,forgeWiderThanStats:true,sidePanelsSymmetric:true,panelsOrdered:true,dockBelow:true},label+' four-zone geometry');
 await forgeLayout(page,label);
}
async function main(){
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1536,height:706},hasTouch:true}),errors=[];let safe=false;page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(items=>{
  const user={id:'00000000-0000-4000-8000-000000000001'},account={ludus_name:'Tırman',gold:1111119,diamonds:1000998,sapphires:777777,rubies:888888};
  const stones=['sapphire','emerald','ruby'].flatMap(family=>Array.from({length:family==='ruby'?4:family==='emerald'?15:18},(_,i)=>({family,stone_id:i+1,quantity:1000000+i+1})));
  // Preserve the simulated server across one reload for a lost destruction response.
  const replaySeed=JSON.parse(localStorage.getItem('forge-fixture-replay')||'null');
  if(replaySeed){items.splice(0,items.length,...replaySeed.items);Object.assign(account,replaySeed.account);stones.splice(0,stones.length,...replaySeed.stones);}
  window.fixtureItems=items;window.fixtureAccount=account;window.fixtureStones=stones;window.calls=[];window.upgradeMode='success';window.upgradeResults=replaySeed?.results||{};window.releaseUpgrade=null;window.itemReads=[];window.fixtureUser=user;window.authHandlers=[];window.failNextRead=null;
  window.fixtureClient={auth:{getUser:async()=>({data:{user:window.fixtureUser}}),onAuthStateChange:fn=>{authHandlers.push(fn);return{data:{subscription:{unsubscribe(){}}}}}},rpc:async(name,args)=>{
   calls.push({name,args:structuredClone(args)});
   if(name==='ludus_smith_preview_v288'){
    const item=items.find(i=>i.id===args.p_item);let base;try{base=args.p_action==='enhance'?LudusItemSystem.enhancementChance(item,args.p_stone):.6/365.6;}catch(error){return{error:{message:error.message}};}
    return{data:{action:args.p_action,item_id:item.id,base_chance:base,chance:base,general_bonus:0,conditional_bonus:0,bonus:0,effective_bonus:0,series:{next_attempt:1,completed:0,low_streak:0},applied:[],...(args.p_action==='enhance'?{}:{quality_distribution:LudusItemSystem.percentageChances.map(p=>({value:p.value,probability:p.chance/100}))})}};
   }
   if(name!=='ludus_upgrade_item_v10')return{data:{friends:[]}};
   await new Promise(resolve=>{window.releaseUpgrade=resolve;});
   if(upgradeMode==='network')return{error:{code:'08006',message:'Test bağlantı kesintisi'}};
   if(upgradeMode==='rejected')return{error:{code:'P0001',message:'Elmas yetersiz'}};
   if(upgradeMode==='accessDenied')return{error:{code:window.accessErrorCode||'42501',message:window.accessErrorMessage||'permission denied for function ludus_upgrade_item_v10'}};
   if(!upgradeResults[args.p_request]){
    const item=items.find(i=>i.id===args.p_item);let result;
    if(args.p_action==='enhance'){
     account.diamonds--;
     if(upgradeMode==='destroyed'||upgradeMode==='networkAfterDestroy'){items.splice(items.indexOf(item),1);result={action:'enhance',success:false,destroyed:true,plus:item.enhancement};}
     else if(upgradeMode==='TENAX'||upgradeMode==='VESPER'){
      if(upgradeMode==='VESPER')item.enhancement=4;
      const gem=stones.find(s=>s.family==='ruby'&&s.stone_id===args.p_stone);if(gem)gem.quantity--;
      result={action:'enhance',success:false,destroyed:false,protection:upgradeMode,plus:item.enhancement};
     }else if(upgradeMode==='failed')result={action:'enhance',success:false,destroyed:false,plus:item.enhancement};
     else{item.enhancement++;result={action:'enhance',success:true,destroyed:false,plus:item.enhancement};}
    }else{
     stones.find(s=>s.family===args.p_action&&s.stone_id===args.p_stone).quantity--;
     if(args.p_action==='sapphire')item.natural_percentages[LudusItemSystem.stone('sapphire',args.p_stone).stat]=50;
     else{const existing=item.emeralds.find(s=>s.id===args.p_stone);if(existing)existing.value=50;else item.emeralds.push({id:args.p_stone,value:50});}
     result={action:args.p_action,percentage:50};
    }
    upgradeResults[args.p_request]=result;
   }
   if(upgradeMode==='networkAfterCommit'||upgradeMode==='networkAfterDestroy')return{error:{code:window.upgradeErrorCode||'08006',message:'Test: cevap kayboldu, işlem sunucuda tamamlandı'}};
   return{data:structuredClone(upgradeResults[args.p_request])};
  },from:table=>{const query={select(){return this},eq(){return this},order(){return this},single(){return this},then(a,b){
   if(table==='ludus_items')itemReads.push({at:performance.now(),state:document.querySelector('.forge-stage')?.dataset.forgeState,item:document.getElementById('itemName')?.textContent});
   if(window.failNextRead===table){window.failNextRead=null;return Promise.resolve({data:null,error:{message:'Fixture read unavailable'}}).then(a,b);}
   const data=table==='ludus_accounts'?account:table==='ludus_items'?items:table==='ludus_stones'?stones:[];
   return Promise.resolve({data:structuredClone(data)}).then(a,b);
  }};return query;}};
 },items);
 const adapt=text=>safe?text.replace(/env\(safe-area-inset-(left|right|top|bottom)\)/g,(_,side)=>({left:'59px',right:'59px',top:'0px',bottom:'21px'})[side]):text;
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());if(url.hostname!=='ludus.test')return route.abort();const file=decodeURIComponent(url.pathname.slice(1));
  if(file==='gelistirmeler.html')return route.fulfill({contentType:'text/html',body:adapt(raw.replaceAll('LudusClient.create(ARENA_SUPABASE_CONFIG.url,ARENA_SUPABASE_CONFIG.publishableKey)','window.fixtureClient'))});
  if(file.startsWith('assets/runtime/'))return route.fulfill({contentType:'text/javascript',body:''});
  const local=path.resolve(root,file);if(!local.startsWith(root+path.sep)||!fs.existsSync(local)||!fs.statSync(local).isFile())return route.fulfill({status:404,body:''});
  return route.fulfill({contentType:file.endsWith('.css')?'text/css':file.endsWith('.js')?'text/javascript':file.endsWith('.webp')?'image/webp':file.endsWith('.svg')?'image/svg+xml':'application/octet-stream',body:file.endsWith('.css')?adapt(fs.readFileSync(local,'utf8')):fs.readFileSync(local)});
 });
 const ready=()=>page.waitForFunction(()=>!document.getElementById('enhance').disabled&&document.querySelector('.operation').getAttribute('aria-busy')!=='true');
 const settled=()=>page.waitForFunction(()=>document.querySelector('.operation').getAttribute('aria-busy')==='false'&&document.getElementById('enhance').textContent!=='İŞLENİYOR…');
 const reset=async()=>{if(await page.locator('#resetMaterial').isVisible())await page.locator('#resetMaterial').click();};
 const select=async(category,index=0)=>{await reset();await page.locator('#itemTabs').getByRole('button',{name:category,exact:true}).click();await page.locator('#inventory button.item').nth(index).click();};
 const wallet=()=>page.locator('#wallet').evaluate(el=>[...el.querySelectorAll('[aria-label]')].filter(e=>/^(Elmas|Safir|Zümrüt|Yakut):/.test(e.getAttribute('aria-label'))).map(e=>({label:e.getAttribute('aria-label').split(':')[0],count:Number(e.textContent.replace(/\D/g,''))})));
 const expectedWallet=()=>page.evaluate(()=>[{label:'Elmas',count:fixtureAccount.diamonds},...[["sapphire","Safir"],["emerald","Zümrüt"],["ruby","Yakut"]].map(([family,label])=>({label,count:fixtureStones.filter(s=>s.family===family).reduce((n,s)=>n+s.quantity,0)}))]);
 const transact=async(mode,expected,expectedText,{reloadError=false}={})=>{
  const before=await page.evaluate(()=>({reads:itemReads.length,name:document.getElementById('itemName').textContent,diamonds:fixtureAccount.diamonds,calls:calls.filter(c=>c.name==='ludus_upgrade_item_v10').length}));
  await page.evaluate(mode=>{
   upgradeMode=mode;releaseUpgrade=null;window.forgeTimeline=[];window.forgeObserver?.disconnect();
   const stage=document.querySelector('.forge-stage');
   window.forgeObserver=new MutationObserver(()=>forgeTimeline.push({state:stage.dataset.forgeState,at:performance.now()}));
   forgeObserver.observe(stage,{attributes:true,attributeFilter:['data-forge-state']});
  },mode);await page.locator('#enhance').click();await page.waitForFunction(()=>typeof releaseUpgrade==='function');
  assert.equal(await page.locator('#enhance').isDisabled(),true,mode+' locks transaction');assert.equal(await page.locator('#inventory button.item:enabled').count(),0,mode+' cannot change equipment during transaction');await workingEffects(page,mode);await page.evaluate(()=>{document.getElementById('enhance').click();releaseUpgrade();});
  if(expected){
   await page.waitForFunction(expected=>document.querySelector('.forge-stage').dataset.forgeState===expected,expected);
   assert.equal(await page.evaluate(()=>itemReads.length),before.reads,mode+' result appears before inventory reload');
   assert.equal(await page.locator('#itemName').textContent(),before.name,mode+' animates attempted selection');
   assert.equal(await page.locator('#enhance').isDisabled(),true,mode+' reveal cannot submit again');
   const visual=await page.evaluate(expected=>{
    const stage=document.querySelector('.forge-stage'),item=stage.querySelector('.forge-item-v309'),gleam=stage.querySelector('.forge-item-gleam');
    const started=forgeTimeline.find(e=>e.state==='working'),revealed=forgeTimeline.find(e=>e.state===expected);
    const gleamStyle=gleam&&getComputedStyle(gleam),frames=gleam?.getAnimations().flatMap(a=>a.effect?.getKeyframes()||[])||[];
    const maskHeight=parseFloat(gleamStyle?.maskSize.split(' ')[1]||'100');
    const maskY=frames.map(f=>{
     const y=f.maskPositionY??f.webkitMaskPositionY;
     if(y!=null)return parseFloat(y);
     const position=f.maskPosition||f.webkitMaskPosition;
     return position?parseFloat(position.trim().split(/\s+/)[1]):NaN;
    }).filter(Number.isFinite);
    // Percentage mask positions move inversely when the mask is taller than its item.
    const gleamDownward=maskY.length>1&&(100-maskHeight)*(maskY.at(-1)-maskY[0])>0;
    return {elapsed:revealed&&started?revealed.at-started.at:null,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
     gleamAnimated:!!gleam&&getComputedStyle(gleam).animationName!=='none',gleamDownward,gleamDirection:{maskSize:gleamStyle?.maskSize,maskHeight,maskY,frames},
     itemOpacity:Number(getComputedStyle(item).opacity),shards:stage.querySelectorAll('.forge-shard').length};
   },expected);
   if(!visual.reduced)assert.ok(visual.elapsed>=2850,mode+' working phase is at least 2900 ms (50 ms timer tolerance), observed '+visual.elapsed);
   if(expected==='success'){
    assert.equal(visual.gleamAnimated,!visual.reduced,mode+' success sweeps light over the equipment');
    if(!visual.reduced)assert.equal(visual.gleamDownward,true,mode+' light travels from the top of the item toward its base: '+JSON.stringify(visual.gleamDirection));
   }
   if(expected==='destroyed'){assert.equal(visual.itemOpacity,0,mode+' item is absent while smoke clears');assert.equal(visual.shards,0,mode+' no item fragments emerge from smoke');}

  }
  if(mode==='networkAfterCommit'||mode==='networkAfterDestroy'||mode==='network')await page.waitForFunction(()=>document.getElementById('enhance').textContent==='İŞLEMİ TAMAMLA');else await settled();
  if(expectedText)assert.match(await page.locator('#status').textContent(),expectedText,mode+' authoritative feedback');
  await forgeLayout(page,mode+' completed',{error:reloadError||mode.startsWith('network')});
  if(expected==='failed'||expected==='protected'){
   const dim=await page.locator('.forge-item-v309').evaluate(e=>{const s=getComputedStyle(e);return Number(s.opacity)<.9||/brightness\(0?\.[0-8]\d*\)/.test(s.filter);});
   assert.equal(dim,true,mode+' retained equipment stays visibly dim after inventory refresh');
  }
  if(expected==='destroyed'){
   assert.equal(await page.locator('.forge-stage').getAttribute('data-has-item'),'false',mode+' cleared smoke leaves an empty anvil');
   assert.equal(await page.locator('.forge-item-v309').evaluate(e=>e.innerHTML.trim()),'',mode+' destroyed equipment art is removed');
   assert.equal(await page.locator('#inventory .item.selected').count(),0,mode+' does not replace destroyed equipment automatically');
   assert.equal(await page.locator('#enhance').isDisabled(),true,mode+' waits for explicit selection before another attempt');
  }
  assert.equal(await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').length),before.calls+1,mode+' double tap emits one RPC');return before;
 };
 try{
  await page.goto('https://ludus.test/gelistirmeler.html');await ready();assert.deepEqual(await wallet(),await expectedWallet(),'wallet order and actual typed totals, no legacy duplication');
  for(const[width,height]of[[1536,706],[1440,900],[874,402],[852,393],[667,375],[568,320]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(60);await select('Bacaklık');await page.locator('#openSafir').click();
   assert.equal(await page.locator('#inventory > *').count(),20);assert.equal(await page.locator('#inventory button.item').count(),20);await layout(page,width+'x'+height);
   await page.locator('#nextItems').click();assert.equal(await page.locator('#inventory button.item').count(),20);await page.locator('#nextItems').click();assert.equal(await page.locator('#inventory button.item').count(),1);assert.equal(await page.locator('#nextItems').isDisabled(),true);assert.equal(await page.locator('#inventory > *').count(),20,'last page retains all cells');await page.locator('#previousItems').click();await page.locator('#previousItems').click();
   for(const index of[0,1,2]){
    await page.locator('#inventory button.item').nth(index).click();
    assert.equal(await page.locator('#enhancement').textContent(),'+'+[9,10,15][index],width+' retains accessible equipment level');
    await forgeLayout(page,width+' scene without +'+[9,10,15][index]+' text');
   }
   await page.screenshot({path:path.join(out,'forge-'+width+'.png')});
   await page.locator('#openEmeraldStrip').click();await page.locator('#usableMaterials > button:enabled').first().click();
   await selectionAppearance(page,width+' selected equipment and stone');
   await forgeLayout(page,width+' selected stone',{expectReset:true});await page.locator('#resetMaterial').focus();assert.equal(await page.evaluate(()=>document.activeElement.id),'resetMaterial','reset icon is keyboard reachable');await reset();
   assert.equal(await page.locator('#resetMaterial').isHidden(),true);assert.equal(await page.locator('#enhance').textContent(),'GELİŞTİR');
  }
  await page.setViewportSize({width:1536,height:706});
  for(const category of['Silah','Kalkan','Miğfer','Zırh','Omuzluk','Bacaklık']){
   await select(category);await page.locator('#openSafir').click();let enabled=0,seen=0;
   do{assert.equal(await page.locator('#usableMaterials > *').count(),12);seen+=await page.locator('#usableMaterials > button').count();enabled+=await page.locator('#usableMaterials > button:enabled').count();if(await page.locator('#nextMaterials').isDisabled())break;await page.locator('#nextMaterials').click();}while(true);
   assert.equal(seen,18,category+' all sapphire types');assert.equal(enabled,6,category+' only compatible sapphires enabled');
  }
  for(const[id,total]of[['openEmeraldStrip',15],['openRuby',4]]){
   await page.locator('#'+id).click();let seen=0;do{assert.equal(await page.locator('#usableMaterials > *').count(),12);seen+=await page.locator('#usableMaterials > button').count();await layout(page,id+' page');if(await page.locator('#nextMaterials').isDisabled())break;await page.locator('#nextMaterials').click();}while(true);assert.equal(seen,total,id+' complete catalog');
  }
  await select('Bacaklık',1);await page.locator('.socket').first().click();assert.match(await page.locator('#materialInfo').textContent(),/Minimum Hasarı Maksimuma Yaklaştırma/);assert.equal(await page.locator('#enhance').textContent(),'YÜZDEYİ YENİLE');await layout(page,'filled sockets and long selected gem');
  safe=true;await page.setViewportSize({width:874,height:402});await page.reload();await ready();await layout(page,'iPhone safe areas');await page.screenshot({path:path.join(out,'forge-safe.png')});
  safe=false;await page.setViewportSize({width:1536,height:706});await page.reload();await ready();await select('Bacaklık');
  const success=await transact('success','success',/başarılı.*\+10/i);assert.equal(await page.locator('#enhancement').textContent(),'+10');assert.equal(await page.evaluate(()=>fixtureAccount.diamonds),success.diamonds-1);assert.deepEqual(await wallet(),await expectedWallet());
  await transact('failed','failed',/başarısız/i);assert.equal(await page.locator('#enhancement').textContent(),'+10');
  await page.locator('#openRuby').click();await page.locator('#usableMaterials > button').filter({hasText:'TENAX'}).click();await transact('TENAX','protected',/TENAX/);assert.equal(await page.locator('#enhancement').textContent(),'+10');
  await page.locator('#usableMaterials > button').filter({hasText:'VESPER'}).click();await transact('VESPER','protected',/VESPER/);assert.equal(await page.locator('#enhancement').textContent(),'+4');await reset();
  await select('Bacaklık',2);await transact('destroyed','destroyed',/yok oldu/);assert.equal(await page.evaluate(()=>fixtureItems.some(i=>i.id==='legs-2')),false);assert.notEqual(await page.locator('#enhancement').textContent(),'+15');
  await select('Bacaklık');const lost=await transact('networkAfterCommit',null,/cevap|cevabı/i);assert.equal(await page.evaluate(()=>fixtureAccount.diamonds),lost.diamonds-1);
  const key=await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').at(-1).args.p_request);await transact('success','success',/başarılı/i);
  assert.equal(await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').at(-1).args.p_request),key,'lost-response retry preserves UUID');assert.equal(await page.evaluate(()=>fixtureAccount.diamonds),lost.diamonds-1,'lost-response retry charged exactly once');assert.deepEqual(await wallet(),await expectedWallet());
  await page.locator('#openSafir').click();while(await page.locator('#usableMaterials > button:enabled').count()===0)await page.locator('#nextMaterials').click();await page.locator('#usableMaterials > button:enabled').first().click();
  await transact('success','infused',/Yeni Safir.*%50/);assert.deepEqual(await wallet(),await expectedWallet(),'sapphire transaction refreshes header');
  await page.locator('#openEmeraldStrip').click();await page.locator('#usableMaterials > button:enabled').first().click();await transact('success','infused',/Yeni Zümrüt.*%50/);assert.deepEqual(await wallet(),await expectedWallet(),'emerald transaction refreshes header');await reset();
  // The RPC can succeed while the subsequent inventory refresh fails. Keep its
  // actionable error visible, disable further spending, and retry only the read.
  await page.evaluate(()=>{failNextRead='ludus_items';});
  const refreshFailure=await transact('success','success',/Envanter yüklenemedi/,{reloadError:true});
  assert.equal(await page.locator('#status').getAttribute('data-kind'),'error');assert.equal(await page.locator('#enhance').isDisabled(),true,'failed refresh disables further upgrade');assert.equal(await page.locator('#retry').isVisible(),true,'failed refresh exposes retry');
  const charged=await page.evaluate(()=>fixtureAccount.diamonds);assert.equal(charged,refreshFailure.diamonds-1,'successful RPC charged once before refresh failure');
  await page.locator('#retry').click();await ready();await forgeLayout(page,'refresh retry restored');
  assert.equal(await page.locator('#retry').isHidden(),true);assert.equal(await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').length),refreshFailure.calls+1,'refresh retry does not repeat RPC');assert.equal(await page.evaluate(()=>fixtureAccount.diamonds),charged,'refresh retry does not debit again');assert.deepEqual(await wallet(),await expectedWallet(),'refresh retry restores current balances');
  // Reload after the server destroyed an item but the response was lost. The replay
  // must not put the next inventory item into the destruction effect or debit twice.
  await select('Bacaklık',1);const lostDestruction=await transact('networkAfterDestroy',null,/cevap/i);
  const destroyedRequest=await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').at(-1).args);
  await page.evaluate(()=>localStorage.setItem('forge-fixture-replay',JSON.stringify({items:fixtureItems,account:fixtureAccount,stones:fixtureStones,results:upgradeResults})));
  await page.reload();await ready();
  assert.equal(await page.locator('#enhance').textContent(),'İŞLEMİ TAMAMLA');assert.equal(await page.locator('.forge-stage').getAttribute('data-has-item'),'false','missing pending item does not select its successor');assert.equal(await page.locator('#inventory .item.selected').count(),0);
  await transact('success','destroyed',/yok oldu/);
  assert.deepEqual(await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').at(-1).args),destroyedRequest,'reload preserves the exact pending request');
  assert.equal(await page.evaluate(()=>fixtureAccount.diamonds),lostDestruction.diamonds-1,'destruction replay does not debit again');assert.equal(await page.locator('.forge-stage').getAttribute('data-has-item'),'false','destroyed replay leaves the anvil empty');
  await page.evaluate(()=>localStorage.removeItem('forge-fixture-replay'));
  await select('Bacaklık');await page.emulateMedia({reducedMotion:'reduce'});await transact('failed',null,/başarısız/i);assert.equal(await page.locator('#levelBadge').evaluate(e=>getComputedStyle(e).animationName),'none');
  // V316: every indeterminate transport/server failure retains the receipt key.
  // Only a confirmed business rejection permits a fresh attempt.
  for(const code of ['08003','57P01','PGRST001','GATEWAY_UNAVAILABLE']){
   const before=await page.evaluate(()=>fixtureAccount.diamonds);
   await page.evaluate(code=>{upgradeErrorCode=code;upgradeMode='networkAfterCommit';releaseUpgrade=null;},code);
   await page.locator('#enhance').click();await page.waitForFunction(()=>typeof releaseUpgrade==='function');await page.evaluate(()=>releaseUpgrade());await settled();
   assert.equal(await page.locator('#enhance').textContent(),'İŞLEMİ TAMAMLA',code+' retains pending attempt after an uncertain response');
   const attempt=await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').at(-1).args.p_request);
   await page.evaluate(()=>{upgradeErrorCode=null;});await transact('success',null,/başarılı/i);
   assert.equal(await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').at(-1).args.p_request),attempt,code+' replay keeps request ID');
   assert.equal(await page.evaluate(()=>fixtureAccount.diamonds),before-1,code+' replay spends exactly one diamond');
  }
  // A rejection before the server's receipt lookup does not establish whether
  // the earlier lost response committed. Recovery must replay that exact request.
  const accessBefore=await transact('networkAfterCommit',null,/cevap/i);
  const accessRequest=await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').at(-1).args);
  for(const [code,message] of [['42501','permission denied for function ludus_upgrade_item_v10'],['28000','invalid authorization specification'],['42P01','relation unavailable'],['P0001','Giriş ve işlem kimliği gerekli'],['P0001','Ludus bulunamadı']]){
   await page.evaluate(({code,message})=>{accessErrorCode=code;accessErrorMessage=message;upgradeMode='accessDenied';releaseUpgrade=null;},{code,message});
   await page.locator('#enhance').click();await page.waitForFunction(()=>typeof releaseUpgrade==='function');await page.evaluate(()=>releaseUpgrade());await settled();
   assert.equal(await page.locator('#enhance').textContent(),'İŞLEMİ TAMAMLA',code+' before receipt lookup retains the earlier attempt');
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('ludus-upgrade-v10:'+fixtureUser.id))),accessRequest,code+' retains the exact persisted request');
  }
  await transact('success',null,/başarılı/i);
  assert.deepEqual(await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').at(-1).args),accessRequest,'recovered access replays the original receipt');
  assert.equal(await page.evaluate(()=>fixtureAccount.diamonds),accessBefore.diamonds-1,'lost commit followed by access errors spends only once');
  await page.evaluate(()=>{upgradeMode='rejected';releaseUpgrade=null;});
  await page.locator('#enhance').click();await page.waitForFunction(()=>typeof releaseUpgrade==='function');await page.evaluate(()=>releaseUpgrade());await settled();
  assert.equal(await page.locator('#enhance').textContent(),'GELİŞTİR','business rejection releases request');assert.match(await page.locator('#status').textContent(),/Elmas yetersiz/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('ludus-upgrade-v10:'+fixtureUser.id)),null,'rejected transaction has no pending receipt');
  // A hung response unlocks the UI with the persisted ID. If it completes during
  // the retry, its late response cannot finish the newer scene or double-charge.
  const timeoutBefore=await page.evaluate(()=>fixtureAccount.diamonds);
  await page.evaluate(()=>{upgradeMode='success';releaseUpgrade=null;});await page.locator('#enhance').click();await page.waitForFunction(()=>typeof releaseUpgrade==='function');
  await page.evaluate(()=>{window.releaseTimedOutUpgrade=releaseUpgrade;});
  const timedOutRequest=await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').at(-1).args.p_request);
  await page.waitForFunction(()=>document.getElementById('enhance').textContent==='İŞLEMİ TAMAMLA',null,{timeout:18000});
  assert.equal(await page.locator('#enhance').isEnabled(),true,'hung transaction becomes retryable');assert.match(await page.locator('#status').textContent(),/gecikti|zaman aşımı/);
  await page.evaluate(()=>{releaseUpgrade=null;});await page.locator('#enhance').click();await page.waitForFunction(()=>typeof releaseUpgrade==='function');
  await page.evaluate(async()=>{releaseTimedOutUpgrade();await new Promise(resolve=>setTimeout(resolve,80));});
  assert.equal(await page.locator('.operation').getAttribute('aria-busy'),'true','late response cannot settle the active retry');
  await page.evaluate(()=>releaseUpgrade());await settled();
  assert.equal(await page.evaluate(()=>calls.filter(c=>c.name==='ludus_upgrade_item_v10').at(-1).args.p_request),timedOutRequest,'timeout retry retains receipt ID');
  assert.equal(await page.evaluate(()=>fixtureAccount.diamonds),timeoutBefore-1,'late response and retry debit once');assert.deepEqual(await wallet(),await expectedWallet());
  // A late response for a signed-out owner must not restore their items or balances.
  await page.evaluate(()=>{upgradeMode='success';releaseUpgrade=null;});await page.locator('#enhance').click();await page.waitForFunction(()=>typeof releaseUpgrade==='function');
  const readsBeforeSignout=await page.evaluate(()=>itemReads.length);
  await page.evaluate(()=>{fixtureUser=null;for(const fn of authHandlers)fn('SIGNED_OUT',null);});
  assert.equal(await page.locator('#inventory button.item').count(),0,'signout clears account inventory');assert.equal(await page.locator('#enhance').isDisabled(),true,'signout disables upgrade');assert.equal(await page.locator('.forge-stage').getAttribute('data-has-item'),'false');
  await page.evaluate(async()=>{releaseUpgrade();await new Promise(resolve=>setTimeout(resolve,80));});
  assert.equal(await page.evaluate(()=>itemReads.length),readsBeforeSignout,'late result cannot reload old owner');assert.equal(await page.locator('#inventory button.item').count(),0);assert.equal(await page.locator('#wallet').textContent().then(s=>/1\.000|18\.000/.test(s)),false,'old balances stay cleared');
  // A subsequent sign-in from owner=null must reload the new account normally.
  await page.evaluate(()=>{
   fixtureUser={id:'00000000-0000-4000-8000-000000000002'};fixtureAccount.ludus_name='Yeni Ludus';fixtureAccount.diamonds=4242;
   const next={...fixtureItems.find(i=>i.kind==='weapon'),id:'new-owner-item',enhancement:6};fixtureItems.splice(0,fixtureItems.length,next);fixtureStones.forEach(s=>{s.quantity=2;});
   for(const fn of authHandlers)fn('SIGNED_IN',{user:fixtureUser});
  });
  await ready();assert.ok(await page.evaluate(()=>itemReads.length>1));assert.equal(await page.locator('#inventory button.item').count(),1,'signed-in account inventory loaded');assert.equal(await page.locator('#enhancement').textContent(),'+6');assert.deepEqual(await wallet(),await expectedWallet(),'signed-in account balances loaded');
  // An expired session discovered by getUser must clear the old inventory even
  // when the auth provider did not deliver a separate SIGNED_OUT event.
  await page.evaluate(()=>{upgradeMode='success';releaseUpgrade=null;});await page.locator('#enhance').click();await page.waitForFunction(()=>typeof releaseUpgrade==='function');
  await page.evaluate(()=>{fixtureUser=null;releaseUpgrade();});await settled();
  assert.equal(await page.locator('#inventory button.item').count(),0,'expired session clears old equipment');
  assert.equal(await page.locator('#enhance').isDisabled(),true,'expired session cannot spend using stale balances');
  assert.equal(await page.locator('.forge-stage').getAttribute('data-has-item'),'false','expired session clears forge art');
  assert.match(await page.locator('#status').textContent(),/giriş yap/);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({viewports:6,equipmentGrid:'4x5',equipmentPaging:[20,20,1],stoneSlots:12,symmetricSidePanels:true,matchingSelectionEmphasis:true,allSapphires:18,incompatibleDisabled:true,walletOrder:true,walletTotals:true,hiddenSceneLevels:[9,10,15],textFreeWorkScene:true,workMinimumMs:2900,successGleam:true,retainedEquipmentDim:true,emptyAnvilAfterDestruction:true,safeAreas:true,success:true,failure:true,destroyed:true,protections:['TENAX','VESPER'],resultBeforeReload:true,sapphire:true,emerald:true,doubleTapGuard:true,lostResponseIdempotency:true,destructionReplayAfterReload:true,reducedMotion:true,signoutLateResponse:true,subsequentSignin:true,visibleEquipmentImages:true,bottomAnchoredCTA:true,accessibleResetIcon:true,fullWidthWorkScene:true,workingHammerSmokeDustSparks:true,quietRoutineFeedback:true,visibleRetryErrors:true,postTransactionRefreshFailure:true,readOnlyRefreshRetry:true,uncertainErrorReplay:true,receiptReplayAfterAccessErrors:true,confirmedRejection:true,hungTransactionRecovery:true,lateTimeoutResponse:true,expiredSession:true,pageErrors:0}));
 }catch(error){await page.screenshot({path:path.join(out,'forge-failure.png')});throw error;}finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
