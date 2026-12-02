/* V305: one shared weekly Arena Road. Team sizes describe a match, never its difficulty. */
(function(root,factory){
 'use strict';
 const source=typeof module==='object'&&module.exports?require('./story-season-v303.js'):root.StorySeasonV303;
 const api=factory(source);
 root.StoryWeeklyV305=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(source){
 'use strict';
 if(!source||!Array.isArray(source.chapters))throw new Error('Arena Yolu için karşılaşma kataloğu yüklenemedi.');
 const DAY=86400000,WEEK=7*DAY,ISTANBUL_OFFSET=3*3600000,EPOCH=Date.UTC(2026,10,29,21);
 const TOTAL=200,MAX_TEAM=10,TITLE='Arena Yolu — Roma’ya Giden Yol';
 const mod=(n,d)=>((n%d)+d)%d;
 function freeze(value){if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
 const cities=freeze([
  {id:'capua',name:'Capua',multiplier:1.18,from:1,to:18},
  {id:'ostia',name:'Ostia',multiplier:1.22,from:19,to:42},
  {id:'korint',name:'Korint',multiplier:1.26,from:43,to:67},
  {id:'efes',name:'Efes',multiplier:1.30,from:68,to:93},
  {id:'antakya',name:'Antakya',multiplier:1.34,from:94,to:120},
  {id:'iskenderiye',name:'İskenderiye',multiplier:1.38,from:121,to:147},
  {id:'kartaca',name:'Kartaca',multiplier:1.44,from:148,to:174},
  {id:'roma',name:'Roma',multiplier:1.50,from:175,to:200}
 ]);
 const themes=freeze([
  {id:'ilk-yemin',title:'Kumdaki İlk Yemin',briefing:'Luduslar verdikleri sözü her şehirde yeniden sınar. Roma’ya ulaşmak için yerel şampiyonların meydan okumalarını kabul et.'},
  {id:'kirik-antlasma',title:'Kırık Antlaşma',briefing:'Bozulan bir anlaşma eski ortakları karşı karşıya getirir. Her şehirde yeni bir ittifak kur, rakiplerin hesabını kumda kapat.'},
  {id:'mavi-sancak',title:'Mavi Sancağın Seçmeleri',briefing:'Mavi sancak, imparatorluk oyunlarına gidecek savaşçıları arar. Şehir şampiyonlarının seçmelerini geçerek Roma’daki son daveti kazan.'},
  {id:'gosteri-sahibi',title:'Gösteri Sahibinin Oyunu',briefing:'Gösteri sahipleri her şehirde farklı bir savaş düzeni hazırlar. Düellodan kalabalık çatışmaya değişen kadroları okuyarak şöhretini büyüt.'},
  {id:'agin-ardinda',title:'Ağın Ardındaki İsim',briefing:'Arenaları birbirine bağlayan gizli anlaşmanın izini sür. Ağ ustalarının ve şehir şampiyonlarının ardındaki isme Roma’da ulaş.'},
  {id:'kara-kartal',title:'Kara Kartalın Buyruğu',briefing:'Kara Kartal’ın buyruğu sekiz şehirde yankılanır. Komutanların kurduğu düzeni bozarak ludusunun bağımsızlığını koru.'},
  {id:'bes-savasci',title:'Beş Savaşçının Hesabı',briefing:'Beş GX savaşçısı eski borçlarını kapatmak için yola çıkar. Bazen yanında, bazen karşında savaşarak şehirlerdeki güç dengesini değiştirirler.'},
  {id:'magnusun-oyunu',title:'Magnus’un Son Oyunu',briefing:'Magnus son davetini Roma’dan gönderir. Sekiz şehrin şampiyonlarını aşarak iki yüzüncü oyunda kendi adını duyur.'}
 ].map(theme=>Object.assign({image:'assets/story-v304/season-magnus.webp'},theme)));
 const animalIds=new Set(source.chapters.filter(c=>c.enemies.some(u=>u.kind==='animal')).map(c=>c.id));
 const prototypes=new Map();
 for(const chapter of source.chapters)for(const unit of [...chapter.allies,...chapter.enemies]){
  if(unit.kind!=='animal'&&!prototypes.has(unit.kind+':'+unit.key+':'+unit.loadout))prototypes.set(unit.kind+':'+unit.key+':'+unit.loadout,unit);
 }
 const filler=[...prototypes.values()].filter(u=>u.kind!=='gx');
 const gxPrototypes=Array.from({length:5},(_,i)=>prototypes.get('gx:gx'+(i+1)+':gx'+(i+1)));
 const archer=prototypes.get('archer:archer:archer'),javelin=prototypes.get('javelin:javelin:javelin');
 const forcedAllies=new Map([[31,0],[52,1],[73,2],[94,3],[115,4]]);
 const forcedEnemies=new Map([[36,0],[57,1],[78,2],[99,3],[120,4]]);
 const sizeCycle=Object.freeze([2,5,3,8,1,4,10,2,6,3,7,1,9,4,2,5,3,8,2,6]);
 const cache=new Map();

 // The event calendar is explicitly Europe/Istanbul (UTC+03:00), not the device timezone.
 // Modern Istanbul has no seasonal clock changes. The server uses the same Monday anchor.
 function week(value){
  if(value&&typeof value==='object'&&!(value instanceof Date))value=value.id||value.week_id||value.startsAt;
  const instant=value===undefined?Date.now():value instanceof Date?value.getTime():typeof value==='number'?value:Date.parse(value);
  if(!Number.isFinite(instant))throw new TypeError('Geçerli bir Arena Yolu haftası gerekli.');
  const local=new Date(instant+ISTANBUL_OFFSET),weekday=mod(local.getUTCDay()+6,7);
  const start=Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate())-weekday*DAY-ISTANBUL_OFFSET;
  const ordinal=Math.round((start-EPOCH)/WEEK),themeIndex=mod(ordinal,themes.length);
  const id=new Date(start+ISTANBUL_OFFSET).toISOString().slice(0,10);
  return freeze({id,key:id,startsAt:new Date(start).toISOString(),endsAt:new Date(start+WEEK).toISOString(),themeIndex,theme:themes[themeIndex],seed:ordinal>>>0});
 }
 function cityFor(id){const n=Number(id);return Number.isInteger(n)?cities.find(city=>n>=city.from&&n<=city.to)||null:null;}
 function cityById(id){return cities.find(city=>city.id===id)||null;}
 function upgraded(unit,id){
  const result=Object.assign({},unit);
  delete result.champion;
  result.upgrade=result.kind==='animal'?0:result.kind==='gx'?7:[1,2,3,4,5,6,7,7,8,9][Math.floor((id-1)/20)];
  return result;
 }
 function identity(unit){return unit.kind+':'+unit.key+':'+unit.loadout;}
 function buildTeam(original,count,id,side,seed,forced){
  if(!count)return [];
  const picked=[],seen=new Set(),offset=mod(id*7+side*11+seed*3,filler.length);
  const candidates=(forced?[forced]:[]).concat(original);
  for(let i=0;i<filler.length;i++)candidates.push(filler[(offset+i)%filler.length]);
  for(const unit of candidates){
   const key=identity(unit);
   if(unit.kind==='animal'||seen.has(key))continue;
   seen.add(key);picked.push(upgraded(unit,id));
   if(picked.length===count)break;
  }
  if(picked.length!==count)throw new Error('Arena Yolu kadrosu tamamlanamadı.');
  return picked;
 }
 function unevenIds(seed){
  const ids=new Set();
  for(let block=0;block<TOTAL/5;block++){
   const choices=Array.from({length:5},(_,i)=>block*5+i+1).filter(id=>id>3&&id!==190&&!animalIds.has(id));
   ids.add(choices[mod(block*3+seed,choices.length)]);
  }
  return ids;
 }
 function encounterTitle(chapter,champion,count){
  if(chapter.id<=3)return chapter.title;
  if(chapter.id===190)return count===2?'Roma’da Dar Geçit':'Roma’da Üçlü Hesap';
  const animal=chapter.enemies.find(u=>u.kind==='animal');
  if(animal)return animal.name+' Gösterisi · '+chapter.id;
  const names=['Meydan Okuması','Kumun Sözü','Sancağın Gölgesi','Şeref Mücadelesi','Son Hamle','Kalkanların Hesabı','Arenanın Çağrısı','Demir Yemin'];
  return champion.cityName+' · '+names[(chapter.id-1)%names.length]+' '+chapter.id;
 }
 function tacticalHint(enemies,uneven){
  const hints=[];
  if(uneven)hints.push('Rakip bir kişi fazla; aynı hedefe birlikte baskı kur.');
  if(enemies.some(u=>u.kind==='animal'))hints.push('Hayvanın hücumundan kaçarken refakatçilerin atış ve çekiş hattına girme.');
  else if(enemies.some(u=>u.kind==='gx'&&u.key==='gx5'))hints.push('GX-5’in çekiş hattını boz; takımından uzaklaşma.');
  else if(enemies.some(u=>u.kind==='gx'&&u.key==='gx4'))hints.push('GX-4’ün zırh kıran vuruşlarına karşı açı değiştir.');
  else if(enemies.some(u=>u.kind==='archer'||u.kind==='javelin'))hints.push('Menzilli savaşçıların önünü kapat; açıkta aynı doğrultuda bekleme.');
  else if(enemies.some(u=>u.kind==='gx'&&u.key==='gx3'))hints.push('Uzun baltanın alan vuruşuna birlikte yakalanmamak için aranı aç.');
  else hints.push('Şampiyonun hamlesini gör; savunmasında açılan boşluğa karşılık ver.');
  return hints.join(' ');
 }
 function createChapter(original,current,uneven){
  const id=original.id,city=cityFor(id),isAnimal=animalIds.has(id),extra=uneven.has(id);
  let n=id<=3?1:sizeCycle[mod(id*7+current.seed*3,sizeCycle.length)];
  if(forcedAllies.has(id))n=Math.max(n,2);
  if(id===190)n=2+current.themeIndex%2;
  if(extra&&n===MAX_TEAM)n=MAX_TEAM-1;
  let enemies;
  if(isAnimal){
   const beast=upgraded(original.enemies.find(u=>u.kind==='animal'),id);
   n=2+mod(id+current.seed,2);
   const escortPool=[archer,javelin,gxPrototypes[4]],start=mod(id+current.seed,escortPool.length);
   enemies=[beast];
   for(let i=0;i<n-1;i++)enemies.push(upgraded(escortPool[(start+i)%escortPool.length],id));
  }else{
   const forced=forcedEnemies.has(id)?gxPrototypes[mod(forcedEnemies.get(id)+current.themeIndex,5)]:null;
   enemies=buildTeam(original.enemies,n+(extra?1:0),id,1,current.seed,forced);
  }
  const forcedAlly=forcedAllies.has(id)?gxPrototypes[mod(forcedAllies.get(id)+current.themeIndex,5)]:null;
  const allies=buildTeam(original.allies,n-1,id,0,current.seed,forcedAlly);
  // A named GX character has only one allegiance in a match. Replace an opposing duplicate
  // with a canonical regular soldier without changing either team's required size.
  const alliedGX=new Set(allies.filter(u=>u.kind==='gx').map(u=>u.key));
  enemies=enemies.map((unit,index)=>{
   if(unit.kind!=='gx'||!alliedGX.has(unit.key))return unit;
   if(isAnimal)return upgraded([archer,javelin].find(candidate=>!enemies.some(other=>other.kind===candidate.kind))||archer,id);
   const used=new Set(enemies.map(identity));
   const replacement=filler.find(candidate=>candidate.kind==='class'&&!used.has(identity(candidate)));
   return upgraded(replacement||filler[mod(id+index,filler.length)],id);
  });
  const championIndex=enemies.findIndex(unit=>unit.kind!=='animal');
  const champion=freeze({enemyIndex:championIndex,cityId:city.id,cityName:city.name,multiplier:city.multiplier,title:city.name+' Şampiyonu',name:enemies[championIndex].name});
  enemies[championIndex].champion=champion;
  const ownNames=allies.length?allies.map(unit=>unit.name).join(', ')+' yanında.':'Bu karşılaşmada tek başına savaşıyorsun.';
  const opponentNames=enemies.map(unit=>unit.name).join(', ');
  const result=Object.assign({},original,{
   sourceTitle:original.title,sourceBriefing:original.briefing,weekId:current.id,city,theme:current.theme,
   allies,enemies,playerCount:n,enemyCount:enemies.length,champion,
   title:encounterTitle(Object.assign({},original,{enemies}),champion,n),
   briefing:current.theme.title+' yolculuğu '+city.name+' arenasında sürüyor. '+ownNames+' Rakip kadro: '+opponentNames+'. '+champion.name+', '+champion.title+' unvanıyla bu kadroya önderlik ediyor.',
   hint:tacticalHint(enemies,extra),objective:'Rakip takımın bütün savaşçılarını yen.'
  });
  return freeze(result);
 }
 function chaptersFor(value){
  const current=week(value);
  if(cache.has(current.id))return cache.get(current.id);
  const uneven=unevenIds(current.seed),chapters=freeze(source.chapters.map(chapter=>createChapter(chapter,current,uneven)));
  cache.set(current.id,chapters);
  if(cache.size>4)cache.delete(cache.keys().next().value);
  return chapters;
 }
 function get(id,value){const n=Number(id);return Number.isInteger(n)&&n>=1&&n<=TOTAL?chaptersFor(value)[n-1]:null;}
 function championFor(chapter){return chapter&&chapter.champion||null;}
 function forWeek(value){
  const current=week(value),chapters=chaptersFor(current);
  return freeze({version:305,title:TITLE,seasonId:'arena-road-v305:'+current.id,week:current,chapters,presets:source.presets,acts:[{id:1,title:current.theme.title,briefing:current.theme.briefing}],get:id=>{const n=Number(id);return Number.isInteger(n)&&n>=1&&n<=TOTAL?chapters[n-1]:null;}});
 }
 return Object.freeze({version:305,title:TITLE,total:TOTAL,maxTeamSize:MAX_TEAM,timeZone:'Europe/Istanbul',themeEpoch:'2026-11-30',cities,themes,presets:source.presets,week,cityFor,cityById,championFor,chaptersFor,get,forWeek});
});
