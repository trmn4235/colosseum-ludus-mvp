'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const API=require('../story-weekly-client-v305.js');
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
const attemptId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',gladiator='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const week='2026-11-30';
function storage(){const values=new Map();return {get length(){return values.size;},key:i=>[...values.keys()][i],getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};}
function fixture(){
 let user={id:owner,is_anonymous:false},failure=null,delay=0,wrongReceipt=false;
 const store=storage(),calls=[],receipts=new Map(),state={version:305,owner_id:owner,week_id:week,server_time:'2026-12-02T09:00:00Z',week_start:'2026-11-29T21:00:00Z',week_end:'2026-12-06T21:00:00Z',completed:[],unlocked:1,highest_completed:0,cities:[{id:'capua',recognition:0}],gold:100};
 const ticket={id:attemptId,owner_id:owner,storyOwner:owner,week_id:week,stage:1,storyChapter:1,mode:'4x5',snapshot:{gladiator:{id:gladiator,class:'murmillo'},items:[]}};
 const client={auth:{getUser:async()=>({data:{user}})},rpc:async(name,args)=>{
  calls.push({name,args:JSON.parse(JSON.stringify(args||{}))});
  if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
  if(failure)return {error:{message:failure}};
  if(name==='ludus_story_state_v305')return {data:{...state,owner_id:user.id}};
  if(name==='ludus_story_start_v305'||name==='ludus_story_attempt_v305')return {data:{...ticket}};
  if(name==='ludus_story_finish_v305'){
   if(receipts.has(args.p_attempt))return {data:receipts.get(args.p_attempt)};
   const expired=ticket.week_id!==state.week_id,won=args.p_won&&!expired;
   const receipt={attempt_id:wrongReceipt?gladiator:args.p_attempt,week_id:week,stage:1,won:args.p_won,accepted:!expired,expired,first_clear:won,denarius:won?5:0,gold:won?5:0,balance:won?105:100,city_id:'capua',recognition_before:0,recognition_after:won?2:0,recognition_gain:won?2:0,stats:args.p_stats,completed:won?[1]:[],unlocked:won?2:1,highest_completed:won?1:0};
   receipts.set(args.p_attempt,receipt);if(won)Object.assign(state,{completed:[1],unlocked:2,highest_completed:1,gold:105,cities:[{id:'capua',recognition:2}]});return {data:receipt};
  }
  return {data:{week_id:state.week_id,entries:[],self:null}};
 }};
 const api=API.create(client,{storage:store,timeout:30});
 return {api,client,store,calls,ticket,state,receipts,setUser:u=>user=u,setFailure:x=>failure=x,setDelay:x=>delay=x,setWrongReceipt:x=>wrongReceipt=x};
}
const counters={duration:31.238,damage:478,damageTaken:53,hits:19,kills:1,blocks:5,dodges:3,parries:2,alive:true};
test('Weekly state and attempt use authenticated server data, never legacy local completion',async()=>{
 const f=fixture();f.store.setItem('colosseum:story-progress:v303:'+owner,JSON.stringify({completed:Array.from({length:200},(_,i)=>i+1)}));
 const state=await f.api.load();assert.equal(state.unlocked,1);assert.equal(API.canEnter(state,2),false);
 const ticket=await f.api.start({stage:1,gladiator,slots:{},requestId:attemptId});assert.equal(ticket.id,attemptId);
 assert.equal(f.calls.at(-1).args.p_request,attemptId);assert.equal(API.arenaHref(ticket),'arena.html?story=1&attempt='+attemptId+'&v=revision305');
 assert.equal((await f.api.attempt(attemptId)).storyChapter,1);assert.equal(f.api.owner,owner);
});
test('Result retries retain the first real counters and server acknowledgement credits exactly once',async()=>{
 const f=fixture();await f.api.load();f.setFailure('Offline');
 const staged=f.api.stage(f.ticket,true,counters);assert.equal(staged.durable,true);
 await assert.rejects(f.api.finish(f.ticket,true,counters),/Offline/);assert.equal(f.api.read(owner).length,1);assert.equal(f.api.state.unlocked,1);
 f.setFailure(null);const receipt=await f.api.finish(f.ticket,false,{duration:999,damage:99999});
 assert.deepEqual(receipt.stats,counters);assert.equal(receipt.denarius,5);assert.equal(receipt.recognition_after,2);assert.equal(f.api.state.gold,105);assert.equal(f.api.state.unlocked,2);assert.equal(f.api.read(owner).length,0);
 const replay=await f.api.finish(f.ticket,false,{});assert.deepEqual(replay,receipt);assert.equal(f.receipts.size,1);assert.equal(f.api.state.gold,105);
});
test('A page reload recovers owner-scoped pending result and flush returns fresh progress',async()=>{
 const f=fixture();f.api.stage(f.ticket,true,counters);
 const restored=API.create(f.client,{storage:f.store});assert.equal(restored.read(owner).length,1);
 const state=await restored.flush(owner);assert.equal(state.unlocked,2);assert.equal(state.gold,105);assert.equal(restored.read(owner).length,0);
});
test('Other accounts and anonymous auth cannot send or display the original owner result',async()=>{
 const f=fixture();await f.api.load();f.api.stage(f.ticket,true,counters);f.setUser({id:other,is_anonymous:false});
 await assert.rejects(f.api.finish(f.ticket,true,counters),/doğru hesaba/);assert.equal(f.api.read(owner).length,1);assert.equal(f.api.read(other).length,0);
 await f.api.load();assert.equal(f.api.owner,other);assert.equal(f.api.state.owner_id,other);
 await assert.rejects(f.api.attempt(attemptId),/eşleşmedi/);
 f.setUser({id:owner,is_anonymous:true});await assert.rejects(f.api.flush(),/giriş yap/);
});
test('Week rollover settles an old outbox without rewards and loads the new week at one',async()=>{
 const f=fixture();f.api.stage(f.ticket,true,counters);f.state.week_id='2026-12-07';
 const state=await f.api.flush(owner);assert.equal(state.week_id,'2026-12-07');assert.equal(state.unlocked,1);assert.equal(state.gold,100);
 const receipt=f.receipts.get(attemptId);assert.equal(receipt.expired,true);assert.equal(receipt.denarius,0);assert.equal(f.api.read(owner).length,0);
});
test('Storage failure keeps a nondurable in-memory result available for retry',async()=>{
 const f=fixture();const api=API.create(f.client,{storage:{setItem(){throw Error('Quota');},getItem(){return null;},get length(){return 0;}}});
 const row=api.stage(f.ticket,true,counters);assert.equal(row.durable,false);assert.equal(api.read(owner).length,1);
 assert.equal((await api.finish(f.ticket,true,counters)).denarius,5);assert.equal(api.read(owner).length,0);
});
test('A mismatched receipt never removes an outbox result',async()=>{
 const f=fixture();f.setWrongReceipt(true);await assert.rejects(f.api.finish(f.ticket,true,counters),/eşleşmedi/);assert.equal(f.api.read(owner).length,1);
});
test('Invalid outbox rows cannot block valid results or weekly entry',async()=>{
 const f=fixture();f.store.setItem(API.prefix+owner+':'+gladiator,JSON.stringify({owner,payload:{p_attempt:gladiator,p_won:true,p_stats:{}}}));
 assert.equal(f.api.read(owner).length,0);assert.equal((await f.api.flush(owner)).unlocked,1);
});
test('Timeout retains the result and a late response remains idempotent on retry',async()=>{
 const f=fixture();f.setDelay(55);await assert.rejects(f.api.finish(f.ticket,true,counters),/gecikti/);assert.equal(f.api.read(owner).length,1);
 await new Promise(resolve=>setTimeout(resolve,35));f.setDelay(0);
 assert.equal((await f.api.finish(f.ticket,true,counters)).denarius,5);assert.equal(f.receipts.size,1);assert.equal(f.api.read(owner).length,0);
});
test('Concurrent submissions share one in-flight settlement',async()=>{
 const f=fixture();f.setDelay(10);const [a,b]=await Promise.all([f.api.finish(f.ticket,true,counters),f.api.finish(f.ticket,true,counters)]);
 assert.deepEqual(a,b);assert.equal(f.calls.filter(c=>c.name==='ludus_story_finish_v305').length,1);
});
