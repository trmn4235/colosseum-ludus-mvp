/* Player-authored rehearsal. All gear is local; no battle record or inventory token is used. */
(function(root){
 'use strict';
 const mode='sandbox',editHref='training.html?v=revision319';
 const clone=value=>JSON.parse(JSON.stringify(value));
 function setup(combat,ticket,loadout){
  const roster=ticket?.trainingSandbox===true&&ticket.roster;
  if(!Array.isArray(roster)||roster.length<2||roster.length>20||combat.fighters.length<roster.length)throw Error('Antrenman kadrosu 2–20 savaşçı içermeli.');
  const teams=[...new Set(roster.map(row=>row.team))];
  if(roster[0].team!==0||teams.length<2||teams.some(team=>!Number.isInteger(team)||team<0||team>19))throw Error('Antrenman için oyuncunun takımı ve en az bir rakip takım gerekli.');
  if(!loadout?.refresh||!loadout?.combatSlot)throw Error('Antrenman ekipmanı hazır değil.');
  const local=clone(roster);
  for(const row of local){
   if(!Object.hasOwn(root.ArenaClasses,row.gladiator?.class)||!Array.isArray(row.items))throw Error('Antrenman savaşçısı geçersiz.');
   for(const item of row.items)root.LudusItemSystem.validateItem(item);
  }
  combat.fighters=combat.fighters.slice(0,local.length);
  combat.trainingSandbox=true;combat.allowDrops=true;
  for(let index=0;index<local.length;index++){
   const row=local[index],fighter=combat.fighters[index];
   fighter.type=row.gladiator.class;fighter.gearBase=row.gladiator;
   fighter.equipment=Object.fromEntries(row.items.map(item=>[loadout.combatSlot(item.equipped_slot,item),{item,token:null}]));
   loadout.refresh(fighter,true);
   const teamIndex=teams.indexOf(row.team),members=local.filter(member=>member.team===row.team),memberIndex=local.slice(0,index).filter(member=>member.team===row.team).length;
   const angle=teamIndex*Math.PI*2/teams.length,columns=Math.min(5,members.length),column=memberIndex%columns-(columns-1)/2;
   const radius=10+Math.floor(memberIndex/columns)*1.8,side=column*1.8;
   Object.assign(fighter,{id:index,name:String(row.gladiator.name||row.name||'Gladyatör'),team:row.team,
    x:Math.sin(angle)*radius+Math.cos(angle)*side,z:Math.cos(angle)*radius-Math.sin(angle)*side,
    angle:angle+Math.PI,cooldown:.6+index*.025,spareSword:false});
   combat.bound(fighter,15.7);
  }
  return combat;
 }
 async function preload(T,combat){
  const catalog=root.LudusEquipmentCatalog;
  const models=new Set(combat.fighters.flatMap(f=>Object.values(f.equipment||{}).map(entry=>entry.item?.model)).filter(model=>catalog?.entry(model)));
  await Promise.all([...models].map(model=>catalog.load(T,model)));
 }
 function summary(combat){return new Set(combat.fighters.map(f=>f.team)).size+' takım · '+combat.fighters.length+' savaşçı';}
 function score(combat){
  const teams=[...new Set(combat.fighters.map(f=>f.team))],living=teams.filter(team=>combat.alive(team)>0);
  if(teams.length>5)return 'ANTRENMAN · BİZ '+combat.alive(0)+' · '+living.length+' / '+teams.length+' TAKIM AYAKTA';
  return teams.map(team=>(team===0?'BİZ':'TAKIM '+(team+1))+' '+combat.alive(team)).join(' · ');
 }
 function result(doc,combat){
  const get=id=>doc.getElementById(id);
  get('resultMode').textContent='ANTRENMAN';get('resultDescription').textContent=summary(combat);
  get('resultRankLabel').textContent='ANTRENMAN SONUCU';get('resultRank').textContent=combat.result==='win'?'Takım zaferi':'Takım mağlubiyeti';
  get('resultRewards').replaceChildren();get('resultRewards').closest('article').querySelector('h2').textContent='Test ortamı';
  get('rewardStatus').textContent='Bu deneme ödül, sıralama, yorgunluk veya kalıcı eşya değişikliği oluşturmaz.';
  get('rewardRetry').hidden=true;get('again').textContent='Aynı düzenle tekrar';get('again').disabled=false;
  get('resultMenu').textContent='Düzeni değiştir';get('resultMenu').disabled=false;
 }
 const api=Object.freeze({mode,editHref,setup,preload,summary,score,result});root.TrainingCombatV319=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
