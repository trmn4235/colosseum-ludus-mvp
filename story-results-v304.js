/* Story results show the player's real encounter counters and only unlock a
 * preparation route after the account-scoped progress has been persisted. */
(function(root){
 'use strict';
 const hero='assets/story-v304/season-magnus.webp';
 const route=id=>'savas.html?story='+id+'&v=revision304';
 function dependencies(options){
  let storage=options?.storage;
  if(!options||!Object.hasOwn(options,'storage'))try{storage=root.localStorage;}catch{}
  return {season:options?.season||root.StorySeasonV303,campaign:options?.campaign||root.StoryCampaignV303,storage};
 }
 function resolve(combat,ticket,options){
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
 function show(doc,combat,ticket,options){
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
  get('storyResultNextId').textContent=next?(state.won?'SIRADAKİ':'YENİDEN DENE')+' · BÖLÜM '+String(next.id).padStart(3,'0'):'SEZON FİNALİ · 200 / 200';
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
 root.StoryResultsV304={hero,route,resolve,continueHref,show};
 if(typeof module!=='undefined')module.exports=root.StoryResultsV304;
})(typeof window!=='undefined'?window:globalThis);
