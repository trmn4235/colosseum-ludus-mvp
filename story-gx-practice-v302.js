/* Reward-free rehearsal for the prepared Story fighters. No account or season writes. */
(function(root){
 'use strict';
 const mode='story-gx',selectionKey='colosseum:story-gx-practice:v302';
 const context=Object.freeze({mode:'story',singlePlayer:true});
 const descriptions=Object.freeze({
  gx1:'Gx-1 · Retiarius. Ağını izleyip yana kaç. Ağ tutturma olasılığı %80; bütün ekipmanı +7.',
  gx2:'Gx-2 · Murmillo. Verdiği gerçek hasarın yarısı kadar iyileşir. Savunmayla can çalmasını kes; bütün ekipmanı +7.',
  gx3:'Gx-3 · Uzun balta. Yanındaki iki müttefiğinle üst üste durma; geniş savuruş birden fazla hedefe vurur. Bütün ekipmanı +7.',
  gx4:'Gx-4 · Zırh kırıcı. Kalkanı tek darbede, ardından her isabette sıradaki zırh parçasını kırar. Kırılan ekipman yalnız bu denemede etkilenir.',
  gx5:'Gx-5 · Kırbaç ve mızrak. Seni kendi savaşçılarının yanına çekmeye çalışır. Çekildiğinde bütün düşmanlar 6 saniye sana odaklanır; tek vuruşluk canında mızrağına dikkat et.'
 });
 const definition=key=>root.StoryGXV302?.get(key,context)||null;
 function prepareSelection(storage,key,gladiator,items){
  if(!definition(key)||!gladiator?.class||!Array.isArray(items))throw Error('Story savaşçısını ve gladyatörünü seç.');
  storage.setItem(selectionKey,JSON.stringify({key,gladiator,items}));
 }
 function practiceTicket(storage,classes){
  try{
   const value=JSON.parse(storage.getItem(selectionKey)||'null');
   if(!definition(value?.key)||!Object.hasOwn(classes,value?.gladiator?.class)||!Array.isArray(value.items))return null;
   return {mode:'4x5',storyGXPractice:value.key,snapshot:{gladiator:value.gladiator,items:value.items}};
  }catch{return null;}
 }
 function localLoadout(fighter,loadout,snapshot){
  const copy=JSON.parse(JSON.stringify(snapshot));
  fighter.type=copy.gladiator.class;fighter.gearBase=copy.gladiator;
  fighter.equipment=Object.fromEntries(copy.items.map(item=>[loadout.combatSlot(item.equipped_slot,item),{item,token:null}]));
  loadout.refresh(fighter,true);
 }
 function helper(combat,loadout,index,name,team,x,z){
  const fighter=combat.fighters[index],snapshot=root.StoryGXV302.buildLoadout('gx2');
  snapshot.gladiator.name=name;
  for(const item of snapshot.items)item.enhancement=0;
  localLoadout(fighter,loadout,snapshot);
  Object.assign(fighter,{name,team,x,z,angle:team===0?Math.PI:0,cooldown:.7});
 }
 function setup(combat,key,loadout,playerSnapshot){
  const info=definition(key),count=key==='gx5'?5:key==='gx3'?4:2;
  if(!info||combat.fighters.length<count||!loadout?.apply)throw Error('Story savaşçı kadrosu hazır değil.');
  combat.fighters=combat.fighters.slice(0,count);
  combat.allowDrops=false;
  if(playerSnapshot)localLoadout(combat.fighters[0],loadout,playerSnapshot);
  Object.assign(combat.fighters[0],{team:0,x:0,z:5,angle:Math.PI});
  root.StoryGXCombatV302.install(combat,context,{loadout});
  root.StoryGXCombatV302.apply(combat,combat.fighters[1],key);
  Object.assign(combat.fighters[1],{team:1,x:0,z:-4,angle:0,cooldown:.8});
  if(key==='gx3'){
   helper(combat,loadout,2,'Varro · Müttefik',0,-1.6,4);
   helper(combat,loadout,3,'Drusus · Müttefik',0,1.6,4);
  }else if(key==='gx5'){
   helper(combat,loadout,2,'Gx-5’in muhafızı',1,-2,-6);
   helper(combat,loadout,3,'Gx-5’in savaşçısı',1,2,-6);
   helper(combat,loadout,4,'Varro · Müttefik',0,2,4);
  }
  root.StoryGXTacticsV302.install(combat,context);
  return combat;
 }
 async function preload(T,combat){
  const catalog=root.LudusEquipmentCatalog;
  const models=new Set(combat.fighters.flatMap(f=>Object.values(f.equipment||{}).map(entry=>entry.item?.model)).filter(model=>catalog?.entry(model)));
  await Promise.all([...models].map(model=>catalog.load(T,model)));
 }
 const api=Object.freeze({mode,selectionKey,context,prepareSelection,practiceTicket,setup,preload,help:key=>descriptions[key]||'',descriptions});
 root.StoryGXPracticeV302=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
