/* Client bridge contract: owned-row persistence and stale profile reconciliation.
 * RPC responses are isolated fixtures; no network or production account writes.
 */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const appearance=require('../gladiator-appearance-v320.js');
const plain=value=>JSON.parse(JSON.stringify(value));
function runtime(){
 const context=vm.createContext({GladiatorAppearance:appearance});
 vm.runInContext(fs.readFileSync(require.resolve('../gladiator-profile-v320.js'),'utf8'),context);
 return context.GladiatorProfileV320;
}
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function fixture(){
 const api=runtime(),record={id:'gladiator-a',owner_id:'owner-a',name:'TITUS',class:'murmillo',overall:61.5,level:7,base_stats:{attack:60,defense:62},fatigue_value:14,appearance:appearance.normalize({hair:'crop'}),appearance_revision:3};
 const gladiator={record,name:record.name,state:{name:record.name,appearance:plain(record.appearance),appearanceRevision:3,hp:90,attack:60},label:{textContent:'TITUS 61.5'}};
 let owner='owner-a',roster=[gladiator],handler=async()=>{throw Error('Unexpected RPC');};
 const calls=[],changes=[];
 const bridge=api.create({user:()=>owner,roster:()=>roster,client:{rpc(name,args){calls.push({name,args:plain(args)});return handler(name,args);}},formatOverall:value=>Number(value).toFixed(1),changed:(g,result)=>changes.push({g,result})});
 const payload={id:record.id,name:'TİTUS Magnus',appearance:{height:182,hair:'braid',beard:'goatee',hairColor:'#211b18',beardColor:'#ded9d0'},expectedRevision:3};
 const canonical=(overrides={})=>{const row={...record,name:'TİTUS Magnus',appearance:appearance.normalize(payload.appearance),appearance_revision:4,...overrides};return {name:row.name,appearance:row.appearance,revision:row.appearance_revision,gladiator:row};};
 return {api,bridge,record,gladiator,calls,changes,payload,canonical,setOwner:value=>owner=value,setRoster:value=>roster=value,respond:fn=>handler=fn};
}

test('only a currently owned roster entry may start a cosmetic save',async()=>{
 for(const [owner,id]of [[null,'gladiator-a'],['owner-b','gladiator-a'],['owner-a','not-in-roster']]){
  const f=fixture();f.setOwner(owner);
  await assert.rejects(()=>f.bridge.save({...f.payload,id}),/yetkin yok/);assert.equal(f.calls.length,0);
 }
 for(const expectedRevision of [undefined,null,-1,.5,'3',Infinity,Number.MAX_SAFE_INTEGER+1]){
  const f=fixture();await assert.rejects(()=>f.bridge.save({...f.payload,expectedRevision}),/güncel değil/);assert.equal(f.calls.length,0);
 }
});

test('save sends only cosmetic RPC arguments and leaves live state untouched until canonical apply',async()=>{
 const f=fixture(),wait=deferred(),before=plain(f.gladiator);f.respond(()=>wait.promise);
 const saving=f.bridge.save(f.payload);
 assert.equal(f.calls.length,1);assert.equal(f.calls[0].name,'ludus_save_gladiator_appearance_v320');
 assert.deepEqual(f.calls[0].args,{p_gladiator:f.record.id,p_name:f.payload.name,p_appearance:appearance.normalize(f.payload.appearance),p_expected_revision:3});
 assert.deepEqual(plain(f.gladiator),before,'typing/submitting cannot mutate owned model or gameplay');assert.equal(f.changes.length,0);
 const canonical=f.canonical({name:'Canonical Titus'});wait.resolve({data:canonical,error:null});
 const result=await saving;assert.equal(result,canonical);assert.deepEqual(plain(f.gladiator),before,'resolved save still waits for explicit apply');
 assert.equal(f.bridge.apply(result),true);
 assert.deepEqual(plain(f.gladiator.record),canonical.gladiator);assert.equal(f.gladiator.name,'Canonical Titus');
 assert.equal(f.gladiator.state.name,'Canonical Titus');assert.equal(f.gladiator.state.appearanceRevision,4);assert.equal(f.gladiator.state.gladiatorId,f.record.id);
 assert.deepEqual(f.gladiator.state.appearance,canonical.appearance);assert.equal(f.gladiator.state.hp,90);assert.equal(f.gladiator.state.attack,60);
 assert.equal(f.gladiator.label.textContent,'Canonical Titus 61.5');assert.equal(f.changes.length,1);assert.equal(f.changes[0].g,f.gladiator);
});

test('request keeps the revision captured when the editor opened',async()=>{
 const f=fixture();f.gladiator.record={...f.record,appearance_revision:5};f.respond(async()=>({data:null,error:{code:'40001',message:'Another edit changed this record'}}));
 const before=plain(f.gladiator);
 await assert.rejects(()=>f.bridge.save(f.payload),/Another edit/);
 assert.equal(f.calls[0].args.p_expected_revision,3,'must not silently replace captured revision with the latest roster revision');
 assert.deepEqual(plain(f.gladiator),before);assert.equal(f.changes.length,0);
});

