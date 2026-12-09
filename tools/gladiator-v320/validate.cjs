/* Committed-asset validation: Node only; no Blender, authoring libraries or network. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),report=JSON.parse(fs.readFileSync(path.join(__dirname,'build-report.json')));
const bytes=fs.readFileSync(path.join(root,report.output)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
assert.equal(bytes.length,report.bytes);assert.equal(sha(bytes),report.sha256);assert(bytes.length<9_000_000,'Combined download budget');
const jsonLength=bytes.readUInt32LE(12),gltf=JSON.parse(bytes.subarray(20,20+jsonLength)),bin=bytes.subarray(28+jsonLength);
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},readers={5120:'readInt8',5121:'readUInt8',5122:'readInt16LE',5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'};
function raw(viewId,offset,count,type,width){const view=gltf.bufferViews[viewId],size=sizes[type],stride=view.byteStride||size*width,start=(view.byteOffset||0)+offset;assert(start+Math.max(0,count-1)*stride+size*width<=bin.length);return Array.from({length:count},(_,i)=>Array.from({length:width},(_,j)=>bin[readers[type]](start+i*stride+j*size)));}
function data(id){const a=gltf.accessors[id],width=widths[a.type],out=a.bufferView==null?Array.from({length:a.count},()=>Array(width).fill(0)):raw(a.bufferView,a.byteOffset||0,a.count,a.componentType,width);if(a.sparse){const s=a.sparse,ix=raw(s.indices.bufferView,s.indices.byteOffset||0,s.count,s.indices.componentType,1),values=raw(s.values.bufferView,s.values.byteOffset||0,s.count,a.componentType,width);for(let i=0;i<s.count;i++){assert(ix[i][0]<a.count);out[ix[i][0]]=values[i];}}return out;}
const names=['Thin','Heavy','Muscular','Soft','JawWide','JawNarrow','NoseLong','NoseShort','CheekFull','CheekLean'];
const skin=gltf.skins[0];assert.equal(skin.joints.length,52);assert.equal(data(skin.inverseBindMatrices).length,52);
for(const bone of ['Hips','Spine','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'])assert(skin.joints.some(i=>gltf.nodes[i].name===`mixamorig:${bone}`),bone);
assert.equal(gltf.scenes[gltf.scene].extras.gladiatorModel,'male_muscle');
assert.equal(gltf.nodes.find(n=>n.name==='GladiatorRig').extras.gladiatorModel,'male_muscle');
const meshNodes=gltf.nodes.filter(n=>n.mesh!=null);
for(const [prefix,count]of [['Hair_',10],['Beard_',5],['Brow_',7]])assert.equal(meshNodes.filter(n=>n.name.startsWith(prefix)).length,count,prefix);
assert(!meshNodes.some(n=>n.name.startsWith('Owner')));
let vertexCount=0,triangleCount=0,maxWeightError=0;
for(const node of meshNodes){
 assert.equal(node.skin,0);const mesh=gltf.meshes[node.mesh];assert.deepEqual(mesh.extras.targetNames,names);
 for(const p of mesh.primitives){
  const a=p.attributes,positions=data(a.POSITION),joints=data(a.JOINTS_0),weights=data(a.WEIGHTS_0),normals=data(a.NORMAL),indices=data(p.indices).flat();
  assert.equal(joints.length,positions.length);assert.equal(weights.length,positions.length);assert.equal(normals.length,positions.length);assert.equal(indices.length%3,0);assert(indices.every(i=>Number.isInteger(i)&&i>=0&&i<positions.length));
  positions.forEach((v,i)=>{assert(v.every(Number.isFinite),`${node.name} position`);assert(normals[i].every(Number.isFinite));const w=weights[i];assert(w.every(x=>Number.isFinite(x)&&x>=0&&x<=1));const err=Math.abs(w.reduce((x,y)=>x+y,0)-1);maxWeightError=Math.max(maxWeightError,err);assert(err<1e-5,`${node.name} normalized skin`);assert(joints[i].every(j=>Number.isInteger(j)&&j>=0&&j<52));});
  assert.equal(p.targets.length,10);
  p.targets.forEach((target,k)=>{const d=data(target.POSITION);assert.equal(d.length,positions.length);let max=0;d.forEach(v=>{assert(v.every(Number.isFinite));max=Math.max(max,Math.hypot(...v));});if(k>=4)assert(max<.021,`${node.name} bounded ${names[k]}`);});
  const material=gltf.materials[p.material];if(/^(Hair|Beard|Brow)_/.test(node.name)){assert.equal(material.alphaMode,'MASK');assert.equal(material.doubleSided,true);assert(material.alphaCutoff>0);}
  if(node.name==='GladiatorSkin'){
   assert.equal(node.extras.part,'GladiatorSkin');assert.equal(node.extras.helmetFitBody,true);assert.equal(positions.length,15804);assert.equal(indices.length/3,26576);
   const unique=new Set(positions.map(v=>v.join(',')));assert.equal(unique.size,13290,'Actual Male Muscle topology including source vertex count');
   for(let k=0;k<3;k++){const min=Math.min(...positions.map(v=>v[k])),max=Math.max(...positions.map(v=>v[k]));assert(Math.abs(min-report.body_bounds.min[k])<1e-6);assert(Math.abs(max-report.body_bounds.max[k])<1e-6);}
   for(let k=4;k<10;k++){const delta=data(p.targets[k].POSITION);let changed=0;delta.forEach((v,i)=>{if(Math.hypot(...v)>1e-7){changed++;assert(positions[i][1]>1.35,'Face target confined to head');}});assert(changed>50,`${names[k]} is a real nonempty authored target`);}
  }
  if(node.name==='GladiatorWrap'){assert(positions.every(v=>v[1]>=.66-1e-6&&v[1]<=1.04+1e-6),'Exact hem and waist clipping');assert.equal(material.doubleSided,true);}
  vertexCount+=positions.length;triangleCount+=indices.length/3;
 }
}
assert.deepEqual(gltf.animations.map(a=>a.name),['GladiatorWalk','GladiatorIdle']);for(const a of gltf.animations){assert(a.channels.length>20);assert(a.samplers.some(s=>data(s.input).length>2));for(const sampler of a.samplers){const times=data(sampler.input).flat();assert(times.length>=1);assert(times.every((v,i)=>Number.isFinite(v)&&(i===0||v>times[i-1])));assert(data(sampler.output).flat().every(Number.isFinite));}}
assert.equal(report.correspondence.missing,0);assert.equal(report.correspondence.matched_by_exact_uv,14517);assert.equal(report.correspondence.proxy_vertices,13290);assert(report.discarded_bone_weight_max<.03);
for(const [file,key]of [['owner-makehuman-v27.glb','source_owner_sha256'],['tools/helmet-fit/source/male_muscle_13290.obj','source_proxy_sha256'],['tools/gladiator-v320/source/hm08-base.obj','source_base_sha256']])assert.equal(sha(fs.readFileSync(path.join(root,file))),report[key]);
const facialSources=JSON.parse(fs.readFileSync(path.join(__dirname,'source/face-SOURCE.json')));for(const source of facialSources.files)assert.equal(sha(fs.readFileSync(path.join(__dirname,'source',source.decoded_file))),source.decoded_sha256);
console.log(JSON.stringify({ok:true,asset:report.output,bytes:bytes.length,sha256:sha(bytes),bones:52,meshes:meshNodes.length,verticesAllChoices:vertexCount,trianglesAllChoices:triangleCount,maxWeightError},null,2));
