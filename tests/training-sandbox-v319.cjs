const {test}=require('node:test');
const assert=require('node:assert/strict');
const sandbox=require('../training-sandbox-v319.js');
const itemSystem=require('../clan-equipment-v35.js');
const exercise=require('../gladiator-exercise-v46.js');
const classes=Object.fromEntries(sandbox.classes.map(row=>[row.key,{}]));
const copy=value=>JSON.parse(JSON.stringify(value));
function memory(){const values=new Map();return {values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};}

test('every equipment choice is a real compatible catalogue item, with empty slots supported',()=>{
 for(const {key} of sandbox.slots){
  const choices=sandbox.catalogForSlot(key);assert.ok(choices.length);
  for(const row of choices){const item=sandbox.createItem(row.sku,key);assert.equal(itemSystem.validateItem(item),true);assert.equal(item.model,row.model);assert.equal(item.equipped_slot,key);}
  assert.equal(sandbox.createItem(null,key),null);
 }
 assert.ok(sandbox.catalogForSlot('off_hand').some(row=>row.model==='net'));
 assert.ok(!sandbox.catalogForSlot('main_hand').some(row=>row.model==='net'));
 assert.throws(()=>sandbox.createItem('helmet-gold','main_hand'));
});

test('unequal teams and twenty independent fighters retain configured loadouts and character classes',()=>{
 const initial=sandbox.createDefault();initial.teams[0].fighters[0].items.main_hand.enhancement=19;
 const next=sandbox.setTeamCounts(initial,[3,1,4,12]);
 assert.deepEqual(next.teams.map(team=>team.fighters.length),[3,1,4,12]);
 assert.equal(next.teams[0].fighters[0].items.main_hand.enhancement,19);
 assert.deepEqual(initial.teams.map(team=>team.fighters.length),[1,1]);
 const fighters=sandbox.roster(next,classes);assert.equal(fighters.length,20);assert.equal(fighters[0].id,next.playerId);
 assert.equal(new Set(fighters.map(fighter=>fighter.id)).size,20);
 assert.deepEqual(fighters.map(fighter=>fighter.team),[0,0,0,1,2,2,2,2,...Array(12).fill(3)]);
 for(const fighter of fighters)assert.deepEqual(fighter.gladiator.base_stats,exercise.profile(fighter.class));
 assert.equal(sandbox.roster(sandbox.setTeamCounts(initial,Array(20).fill(1)),classes).length,20);
 fighters[1].items[0].natural_stats.physical_power=999;assert.notEqual(fighters[2].items[0].natural_stats.physical_power,999);
 assert.throws(()=>sandbox.setTeamCounts(initial,[11,10]),/20/);
 assert.throws(()=>sandbox.setTeamCounts(initial,[1]),/takım/);
 assert.throws(()=>sandbox.setTeamCounts(initial,[1,0]),/takım/);
});

test('every quick level is a stone-free standard set and disabling it restores exact custom configuration',()=>{
 const config=sandbox.createDefault(),fighter=config.teams[0].fighters[0];
 const custom=fighter.items.main_hand;custom.enhancement=17;custom.natural_stats.physical_power=12.25;
 custom.natural_percentages={physical_power:95};custom.emeralds=[{id:5,value:85},{id:15,value:100}];
 fighter.items.off_hand=sandbox.createItem('whip','off_hand');fighter.items.legs=null;
 const original=copy(fighter.items),baseline=sandbox.effectiveItems(fighter);
 for(let level=1;level<=20;level++){
  fighter.quick={enabled:true,level};
  const items=sandbox.effectiveItems(fighter);
  assert.equal(items.length,5);
  for(const item of items){assert.equal(item.enhancement,level);assert.deepEqual(item.emeralds,[]);assert.deepEqual(item.natural_percentages,{});assert.deepEqual(item.natural_stats,itemSystem.baseStats(item.kind));}
  assert.equal(items.find(item=>item.equipped_slot==='off_hand').model,'whip');
  assert.deepEqual(fighter.items,original);
 }
 fighter.quick.enabled=false;
 assert.deepEqual(sandbox.effectiveItems(fighter),baseline);
 assert.deepEqual(fighter.items,original);
});

