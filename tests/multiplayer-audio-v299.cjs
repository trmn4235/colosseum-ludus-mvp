const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../multiplayer-v36.js'),'utf8');
const context=vm.createContext({});
vm.runInContext(source.slice(0,source.indexOf('var ColosseumEnvironment=')),context);
const create=()=>context.MultiplayerAudioEventsV299.create();
const now=Date.UTC(2026,11,1);
const stamp=(offset=0)=>new Date(now+offset).toISOString();
const player=(owner,changes={})=>({owner,hp:100,serial:0,hit_serial:0,defense_serial:0,items:[],...changes});
const room=players=>({id:'test',status:'playing',players});
const plain=x=>JSON.parse(JSON.stringify(x));

test('server snapshots produce each acknowledged action once, including nonfirst local player',()=>{
 const audio=create(),players=[player('opponent'),player('local')];
 assert.deepEqual(plain(audio.update(room(players),now)),[],'initial snapshot does not replay');
 players[1]={...players[1],serial:1,swing_at:stamp(-80),strike_weapon:'gladius'};
 assert.deepEqual(plain(audio.update(room(players),now)),[{type:'swing',id:'local',kind:'gladius'}]);
 assert.deepEqual(plain(audio.update(room(players),now+10)),[],'same packet has no second sound');
 players[1]={...players[1],dodge_at:stamp(-40),dodge_kind:'roll'};
 assert.deepEqual(plain(audio.update(room(players),now)),[{type:'dodge',id:'local'}]);
 players[1]={...players[1],dodge_at:stamp(10),dodge_kind:'step'};
 assert.deepEqual(plain(audio.update(room(players),now+20)),[],'sidestep is not a roll');
});

test('only real health or defense changes sound, with shield and weapon defenses distinguished',()=>{
 const audio=create(),players=[player('a'),player('b')];audio.update(room(players),now);
 players[0]={...players[0],serial:1,swing_at:stamp(),strike_weapon:'gladius'};
 assert.deepEqual(plain(audio.update(room(players),now)).map(e=>e.type),['swing'],'miss has no impact');
 players[1]={...players[1],defense_serial:1,defense_at:stamp(),last_defense:'parry',defense_from:'a'};
 assert.deepEqual(plain(audio.update(room(players),now)),[{type:'parry',perfect:false,id:'b',source:'a'}]);
 players[1]={...players[1],defense_serial:2,defense_at:stamp(100),last_defense:'perfect'};
 assert.deepEqual(plain(audio.update(room(players),now+100)),[{type:'parry',perfect:true,id:'b',source:'a'}]);
 players[1]={...players[1],hp:84,hit_serial:1,hit_time:stamp(200),hit_from:'a',hit_region:'head',items:[{equipped_slot:'helmet'}]};
 assert.deepEqual(plain(audio.update(room(players),now+200)),[{type:'hit',id:'b',source:'a',damage:16,metal:true}]);
 assert.deepEqual(plain(audio.update(room(players),now+210)),[]);
});

test('stale, hidden, finished, and new-room histories are consumed without a burst on resume',()=>{
 const audio=create(),players=[player('a')];audio.update(room(players),now);
 players[0]={...players[0],serial:1,swing_at:stamp(-1000)};
 assert.deepEqual(plain(audio.update(room(players),now)),[],'late attack not replayed');
 players[0]={...players[0],serial:2,swing_at:stamp()};
 assert.deepEqual(plain(audio.update(room(players),now,false)),[],'background packets silent');
 assert.deepEqual(plain(audio.update(room(players),now+20,true)),[],'resume does not replay');
 players[0]={...players[0],serial:3,swing_at:stamp(100)};
 assert.deepEqual(plain(audio.update({...room(players),status:'finished'},now+100)),[]);
 assert.deepEqual(plain(audio.update({...room(players),id:'new-room'},now+110)),[]);
 audio.reset();assert.deepEqual(plain(audio.update(room(players),now+120)),[]);
});

test('network special acknowledgement is deduplicated against regular serial changes',()=>{
 const audio=create(),players=[player('a')];audio.update(room(players),now);
 players[0]={...players[0],serial:1,swing_at:stamp(),special_v261:{id:'one',kind:'double',start:stamp(),weapon:'gladius'}};
 assert.equal(audio.update(room(players),now).length,1);
 players[0]={...players[0],special_v261:{id:'two',kind:'net',start:stamp(100),weapon:'net'}};
 assert.deepEqual(plain(audio.update(room(players),now+100)),[{type:'netthrow',id:'a'}]);
 assert.deepEqual(plain(audio.update(room(players),now+120)),[]);
 players[0]={...players[0],throw_at:stamp(1000),throw_weapon:'trident'};
 assert.deepEqual(plain(audio.update(room(players),now+1000)),[{type:'swing',id:'a',kind:'trident'}],'an old special does not suppress a later throw');
});

test('real V252 compact schema carries damage and defense without replaying gaps or background history',()=>{
 const audio=create(),players=[player('a'),player('b')];
 const compact=at=>({...room(players),delta_version:252,server_now:stamp(at)});
 audio.update(compact(0),now);
 players[1]={...players[1],hp:83,hit_from:'a',hit_region:'chest'};
 assert.deepEqual(plain(audio.update(compact(120),now+120)),[{type:'hit',id:'b',source:'a',damage:17,metal:false}]);
 players[1]={...players[1],defense_serial:1,last_defense:'block',defense_from:'a'};
 assert.deepEqual(plain(audio.update(compact(240),now+240)),[{type:'block',perfect:false,id:'b',source:'a'}]);
 players[1]={...players[1],hp:72};
 assert.deepEqual(plain(audio.update(compact(2000),now+2000)),[],'health changes over a connection gap are not replayed');
 audio.update(compact(2120),now+2120,false);players[1]={...players[1],hp:60};
 assert.deepEqual(plain(audio.update(compact(2240),now+2240)),[],'first foreground packet consumes hidden history');
 players[1]={...players[1],hp:50};
 assert.equal(audio.update(compact(2360),now+2360)[0].type,'hit');
});
