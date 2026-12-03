const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');const root=path.resolve(__dirname,'..'),out=process.env.LUDUS_TEST_OUTPUT||'/tmp/arena-tabs-v81';fs.mkdirSync(out,{recursive:true});
const arenaHtml=fs.readFileSync(path.join(root,'savas.html'),'utf8'),rankedCard=arenaHtml.match(/<a\b[^>]*data-ranked="team"[\s\S]*?<\/a>/)?.[0];
assert.ok(rankedCard&&rankedCard.includes('href="ranked-team-v244.html"'),'ranked entry remains available before scripts load');
assert.match(rankedCard,/Galibiyet\s*<b>\+10<\/b>/);assert.doesNotMatch(rankedCard,/YAKINDA|\+20/);assert.match(arenaHtml,/arena-tabs-v81\.js\?v=revision248/);
(async()=>{const browser=await(process.env.LUDUS_TEST_ENGINE==='webkit'?webkit.launch({headless:true}):chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']}));const page=await browser.newPage();
await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!=='http://art.test')return r.abort();const f=path.join(root,u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404});let body=fs.readFileSync(f);if(f.endsWith('.html'))body=Buffer.from(body.toString().replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,m=>m.includes('src="arena-tabs-v81.js')?m:''));return r.fulfill({body,contentType:f.endsWith('.html')?'text/html':f.endsWith('.css')?'text/css':f.endsWith('.js')?'application/javascript':f.endsWith('.svg')?'image/svg+xml':f.endsWith('.png')?'image/png':'image/webp'});});
await page.goto('http://art.test/savas.html');let views=0;
for(const [width,height]of [[1848,851],[1536,706],[1024,768],[844,390],[667,375],[568,320],[402,874]]){if(width<height)await page.locator('[data-arena-tab="single"]').click();await page.setViewportSize({width,height});await page.evaluate(()=>document.documentElement.style.setProperty('--game-height',innerHeight+'px'));
for(const tab of (width<height?['single']:['single','multi','clan'])){await page.locator('[data-arena-tab="'+tab+'"]').click();assert.equal(await page.locator('[data-arena-panel]:visible').count(),1);const panel=page.locator('[data-arena-panel="'+tab+'"]');
for(const e of await panel.locator(tab==='clan'?'.clan-card':'.mode,.ranked-card,.story-entry').all()){const b=await e.boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5,tab+' card fits '+width);}
const cards=await panel.locator('.arena-choice').evaluateAll(es=>es.map(e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {x:b.x,y:b.y,width:b.width,height:b.height,border:s.borderColor,radius:s.borderRadius};}));
assert.equal(cards.length,tab==='multi'?3:4,'all modes use the common card');
for(const card of cards){assert.ok(card.width>80&&card.height>(tab==='single'?90:120),'usable card size '+tab+' '+width);assert.ok(Math.abs(card.width-cards[0].width)<1&&Math.abs(card.height-cards[0].height)<1,'equal card dimensions in '+tab);assert.equal(card.border,cards[0].border);assert.equal(card.radius,cards[0].radius);}
if(tab==='single'){
 const hero=await panel.locator('.story-entry').boundingBox();
 assert.ok(hero&&hero.height>110,'weekly chapter has a prominent hero');
 assert.ok(Math.abs(cards[0].y-cards[1].y)<1&&Math.abs(cards[2].y-cards[3].y)<1,'modes have two aligned rows');
 assert.ok(Math.abs(cards[0].x-cards[2].x)<1&&Math.abs(cards[1].x-cards[3].x)<1,'modes have two aligned columns');
 assert.ok(cards[2].y>=cards[0].y+cards[0].height,'mode rows do not overlap');
 if(width>height){assert.ok(hero.x+hero.width<=cards[0].x,'chapter left of four modes');assert.ok(Math.abs(hero.y-cards[0].y)<1&&Math.abs(hero.y+hero.height-cards[2].y-cards[2].height)<1,'chapter spans both rows');}
 else assert.ok(hero.y+hero.height<=cards[0].y,'portrait chapter above four modes');
 for(const [title,progress,action] of [
  ['BÖLÜM 200','HAFTALIK YOL · 199 / 200','BÖLÜME GİR'],
  ['BÖLÜM 200','HAFTALIK YOL · 200 / 200','BÖLÜMLERİ AÇ'],
  ['ARENA YOLU','Haftalık ilerleme yükleniyor…','BÖLÜME GİR'],
  ['ARENA YOLU','İlerleme alınamadı · Yeniden dene','BÖLÜME GİR']
 ]){
  await page.locator('#storyEntryChapter').evaluate((e,text)=>e.textContent=text,title);
  await page.locator('#storyEntryProgress').evaluate((e,text)=>e.textContent=text,progress);
  await page.locator('#storyEntryAction').evaluate((e,text)=>e.textContent=text,action);
  const heroOverflow=await panel.locator('.story-entry').evaluate(e=>{const b=e.getBoundingClientRect();return [...e.querySelectorAll('.story-entry-copy,.story-entry-action,#storyEntryChapter,#storyEntryProgress')].filter(n=>{const r=n.getBoundingClientRect();return r.left<b.left-1||r.right>b.right+1||r.top<b.top-1||r.bottom>b.bottom+1||n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1;}).map(n=>n.textContent);});
  assert.deepEqual(heroOverflow,[],'live chapter progress fits '+width+' '+progress);
  const copy=await panel.locator('.story-entry-copy').boundingBox(),actionBox=await panel.locator('.story-entry-action').boundingBox();
  assert.ok(copy.x+copy.width<=actionBox.x+1||copy.y+copy.height<=actionBox.y+1,'chapter copy and action remain separate '+width);
 }
 await page.locator('#storyEntryChapter').evaluate(e=>e.textContent='BÖLÜM 200');
 await page.locator('#storyEntryProgress').evaluate(e=>e.textContent='HAFTALIK YOL · 199 / 200');
 await page.locator('#storyEntryAction').evaluate(e=>e.textContent='BÖLÜME GİR');
 const viewportOverflow=await page.evaluate(()=>({x:document.documentElement.scrollWidth>innerWidth+1,y:document.documentElement.scrollHeight>innerHeight+1}));
 assert.deepEqual(viewportOverflow,{x:false,y:false},'one screen without scrolling '+width);
 assert.equal(await panel.locator('[data-mode="story"]').count(),1,'chapter retains Story mode entry');
}
const clipped=await panel.locator('.arena-choice').evaluateAll(nodes=>nodes.flatMap(card=>{
 const box=card.getBoundingClientRect(),issues=[];
 for(const element of card.querySelectorAll('.arena-choice-copy,.arena-card-status')){
  const r=element.getBoundingClientRect();
  if(r.left<box.left-1||r.right>box.right+1||r.top<box.top-1||r.bottom>box.bottom+1||element.scrollHeight>element.clientHeight+1||element.scrollWidth>element.clientWidth+1)issues.push(element.textContent);
 }
 return issues;
}));
assert.deepEqual(clipped,[],'card descriptions and actions fit '+tab+' '+width);
const tabbox=await page.locator('.arena-tabs').boundingBox();const back=await page.locator('#back').boundingBox();assert.ok(back.x+back.width<=tabbox.x+1||tabbox.x+tabbox.width<=back.x+1||back.y+back.height<=tabbox.y+1||tabbox.y+tabbox.height<=back.y+1,'back and tabs do not overlap '+width);assert.equal(await page.locator('.balance,#wallet,#ludusName').count(),0,'arena header has no account balances');
if(tab==='clan'){assert.equal(await panel.locator('.clan-card').count(),4);assert.equal(await panel.locator('.clan-team-detail').count(),4);assert.match(await panel.innerText(),/4 TAKIM/);assert.match(await panel.innerText(),/2 TAKIM/);assert.match(await panel.innerText(),/Her takımda 10 gladyatör/);assert.match(await panel.innerText(),/Her takımda 20 gladyatör/);assert.doesNotMatch(await panel.innerText(),/\d+[x×]\d+/);assert.match(await panel.innerText(),/YAKINDA/);await panel.locator('img').evaluateAll(async imgs=>Promise.all(imgs.map(i=>i.decode())));}
if(tab==='multi'){
 assert.equal(await panel.locator('.ranked-card').count(),2,'two ranked announcements');
 assert.equal(await panel.locator('[data-mode]').count(),1,'only the beta can open preparation');
 assert.deepEqual(await panel.locator('.ranked-soon').allTextContents(),['TAKIMI HAZIRLA','YAKINDA']);
 assert.equal(await panel.locator('[data-ranked="team"]').getAttribute('href'),'ranked-team-v244.html');
 assert.match(await panel.locator('[data-ranked="team"]').innerText(),/Galibiyet\s*\+10/);
 await panel.locator('img').evaluateAll(async imgs=>Promise.all(imgs.map(i=>i.decode())));
 const geometry=await panel.locator('.ranked-card').evaluateAll(cards=>cards.map(card=>{
  const art=card.querySelector('.arena-choice-art').getBoundingClientRect(),img=card.querySelector('img');
  return {width:art.width,height:art.height,decoded:img.naturalWidth>0,fit:getComputedStyle(img).objectFit,overflow:[...card.querySelectorAll('.arena-choice-copy,.ranked-points')].some(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)};
 }));
 geometry.forEach(g=>{assert.ok(g.height>55,'art is visible');assert.ok(g.decoded&&['cover','contain'].includes(g.fit),'ranked artwork loads without stretching');assert.equal(g.overflow,false,'ranked copy fits');});
}
await page.screenshot({path:out+'/'+tab+'-'+width+'.png'});views++;}}
// Preparation retains the landscape gate; restore landscape before testing its tab navigation.
await page.setViewportSize({width:844,height:390});await page.evaluate(()=>document.documentElement.style.setProperty('--game-height',innerHeight+'px'));
await page.evaluate(()=>{document.querySelector('#modePage').hidden=true;document.querySelector('#setupPage').hidden=false;window.backClicks=0;document.querySelector('#back').onclick=()=>{window.backClicks++;document.querySelector('#modePage').hidden=false;document.querySelector('#setupPage').hidden=true;};});await page.locator('[data-arena-tab="multi"]').click();assert.equal(await page.evaluate(()=>window.backClicks),1);assert.equal(await page.locator('#panel-multi').isVisible(),true);await browser.close();for(const test of ['ranked-party-v244.cjs','ranked-loader-v244.cjs','ranked-notice-v244.cjs','ranked-ui-v244.cjs'])require('node:child_process').execFileSync(process.execPath,['tests/'+test],{stdio:'inherit'});console.log(JSON.stringify({views,out}));})().catch(e=>{console.error(e);process.exit(1)});