test('global quick mode overrides local quick without destroying its state or other fighters custom work',()=>{
 const config=sandbox.createDefault(),player=config.teams[0].fighters[0],opponent=config.teams[1].fighters[0];
 player.quick={enabled:true,level:7};opponent.items.helmet.emeralds=[{id:1,value:100}];
 config.quick={enabled:true,level:20};
 assert.ok(sandbox.roster(config).every(fighter=>fighter.items.every(item=>item.enhancement===20&&item.emeralds.length===0)));
 config.quick.enabled=false;
 const restored=sandbox.roster(config);
 assert.ok(restored[0].items.every(item=>item.enhancement===7));
 assert.deepEqual(restored[1].items.find(item=>item.equipped_slot==='helmet').emeralds,[{id:1,value:100}]);
 assert.deepEqual(player.quick,{enabled:true,level:7});
});

test('custom natural stats, sapphire values and four emerald sockets reach the real item calculation',()=>{
 const config=sandbox.createDefault(),item=config.teams[0].fighters[0].items.main_hand;
 item.enhancement=8;item.natural_stats.physical_power=12;item.natural_percentages.physical_power=50;
 item.emeralds=[{id:1,value:10},{id:5,value:100},{id:6,value:65},{id:15,value:95}];
 const combatItem=sandbox.roster(config)[0].items[0],stats=itemSystem.effectiveStats(combatItem);
 assert.ok(Math.abs(stats.physical_power-(12*1.8*1.5+7))<1e-10);
 assert.equal(stats.max_hp,2);assert.equal(stats.attack_speed,3.8);
});

test('draft reload and arena tickets stay separate from account state and combat mutations',()=>{
 const storage=memory(),config=sandbox.setTeamCounts(sandbox.createDefault(),[2,3,1]);
 config.teams[1].fighters[2].items.chest.emeralds=[{id:10,value:90}];config.teams[0].fighters[0].quick={enabled:true,level:9};
 storage.setItem('ludus:inventory','owned');storage.setItem('ludus:active-battle','server-ticket');
 sandbox.saveDraft(storage,config);
 assert.deepEqual(sandbox.loadDraft(storage),config);
 assert.equal(sandbox.prepareSelection(storage,config),'arena.html?practice=sandbox&v=revision322');
 const ticket=sandbox.practiceTicket(storage,classes);
 assert.equal(ticket.trainingSandbox,true);assert.equal(ticket.mode,'4x5');assert.equal(ticket.roster.length,6);
 assert.equal(ticket.id,undefined);assert.equal(ticket.owner_id,undefined);assert.equal(ticket.loot,undefined);
 ticket.snapshot.items[0].enhancement=2;assert.equal(ticket.roster[0].items[0].enhancement,9);
 ticket.roster[0].items[0].enhancement=3;assert.equal(sandbox.practiceTicket(storage,classes).roster[0].items[0].enhancement,9);
 assert.deepEqual(sandbox.loadDraft(storage),config);
 assert.equal(storage.getItem('ludus:inventory'),'owned');assert.equal(storage.getItem('ludus:active-battle'),'server-ticket');
 assert.deepEqual([...storage.values.keys()].sort(),[sandbox.storageKey,sandbox.selectionKey,'ludus:inventory','ludus:active-battle'].sort());
});

