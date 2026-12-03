'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const API=require('../arena-entry-progress-v307.js');
const now=Date.parse('2026-12-03T10:00:00Z');
const state=(extra={})=>({owner_id:'one',week_id:'2026-11-30',week_start:'2026-11-29T21:01:00Z',week_end:'2026-12-06T21:01:00Z',server_time:new Date(now).toISOString(),received_at:now,unlocked:5,completed:[1,2,3,4],...extra});
test('Menu chapter and progress use the current authenticated weekly receipt',()=>{
 const view=API.model({weekly:state(),ownerId:'one',now});
 assert.equal(view.title,'BÖLÜM 5');assert.equal(view.progress,'HAFTALIK YOL · 4 / 200');assert.equal(view.percent,2);assert.equal(view.ready,true);
 const final=API.model({weekly:state({unlocked:200,completed:Array.from({length:200},(_,i)=>i+1)}),ownerId:'one',now});
 assert.equal(final.title,'BÖLÜM 200');assert.equal(final.percent,100);assert.equal(final.action,'BÖLÜMLERİ AÇ');
});
test('Missing, failed, wrong-account and malformed progress never claim a chapter',()=>{
 for(const input of [{},{weeklyLoading:true},{weekly:state(),ownerId:'two'},{weekly:state(),ownerId:'one',weeklyError:'Offline'},
  {weekly:state({unlocked:201}),ownerId:'one'},{weekly:state({completed:[1,'2']}),ownerId:'one'}]){
  const view=API.model({...input,now});assert.equal(view.ready,false);assert.equal(view.title,'ARENA YOLU');assert.equal(view.percent,0);
 }
 assert.match(API.model({weeklyError:'Offline',now}).progress,/Yeniden dene/);
});
test('Weekly expiry uses elapsed server time even when the phone clock is wrong',()=>{
 const received=now-86400000,weekly=state({received_at:received,server_time:'2026-12-06T21:00:59Z'});
 assert.equal(API.current(weekly,'one',received),true);
 assert.equal(API.current(weekly,'one',received+1000),false);
 assert.equal(API.model({weekly,ownerId:'one',now:received+1000}).title,'ARENA YOLU');
 assert.equal(API.current(state({week_start:'2026-12-04T00:00:00Z'}),'one',now),false);
});
function loaderFixture(){
 const html=fs.readFileSync(path.join(__dirname,'../savas.html'),'utf8');
 const source=html.slice(html.indexOf(' async function loadWeeklyState('),html.indexOf(' let accountLoading=false;'));
 const pending=[],statuses=[];
 const context=vm.createContext({Promise,Error,Date,ArenaEntryProgressV307:API,ownerId:'one',mode:null,weekly:null,weeklyLoading:false,weeklyError:'',weeklyLoadPromise:null,weeklyLoadOwner:'',render(){},status:value=>statuses.push(value),weeklyClient:{flush(owner){return new Promise((resolve,reject)=>pending.push({owner,resolve,reject}));}}});
 vm.runInContext(source,context);
 return {context,pending,statuses};
}
test('Menu weekly loading deduplicates requests and a fresh menu-back does not refetch',async()=>{
 const f=loaderFixture(),a=f.context.loadWeeklyState(),b=f.context.loadWeeklyState();assert.equal(f.pending.length,1);
 const fresh=state({week_end:new Date(Date.now()+60000).toISOString(),server_time:new Date().toISOString(),received_at:Date.now()});
 f.pending[0].resolve(fresh);await Promise.all([a,b]);assert.equal(f.context.weekly,fresh);
 await f.context.loadWeeklyState();assert.equal(f.pending.length,1);assert.equal(f.context.weeklyLoading,false);
 f.context.mode='animals';f.context.weekly=null;await f.context.loadWeeklyState();assert.equal(f.pending.length,1,'practice stays independent');
});
test('An older account response cannot replace the new account or clear its pending request',async()=>{
 const f=loaderFixture(),a=f.context.loadWeeklyState();f.context.ownerId='two';const b=f.context.loadWeeklyState();
 assert.deepEqual(f.pending.map(x=>x.owner),['one','two']);
 f.pending[0].resolve(state());await a;assert.equal(f.context.weekly,null);assert.equal(f.context.weeklyLoading,true);
 const newer=state({owner_id:'two'});f.pending[1].resolve(newer);await b;assert.equal(f.context.weekly,newer);assert.equal(f.context.weeklyLoading,false);
});
test('Menu network errors stay local and expired progress is refreshed',async()=>{
 const f=loaderFixture();f.context.weekly=state({week_end:'2026-12-01T00:00:00Z'});const request=f.context.loadWeeklyState();
 assert.equal(f.pending.length,1);f.pending[0].reject(Error('Offline'));await request;
 assert.equal(f.context.weekly,null);assert.equal(f.context.weeklyError,'Offline');assert.deepEqual(f.statuses,[]);assert.equal(f.context.weeklyLoading,false);
});
