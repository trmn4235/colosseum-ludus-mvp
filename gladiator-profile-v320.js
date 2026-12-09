/* Per-owned-gladiator profile persistence. Cosmetics never write combat values. */
(function(root){
 'use strict';
 function mergeRecord(current,incoming){
  const merged={...current,...incoming};
  if((Number(incoming.appearance_revision)||0)<(Number(current.appearance_revision)||0)){
   merged.name=current.name;merged.appearance=current.appearance;merged.appearance_revision=current.appearance_revision;
  }
  return merged;
 }
 function create(options){
  const current=id=>(options.roster()||[]).find(g=>(g.record||g).id===id);
  async function save(payload){
   const owner=options.user(),g=current(payload.id),record=g&&(g.record||g);
   if(!owner||!record||record.owner_id!==owner)throw Error('Bu gladyatörü düzenleme yetkin yok.');
   if(!Number.isSafeInteger(payload.expectedRevision)||payload.expectedRevision<0)throw Error('Görünüm kaydı güncel değil. Ekranı yeniden aç.');
   const {data,error}=await options.client.rpc('ludus_save_gladiator_appearance_v320',{
    p_gladiator:record.id,p_name:payload.name,p_appearance:root.GladiatorAppearance.normalize(payload.appearance),p_expected_revision:payload.expectedRevision
   });
   if(error)throw Error(error.message||'Gladyatör görünümü kaydedilemedi.');
   if(options.user()!==owner)throw Error('Hesap değişti. Yeni hesabın gladyatörlerini yeniden aç.');
   if(!data?.gladiator||data.gladiator.id!==record.id||data.gladiator.owner_id!==owner||!Number.isSafeInteger(data.revision))throw Error('Kaydedilen gladyatör doğrulanamadı. Ekranı yeniden aç.');
   return data;
  }
  function apply(result){
   const row=result?.gladiator,g=row&&current(row.id);
   if(!g||row.owner_id!==options.user())return false;
   const before=g.record||g;
   if((row.appearance_revision||0)<(before.appearance_revision||0))return false;
   // A save response can arrive after a fresher training/session refresh. Only
   // the fields owned by this edit are canonical here; keep current gameplay.
   g.record={...before,name:row.name,appearance:row.appearance,appearance_revision:row.appearance_revision};g.name=row.name;
   const appearance=root.GladiatorAppearance.normalize(row.appearance);
   if(g.state){g.state.name=row.name;g.state.appearance=appearance;g.state.appearanceRevision=row.appearance_revision||0;g.state.gladiatorId=row.id;}
   if(g.label)g.label.textContent=row.name+' '+(options.formatOverall?.(g.record.overall??50)??String(g.record.overall??50));
   options.changed?.(g,result);
   return true;
  }
  return {save,apply};
 }
 root.GladiatorProfileV320={create,mergeRecord};
 if(typeof module!=='undefined')module.exports=root.GladiatorProfileV320;
})(typeof window!=='undefined'?window:globalThis);
