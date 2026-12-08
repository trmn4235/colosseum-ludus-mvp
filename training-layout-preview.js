/* The editor owns a local draft. Only a fresh, validated copy enters the arena. */
(function(root){
 'use strict';
 const model=root.TrainingSandboxV319,system=root.LudusItemSystem,visuals=root.LudusItemVisuals;
 const $=id=>document.getElementById(id),clone=value=>JSON.parse(JSON.stringify(value));
 if(!model||!system||!visuals){$('trainingStatus').textContent='Antrenman yüklenemedi. Sayfayı yeniden aç.';$('startTraining').disabled=true;return;}
 const previewStorage={getItem:key=>localStorage.getItem(key+':layout-preview'),setItem:(key,value)=>localStorage.setItem(key+':layout-preview',value)};
 let draft;try{draft=model.loadDraft(previewStorage);if(!previewStorage.getItem(model.storageKey))draft=model.setTeamCounts(draft,[4,5]);}catch{draft=model.setTeamCounts(model.createDefault(),[4,5]);}
 let selectedId=draft.playerId,selectedSlot='main_hand',editorTab='stats',launching=false,renderedFighterId=null;
 const colors=['#527d9a','#8c3645','#6b8560','#9778a0','#a17f42','#6a8291'];
 const format=value=>Number(value).toLocaleString('tr-TR',{maximumFractionDigits:2});
 const selected=()=>draft.teams.flatMap(team=>team.fighters).find(fighter=>fighter.id===selectedId)||draft.teams[0].fighters[0];
 const selectedTeam=()=>draft.teams.findIndex(team=>team.fighters.some(fighter=>fighter.id===selected().id));
 const activeQuick=()=>draft.quick.enabled?draft.quick:selected().quick;
 const className=key=>model.classes.find(row=>row.key===key)?.label||key;
 const effective=()=>model.effectiveItems(selected(),draft.quick);
 const activeItem=()=>effective().find(item=>item.equipped_slot===selectedSlot)||null;
 function node(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;}
 function button(text,handler,className){const el=node('button',className,text);el.type='button';el.addEventListener('click',handler);return el;}
 function option(value,label){const el=node('option','',label);el.value=String(value);return el;}
 function selectControl(id,rows,value,label,handler){const el=node('select');if(id)el.id=id;el.setAttribute('aria-label',label);for(const row of rows)el.append(option(row.value,row.label));el.value=String(value);el.addEventListener('change',handler);return el;}
 function labelled(label,control){const el=node('label','field-label',label);el.append(control);return el;}
 function message(text,error=false){$('trainingStatus').textContent=text;$('trainingStatus').dataset.error=String(error);}
 function updateSummary(){
  const count=draft.teams.reduce((sum,team)=>sum+team.fighters.length,0),allies=draft.teams[0].fighters.length-1;
  $('rosterTotal').textContent=count+' / 20';
  $('trainingSummary').textContent=draft.teams.length+' takım · '+count+' savaşçı · '+allies+' takım arkadaşın';
 }
 function persist(){
  model.validate(draft);
  try{model.saveDraft(previewStorage,draft);message('Özel düzenin korunur.');}
  catch{message('Bu düzen açık sayfada korunuyor; tarayıcıya kaydedilemedi.',true);}
  updateSummary();
 }
 function change(edit,parts='all'){
  const previous=clone(draft);
  try{edit();model.validate(draft);persist();if(parts==='all')render();else if(parts==='equipment'){renderFighter();renderEditor();renderGlobalQuick();}else if(parts==='editor'){renderGear();renderEditor();}else if(parts==='stats'){updateStatOutputs();}else if(parts==='identity'){renderTeams();const art=$('fighterBody').querySelector('.fighter-emblem');if(art)art.src='imperial-portrait-'+selected().class+'-v31.webp';$('fighterName').value=selected().name;}else if(parts==='roster'){renderTeams();if(renderedFighterId!==selected().id){renderFighter();renderEditor();}}}
  catch(error){draft=previous;render();message(error.message||'Bu ayar uygulanamadı.',true);}
 }
 function numberInput(value,min,max,label,onChange,step=1){const el=node('input');el.type='number';el.value=value;el.min=min;el.max=max;el.step=step;el.inputMode=step===1?'numeric':'decimal';el.setAttribute('aria-label',label);el.addEventListener('change',onChange);return el;}
 function quickControl(scope){
  const global=scope==='global',quick=global?draft.quick:selected().quick,wrap=node('div','quick-control'),label=node('label','quick-toggle');
  const enabled=node('input');enabled.type='checkbox';enabled.id=scope+'QuickEnabled';enabled.checked=quick.enabled;enabled.setAttribute('aria-label',global?'Tüm kadroya hızlı set':'Seçili savaşçıya hızlı set');
  enabled.addEventListener('change',()=>change(()=>{(global?draft.quick:selected().quick).enabled=enabled.checked;},'equipment'));
  label.append(enabled,node('span','',global?'Tüm kadro':'Hızlı set'));
  const level=selectControl(scope+'QuickLevel',Array.from({length:20},(_,i)=>({value:i+1,label:'+'+(i+1)})),quick.level,global?'Tüm kadronun hızlı set seviyesi':'Savaşçının hızlı set seviyesi',()=>change(()=>{(global?draft.quick:selected().quick).level=Number(level.value);},'equipment'));
  if(!global&&draft.quick.enabled){enabled.disabled=true;level.disabled=true;}
  wrap.append(label,level);return wrap;
 }
 function renderGlobalQuick(){
  const host=$('globalQuick');host.replaceChildren(quickControl('global'));

 }
 function renderTeams(){
  $('teamCount').value=draft.teams.length;
  const host=$('teamList'),scroll=host.scrollTop,sections=new Map([...host.children].map(section=>[section.dataset.teamId,section]));
  // Keep existing controls in place: a blur commit can run between pointerdown
  // and click on the next fighter, count field or quick-set switch.
  for(const [id,section] of sections)if(!draft.teams.some(team=>team.id===id))section.remove();
  draft.teams.forEach((team,teamIndex)=>{
   let section=sections.get(team.id);
   if(!section){
    section=node('div','team-block');section.dataset.teamId=team.id;
    const head=node('div','team-heading'),label=node('span','team-label'),countLabel=node('label','team-size-label','Kişi');
    const count=numberInput(team.fighters.length,1,20,team.name+' kişi sayısı',()=>change(()=>{
     const counts=draft.teams.map(row=>row.fighters.length);counts[teamIndex]=Number(count.value);draft=model.setTeamCounts(draft,counts);
     if(!draft.teams.some(row=>row.fighters.some(f=>f.id===selectedId)))selectedId=draft.playerId;
    },'roster'));count.className='team-size';count.dataset.teamIndex=teamIndex;countLabel.append(count);head.append(label,countLabel);section.append(head);host.append(section);
   }
   section.classList.toggle('active',teamIndex===selectedTeam());
   const label=section.querySelector('.team-label');label.textContent=teamIndex===0?'Senin takımın':team.name;label.style.setProperty('--team-color',colors[teamIndex%colors.length]);
   section.querySelector('.team-size').value=team.fighters.length;
   const entries=new Map([...section.querySelectorAll('.fighter-choice')].map(entry=>[entry.dataset.fighterId,entry]));
   for(const [id,entry] of entries)if(!team.fighters.some(fighter=>fighter.id===id))entry.remove();
   for(const fighter of team.fighters){
    let entry=entries.get(fighter.id);
    if(!entry){
     entry=button('',()=>{selectedId=entry.dataset.fighterId;renderTeams();renderFighter();renderEditor();},'fighter-choice');entry.dataset.fighterId=fighter.id;
     const img=node('img');img.alt='';img.loading='lazy';const copy=node('span','choice-copy');copy.append(node('strong'),node('small'));entry.append(img,copy);
     if(fighter.id===draft.playerId)entry.append(node('span','choice-you','Sen'));section.append(entry);
    }
    entry.setAttribute('aria-pressed',String(fighter.id===selected().id));entry.setAttribute('aria-label',fighter.name+' · '+className(fighter.class)+(fighter.id===draft.playerId?' · Sen':''));
    entry.querySelector('img').src='imperial-portrait-'+fighter.class+'-v31.webp';entry.querySelector('strong').textContent=fighter.name;entry.querySelector('small').textContent=className(fighter.class);
   }
  });host.scrollTop=scroll;
  const tabs=$('teamTabs'),existing=new Map([...tabs.children].map(tab=>[tab.dataset.teamId,tab]));
  for(const [id,tab]of existing)if(!draft.teams.some(t=>t.id===id))tab.remove();
  draft.teams.forEach((team,i)=>{let tab=existing.get(team.id);if(!tab){tab=button('',()=>{selectedId=draft.teams.find(t=>t.id===team.id).fighters[0].id;renderTeams();renderFighter();renderEditor();},'team-tab');tab.dataset.teamId=team.id;tab.setAttribute('role','tab');tabs.append(tab);}tab.textContent=(i===0?'Senin takımın':team.name)+' · '+team.fighters.length;tab.setAttribute('aria-selected',String(i===selectedTeam()));});
 }
 function renderFighter(){
  const fighter=selected(),host=$('fighterBody'),scroll=host.scrollTop;host.replaceChildren();
  renderedFighterId=fighter.id;
  $('fighterRole').textContent=fighter.id===draft.playerId?'SEN':selectedTeam()===0?'TAKIM ARKADAŞIN':'RAKİP';

  const identity=node('div','identity-fields'),name=node('input');name.type='text';name.id='fighterName';name.value=fighter.name;name.maxLength=40;name.autocomplete='off';name.setAttribute('aria-label','Savaşçı adı');name.addEventListener('change',()=>change(()=>{selected().name=name.value.trim();},'identity'));
  const type=selectControl('fighterClass',model.classes.map(row=>({value:row.key,label:row.label})),fighter.class,'Gladyatör sınıfı',()=>change(()=>{selected().class=type.value;},'identity'));
  const level=numberInput(fighter.level,1,model.limits.level,'Gladyatör seviyesi',()=>change(()=>{selected().level=Number(level.value);},'identity'));level.id='fighterLevel';
  const nameField=labelled('İsim',name),classField=labelled('Sınıf',type),levelField=labelled('Seviye',level);
  nameField.classList.add('identity-name');classField.classList.add('identity-class');levelField.classList.add('identity-level');
  identity.append(nameField,classField,levelField);host.append(identity);
  const quick=node('div','fighter-quick');quick.append(quickControl('fighter'));host.append(quick);
  const grid=node('div','gear-grid');grid.id='gearGrid';grid.setAttribute('aria-label','Altı ekipman yuvası');host.append(grid);renderGear();

  host.scrollTop=scroll;
 }
 function renderGear(){
  const grid=$('gearGrid');if(!grid)return;grid.replaceChildren();
  const items=effective();
  for(const slot of model.slots){
   const item=items.find(row=>row.equipped_slot===slot.key),entry=button('',()=>{selectedSlot=slot.key;renderGear();renderEditor();},'gear-slot');entry.dataset.slot=slot.key;entry.setAttribute('aria-pressed',String(selectedSlot===slot.key));entry.setAttribute('aria-label',slot.label+' · '+(item?item.name+' +'+item.enhancement:'Boş'));
   const art=node('span','gear-art');art.innerHTML=visuals.artwork(item)||visuals.placeholder(item);
   entry.append(node('span','gear-label',slot.label),art,node('span','gear-name',item?item.name:'Boş'));grid.append(entry);
  }
 }
 function renderEditor(){
  const item=activeItem(),host=$('itemEditor'),scroll=host.scrollTop,quick=activeQuick();host.replaceChildren();
  $('slotTitle').textContent=model.slots.find(slot=>slot.key===selectedSlot).label;
  const pick=node('div','item-pick-row');const thumb=node('span','selected-item-art');thumb.innerHTML=visuals.artwork(item)||visuals.placeholder(item);pick.append(thumb);
  const choice=selectControl('itemSelect',[{value:'',label:'Boş bırak'},...model.catalogForSlot(selectedSlot).map(row=>({value:row.sku,label:row.name}))],item?.sku||'','Eşya modeli',()=>change(()=>{selected().items[selectedSlot]=model.createItem(choice.value,selectedSlot);},'editor'));
  choice.disabled=quick.enabled;
  const enhancement=selectControl('enhancement',Array.from({length:21},(_,i)=>({value:i,label:'+'+i})),item?.enhancement||0,'Eşya artısı',()=>change(()=>{selected().items[selectedSlot].enhancement=Number(enhancement.value);},'editor'));enhancement.disabled=!item||quick.enabled;
  pick.append(labelled('Eşya seç',choice),labelled('Artı',enhancement));host.append(pick);
  if(!item){host.append(node('div','empty-slot','Bu yuva boş. Yukarıdan bir eşya seçerek özelliklerini düzenleyebilirsin.'));if(quick.enabled)host.append(quickNote());host.scrollTop=0;return;}
  const tabs=node('div','editor-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Eşya ayarları');
  for(const [key,label]of [['stats','Özellikler'],['emeralds','Zümrütler · '+item.emeralds.length+'/4']]){
   const tab=button(label,()=>{editorTab=key;renderEditor();},'editor-tab');tab.id='tab-'+key;tab.setAttribute('role','tab');tab.setAttribute('aria-selected',String(editorTab===key));tab.setAttribute('aria-controls','editorPanel');tabs.append(tab);
  }host.append(tabs);
  const panel=node('div');panel.id='editorPanel';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','tab-'+editorTab);
  const fieldset=node('fieldset','editor-fieldset');fieldset.disabled=quick.enabled;
  fieldset.setAttribute('aria-label',editorTab==='stats'?'Doğal özellik ve safir ayarları':'Zümrüt ayarları');
  if(editorTab==='stats')renderStats(fieldset,item);else renderEmeralds(fieldset,item);
  panel.append(fieldset);host.append(panel);if(quick.enabled)host.append(quickNote());host.scrollTop=scroll;
 }
 function quickNote(){return node('p','quick-active-note',(draft.quick.enabled?'Tüm kadronun':'Bu savaşçının')+' hızlı seti: +'+activeQuick().level+' · Taşsız. Ayarlamak için hızlı seti kapat.');}
 function renderStats(host,item){
  const table=node('table','stats-table'),cols=node('colgroup');for(let i=0;i<4;i++)cols.append(node('col'));table.append(cols);
  const head=node('thead'),row=node('tr');for(const label of ['Özellik','Taban','Safir %','Sonuç'])row.append(node('th','',label));head.append(row);table.append(head);
  const body=node('tbody');
  for(const stat of system.statsFor(item.kind)){
   const tr=node('tr'),label=node('td','',stat.label),baseCell=node('td'),percentCell=node('td'),outputCell=node('td');
   const base=numberInput(item.natural_stats[stat.key],0,model.limits.naturalStat,stat.label+' taban değeri',()=>change(()=>{selected().items[selectedSlot].natural_stats[stat.key]=Number(base.value);},'stats'),.01);base.dataset.statBase=stat.key;
   const percentage=selectControl(null,[{value:0,label:'0'},...model.percentageValues.map(value=>({value,label:String(value)}))],item.natural_percentages[stat.key]||0,stat.label+' safir yüzdesi',()=>change(()=>{selected().items[selectedSlot].natural_percentages[stat.key]=Number(percentage.value);},'stats'));percentage.dataset.statPercent=stat.key;
   const out=node('output');out.dataset.statResult=stat.key;out.textContent=format(system.naturalValues(item)[stat.key].effective||0);out.setAttribute('aria-label',stat.label+' etkin değeri');
   baseCell.append(base);percentCell.append(percentage);outputCell.append(out);tr.append(label,baseCell,percentCell,outputCell);body.append(tr);
  }table.append(body);host.append(table);
 }
 function updateStatOutputs(){const item=activeItem();if(!item)return;const values=system.naturalValues(item);document.querySelectorAll('[data-stat-result]').forEach(out=>{out.textContent=format(values[out.dataset.statResult]?.effective||0);});}
 function renderEmeralds(host,item){
  const list=node('div','emerald-list');
  for(let index=0;index<4;index++){
   const socket=item.emeralds[index]||null,row=node('div','emerald-row'),used=new Set(item.emeralds.filter((_,i)=>i!==index).map(entry=>Number(entry.id)));
   const stone=selectControl(null,[{value:'',label:'Taş yok'},...system.emeralds.filter(entry=>!used.has(entry.id)).map(entry=>({value:entry.id,label:entry.roman+' · '+entry.label}))],socket?.id||'','Zümrüt '+(index+1),()=>change(()=>{
    const sockets=selected().items[selectedSlot].emeralds;
    if(stone.value===''){if(index<sockets.length)sockets.splice(index,1);}
    else if(index<sockets.length)sockets[index]={id:Number(stone.value),value:sockets[index].value};
    else sockets.push({id:Number(stone.value),value:100});
   },'editor'));stone.dataset.emeraldIndex=index;
   const percent=selectControl(null,model.percentageValues.map(value=>({value,label:'%'+value})),socket?.value||100,'Zümrüt '+(index+1)+' yüzdesi',()=>change(()=>{selected().items[selectedSlot].emeralds[index].value=Number(percent.value);},'editor'));percent.dataset.emeraldPercent=index;percent.disabled=!socket;
   row.append(labelled('Zümrüt '+(index+1),stone),labelled('Yüzde',percent));
   if(socket){const info=system.stone('emerald',socket.id);row.append(node('span','emerald-preview',info.label+': +'+format(system.emeraldPower[info.id-1]*socket.value/100)));}
   list.append(row);
  }host.append(list);
 }
 function render(){renderTeams();renderGlobalQuick();renderFighter();renderEditor();updateSummary();}
 let pendingCounts=[];
 function renderTeamSettings(){const host=$('teamSizes');host.replaceChildren();pendingCounts.forEach((n,i)=>{const row=node('label','size-row',i===0?'Senin takımın':'Takım '+(i+1)),input=numberInput(n,1,20,'Takım '+(i+1)+' kişi sayısı',()=>{pendingCounts[i]=Number(input.value);});input.dataset.teamSize=i;row.append(input);host.append(row);});}
 $('editTeams').addEventListener('click',()=>{pendingCounts=draft.teams.map(t=>t.fighters.length);$('teamCount').value=pendingCounts.length;$('teamError').textContent='';renderTeamSettings();$('teamDialog').showModal();});
 $('closeTeams').addEventListener('click',()=>$('teamDialog').close());
 $('teamCount').addEventListener('change',()=>{const count=Number($('teamCount').value);if(!Number.isInteger(count)||count<2||count>20){$('teamError').textContent='Takım sayısı 2–20 arasında olmalı.';return;}pendingCounts=Array.from({length:count},(_,i)=>pendingCounts[i]||1);renderTeamSettings();});
 $('applyTeams').addEventListener('click',()=>{try{pendingCounts=[...$('teamSizes').querySelectorAll('input')].map(input=>Number(input.value));const next=model.setTeamCounts(draft,pendingCounts);model.validate(next);draft=next;if(!draft.teams.some(t=>t.fighters.some(f=>f.id===selectedId)))selectedId=draft.playerId;persist();render();$('teamDialog').close();}catch(error){$('teamError').textContent=error.message;}});
 document.querySelectorAll('[data-pane]').forEach(button=>button.addEventListener('click',()=>{document.body.dataset.mobilePane=button.dataset.pane;document.querySelectorAll('[data-pane]').forEach(tab=>tab.setAttribute('aria-selected',String(tab===button)));}));
 $('startTraining').addEventListener('click',()=>{
  if(launching)return;
  try{model.validate(draft);const url=model.prepareSelection(sessionStorage,draft);persist();launching=true;$('startTraining').disabled=true;$('startTraining').textContent='Arena hazırlanıyor…';location.assign(url);}
  catch(error){message(error.message||'Antrenman başlatılamadı. Sayfayı yeniden aç.',true);}
 });
 root.TrainingLayoutPreview=Object.freeze({snapshot:()=>clone(draft),selection:()=>({fighterId:selected().id,slot:selectedSlot,tab:editorTab})});
 render();message('Özel düzenin korunur.');
})(globalThis);
