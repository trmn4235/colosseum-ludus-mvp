/* Offline settled defeat poses from the existing licensed animal models.
 * Requires playwright + sharp. Runtime uses only the resulting small WebP files.
 * CHROMIUM_EXECUTABLE_PATH may select a local/portable Chromium installation. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {chromium}=require('playwright'),sharp=require('sharp');
const repo=path.resolve(__dirname,'..'),directory='assets/arena-sisi-v318/defeated';
const keys=['lion','tiger','jaguar','elephant','boar','bear','rhino','hyena','crocodile'];
(async()=>{
 const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://local').pathname),file=path.resolve(repo,'.'+pathname);
  if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.setHeader('content-type',file.endsWith('.js')?'text/javascript':file.endsWith('.glb')?'model/gltf-binary':'application/octet-stream');fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 let browser;const files=[];
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote','--single-process','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:512,height:512}});
  await page.goto(base+'/owner-three-r160.js');await page.setContent('<html><body></body></html>');await page.addScriptTag({url:base+'/owner-three-r160.js'});
  for(const key of keys){
   const source='assets/animals-v'+(['rhino','hyena','crocodile'].includes(key)?'300':'298')+'/'+key+'.glb';
   const rendered=await page.evaluate(async url=>{
    const T=THREE,asset=await new T.GLTFLoader().loadAsync(url),scene=new T.Scene(),renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(512,512);renderer.setPixelRatio(1);renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
    const mesh=asset.scene;scene.add(mesh);mesh.traverse(object=>{if(object.isMesh){object.frustumCulled=false;if(object.material)object.material.envMapIntensity=.2;}});
    const clip=asset.animations.find(animation=>animation.name==='death');if(!clip)throw Error('No actual death clip in '+url);
    const mixer=new T.AnimationMixer(mesh),action=mixer.clipAction(clip);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
    const sampleTime=Math.max(0,clip.duration-.001);mixer.setTime(sampleTime);
    scene.add(new T.HemisphereLight(0xfff4dd,0x5e6d7a,2));
    const sunlight=new T.DirectionalLight(0xffe4ba,3.1);sunlight.position.set(-3,6,6);scene.add(sunlight);
    const fill=new T.DirectionalLight(0xc9d9ff,1);fill.position.set(4,2,-4);scene.add(fill);
    scene.updateMatrixWorld(true);mesh.traverse(object=>{if(object.isSkinnedMesh){object.skeleton.update();object.computeBoundingBox();object.computeBoundingSphere();}});
    const bounds=new T.Box3().setFromObject(mesh,true),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
    const camera=new T.PerspectiveCamera(32,1,.01,1000),maxDimension=Math.max(size.x,size.y,size.z),distance=maxDimension/(2*Math.tan(32*Math.PI/360))*1.35;
    camera.position.copy(center).add(new T.Vector3(.72,.35,1).normalize().multiplyScalar(distance));camera.lookAt(center);camera.updateMatrixWorld();renderer.render(scene,camera);
    const image=renderer.domElement.toDataURL('image/png');
    mesh.traverse(object=>{if(object.geometry)object.geometry.dispose();if(object.material)for(const material of Array.isArray(object.material)?object.material:[object.material]){for(const value of Object.values(material))if(value&&value.isTexture)value.dispose();material.dispose();}});
    renderer.dispose();renderer.forceContextLoss();return {image,animation:clip.name,duration:clip.duration,sampleTime};
   },base+'/'+source);
   const relative=directory+'/'+key+'.webp',dest=path.join(repo,relative);fs.mkdirSync(path.dirname(dest),{recursive:true});
   await sharp(Buffer.from(rendered.image.split(',')[1],'base64')).trim({threshold:1}).resize(400,360,{fit:'inside'}).webp({quality:86,effort:6,alphaQuality:100}).toFile(dest);
   const bytes=fs.readFileSync(dest),metadata=await sharp(bytes).metadata();
   files.push({key,path:relative,source,pose:'Settled actual death animation; no synthetic rotation or added injury',animation:rendered.animation,duration:rendered.duration,sampleTime:rendered.sampleTime,width:metadata.width,height:metadata.height,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});
   console.log(key,metadata.width+'x'+metadata.height,bytes.length,'bytes',rendered.sampleTime.toFixed(3)+'s');
  }
  fs.writeFileSync(path.join(repo,directory,'animal-source-manifest.json'),JSON.stringify({version:318,created:'2026-12-05',provenance:'Offline settled death-animation frames of the same existing game GLBs used for standing V317 roster illustrations',renderer:'Bundled Three.js r160 + Chromium, matching V317 lighting, transparent alpha; Sharp WebP quality86',generator:'tools/render-defeated-lineup-v318.cjs',runtime:'Static WebP only; no live animation loop, additional WebGL context or GLB download',attribution:'Original creator credits and license terms remain in asset-credits-v21.txt and assets/animals-v300/CREDITS.md. These renders inherit those original asset terms.',files},null,2)+'\n');
 }finally{if(browser)await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
