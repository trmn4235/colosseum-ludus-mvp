/* Weekly Arena Yolu briefing. Server state owns progress, rewards and recognition. */
(function(root){
 'use strict';
 const labels={weapon:'Silah',shield:'Kalkan / sol el',helmet:'Miğfer',chest:'Göğüs zırhı',gloves:'Kol koruma',legs:'Bacak koruma'};
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node;};
 function create(options){
  const $=id=>document.getElementById(id),setup=$('setupPage'),grid=setup.querySelector('.setup'),preview=setup.querySelector('.preview');
  const route=new URLSearchParams(location.search),routeChapter=Number(route.get('story')),explicitChapter=route.has('story')&&Number.isInteger(routeChapter)&&routeChapter>=1&&routeChapter<=200;
  let chapterId=explicitChapter?routeChapter:1,page=0,state=null,inspected=null,resumedOwner=null,resumedWeek=null,userSelectedChapter=false,teamPage=0,lastWeekly=null,clockOffset=0,refreshingWeek=false,leaderboardRequest=0;
  const header=el('section','story-header-v303');header.id='storyChapterHeader';
  header.innerHTML='<div class="story-chapter-nav"><button id="storyChapterPrevious" type="button" aria-label="Önceki bölüm">‹</button><div><span id="storyAct"></span><h1 id="storyChapterTitle"></h1></div><button id="storyChapterNext" type="button" aria-label="Sonraki bölüm">›</button></div><button id="storyChapterPicker" type="button"><span>ARENA YOLU</span><strong id="storyProgress"></strong></button><button id="storyWeeklyInfo" type="button" aria-label="Haftalık sıralama"><span>HAFTA</span><strong id="storyWeeklyRank">—</strong></button>';
  setup.prepend(header);
  const brief=el('section','story-brief-v303');brief.id='storyEncounter';brief.setAttribute('aria-label','Bölüm senaryosu ve savaş kadroları');
  brief.innerHTML='<div class="story-brief-heading"><h2><button id="storyPlanOpen" type="button">SAVAŞ PLANI ›</button></h2><b id="storyTeamCount"></b></div><section class="story-city-v305"><span id="storyCityName"></span><span id="storyCityRecognition"></span><div id="storyCityRecognitionBar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div></section><div class="story-champion-v305"><strong id="storyChampionName"></strong><span id="storyChampionPower"></span></div><p id="storyBriefing"></p><p id="storyObjective"></p><div id="storyTeams"></div><button id="storyTeamPage" type="button" hidden></button><p id="storyHint"></p><section id="storyUnitDetails" hidden><button id="storyUnitBack" type="button">‹ Savaş planı</button><h3 id="storyUnitName"></h3><p id="storyUnitAbility"></p><div id="storyUnitItems"></div></section>';
  grid.append(brief);
  const fighter=el('div','story-fighter-v303');fighter.innerHTML='<label for="storyGladiatorSelect">GLADYATÖRÜN</label><select id="storyGladiatorSelect" aria-label="Story gladyatörü"></select><span id="storyFighterStats"></span>';preview.append(fighter);
  const dialog=el('dialog','story-dialog-v303');dialog.id='storyChapterDialog';dialog.setAttribute('aria-label','Haftalık 200 karşılaşmalık Arena Yolu');
  dialog.innerHTML='<header><div><span>COLOSSEUM & MAGNUS</span><h2>Haftalık Arena Yolu</h2></div><button id="storyChapterClose" type="button" aria-label="Bölümleri kapat">×</button></header><div class="story-chapter-controls"><span class="story-picker-caption">200 KARŞILAŞMA</span><button id="storyPagePrevious" type="button" aria-label="Önceki yirmi bölüm">‹</button><select id="storyChapterPageSelect" aria-label="Bölüm aralığı"></select><button id="storyPageNext" type="button" aria-label="Sonraki yirmi bölüm">›</button></div><div id="storyChapterGrid"></div><footer><span>✓ Tamamlandı</span><span>◆ Açık</span><span>◇ Kilitli · Önceki bölümü tamamla</span></footer>';
  document.body.append(dialog);
  const info=el('dialog','story-dialog-v303 story-weekly-dialog-v305');info.id='storyWeeklyDialog';info.setAttribute('aria-label','Haftalık Arena Yolu sıralaması');
  info.innerHTML='<header><div><span>ROMA’YA GİDEN YOL</span><h2>Haftalık sıralama</h2></div><div class="story-week-clock"><span>YENİ HAFTAYA</span><strong id="storyWeekRemaining"></strong></div><button id="storyWeeklyClose" type="button" aria-label="Haftalık sıralamayı kapat">×</button></header><div id="storyRankSummary"><span>İlk <strong>10</strong></span><span>Sıran <strong id="storyOwnRank">—</strong></span><span>Tamamladığın <strong id="storyOwnProgress">0 / 200</strong></span></div><div id="storyRankPanel"><p id="storyRankStatus" role="status"></p><div id="storyRankColumns" aria-hidden="true"><span>Sıra</span><span>Ludus</span><span>Karşılaşma</span><span>Süre</span></div><ol id="storyLeaderboard" aria-label="Haftalık en iyi on Ludus"></ol></div><footer id="storyWeeklyRule">Pazartesi 00.00 · Haftalık ilerleme yenilenir, tanınırlık korunur.</footer>';
  document.body.append(info);
  const plan=el('dialog','story-dialog-v303 story-plan-dialog-v305');plan.id='storyPlanDialog';plan.setAttribute('aria-label','Karşılaşma hikâyesi ve taktikler');plan.innerHTML='<header><div><span>KARŞILAŞMA HİKÂYESİ</span><h2 id="storyPlanTitle"></h2></div><button id="storyPlanClose" type="button" aria-label="Savaş planını kapat">×</button></header><div><p id="storyPlanBriefing"></p><h3>Taktik</h3><p id="storyPlanHint"></p><p id="storyPlanChampion"></p></div><footer>Takım büyüklüğü karşılaşmaya göre değişir. Şampiyonun katsayısı saldırı hasarına uygulanır.</footer>';document.body.append(plan);
  $('storyPlanOpen').onclick=()=>{const c=chapter();if(!c)return;$('storyPlanTitle').textContent=c.id+'. '+c.title;$('storyPlanBriefing').textContent=c.briefing;$('storyPlanHint').textContent=c.hint;$('storyPlanChampion').textContent=c.champion.name+' · '+c.champion.cityName+' şampiyonu · Saldırı '+formatFactor(c.champion.multiplier);plan.showModal();};$('storyPlanClose').onclick=()=>plan.close();plan.addEventListener('click',e=>{if(e.target===plan)plan.close();});
  for(let i=0;i<10;i++){const opt=el('option','',(i*20+1)+' – '+((i+1)*20));opt.value=String(i);$('storyChapterPageSelect').append(opt);}
  const progress=()=>state?.weekly?.owner_id===state?.ownerId?state.weekly:{completed:[],unlocked:0};
  const week=()=>root.StoryWeeklyV305.week(state?.weekly?.week_id);
  const chapter=()=>root.StoryWeeklyV305.get(chapterId,week());
  const formatFactor=value=>'×'+Number(value||1).toFixed(2).replace('.',',');
  const recognition=id=>Math.max(0,Math.min(100,Number(state?.weekly?.cities?.find(city=>city.id===id)?.recognition)||0));
  function expired(){return !!state?.weekly?.week_end&&Date.now()+clockOffset>=Date.parse(state.weekly.week_end);}
  function remaining(){const end=Date.parse(state?.weekly?.week_end||week().endsAt),minutes=Math.max(0,Math.ceil((end-Date.now()-clockOffset)/60000));return minutes>=1440?Math.floor(minutes/1440)+' gün '+Math.floor(minutes%1440/60)+' saat':minutes>=60?Math.floor(minutes/60)+' saat '+minutes%60+' dk':minutes+' dk';}
  async function showInfo(){
   const request=++leaderboardRequest,ownerId=state?.ownerId,weekId=state?.weekly?.week_id;
   $('storyWeekRemaining').textContent=remaining();$('storyOwnRank').textContent='—';$('storyOwnProgress').textContent=(progress().highest_completed||progress().completed.length)+' / 200';
   $('storyRankStatus').hidden=false;$('storyRankStatus').textContent='Sıralama yükleniyor…';$('storyLeaderboard').replaceChildren();
   if(!info.open)info.showModal();
   try{
    const result=await options.onLeaderboard?.();
    if(request!==leaderboardRequest||state?.ownerId!==ownerId||state?.weekly?.week_id!==weekId)return;
    if(!result||result.week_id!==weekId)throw Error('Hafta bilgisi yenilenmeli.');
    const entries=(result.entries||[]).slice(0,10);
    $('storyOwnRank').textContent=result.self?.rank!=null?'#'+result.self.rank:'—';
    $('storyOwnProgress').textContent=(result.self?.highest_completed??progress().highest_completed??progress().completed.length)+' / 200';
    $('storyRankStatus').textContent=result.self?.rank!=null?'İlk 10 · Sıran: '+result.self.rank+' · Tamamladığın: '+result.self.highest_completed+' / 200':entries.length?'Henüz bu hafta sıralamaya girmedin.':'İlk karşılaşmayı tamamla, haftalık sıralamaya gir.';
    $('storyRankStatus').hidden=result.self?.rank!=null;
    for(const row of entries){
     const item=el('li',row.owner_id===ownerId?'self':'');
     const seconds=Math.max(0,Math.floor(Number(row.total_time_ms||0)/1000)),name=el('strong','',row.ludus_name||'Ludus');
     name.title=row.ludus_name||'Ludus';
     item.append(el('b','',String(row.rank)),name,el('span','',row.highest_completed+' / 200'),el('time','',Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')));
     if(row.owner_id===ownerId)item.setAttribute('aria-label','Senin sıran: '+row.rank+' · '+(row.ludus_name||'Ludus')+' · '+row.highest_completed+' karşılaşma');
     $('storyLeaderboard').append(item);
    }
   }catch(error){
    if(request!==leaderboardRequest||state?.ownerId!==ownerId||state?.weekly?.week_id!==weekId)return;
    $('storyRankStatus').hidden=false;$('storyRankStatus').textContent='Sıralama alınamadı. '+error.message;
   }
  }
  function select(id){if(!root.StoryWeeklyV305.get(id,week()))return;chapterId=id;userSelectedChapter=true;inspected=null;teamPage=0;dialog.close();options.onChapter?.(id);if(state)update(state);}
  function paintPicker(){
   const p=progress();$('storyChapterGrid').replaceChildren();$('storyChapterPageSelect').value=String(page);$('storyPagePrevious').disabled=page===0;$('storyPageNext').disabled=page===9;
   for(const c of root.StoryWeeklyV305.chaptersFor(week()).slice(page*20,page*20+20)){
    const done=p.completed.includes(c.id),open=c.id<=p.unlocked,b=el('button','story-chapter'+(c.id===chapterId?' selected':'')+(done?' completed':open?' open':' locked'));
    b.type='button';b.dataset.storyChapter=String(c.id);b.setAttribute('aria-pressed',String(c.id===chapterId));b.setAttribute('aria-label',c.id+'. bölüm · '+c.title+' · '+(done?'Tamamlandı':open?'Açık':'Kilitli'));
    const title=c.title.replace(c.city.name+' · ','').replace(new RegExp('(?: ·)? '+c.id+'$'),'');
    const name=el('strong','story-chapter-name',title),meta=el('small','story-chapter-meta');name.title=c.title;
    meta.append(el('span','',c.city.name),el('span','',(1+c.allies.length)+'v'+c.enemies.length));
    b.append(el('span','story-chapter-number',String(c.id).padStart(3,'0')),el('span','story-chapter-state',done?'✓':open?'◆':'◇'),name,meta);b.onclick=()=>select(c.id);$('storyChapterGrid').append(b);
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
   $('storyUnitAbility').textContent=(u.champion?u.champion.cityName+' şampiyonu · Saldırı '+formatFactor(u.champion.multiplier)+'. ':'')+(abilities[u.key]||({archer:'Menzilli destek · Yayını gererken görüş hattından çık.',javelin:'Menzilli destek · Cirit atışlarına karşı kalkanını hazır tut.',animal:'Nadir karşılaşma · Hayvanın hamlesini ve destekçilerini birlikte takip et.'})[u.kind]||root.StorySeasonV303.presets[u.loadout]?.label||'');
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
   const host=$('storyTeams');host.replaceChildren();const pageSize=4,pages=Math.max(1,Math.ceil(Math.max(1+c.allies.length,c.enemies.length)/pageSize));teamPage=Math.min(teamPage,pages-1);
   for(const [title,units,ours]of [['BİZ',[{kind:'player',name:state?.selected?.name||'Sen'},...c.allies],true],['RAKİP',c.enemies,false]]){
    const group=el('section',ours?'story-team ours':'story-team enemies');group.append(el('h3','',title+' · '+units.length));
    for(const u of units.slice(teamPage*pageSize,teamPage*pageSize+pageSize)){const b=el('button','story-unit'+(u.champion?' champion':''),u.kind==='player'?'Sen':u.key==='legatus'?'Legatus':unitLabel(u).split(' · ')[0]);b.type='button';b.title=unitLabel(u)+(u.champion?' · '+u.champion.cityName+' şampiyonu':'');if(u.kind==='player'){b.classList.add('player');b.disabled=true;}else{b.append(el('small','',u.kind==='animal'?' NADİR':(u.champion?'ŞAMP · +':'+')+(u.kind==='gx'?7:u.upgrade||0)));b.setAttribute('aria-label',unitLabel(u)+' ekipmanlarını incele');b.onclick=()=>inspect(u);}group.append(b);}host.append(group);
   }
   $('storyTeamPage').hidden=pages===1;$('storyTeamPage').textContent='KADRO '+(teamPage+1)+' / '+pages+' ›';$('storyTeamPage').onclick=()=>{teamPage=(teamPage+1)%pages;teams(c);};
  }
  function update(next){
   state=next;const active=next.mode==='story';header.hidden=brief.hidden=fighter.hidden=!active;if(!active){dialog.close();info.close();plan.close();return;}
   if(next.weekly!==lastWeekly){lastWeekly=next.weekly;clockOffset=next.weekly?.server_time?Date.parse(next.weekly.server_time)-(Number(next.weekly.received_at)||Date.now()):0;refreshingWeek=false;}
   const p=progress(),wk=week();if(next.ownerId&&(resumedOwner!==next.ownerId||resumedWeek!==next.weekly?.week_id)){if(resumedOwner&&resumedOwner!==next.ownerId||resumedWeek&&resumedWeek!==next.weekly?.week_id||!explicitChapter&&!userSelectedChapter)chapterId=p.unlocked||1;resumedOwner=next.ownerId;resumedWeek=next.weekly?.week_id;inspected=null;teamPage=0;}const c=chapter();if(!c)return;
   $('storyAct').textContent='ARENA YOLU · '+wk.theme.title+' · '+c.city.name;$('storyChapterTitle').textContent=c.id+'. Karşılaşma · '+c.title;
   $('storyWeeklyRank').textContent=next.weeklyError?'↻':p.rank?'#'+p.rank:'—';$('storyWeeklyInfo').title='Haftalık sıralama · Yenilenme: '+remaining();
   const known=recognition(c.city.id);$('storyCityName').textContent=c.city.name+' tanınırlığı';$('storyCityRecognition').textContent=known+' / 100';const bar=$('storyCityRecognitionBar');bar.setAttribute('aria-label',c.city.name+' tanınırlık');bar.setAttribute('aria-valuenow',String(known));bar.querySelector('i').style.width=known+'%';
   $('storyChampionName').textContent=c.champion.cityName+' ŞAMPİYONU';$('storyChampionName').title=c.champion.name;$('storyChampionPower').textContent='Saldırı '+formatFactor(c.champion.multiplier);$('storyChampionPower').title='Şampiyonun verdiği hasar ×'+c.champion.multiplier+'. Ekipman geliştirmesinden ayrı uygulanır.';
   $('storyProgress').textContent=p.completed.length+' / 200';$('storyChapterPrevious').disabled=chapterId===1;$('storyChapterNext').disabled=chapterId===200;
   $('storyTeamCount').textContent=(1+c.allies.length)+'v'+c.enemies.length;$('storyBriefing').textContent=c.briefing;$('storyBriefing').title=c.briefing;$('storyObjective').textContent=c.objective==='Rakip takımın bütün savaşçılarını yen.'?'HEDEF · Tüm rakipleri yen.':c.objective;$('storyHint').textContent='İlk zafer: 5 denarius · Tanınırlık +2';$('storyHint').title=c.hint;
   teams(c);brief.dataset.inspect=inspected?'true':'false';$('storyUnitDetails').hidden=!inspected;if(inspected)inspect(inspected);
   const selectEl=$('storyGladiatorSelect'),ids=next.roster.map(g=>g.id).join('|');if(selectEl.dataset.ids!==ids){selectEl.replaceChildren();for(const g of next.roster){const opt=el('option','',g.name);opt.value=g.id;selectEl.append(opt);}selectEl.dataset.ids=ids;}selectEl.value=next.selected?.id||'';
   $('storyFighterStats').textContent='Sv. '+(next.selected?.level||1)+' · Overall '+(next.selected?.overall??50)+' · Enerji %'+Math.round(root.LudusExercise.energy(next.selected||{}));
   const locked=chapterId>p.unlocked,stale=expired(),ready=!!next.weekly&&!next.weeklyLoading&&!next.weeklyError&&!stale;$('enter').disabled=next.busy||!next.available||locked||!ready;$('enter').textContent=next.weeklyLoading?'HAFTA YÜKLENİYOR':!ready?'HAFTAYI YENİLE':locked?'KİLİTLİ':p.completed.includes(chapterId)?'SÜRENİ İYİLEŞTİR':'SAVAŞA GİR';
   $('readyNote').textContent=next.weeklyError?'Hafta bilgisi alınamadı. Üstteki ↻ ile yenile.':stale?'Yeni hafta başladı. İlerleme yenileniyor…':next.weeklyLoading?'Haftalık ilerlemen yükleniyor…':locked?(chapterId-1)+'. karşılaşmayı tamamlayarak aç.':'Yenilenme: '+remaining()+' · Ekipmanın ve tanınırlığın korunur.';
  }
  $('storyChapterPrevious').onclick=()=>select(chapterId-1);$('storyChapterNext').onclick=()=>select(chapterId+1);
  $('storyChapterPicker').onclick=()=>{page=Math.floor((chapterId-1)/20);paintPicker();dialog.showModal();};$('storyChapterClose').onclick=()=>dialog.close();
  $('storyPagePrevious').onclick=()=>{page=Math.max(0,page-1);paintPicker();};$('storyPageNext').onclick=()=>{page=Math.min(9,page+1);paintPicker();};$('storyChapterPageSelect').onchange=e=>{page=Number(e.target.value);paintPicker();};
  $('storyUnitBack').onclick=()=>{inspected=null;if(state)update(state);};$('storyGladiatorSelect').onchange=e=>options.onGladiator?.(e.target.value);
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  $('storyWeeklyInfo').onclick=()=>state?.weeklyError||!state?.weekly?options.onRefresh?.():showInfo();$('storyWeeklyClose').onclick=()=>info.close();info.addEventListener('click',e=>{if(e.target===info)info.close();});info.addEventListener('close',()=>{leaderboardRequest++;});
  const clockTimer=setInterval(()=>{if(state?.mode!=='story')return;if(expired()&&!refreshingWeek){refreshingWeek=true;options.onWeekExpired?.();}if(state)update(state);if(info.open)$('storyWeekRemaining').textContent=remaining();},30000);root.addEventListener?.('pagehide',()=>clearInterval(clockTimer),{once:true});
  header.hidden=brief.hidden=fighter.hidden=true;
  return {update,get chapterId(){return chapterId;},select};
 }
 root.StoryPreparationV303=Object.freeze({create});
})(globalThis);
