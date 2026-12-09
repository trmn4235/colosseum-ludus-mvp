/* Export actual production-rig body and fitted helmets in the head bone frame. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'../..');process.chdir(root);const {rigRuntime}=require('../../tests/performance-v84.cjs');
const out=process.argv[2]||'/tmp/gladiator-v320-helmets.json',ids=['gladiator','knights','winged','roman','sylvain_helmet','viking_helmet','steel_helmet'];
(async()=>{const c=await rigRuntime('arena.html');vm.runInContext(fs.readFileSync('gladiator-appearance-v320.js','utf8'),c);await c.ImportedGladiator.load(()=>{});c.crypto=webcrypto;vm.runInContext(fs.readFileSync('equipment-catalog-v167.js','utf8'),c);for(const id of ids.slice(4)){const e=c.LudusEquipmentCatalog.entry(id);await c.LudusEquipmentCatalog.load(c.THREE,id,{bytes:fs.readFileSync('assets/equipment-v167/'+e.file)});}
 const cases=[{name:'default',appearance:{}}];for(const jaw of [-1,1])for(const nose of [-1,1])for(const cheek of [-1,1])cases.push({name:`face_${jaw}_${nose}_${cheek}`,appearance:{bodyType:'custom',jaw,nose,cheek}});
 cases.push({name:'thin_short',appearance:{bodyType:'custom',height:170,weight:0,muscle:0,jaw:-1,nose:-1,cheek:-1}},{name:'heavy_tall',appearance:{bodyType:'custom',height:186,weight:1,muscle:1,jaw:1,nose:1,cheek:1}});
 const result={asset:JSON.parse(fs.readFileSync('tools/gladiator-v320/build-report.json')).sha256,coordinateSystem:'Runtime Head bone local frame; Y up, Z forward, metres; complete neutral body',variants:[]},T=c.THREE,v=new T.Vector3();
 for(const entry of cases){const m=c.GladiatorAppearance.create(c.ImportedGladiator,320,'murmillo',entry.appearance),f=new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0];Object.assign(f,{helmet:true,shield:false,chest:false,shoulders:false,greaves:false,offhand:null,leftGear:null,weapon:'gladius'});m.root.updateMatrixWorld(true);const frame=new T.Matrix4().copy(m.bones.Head.matrixWorld).invert();
  function geometry(o){if(o.isSkinnedMesh)o.skeleton.update();const g=o.geometry,positions=[];for(let i=0;i<g.attributes.position.count;i++){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).applyMatrix4(frame);positions.push(v.x,v.y,v.z);}return {name:o.name,positions,indices:g.index?Array.from(g.index.array):null};}
  let body;m.visual.traverse(o=>{if(o.isSkinnedMesh&&o.userData.helmetFitBody)body=geometry(o);});const row={...entry,body,headSize:m.helmetFit.headSize,headCenter:m.helmetFit.offset,helmets:[]};
  for(const id of ids){f.helmetModel=id;c.ClassEquipment.sync(m,f);c.ArenaEquipmentFit.sync(m);m.root.updateMatrixWorld(true);const meshes=[];m.gear.helmet.group.traverse(o=>{if(o.isMesh)meshes.push(geometry(o));});row.helmets.push({id,meshes});}
  result.variants.push(row);c.ImportedGladiator.dispose(m);
 }
 fs.writeFileSync(out,JSON.stringify(result));console.log(JSON.stringify({out,variants:result.variants.map(x=>({name:x.name,headSize:x.headSize,headCenter:x.headCenter}))}));
})().catch(e=>{console.error(e);process.exitCode=1;});
