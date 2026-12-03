'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const threeSource=read('owner-three-r160.js'),skylineSource=read('ludus-skyline-v311.js'),html=read('ludus.html');

function fixture({failSky=false,failCard=false,invalidCard=false,failModel=false}={}){
 const ctx=vm.createContext({console:{warn(){}}});vm.runInContext(threeSource,ctx);
 const T=ctx.THREE,requests=[],textures=[];
 T.TextureLoader=class{load(file,ok,progress,error){
  requests.push(file);const sky=file.includes('rome-clear-sky');
  if(sky?failSky:failCard){queueMicrotask(()=>error(Error('offline')));return;}
  const texture=new T.Texture();texture.image=sky?{width:4096,height:2048}:{width:invalidCard?1:280,height:88};texture.addEventListener('dispose',()=>texture.disposed=true);textures.push(texture);queueMicrotask(()=>ok(texture));return texture;
 }};
 T.GLTFLoader=class{load(file,ok,progress,error){
  requests.push(file);queueMicrotask(()=>{if(failModel)return error(Error('offline'));const scene=new T.Group();scene.add(new T.Mesh(new T.BoxGeometry(188,48,156)));ok({scene});});
 }};
 ctx.RomanVisualAssets={material(){}};vm.runInContext(skylineSource,ctx);
 const scene=new T.Scene(),sun=new T.DirectionalLight(),environment=new T.Texture();scene.environment=environment;scene.add(sun);
 const city=ctx.LudusSkyline.create(scene,{capabilities:{getMaxAnisotropy:()=>4}},sun);
 return{ctx,T,scene,sun,environment,city,requests,textures};
}

test('daylight loads one Colosseum card without the old city or a second environment',async()=>{
 const f=fixture();await f.city.ready;
 assert.equal(f.city.mode,'backdrop');assert.deepEqual(Object.keys(f.city.models),['colosseum']);
 assert.equal(f.scene.userData.cityBackdropCards,1);assert.equal(f.scene.backgroundBlurriness,0);
 assert.strictEqual(f.scene.environment,f.environment);assert.equal(f.scene.children.filter(o=>o.isLight).length,1);
 assert.deepEqual(f.requests.sort(),['assets/city/colosseum-silhouette-v311.webp','assets/city/rome-clear-sky-v311.webp']);
 assert.equal(f.city.root.children.filter(o=>o.name==='colosseum').length,1);
 assert.match(html,/<script src="ludus-skyline-v311\.js\?v=revision311"><\/script>/);
 assert.doesNotMatch(html,/<script src="ludus-city-v29\.js/);
});

test('a missing or invalid silhouette falls back only to the Colosseum',async()=>{
 for(const options of [{failCard:true},{invalidCard:true}]){
  const f=fixture(options);await f.city.ready;
  assert.equal(f.city.mode,'3d');assert.deepEqual(Object.keys(f.city.models),['colosseum']);
  assert.deepEqual(f.requests.filter(file=>file.endsWith('revision311')),['colosseum-city-v29.glb?v=revision311']);
  assert.ok(f.requests.every(file=>!/(pantheon|insula|forum|temple|gateway|rome-backdrop)/.test(file)));
  if(options.invalidCard)assert.equal(f.textures.find(t=>t.image.width===1).disposed,true);
  const bounds=new f.T.Box3().setFromObject(f.city.models.colosseum),size=bounds.getSize(new f.T.Vector3());
  assert.equal(size.x,188);assert.equal(size.y,48);assert.equal(size.z,156);
 }
});

test('offline sky and monument failures settle readiness without restoring city clutter',async()=>{
 const f=fixture({failSky:true,failCard:true,failModel:true});await f.city.ready;
 assert.equal(f.city.mode,'unavailable');assert.equal(f.scene.background.isColor,true);
 assert.equal(f.scene.userData.skyLoadError,true);assert.equal(f.scene.userData.colosseumLoadError,true);
 assert.deepEqual(Object.keys(f.city.models),[]);assert.deepEqual(Array.from(f.city.root.children,o=>o.name),['Exterior ground']);
});

// Run the actual architectural calls and follow-camera function using the bundled
// Three math. This checks the raised walls against playable gallery sightlines.
function architecture(f){
 const {ctx,T}=f,parts=[],obstacles=[];
 ctx.part=(mat,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({side:T.DoubleSide}));
  mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.updateMatrixWorld(true);
  parts.push({mat,x,y,z,w,h,d,mesh});
 };
 const start=html.indexOf("part('sand',0,-.15,0,90,.3,90);"),end=html.indexOf('// Door facades',start);
 assert.ok(start>0&&end>start);vm.runInContext(html.slice(start,end),ctx);
 ctx.T=T;ctx.scene=new T.Scene();ctx.materials=Object.fromEntries(['wood','dark','iron','stone','wall'].map(name=>[name,new T.MeshBasicMaterial({side:T.DoubleSide})]));
 const gateStart=html.indexOf('const arch=new T.Shape();'),gateEnd=html.indexOf('for(const x of [-9,-4.5,0,4.5,9])',gateStart);
 assert.ok(gateStart>0&&gateEnd>gateStart);vm.runInContext(html.slice(gateStart,gateEnd),ctx);ctx.scene.updateMatrixWorld(true);
 for(const mesh of ctx.scene.children)parts.push({mesh});
 ctx.cameraBox=(x,y,z,w,h,d)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d));mesh.position.set(x,y,z);mesh.updateMatrixWorld(true);obstacles.push(mesh);
 };
 const cameras=html.indexOf('for(const [x,y,z,w,h,d]of [['),cameraEnd=html.indexOf('for(const x of galleryPosts)',cameras);
 assert.ok(cameras>0&&cameraEnd>cameras);vm.runInContext(html.slice(cameras,cameraEnd),ctx);
 // Include the unchanged gallery roof and slab in visual occlusion.
 for(const mesh of obstacles.slice(3))if(mesh.position.z>8){const copy=mesh.clone();copy.material=new T.MeshBasicMaterial({side:T.DoubleSide});parts.push({mesh:copy});}
 ctx.scene=f.scene;ctx.roomScene=null;ctx.activeRoom=null;ctx.exploring=true;ctx.paused=false;ctx.ownerFacing=0;ctx.ownerVelocity=0;
 ctx.ownerAvatar={root:new T.Group(),appearance:{height:180},animate(){}};f.scene.add(ctx.ownerAvatar.root);
 ctx.player={x:0,y:0,z:0,yaw:0,pitch:-.1};ctx.cameraDistance=3.6;ctx.camera=new T.PerspectiveCamera(58,844/390,.08,5500);
 ctx.followRay=new T.Raycaster();ctx.followTarget=new T.Vector3();ctx.followDirection=new T.Vector3();ctx.followCamera=new T.Vector3();ctx.cameraObstacles=obstacles;
 const followStart=html.indexOf('function followOwner(dt,moving){'),followEnd=html.indexOf('function floorAt(',followStart);
 vm.runInContext(html.slice(followStart,followEnd),ctx);
 return{parts,obstacles};
}

