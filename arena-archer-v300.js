/* Mission archers share the existing gladiator and CC0 KayKit bow clips.
 * No new body mesh or animation download. See ANIMATION_ASSETS.md. */
(function(root){
'use strict';
const mode='archers',selectionKey='colosseum:archer-practice:v300';
const C=Object.freeze({range:19,speed:18,draw:.65,hold:.18,release:.24,recover:.32,cost:12,damage:24,maxArrows:24});
const releaseAt=C.draw+C.hold,duration=releaseAt+C.release+C.recover;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const angle=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const roles=Object.freeze({enemy:'Düşman okçu',ally:'Müttefik okçu'});

function prepareSelection(storage,role,gladiator,items){
 if(!own(roles,role)||!gladiator?.class||!Array.isArray(items))throw Error('Okçu görevini ve gladyatörü seç.');
 storage.setItem(selectionKey,JSON.stringify({role,gladiator,items}));
}
function practiceTicket(storage,classes){
 try{
  const s=JSON.parse(storage.getItem(selectionKey)||'null');
  if(!own(roles,s?.role)||!own(classes,s?.gladiator?.class)||!Array.isArray(s.items))return null;
  return {mode:'4x5',archerPractice:s.role,snapshot:{gladiator:s.gladiator,items:s.items}};
 }catch{return null;}
}
function equip(f,options={}){
 Object.assign(f,{archerV300:true,archer:true,pitBow:false,name:options.name||'Sagittarius',
  hp:options.hp??90,maxHp:options.hp??90,weapon:null,offhand:null,leftGear:null,shield:false,
  helmet:false,chest:false,greaves:false,shoulders:false,spareSword:false,
  equipment:{},itemPowerSlots:{},itemStats:{},attackBonus:1,defenseBonus:1,
  pendingArrowV300:null,nextArrowV300:0,bowDrawUntil:0,bowReleaseUntil:0,
  stamina:100,maxStamina:100,action:'idle',timer:0,cooldown:options.delay??.8});
 return f;
}
function setupPractice(combat,role){
 if(!own(roles,role))throw Error('Geçersiz okçu görevi.');
 const roster=combat.fighters.slice(0,role==='ally'?4:2);
 if(roster.length<(role==='ally'?4:2))throw Error('Okçu görevi için savaşçı kadrosu eksik.');
 combat.fighters=roster;combat.allowDrops=false;
 Object.assign(roster[0],{x:0,z:5,angle:Math.PI,team:0});
 const archer=equip(roster[1],{name:role==='ally'?'Titus · Okçu':'Sagittarius · Okçu'});
 Object.assign(archer,{x:role==='ally'?-2.5:0,z:role==='ally'?6:-6,angle:role==='ally'?Math.PI:0,team:role==='ally'?0:1});
 if(role==='ally')for(const [i,f]of roster.entries())if(i>1){
  Object.assign(f,{team:1,x:i===2?-2:2,z:-4-(i-2)*2,angle:0,name:i===2?'Varro':'Drusus',
   hp:95,maxHp:95,shield:false,offhand:null,leftGear:null,weapon:'gladius',helmet:false,
   chest:false,greaves:false,shoulders:false,cooldown:.7+(i-2)*.3});
 }
 return combat;
}

function origin(f){
 const s=Math.sin(f.angle),c=Math.cos(f.angle);
 return {x:f.x+.28*c+.5*s,y:1.35+(f.navHeight||0),z:f.z-.28*s+.5*c};
}
function volumes(f){
 if(f.animal&&root.ArenaAnimalsV298)return root.ArenaAnimalsV298.volumes(f).map(v=>({region:v.key,...v.point,r:v.radius}));
 return ['head','chest','leftLeg','rightLeg'].map(region=>({region,...root.ArenaMotion.target(f,region)}));
}
function sphereDistance(start,dir,point,r){
 const x=start.x-point.x,y=start.y-point.y,z=start.z-point.z;
 const b=x*dir.x+y*dir.y+z*dir.z,d=b*b-x*x-y*y-z*z+r*r;
 if(d<0||-b+Math.sqrt(d)<0)return Infinity;
 return Math.max(0,-b-Math.sqrt(d));
}
function boxDistance(start,dir,box){
 let near=0,far=Infinity;
 for(const axis of ['x','y','z']){
  const lo=box['min'+axis.toUpperCase()]??-Infinity,hi=box['max'+axis.toUpperCase()]??Infinity;
  if(Math.abs(dir[axis])<1e-8){if(start[axis]<lo||start[axis]>hi)return Infinity;continue;}
  const a=(lo-start[axis])/dir[axis],b=(hi-start[axis])/dir[axis];
  near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
  if(near>far)return Infinity;
 }
 return near;
}
function trace(combat,owner,start,dir,length,options={}){
 const radius=options.radius??17.1;
 let distance=length,hit=null,region=null,wall=false;
 const horizontal=dir.x*dir.x+dir.z*dir.z,projection=start.x*dir.x+start.z*dir.z;
 if(Math.hypot(start.x,start.z)>=radius){distance=0;wall=true;}
 else if(horizontal>1e-10){
  const disc=projection*projection-horizontal*(start.x*start.x+start.z*start.z-radius*radius);
  const t=(-projection+Math.sqrt(Math.max(0,disc)))/horizontal;
  if(t>=0&&t<=distance){distance=t;wall=true;}
 }
 if(dir.y<0){const t=(.035-start.y)/dir.y;if(t>=0&&t<=distance){distance=t;wall=true;}}
 for(const obstacle of options.obstacles||[]){const t=boxDistance(start,dir,obstacle);if(t<=distance){distance=t;wall=true;}}
 for(const f of combat.fighters){
  if(f.id===owner||f.hp<=0||f.pitWaiting)continue;
  for(const p of volumes(f)){
   const t=sphereDistance(start,dir,p,p.r+.025);
   if(t<distance){distance=t;hit=f;region=p.region;wall=false;}
  }
 }
 const shooter=combat.fighters.find(f=>f.id===owner);
 return {distance,hit,region,wall,enemy:!!hit&&!!shooter&&combat.enemy(shooter,hit),
  point:{x:start.x+dir.x*distance,y:start.y+dir.y*distance,z:start.z+dir.z*distance}};
}
function aim(combat,f,target){
 const start=origin(f),p=target?root.ArenaMotion.target(target,'chest'):{x:start.x+Math.sin(f.angle)*C.range,y:start.y,z:start.z+Math.cos(f.angle)*C.range};
 const delta={x:p.x-start.x,y:p.y-start.y,z:p.z-start.z},length=Math.hypot(delta.x,delta.y,delta.z)||1;
 const dir={x:delta.x/length,y:delta.y/length,z:delta.z/length};
 return {start,dir,...trace(combat,f.id,start,dir,C.range,combat.archeryV300?.options)};
}
function face(f,target,dt){
 const d=Math.hypot(target.x-f.x,target.z-f.z);
 const heading=Math.atan2(target.x-f.x,target.z-f.z)-Math.asin(clamp(.28/Math.max(.3,d),-1,1));
 f.angle+=clamp(angle(heading,f.angle),-dt*4.5,dt*4.5);
 return Math.abs(angle(heading,f.angle));
}
function shoot(combat,f,target){
 const state=combat.archeryV300;
 if(!state||state.paused||combat.finished||!f?.archerV300||f.hp<=0||f.action!=='idle'||f.cooldown>0||
    f.stunUntil>combat.time||f.nextArrowV300>combat.time||f.stamina<C.cost||state.arrows.length>=C.maxArrows)return false;
 target=target||combat.nearest(f,C.range);
 if(!combat.enemy(f,target))return false;
 const q=aim(combat,f,target);
 if(!q.enemy)return false;
 f.stamina-=C.cost;f.regenDelay=.9;f.blocking=false;
 Object.assign(f,{action:'bowshot',timer:0,duration,pendingArrowV300:{dir:q.dir,target:target.id},
  nextArrowV300:combat.time+duration+.64,bowDrawUntil:0,bowReleaseUntil:0,lastAttack:combat.time});
 combat.emit('bowdraw',{id:f.id,target:target.id});
 return true;
}
function botStep(combat,f,dt){
 const target=combat.nearest(f,C.range+8);if(!target)return;
 f.target=target.id;
 const dx=target.x-f.x,dz=target.z-f.z,d=Math.hypot(dx,dz)||1;
 const error=face(f,target,dt),q=aim(combat,f,target);
 const radial=d<5.2?-1:d>12?1:0,blocked=!q.enemy;
 if(radial||blocked){
  const side=(f.id%2?1:-1)*(blocked?.72:0),speed=2.05*(f.speedBonus||1);
  const mx=dx/d*radial+dz/d*side,mz=dz/d*radial-dx/d*side,n=Math.max(1,Math.hypot(mx,mz));
  f.x+=mx/n*speed*dt;f.z+=mz/n*speed*dt;f.move=.48;
  combat.bound(f,(combat.archeryV300.options.radius??17.1)-.6);
 }
 if(d>2.1&&d<C.range-1&&error<.08&&q.enemy)shoot(combat,f,target);
}
function clear(combat){
 if(combat.archeryV300)combat.archeryV300.arrows.length=0;
 for(const f of combat.fighters){f.pendingArrowV300=null;f.bowDrawUntil=f.bowReleaseUntil=0;}
}
function install(combat,options={}){
 if(combat._archeryInstalledV300){combat.archeryV300.options={...combat.archeryV300.options,...options};return combat;}
 const original=Object.fromEntries(['reset','attack','special','canBlock','canPickup','botStep','tick'].map(k=>[k,combat[k]]));
 const fresh=()=>({arrows:[],serial:0,paused:false,options:{radius:17.1,...options}});
 combat.archeryV300=fresh();combat._archeryInstalledV300=true;
 combat.reset=function(...args){clear(this);const result=original.reset.apply(this,args);this.archeryV300=fresh();return result;};
 combat.attack=function(id,...args){const f=this.fighters[id];return f?.archerV300?shoot(this,f):original.attack.call(this,id,...args);};
 combat.special=function(id=0,...args){return this.fighters[id]?.archerV300?false:original.special.call(this,id,...args);};
 combat.canBlock=function(f){return f.archerV300?false:original.canBlock.call(this,f);};
 combat.canPickup=function(f,d){return f.archerV300?false:original.canPickup.call(this,f,d);};
 combat.botStep=function(f,dt){return f.archerV300?botStep(this,f,dt):original.botStep.call(this,f,dt);};
 combat.tick=function(dt,input={}){
  const state=this.archeryV300;
  if(this.finished){clear(this);return;}
  if(state.paused||!Number.isFinite(dt)||dt<=0)return;
  dt=clamp(dt,0,.05);original.tick.call(this,dt,input);
  if(this.finished){clear(this);return;}
  for(const f of this.fighters){
   if(!f.pendingArrowV300)continue;
   if(f.hp<=0||f.action!=='bowshot'||f.stunUntil>this.time){f.pendingArrowV300=null;continue;}
   if(f.timer>=releaseAt){
    const start=origin(f),pending=f.pendingArrowV300;
    state.arrows.push({id:++state.serial,owner:f.id,...start,origin:start,dir:pending.dir,remaining:C.range});
    f.pendingArrowV300=null;
    this.emit('bowshot',{id:f.id,target:pending.target,point:start});
   }
  }
  for(const arrow of state.arrows){
   const step=Math.min(arrow.remaining,C.speed*dt),q=trace(this,arrow.owner,arrow,arrow.dir,step,state.options);
   Object.assign(arrow,q.point);arrow.remaining-=step;
   if(!q.hit&&!q.wall)continue;
   arrow.remaining=0;
   let surface=q.hit?'ally':'ground';
   if(q.enemy){
    const shooter=this.fighters.find(f=>f.id===arrow.owner),victim=q.hit;
    const eventStart=this.events.length;
    const source={...shooter,x:arrow.origin.x,z:arrow.origin.z,action:'bowshot',attackRegion:q.region,_meleeContact:false,_shieldContact:false};
    if(victim.action==='dodge'&&victim.timer<.37){
     if(victim.id===0)this.stats.dodges++;
     this.emit('evade',{id:victim.id,source:source.id});surface='miss';
    }else if(this.guard(source,victim,false,q.point))surface='shield';
    else{
     if(this.damageProjectileV10)this.damageProjectileV10(source,victim,{kind:'bow'},C.damage,q.region,false,q.point);
     else{source.itemProjectile=true;this.damage(source,victim,C.damage,q.region,false,q.point);}
     surface='flesh';
    }
    for(let i=eventStart;i<this.events.length;i++)if(['hit','block','parry'].includes(this.events[i].type))this.events[i].projectile='arrow';
   }
   this.emit('arrowimpact',{id:q.hit?.id??arrow.owner,source:arrow.owner,target:q.hit?.id??null,point:q.point,surface});
  }
  state.arrows=state.arrows.filter(a=>a.remaining>0);
 };
 return combat;
}

function authoredChoice(f){
 if(!f.archerV300||f.hp<=0||f.action!=='bowshot')return null;
 if(f.timer<releaseAt)return ['bowDraw',clamp(f.timer/C.draw),1];
 const age=f.timer-releaseAt;
 return ['bowRelease',clamp(age/C.release),1-smooth((age-C.release)/C.recover)];
}
function drawWeight(f){
 if(f.hp<=0||f.action!=='bowshot')return 0;
 return smooth(f.timer/C.draw)*(1-smooth((f.timer-releaseAt)/.075));
}
function makeArrow(T){
 const group=new T.Group(),wood=new T.MeshStandardMaterial({color:0xb99a69,roughness:.85}),metal=new T.MeshStandardMaterial({color:0x72787b,metalness:.65,roughness:.4});
 const shaft=new T.CylinderGeometry(.008,.008,.72,5);shaft.rotateX(Math.PI/2);
 const tip=new T.ConeGeometry(.025,.085,4);tip.rotateX(Math.PI/2);tip.translate(0,0,.40);
 group.add(new T.Mesh(shaft,wood),new T.Mesh(tip,metal));
 const feather=new T.MeshStandardMaterial({color:0xbcb39a,roughness:1,side:T.DoubleSide});
 const vane=new T.PlaneGeometry(.065,.14);vane.rotateX(Math.PI/2);vane.translate(0,0,-.28);
 for(let i=0;i<2;i++){const m=new T.Mesh(vane,feather);m.rotation.z=i*Math.PI/2;group.add(m);}
 return group;
}
function makeBow(T){
 const bow=new T.Group(),points=[];
 for(let i=0;i<=28;i++){const y=-.63+i/28*1.26;points.push(new T.Vector3(0,y,-.16*(y/.63)**2+.04*Math.sin(y/.63*Math.PI)));}
 const wood=new T.MeshStandardMaterial({color:0x7d512b,roughness:.84});
 bow.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),28,.021,7,false),wood));
 bow.add(new T.Mesh(new T.CylinderGeometry(.029,.029,.18,10),new T.MeshStandardMaterial({color:0x3f3326,roughness:1})));
 const string=new T.Line(new T.BufferGeometry().setFromPoints([points[0],new T.Vector3(),points.at(-1)]),new T.LineBasicMaterial({color:0xded0ac}));
 bow.add(string);bow.userData.string=string;
 const arrow=makeArrow(T);bow.add(arrow);bow.userData.arrow=arrow;
 bow.traverse(o=>{if(o.isMesh)o.castShadow=true;});return bow;
}
function pose(f,m,time,reach){
 if(!f.archerV300)return;
 const T=root.THREE;
 if(!m.archerBowV300){m.archerBowV300=makeBow(T);m.offhandAnchor.add(m.archerBowV300);m.archerMathV300={q:new T.Quaternion(),r:new T.Quaternion(),axis:new T.Vector3(1,0,0)};}
 const bow=m.archerBowV300,arrow=bow.userData.arrow,weight=drawWeight(f),attr=bow.userData.string.geometry.attributes.position;
 attr.setXYZ(1,0,0,-.36*weight);attr.needsUpdate=true;
 arrow.visible=f.hp>0&&f.action==='bowshot'&&f.timer<releaseAt;
 arrow.position.set(0,0,.36-.36*weight);
 if(f.hp<=0||['hurt','stunned','knocked','dodge','evade'].includes(f.action))return;
 const math=m.archerMathV300,anchor=m.offhandAnchor;
 const shooting=f.action==='bowshot',carry=shooting?1:.32,grip={x:.28,y:1.05+.30*carry,z:.32+.18*carry};
 const point=root.ArenaAnatomy.grip(m,true,{grip,dir:{x:0,y:1,z:0}},reach,0);
 anchor.position.copy(anchor.parent.worldToLocal(point));
 anchor.quaternion.copy(anchor.parent.getWorldQuaternion(math.q).invert().multiply(m.root.getWorldQuaternion(math.r)));
 anchor.visible=true;
 if(shooting)reach(m,false,{x:.20-.08*weight,y:1.35+.02*weight,z:.46-.36*weight});
 for(const i of [1,2,3]){
  const bone=m.bones['LeftHandIndex'+i],rest=m.rest.get('LeftHandIndex'+i);
  if(bone&&rest)bone.quaternion.copy(rest.q).multiply(math.q.setFromAxisAngle(math.axis,.85));
 }
 m.root.updateMatrixWorld(true);
}
function disposeObject(object){
 const geometries=new Set(),materials=new Set();
 object.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])materials.add(m);});
 object.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
