'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const api=require('../story-continuation-v317.js');
const state=()=>({weekly:true,won:true,saved:true,owner:'owner',weekId:'2026-11-30',chapter:{id:13},next:{id:14}});
const ticket={id:'attempt-13',snapshot:{gladiator:{id:'fighter'},items:[{id:'sword',equipped_slot:'main_hand'},{id:'shield',equipped_slot:'off_hand'}]}};
function clock(){
 const callbacks=new Map(),listeners={},values={},attributes={},button={hidden:false,disabled:false,dataset:{},style:{setProperty:(k,v)=>values[k]=v,removeProperty:k=>delete values[k]},setAttribute:(k,v)=>attributes[k]=v,querySelector:()=>button.label,replaceChildren:label=>button.label=label};
 const panel={hidden:false},doc={hidden:false,getElementById:id=>id==='again'?button:panel,createElement:()=>({}),addEventListener:(k,v)=>listeners[k]=v,removeEventListener:k=>delete listeners[k]};
 let seq=0,valid=true;const navigated=[];
 const timer=api.create({doc,continueHref:()=>valid?'savas.html?story=14&v=revision305':null,onContinue:(...args)=>navigated.push(args),requestFrame:cb=>{callbacks.set(++seq,cb);return seq;},cancelFrame:id=>callbacks.delete(id)});
 const step=now=>{const pending=[...callbacks.values()];callbacks.clear();pending.forEach(cb=>cb(now));};
 return {timer,button,panel,doc,values,navigated,step,visible(value){doc.hidden=!value;listeners.visibilitychange?.();},invalidate(){valid=false;}};
}
test('Arena Sisi waits 1.5 visible seconds, fills for six seconds, and advances exactly once',()=>{
 const c=clock();c.timer.update(state(),ticket);c.step(0);c.step(1499);assert.equal(c.button.label.textContent,'Devam');assert.equal(c.values['--arena-sisi-progress'],'0');
 c.step(1500);assert.equal(c.button.label.textContent,'14');assert.equal(c.button.dataset.storyAutofill,'filling');c.step(4500);assert.equal(c.values['--arena-sisi-progress'],'0.5');assert.equal(c.navigated.length,0);
 c.step(7499);assert.equal(c.navigated.length,0);c.step(7500);assert.equal(c.navigated.length,1);c.step(9000);c.timer.update(state(),ticket);c.step(10000);assert.equal(c.navigated.length,1);
});
test('Hidden result and background tabs consume no review or fill time',()=>{
 const c=clock();c.panel.hidden=true;c.timer.update(state(),ticket);c.step(0);c.step(8000);assert.equal(c.timer.elapsed,0);c.panel.hidden=false;c.step(9000);c.step(10000);assert.equal(c.timer.elapsed,1000);
 c.visible(false);c.step(11000);c.step(30000);assert.equal(c.timer.elapsed,1000);c.visible(true);c.step(31000);c.step(31500);assert.equal(c.timer.elapsed,1500);assert.equal(c.navigated.length,0);
});
test('The 1.5 second review begins after scene images finish loading, including failed-image completion',()=>{
 const c=clock(),art={complete:false};c.panel.querySelectorAll=()=>[art];c.timer.update(state(),ticket);c.step(0);c.step(10000);assert.equal(c.timer.elapsed,0);assert.equal(c.navigated.length,0);
 art.complete=true;c.step(11000);c.step(12499);assert.equal(c.button.label.textContent,'Devam');c.step(12500);assert.equal(c.button.label.textContent,'14');
});
test('Repeated receipt painting preserves progress; Back/manual navigation cancels it',()=>{
 const c=clock();c.timer.update(state(),ticket);c.step(0);c.step(4000);c.timer.update(state(),ticket);c.step(5000);assert.equal(c.timer.elapsed,5000);c.timer.cancel();c.step(10000);c.timer.update(state(),ticket);c.step(20000);assert.equal(c.navigated.length,0);
});
test('Leaving before a pending receipt settles cannot arm a late countdown for that attempt',()=>{
 const c=clock();c.timer.update({...state(),saved:false,pending:true},ticket);c.timer.cancel();c.timer.update(state(),ticket);c.step(0);c.step(10000);assert.equal(c.navigated.length,0);
 c.timer.update(state(),{...ticket,id:'new-attempt'});c.step(20000);c.step(27500);assert.equal(c.navigated.length,1,'a different completed attempt has its own review');
});
test('Pending, loss, final, cancelled, expired, error, and new-week states never auto-advance',()=>{
 for(const patch of [{pending:true},{saved:false},{won:false},{final:true},{next:null},{cancelled:true},{expired:true},{error:'Offline'},{changedWeek:true},{weekly:false}]){
  const c=clock();c.timer.update({...state(),...patch},ticket);c.step(0);c.step(10000);assert.equal(c.navigated.length,0,JSON.stringify(patch));assert.equal(c.button.dataset.storyAutofill,undefined);
 }
 const c=clock();c.timer.update(state(),ticket);c.step(0);c.step(7000);c.invalidate();c.step(8000);assert.equal(c.navigated.length,0,'week boundary rechecked before navigation');
});
function memory(){const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};}
const token='12345678-1234-4234-8234-123456789abc',href='savas.html?story=14&v=revision305';
test('Automatic start handoff keeps owned fighter/equipment and can be consumed once only',()=>{
 const storage=memory(),url=api.prepare(href,state(),ticket,{storage,token,now:1000});assert.equal(url,href+'&storyAuto='+token);
 const intent=api.consume(url.slice(url.indexOf('?')),{storage,now:2000});assert.deepEqual(intent.slots,{main_hand:'sword',off_hand:'shield'});assert.equal(intent.gladiator,'fighter');assert.equal(api.consume(url.slice(url.indexOf('?')),{storage,now:2000}),null);
 const ready={ownerId:'owner',weekly:{owner_id:'owner',week_id:'2026-11-30',unlocked:14},chapter:14,roster:[{id:'fighter'}],items:[{id:'sword',equipped_by:'fighter'},{id:'shield'}],available:()=>true};
 assert.deepEqual(api.selection(intent,ready),{fighter:{id:'fighter'},slots:intent.slots});
 for(const change of [{ownerId:'another'},{chapter:15},{weekly:{...ready.weekly,week_id:'2026-12-07'}},{weekly:{...ready.weekly,unlocked:13}},{roster:[]},{available:()=>false},{items:[{id:'sword',locked_battle_id:'other'},{id:'shield'}]},{items:[{id:'sword',equipped_by:'other'},{id:'shield'}]}])assert.equal(api.selection(intent,{...ready,...change}),null);
});
test('Invalid, stale and failed storage handoffs cannot start a match',()=>{
 const storage=memory();assert.equal(api.prepare(href,{...state(),saved:false},ticket,{storage,token,now:1000}),null);assert.equal(api.prepare('https://example.com',state(),ticket,{storage,token,now:1000}),null);
 api.prepare(href,state(),ticket,{storage,token,now:1000});assert.equal(api.consume('?story=14&storyAuto='+token,{storage,now:121001}),null);
 api.prepare(href,state(),ticket,{storage,token,now:1000});assert.equal(api.consume('?story=15&storyAuto='+token,{storage,now:2000}),null);
 assert.equal(api.prepare(href,state(),ticket,{storage:{setItem(){throw Error('full');}},token,now:1000}),null);
});
