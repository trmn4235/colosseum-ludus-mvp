const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const d=path.resolve(process.argv[2]||path.resolve(__dirname,'../../..'));
const output=path.resolve(process.argv[4]||path.join(__dirname,'torso-reference.json'));
const ctx=vm.createContext({console,URL,TextDecoder,TextEncoder,ArrayBuffer,Uint8Array,Uint16Array,Uint32Array,Float32Array,Float64Array,Int8Array,Int16Array,Int32Array,DataView,Blob,AbortController,Response,setTimeout,clearTimeout});ctx.self=ctx;ctx.document={baseURI:'https://fixture.invalid/'};
vm.runInContext(fs.readFileSync(d+'/owner-three-r160.js','utf8'),ctx);
const T=ctx.THREE,Loader=T.GLTFLoader;T.GLTFLoader=class extends Loader{constructor(...args){super(...args);for(const name of ['CPU_TEXTURE_PLACEHOLDERS','EXT_texture_webp'])this.register(()=>({name,loadTexture:()=>Promise.resolve(new T.Texture())}));}};
vm.runInContext(fs.readFileSync(d+'/gladiator-appearance-v320.js','utf8'),ctx);
(async()=>{
 const bytes=fs.readFileSync(d+'/gladiator-male-muscle-v320.glb'),g=await new T.GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const root=new T.Group(),body=new T.Group(),facing=new T.Group(),visual=g.scene;root.add(body);body.add(facing);facing.add(visual);
 const bones={};visual.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig:?/,'').replace(/_\d+$/,'')]=o;});
 const state=ctx.GladiatorAppearance.prepareVisual(T,visual,JSON.parse(process.argv[3]||'null'));root.updateMatrixWorld(true);
 const q=bones.Hips.getWorldQuaternion(new T.Quaternion()),forward=new T.Vector3(0,0,1).applyQuaternion(q);facing.rotation.y=-Math.atan2(forward.x,forward.z);root.updateMatrixWorld(true);
 const bounds=ctx.GladiatorAppearance.bounds(T,visual),scale=2.08/(bounds.max.y-bounds.min.y);facing.scale.setScalar(scale);facing.position.y=-bounds.min.y*scale;root.updateMatrixWorld(true);ctx.GladiatorAppearance.prepareRig(bones);
 const origin=bones.Spine2.getWorldPosition(new T.Vector3()); const vertices=[], faces=[],shoulderFaces=[],weights=[];
 visual.traverse(o=>{if(!o.isSkinnedMesh||o.userData.helmetFitBody!==true)return;o.skeleton.update();const base=vertices.length,a=o.geometry.attributes,ixs=['getX','getY','getZ','getW'];
 for(let i=0;i<a.position.count;i++){const p=o.getVertexPosition(i,new T.Vector3()).applyMatrix4(o.matrixWorld).sub(origin);vertices.push([p.x,-p.z,p.y]);let arm=0;for(let k=0;k<4;k++){if(/(Left|Right)(Shoulder|Arm|ForeArm|Hand)/.test(o.skeleton.bones[a.skinIndex[ixs[k]](i)].name))arm+=a.skinWeight[ixs[k]](i);}weights.push(arm);}
 const index=o.geometry.index;for(let i=0;i<index.count;i+=3){const f=[index.getX(i)+base,index.getX(i+1)+base,index.getX(i+2)+base];if(f.every(j=>vertices[j][2]>-.05&&vertices[j][2]<.35))shoulderFaces.push(f);if(f.every(j=>vertices[j][2]>-.55&&vertices[j][2]<.35)&&f.reduce((sum,j)=>sum+weights[j],0)/3<.32)faces.push(f);}
 });
 const report={origin_world_gltf:origin.toArray(),vertices,faces,shoulderFaces,sourceRevision:'9869fa8a4c052516e3b37440268768d0583b9842',bonePositions:Object.fromEntries(['Hips','Spine','Spine1','Spine2','Neck','LeftShoulder','RightShoulder'].map(n=>[n,bones[n].getWorldPosition(new T.Vector3()).toArray()]))};
 fs.writeFileSync(output,JSON.stringify(report));console.log(JSON.stringify({origin:origin.toArray(),bones:report.bonePositions,vertices:vertices.length,faces:faces.length}));
})().catch(e=>{console.error(e);process.exitCode=1});
