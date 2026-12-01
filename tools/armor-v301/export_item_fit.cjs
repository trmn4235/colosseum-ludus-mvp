// Export CPU-skinned runtime vertices for reproducible Blender fit review.
// Usage: node tools/armor-v301/export_item_fit.cjs [idle|guard|attack] [output.json]
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),pose=process.argv[2]||'idle';
if(!['idle','guard','attack'].includes(pose))throw Error('Unknown pose: '+pose);
const output=path.resolve(process.argv[3]||path.join('/tmp/selected-armor-v301',pose+'.json'));
process.chdir(root);
(async()=>{
 const c=await require('../../tests/performance-v84.cjs').rigRuntime();c.fetch=async u=>new Response(fs.readFileSync(u));vm.runInContext(fs.readFileSync('equipment-catalog-v167.js','utf8'),c);
 const m=c.ImportedGladiator.create(301,'murmillo'),f=Object.assign(new c.ArenaCombat(()=>.999).reset('normal','murmillo').fighters[0],{x:0,z:0,angle:0,hp:100,chest:true,chestModel:'roman_chest',shoulders:true,shoulderModel:'manica_support',helmet:false,greaves:false,shield:false,weapon:null,offhand:null,leftGear:null,motionVersion:163,action:'idle',move:0,timer:0});
 if(pose==='guard')Object.assign(f,{blocking:true,weapon:'gladius'});
 if(pose==='attack')Object.assign(f,{action:'attack',weapon:'gladius',attackWeapon:'gladius',attackProfile:c.ArenaMotion.profile('gladius'),attackKind:'light',attackRegion:'chest',attackLeft:false,duration:.65,timer:.3});
 await Promise.all([c.ArenaEquipmentFit.officer.load('roman_chest'),c.LudusEquipmentCatalog.load(c.THREE,'manica_support')]);c.ImportedGladiator.animate(f,m,0,1/60);m.root.updateMatrixWorld(true);m.root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});
 const meshes=[],v=new c.THREE.Vector3();m.root.traverse(o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(!p.visible)return;const g=o.geometry,positions=[];for(let i=0;i<g.attributes.position.count;i++){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);positions.push(v.x,v.y,v.z);}const mat=Array.isArray(o.material)?o.material[0]:o.material;meshes.push({name:o.name,material:mat?.name,color:mat?.color?.toArray(),positions,indices:g.index?Array.from(g.index.array):null,uv:g.attributes.uv?Array.from(g.attributes.uv.array):null});});
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify({version:301,pose,meshes}));console.log(output);
})().catch(e=>{console.error(e);process.exitCode=1});
