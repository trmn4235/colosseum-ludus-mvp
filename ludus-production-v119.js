/* V119: direct final-item recipes, all six ingots, separate manica and shared photos.
 * Server recipes and stock remain authoritative. This catalog supplies artwork,
 * migration inputs and readable names without inventing client-side inventory.
 */
(function(root){
 'use strict';
 const visuals=root.LudusItemVisuals||(typeof module!=='undefined'&&module.exports?require('./item-visuals-v199.js'):null);
 const raw=[
  ['iron_ore','Demir cevheri',1.5],['copper_ore','Bakır cevheri',1.2],
  ['tin_ore','Kalay cevheri',2],['lead_ore','Kurşun cevheri',1],
  ['wood','Odun',.6],['flax','Ham keten',1],['hide','Ham deri',2.5],
  ['wool','Yün',1.2],['resin','Reçine',.8]
 ];
 const processed=[
  ['charcoal','Odun kömürü',{wood:2}],
  ['iron','Demir külçe',{iron_ore:2,charcoal:1}],
  ['copper','Bakır külçe',{copper_ore:2,charcoal:1}],
  ['tin','Kalay külçe',{tin_ore:2,charcoal:1}],
  ['lead','Kurşun külçe',{lead_ore:2,charcoal:1}],
  ['bronze','Bronz külçe',{copper:3,tin:1,charcoal:1}],
  ['steel','Çelik külçe',{iron:1,charcoal:1}],
  ['leather','İşlenmiş deri',{hide:1}],
  ['rope','İp',{flax:2}],
  ['linen','Keten kumaş',{flax:3}],
  ['wool_cloth','Yünlü kumaş',{wool:3}]
 ];
 const equipment=[
  ['helmet-medusa','Medusa miğferi','helmet','medusa_helmet',{bronze:4,leather:3,linen:2,wool_cloth:1}],
  ['chest-medusa','Medusa göğüs zırhı','chest','medusa_chest',{iron:18,leather:8,linen:5,wool_cloth:3}],
  ['manica-medusa','Medusa kol koruması','gloves','medusa_manica',{steel:3,leather:2,wool_cloth:1}],
  ['legs-medusa','Medusa bacak koruması','legs','medusa_greaves',{bronze:1,leather:1,wool_cloth:1}],
  ["shield-dura","Dura Europos oval kalkanı","shield","shield_dura",{"wood":6,"resin":2,"leather":3,"bronze":2}],
  ["shield-parma","Ahşap Parma kalkanı","shield","shield_parma",{"wood":3,"resin":1,"leather":2,"bronze":1}],
  ["shield-celtic","Yeşil motifli kalkan","shield","shield_celtic",{"wood":4,"resin":2,"leather":2,"iron":2}],
  ["shield-azure","Mavi demir kuşaklı kalkan","shield","shield_azure",{"wood":4,"resin":2,"leather":2,"steel":2}],
  ["shield-viridis","Yeşil Roma kule kalkanı","shield","shield_viridis",{"wood":7,"resin":3,"leather":3,"steel":3}],
  ["shield-aquila","Kartal işlemeli kule kalkanı","shield","shield_aquila",{"wood":7,"resin":3,"leather":3,"iron":3,"bronze":1}],
  ['manica-segmented','Plakalı gladyatör kolluğu','gloves','manica_segmented',{steel:3,leather:2,wool_cloth:1}],
  ['manica-lion','Aslan başlı gladyatör kolluğu','gloves','manica_lion',{steel:3,bronze:1,leather:3}],
  ['manica-leather','Tokalı deri kolluk','gloves','manica_leather',{leather:4,iron:1,wool_cloth:1}],
  ['manica-support','Destekli deri kolluk','gloves','manica_support',{leather:4,iron:1,wool_cloth:1}],
  ['trident-gladiator','Gladyatör tridenti','weapon','trident_gladiator',{steel:8,wood:3,resin:3,rope:3}],
  ['halberd','Halberd','weapon','halberd',{steel:7,wood:3,leather:2,resin:2,rope:1}],
  ['gladius','Gladius','weapon','gladius',{steel:2,leather:1,wood:1}],
  ['sica','Sica','weapon','sica',{iron:2,leather:1,wood:1}],
  ['spear','Mızrak','weapon','spear',{steel:6,wood:3,resin:3,rope:2}],
  ['trident','Trident','weapon','trident',{steel:8,wood:3,resin:3,rope:3}],
  ['mace','Zincirli gürz','weapon','mace',{iron:2,wood:1,resin:1,leather:1}],
  ['whip','Kırbaç','weapon','whip',{leather:3,wood:1}],
  ['scissor','Kol bıçağı','weapon','scissor',{iron:2,leather:1}],
  ['net','Savaş ağı','weapon','net',{rope:8,lead:4}],
  ['shield-medium','Küçük kalkan','shield','round',{wood:3,resin:1,leather:2,bronze:1}],
  ['shield-large','Büyük kalkan','shield','large',{wood:6,resin:2,leather:3,bronze:2}],
  ['helmet-viking','Boynuzlu Viking miğferi','helmet','viking_helmet',{steel:5,leather:3,linen:2,wool_cloth:1}],
  ['helmet-steel','Çelik miğfer','helmet','steel_helmet',{steel:5,leather:3,linen:2,wool_cloth:1}],
  ['helmet-sylvain','Vizörlü gladyatör miğferi','helmet','sylvain_helmet',{steel:5,leather:3,linen:2,wool_cloth:1}],
  ['helmet-gold','Gladyatör miğferi','helmet','gold',{bronze:4,leather:3,linen:2,wool_cloth:1}],
  ['helmet-roman','Roma miğferi','helmet','roman',{bronze:4,leather:2,linen:3,wool_cloth:1}],
  ['helmet-silver','Şövalye miğferi','helmet','silver',{iron:12,leather:4,linen:3,wool_cloth:1}],
  ['helmet-winged','Kanatlı miğfer','helmet','winged',{iron:10,bronze:1,leather:4,linen:3,wool_cloth:1}],
  ['chest-officer','Roma subayı göğüs zırhı','chest','officer_chest',{iron:18,leather:8,linen:5,wool_cloth:3}],
  ['chest-officer-black','Siyah Roma subayı göğüs zırhı','chest','officer_chest_black',{iron:18,leather:8,linen:5,wool_cloth:3}],
  ['roman-chest','Roma göğüs zırhı','chest','roman_chest',{iron:18,leather:8,linen:5,wool_cloth:3}],
  ['chest','Gladyatör göğüs zırhı','chest','gladiator_chest',{iron:14,leather:7,linen:4,wool_cloth:2}],
  ['chest-plate','İşlemeli göğüs zırhı','chest','chest_plate',{iron:18,leather:8,linen:5,wool_cloth:3}],
  ['gloves','İşlemeli çift omuzluk','gloves','armor_shoulder',{leather:2,bronze:1,wool_cloth:1}],
  ['shoulder-armor','Çift omuz koruma','gloves','shoulder_armor',{iron:3,leather:4,linen:1,wool_cloth:1}],
  ['manica','Kolluk','gloves','manica',{bronze:2,leather:2,wool_cloth:1}],
  ['legs','Bacaklık','legs','starter',{bronze:1,leather:1,wool_cloth:1}]
 ];
 const supplies=[['bow','Yay',{wood:3,rope:2,resin:1},1],['arrow','Ok',{wood:5,iron:1,rope:1},50]];
 const resources=[
  ...raw.map(([sku,name,base_price])=>({sku,name,stage:'raw',base_price})),
  ...processed.map(([sku,name])=>({sku,name,stage:'processed'})),
  ...supplies.map(([sku,name])=>({sku,name,stage:'supply'}))
 ];
 const recipes=[
  ...processed.map(([sku,name,ingredients])=>({sku,name,ingredients,kind:'material',output_type:'resource',output_quantity:1,group:'processing'})),
  ...equipment.map(([sku,name,kind,model,ingredients])=>({sku,name,kind,model,ingredients,output_type:'equipment',output_quantity:1,group:'equipment'})),
  ...supplies.map(([sku,name,ingredients,output_quantity])=>({sku,name,ingredients,kind:'supply',output_type:'resource',output_quantity,group:'equipment'}))
 ];
 const existing=new Set(['iron','copper','wood','leather','linen','grain','apple','meat','fish','egg','beer','olive_oil']);
 const known=new Set([...resources,...recipes].map(x=>x.sku));
 const revised=new Set(['tin','lead','manica','spear','trident','bow','helmet-silver','helmet-winged']);
 const retired=['wooden_handle','shield_frame_small','shield_frame_large','lead_weight','net_mesh'];
 const caravanPhoto='assets/items-v119/caravan.webp';
 const medicalPhotos=new Set(['beeswax','laurel','honey','fig','wine_vinegar','sponge','beeswax_ointment','laurel_ointment','honey_vinegar_syrup','fig_syrup','wood_splint','linen_bandage','vinegar_sponge']);
 function photo(sku){if(medicalPhotos.has(sku))return 'assets/infirmary-v289/'+sku.replaceAll('_','-')+'.webp';const exact=visuals?.photo(sku);if(exact)return exact;if(['shield-dura','shield-parma','shield-celtic','shield-azure','shield-viridis','shield-aquila'].includes(sku))return 'assets/items-v198/'+sku+'.webp';if(['manica-segmented','manica-lion','manica-leather','trident-gladiator'].includes(sku))return 'assets/items-v197/'+sku+'.webp';if(['helmet-gold','helmet-silver','helmet-winged','helmet-roman'].includes(sku))return 'assets/items-v194/'+sku+'.webp';if(sku==='halberd')return 'assets/items-v193/halberd.webp';if(sku==='helmet-viking'||sku==='helmet-steel')return 'assets/items-v189/'+sku+'.webp';if(sku==='helmet-sylvain')return 'assets/items-v169/helmet-sylvain.webp';if(sku==='mace')return 'assets/caravan-v124/mace.webp';if(revised.has(sku))return 'assets/items-v119/'+sku+'.webp';return existing.has(sku)?'assets/resource-icons-v95/'+sku+'.webp':known.has(sku)?'assets/items-v118/'+sku+'.webp':null;}
 function skuForItem(item){
  const visual=visuals?.entry(item);if(visual)return visual.sku;
  if(visuals&&item?.kind&&item?.model&&['weapon','shield','helmet','chest','gloves','legs'].includes(item.kind))return null;
  if(known.has(item?.sku))return item.sku;
  const k=item?.kind,m=item?.model;
  if(k==='weapon')return equipment.find(x=>x[2]===k&&x[3]===m)?.[0]||null;
  if(k==='shield')return equipment.find(x=>x[2]===k&&x[3]===m)?.[0]||(m==='large'?'shield-large':'shield-medium');
  if(k==='helmet'){const exact=equipment.find(x=>x[2]===k&&x[3]===m);if(exact)return exact[0];}
  if(k==='helmet')return ['roman','roman_helmet'].includes(m)?'helmet-roman':['silver','knights','knights_helm'].includes(m)?'helmet-silver':['winged','winged_helmet_gameready'].includes(m)?'helmet-winged':'helmet-gold';
  if(k==='chest')return equipment.find(x=>x[2]===k&&x[3]===m)?.[0]||'chest';
  if(k==='gloves'){const exact=equipment.find(x=>x[2]===k&&x[3]===m);if(exact)return exact[0];}
  if(k==='gloves')return m==='manica'?'manica':m==='shoulder_armor'?'shoulder-armor':'gloves';
  if(k==='legs')return 'legs';
  return null;
 }
 function nameForItem(item){const sku=skuForItem(item);return recipes.find(r=>r.sku===sku)?.name||resources.find(r=>r.sku===sku)?.name||null;}
 function artwork(item){
  const exact=visuals?.artwork(item);if(exact)return exact;
  const sku=skuForItem(item),src=photo(sku);if(!src)return null;
  const name=recipes.find(r=>r.sku===sku)?.name||resources.find(r=>r.sku===sku)?.name||'Ekipman';
  return '<svg class="equipment-icon item-photo-v118" style="display:block;width:100%;height:100%;overflow:hidden" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+name+'"><image href="'+src+'" x="4" y="4" width="88" height="88" preserveAspectRatio="xMidYMid meet"/></svg>';
 }
 const api={version:119,retired,caravanPhoto,raw,processed,equipment,supplies,resources,recipes,photo,skuForItem,nameForItem,artwork};
 root.LudusProduction=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
