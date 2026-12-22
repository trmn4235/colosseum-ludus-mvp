/* Local training drafts and immutable combat snapshots. No account inventory or rewards. */
(function(root){
 'use strict';
 const mode='sandbox',storageKey='colosseum:training-draft:v319',selectionKey='colosseum:training-selection:v319';
 const limits=Object.freeze({fighters:20,teams:20,enhancement:20,naturalStat:1000,level:100});
 const slots=Object.freeze([
  ['main_hand','Sağ el'],['off_hand','Sol el'],['helmet','Miğfer'],['chest','Göğüs zırhı'],['gloves','Kol koruması'],['legs','Bacaklık']
 ].map(([key,label])=>Object.freeze({key,label})));
 const classes=Object.freeze([
  ['murmillo','Murmillo'],['thraex','Thraex'],['hoplomachus','Hoplomachus'],['secutor','Secutor'],['retiarius','Retiarius'],['provocator','Provocator'],['scissor','Scissor']
 ].map(([key,label])=>Object.freeze({key,label})));
 const percentageValues=Object.freeze([10,20,30,40,50,60,65,70,75,80,85,90,95,100]);
 const clone=value=>JSON.parse(JSON.stringify(value));
 const system=()=>root.LudusItemSystem||(typeof require==='function'?require('./clan-equipment-v35.js'):null);
 const visuals=()=>root.LudusItemVisuals||(typeof require==='function'?require('./item-visuals-v199.js'):null);
 const exercise=()=>root.LudusExercise||(typeof require==='function'?require('./gladiator-exercise-v46.js'):null);
 const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
 const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
 function text(value,label,max=40){if(typeof value!=='string'||!value.trim()||value.length>max)throw Error(label+' geçersiz.');return value.trim();}
 function fits(row,slot){
  if(slot==='main_hand')return row.kind==='weapon'&&!['net','scissor'].includes(row.model);
  if(slot==='off_hand')return ['weapon','shield'].includes(row.kind);
  return ['helmet','chest','gloves','legs'].includes(slot)&&row.kind===slot;
 }
 function catalogForSlot(slot){return Object.values(visuals().records).filter(row=>fits(row,slot));}
 function createItem(sku,slot){
  if(sku===null||sku==='')return null;
  const row=visuals().records[sku];
  if(!row||!fits(row,slot))throw Error('Bu eşya seçilen yuvaya takılamaz.');
  return {id:'training-'+slot,sku:row.sku,name:row.name,kind:row.kind,model:row.model,equipped_slot:slot,
   stat_version:10,natural_rule_version:2,enhancement:0,natural_stats:{...system().baseStats(row.kind)},natural_percentages:{},emeralds:[]};
 }
 function createFighter(options={}){
  const type=options.class||'murmillo';
  if(!classes.some(row=>row.key===type))throw Error('Gladyatör sınıfı geçersiz.');
  const main={murmillo:'gladius',thraex:'sica',hoplomachus:'spear',secutor:'gladius',retiarius:'trident',provocator:'gladius',scissor:'gladius'}[type];
  const off=type==='retiarius'?'net':type==='scissor'?'scissor':type==='murmillo'||type==='secutor'?'shield-large':'shield-medium';
  const loadout={main_hand:main,off_hand:off,helmet:'helmet-gold',chest:'chest',gloves:'manica',legs:'legs'};
  return {id:options.id||'training-fighter',name:options.name||'Gladyatör',class:type,level:options.level??1,
   items:Object.fromEntries(slots.map(({key})=>[key,createItem(loadout[key],key)])),quick:{enabled:false,level:8}};
 }
 function createDefault(){
  const player=createFighter({id:'team-0-fighter-0',name:'Sen',class:'murmillo'});
  const opponent=createFighter({id:'team-1-fighter-0',name:'Rakip 1',class:'hoplomachus'});
  return {version:319,playerId:player.id,teams:[{id:'team-0',name:'Takım 1',fighters:[player]},{id:'team-1',name:'Takım 2',fighters:[opponent]}],quick:{enabled:false,level:8}};
 }
 function validateQuick(quick){
  if(!object(quick)||typeof quick.enabled!=='boolean'||!integer(quick.level,1,limits.enhancement))throw Error('Hızlı set seviyesi +1 ile +20 arasında olmalı.');
 }
 function validateItem(item,slot){
  if(item===null)return;
  if(!object(item))throw Error('Ekipman seçimi geçersiz.');
  const row=visuals().records[item.sku];
  if(!row||!fits(row,slot)||item.kind!==row.kind||item.model!==row.model||item.equipped_slot!==slot)throw Error('Ekipman kimliği veya yuvası geçersiz.');
  if(!integer(item.enhancement,0,limits.enhancement))throw Error('Eşya seviyesi +0 ile +20 arasında olmalı.');
  if(!object(item.natural_stats)||!object(item.natural_percentages)||!Array.isArray(item.emeralds))throw Error('Eşya özellikleri geçersiz.');
  const stats=system().statsFor(item.kind);
  for(const {key} of stats){const value=item.natural_stats[key];if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>limits.naturalStat)throw Error('Eşya özelliği 0 ile '+limits.naturalStat+' arasında olmalı.');}
  system().validateItem(item);
 }
 function validate(config,arenaClasses){
  if(!object(config)||config.version!==319||!Array.isArray(config.teams)||!integer(config.teams.length,2,limits.teams))throw Error('2 ile 20 takım kurmalısın.');
  validateQuick(config.quick);
  const ids=new Set(),teamIds=new Set();let count=0;
  for(const team of config.teams){
   if(!object(team)||!Array.isArray(team.fighters)||!integer(team.fighters.length,1,limits.fighters))throw Error('Her takımda en az bir savaşçı olmalı.');
   text(team.id,'Takım kimliği',80);text(team.name,'Takım adı');
   if(teamIds.has(team.id))throw Error('Takım kimlikleri farklı olmalı.');teamIds.add(team.id);
   for(const fighter of team.fighters){
    if(!object(fighter))throw Error('Savaşçı bilgileri geçersiz.');
    text(fighter.id,'Savaşçı kimliği',80);text(fighter.name,'Savaşçı adı');
    if(ids.has(fighter.id))throw Error('Savaşçı kimlikleri farklı olmalı.');ids.add(fighter.id);
    if(!classes.some(row=>row.key===fighter.class)||(arenaClasses&&!Object.hasOwn(arenaClasses,fighter.class)))throw Error('Gladyatör sınıfı geçersiz.');
    if(!integer(fighter.level,1,limits.level))throw Error('Gladyatör seviyesi geçersiz.');
    validateQuick(fighter.quick);
    if(!object(fighter.items)||Object.keys(fighter.items).some(key=>!slots.some(slot=>slot.key===key)))throw Error('Ekipman yuvaları geçersiz.');
    for(const {key} of slots)validateItem(fighter.items[key],key);
    count++;
   }
  }
  if(count>limits.fighters)throw Error('Arenaya en fazla 20 savaşçı yerleştirebilirsin.');
  if(config.playerId!==config.teams[0].fighters[0].id)throw Error('İlk takımın ilk savaşçısı oyuncu olmalı.');
  return true;
 }
 function setTeamCounts(config,counts){
  validate(config);
  if(!Array.isArray(counts)||!integer(counts.length,2,limits.teams)||counts.some(value=>!integer(value,1,limits.fighters))||counts.reduce((sum,value)=>sum+value,0)>limits.fighters)throw Error('En az 2 takım, her takımda en az 1 ve toplam en fazla 20 savaşçı olmalı.');
  const next=clone(config);
  next.teams=counts.map((count,t)=>{
   const team=next.teams[t]||{id:'team-'+t,name:'Takım '+(t+1),fighters:[]};
   team.fighters=Array.from({length:count},(_,i)=>team.fighters[i]||createFighter({id:'team-'+t+'-fighter-'+i,name:t===0?'Takım arkadaşı '+i:'Rakip '+t+' · '+(i+1),class:classes[(t+i)%classes.length].key}));
   return team;
  });
  validate(next);return next;
 }
 function effectiveItems(fighter,globalQuick){
  const quick=globalQuick?.enabled?globalQuick:fighter.quick;
  validateQuick(quick);
  return slots.flatMap(({key})=>{
   const original=fighter.items[key];validateItem(original,key);if(!original)return [];
   // Rebuild canonical equipment so a local draft cannot inject legacy stats or account tokens.
   const item=createItem(original.sku,key);item.id=fighter.id+'-'+key;
   if(quick.enabled)item.enhancement=quick.level;
   else{item.enhancement=original.enhancement;item.natural_stats=clone(original.natural_stats);item.natural_percentages=clone(original.natural_percentages);item.emeralds=clone(original.emeralds);}
   return [item];
  });
 }
 function roster(config,arenaClasses){
  validate(config,arenaClasses);
  return config.teams.flatMap((team,teamIndex)=>team.fighters.map(fighter=>{
   const base_stats={...exercise().profile(fighter.class)},gladiator={name:fighter.name.trim(),class:fighter.class,level:fighter.level,
    stat_version:46,base_stats,overall:exercise().mean(base_stats),combat_morale:50,combat_stamina_bonus:0};
   return {id:fighter.id,team:teamIndex,name:gladiator.name,class:fighter.class,gladiator,items:effectiveItems(fighter,config.quick)};
  }));
 }
 function saveDraft(storage,config){validate(config);storage.setItem(storageKey,JSON.stringify(config));return config;}
 // Migration only. Match the exact retired SKU, model and slot. Keep the
 // complete draft (including opponents, bonuses and sockets) intact.
 function parseStored(storage,key,arenaClasses){
  const raw=storage.getItem(key);if(!raw||raw.length>262144)return null;
  const config=JSON.parse(raw);
  let changed=false;
  if(config?.version===319&&Array.isArray(config.teams)){
   for(const team of config.teams)for(const fighter of team.fighters){
    for(const sku of ['helmet-kuro','chest-kuro','manica-kuro','legs-kuro']){
     const row=visuals().records[sku];if(!row)continue;
     const item=fighter.items[row.kind];
     if(item?.kind!==row.kind||item.equipped_slot!==row.kind||
        item.sku!==sku.replace('-kuro','-medusa')||item.model!==row.model.replace('kuro_','medusa_'))continue;
     Object.assign(item,{sku,model:row.model,name:row.name});changed=true;
    }
   }
  }
  if(changed){
   validate(config,arenaClasses);
   try{storage.setItem(key,JSON.stringify(config));}catch{/* Read-only storage still allows this session to use the validated draft. */}
  }
  return config;
 }
 function loadDraft(storage){try{const config=parseStored(storage,storageKey);validate(config);return clone(config);}catch{return createDefault();}}
 function prepareSelection(storage,config){validate(config);storage.setItem(selectionKey,JSON.stringify(config));return 'arena.html?practice=sandbox&v=revision322';}
 function practiceTicket(storage,arenaClasses){
  try{
   const entries=roster(parseStored(storage,selectionKey,arenaClasses),arenaClasses),player=entries[0];
   return {mode:'4x5',trainingSandbox:true,roster:entries,snapshot:{gladiator:clone(player.gladiator),items:clone(player.items)}};
  }catch{return null;}
 }
 const api=Object.freeze({version:319,mode,storageKey,selectionKey,limits,slots,classes,percentageValues,
  catalogForSlot,createItem,createFighter,createDefault,validate,setTeamCounts,effectiveItems,roster,saveDraft,loadDraft,prepareSelection,practiceTicket});
 root.TrainingSandboxV319=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