test('one-metre wall rise is symmetric and camera obstruction matches the wall bodies',()=>{
 const f=fixture(),a=architecture(f),walls=a.parts.filter(p=>p.mat==='wall'&&p.z!==12);
 assert.equal(walls.length,5);
 for(const w of walls){assert.ok(Math.abs(w.y+w.h/2-6.6)<1e-9);assert.ok(Math.abs(w.y-w.h/2-(w.x===-6?4.64:0))<1e-9);}
 const sides=walls.filter(w=>Math.abs(w.x)===14);assert.equal(sides.length,2);assert.deepEqual(sides.map(w=>[w.y,w.z,w.w,w.h,w.d]),[...Array(2)].map(()=>[3.3,0,.65,6.6,25]));
 for(const mesh of a.obstacles.slice(0,3)){const b=new f.T.Box3().setFromObject(mesh);assert.ok(Math.abs(b.min.y)<1e-6);assert.ok(Math.abs(b.max.y-6.6)<1e-6);}
 const caps=a.parts.filter(p=>p.mat==='stone'&&p.y>6);assert.equal(caps.length,3);for(const cap of caps)assert.ok(Math.abs(cap.y+cap.h/2-6.75)<1e-9);
});

test('Colosseum roof clears raised coping from left, middle and right upper gallery',async()=>{
 const f=fixture();await f.city.ready;const a=architecture(f),card=f.city.models.colosseum;card.updateMatrixWorld(true);
 const roof=card.localToWorld(new f.T.Vector3(0,card.geometry.parameters.height*.45,0)),ray=new f.T.Raycaster();
 function visible(x,y,z){
  Object.assign(f.ctx.player,{x,y,z,yaw:Math.atan2(x-roof.x,z-roof.z),pitch:-.1});f.ctx.followOwner(.05,false);
  const origin=f.ctx.camera.position,direction=roof.clone().sub(origin);ray.set(origin,direction.clone().normalize());ray.far=direction.length()-.1;
  return{visible:ray.intersectObjects(a.parts.map(p=>p.mesh),false).length===0,camera:origin.toArray()};
 }
 for(const x of [-11,0,10]){const result=visible(x,3.47,8.6);assert.equal(result.visible,true,JSON.stringify({x,...result}));}
 for(const x of [-10,0,10]){const result=visible(x,0,0);assert.equal(result.visible,false,'courtyard should retain its enclosing wall: '+JSON.stringify({x,...result}));}
});
