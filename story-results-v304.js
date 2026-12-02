/* Story results show the player's real encounter counters and only unlock a
 * preparation route after the account-scoped progress has been persisted. */
(function(root){
 'use strict';
 const hero='assets/story-v304/season-magnus.webp';
 const route=id=>'savas.html?story='+id+'&v=revision305';
 function dependencies(options){
  let storage=options?.storage;
  if(!options||!Object.hasOwn(options,'storage'))try{storage=root.localStorage;}catch{}
  return {season:options?.season||root.StorySeasonV303,campaign:options?.campaign||root.StoryCampaignV303,storage};
 }
 function resolveWeekly(combat,ticket,options={}){
  const catalog=options.weeklyCatalog||root.StoryWeeklyV305,chapter=catalog.get(ticket.storyChapter||ticket.stage,ticket.week_id),server=options.state||options.weeklyState;
  if(!chapter||!ticket.storyOwner&&!ticket.owner_id)throw Error('Arena Yolu sonucu bulunamadı.');
  const owner=ticket.storyOwner||ticket.owner_id,raw=options.receipt,receipt=raw&&raw.attempt_id===ticket.id&&raw.week_id===ticket.week_id&&Number(raw.stage)===chapter.id?raw:null;
  const ownState=server?.owner_id===owner?server:null,offset=ownState?.server_time&&ownState?.received_at?Date.parse(ownState.server_time)-ownState.received_at:0;
  const knownNewWeek=!!ownState&&ownState.week_id!==ticket.week_id,weekEnded=!!ownState?.week_end&&Date.now()+offset>=Date.parse(ownState.week_end);
  const changedWeek=knownNewWeek||weekEnded||!!receipt?.finished_at&&catalog.week(receipt.finished_at).id!==ticket.week_id,expired=!!receipt?.expired||changedWeek,cancelled=!!receipt?.cancelled,won=combat.result==='win';
  const saved=!!receipt?.accepted&&!expired&&!cancelled&&receipt.won===won&&(!won||receipt.completed?.includes(chapter.id));
  const next=changedWeek?knownNewWeek?catalog.get(ownState.unlocked||1,ownState.week_id):null:expired?chapter:won?catalog.get(chapter.id+1,ticket.week_id):chapter;
  const city=chapter.city,recognition=expired?ownState?.cities?.find(c=>c.id===city.id)?.recognition:receipt?.recognition_after??ownState?.cities?.find(c=>c.id===city.id)?.recognition;
  return {weekly:true,weekId:ticket.week_id,chapter,next,won,saved,expired,cancelled,changedWeek,final:won&&chapter.id===200&&!expired,owner,receipt,
   pending:!!options.pending,error:options.error||'',durable:options.durable!==false,server:ownState,
   seasonTitle:chapter.theme.title,backHref:route(changedWeek?knownNewWeek?ownState.unlocked||1:1:chapter.id),recognition:Math.max(0,Math.min(100,Number(recognition)||0)),
   recognitionGain:saved?Number(receipt?.recognition_gain)||0:0,denarius:saved?Number(receipt?.denarius)||0:0};
 }
 function resolve(combat,ticket,options){
  if(ticket.week_id)return resolveWeekly(combat,ticket,options);
  const {season,campaign,storage}=dependencies(options),chapter=season.get(ticket.storyChapter);
  if(!chapter||!ticket.storyOwner)throw Error('Story bölüm sonucu bulunamadı.');
  const won=combat.result==='win',next=won?season.get(chapter.id+1):null;
  let saved=false;
  if(won){
   try{campaign.complete(storage,ticket.storyOwner,chapter.id,true);saved=campaign.readProgress(storage,ticket.storyOwner).completed.includes(chapter.id)&&(!next||campaign.canEnter(storage,ticket.storyOwner,next.id));}catch{}
  }
  return {chapter,next,won,saved,final:won&&!next,owner:ticket.storyOwner,seasonTitle:season.title,backHref:route(chapter.id)};
 }
 function continueHref(state,options){
  if(state.weekly){
   if(state.pending||state.cancelled)return null;
   const offset=state.server?.server_time&&state.server?.received_at?Date.parse(state.server.server_time)-state.server.received_at:0;
   if(state.server?.week_end&&Date.now()+offset>=Date.parse(state.server.week_end))return null;
   if(state.expired)return state.receipt&&state.server&&state.next&&state.next.id<=Number(state.server.unlocked||0)?route(state.next.id):null;
   if(!state.saved||!state.next||state.server?.week_id&&state.server.week_id!==state.weekId)return null;
   if(state.won&&state.next.id>Number(state.receipt?.unlocked||0))return null;
   return route(state.next.id);
  }
  const {campaign,storage}=dependencies(options);
  try{
   if(!state.won)return campaign.canEnter(storage,state.owner,state.chapter.id)?state.backHref:null;
   if(!state.saved||!state.next||!campaign.readProgress(storage,state.owner).completed.includes(state.chapter.id)||!campaign.canEnter(storage,state.owner,state.next.id))return null;
   return route(state.next.id);
  }catch{return null;}
 }
 function add(doc,parent,tag,id,className,text){
  const node=doc.createElement(tag);if(id)node.id=id;if(className)node.className=className;if(text!==undefined)node.textContent=text;parent.append(node);return node;
 }
 function mount(doc){
  const result=doc.getElementById('result'),rewards=doc.getElementById('resultRewards');
  if(!doc.getElementById('storyResultImage')){
   rewards.replaceChildren();
   const image=add(doc,rewards,'img','storyResultImage');image.src=hero;image.alt='Magnus: Roma arenasında sezonun gladyatörü';image.decoding='async';
   const caption=add(doc,rewards,'div',null,'story-result-caption');
   add(doc,caption,'span',null,'story-result-eyebrow','STORY · SEZON HİKÂYESİ');
   add(doc,caption,'h2','storyResultSeason');
   add(doc,caption,'p','storyResultChapter');
   const next=add(doc,result.querySelector('.result-standing'),'section',null,'story-result-next');next.setAttribute('aria-labelledby','storyResultNextTitle');
   add(doc,next,'span','storyResultNextId','story-result-eyebrow');
   add(doc,next,'h2','storyResultNextTitle');
   add(doc,next,'p','storyResultNextTeams');
  }
  result.dataset.storyResult='true';doc.body.dataset.storyResult='true';
  doc.defaultView?.dispatchEvent(new doc.defaultView.Event('story-result-change'));
  return result;
 }
 function showWeekly(doc,combat,ticket,options){
  const state=resolveWeekly(combat,ticket,options),result=mount(doc),get=id=>doc.getElementById(id),id=String(state.chapter.id).padStart(3,'0');
  if(!get('storyResultDamage')){
   const summary=result.querySelector('.result-summary h2');summary.replaceChildren();add(doc,summary,'span',null,null,'Bu karşılaşmada sen');
   const spotlight=add(doc,summary,'span',null,'story-result-damage');add(doc,spotlight,'small',null,null,'VERİLEN HASAR');add(doc,spotlight,'strong','storyResultDamage');
   add(doc,get('resultRewards'),'strong','storyResultReward','story-result-reward');
   const reputation=doc.createElement('section');reputation.className='story-result-reputation';reputation.setAttribute('aria-labelledby','storyResultRecognitionTitle');result.querySelector('.result-standing').prepend(reputation);
   const label=add(doc,reputation,'div');add(doc,label,'span','storyResultRecognitionTitle');add(doc,label,'strong','storyResultRecognitionValue');
   const bar=add(doc,reputation,'div','storyResultRecognition');bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');add(doc,bar,'i');
  }
  result.dataset.storyWeekly='true';result.dataset.storySaved=String(state.saved);result.dataset.chapter=String(state.chapter.id);
  get('resultMode').textContent='ARENA YOLU · '+id+' / 200 · '+state.chapter.city.name.toLocaleUpperCase('tr-TR');
  get('resultTitle').textContent=state.cancelled?'KARŞILAŞMA KAPANDI':state.changedWeek?'YENİ HAFTA':state.expired?'SÜRE DOLDU':state.final&&state.saved?'200 / 200 TAMAMLANDI':state.won?'ZAFER':'MAĞLUBİYET';
  get('resultDescription').textContent=state.chapter.title;
  get('resultRankLabel').textContent='KARŞILAŞMA SONUCU';get('resultRank').textContent=state.saved?state.won?'Tamamlandı':'Yeniden dene':state.pending?'Kaydediliyor':'Kayıt bekliyor';
  get('storyResultImage').src=state.chapter.theme.image||hero;get('storyResultImage').alt='Haftalık Arena Yolu gladyatörü';
  result.querySelector('.story-result-caption .story-result-eyebrow').textContent='HAFTANIN HİKÂYESİ';
  get('storyResultSeason').textContent=state.seasonTitle;
  get('storyResultChapter').textContent=state.chapter.city.name+' · '+(state.won?'Şampiyonu yendin':'Mücadele sürüyor');
  get('storyResultDamage').textContent=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:0}).format(Math.max(0,Number(combat.stats?.damage)||0));
  get('storyResultDamage').setAttribute('aria-label','Bu karşılaşmada verilen hasar: '+get('storyResultDamage').textContent);
  get('storyResultReward').textContent=state.denarius?'+'+state.denarius+' denarius':state.pending?'Kaydediliyor…':state.cancelled?'Ödül yok':state.changedWeek?'Hafta yenilendi':state.expired?'Ödül yok':state.saved&&state.won?'Ödül daha önce alındı':state.saved?'Ödül yok':'Kayıt bekliyor';
  get('storyResultReward').dataset.awarded=String(state.denarius>0);
  get('storyResultRecognitionTitle').textContent=state.chapter.city.name+' tanınırlığı';
  get('storyResultRecognitionValue').textContent=state.recognition+' / 100'+(state.recognitionGain?' (+'+state.recognitionGain+')':'');
  const recognition=get('storyResultRecognition');recognition.setAttribute('aria-label',state.chapter.city.name+' tanınırlık');recognition.setAttribute('aria-valuenow',String(state.recognition));recognition.querySelector('i').style.width=state.recognition+'%';
  const next=state.next;
  get('storyResultNextId').textContent=state.cancelled?'KARŞILAŞMA KAPANDI':state.changedWeek&&!next?'YENİ HAFTA':next?(state.changedWeek?'YENİ HAFTA':state.expired?'YENİDEN DENE':state.won?'SIRADAKİ':'YENİDEN DENE')+' · '+String(next.id).padStart(3,'0')+' / 200':'HAFTALIK YOL TAMAMLANDI';
  get('storyResultNextTitle').textContent=state.cancelled||state.changedWeek&&!next?'Hazırlık ekranına dön.':next?next.title:state.saved?'Roma’nın şampiyonunu yendin.':'Son zaferini kaydet.';
  get('storyResultNextTeams').textContent=state.cancelled?'Yeni savaş açıldığı için bu karşılaşma kapatıldı.':state.changedWeek&&!next?'Geri ile güncel haftanın yolunu aç.':next?next.city.name+' · '+(1+next.allies.length)+'v'+next.enemies.length+' · Şampiyon ×'+next.champion.multiplier.toFixed(2).replace('.',','):'Süreni iyileştirmek için tamamladığın karşılaşmalara dönebilirsin.';
  get('rewardStatus').textContent=state.pending?'Karşılaşma, ödül ve tanınırlık hesabına kaydediliyor…':state.error?'Sonuç kaydedilemedi. '+state.error+(state.durable?' Yeniden dene; sonuç bekliyor.':' Bu sayfayı kapatma; kayıt yeniden denenmeli.'):state.cancelled?'Yeni bir savaş başlatıldığı için bu karşılaşma kapandı. Ödül ve ilerleme verilmedi.':state.changedWeek?'Hafta yenilendi. Yeni haftanın yoluna hazırlık ekranından devam edebilirsin.':state.expired?'Bu savaşın kayıt süresi doldu. Ödül ve ilerleme verilmedi; yeniden hazırlanabilirsin.':state.saved&&state.won?state.receipt.first_clear?'İlk zaferin kaydedildi. 5 denarius hesabına eklendi.':'Sonuç kaydedildi. Tekrar galibiyetleri süre rekorunu iyileştirir.':state.saved?'Sonuç kaydedildi. Ekipmanın korunur; yeniden deneyebilirsin.':'Sonuç henüz onaylanmadı. Kaydı yeniden dene.';
  get('rewardRetry').hidden=state.pending||state.saved||state.expired||state.cancelled;get('rewardRetry').textContent='Kaydı yeniden dene';
  get('again').hidden=state.cancelled||state.final&&state.saved;get('again').textContent=state.changedWeek?'Yeni haftaya geç':state.expired?'Yeniden hazırlan':state.won?'Devam':'Tekrar dene';get('again').disabled=!continueHref(state,options);
  get('again').setAttribute('aria-label',next?'Devam: '+next.id+'. karşılaşma hazırlığı':'Sonuç kaydını bekle');
  get('resultMenu').textContent='Geri';get('resultMenu').disabled=state.pending||!state.saved&&!state.expired&&!state.cancelled&&!state.durable;get('resultMenu').setAttribute('aria-label','Geri: Arena Yolu hazırlığı');
  return state;
 }
 function show(doc,combat,ticket,options){
  if(ticket.week_id)return showWeekly(doc,combat,ticket,options);
  const state=resolve(combat,ticket,options),result=mount(doc),get=id=>doc.getElementById(id),id=String(state.chapter.id).padStart(3,'0');
  result.dataset.storySaved=String(state.saved);result.dataset.chapter=String(state.chapter.id);
  get('resultMode').textContent='STORY · BÖLÜM '+id+' / 200';
  get('resultTitle').textContent=state.final&&state.saved?'SEZON TAMAMLANDI':state.won?'ZAFER':'MAĞLUBİYET';
  get('resultDescription').textContent=state.chapter.title;
  result.querySelector('.result-summary h2').textContent='Bu bölümde sen';
  get('resultRankLabel').textContent='BÖLÜM SONUCU';get('resultRank').textContent=state.won?'Tamamlandı':'Yeniden dene';
  get('storyResultSeason').textContent=state.seasonTitle;
  get('storyResultChapter').textContent='Bölüm '+id+' · '+(state.won?'Zafer senin':'Mücadele sürüyor');
  const next=state.won?state.next:state.chapter;
  get('storyResultNextId').textContent=state.cancelled?'KARŞILAŞMA KAPANDI':state.changedWeek&&!next?'YENİ HAFTA':next?(state.won?'SIRADAKİ':'YENİDEN DENE')+' · BÖLÜM '+String(next.id).padStart(3,'0'):'SEZON FİNALİ · 200 / 200';
  get('storyResultNextTitle').textContent=next?next.title:state.saved?'Magnus’un hikâyesini tamamladın.':'Son zaferini kaydet.';
  const teams=get('storyResultNextTeams');
  teams.textContent=next?'Takımın: '+(1+next.allies.length)+' · Rakip: '+next.enemies.length+' · '+(next.allies.some(unit=>unit.kind==='gx')?'GX takımında':'Savaş öncesi hazırlık'):'Tamamladığın bölümlere Geri ile dönebilirsin.';
  teams.title=next?'Takımın: Sen'+(next.allies.length?', '+next.allies.map(unit=>unit.name||unit.key).join(', '):'')+' · Rakipler: '+next.enemies.map(unit=>unit.name||unit.key).join(', '):'';
  get('rewardStatus').textContent=!state.won?'Ekipmanın korunur. Aynı bölüme yeniden hazırlanabilirsin.':!state.saved?'İlerlemen kaydedilemedi. Devam etmeden önce kaydı yeniden dene.':state.final?'200 bölüm tamamlandı. İlerlemen bu cihazda kaydedildi.':'Bölüm tamamlandı. İlerlemen bu cihazda kaydedildi.';
  get('rewardRetry').hidden=!state.won||state.saved;
  get('again').hidden=state.final;get('again').textContent=state.won?'Devam':'Tekrar dene';get('again').disabled=!continueHref(state,options);
  get('again').setAttribute('aria-label',state.won&&state.next?'Devam: Bölüm '+state.next.id+' hazırlığı':'Bu bölümü yeniden dene');
  get('resultMenu').textContent='Geri';get('resultMenu').disabled=false;get('resultMenu').setAttribute('aria-label','Geri: Story bölümleri ve hazırlık');
  return state;
 }
 root.StoryResultsV304={hero,route,resolve,resolveWeekly,continueHref,show};
 if(typeof module!=='undefined')module.exports=root.StoryResultsV304;
})(typeof window!=='undefined'?window:globalThis);
