/* Weekly Arena Yolu account state. A local outbox retains results until the
 * authenticated server receipt; it never grants progress, money or reputation. */
(function(root){
 'use strict';
 const prefix='colosseum:story-outbox:v305:',uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
 const copy=value=>JSON.parse(JSON.stringify(value));
 const canEnter=(state,id)=>!!state?.owner_id&&Number.isInteger(Number(id))&&Number(id)>=1&&Number(id)<=200&&Number(id)<=Number(state.unlocked);
 const arenaHref=ticket=>'arena.html?story='+ticket.storyChapter+'&attempt='+encodeURIComponent(ticket.id)+'&v=revision305';
 function stats(value={}){
  const result={duration:Math.max(0,Number(value.duration??value.seconds)||0),alive:value.alive!==false};
  for(const key of ['damage','damageTaken','hits','kills','blocks','dodges','parries'])result[key]=Math.max(0,Number(value[key])||0);
  if(Object.values(result).some(n=>typeof n==='number'&&!Number.isFinite(n)))throw Error('Savaş istatistikleri geçersiz.');
  return result;
 }
 function create(client,options={}){
  let storage=options.storage,state=null,owner=null;
  if(!Object.hasOwn(options,'storage'))try{storage=root.localStorage;}catch{}
  const memory=new Map(),running=new Map(),timeout=options.timeout??12000;
  const key=r=>prefix+encodeURIComponent(r.owner)+':'+r.payload.p_attempt;
  const valid=r=>typeof r?.owner==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.weekId||'')&&Number.isInteger(r.stage)&&r.stage>=1&&r.stage<=200&&
   uuid.test(r.payload?.p_attempt||'')&&typeof r.payload.p_won==='boolean'&&r.payload.p_stats&&typeof r.payload.p_stats==='object'&&!Array.isArray(r.payload.p_stats);
  async function authenticated(expected){
   const result=await client.auth.getUser(),user=result?.data?.user;
   if(result?.error||!user?.id||user.is_anonymous)throw Error('Arena Yolu için hesabına giriş yap.');
   if(expected&&expected!==user.id)throw Error('Bu sonuç için doğru hesaba giriş yapmalısın.');
   if(owner!==user.id){owner=user.id;state=null;}
   return user.id;
  }
  async function rpc(name,payload={},expected){
   const current=await authenticated(expected);let timer;
   try{
    const result=await Promise.race([Promise.resolve().then(()=>client.rpc(name,payload)),new Promise((_,reject)=>{
     timer=setTimeout(()=>reject(Error('Sunucu yanıtı gecikti. Savaş sonucu korunuyor; yeniden dene.')),timeout);
    })]);
    if(result?.error){const error=Error(result.error.message||'Arena Yolu kaydı alınamadı.');if(result.error.code)error.code=result.error.code;throw error;}
    await authenticated(current);
    if(result?.data==null)throw Error('Arena Yolu sunucu kaydı alınamadı. Yeniden dene.');
    return {data:result.data,owner:current};
   }finally{clearTimeout(timer);}
  }
  function read(expected=owner){
   if(!expected)return [];
   const entries=new Map();
   try{
    for(let i=0;i<(storage?.length||0);i++){
     const k=storage.key(i);if(!k?.startsWith(prefix+encodeURIComponent(expected)+':'))continue;
     try{const value=JSON.parse(storage.getItem(k));if(valid(value)&&value.owner===expected&&key(value)===k)entries.set(k,{...value,durable:true});}catch{}
    }
   }catch{}
   for(const [k,value]of memory)if(value.owner===expected)entries.set(k,value);
   return [...entries.values()];
  }
  function stage(ticket,won,value){
   if(!ticket?.owner_id||!uuid.test(ticket.id||'')||!ticket.week_id)throw Error('Haftalık savaş kaydı hazır değil.');
   const existing=read(ticket.owner_id).find(r=>r.payload.p_attempt===ticket.id);if(existing)return existing;
   const record=copy({owner:ticket.owner_id,weekId:ticket.week_id,stage:ticket.storyChapter,
    payload:{p_attempt:ticket.id,p_won:!!won,p_stats:stats(value)}});
   record.durable=false;memory.set(key(record),record);
   try{storage.setItem(key(record),JSON.stringify(record));record.durable=storage.getItem(key(record))!==null;}catch{}
   return record;
  }
  function acknowledge(record){
   memory.delete(key(record));try{storage?.removeItem(key(record));}catch{}
  }
  async function load(){
   const response=await rpc('ludus_story_state_v305');
   if(response.data.owner_id!==response.owner||!/^\d{4}-\d{2}-\d{2}$/.test(response.data.week_id||''))throw Error('Haftalık hesap kaydı eşleşmedi.');
   state={...copy(response.data),received_at:Date.now()};return state;
  }
  function applyReceipt(receipt){
   if(!state||state.week_id!==receipt.week_id)return;
   state={...state,completed:copy(receipt.completed||state.completed),highest_completed:receipt.highest_completed??state.highest_completed,
    unlocked:receipt.unlocked??state.unlocked,gold:receipt.balance??state.gold,active_attempt:null,
    cities:state.cities?.map(c=>c.id===receipt.city_id&&Number.isFinite(receipt.recognition_after)?{...c,recognition:receipt.recognition_after}:c)};
  }
  function send(record){
   const id=key(record);if(running.has(id))return running.get(id);
   const promise=(async()=>{
    const {data}=await rpc('ludus_story_finish_v305',record.payload,record.owner);
    if(data.attempt_id!==record.payload.p_attempt||data.week_id!==record.weekId||Number(data.stage)!==Number(record.stage)||typeof data.accepted!=='boolean')throw Error('Savaş sonucu sunucu kaydıyla eşleşmedi.');
    acknowledge(record);applyReceipt(data);return data;
   })().finally(()=>running.delete(id));
   running.set(id,promise);return promise;
  }
  async function flush(expected){
   const current=await authenticated(expected);
   for(const record of read(current))await send(record);
   return load();
  }
  async function start({stage:stageId,gladiator,slots,requestId}={}){
   if(!uuid.test(gladiator||'')||!Number.isInteger(Number(stageId))||stageId<1||stageId>200)throw Error('Gladyatör ve karşılaşma seçimi geçersiz.');
   const {data,owner:current}=await rpc('ludus_story_start_v305',{
    p_gladiator:gladiator,p_stage:Number(stageId),p_slots:slots||{},p_request:requestId||root.crypto.randomUUID()
   });
   validateTicket(data,current,Number(stageId));
   if(state?.week_id===data.week_id)state={...state,active_attempt:data.id};
   return data;
  }
  function validateTicket(ticket,current,stageId){
   if(!uuid.test(ticket?.id||'')||ticket.owner_id!==current||ticket.storyOwner!==current||
     !Number.isInteger(ticket.storyChapter)||ticket.storyChapter<1||ticket.storyChapter>200||
     stageId!==undefined&&ticket.storyChapter!==stageId||!/^\d{4}-\d{2}-\d{2}$/.test(ticket.week_id||'')||
     !ticket.snapshot?.gladiator?.class||!Array.isArray(ticket.snapshot.items))throw Error('Haftalık savaş kaydı eşleşmedi.');
  }
  async function attempt(id){
   if(!uuid.test(id||''))throw Error('Savaş hazırlığından karşılaşmanı seç.');
   const {data,owner:current}=await rpc('ludus_story_attempt_v305',{p_attempt:id});
   validateTicket(data,current);if(data.id!==id)throw Error('Savaş kaydı eşleşmedi.');return data;
  }
  const finish=(ticket,won,value)=>send(stage(ticket,won,value));
  const leaderboard=async()=>{const {data}=await rpc('ludus_story_leaderboard_v305');return data;};
  return Object.freeze({load,start,attempt,stage,finish,flush,leaderboard,read,get state(){return state;},get owner(){return owner;}});
 }
 const api=Object.freeze({version:305,create,canEnter,arenaHref,stats,prefix});
 root.StoryWeeklyClientV305=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
