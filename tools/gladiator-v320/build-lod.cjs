/* Offline index-only LOD: meshoptimizer@0.23.0, all native GLB attributes unchanged. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../..'),source='gladiator-male-muscle-v320.glb',output='assets/naval/gladiator-lod-v320.bin',hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const {MeshoptSimplifier:S}=await import(pathToFileURL(process.env.MESHOPT_MODULE||require.resolve('meshoptimizer')).href);await S.ready;
 const bytes=fs.readFileSync(path.join(root,source)),jl=bytes.readUInt32LE(12),g=JSON.parse(bytes.subarray(20,20+jl)),bin=bytes.subarray(28+jl),types={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array},width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 function view(id,off,count,type,dim){const v=g.bufferViews[id],A=types[type],start=bin.byteOffset+(v.byteOffset||0)+off;assert(!v.byteStride||v.byteStride===A.BYTES_PER_ELEMENT*dim,'Packed source attributes');return new A(bin.buffer,start,count*dim);}
 function read(id){const a=g.accessors[id],A=types[a.componentType],dim=width[a.type],out=a.bufferView==null?new A(a.count*dim):new A(view(a.bufferView,a.byteOffset||0,a.count,a.componentType,dim));if(a.sparse){const s=a.sparse,ix=view(s.indices.bufferView,s.indices.byteOffset||0,s.count,s.indices.componentType,1),values=view(s.values.bufferView,s.values.byteOffset||0,s.count,a.componentType,dim);for(let i=0;i<s.count;i++)out.set(values.subarray(i*dim,(i+1)*dim),ix[i]*dim);}return out;}
 const node=g.nodes.find(n=>n.name==='GladiatorSkin'),mesh=g.meshes[node.mesh],p=mesh.primitives[0],a=Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,read(v)])),indices=Uint32Array.from(read(p.indices)),count=a.POSITION.length/3,morphs=p.targets.map(t=>read(t.POSITION));
 assert.equal(count,15804);assert.equal(indices.length,79728);assert.equal(morphs.length,10);
 const attributes=new Float32Array(count*31),locks=new Uint8Array(count),weights=[.08,.08,.08,.08,.08,.003,.003,.003,.003,.15,.15,.15,.15,...Array(12).fill(.2),...Array(6).fill(.3)];
 for(let i=0;i<count;i++){
  let cursor=i*31;attributes.set(a.NORMAL.subarray(i*3,i*3+3),cursor);cursor+=3;attributes.set(a.TEXCOORD_0.subarray(i*2,i*2+2),cursor);cursor+=2;attributes.set(a.JOINTS_0.subarray(i*4,i*4+4),cursor);cursor+=4;attributes.set(a.WEIGHTS_0.subarray(i*4,i*4+4),cursor);cursor+=4;
  for(let m=0;m<4;m++){attributes.set(morphs[m].subarray(i*3,i*3+3),cursor);cursor+=3;}
  for(let m=4;m<10;m++){const d=Math.hypot(...morphs[m].subarray(i*3,i*3+3));attributes[cursor++]=d;if(d>1e-7)locks[i]=1;}
 }
 const levels=[],measurements=[],scale=S.getScale(a.POSITION,3);
 for(const [target,error]of [[14000,.004],[8000,.009]]){
  const [index,actualError]=S.simplifyWithAttributes(indices,a.POSITION,3,attributes,31,weights,locks,target*3,error,[]);
  assert(index.length>0&&index.length/3<=target,`LOD budget: ${index.length/3} > ${target}`);assert([...index].every(i=>i<count));
  const used=new Set(index);for(let i=0;i<count;i++)if(locks[i])assert(used.has(i),'Every authored face-control vertex remains present');
  levels.push(index);measurements.push({targetTriangles:target,triangles:index.length/3,relativeError:actualError,positionScaleMeters:scale,reportedErrorMeters:actualError*scale});
 }
 const header=Uint32Array.from([0x10610d,count,indices.length,...levels.map(x=>x.length)]),result=Buffer.concat([Buffer.from(header.buffer),...levels.map(x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength))]);
 const fingerprint={positionSha256:hash(Buffer.from(a.POSITION.buffer)),indicesSha256:hash(Buffer.from(indices.buffer)),morphNames:mesh.extras.targetNames,lockedFaceVertices:locks.reduce((x,y)=>x+y,0)};
 const report={source,sourceBytes:bytes.length,sourceSha256:hash(bytes),vertices:count,sourceTriangles:indices.length/3,output,bytes:result.length,sha256:hash(result),generator:'meshoptimizer@0.23.0 simplifyWithAttributes; index-only, face-control vertices locked',sourceGeometry:fingerprint,levels:measurements};
 assert.equal(hash(fs.readFileSync(path.join(root,source))),report.sourceSha256);fs.mkdirSync(path.dirname(path.join(root,output)),{recursive:true});fs.writeFileSync(path.join(root,output),result);fs.writeFileSync(path.join(root,'assets/naval/gladiator-lod-v320.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
