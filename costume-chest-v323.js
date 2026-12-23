/* Two free test rewards. Replays never call the server. */
(function(root){
 'use strict';
 function mount({client,selected,canOpen,preview,refresh}){
  const catalog=root.ArenaCostumeV323;
  const canvas=document.getElementById('model'),footer=document.querySelector('#setupPage>.footer');
  if(!catalog||!canvas||!footer)return;
  const trigger=document.createElement('button');
  trigger.type='button';trigger.id='costumeButton323';trigger.textContent='Kostümler';
  trigger.setAttribute('aria-haspopup','dialog');footer.append(trigger);
  const dialog=document.createElement('dialog');
  dialog.id='costumeDialog323';dialog.className='arena-sisi-theme';dialog.setAttribute('aria-labelledby','costumeTitle323');
  dialog.innerHTML=`
   <div class="c323-stage" data-scene="sealed">
    <div class="c323-halo"></div>
    <div class="c323-gladiator"></div>
    <div class="c323-progress" hidden></div>
    <div class="c323-box" aria-hidden="true">
     <div class="c323-rays"></div><div class="c323-lid"></div><div class="c323-case"></div><i>CM</i>
    </div>
    <div class="c323-caption"><b></b><small></small></div>
   </div>
   <section class="c323-panel">
    <header><div><small class="c323-fighter"></small><div id="costumeTitle323" role="heading" aria-level="2">Zafer Sandığı</div></div>
     <button type="button" class="c323-close" aria-label="Hazırlığa dön">×</button>
    </header>
    <div class="c323-copy" role="status" aria-live="polite"></div>
    <div class="c323-list" role="group" aria-label="Kostüm önizlemesi"></div>
    <div class="c323-wear">
     <label><input type="checkbox"> Kostümü göster</label>
     <button type="button" class="c323-apply arena-sisi-button">Kuşan</button>
    </div>
    <div class="c323-odds" aria-label="Nadirlik olasılıkları"></div>
    <div class="c323-actions">
     <button type="button" class="c323-open arena-sisi-button">Sandık aç</button>
     <button type="button" class="c323-replay arena-sisi-button" hidden>Tekrar izle</button>
     <button type="button" class="c323-skip arena-sisi-button" hidden>Atla</button>
    </div>
    <small class="c323-info">Deneme koleksiyonu · Satılamaz · Savaş gücünü değiştirmez</small>
   </section>`;
  document.body.append(dialog);
  const $=q=>dialog.querySelector(q),part=name=>$('.c323-'+name);
  const stage=part('stage'),place=part('gladiator'),check=$('input'),copy=part('copy'),
   open=part('open'),apply=part('apply'),skip=part('skip'),again=part('replay');
  const home=canvas.parentNode,originalNext=canvas.nextSibling;
  const names=Object.keys(catalog.designs),buttons=new Map();
  let fighter=null,pool=null,pick=null,loading=false,animating=false,timeout=0,session=0,request;
  const owned=name=>pool?.collection.find(i=>i.design===name);
  for(const design of names){
   const b=document.createElement('button');b.type='button';b.dataset.design=design;
   const label=document.createElement('b');label.textContent=catalog.designs[design];
   b.append(label,document.createElement('small'));
   b.onclick=()=>{if(!loading&&!animating&&pool){pick=design;render();}};
   part('list').append(b);buttons.set(design,b);
  }
  for(const [label,odds,color] of catalog.grades){
   const span=document.createElement('span'),value=document.createElement('b');
   span.style.setProperty('--grade',color);value.textContent=odds;
   span.append(label,value);part('odds').append(span);
  }
  function sync(){
   trigger.disabled=!canOpen();
   const current=selected()?.costume_v323;
   trigger.textContent=catalog.valid(current)?'✓ Kostüm':'Kostümler';
  }
  function controls(){
   for(const b of buttons.values())b.disabled=loading||animating||!pool;
   const current=owned(pick);
   apply.hidden=!current||pool.worn?.design===pick;
   apply.disabled=loading||animating;
   check.checked=!!current&&pool?.worn?.design===pick;
   check.disabled=loading||animating||!current;
   open.hidden=animating||pool?.collection.length===names.length;
   open.disabled=loading;
   again.hidden=animating||!current;again.disabled=loading;
   skip.hidden=!animating;
  }
  function render(message=''){
   const current=owned(pick),worn=pool?.worn;
   const remain=names.length-(pool?.collection.length||0);
   const tier=current?catalog.grades[current.tier]:null;
   dialog.style.setProperty('--prize',tier?.[2]||'#dfc17e');
   stage.dataset.scene=animating?'opening':pick?'preview':'sealed';
   stage.dataset.design=pick||'';
   const showing=pick&&!animating;
   if(showing){
    if(canvas.parentNode!==place)place.append(canvas);
    preview(current||{design:pick,tier:0});
   }else restoreCanvas();
   showProgress();
   $('.c323-caption b').textContent=showing?catalog.designs[pick]:'Zafer Sandığı';
   $('.c323-caption small').textContent=showing?(tier?.[0]||'Önizleme'):(animating?'Mühür açılıyor…':'İmparatorlukların Mirası');
   part('fighter').textContent=fighter.name;
   for(const [design,button] of buttons){
    const item=owned(design);
    button.setAttribute('aria-pressed',String(pick===design));
    button.lastElementChild.textContent=item?(worn?.design===design?'✓ ':'')+catalog.grades[item.tier][0]:'Önizle';
   }
   copy.textContent=message||(animating?'Sandık açılıyor…':!pool?'Koleksiyon alınıyor…':
     remain===2?'İlk sandıkta iki kostümün şansı eşit. İkinci sandıkta diğer kostüm çıkar.':
     remain===1?'Sıradaki sandıkta '+catalog.designs[names.find(x=>!owned(x))]+' var. Nadirlik yeniden belirlenir.':
     'Koleksiyon tamamlandı. İki kostümü de gladyatörlerinde kullanabilirsin.');
   open.textContent=!pool&&!loading?'Yeniden dene':'Ücretsiz aç · '+remain+' / '+names.length;
   part('wear').querySelector('label').title=current?catalog.designs[pick]:'Önce bu kostümü aç';
   controls();
  }
  function showProgress(){
   const label=part('progress'),status=document.getElementById('modelStatus');
   label.hidden=canvas.parentNode!==place||!status||status.hidden;
   label.textContent=label.hidden?'':status.textContent;
  }
  const status=document.getElementById('modelStatus');
  if(status)new MutationObserver(showProgress).observe(status,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  function restoreCanvas(){
   if(canvas.parentNode===place)home.insertBefore(canvas,originalNext?.parentNode===home?originalNext:null);
  }
  function reveal(){
   if(!animating)return;
   clearTimeout(timeout);animating=false;render();
   (apply.hidden?again:apply).focus({preventScroll:true});
  }
  function animate(){
   animating=true;render();skip.focus({preventScroll:true});
   timeout=setTimeout(reveal,matchMedia('(prefers-reduced-motion:reduce)').matches?0:1900);
  }
  async function run(action,chest=null){
   if(loading||animating||!dialog.open||fighter!==selected())return;
   const current=session;
   loading=true;controls();copy.textContent=action==='state'?'Koleksiyon alınıyor…':'Kaydediliyor…';
   request=new AbortController();
   const abort=setTimeout(()=>request?.abort(),12000);
   try{
    const {data,error}=await client.rpc('ludus_costumes_v323',{p_action:action,p_gladiator:fighter.id,p_chest:chest}).abortSignal(request.signal);
    if(current!==session||fighter!==selected())return;
    if(error||!Array.isArray(data?.collection)||data.collection.length>names.length||
      data.collection.some((d,i)=>!catalog.valid(d)||d.chest!==i+1)||
      (data.worn&&!catalog.valid(data.worn)))throw Error('collection');
    pool=data;fighter.costume_v323=data.worn;loading=false;sync();
    if(action==='open'){
     const drop=pool.collection.find(d=>d.chest===chest);
     if(!drop)throw Error('missing');
     pick=drop.design;animate();
    }else{
     pick=action==='remove'?null:pool.worn?.design||(pool.collection.length===names.length?pool.collection[0].design:null);
     if(action==='remove'){close();return;}
     render(action==='wear'?catalog.designs[pick]+' kuşanıldı.':'');
    }
   }catch(e){
    if(current!==session)return;
    loading=false;pool=null;pick=null;render('Kayıt doğrulanamadı. Tekrar deneyerek koleksiyonunu kontrol et.');
   }finally{clearTimeout(abort);}
  }
  function close(){
   ++session;request?.abort();clearTimeout(timeout);animating=false;loading=false;
   restoreCanvas();dialog.close();refresh();trigger.focus({preventScroll:true});
  }
  trigger.onclick=()=>{
   if(!canOpen()||dialog.open)return;
   ++session;fighter=selected();pick=null;pool=null;
   dialog.showModal();render();run('state');
  };
  part('close').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  open.onclick=()=>pool?run('open',pool.collection.length+1):run('state');
  apply.onclick=()=>run('wear',owned(pick)?.chest);
  check.onchange=()=>check.checked?run('wear',owned(pick)?.chest):run('remove');
  again.onclick=()=>{if(!animating&&!loading&&owned(pick))animate();};
  skip.onclick=reveal;
  return {sync,viewing:()=>dialog.open&&canvas.parentNode===place,
   previewLook:()=>dialog.open&&canvas.parentNode===place?(owned(pick)||{design:pick,tier:0}):null};
 }
 root.CostumeChestV323=Object.freeze({mount});
})(globalThis);