test('delayed cosmetic save cannot roll back fresher training or session fields',async()=>{
 const f=fixture(),wait=deferred();f.respond(()=>wait.promise);const saving=f.bridge.save(f.payload);
 f.gladiator.record={...f.record,level:8,overall:64.2,fatigue_value:29,base_stats:{attack:65,defense:63},status:'training',session_id:'new-session'};
 f.gladiator.state.hp=72;f.gladiator.state.attack=65;
 const freshRecord=plain(f.gladiator.record),result=f.canonical();
 wait.resolve({data:result,error:null});assert.equal(f.bridge.apply(await saving),true);
 for(const [key,value]of Object.entries(freshRecord))if(!['name','appearance','appearance_revision'].includes(key))assert.deepEqual(f.gladiator.record[key],value,'preserve current '+key);
 assert.equal(f.gladiator.record.name,result.name);assert.equal(f.gladiator.record.appearance_revision,4);assert.deepEqual(f.gladiator.record.appearance,result.appearance);
 assert.equal(f.gladiator.state.hp,72);assert.equal(f.gladiator.state.attack,65);assert.equal(f.gladiator.label.textContent,'TİTUS Magnus 64.2');
});

test('account switching during a save rejects the old-account response and cannot apply it',async()=>{
 const f=fixture(),wait=deferred();f.respond(()=>wait.promise);const saving=f.bridge.save(f.payload);
 const other={record:{...f.record,owner_id:'owner-b',name:'OTHER'},name:'OTHER',state:{name:'OTHER'},label:{textContent:'OTHER 61.5'}};
 f.setOwner('owner-b');f.setRoster([other]);const before=plain(other);const result=f.canonical();wait.resolve({data:result,error:null});
 await assert.rejects(()=>saving,/Hesap değişti/);assert.equal(f.bridge.apply(result),false);assert.deepEqual(plain(other),before);assert.equal(f.changes.length,0);
});

test('wrong identity, owner or malformed RPC responses cannot become a canonical save',async()=>{
 for(const change of [data=>null,data=>({...data,gladiator:null}),data=>({...data,gladiator:{...data.gladiator,id:'someone-else'}}),data=>({...data,gladiator:{...data.gladiator,owner_id:'owner-b'}}),data=>({...data,revision:1.5}),data=>({...data,revision:'4'})]){
  const f=fixture(),before=plain(f.gladiator);f.respond(async()=>({data:change(f.canonical()),error:null}));
  await assert.rejects(()=>f.bridge.save(f.payload),/doğrulanamadı/);assert.deepEqual(plain(f.gladiator),before);assert.equal(f.changes.length,0);
 }
 const f=fixture(),before=plain(f.gladiator);f.respond(async()=>{throw Error('Network disconnected');});
 await assert.rejects(()=>f.bridge.save(f.payload),/Network disconnected/);assert.deepEqual(plain(f.gladiator),before);
});

test('apply resolves the current roster instance and rejects old appearance revisions',()=>{
 const f=fixture(),replacement={...f.gladiator,record:{...f.record,appearance_revision:8,name:'NEWER'},name:'NEWER',state:{...f.gladiator.state,name:'NEWER'},label:{textContent:'NEWER 61.5'}};
 f.setRoster([replacement]);const before=plain(replacement);
 assert.equal(f.bridge.apply(f.canonical()),false);assert.deepEqual(plain(replacement),before);assert.equal(f.changes.length,0);
 const latest=f.canonical({appearance_revision:9,name:'LATEST'});assert.equal(f.bridge.apply(latest),true);
 assert.equal(replacement.name,'LATEST');assert.equal(f.gladiator.name,'TITUS','detached old roster object stays untouched');assert.equal(f.changes[0].g,replacement);
 f.setRoster([]);assert.equal(f.bridge.apply(latest),false);
});

test('stale incoming profile preserves newer cosmetics while accepting unrelated training changes',()=>{
 const {api,record}=fixture();
 const current={...record,name:'LATEST NAME',appearance:appearance.normalize({hair:'bald',beard:'full'}),appearance_revision:8};
 const incoming={...record,name:'OLD NAME',appearance:appearance.normalize({hair:'short'}),appearance_revision:7,level:8,overall:63.2,fatigue_value:31,base_stats:{attack:63,defense:64}};
 const currentBefore=plain(current),incomingBefore=plain(incoming),merged=api.mergeRecord(current,incoming);
 assert.equal(merged.name,current.name);assert.equal(merged.appearance_revision,8);assert.deepEqual(merged.appearance,current.appearance);
 for(const key of ['level','overall','fatigue_value','base_stats'])assert.deepEqual(merged[key],incoming[key],key+' refresh must not be frozen by an older appearance snapshot');
 assert.deepEqual(plain(current),currentBefore);assert.deepEqual(plain(incoming),incomingBefore,'merge does not mutate either input');
 const incomplete=api.mergeRecord(current,{level:9,fatigue_value:34});assert.equal(incomplete.name,current.name);assert.deepEqual(incomplete.appearance,current.appearance);assert.equal(incomplete.level,9);
});

test('equal or newer canonical profiles may update identity and appearance',()=>{
 const {api,record}=fixture();
 for(const revision of [3,4]){
  const incoming={...record,name:'SERVER NAME',appearance:appearance.normalize({hair:'long'}),appearance_revision:revision};
  const result=api.mergeRecord(record,incoming);assert.equal(result.name,incoming.name);assert.deepEqual(result.appearance,incoming.appearance);assert.equal(result.appearance_revision,revision);
 }
});
