/* Story chapter briefing and equipment screen; owns no battle or account state. */
(function(root){
 'use strict';
 const labels={weapon:'Silah',shield:'Kalkan / sol el',helmet:'Miğfer',chest:'Göğüs zırhı',gloves:'Kol koruma',legs:'Bacak koruma'};
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node;};
 function create(options){
  const $=id=>document.getElementById(id),setup=$('setupPage'),grid=setup.querySelector('.setup'),preview=setup.querySelector('.preview');
  const route=new URLSearchParams(location.search),routeChapter=Number(route.get('story')),explicitChapter=route.has('story')&&Number.isInteger(routeChapter)&&routeChapter>=1&&routeChapter<=200;
  let chapterId=explicitChapter?routeChapter:1,page=0,state=null,inspected=null,resumedOwner=null,userSelectedChapter=false;
  const header=el('section','story-header-v303');header.id='storyChapterHeader';
  header.innerHTML='<div class="story-chapter-nav"><button id="storyChapterPrevious" type="button" aria-label="Önceki bölüm">‹</button><div><span id="storyAct"></span><h1 id="storyChapterTitle"></h1></div><button id="storyChapterNext" type="button" aria-label="Sonraki bölüm">›</button></div><button id="storyChapterPicker" type="button"><span>BÖLÜMLER</span><strong id="storyProgress"></strong></button>';
  setup.prepend(header);
  const brief=el('section','story-brief-v303');brief.id='storyEncounter';brief.setAttribute('aria-label','Bölüm senaryosu ve savaş kadroları');
  brief.innerHTML='<div class="story-brief-heading"><h2>SAVAŞ PLANI</h2><b id="storyTeamCount"></b></div><p id="storyBriefing"></p><p id="storyObjective"></p><div id="storyTeams"></div><p id="storyHint"></p><section id="storyUnitDetails" hidden><button id="storyUnitBack" type="button">‹ Savaş planı</button><h3 id="storyUnitName"></h3><p id="storyUnitAbility"></p><div id="storyUnitItems"></div></section>';
  grid.append(brief);
  const fighter=el('div','story-fighter-v303');fighter.innerHTML='<label for="storyGladiatorSelect">GLADYATÖRÜN</label><select id="storyGladiatorSelect" aria-label="Story gladyatörü"></select><span id="storyFighterStats"></span>';preview.append(fighter);
  const dialog=el('dialog','story-dialog-v303');dialog.id='storyChapterDialog';dialog.setAttribute('aria-label','200 bölümlük sezon');
  dialog.innerHTML='<header><div><span>COLOSSEUM & MAGNUS</span><h2>200 Bölümlük Sezon</h2></div><button id="storyChapterClose" type="button" aria-label="Bölümleri kapat">×</button></header><div class="story-chapter-controls"><button id="storyPagePrevious" type="button" aria-label="Önceki yirmi bölüm">‹</button><select id="storyChapterPageSelect" aria-label="Bölüm aralığı"></select><button id="storyPageNext" type="button" aria-label="Sonraki yirmi bölüm">›</button></div><div id="storyChapterGrid"></div><footer><span>✓ Tamamlandı</span><span>◆ Açık</span><span>◇ Kilitli · Önceki bölümü tamamla</span></footer>';
  document.body.append(dialog);
  for(let i=0;i<10;i++){const opt=el('option','',(i*20+1)+' – '+((i+1)*20));opt.value=String(i);$('storyChapterPageSelect').append(opt);}
  const progress=()=>root.StoryCampaignV303.readProgress(localStorage,state?.ownerId||'');
  const chapter=()=>root.StorySeasonV303.get(chapterId);
  function select(id){if(!root.StorySeasonV303.get(id))return;chapterId=id;userSelectedChapter=true;inspected=null;dialog.close();options.onChapter?.(id);if(state)update(state);}
  function paintPicker(){
   const p=progress();$('storyChapterGrid').replaceChildren();$('storyChapterPageSelect').value=String(page);$('storyPagePrevious').disabled=page===0;$('storyPageNext').disabled=page===9;
   for(const c of root.StorySeasonV303.chapters.slice(page*20,page*20+20)){
    const done=p.completed.includes(c.id),open=c.id<=p.unlocked,b=el('button','story-chapter'+(c.id===chapterId?' selected':'')+(done?' completed':open?' open':' locked'));
    b.type='button';b.dataset.storyChapter=String(c.id);b.setAttribute('aria-pressed',String(c.id===chapterId));b.setAttribute('aria-label',c.id+'. bölüm · '+c.title+' · '+(done?'Tamamlandı':open?'Açık':'Kilitli'));
    b.append(el('span','',String(c.id).padStart(3,'0')),el('strong','',c.title),el('small','',(done?'✓ ':open?'◆ ':'◇ ')+(1+c.allies.length)+'v'+c.enemies.length));b.onclick=()=>select(c.id);$('storyChapterGrid').append(b);
   }
  }
  function unitLabel(u){return u.name||({archer:'Okçu',javelin:'Ciritçi'})[u.kind]||u.key;}
  function unitItems(u){
   if(u.kind==='gx')return Object.fromEntries((root.StoryGXV302?.get(u.key,{mode:'story',singlePlayer:true})?.equipment||[]).map(piece=>[({main_hand:'weapon',off_hand:'shield'})[piece.slot]||piece.slot,piece]));
   const slots=root.StorySeasonV303.presets[u.loadout]?.slots||{};return u.kind==='archer'?{...slots,weapon:{model:'bow',kind:'supply'}}:slots;
  }
  function inspect(u){
   inspected=u;brief.dataset.inspect='true';$('storyUnitDetails').hidden=false;$('storyUnitName').textContent=unitLabel(u)+(u.kind==='animal'?'':u.kind==='archer'?' · Zırh +'+(u.upgrade||0):' · +'+(u.kind==='gx'?7:u.upgrade||0));

   const abilities={gx1:'Ağ ile yakalama olasılığı %80.',gx2:'Verdiği gerçek hasarın %50’si kadar can yeniler.',gx3:'Uzun baltası önündeki birden fazla rakibe alan hasarı verir.',gx4:'Her isabette sırayla bir ekipman kırar: kalkan, göğüs, miğfer, kol, bacak.',gx5:'%80 çekiş; çekilen oyuncuya 6 saniye toplu odak. Fırsat bulunca mızrak fırlatır.'};
   $('storyUnitAbility').textContent=abilities[u.key]||({archer:'Menzilli destek · Yayını gererken görüş hattından çık.',javelin:'Menzilli destek · Cirit atışlarına karşı kalkanını hazır tut.',animal:'Nadir karşılaşma · Hayvanın hamlesini ve destekçilerini birlikte takip et.'})[u.kind]||root.StorySeasonV303.presets[u.loadout]?.label||'';
   $('storyUnitItems').replaceChildren();
   if(u.kind==='animal'){$('storyUnitItems').append(el('p','','Hayvanlar ekipman taşımaz.'));return;}
   const slots=unitItems(u);
   for(const [kind,label]of Object.entries(labels)){
    const raw=slots[kind]??slots[({weapon:'main_hand',shield:'off_hand'})[kind]],model=typeof raw==='string'?raw:raw?.model;
    const weaponModels=['gladius','sica','spear','trident','trident_gladiator','mace','heavy_mace','warhammer','halberd','whip','net','scissor'],item={kind:raw?.kind||(model==='bow'?'supply':kind==='shield'&&weaponModels.includes(model)?'weapon':kind),model,enhancement:model==='bow'?0:u.kind==='gx'?7:u.upgrade||0},cell=el('div','story-unit-item'),art=el('span','icon');
    if(model)art.innerHTML=root.LudusIcons?.svg(item)||'';
    cell.append(art,el('small','',label),el('strong','',model?(root.LudusItemVisuals?.nameForItem(item)||model):'Boş'));$('storyUnitItems').append(cell);
   }
  }
  function teams(c){
   const host=$('storyTeams');host.replaceChildren();
   for(const [title,units,ours]of [['BİZ',[{kind:'player',name:state?.selected?.name||'Sen'},...c.allies],true],['RAKİP',c.enemies,false]]){
    const group=el('section',ours?'story-team ours':'story-team enemies');group.append(el('h3','',title+' · '+units.length));
    for(const u of units){const b=el('button','story-unit',u.kind==='player'?'Sen':u.key==='legatus'?'Legatus':unitLabel(u).split(' · ')[0]);b.type='button';b.title=unitLabel(u);if(u.kind==='player'){b.classList.add('player');b.disabled=true;}else{b.append(el('small','',u.kind==='animal'?' NADİR':' +'+(u.kind==='gx'?7:u.upgrade||0)));b.setAttribute('aria-label',unitLabel(u)+' ekipmanlarını incele');b.onclick=()=>inspect(u);}group.append(b);}host.append(group);
   }
  }
  function update(next){
   state=next;const active=next.mode==='story';header.hidden=brief.hidden=fighter.hidden=!active;if(!active){dialog.close();return;}
   const p=progress();if(next.ownerId&&resumedOwner!==next.ownerId){if(!explicitChapter&&!userSelectedChapter)chapterId=p.unlocked;resumedOwner=next.ownerId;}const c=chapter();if(!c)return;
   const act=typeof c.act==='object'?c.act:root.StorySeasonV303.acts?.find(a=>a.id===c.act);$('storyAct').textContent='STORY · '+(act?act.id+'. PERDE · '+act.title:c.act||'ROMA’NIN KUMU');$('storyChapterTitle').textContent=c.id+'. Bölüm · '+c.title;
   $('storyProgress').textContent=p.completed.length+' / 200';$('storyChapterPrevious').disabled=chapterId===1;$('storyChapterNext').disabled=chapterId===200;
   $('storyTeamCount').textContent=(1+c.allies.length)+'v'+c.enemies.length;$('storyBriefing').textContent=c.briefing;$('storyObjective').textContent=c.objective==='Rakip takımın bütün savaşçılarını yen.'?'HEDEF · Tüm rakipleri yen.':c.objective;$('storyHint').textContent=c.hint;
   teams(c);brief.dataset.inspect=inspected?'true':'false';$('storyUnitDetails').hidden=!inspected;if(inspected)inspect(inspected);
   const selectEl=$('storyGladiatorSelect'),ids=next.roster.map(g=>g.id).join('|');if(selectEl.dataset.ids!==ids){selectEl.replaceChildren();for(const g of next.roster){const opt=el('option','',g.name);opt.value=g.id;selectEl.append(opt);}selectEl.dataset.ids=ids;}selectEl.value=next.selected?.id||'';
   $('storyFighterStats').textContent='Sv. '+(next.selected?.level||1)+' · Overall '+(next.selected?.overall??50)+' · Enerji %'+Math.round(root.LudusExercise.energy(next.selected||{}));
   const locked=chapterId>p.unlocked;$('enter').disabled=next.busy||!next.available||locked;$('enter').textContent=locked?'BÖLÜM KİLİTLİ':p.completed.includes(chapterId)?'YENİDEN SAVAŞ':c.id+'. BÖLÜME GİR';
   $('readyNote').textContent=locked?(chapterId-1)+'. bölümü tamamlayarak aç.':'İlerleme bu cihazda saklanır · Ekipmanın korunur.';
  }
  $('storyChapterPrevious').onclick=()=>select(chapterId-1);$('storyChapterNext').onclick=()=>select(chapterId+1);
  $('storyChapterPicker').onclick=()=>{page=Math.floor((chapterId-1)/20);paintPicker();dialog.showModal();};$('storyChapterClose').onclick=()=>dialog.close();
  $('storyPagePrevious').onclick=()=>{page=Math.max(0,page-1);paintPicker();};$('storyPageNext').onclick=()=>{page=Math.min(9,page+1);paintPicker();};$('storyChapterPageSelect').onchange=e=>{page=Number(e.target.value);paintPicker();};
  $('storyUnitBack').onclick=()=>{inspected=null;if(state)update(state);};$('storyGladiatorSelect').onchange=e=>options.onGladiator?.(e.target.value);
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  header.hidden=brief.hidden=fighter.hidden=true;
  return {update,get chapterId(){return chapterId;},select};
 }
 root.StoryPreparationV303=Object.freeze({create});
})(globalThis);
