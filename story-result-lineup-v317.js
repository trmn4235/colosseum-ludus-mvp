/* Arena Sisi: previous and upcoming catalogue rosters, composed from small transparent
 * role/class artwork. No additional live 3D scene, animation loop or model load.
 * These are roster illustrations; inventory inspection remains in preparation. */
(function(root){
 'use strict';
 const base='assets/arena-sisi-v317/units/',defeatedBase='assets/arena-sisi-v318/defeated/';
 const classes={
  murmillo:'assets/textures/murmillo-3e675f23b653.webp',
  thraex:'assets/textures/thraex-cda03a764bfa.webp',
  hoplomachus:'assets/textures/hoplomachus-2016b8441dd6.webp',
  secutor:'assets/textures/secutor-c0a735b063c1.webp',
  retiarius:'assets/textures/retiarius-4f388b00bb43.webp',
  provocator:'assets/textures/provocator-07d7518a15c4.webp',
  scissor:'assets/textures/scissor-13a6b2685a92.webp'
 };
 const animals=new Set(['lion','tiger','jaguar','elephant','boar','bear','rhino','hyena','crocodile']);
 const elites={victor:'hoplomachus',hoplite:'hoplomachus',imperator:'provocator',legatus:'provocator'};
 const gx={gx1:'retiarius',gx2:'murmillo',gx3:'murmillo',gx4:'retiarius',gx5:'hoplomachus'};
 const seen=new WeakMap();
 function describe(unit,options={}){
  const presets=options.presets||root.StorySeasonV303?.presets||{};
  let key=unit.kind==='animal'&&animals.has(unit.key)?unit.key:
   unit.kind==='archer'?'archer':unit.kind==='javelin'?'javelin':
   unit.kind==='elite'?elites[unit.key]:unit.kind==='gx'?gx[unit.key]:presets[unit.loadout]?.class||unit.class||unit.key;
  if(!animals.has(key)&&!Object.hasOwn(classes,key)&&key!=='archer'&&key!=='javelin')key='murmillo';
  const defeated=options.defeated===true,fallback=defeated?base+key+'.webp':classes[key]||classes[key==='archer'?'retiarius':key==='javelin'?'hoplomachus':''];
  return {kind:unit.kind||'class',key:unit.key||key,art:key,pose:defeated?'defeated':'standing',src:(defeated?defeatedBase:base)+key+'.webp',fallback:fallback||'',
   name:unit.name||key,champion:!!unit.champion,loadout:unit.loadout||''};
 }
 function roster(chapter,options){return Array.isArray(chapter?.enemies)?chapter.enemies.map(unit=>describe(unit,options)):[];}
 function show(doc,chapter,options={}){
  const previous=options.side==='previous',host=doc.getElementById(previous?'storyResultPrevious':'storyResultLineup');if(!host)return [];
  const units=roster(chapter,options),signature=JSON.stringify([chapter?.id,chapter?.weekId,previous,!!options.defeated,units]);
  if(seen.get(host)===signature)return units;seen.set(host,signature);
  let list=host.querySelector('.story-lineup-roster');
  if(!list){list=doc.createElement('div');list.className='story-lineup-roster';host.append(list);}
  list.replaceChildren();list.dataset.count=String(units.length);list.style.setProperty('--lineup-count',String(Math.max(1,units.length)));
  list.setAttribute('role','list');list.setAttribute('aria-label',chapter?previous?chapter.id+'. karşılaşmanın '+(options.defeated?'yenilen rakipleri':'rakipleri'):'Sıradaki '+chapter.id+'. karşılaşmanın rakipleri':'Arena yolu tamamlandı');
  host.dataset.lineupEmpty=String(!units.length);host.dataset.lineupChapter=chapter?String(chapter.id):'';host.dataset.lineupState=options.defeated?'defeated':'standing';
  const backdrop=doc.getElementById(previous?'storyResultImage':'storyResultLineupImage');if(backdrop){backdrop.alt='Colosseum arenası';backdrop.setAttribute('aria-hidden','true');}
  units.forEach((unit,index)=>{
   const picture=doc.createElement('img');picture.className='story-lineup-unit';picture.src=unit.src;picture.alt=unit.name;picture.title=unit.name;
   picture.decoding='async';picture.draggable=false;picture.setAttribute('role','listitem');
   picture.dataset.kind=unit.kind;picture.dataset.key=unit.key;picture.dataset.art=unit.art;picture.dataset.pose=unit.pose;picture.dataset.champion=String(unit.champion);
   picture.style.setProperty('--unit-order',String(index));
   picture.addEventListener('error',()=>{if(unit.fallback&&!picture.dataset.fallback){picture.dataset.fallback='true';picture.src=unit.fallback;}else picture.dataset.artUnavailable='true';});
   list.append(picture);
  });
  return units;
 }
 function showResult(doc,state){
  // Left is the just-finished encounter, never an unrelated fixed champion.
  // A retry keeps its real opponents standing; an unknown new week has no preview.
  const previous=show(doc,state?.chapter||null,{side:'previous',defeated:!!state?.won&&!state?.cancelled});
  const next=show(doc,state?.cancelled||state?.final?null:state?.next||null);
  return {previous,next};
 }
 const api=Object.freeze({version:318,describe,roster,show,showResult});
 root.StoryLineupV317=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
