/* V302: five local Story opponents built from the existing gladiator and item catalogue.
 * These definitions mint no inventory, loot, rewards or persistent equipment records.
 */
(function(root){
 'use strict';
 function freeze(value){
  if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}
  return value;
 }
 const item=(slot,kind,model,sku,name)=>({slot,kind,model,sku,name});
 const gear={
  trident:item('main_hand','weapon','trident_gladiator','trident-gladiator','Gladyatör tridenti'),
  net:item('off_hand','weapon','net','net','Savaş ağı'),
  sword:item('main_hand','weapon','gladius','gladius','Gladius'),
  largeShield:item('off_hand','shield','large','shield-large','Büyük kalkan'),
  axe:item('main_hand','weapon','halberd','halberd','Uzun saplı çift balta'),
  greenShield:item('off_hand','shield','shield_viridis','shield-viridis','Yeşil Roma kule kalkanı'),
  mace:item('main_hand','weapon','heavy_mace','heavy_mace','Ağır gürz'),
  eagleShield:item('off_hand','shield','shield_aquila','shield-aquila','Kartal işlemeli kule kalkanı'),
  spear:item('main_hand','weapon','spear','spear','Mızrak'),
  whip:item('off_hand','weapon','whip','whip','Kırbaç'),
  gladiatorHelmet:item('helmet','helmet','gold','helmet-gold','Gladyatör miğferi'),
  wingedHelmet:item('helmet','helmet','winged','helmet-winged','Kanatlı miğfer'),
  closedHelmet:item('helmet','helmet','steel_helmet','helmet-steel','Çelik miğfer'),
  chest:item('chest','chest','chest_plate','chest-plate','İşlemeli göğüs zırhı'),
  arm:item('gloves','gloves','manica_leather','manica-leather','Tokalı deri kolluk'),
  shoulders:item('gloves','gloves','armor_shoulder','gloves','İşlemeli çift omuzluk'),
  legs:item('legs','legs','starter','legs','Bacaklık')
 };
 const definitions=freeze([
  {key:'gx1',name:'Gx-1',class:'retiarius',title:'Ağ ustası',
   description:'Ağla yakalama olasılığı %80.',
   equipment:[gear.trident,gear.net,gear.wingedHelmet,gear.chest,gear.arm,gear.legs],
   ability:{type:'net',captureChance:.8}},
  {key:'gx2',name:'Gx-2',class:'murmillo',title:'Can emen Murmillo',
   description:'Verdiği gerçek hasarın %50’si kadar can yeniler.',
   equipment:[gear.sword,gear.largeShield,gear.gladiatorHelmet,gear.chest,gear.arm,gear.legs],
   ability:{type:'lifesteal',ratio:.5}},
  {key:'gx3',name:'Gx-3',class:'murmillo',title:'Çift baltalı savaşçı',
   description:'Uzun baltasıyla önündeki yakın rakiplere alan vuruşu yapar.',
   appearanceReference:'first-user-image',
   equipment:[gear.axe,gear.greenShield,gear.wingedHelmet,gear.chest,gear.arm,gear.legs],
   ability:{type:'sweep',radius:2.5,arc:2*Math.PI/3}},
  {key:'gx4',name:'Gx-4',class:'retiarius',title:'Zırh kırıcı',
   description:'Kalkanı tek darbede kırar; isabetlerinde sıradaki koruyucuyu parçalar.',
   appearanceReference:'second-user-image',
   equipment:[gear.mace,gear.eagleShield,gear.closedHelmet,gear.chest,gear.shoulders,gear.legs],
   ability:{type:'breaker',order:['shield','chest','helmet','shoulders','greaves']}},
  {key:'gx5',name:'Gx-5',class:'hoplomachus',title:'Tuzakçı',
   description:'%80 ihtimalle tehlikeli konuma çeker; çekilen oyuncuya düşmanlar 6 saniye odaklanır.',
   equipment:[gear.spear,gear.whip,gear.wingedHelmet,gear.chest,gear.arm,gear.legs],
   ability:{type:'pull',successChance:.8,focusSeconds:6,spearChance:.6,finisherPriority:true}}
 ].map(definition=>({...definition,mode:'story',body:'gladiator-mobile-v217.glb',
  enhancement:7,level:1,encounterAssigned:false})));
 function eligible(context){
  return context?.mode==='story'&&context.singlePlayer===true&&
   !context.ranked&&!context.multiplayer&&!context.naval&&!context.pit&&!context.survival;
 }
 function list(context){return eligible(context)?definitions:[];}
 function get(key,context){return list(context).find(definition=>definition.key===key)||null;}
 function buildLoadout(key,options={}){
  const definition=definitions.find(row=>row.key===key);
  if(!definition)throw Error('Bilinmeyen Story savaşçısı: '+key);
  const system=options.itemSystem||root.LudusItemSystem,exercise=options.exercise||root.LudusExercise;
  if(typeof system?.baseStats!=='function'||typeof system?.validateItem!=='function')throw Error('Story ekipman kuralları hazır değil.');
  if(typeof exercise?.profile!=='function'||typeof exercise?.mean!=='function')throw Error('Story gladyatör özellikleri hazır değil.');
  const base_stats={...exercise.profile(definition.class)};
  const gladiator={name:definition.name,class:definition.class,level:definition.level,stat_version:46,
   base_stats,overall:exercise.mean(base_stats),combat_morale:50,combat_stamina_bonus:0};
  const items=definition.equipment.map(piece=>{
   const record={id:'story-'+key+'-'+piece.slot,sku:piece.sku,name:piece.name,kind:piece.kind,model:piece.model,
    equipped_slot:piece.slot,stat_version:10,natural_rule_version:2,enhancement:definition.enhancement,
    natural_stats:{...system.baseStats(piece.kind)},natural_percentages:{},emeralds:[]};
   system.validateItem(record);
   return record;
  });
  return {gladiator,items};
 }
 const api=Object.freeze({version:302,campaignAvailable:false,definitions,eligible,list,get,buildLoadout});
 root.StoryGXV302=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
