const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),asset='assets/armor-v301/centurion_guard.glb';
function readGLB(file){const b=fs.readFileSync(file),size=b.readUInt32LE(12);return{b,size,json:JSON.parse(b.subarray(20,20+size))};}
function untextured(file){const{b,size,json}=readGLB(file);json.materials=(json.materials||[]).map(m=>({name:m.name}));json.images=[];json.textures=[];const raw=JSON.stringify(json),j=Buffer.from(raw.padEnd(Math.ceil(Buffer.byteLength(raw)/4)*4,' ')),tail=b.subarray(20+size),out=Buffer.alloc(20+j.length+tail.length);b.copy(out,0,0,12);out.writeUInt32LE(out.length,8);out.writeUInt32LE(j.length,12);out.writeUInt32LE(0x4e4f534a,16);j.copy(out,20);tail.copy(out,20+j.length);return out.buffer.slice(out.byteOffset,out.byteOffset+out.byteLength);}
function runtime(failArmor=false){const calls=[],warnings=[];const c=vm.createContext({console:{log(){},warn(...a){warnings.push(a)},error:console.error},TextDecoder,TextEncoder,URL,Blob,ArrayBuffer,Uint8Array,Float32Array,Uint16Array,Uint32Array,fetch,self:{},setTimeout,clearTimeout,Image:class{set src(s){queueMicrotask(()=>this.onload())}},document:{baseURI:'http://localhost/',createElement(){return{width:1024,height:1024,getContext(){return{drawImage(){}}}}}},ArenaAssetLoad:async url=>{calls.push(url);if(failArmor&&url.includes('centurion_guard'))throw Error('offline');return untextured(path.join(root,url.split('?')[0]));}});
 for(const f of ['owner-three-r160.js','owner-avatar.js','special-staff-people-v284.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c);return{c,calls,warnings};}
function meshes(g){const list=[];g.traverse(o=>{if(o.isMesh)list.push(o);});return list;}
test('Centurion delivery meets measured static mesh budget and stays self-contained',()=>{
 const{b,json}=readGLB(path.join(root,asset)),report=JSON.parse(fs.readFileSync(path.join(root,'assets/armor-v301/centurion-guard-report.json')));
 const triangles=json.meshes.reduce((sum,m)=>sum+m.primitives.reduce((s,p)=>s+json.accessors[p.indices??p.attributes.POSITION].count/3,0),0);
 assert.equal(triangles,report.outputTriangles);assert.ok(triangles<6500);assert.ok(b.length<3500000);assert.equal(json.meshes.length,1);assert.equal(json.materials.length,1);assert.equal(json.skins?.length||0,0);assert.equal(json.animations?.length||0,0);assert.ok(json.images.every(i=>i.bufferView!==undefined&&!i.uri));
});
test('only Marcus loads armor once; clones share geometry and every stationed mesh stays static',async()=>{
 const{c,calls}=runtime();assert.equal(calls.length,0);const trainer=await c.LudusSpecialPeople.model('trainer');assert.equal(calls.filter(s=>s.includes('centurion_guard')).length,0);assert.ok(meshes(trainer).some(o=>o.name==='OwnerWhiteTunic'));
 const[a,b]=await Promise.all([c.LudusSpecialPeople.model('guard'),c.LudusSpecialPeople.model('guard')]);assert.equal(calls.filter(s=>s.includes('centurion_guard')).length,1);assert.equal(a.userData.height,1.9);assert.equal(a.userData.armorModel,'centurion_guard');assert.notEqual(a,b);
 assert.ok(a.getObjectByName('MarcusCenturionArmor'));for(const name of ['OwnerWhiteTunic','OwnerSandals','Hair_crop'])assert.equal(a.getObjectByName(name),undefined);for(const name of ['OwnerSkin','OwnerEyes','Beard_full','Brow_straight'])assert.ok(a.getObjectByName(name));
 for(const m of meshes(a)){assert.ok(!m.isSkinnedMesh);assert.equal(m.geometry.attributes.skinWeight,undefined);assert.equal(m.geometry.attributes.skinIndex,undefined);assert.equal(Object.keys(m.geometry.morphAttributes).length,0);assert.ok(Array.from(m.geometry.attributes.position.array).every(Number.isFinite));}
 const armor=meshes(a.getObjectByName('MarcusCenturionArmor'))[0],other=meshes(b.getObjectByName('MarcusCenturionArmor'))[0];assert.equal(armor.geometry,other.geometry);assert.equal(armor.material,other.material);a.position.x=2;assert.equal(b.position.x,0);
 const box=new c.THREE.Box3().setFromObject(b);assert.ok(box.min.y>=-.02&&box.min.y<.05);assert.ok(box.max.y>1.9&&box.max.y<2.1);assert.ok(box.max.x-box.min.x<.85);
 assert.equal(trainer.userData.armorModel,undefined);
});
test('an unavailable armor download preserves Marcus and his existing clothes',async()=>{
 const{c,warnings}=runtime(true),guard=await c.LudusSpecialPeople.model('guard');assert.equal(guard.userData.armorModel,undefined);for(const name of ['OwnerWhiteTunic','OwnerSandals','Hair_crop','OwnerSkin'])assert.ok(guard.getObjectByName(name));assert.equal(warnings.filter(w=>String(w[0]).includes('Kapı muhafızı')).length,1);
});