test('malformed storage, invalid percentages, duplicate gems and invalid rosters cannot start combat',()=>{
 const storage=memory();
 for(const bad of ['{',JSON.stringify(null),'x'.repeat(262145)]){storage.setItem(sandbox.selectionKey,bad);assert.equal(sandbox.practiceTicket(storage,classes),null);storage.setItem(sandbox.storageKey,bad);assert.deepEqual(sandbox.loadDraft(storage),sandbox.createDefault());}
 const corruptions=[
  c=>c.teams[0].fighters[0].items.main_hand.enhancement=21,
  c=>c.teams[0].fighters[0].items.main_hand.natural_stats.physical_power=-1,
  c=>c.teams[0].fighters[0].items.main_hand.natural_stats.physical_power=1001,
  c=>c.teams[0].fighters[0].items.main_hand.natural_percentages.physical_power=72,
  c=>c.teams[0].fighters[0].items.main_hand.emeralds=[{id:1,value:100},{id:1,value:100}],
  c=>c.teams[0].fighters[0].items.main_hand.emeralds=[{id:1,value:0}],
  c=>c.teams[0].fighters[0].items.main_hand.emeralds=Array.from({length:5},(_,i)=>({id:i+1,value:100})),
  c=>c.teams[0].fighters[0].class='archer',
  c=>c.teams[0].fighters[0].items.chest.model='unknown',
  c=>c.teams[0].fighters[0].items.main_hand.natural_stats.max_hp=100,
  c=>c.teams[1].fighters[0].id=c.playerId,
  c=>c.quick.level=0,
  c=>c.playerId='missing',
  c=>c.teams[1].fighters=[],
  c=>c.teams[0].fighters[0].items.main_hand=undefined
 ];
 for(const corrupt of corruptions){const config=sandbox.createDefault();corrupt(config);assert.throws(()=>sandbox.prepareSelection(storage,config));storage.setItem(sandbox.selectionKey,JSON.stringify(config));assert.equal(sandbox.practiceTicket(storage,classes),null);}
});

test('canonical combat snapshots omit forged legacy stats, tokens and unrelated account fields',()=>{
 const config=sandbox.createDefault(),fighter=config.teams[0].fighters[0];
 Object.assign(fighter.items.main_hand,{base_stats:{strength:10000},sapphires:[{stat:'health',value:10000}],token:'inventory-token',equipped_by:'account-fighter'});
 fighter.gladiator={name:'Injected',base_stats:{health:1e20}};
 const item=sandbox.roster(config)[0].items[0];
 for(const key of ['base_stats','sapphires','token','equipped_by'])assert.equal(item[key],undefined);
 assert.equal(sandbox.roster(config)[0].gladiator.name,'Sen');
});

test('V322 converts only exact retired armor records in stored selections and drafts',()=>{
 const storage=memory(),config=sandbox.setTeamCounts(sandbox.createDefault(),[2,3,1]);
 const subject=config.teams[1].fighters[2];
 subject.name='Titus';
 for(const [slot,sku] of [['helmet','helmet-kuro'],['gloves','manica-kuro'],['chest','chest-kuro'],['legs','legs-kuro']]){
  const item=subject.items[slot]=sandbox.createItem(sku,slot);
  item.enhancement=17;item.emeralds=[{id:10,value:90}];
 }
 const prior=structuredClone(config);
 for(const item of Object.values(prior.teams[1].fighters[2].items)){
  if(!item?.model.startsWith('kuro_'))continue;
  item.sku=item.sku.replace('-kuro','-medusa');item.model=item.model.replace('kuro_','medusa_');item.name='legacy';
 }
 for(const key of [sandbox.selectionKey,sandbox.storageKey])storage.setItem(key,JSON.stringify(prior));
 assert.deepEqual(sandbox.loadDraft(storage),config);
 assert.equal(sandbox.practiceTicket(storage,classes).roster.length,6);
 for(const key of [sandbox.selectionKey,sandbox.storageKey])assert.deepEqual(JSON.parse(storage.getItem(key)),config);
 prior.teams[1].fighters[2].items.helmet.model='unknown';
 const broken=JSON.stringify(prior);storage.setItem(sandbox.selectionKey,broken);
 assert.equal(sandbox.practiceTicket(storage,classes),null);
 assert.equal(storage.getItem(sandbox.selectionKey),broken,'invalid selections must never be rewritten');
});
