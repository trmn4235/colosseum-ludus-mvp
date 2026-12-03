/* Clear daylight and a single distant Colosseum. Asset credits: CITY_ASSETS.md. */
var LudusSkyline=(()=>{
 'use strict';
 const landmarks={colosseum:{position:[350,45,-850],height:48,footprint:[188,156],file:'colosseum-city-v29.glb',yaw:0}};
 const skyFile='assets/city/rome-clear-sky-v311.webp';
 const silhouetteFile='assets/city/colosseum-silhouette-v311.webp';
 const silhouetteWidth=188,silhouetteHeight=silhouetteWidth*88/280;

 function create(scene,renderer,sun){
  const T=THREE,root=new T.Group(),models={};let mode='loading';
  root.name='Ludus clear skyline';scene.add(root);
  scene.background=new T.Color('#88b7da');
  scene.backgroundBlurriness=0;scene.backgroundIntensity=1.05;
  scene.fog=new T.FogExp2('#bed4df',.00008);
  // Reuse the courtyard's existing sun and environment; do not add another light
  // or generate a second, high-resolution environment map for this backdrop.
  sun.color.set('#fff3df');sun.intensity=2.35;

  const groundMaterial=new T.MeshStandardMaterial({color:0xc9bda5,roughness:1});
  RomanVisualAssets.material(groundMaterial,'stone_wall_02',.18,.08,true);
  groundMaterial.color.set('#c9bda5');
  const ground=new T.Mesh(new T.PlaneGeometry(5500,5500),groundMaterial);
  ground.name='Exterior ground';ground.rotation.x=-Math.PI/2;ground.position.y=-.25;root.add(ground);

  const loadTexture=file=>new Promise((resolve,reject)=>new T.TextureLoader().load(file,resolve,undefined,reject));
  const skyReady=loadTexture(skyFile).then(texture=>{
   texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.SRGBColorSpace;
   // The bundled Three r160 converts this 4096x2048 panorama to 1024px cube
   // faces automatically. Keep that mobile-friendly limit and zero blur.
   scene.background=texture;scene.userData.skyLoaded=true;scene.userData.skylineSky='qwantani_noon_puresky';
  }).catch(()=>{scene.userData.skyLoadError=true;});

  const monumentReady=(async()=>{
   let texture=null;
   try{
    texture=await loadTexture(silhouetteFile);
    if(texture.image.width!==280||texture.image.height!==88)throw Error('Unexpected Colosseum silhouette size');
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    // Preserve the baked pixels, including their original lighting and tint.
    const material=new T.MeshBasicMaterial({map:texture,alphaTest:.05,alphaToCoverage:true,toneMapped:false,fog:false,side:T.DoubleSide});
    const card=new T.Mesh(new T.PlaneGeometry(silhouetteWidth,silhouetteHeight),material);
    card.name='colosseum';card.userData.backdrop=true;
    card.position.set(landmarks.colosseum.position[0],landmarks.colosseum.position[1]+silhouetteHeight/2,landmarks.colosseum.position[2]);
    card.lookAt(0,card.position.y,0);
    root.add(card);models.colosseum=card;mode='backdrop';
    scene.userData.colosseumLoaded=true;scene.userData.cityBackdropLoaded=true;scene.userData.cityBackdropCards=1;
   }catch(error){
    texture?.dispose();scene.userData.cityBackdropLoadError=true;
    // Only the Colosseum may return on image failure. Never restore the old
    // city manifest, neighbourhood models, or any other landmark.
    try{
     const gltf=await new Promise((resolve,reject)=>new T.GLTFLoader().load(landmarks.colosseum.file+'?v=revision311',resolve,undefined,reject));
     const model=gltf.scene,box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
     if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid Colosseum model');
     const landmark=landmarks.colosseum,group=new T.Group();group.name='colosseum';
     model.position.set(-center.x,-box.min.y,-center.z);group.add(model);
     group.scale.set(landmark.footprint[0]/size.x,landmark.height/size.y,landmark.footprint[1]/size.z);
     group.position.set(...landmark.position);group.rotation.y=landmark.yaw;
     const material=new T.MeshStandardMaterial({color:0xdfd3b9,roughness:1,metalness:0,envMapIntensity:.3});
     RomanVisualAssets.material(material,'white_sandstone_blocks_02',.35,.07,true);material.color.set('#dfd3b9');
     model.traverse(object=>{if(object.isMesh){object.material=material;object.castShadow=false;object.receiveShadow=false;}});
     root.add(group);models.colosseum=group;mode='3d';scene.userData.colosseumLoaded=true;scene.userData.cityBackdropCards=0;
    }catch(fallbackError){
     mode='unavailable';scene.userData.colosseumLoadError=true;
    }
   }
  })();
  return{root,models,get mode(){return mode;},ready:Promise.all([skyReady,monumentReady]),landmarks};
 }
 return{landmarks,create};
})();
