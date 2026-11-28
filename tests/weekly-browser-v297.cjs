/* Focused real-DOM weekly UI test with isolated records and real shipped assets. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const root=path.resolve(__dirname,'..'),out=process.env.LUDUS_WEEKLY_TEST_OUTPUT||'/tmp/weekly-browser-v297-output';
const rows=Array.from({length:42},(_,i)=>({rank:i+1,gladiator_name:i===0?'Lorenzo':'Gladyatör '+i,ludus_name:'Aquila',clan_name:'Invicta',matches:20,wins:Math.max(0,20-i),losses:Math.min(20,i),kills:80,deaths:20,assists:30,kd:4,kda:5.5,avg_damage:1850-i,avg_taken:720+i}));
const fixture=`<!doctype html><html lang="tr"><meta charset="utf-8"><link rel="stylesheet" href="/weekly-stats-v297.css"><button id="entry">İstatistikler</button><script src="/weekly-stats-v297.js"></script><script>window.requests=[];window.fail=false;const rows=${JSON.stringify(rows)};const client={rpc:async(name,args)=>{requests.push({name,args});return fail?{error:{message:'Test bağlantı hatası'}}:{data:{version:297,rows,current_week:'2026-11-22T21:01:00Z',week_start:args.p_week||'2026-11-22T21:01:00Z',weeks:[{week_start:'2026-11-22T21:01:00Z'},{week_start:'2026-11-15T21:01:00Z'}]}}}};document.getElementById('entry').onclick=()=>LudusWeekly.open(client,'4x5');</script></html>`;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
let browser;const server=http.createServer((req,res)=>{const uri=new URL(req.url,'http://local').pathname;if(uri==='/weekly-fixture.html')return res.writeHead(200,{'Content-Type':'text/html'}).end(fixture);const f=path.resolve(root,'.'+uri);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f));});
(async()=>{try{
 fs.mkdirSync(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [width,height]of [[1536,706],[844,390]]){
  await page.setViewportSize({width,height});await page.goto('http://127.0.0.1:'+server.address().port+'/weekly-fixture.html');await page.locator('#entry').click();await page.waitForSelector('.weekly-table');
  assert.equal(await page.locator('tbody tr').count(),20);assert.equal(await page.locator('thead th').count(),14);
  const dims=await page.evaluate(()=>({table:document.querySelector('table').getBoundingClientRect().toJSON(),footer:document.querySelector('.weekly-footer').getBoundingClientRect().toJSON(),dialog:document.querySelector('dialog').getBoundingClientRect().toJSON()}));
  assert.ok(dims.table.bottom<dims.footer.top+1);assert.ok(dims.footer.bottom<=height+1);assert.ok(dims.dialog.right<=width+1);
  await page.screenshot({path:out+'/weekly-'+width+'.png'});
  await page.getByRole('button',{name:'Sonraki 20 gladyatör'}).click();assert.match(await page.locator('tbody tr').first().innerText(),/^21\s/);
  await page.getByRole('searchbox').fill('Lorenzo');assert.match(await page.locator('tbody tr').first().innerText(),/Lorenzo/);assert.equal(await page.locator('tbody tr:not(.weekly-empty-row)').count(),1);
  await page.getByRole('searchbox').fill('');await page.getByLabel('Sırala',{exact:true}).selectOption('avg_taken');assert.match(await page.locator('tbody tr').first().innerText(),/^42\s/);
  await page.getByRole('button',{name:'Sıralama yönünü değiştir'}).click();assert.match(await page.locator('tbody tr').first().innerText(),/^1\s/);
  await page.getByLabel('İstatistik haftası').selectOption('2026-11-15T21:01:00Z');await page.waitForSelector('.weekly-table');assert.equal(await page.evaluate(()=>requests.at(-1).args.p_week),'2026-11-15T21:01:00Z');
  const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Excel’e aktar'}).click();const download=await downloadPromise;assert.match(download.suggestedFilename(),/haftalik-istatistikler-4x5/);
  await page.getByRole('button',{name:'Ödüller',exact:true}).click();assert.equal(await page.locator('.weekly-reward-card').count(),3);await page.locator('.weekly-gem img').evaluateAll(async imgs=>Promise.all(imgs.map(i=>i.decode())));assert.deepEqual(await page.locator('.weekly-reward-card').first().locator('.weekly-reward-line strong').allTextContents(),['10','20','20','5','1.000']);await page.screenshot({path:out+'/rewards-'+width+'.png'});
  await page.getByRole('button',{name:'Geri dön'}).click();await page.getByRole('button',{name:'SEZON İLERLEMESİ',exact:true}).click();assert.equal(await page.locator('.weekly-table').count(),0);assert.match(await page.locator('.weekly-message').innerText(),/2. sezondan/);
  await page.keyboard.press('Escape');assert.equal(await page.locator('dialog').isVisible(),false);assert.equal(await page.evaluate(()=>document.activeElement.id),'entry');
 }
 await page.evaluate(()=>{fail=true;});await page.locator('#entry').click();await page.getByRole('button',{name:'Yeniden dene'}).waitFor();await page.evaluate(()=>{fail=false;});await page.getByRole('button',{name:'Yeniden dene'}).click();await page.waitForSelector('.weekly-table');assert.deepEqual(errors,[]);console.log(JSON.stringify({views:4,rows:20,columns:14,paging:true,sort:true,search:true,weeks:true,export:true,retry:true,focus:true,out}));
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
