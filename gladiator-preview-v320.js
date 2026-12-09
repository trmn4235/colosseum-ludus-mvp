/* Actual rig preview for the appearance editor; no account or battle requests. */
var GladiatorPreviewV320 = (() => {
 'use strict';
 function create({canvas,appearance,onReady=()=>{},onError=()=>{},T=globalThis.THREE,api=globalThis.GladiatorAppearance,engine=globalThis.ImportedGladiator}){
  let desired=api?.normalize(appearance),model,renderer,scene,camera,fighter,frame=0,disposed=false,view='body',rotation=.16,helmet=false,last=0,ready=false;
  const objects=[];
  function size(){const r=canvas.getBoundingClientRect(),width=Math.max(1,Math.round(r.width||320)),height=Math.max(1,Math.round(r.height||400));if(canvas.width!==Math.round(width*renderer.getPixelRatio())||canvas.height!==Math.round(height*renderer.getPixelRatio()))renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}
  function draw(time=0){
   if(disposed||!ready)return;
   size();const dt=last?Math.min(.05,Math.max(0,(time-last)/1000)):1/60;last=time;
   fighter.appearance=desired;fighter.angle=rotation;fighter.helmet=!!helmet;fighter.helmetModel=typeof helmet==='string'?helmet:'roman';
   engine.animate(fighter,model,time/1000,dt);model.teamMark.visible=false;
   const head=model.bones.Head.getWorldPosition(new T.Vector3());
   if(view==='face'){camera.position.set(0,head.y+.10,1.35);camera.lookAt(0,head.y+.10,.02);}
   else{const distance=Math.max(4.5,2.5/Math.max(.5,camera.aspect));camera.position.set(0,1.13,distance);camera.lookAt(0,1.08,0);}
   renderer.render(scene,camera);
  }
  function tick(time){if(disposed)return;frame=requestAnimationFrame(tick);if(!document.hidden)draw(time);}
  const loaded=(async()=>{
   if(!T||!api||!engine||!canvas)throw Error('Gladyatör önizlemesi hazırlanamadı.');
   renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
   scene=new T.Scene();scene.background=new T.Color('#e9e4db');camera=new T.PerspectiveCamera(30,1,.05,30);
   scene.add(new T.HemisphereLight(0xfff7e7,0x818b96,2.1));
   const key=new T.DirectionalLight(0xfff5df,2.7);key.position.set(2,3,4);scene.add(key);
   const fill=new T.DirectionalLight(0xd8e6ff,1.25);fill.position.set(-3,2,1);scene.add(fill);
   const rim=new T.DirectionalLight(0xffffff,1.4);rim.position.set(0,3,-3);scene.add(rim);
   const floor=new T.Mesh(new T.CircleGeometry(1.2,48),new T.MeshBasicMaterial({color:0xd8d1c5}));floor.rotation.x=-Math.PI/2;floor.position.y=-.015;scene.add(floor);objects.push(floor);
   if(!engine.loaded)await engine.load(()=>{});
   if(disposed)return;
   model=api.create(engine,320000,'murmillo',desired);scene.add(model.root);
   fighter={id:320000,type:'murmillo',team:0,x:0,z:0,angle:rotation,hp:100,maxHp:100,action:'idle',timer:0,duration:1,move:0,walk:0,blocking:false,guardFlash:0,reaction:0,flash:0,deadTime:0,shieldHeldBy:null,weapon:null,offhand:null,leftGear:null,shield:false,helmet:false,chest:false,shoulders:false,greaves:false,netBusy:false,appearance:desired};
   ready=true;draw(0);onReady();frame=requestAnimationFrame(tick);
  })().catch(error=>{if(!disposed)onError(error);throw error;});
  loaded.catch(()=>{});
  function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);if(model)engine.dispose(model);for(const object of objects){object.geometry.dispose();object.material.dispose();}renderer?.dispose();}
  return {
   ready:loaded,
   async setAppearance(value){if(disposed)throw Error('Önizleme kapalı.');desired=api.normalize(value);await loaded;if(disposed)throw Error('Önizleme kapalı.');draw(last);return api.normalize(desired);},
   setView(value){view=value==='face'?'face':'body';if(ready)draw(last);},
   rotate(delta){rotation+=Number(delta)||0;if(ready)draw(last);},
   setHelmet(value){helmet=value===true||typeof value==='string'?value:false;if(ready)draw(last);},
   dispose
  };
 }
 return {create};
})();
if(typeof module!=='undefined')module.exports=GladiatorPreviewV320;
