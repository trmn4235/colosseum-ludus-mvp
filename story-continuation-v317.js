/* Arena Sisi: visible review time and a one-use handoff to the authenticated
 * preparation/start path. This module never grants progress or starts an RPC. */
(function(root){
 'use strict';
 const WAIT_MS=1500,FILL_MS=6000,TTL_MS=120000,PREFIX='colosseum:story-next:v317:';
 const slots=['main_hand','off_hand','helmet','chest','gloves','legs'];
 function eligible(state){return !!state?.weekly&&state.won&&state.saved&&!!state.next&&!state.final&&!state.pending&&!state.error&&!state.expired&&!state.cancelled&&!state.changedWeek;}
 function storage(){try{return root.sessionStorage;}catch{return null;}}
 function prepare(href,state,ticket,options={}){
  if(!eligible(state)||!href||!ticket?.snapshot?.gladiator?.id)return null;
  const match=/^savas\.html\?story=(\d+)&v=revision\d+$/.exec(href);
  if(!match||Number(match[1])!==state.next.id)return null;
  const token=options.token||root.crypto?.randomUUID?.();if(!/^[a-f0-9-]{20,80}$/i.test(token||''))return null;
  const target=options.storage||storage(),now=options.now??Date.now(),equipment={};
  for(const item of ticket.snapshot.items||[])if(slots.includes(item.equipped_slot)&&typeof item.id==='string')equipment[item.equipped_slot]=item.id;
  const intent={owner:state.owner,week:state.weekId,chapter:state.next.id,gladiator:ticket.snapshot.gladiator.id,slots:equipment,created:now};
  try{target.setItem(PREFIX+token,JSON.stringify(intent));if(target.getItem(PREFIX+token)!==JSON.stringify(intent))return null;}catch{return null;}
  return href+'&storyAuto='+encodeURIComponent(token);
 }
 function consume(search,options={}){
  const token=new URLSearchParams(search).get('storyAuto');if(!/^[a-f0-9-]{20,80}$/i.test(token||''))return null;
  const target=options.storage||storage(),now=options.now??Date.now();let intent;
  try{const raw=target.getItem(PREFIX+token);target.removeItem(PREFIX+token);intent=JSON.parse(raw);}catch{return null;}
  if(!intent||typeof intent.owner!=='string'||typeof intent.gladiator!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(intent.week)||
   !Number.isInteger(intent.chapter)||intent.chapter<2||intent.chapter>200||intent.chapter!==Number(new URLSearchParams(search).get('story'))||
   !Number.isFinite(intent.created)||now<intent.created||now-intent.created>TTL_MS||!intent.slots||typeof intent.slots!=='object'||Array.isArray(intent.slots))return null;
  return intent;
 }
 function selection(intent,{ownerId,weekly,roster,items,chapter,available}){
  if(!intent||intent.owner!==ownerId||weekly?.owner_id!==ownerId||intent.week!==weekly.week_id||intent.chapter!==chapter||chapter>weekly.unlocked)return null;
  const fighter=roster.find(g=>g.id===intent.gladiator);if(!fighter||!available(fighter))return null;
  const result={},used=new Set();
  for(const [slot,id]of Object.entries(intent.slots)){
   if(!slots.includes(slot)||typeof id!=='string'||used.has(id))return null;
   const item=items.find(i=>i.id===id);if(!item||item.locked_battle_id||item.equipped_by&&item.equipped_by!==fighter.id)return null;
   result[slot]=id;used.add(id);
  }
  return {fighter,slots:result};
 }
 function create({doc,continueHref,onContinue,requestFrame=root.requestAnimationFrame?.bind(root),cancelFrame=root.cancelAnimationFrame?.bind(root)}){
  let current=null,key='',stopped='',elapsed=0,last=null,frame=null,done=false;
  const button=()=>doc.getElementById('again'),panel=()=>doc.getElementById('result');
  function paint(){
   const b=button();if(!b||!current)return;
   let label=b.querySelector('.story-continue-label');if(!label){label=doc.createElement('span');label.className='story-continue-label';b.replaceChildren(label);}
   const filling=elapsed>=WAIT_MS,text=filling?String(current.state.next.id):'Devam',phase=doc.hidden?'paused':filling?'filling':'waiting';
   if(label.textContent!==text)label.textContent=text;if(b.dataset.storyAutofill!==phase)b.dataset.storyAutofill=phase;
   b.style.setProperty('--arena-sisi-progress',String(Math.max(0,Math.min(1,(elapsed-WAIT_MS)/FILL_MS))));
   const description='Devam: '+current.state.next.id+'. karşılaşma. Otomatik geçiş.';if(b.getAttribute?.('aria-label')!==description)b.setAttribute('aria-label',description);
  }
  function halt(reset){if(frame!==null)cancelFrame?.(frame);frame=null;last=null;if(reset){const b=button();if(b){delete b.dataset.storyAutofill;b.style.removeProperty('--arena-sisi-progress');}}}
  function cancel(){stopped=key;done=true;halt(true);}
  function tick(now){
   frame=null;if(!current||done)return;
   const b=button(),result=panel(),visible=!doc.hidden&&!result?.hidden,artReady=Array.from(result?.querySelectorAll?.('img')||[]).every(image=>image.complete);
   if(!eligible(current.state)||!continueHref(current.state,current.options)||!b||b.disabled||b.hidden){cancel();return;}
   if(!visible||!artReady){last=null;paint();frame=requestFrame(tick);return;}
   if(last!==null)elapsed+=Math.max(0,now-last);last=now;paint();
   if(elapsed>=WAIT_MS+FILL_MS){
    const href=continueHref(current.state,current.options);if(!href){cancel();return;}
    done=true;stopped=key;onContinue(href,current.state,current.ticket);return;
   }
   frame=requestFrame(tick);
  }
  function update(state,ticket,options){
   const nextKey=String(ticket?.id||'')+':'+String(state?.weekId||'')+':'+String(state?.chapter?.id||'');
   if(key!==nextKey){halt(true);key=nextKey;elapsed=0;last=null;done=stopped===key;}
   if(!eligible(state)||!continueHref(state,options)){halt(true);current=null;elapsed=0;return;}
   current={state,ticket,options};
   if(done)return;paint();if(frame===null&&requestFrame)frame=requestFrame(tick);
  }
  const visibility=()=>{last=null;};doc.addEventListener?.('visibilitychange',visibility);
  return {update,cancel,destroy(){cancel();doc.removeEventListener?.('visibilitychange',visibility);},get elapsed(){return elapsed;}};
 }
 const api={WAIT_MS,FILL_MS,TTL_MS,eligible,prepare,consume,selection,create};root.StoryContinuationV317=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
