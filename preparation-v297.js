/* V297: layout adapter only; the existing selected gladiator, gear and battle ticket stay authoritative. */
(()=>{
 'use strict';
 const $=s=>document.querySelector(s), setup=$('#setupPage'), grid=$('#setupPage .setup');
 if(!setup||!grid)return;
 document.documentElement.dataset.release='303';
 const roster=$('#setupPage .roster'), preview=$('#setupPage .preview');
 grid.prepend(roster);roster.querySelector('h2').textContent='GLADYATÖR SEÇ';
 const identity=document.createElement('div');identity.className='prep-name-v297';identity.append($('#fighterName'));preview.prepend(identity);
 $('#enter').textContent='SAVAŞA BAŞLA';
 const stats=document.createElement('button');stats.type='button';stats.id='weeklyStatsButton';stats.className='stats-emblem-v297';stats.title='Haftalık istatistikler';stats.setAttribute('aria-label','Haftalık istatistikleri aç');
 stats.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="currentColor"><rect x="23" y="31" width="5" height="15" rx="1"/><rect x="30" y="24" width="5" height="22" rx="1"/><rect x="37" y="17" width="5" height="29" rx="1"/></g><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M30 53C12 50 7 27 18 12M34 53c18-3 23-26 12-41"/><path d="M17 16l-5 1m2 6-6-1m5 9-6-3m8 11-6-2m11 10-6-1m33-30 5 1m-2 6 6-1m-5 9 6-3m-8 11 6-2m-11 10 6-1"/></g></svg>';
 stats.onclick=()=>document.dispatchEvent(new Event('ludus-weekly-open'));$('#enter').after(stats);
 const subtitle=document.createElement('p');subtitle.className='prep-subtitle-v297';$('#modeTitle').after(subtitle);
 const sync=()=>{
  const mode=document.body.dataset.preparationMode;
  subtitle.textContent=mode==='4x5'?'4 TAKIM · HER TAKIMDA 5 GLADYATÖR · TOPLAM 20 GLADYATÖR':'';
  subtitle.hidden=mode!=='4x5';stats.hidden=!['4x5','solo20','survival'].includes(mode);
 };
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-preparation-mode']});sync();
 document.dispatchEvent(new Event('ludus-preparation-layout-ready'));
 // Keep paging buttons accessible and support scroll gestures for the compact lists.
 for(const [host,prev,next]of [['#fighters','#previousFighters','#nextFighters'],['#inventory','#previousItems','#nextItems']]){
  let startY=null;$(host).addEventListener('touchstart',e=>{startY=e.touches[0]?.clientY;},{passive:true});
  $(host).addEventListener('touchend',e=>{const delta=(startY??e.changedTouches[0]?.clientY)-e.changedTouches[0]?.clientY;startY=null;if(Math.abs(delta)>30){const b=$(delta>0?next:prev);if(!b.disabled)b.click();}},{passive:true});
  let last=0;$(host).addEventListener('wheel',e=>{e.preventDefault();if(Date.now()-last<350)return;const b=$(e.deltaY>0?next:prev);if(!b.disabled){last=Date.now();b.click();}},{passive:false});
 }
})();
