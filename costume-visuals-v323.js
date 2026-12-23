/* Arena costume previews. Only the rig sees the shadow loadout. No inputs to
   combat math, loot, inventory, trades or server turn submissions. */
(function(root){
 'use strict';
 const designs=Object.freeze({samurai:'Samuray Kuro',kipcak:'Kıpçak'});
 const grades=[
  ['Standart','%55','#dfd8c8',0x8e252b],['Nadir','%27','#79bfff',0x2159a1],
  ['Destansı','%12','#c99fff',0x843aae],['Efsanevi','%5','#ffb160',0xde7628],
  ['Mitolojik','%0,9','#ff8481',0xe51d36],['İmparatorluk','%0,1','#ffe596',0xffc948]
 ];
 const valid=o=>!!o&&Object.hasOwn(designs,o.design)&&Number.isInteger(o.tier)&&o.tier>=0&&o.tier<grades.length;
 const outfits=new WeakMap(), finishes=new WeakMap(), painted=new WeakMap(), original=new WeakMap();
 function bind(f,outfit){
  if(!valid(outfit)){outfits.delete(f);return;}
  // Delegate movement, weapon, hit and team changes to the actual actor.
  const view=Object.assign(Object.create(f),{costume323:{design:outfit.design,tier:outfit.tier},
   helmet:true,helmetModel:outfit.design==='kipcak'?'kipcak_helmet':'kuro_helmet',
   chest:true,chestModel:'kuro_chest',shoulders:true,shoulderModel:'kuro_manica',
   greaves:true,greaveModel:'kuro_greaves'});
  outfits.set(f,view);
 }
 const view=f=>outfits.get(f)||f;
 function finish(source,look){
  const base=original.get(source)||source;
  if(!look||!base.color)return base;
  const kip=look.design==='kipcak',name=base.name,key=look.design+look.tier;
  let dye;
  if(/oxblood|cord/i.test(name))dye=kip&&look.tier===0?0x14636b:grades[look.tier][3];
  else if(look.tier===5&&/burnished|etched/i.test(name))dye=0xffd068;
  else if(kip&&/urushi/i.test(name))dye=0x685045;
  else if(kip&&/gold/i.test(name))dye=0xc38b49;
  else if(kip&&/burnished/i.test(name))dye=0x9dabaa;
  else if(kip&&/midnight/i.test(name))dye=0x314342;
  if(dye===undefined)return base;
  if(!painted.has(base))painted.set(base,new Map());
  const variants=painted.get(base);
  if(!variants.has(key)){
   const mat=base.clone();mat.color.setHex(dye);
   if(kip&&/urushi/i.test(name)){mat.metalness=.22;mat.roughness=.65;}
   original.set(mat,base);variants.set(key,mat);
  }
  return variants.get(key);
 }
 const pieces=['helmet','chest','armUpper','armFore','kuroUpperL','kuroForeL','kuroThighL','kuroThighR',
   'Leftgreave','Rightgreave','LeftTabi322','RightTabi322'];
 function paint(m,f){
  const look=f.costume323,last=finishes.get(m);
  if(!last&&!look)return;
  if(last&&last.rev===m.gearRevisionV84&&last.look===look)return;
  for(const slot of pieces)m.gear[slot]?.group.traverse(o=>{
   if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(x=>finish(x,look)):finish(o.material,look);
  });
  if(look)finishes.set(m,{rev:m.gearRevisionV84,look});else finishes.delete(m);
 }

 // Original temporary steppe helm. Same head coordinates as the fitted Kuro
 // helmet. Batch the ribs, mail, cheek guards, nose piece and plume by metal.
 let cap;
 function kipcak(T){
  if(cap)return cap;
  cap=new T.Group();cap.name='Kıpçak';cap.userData.catalogId='kipcak_helmet';
  const parts=new Map(),metal=(name,color,metalness,roughness)=>new T.MeshStandardMaterial({
   name:'Kıpçak · '+name,color,metalness,roughness,side:T.DoubleSide});
  const steel=metal('etched steel',0x718082,.75,.37),brass=metal('gold',0xd5a254,.8,.3),
   leather=metal('leather',0x3f2520,.09,.79),cloth=metal('cord',0x18696b,.08,.72),
   mail=metal('mail',0x3c4042,.6,.54),dark=metal('inlay',0x251911,.3,.49);
  const tau=2*Math.PI;
  function add(geometry,material){
   const geom=geometry.index?geometry.toNonIndexed():geometry;
   if(!parts.has(material))parts.set(material,{position:[],normal:[]});
   for(const k of ['position','normal'])parts.get(material)[k].push(...geom.attributes[k].array);
   geom.dispose();if(geom!==geometry)geometry.dispose();
  }
  function shell(profile,mat,start=0,span=tau){
   const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),36,start,span);
   add(geo.scale(.001,.001,.00113).translate(0,0,-.006),mat);
  }
  function tube(points,radius,mat,steps=10){
   const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a).multiplyScalar(.001)));
   add(new T.TubeGeometry(curve,steps,radius/1000,6,false),mat);
  }
  function stud(x,y,z,size,mat){
   add(new T.SphereGeometry(size*.001,8,5).translate(x*.001,y*.001,z*.001),mat);
  }
  shell([[113,4],[112,50],[97,97],[73,135],[38,173],[13,209],[1,224]],steel);
  shell([[112,5],[117,8],[117,40],[112,43]],leather);
  for(const y of [7,38])shell([[115,y-3],[119,y],[115,y+3]],brass);
  for(let i=0;i<12;i++){
   const a=i*tau/12;
   tube([[113,40],[98,98],[74,136],[39,174],[12,210]].map(([r,y])=>[r*Math.sin(a),y,r*1.13*Math.cos(a)-6]),2.5,brass);
   for(const t of [a,a+tau/24])stud(118*Math.sin(t),22,133*Math.cos(t)-6,4,brass);
  }
  // Split aventail leaves the face and the eyes unobstructed.
  shell([[132,-148],[128,-87],[117,-12],[116,12]],mail,.74,tau-1.48);
  for(let i=0;i<11;i++){
   const y=-138+i*13,r=134-i*1.55;
   shell([[r,y-3],[r+1,y],[r,y+3]],i===0?brass:steel,.74,tau-1.48);
  }
  for(const side of [-1,1]){
   tube([[side*79,10,93],[side*83,-53,101],[side*90,-145,104]],5,brass);
   tube([[side*6,4,131],[side*29,5,126],[side*71,-7,102]],6,dark);
   tube([[side*3,-85,161],[side*22,-83,156],[side*47,-95,143],[side*64,-91,128]],5,leather);
  }
  tube([[0,37,130],[0,-9,138],[0,-65,161],[0,-76,159]],8,brass);
  stud(0,22,129,17,brass);stud(0,22,140,10,cloth);
  shell([[27,188],[18,214],[15,229],[1,236]],brass);
  for(let i=-3;i<=3;i++)tube([[0,225,0],[i*3,255,-34],[i*6,245,-104],[i*8,191,-141],[i*6,146,-149]],5,i%2?cloth:dark);
  for(const [mat,data] of parts){
   const geo=new T.BufferGeometry();
   for(const k of ['position','normal'])geo.setAttribute(k,new T.Float32BufferAttribute(data[k],3));
   const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;cap.add(mesh);
  }
  return cap;
 }
 root.ArenaCostumeV323=Object.freeze({designs,grades,valid,bind,view,paint,kipcak});
})(globalThis);
