/* Menu presentation only: weekly progress remains owned by the authenticated server. */
(function(root){
 'use strict';
 function current(weekly,ownerId,now=Date.now()){
  if(!ownerId||weekly?.owner_id!==ownerId||!/^\d{4}-\d{2}-\d{2}$/.test(weekly.week_id||'')||
   !Number.isInteger(weekly.unlocked)||weekly.unlocked<1||weekly.unlocked>200||!Array.isArray(weekly.completed)||
   weekly.completed.some(id=>!Number.isInteger(id)||id<1||id>200))return false;
  const server=Date.parse(weekly.server_time),received=Number(weekly.received_at),end=Date.parse(weekly.week_end),start=Date.parse(weekly.week_start);
  const time=Number.isFinite(server)&&Number.isFinite(received)&&received>0?server+now-received:now;
  return Number.isFinite(end)&&time<end&&(!Number.isFinite(start)||time>=start);
 }
 function model({weekly,ownerId,weeklyLoading=false,weeklyError='',now=Date.now()}={}){
  const ready=current(weekly,ownerId,now)&&!weeklyError;
  if(ready){
   const count=new Set(weekly.completed).size;
   return {ready:true,title:'BÖLÜM '+weekly.unlocked,progress:'HAFTALIK YOL · '+count+' / 200',percent:count/2,
    action:count===200?'BÖLÜMLERİ AÇ':'BÖLÜME GİR',state:weeklyLoading?'loading':'ready'};
  }
  return {ready:false,title:'ARENA YOLU',progress:weeklyLoading?'Haftalık ilerleme yükleniyor…':weeklyError?'İlerleme alınamadı · Yeniden dene':'Haftalık yol · 200 bölüm',percent:0,
   action:'BÖLÜME GİR',state:weeklyLoading?'loading':'unavailable'};
 }
 const api=Object.freeze({current,model});root.ArenaEntryProgressV307=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
