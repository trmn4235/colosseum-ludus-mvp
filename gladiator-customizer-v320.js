/* Per-owned-gladiator cosmetic editor. Account writes and real 3D preview are injected. */
(function(root){
 'use strict';
 const copy=value=>JSON.parse(JSON.stringify(value));
 const cleanName=value=>String(value??'').trim().replace(/\s+/gu,' ');
 function nameError(value){
  const raw=String(value??''),name=cleanName(raw);
  if(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff<>]/u.test(raw))return 'İsimde görünmez karakter, kontrol karakteri veya < > kullanılamaz.';
  return Array.from(name).length<1||Array.from(name).length>32?'İsim 1–32 karakter olmalı.':'';
 }

 // Kept independent of the DOM so identity, concurrency and failure behavior can be tested.
 function createState(options){
  if(typeof options?.appearance?.normalize!=='function')throw new Error('Gladyatör görünüm sistemi yüklenemedi.');
  const normalize=value=>copy(options.appearance.normalize(value));
  let owner=null,initial=null,session=0,previewRevision=0;
  let state={open:false,busy:false,ready:false,error:'',previewError:'',tab:'identity',id:null,name:'',appearance:normalize(),expectedRevision:0};
  const snapshot=()=>copy({...state,previewRevision,nameError:nameError(state.name)});
  const emit=()=>options.onChange?.(snapshot());
  function open(gladiator){
   if(state.busy)return false;
   const record=gladiator?.record||gladiator;
   if(!record?.id)throw new Error('Önce kendi gladyatörlerinden birini seç.');
   owner=gladiator;initial={name:String(record.name??gladiator.name??''),appearance:normalize(record.appearance)};
   session++;previewRevision++;
   state={open:true,busy:false,ready:false,error:'',previewError:'',tab:'identity',id:record.id,name:initial.name,appearance:normalize(initial.appearance),expectedRevision:Number(record.appearance_revision)||0};
   emit();return true;
  }
  function close(){if(state.busy||!state.open)return false;state.open=false;session++;previewRevision++;emit();return true;}
  function setName(value){if(!state.open||state.busy)return;state.name=String(value);state.error='';emit();}
  function setAppearance(key,value){
   if(!state.open||state.busy)return;
   const next={...state.appearance,[key]:value};
   if(key==='weight'||key==='muscle')next.bodyType='custom';
   state.appearance=key==='bodyType'&&typeof options.appearance.preset==='function'?normalize(options.appearance.preset(next,value)):normalize(next);state.error='';state.previewError='';state.ready=false;previewRevision++;emit();
  }
  function reset(){if(!state.open||state.busy)return;state.name=initial.name;state.appearance=normalize(initial.appearance);state.error='';state.previewError='';state.ready=false;previewRevision++;emit();}
  function tab(value){if(!state.open||state.busy||!['identity','body','face','hair'].includes(value))return;state.tab=value;emit();}
  function previewReady(revision){if(!state.open||revision!==previewRevision)return;state.ready=true;state.previewError='';emit();}
  function previewFailed(revision,error){if(!state.open||revision!==previewRevision)return;state.ready=false;state.previewError=error?.message||'3D görünüm yüklenemedi. Tekrar dene.';emit();}
  function retryPreview(){if(!state.open||state.busy)return;state.ready=false;state.previewError='';state.error='';previewRevision++;emit();}
  async function save(){
   if(!state.open||state.busy)return false;
   const invalid=nameError(state.name);
   if(invalid){state.error=invalid;emit();return false;}
   if(!state.ready){state.error='3D görünüm hazır olduğunda kaydedebilirsin.';emit();return false;}
   if(typeof options.save!=='function'){state.error='Hesap bağlantısı hazır değil. Tekrar dene.';emit();return false;}
   const active=session,payload={id:state.id,name:cleanName(state.name),appearance:normalize(state.appearance),expectedRevision:state.expectedRevision};
   state.busy=true;state.error='';emit();
   let result;
   try{result=await options.save(copy(payload));}
   catch(error){if(active===session){state.busy=false;state.error=error?.message||'Görünüm kaydedilemedi. Seçimlerin korunuyor.';emit();}return false;}
   if(active!==session)return false;
   state.busy=false;state.name=String(result?.name??result?.gladiator?.name??payload.name);
   state.appearance=normalize(result?.appearance??result?.gladiator?.appearance??payload.appearance);
   state.expectedRevision=Number(result?.revision??result?.gladiator?.appearance_revision??state.expectedRevision);
   const savedOwner=owner;state.open=false;session++;previewRevision++;emit();
   options.onSaved?.(result,savedOwner,copy(payload));
   return true;
  }
  return {open,close,setName,setAppearance,reset,tab,previewReady,previewFailed,retryPreview,save,get state(){return snapshot();}};
 }

 const fallbackChoices={
  bodyType:[['slim','İnce'],['athletic','Atletik'],['broad','Geniş'],['stocky','Dolgun'],['custom','Özel']],
  hair:[['short','Kısa'],['crop','Kısa kesim'],['curls','Kıvırcık'],['long','Uzun'],['swept','Geri taranmış'],['parted','Yandan ayrık'],['bob','Küt kesim'],['waves','Dalgalı'],['ponytail','At kuyruğu'],['braid','Örgülü'],['bald','Saçsız']],
  beard:[['clean','Sakalsız'],['full','Dolgun sakal'],['goatee','Keçi sakalı'],['moustache','Bıyık'],['scruffy','Dağınık sakal'],['handlebar','Burma bıyık']],
  brows:[['natural','Doğal'],['fine','İnce'],['thick','Kalın'],['arched','Kavisli'],['straight','Düz'],['wide','Geniş'],['angled','Köşeli']],
  color:[['#211b18','Siyah'],['#34251e','Koyu kahve'],['#74513b','Kahve'],['#b99a65','Kumral'],['#d6c59b','Sarı'],['#9e5636','Kızıl'],['#a8a3a0','Gri'],['#ded9d0','Beyaz']]
 };
 const tabs={identity:{label:'Kimlik',keys:['name','bodyType']},body:{label:'Vücut',keys:['height','weight','muscle','skinTone']},face:{label:'Yüz',keys:['jaw','nose','cheek','brows']},hair:{label:'Saç / Sakal',keys:['hair','beard','hairColor','beardColor']}};
 const labels={name:'Gladyatörün adı',bodyType:'Vücut tipi',height:'Boy',weight:'Kilo görünümü',muscle:'Kas belirginliği',skinTone:'Ten tonu',jaw:'Çene',nose:'Burun',cheek:'Yanak',brows:'Kaş',hair:'Saç modeli',beard:'Sakal / bıyık',hairColor:'Saç rengi',beardColor:'Sakal / bıyık rengi'};
 const ranges={height:[170,186,1],weight:[0,1,.01],muscle:[0,1,.01],skinTone:[0,1,.01],jaw:[-1,1,.01],nose:[-1,1,.01],cheek:[-1,1,.01]};
 const hints={height:['170 cm','186 cm'],weight:['İnce','Dolgun'],muscle:['Yumuşak','Belirgin'],skinTone:['Açık','Koyu'],jaw:['Dar','Geniş'],nose:['Küçük','Büyük'],cheek:['İnce','Dolgun']};
 let nextId=0;
 function create(options={}){
  const api=options.appearance||root.GladiatorAppearance;
  if(!api?.normalize)throw new Error('Gladyatör görünüm sistemi yüklenemedi.');
  const id='gladiator-customizer-'+(++nextId),doc=root.document,overlay=doc.createElement('section');
  overlay.className='gladiator-customizer';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby',id+'-title');
  overlay.innerHTML='<div class="gladiator-customizer-sheet"><header class="gladiator-customizer-header"><div><small>COLOSSEUM & MAGNUS</small><h2 id="'+id+'-title">GLADYATÖRÜNÜ ÖZELLEŞTİR</h2></div><button type="button" data-action="close" aria-label="Görünüm ekranını kapat">✕</button></header><div class="gladiator-customizer-layout"><div class="gladiator-customizer-stage"><canvas aria-label="Gladyatörün üç boyutlu önizlemesi"></canvas><div class="gladiator-customizer-preview-status" role="status" aria-live="polite"><span></span><button type="button" data-action="retry" hidden>Tekrar yükle</button></div><div class="gladiator-customizer-turn"><button type="button" data-action="left" aria-label="Gladyatörü sola döndür">↶</button><p class="gladiator-customizer-caption"></p><button type="button" data-action="right" aria-label="Gladyatörü sağa döndür">↷</button></div></div><div class="gladiator-customizer-controls"><nav role="tablist" aria-label="Gladyatör görünüm kategorileri"></nav><div class="gladiator-customizer-fields" role="tabpanel" id="'+id+'-fields"></div><p class="gladiator-customizer-note">Görünüm seçimleri savaş gücünü ve menzili değiştirmez.</p></div></div><footer class="gladiator-customizer-footer"><button type="button" data-action="reset">Geri al</button><p class="gladiator-customizer-message" role="status" aria-live="polite"></p><button type="button" data-action="cancel" class="gladiator-customizer-cancel">Vazgeç</button><button type="button" data-action="save" class="gladiator-customizer-save">KAYDET</button></footer></div>';
  (options.host||doc.body).append(overlay);
  const q=selector=>overlay.querySelector(selector),canvas=q('canvas'),fields=q('.gladiator-customizer-fields'),nav=q('nav'),message=q('.gladiator-customizer-message'),previewStatus=q('.gladiator-customizer-preview-status');
  let preview=null,selected=null,previousFocus=null,pointer=null,previewSession=0,wasOpen=false,disposed=false,updateQueued=0;
  const model=createState({appearance:api,save:options.save,onSaved:options.onSaved,onChange:sync});
  function choices(key){
   const list=key.endsWith('Color')?(api.hairColors||api.palette||api.colors||fallbackChoices.color):(api.choices?.[key]||fallbackChoices[key]);
   return (list||[]).map(choice=>Array.isArray(choice)?choice:[choice.id||choice.value,choice.label||choice.name||choice.id]);
  }
  function showValue(key,value){return key==='height'?Math.round(value)+' cm':(ranges[key]?.[0]===-1&&value>0?'+':'')+Math.round(value*100)+'%';}
  function sync(state){
   if(disposed)return;
   overlay.hidden=!state.open;
   if(!state.open){
    if(wasOpen){previewSession++;clearTimeout(updateQueued);preview?.dispose?.();preview=null;pointer=null;options.onClose?.();previousFocus?.focus?.();}
    wasOpen=false;return;
   }
   wasOpen=true;
   q('.gladiator-customizer-caption').textContent=(cleanName(state.name)||'Gladyatör')+' · '+state.appearance.height+' cm';
   const status=state.previewError||(!state.ready?'Gladyatör yükleniyor…':'');previewStatus.querySelector('span').textContent=status;previewStatus.querySelector('button').hidden=!state.previewError;previewStatus.hidden=!status;previewStatus.classList.toggle('is-error',!!state.previewError);
   message.textContent=state.error||(state.busy?'Kaydediliyor…':'');message.classList.toggle('is-error',!!state.error);
   for(const input of overlay.querySelectorAll('button,input,select'))input.disabled=state.busy;
   q('[data-action="save"]').disabled=state.busy||!state.ready||!!state.nameError;
   q('[data-action="save"]').textContent=state.busy?'KAYDEDİLİYOR…':'KAYDET';
   for(const button of nav.children){const active=button.dataset.tab===state.tab;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;}
   fields.setAttribute('aria-labelledby',id+'-tab-'+state.tab);
  }
  function renderFields(){
   const state=model.state;fields.replaceChildren();
   for(const key of tabs[state.tab].keys){
    const wrap=doc.createElement('label');wrap.className='gladiator-customizer-field'+(key==='name'?' is-name':'');
    const line=doc.createElement('span');line.className='gladiator-customizer-field-label';line.textContent=labels[key];wrap.append(line);
    let input;
    if(key==='name'){
     input=doc.createElement('input');input.type='text';input.value=state.name;input.autocomplete='off';input.spellcheck=false;input.setAttribute('autocapitalize','words');input.setAttribute('aria-describedby',id+'-name-note');
     const note=doc.createElement('small');note.id=id+'-name-note';note.textContent='1–32 karakter';wrap.append(note);
    }else if(ranges[key]){
     input=doc.createElement('input');input.type='range';const [min,max,step]=ranges[key];input.min=min;input.max=max;input.step=step;input.value=state.appearance[key];
     const output=doc.createElement('output');output.textContent=showValue(key,state.appearance[key]);line.append(output);
    }else{
     input=doc.createElement('select');for(const [value,label]of choices(key)){const option=doc.createElement('option');option.value=value;option.textContent=label;input.append(option);}input.value=state.appearance[key];
    }
    input.name=key;input.setAttribute('aria-label',labels[key]);wrap.append(input);
    if(hints[key]){const legend=doc.createElement('span');legend.className='gladiator-customizer-range-labels';for(const text of hints[key]){const span=doc.createElement('span');span.textContent=text;legend.append(span);}wrap.append(legend);}
    input.addEventListener('input',()=>{
     if(key==='name'){model.setName(input.value);const invalid=model.state.nameError;input.setAttribute('aria-invalid',String(!!invalid));wrap.querySelector('small').textContent=invalid||'1–32 karakter';return;}
     model.setAppearance(key,input.type==='range'?Number(input.value):input.value);
     const output=wrap.querySelector('output');if(output)output.textContent=showValue(key,model.state.appearance[key]);
     queueAppearance();
    });
    fields.append(wrap);
   }
   sync(model.state);
  }
  function setTab(key,focus=false){model.tab(key);renderFields();preview?.setView?.(key==='face'||key==='hair'?'face':'body');if(focus)nav.querySelector('[data-tab="'+key+'"]').focus();}
  for(const [key,tab]of Object.entries(tabs)){
   const button=doc.createElement('button');button.type='button';button.dataset.tab=key;button.id=id+'-tab-'+key;button.setAttribute('role','tab');button.setAttribute('aria-controls',id+'-fields');button.textContent=tab.label;
   button.onclick=()=>setTab(key);button.onkeydown=event=>{const keys=Object.keys(tabs),active=keys.indexOf(model.state.tab);let next;
    if(event.key==='ArrowLeft')next=keys[(active+keys.length-1)%keys.length];if(event.key==='ArrowRight')next=keys[(active+1)%keys.length];if(event.key==='Home')next=keys[0];if(event.key==='End')next=keys.at(-1);
    if(next){event.preventDefault();setTab(next,true);}
   };nav.append(button);
  }
  function mountPreview(){
   previewSession++;const generation=previewSession,revision=model.state.previewRevision;preview?.dispose?.();preview=null;
   const factory=options.createPreview||root.GladiatorPreviewV320?.create;
   if(typeof factory!=='function'){model.previewFailed(revision,new Error('3D gladyatör görünümü henüz yüklenemedi.'));return;}
   try{
    preview=factory({canvas,appearance:copy(model.state.appearance),gladiator:selected,
     onReady:()=>{if(generation===previewSession)model.previewReady(revision);},
     onError:error=>{if(generation===previewSession)model.previewFailed(revision,error);}});
    preview?.setView?.(model.state.tab==='face'||model.state.tab==='hair'?'face':'body');
   }catch(error){model.previewFailed(revision,error);}
  }
  function queueAppearance(){
   clearTimeout(updateQueued);const revision=model.state.previewRevision,generation=previewSession;
   updateQueued=setTimeout(()=>{updateQueued=0;if(!model.state.open||generation!==previewSession)return;
    if(!preview?.setAppearance){mountPreview();return;}
    Promise.resolve().then(()=>preview.setAppearance(copy(model.state.appearance))).then(()=>{if(generation===previewSession)model.previewReady(revision);},error=>{if(generation===previewSession)model.previewFailed(revision,error);});
   },80);
  }
  overlay.addEventListener('click',event=>{const action=event.target.closest('[data-action]')?.dataset.action;if(!action)return;
   if(action==='close'||action==='cancel')model.close();
   if(action==='save')void model.save();
   if(action==='reset'){model.reset();renderFields();queueAppearance();}
   if(action==='retry'){model.retryPreview();mountPreview();}
   if(action==='left')preview?.rotate?.(-.35);if(action==='right')preview?.rotate?.(.35);
  });
  canvas.addEventListener('pointerdown',event=>{if(model.state.busy)return;pointer={id:event.pointerId,x:event.clientX};canvas.setPointerCapture?.(event.pointerId);});
  canvas.addEventListener('pointermove',event=>{if(pointer?.id!==event.pointerId)return;preview?.rotate?.((event.clientX-pointer.x)*.012);pointer.x=event.clientX;});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>pointer=null);
  overlay.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();model.close();}
   if(event.key!=='Tab')return;
   const focusable=[...overlay.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled)')].filter(n=>n.tabIndex!==-1&&n.getClientRects().length),first=focusable[0],last=focusable.at(-1);
   if(!focusable.length){event.preventDefault();return;}
   if(event.shiftKey&&doc.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&doc.activeElement===last){event.preventDefault();first.focus();}
  });
  function open(gladiator){if(disposed||model.state.busy)return false;previousFocus=doc.activeElement;selected=gladiator;const already=model.state.open;if(!model.open(gladiator))return false;renderFields();if(!already)options.onOpen?.(gladiator);mountPreview();nav.querySelector('[data-tab="identity"]').focus();return true;}
  function dispose(){if(disposed)return;clearTimeout(updateQueued);previewSession++;preview?.dispose?.();preview=null;disposed=true;overlay.remove();}
  return {open,close:()=>model.close(),dispose,get state(){return model.state;},get element(){return overlay;}};
 }
 const exports={create,createState,cleanName,nameError};root.GladiatorCustomizer=exports;
 if(typeof module!=='undefined')module.exports=exports;
})(typeof window!=='undefined'?window:globalThis);
