const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),week='2026-11-30';
function fixture(){
 let time=Date.parse('2026-12-02T09:00:00Z');
 class Clock extends Date{constructor(...args){super(...(args.length?args:[time]));}static now(){return time;}}
 const c=vm.createContext({console,Date:Clock});
 Object.defineProperty(c,'localStorage',{get(){throw Error('Weekly results must never use local progress');}});
 for(const file of ['story-season-v303.js','story-weekly-v305.js','story-results-v304.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c);
 return {api:c.StoryResultsV304,setTime:value=>{time=Date.parse(value);},now:()=>time};
}
const ticket=(stage=1)=>({id:'attempt-'+stage,owner_id:'owner',storyOwner:'owner',storyChapter:stage,stage,week_id:week});
const server=(extra={})=>({owner_id:'owner',week_id:week,completed:[],unlocked:1,cities:[{id:'capua',recognition:0}],...extra});
const receipt=(extra={})=>({attempt_id:'attempt-1',week_id:week,stage:1,accepted:true,expired:false,won:true,first_clear:true,denarius:5,recognition_before:0,recognition_after:2,recognition_gain:2,completed:[1],unlocked:2,...extra});
const win={result:'win',stats:{damage:147,hits:9}};

test('Weekly win uses only the matching receipt for rewards, recognition and next-stage access',()=>{
 const {api}=fixture(),state=api.resolve(win,ticket(),{receipt:receipt(),state:server({completed:[1],unlocked:2})});
 assert.equal(state.weekly,true);assert.equal(state.saved,true);assert.equal(state.denarius,5);assert.equal(state.recognition,2);assert.equal(state.recognitionGain,2);assert.equal(state.next.id,2);
 assert.equal(api.continueHref(state),'savas.html?story=2&v=revision305');
 const wrong=api.resolve(win,ticket(),{receipt:receipt({attempt_id:'another'}),state:server({completed:[1],unlocked:2})});assert.equal(wrong.saved,false);assert.equal(wrong.denarius,0);assert.equal(api.continueHref(wrong),null);
});

test('Pending and failed settlements keep the victory reviewable without claiming progress',()=>{
 const {api}=fixture(),pending=api.resolve(win,ticket(),{pending:true,state:server()});
 assert.equal(pending.saved,false);assert.equal(pending.pending,true);assert.equal(pending.denarius,0);assert.equal(api.continueHref(pending),null);
 const failed=api.resolve(win,ticket(),{error:'Offline',durable:false,state:server()});assert.equal(failed.error,'Offline');assert.equal(failed.durable,false);assert.equal(api.continueHref(failed),null);
});

test('Loss returns to the same match, and replay wins never invent a second reward',()=>{
 const {api}=fixture(),loss=api.resolve({result:'loss'},ticket(),{receipt:receipt({won:false,first_clear:false,denarius:0,recognition_after:0,recognition_gain:0,completed:[],unlocked:1}),state:server()});
 assert.equal(loss.saved,true);assert.equal(loss.next.id,1);assert.equal(loss.denarius,0);assert.equal(api.continueHref(loss),'savas.html?story=1&v=revision305');
 const replay=api.resolve(win,ticket(),{receipt:receipt({first_clear:false,denarius:0,recognition_gain:0}),state:server({completed:[1],unlocked:2})});assert.equal(replay.saved,true);assert.equal(replay.denarius,0);assert.equal(replay.recognitionGain,0);
});

test('Cancelled attempts are terminal and never expose Continue or grant rewards',()=>{
 const {api}=fixture(),state=api.resolve(win,ticket(),{receipt:receipt({accepted:false,cancelled:true,first_clear:false,denarius:0,recognition_gain:0,completed:[],unlocked:1}),state:server()});
 assert.equal(state.cancelled,true);assert.equal(state.saved,false);assert.equal(state.expired,false);assert.equal(state.denarius,0);assert.equal(api.continueHref(state),null);assert.equal(state.backHref,'savas.html?story=1&v=revision305');
});

test('Same-week attempt timeout preserves the current-stage preparation route',()=>{
 const {api}=fixture(),state=api.resolve(win,ticket(18),{receipt:receipt({attempt_id:'attempt-18',stage:18,accepted:false,expired:true,won:false,denarius:0,recognition_gain:0,completed:[],unlocked:18,finished_at:'2026-12-02T10:00:00Z'}),state:server({unlocked:18})});
 assert.equal(state.expired,true);assert.equal(state.changedWeek,false);assert.equal(state.saved,false);assert.equal(state.next.id,18);assert.equal(state.denarius,0);assert.equal(api.continueHref(state),'savas.html?story=18&v=revision305');
});

test('New-week receipts navigate into the fresh weekly route, even when the state refresh failed',()=>{
 const {api}=fixture(),oldReceipt=receipt({accepted:false,expired:true,denarius:0,recognition_gain:0,finished_at:'2026-12-06T21:00:01Z'});
 const changed=api.resolve(win,ticket(),{receipt:oldReceipt,state:server({week_id:'2026-12-07',unlocked:1})});assert.equal(changed.changedWeek,true);assert.equal(changed.next.id,1);assert.equal(changed.next.weekId,'2026-12-07');assert.equal(api.continueHref(changed),'savas.html?story=1&v=revision305');
 const stale=api.resolve(win,ticket(),{receipt:oldReceipt,state:server()});assert.equal(stale.changedWeek,true);assert.equal(stale.next,null);assert.equal(api.continueHref(stale),null);assert.equal(stale.backHref,'savas.html?story=1&v=revision305');
});

test('Continue rechecks the server-clock week boundary when a result screen stays open',()=>{
 const {api,setTime,now}=fixture();setTime('2026-12-06T20:59:59Z');
 const state=server({week_end:'2026-12-06T21:00:00Z',server_time:'2026-12-06T20:59:59Z',received_at:now(),completed:[1],unlocked:2});
 const result=api.resolve(win,ticket(),{receipt:receipt(),state});assert.equal(api.continueHref(result),'savas.html?story=2&v=revision305');
 setTime('2026-12-06T21:00:01Z');assert.equal(api.continueHref(result),null);
 const refreshed=api.resolve(win,ticket(),{receipt:receipt(),state});assert.equal(refreshed.changedWeek,true);assert.equal(refreshed.next,null);assert.equal(refreshed.backHref,'savas.html?story=1&v=revision305');
});

test('The final match has no 201st stage; recognition shows the server cap rather than a fabricated +2',()=>{
 const {api}=fixture(),all=Array.from({length:200},(_,i)=>i+1),state=api.resolve(win,ticket(200),{receipt:receipt({attempt_id:'attempt-200',stage:200,completed:all,unlocked:200,city_id:'roma',recognition_before:99,recognition_after:100,recognition_gain:1}),state:server({completed:all,unlocked:200})});
 assert.equal(state.saved,true);assert.equal(state.final,true);assert.equal(state.next,null);assert.equal(api.continueHref(state),null);assert.equal(state.recognition,100);assert.equal(state.recognitionGain,1);assert.equal(state.backHref,'savas.html?story=200&v=revision305');
});

// Arena Sisi progression handoff and visible-time countdown are part of the weekly route contract.
require('./story-continuation-v317.cjs');