function disposeModel(m){if(m.archerBowV300){disposeObject(m.archerBowV300);delete m.archerBowV300;delete m.archerMathV300;}}
function view(T,scene){
 const arrows=new Map(),up=new T.Vector3(0,0,1),direction=new T.Vector3();
 return {
  update(combat,visible=true){
   const state=combat.archeryV300,live=visible&&!combat.finished?state?.arrows||[]:[],ids=new Set(live.map(a=>a.id));
   for(const [id,model]of arrows)if(!ids.has(id)){disposeObject(model);arrows.delete(id);}
   for(const a of live){let model=arrows.get(a.id);if(!model){model=makeArrow(T);scene.add(model);arrows.set(a.id,model);}model.position.set(a.x,a.y,a.z);model.quaternion.setFromUnitVectors(up,direction.set(a.dir.x,a.dir.y,a.dir.z).normalize());}
  },
  dispose(){for(const model of arrows.values())disposeObject(model);arrows.clear();},
  get count(){return arrows.size;}
 };
}
const api={mode,roles,selectionKey,prepareSelection,practiceTicket,setupPractice,equip,install,shoot,aim,trace,origin,clear,
 authoredChoice,drawWeight,pose,view,disposeModel,constants:Object.freeze({...C,releaseAt,duration})};
root.ArenaArcherV300=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
