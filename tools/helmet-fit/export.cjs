/* Export actual runtime-fitted helmet vertices for offline geometry review.
 * Textures are intentionally omitted: the Blender sheet is a geometry inspection.
 */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'../..'),fixture=path.resolve(process.argv[2]||'tests/fixtures/male-muscle-head'),out=path.resolve(process.argv[3]||'/tmp/male-muscle-helmets');process.chdir(root);fs.mkdirSync(out,{recursive:true});
const c=vm.createContext({console,URL,TextDecoder,TextEncoder,ArrayBuffer,Uint8Array,Uint16Array,Uint32Array,Float32Array,Float64Array,Int8Array,Int16Array,Int32Array,DataView,Blob,AbortController,Response,setTimeout,clearTimeout,crypto:webcrypto});c.self=c;
vm.runInContext(fs.readFileSync('owner-three-r160.js','utf8'),c);const T=c.THREE,Loader=T.GLTFLoader;
T.GLTFLoader=class extends Loader{constructor(...a){super(...a);for(const name of ['CPU_TEXTURE_PLACEHOLDERS','EXT_texture_webp'])this.register(()=>({name,loadTexture:()=>Promise.resolve(new T.Texture())}));}};
c.ArenaAssetLoad=async name=>{const b=fs.readFileSync(path.join(root,name));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};c.fetch=async name=>new Response(fs.readFileSync(path.join(root,name)));
vm.runInContext(fs.readFileSync('equipment-catalog-v167.js','utf8'),c);const src=fs.readFileSync('arena.html','utf8'),start=src.indexOf('var LUDUS_HELMET_DATA='),end=src.indexOf('var LUDUS_ARMOUR_DATA=',start);vm.runInContext(src.slice(start,end),c);
(async()=>{await c.LudusHelmets.load();await Promise.all(['sylvain_helmet','viking_helmet','steel_helmet'].map(id=>c.LudusEquipmentCatalog.load(T,id)));
 const metadata=JSON.parse(fs.readFileSync(path.join(fixture,'measurements.json'),'utf8')),input=fs.readFileSync(path.join(fixture,'head.glb')),body=(await new T.GLTFLoader().parseAsync(input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),'')).scene;
 body.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(body),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),scale=[size.x/.1978765,size.y/.2702729,size.z/.22554745];
 const rows=[],v=new T.Vector3();for(const id of ['gladiator','knights','winged','roman','sylvain_helmet','viking_helmet','steel_helmet']){const helmet=c.LudusHelmets.get(id).clone(true);helmet.position.copy(center);helmet.scale.set(...scale);if(id==='roman'){helmet.scale.multiply(new T.Vector3(1.15,1.03,1.08));helmet.position.y+=.016*scale[1];helmet.position.z+=.004*scale[2];}helmet.updateMatrixWorld(true);const meshes=[];
 helmet.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,positions=[];for(let i=0;i<g.attributes.position.count;i++){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);positions.push(v.x,v.y,v.z);}const materials=(Array.isArray(o.material)?o.material:[o.material]).map(m=>({name:m.name,color:m.color?.toArray(),metalness:m.metalness,roughness:m.roughness}));meshes.push({name:o.name,positions,indices:g.index?Array.from(g.index.array):null,materials,groups:g.groups});});
 rows.push({id,headSize:size.toArray(),headCenter:center.toArray(),scale,meshes});}
 fs.writeFileSync(path.join(out,'geometry.json'),JSON.stringify({source:metadata,scope:'Static original source head; runtime helmet geometry; no texture or animation validation',rows}));console.log(JSON.stringify({helmets:rows.length,headSize:size.toArray(),output:path.join(out,'geometry.json')}));
})().catch(e=>{console.error(e);process.exitCode=1;});
