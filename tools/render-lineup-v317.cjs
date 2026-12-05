/* Offline snapshots of existing licensed game models. Requires playwright and sharp.
 * No additional model downloads occur at runtime. See units/source-manifest.json. */
const fs=require('fs'),path=require('path'),http=require('http');
const {chromium}=require('playwright');
const sharp=require('sharp');
const repo=path.resolve(__dirname,'..');
const keys=['lion','tiger','jaguar','elephant','boar','bear','rhino','hyena','crocodile'];
(async()=>{
 const server=http.createServer((req,res)=>{const f=path.join(repo,new URL(req.url,'http://local').pathname);if(!f.startsWith(repo)||!fs.existsSync(f)){res.writeHead(404).end();return;}res.setHeader('content-type',f.endsWith('.js')?'text/javascript':f.endsWith('.glb')?'model/gltf-binary':'text/html');fs.createReadStream(f).pipe(res);});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 let browser;try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:400,height:400}});page.on('pageerror',e=>console.log('PAGE ERROR',e.message));
 await page.goto(base+'/owner-three-r160.js');await page.setContent('<html><body></body></html>');await page.addScriptTag({url:base+'/owner-three-r160.js'});
 for(const key of keys){
 const source='assets/animals-v'+(['rhino','hyena','crocodile'].includes(key)?'300':'298')+'/'+key+'.glb';
 const png=await page.evaluate(async({url})=>{
 const T=THREE,asset=await new T.GLTFLoader().loadAsync(url),scene=new T.Scene(),renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(384,384);renderer.setPixelRatio(1);renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 const mesh=asset.scene;scene.add(mesh);mesh.traverse(o=>{if(o.isMesh){o.frustumCulled=false;if(o.material)o.material.envMapIntensity=.2;}});
 const mixer=new T.AnimationMixer(mesh),idle=asset.animations.find(c=>c.name==='idle');if(idle){mixer.clipAction(idle).play();mixer.update(.2);}
 scene.add(new T.HemisphereLight(0xfff4dd,0x5e6d7a,2));const light=new T.DirectionalLight(0xffe4ba,3.1);light.position.set(-3,6,6);scene.add(light);const fill=new T.DirectionalLight(0xc9d9ff,1);fill.position.set(4,2,-4);scene.add(fill);
 scene.updateMatrixWorld(true);mesh.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox();o.computeBoundingSphere();}});const bounds=new T.Box3().setFromObject(mesh,true),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
 const camera=new T.PerspectiveCamera(32,1,.01,1000);const maxDim=Math.max(size.x,size.y,size.z),distance=maxDim/(2*Math.tan(32*Math.PI/360))*1.35;
 camera.position.copy(center).add(new T.Vector3(.72,.35,1).normalize().multiplyScalar(distance));camera.lookAt(center);camera.updateMatrixWorld();renderer.render(scene,camera);
 const data=renderer.domElement.toDataURL('image/png');mesh.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m))if(v&&v.isTexture)v.dispose();m.dispose();}}});renderer.dispose();renderer.forceContextLoss();return data;
 },{url:base+'/'+source});
 const dest=path.join(repo,'assets/arena-sisi-v317/units/'+key+'.webp');fs.mkdirSync(path.dirname(dest),{recursive:true});await sharp(Buffer.from(png.split(',')[1],'base64')).trim({threshold:1}).resize(320,360,{fit:'inside'}).webp({quality:86,effort:6,alphaQuality:100}).toFile(dest);console.log(key,fs.statSync(dest).size);
 }
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
