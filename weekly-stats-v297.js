/* V297: read-only weekly records. Award order belongs to the server, not display sorting. */
(function(root){
 'use strict';
 const MODES=[['solo20','SOLO 20'],['4x5','4×5 ARENA'],['survival','SURVIVAL'],['campaign','SEZON İLERLEMESİ']];
 const COLUMNS=[['rank','#'],['gladiator_name','Gladyatör'],['ludus_name','Ludus'],['clan_name','Klan'],['matches','Maç'],['wins','Zafer'],['losses','Mağlubiyet'],['kills','Kill'],['deaths','Death'],['assists','Asist'],['kd','K/D'],['kda','K/D/A'],['avg_damage','Maç başı verilen hasar'],['avg_taken','Maç başı alınan hasar']];
 const TEXT_KEYS=new Set(['gladiator_name','ludus_name','clan_name']);
 const REWARDS=[[10,20,20,5,1000],[8,16,16,4,500],[6,12,12,3,250]];
 const NUMBER=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2});
 const RATIO=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const collator=new Intl.Collator('tr',{numeric:true,sensitivity:'base'});
 function formatted(value,key){return value==null?'—':TEXT_KEYS.has(key)?String(value):['kd','kda'].includes(key)?RATIO.format(Number(value)):NUMBER.format(Number(value));}
 function sorted(rows,key='rank',descending=false,query=''){
  const search=query.trim().toLocaleLowerCase('tr-TR');
  return rows.filter(r=>!search||['gladiator_name','ludus_name','clan_name'].some(k=>String(r[k]||'').toLocaleLowerCase('tr-TR').includes(search))).slice().sort((a,b)=>{
   // Unknown values remain last in either direction, never converted into a genuine zero.
   if(a[key]==null&&b[key]!=null)return 1;if(b[key]==null&&a[key]!=null)return -1;
   const comparison=TEXT_KEYS.has(key)?collator.compare(String(a[key]||''),String(b[key]||'')):Number(a[key]||0)-Number(b[key]||0);
   return comparison*(descending?-1:1)||Number(a.rank||0)-Number(b.rank||0)||collator.compare(String(a.gladiator_name||''),String(b.gladiator_name||''));
  });
 }
 function csvCell(value){const text=String(value??'');return '"'+(/^[\s\uFEFF]*[=+@-]/u.test(text)?"'"+text:text).replace(/"/g,'""')+'"';}
 function csv(rows){return '\uFEFF'+[COLUMNS.map(([,label])=>csvCell(label)).join(';'),...rows.map(r=>COLUMNS.map(([key])=>csvCell(formatted(r[key],key))).join(';'))].join('\r\n');}
 const api={open,close,sorted,csv};
 if(typeof module!=='undefined'&&module.exports)module.exports={sorted,csv,formatted,normalise};
 root.LudusWeekly=Object.freeze(api);
 let dialog=null,client=null,data=null,mode='4x5',week=null,view='stats',page=0,key='rank',descending=false,query='',loading=false,error='',seq=0,previousFocus=null;
 function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;}
 function button(text,fn,cls=''){const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;}
 function svg(path){const e=document.createElementNS('http://www.w3.org/2000/svg','svg');e.setAttribute('viewBox','0 0 24 24');e.setAttribute('aria-hidden','true');const p=document.createElementNS(e.namespaceURI,'path');p.setAttribute('d',path);e.append(p);return e;}
 function weekLabel(value,current){if(value===current)return 'Bu hafta';const date=new Date(value);return Number.isNaN(date.getTime())?String(value):date.toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'2-digit',year:'numeric'});}
 function normalise(result){
  const rows=Array.isArray(result?.rows)?result.rows:[];
  return {...result,rows:rows.map(r=>({...r,rank:r.rank??r.place,gladiator_name:r.gladiator_name??r.name,ludus_name:r.ludus_name,clan_name:r.clan_name??'—',avg_damage:r.avg_damage!==undefined?r.avg_damage:(r.damage_per_match??null),avg_taken:r.avg_taken!==undefined?r.avg_taken:(r.damage_taken_per_match??null)})),weeks:Array.isArray(result?.weeks)?result.weeks:[]};
 }
 function ensure(){if(dialog)return;dialog=node('dialog','weekly-dialog');dialog.id='weeklyStatsV297';dialog.setAttribute('aria-labelledby','weeklyHeadingV297');dialog.addEventListener('close',()=>{seq++;previousFocus?.isConnected&&previousFocus.focus();});dialog.addEventListener('keydown',e=>e.stopPropagation());document.body.append(dialog);}
 function open(nextClient,nextMode='4x5'){
  ensure();client=nextClient;mode=MODES.some(([m])=>m===nextMode)?nextMode:'4x5';week=null;view='stats';page=0;query='';key='rank';descending=false;data=null;error='';previousFocus=document.activeElement;
  if(!dialog.open)dialog.showModal();load();
 }
 function close(){if(dialog?.open)dialog.close();}
 async function load(){
  const token=++seq;data=null;error='';page=0;
  if(mode==='campaign'){loading=false;render();return;}
  loading=true;render();let timer;
  try{
   const r=await Promise.race([client.rpc('ludus_weekly_stats_v297',{p_mode:mode,p_week:week}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Bağlantı zaman aşımına uğradı.')),15000);})]);
   if(token!==seq||!dialog.open)return;if(r.error)throw r.error;
   if(!r.data||!Array.isArray(r.data.rows))throw Error('İstatistik yanıtı alınamadı.');
   data=normalise(r.data);week=data.week??data.week_start??week;
  }catch(e){if(token===seq)error='Haftalık istatistikler alınamadı. '+(e.message||'Yeniden dene.');}
  finally{clearTimeout(timer);if(token===seq&&dialog.open){loading=false;render();}}
 }
 function render(){
  if(!dialog)return;dialog.replaceChildren();dialog.classList.toggle('weekly-rewards-view',view==='rewards');
  const header=node('header','weekly-heading'),back=button('‹ Geri dön',()=>{if(view==='rewards'){view='stats';render();}else close();},'weekly-back'),title=node('h1','',view==='rewards'?'HAFTALIK ÖDÜLLER':'HAFTALIK İSTATİSTİKLER');title.id='weeklyHeadingV297';header.append(back,title);dialog.append(header);
  const tabs=node('nav','weekly-tabs');tabs.setAttribute('aria-label','İstatistik oyun modu');
  for(const [value,label]of MODES){const b=button(label,()=>{mode=value;week=null;page=0;load();},value===mode?'active':'');b.setAttribute('aria-pressed',String(value===mode));tabs.append(b);}dialog.append(tabs);
  if(view==='rewards'){renderRewards();return;}
  const controls=node('div','weekly-controls');
  const weeks=node('select','weekly-weeks');weeks.setAttribute('aria-label','İstatistik haftası');
  const current=data?.current_week??data?.current_week_start;const available=Array.from(new Set([current,...(data?.weeks||[]).map(w=>typeof w==='string'?w:w.week??w.week_start),week].filter(Boolean)));
  if(!available.length){const option=node('option','','Bu hafta');option.value='';weeks.append(option);}else for(const w of available){const option=node('option','',weekLabel(w,current));option.value=w;weeks.append(option);}
  weeks.value=week||current||'';weeks.disabled=loading||mode==='campaign';weeks.onchange=()=>{week=weeks.value||null;load();};
  const search=node('input','weekly-search');search.type='search';search.placeholder='Gladyatör / Ludus / Klan ara';search.setAttribute('aria-label','Gladyatör, Ludus veya Klan ara');search.value=query;search.oninput=()=>{query=search.value;page=0;drawTable();};
  const sorter=node('select','weekly-sort');sorter.setAttribute('aria-label','Sırala');for(const [value,label]of COLUMNS){const option=node('option','','Sırala: '+(value==='rank'?'Haftalık derece':label));option.value=value;sorter.append(option);}sorter.value=key;sorter.onchange=()=>{key=sorter.value;descending=!TEXT_KEYS.has(key)&&key!=='rank';page=0;drawTable();syncDirection();};
  const direction=button(descending?'Azalan ↓':'Artan ↑',()=>{descending=!descending;page=0;drawTable();syncDirection();},'weekly-direction');direction.id='weeklyDirectionV297';direction.setAttribute('aria-label','Sıralama yönünü değiştir');controls.append(weeks,search,sorter,direction);dialog.append(controls);
  const body=node('div','weekly-body');body.id='weeklyBodyV297';dialog.append(body);
  const foot=node('footer','weekly-footer'),actions=node('div','weekly-actions');const exp=button('Excel’e aktar',exportData);exp.prepend(svg('M12 16V3m-4 4 4-4 4 4M5 10H3v11h18V10h-2'));exp.disabled=loading||!data?.rows?.length;const reward=button('Ödüller',()=>{view='rewards';render();});reward.prepend(svg('M8 3h8v7a4 4 0 0 1-8 0V3ZM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 2v5m-4 2h8'));actions.append(exp,reward);foot.append(actions);
  const paging=node('nav','weekly-paging');paging.id='weeklyPagingV297';paging.setAttribute('aria-label','İstatistik sayfaları');foot.append(paging,node('span','weekly-page-size','Sayfa başına: 20'));dialog.append(foot);drawTable();
 }
 function syncDirection(){const b=document.getElementById('weeklyDirectionV297');if(b)b.textContent=descending?'Azalan ↓':'Artan ↑';}
 function drawTable(){
  const body=document.getElementById('weeklyBodyV297'),paging=document.getElementById('weeklyPagingV297');if(!body||!paging)return;body.replaceChildren();paging.replaceChildren();
  if(mode==='campaign'){body.append(node('p','weekly-message','Sezon ilerlemesi istatistikleri, bölüm sistemi açıldığında 2. sezondan itibaren burada gösterilecek.'));return;}
  if(loading){const message=node('p','weekly-message','İstatistikler yükleniyor…');message.setAttribute('role','status');body.append(message);return;}
  if(error){const box=node('div','weekly-message');box.setAttribute('role','alert');box.append(node('p','',error),button('Yeniden dene',load));body.append(box);return;}
  const rows=sorted(data?.rows||[],key,descending,query),pages=Math.max(1,Math.ceil(rows.length/20));page=Math.max(0,Math.min(page,pages-1));
  const table=node('table','weekly-table');table.setAttribute('aria-label','Haftalık gladyatör istatistikleri');const colgroup=node('colgroup');for(const width of [3,10,8,8,5,5,6,5,5,5,5,5,10,10]){const col=node('col');col.style.width=width+'%';colgroup.append(col);}table.append(colgroup);
  const head=node('thead'),headRow=node('tr');for(const [value,label]of COLUMNS){const th=node('th');th.scope='col';if(key===value)th.setAttribute('aria-sort',descending?'descending':'ascending');const b=button(label+(key===value?(descending?' ▾':' ▴'):' ↕'),()=>{if(key===value)descending=!descending;else{key=value;descending=!TEXT_KEYS.has(key)&&key!=='rank';}page=0;const sorter=dialog.querySelector('.weekly-sort');if(sorter)sorter.value=key;drawTable();syncDirection();});th.append(b);headRow.append(th);}head.append(headRow);table.append(head);
  const tbody=node('tbody');const slice=rows.slice(page*20,(page+1)*20);
  for(let index=0;index<20;index++){const tr=node('tr');const row=slice[index];if(row){if(row.is_self||row.is_mine)tr.classList.add('weekly-own');if(Number(row.rank)<=3)tr.classList.add('weekly-podium');for(const [value]of COLUMNS){const td=node('td','',formatted(row[value],value));if(TEXT_KEYS.has(value))td.title=formatted(row[value],value);tr.append(td);}}else{tr.className='weekly-empty-row';tr.setAttribute('aria-hidden','true');for(let i=0;i<COLUMNS.length;i++)tr.append(node('td','',''));}tbody.append(tr);}table.append(tbody);body.append(table);
  if(!rows.length){const message=node('p','weekly-empty-message',query?'Aramana uygun gladyatör bulunamadı.':'Bu hafta henüz tamamlanmış maç kaydı yok.');message.setAttribute('role','status');body.append(message);}
  const prev=button('‹',()=>{page--;drawTable();});prev.disabled=page===0;prev.setAttribute('aria-label','Önceki 20 gladyatör');const next=button('›',()=>{page++;drawTable();});next.disabled=page===pages-1;next.setAttribute('aria-label','Sonraki 20 gladyatör');const label=node('span','',(page+1)+' / '+pages);label.setAttribute('aria-live','polite');paging.append(prev,label,next);
 }
 function exportData(){if(!data?.rows)return;const content=csv(sorted(data.rows,key,descending,query)),blob=new Blob([content],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),link=node('a');link.href=url;link.download='haftalik-istatistikler-'+mode+'-'+String(week||'bu-hafta').slice(0,10)+'.csv';link.hidden=true;dialog.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function renderRewards(){
  const main=node('div','weekly-reward-grid');const types=[['diamond','ELMAS'],['sapphire','SAFİR'],['emerald','ZÜMRÜT'],['ruby','YAKUT'],['denarius','DENARIUS']];
  for(let rank=0;rank<3;rank++){const card=node('section','weekly-reward-card');card.dataset.rank=String(rank+1);card.append(node('div','weekly-medal',rank+1),node('h2','',(rank+1)+'. SIRA'));for(let i=0;i<types.length;i++){const [family,label]=types[i],line=node('div','weekly-reward-line'),icon=node('span','weekly-gem weekly-'+family);icon.setAttribute('aria-hidden','true');if(family==='denarius')icon.textContent='◉';else{const img=node('img');img.src='assets/hud-v207/'+family+'.svg';img.alt='';icon.append(img);}line.append(icon,node('span','',label),node('strong','',NUMBER.format(REWARDS[rank][i])));card.append(line);}main.append(card);}dialog.append(main);
  const note=node('div','weekly-reward-note');note.append(node('strong','','Ödüller pazartesi 00:01’de otomatik dağıtılır.'),node('small','','Türkiye saati · Sıralama: zafer, eşitlikte maç başına verilen hasar.'));dialog.append(note);
 }
})(globalThis);
