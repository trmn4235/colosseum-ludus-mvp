/* Worn armour uses the body's bind pose and skeleton, including shoulder blends.
 * Fit once per asset/slot; no vertex searches, smoothing or extra skeletons per frame.
 * Inventory/drop templates remain rigid and unchanged.
 */
var ArenaEquipmentFit = (() => {
  const surfaces = new WeakMap(), fitted = new WeakMap(), materials = new WeakMap(), bodies = new WeakMap(), bodyVariants = new WeakMap(), kuroFits322 = new WeakMap();
  const slots = ['chest', 'shoulder', 'otherShoulder', 'collar'];
  const components = ['getX', 'getY', 'getZ', 'getW'];
  function wornMaterial(source) {
    if (Array.isArray(source)) return source.map(wornMaterial);
    if (source.userData.worn164) return source;
    let material = materials.get(source);
    if (!material) {
      material = source.clone(); material.userData.worn164 = true;
      // Sub-pixel separation at skin/metal contact; ordinary depth occlusion stays
      // enabled, so armour still disappears correctly behind walls/other actors.
      material.polygonOffset = true; material.polygonOffsetFactor = -1; material.polygonOffsetUnits = -1;
      materials.set(source,material);
    }
    return material;
  }
  function tree(points, depth = 0) {
    if (!points.length) return null;
    const axis = depth % 3;
    points.sort((a, b) => a.p[axis] - b.p[axis]);
    const mid = points.length >> 1;
    return { point: points[mid], axis, left: tree(points.slice(0, mid), depth + 1), right: tree(points.slice(mid + 1), depth + 1) };
  }
  function nearest(node, p, best = []) {
    if (!node) return best;
    const q = node.point.p, d = (p.x-q[0])**2 + (p.y-q[1])**2 + (p.z-q[2])**2;
    if (best.length < 4 || d < best[best.length-1].d) {
      best.push({ point: node.point, d }); best.sort((a,b) => a.d-b.d); if (best.length > 4) best.pop();
    }
    const delta = p.getComponent(node.axis)-q[node.axis];
    nearest(delta < 0 ? node.left : node.right, p, best);
    if (best.length < 4 || delta*delta < best[best.length-1].d) nearest(delta < 0 ? node.right : node.left, p, best);
    return best;
  }
  function capture(m) {
    const T = THREE;
    let body;
    m.visual.traverse(o => { if (!body && o.isSkinnedMesh && o.visible && o.userData.helmetFitBody === true) body = o; });
    if(!body)m.visual.traverse(o => { if (!body && o.isSkinnedMesh && o.visible && !o.userData.replaceGear) body = o; });
    if (!body) return;
    m.root.updateMatrixWorld(true);
    const inverseRoot = m.root.matrixWorld.clone().invert();
    let surface = surfaces.get(body.geometry);
    if (!surface) {
      const points = [], p = new T.Vector3(), g = body.geometry;
      const ix = g.attributes.skinIndex, wt = g.attributes.skinWeight, unique = new Set();
      for (let i = 0; i < g.attributes.position.count; i++) {
        body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld).applyMatrix4(inverseRoot);
        if (p.y < 1.02 || p.y > 1.79) continue;
        const ids = [], weights = []; let trunk = 0, arm = 0;
        for (let k = 0; k < 4; k++) {
          const id = ix[components[k]](i), w = wt[components[k]](i), name = body.skeleton.bones[id]?.name || '';
          ids.push(id); weights.push(w);
          if (/Spine|Hips|Neck/.test(name)) trunk += w;
          if (/(Left|Right)(Shoulder|Arm)/.test(name)) arm += w;
        }
        if (trunk + arm < .9) continue;
        const key = p.toArray().map(x => Math.round(x*1e5)).join(':'); if (unique.has(key)) continue; unique.add(key);
        points.push({ p:p.toArray(), ids, weights });
      }
      surface = tree(points); surfaces.set(body.geometry,surface);
    }
    if (!surface) return;
    const anchors = {};
    for (const name of slots) anchors[name] = inverseRoot.clone().multiply(m.gear[name].anchor.matrixWorld);
    const restBones = body.skeleton.bones.map((bone,i) => inverseRoot.clone().multiply(bone.matrixWorld).multiply(body.skeleton.boneInverses[i]));
    let shell=bodies.get(body.geometry);
    if(!shell){
      const geo=new T.BufferGeometry(),array=new Float32Array(body.geometry.attributes.position.count*3),p=new T.Vector3();
      for(let i=0;i<body.geometry.attributes.position.count;i++){body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld).applyMatrix4(inverseRoot);p.toArray(array,i*3);}
      geo.setAttribute('position',new T.BufferAttribute(array,3));geo.setIndex(body.geometry.index.clone());
      const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));mesh.updateMatrixWorld(true);
      shell={mesh,ray:new T.Raycaster(),hits:new Map()};bodies.set(body.geometry,shell);
    }
    const trunkId=body.skeleton.bones.findIndex(b=>/^(?:mixamorig:?)?Spine2(?:_\d+)?$/.test(b.name));
    const torsoIds=body.skeleton.bones.map((b,i)=>/(Left|Right)(Shoulder|Arm)/.test(b.name)&&trunkId>=0?trunkId:i);
    const kuroTorsoIds=body.skeleton.bones.map((b,i)=>/(Left|Right)(Shoulder|Arm|ForeArm|Hand)|Neck/.test(b.name)&&trunkId>=0?trunkId:i);
    const kuroBridgeIds=body.skeleton.bones.map((b,i)=>/(Left|Right)(ForeArm|Hand)|Neck/.test(b.name)&&trunkId>=0?trunkId:i);
    m.equipmentFit164 = { body, restGeometry:body.geometry, surface, anchors, restBones, shell, torsoIds, kuroTorsoIds, kuroBridgeIds, bind:new T.Matrix4() };
  }
  function chestSurface(p,data,torsoOnly=false){
    const T=THREE,s=data.shell,key=p.x.toFixed(4)+':'+p.y.toFixed(4);
    if(torsoOnly&&!s.torso){
      const source=data.restGeometry,ix=source.attributes.skinIndex,wt=source.attributes.skinWeight,arm=data.body.skeleton.bones.map(b=>/(Left|Right)(Shoulder|Arm|ForeArm|Hand)/.test(b.name)),strength=new Float32Array(ix.count),triangles=[];
      for(let i=0;i<ix.count;i++)for(let k=0;k<4;k++)if(arm[ix[components[k]](i)])strength[i]+=wt[components[k]](i);
      for(let i=0;i<source.index.count;i+=3){const a=source.index.getX(i),b=source.index.getX(i+1),c=source.index.getX(i+2);if((strength[a]+strength[b]+strength[c])/3<=.25)triangles.push(a,b,c);}
      const geometry=new T.BufferGeometry();geometry.setAttribute('position',s.mesh.geometry.attributes.position);geometry.setIndex(triangles);
      s.torso=new T.Mesh(geometry,s.mesh.material);s.torso.updateMatrixWorld(true);s.torsoHits=new Map();
    }
    const hitsCache=torsoOnly?s.torsoHits:s.hits;
    let z=hitsCache.get(key);if(z!==undefined)return z;
    s.ray.set(new T.Vector3(p.x,p.y,1),new T.Vector3(0,0,-1));
    const hits=s.ray.intersectObject(torsoOnly?s.torso:s.mesh,false);z=hits.length?hits[0].point.z:null;
    hitsCache.set(key,z);return z;
  }
  let strapMaterial;
  function straps(data){
    const T=THREE,s=data.shell;if(s.straps)return s.straps;
    s.mesh.geometry.computeBoundingBox();
    const vertices=[],indices=[],center=s.mesh.geometry.boundingBox.getCenter(new T.Vector3()).x;
    function ribbon(rows){const start=vertices.length/3;rows.forEach(row=>row.forEach(p=>vertices.push(...p.toArray())));for(let i=0;i<rows.length-1;i++){const n=start+i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}}
    for(const height of [1.29,1.48]){
      const rows=[];
      for(let n=0;n<=48;n++){
        const angle=.65+n/48*(Math.PI*2-1.3),dir=new T.Vector3(Math.sin(angle),0,Math.cos(angle)),row=[];
        for(const edge of [-1,1]){
          const origin=new T.Vector3(center,height+edge*.012,-.04);s.ray.set(origin.clone().add(dir),dir.clone().negate());
          const hits=s.ray.intersectObject(s.mesh,false).filter(h=>h.point.clone().sub(origin).dot(dir)>.025).sort((a,b)=>a.point.distanceToSquared(origin)-b.point.distanceToSquared(origin));
          if(hits.length)row.push(hits[0].point.clone().addScaledVector(dir,.009));
        }
        if(row.length===2)rows.push(row);
      }
      ribbon(rows);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();s.straps=g;return g;
  }
  function bridgeSurface(p,data){
    const T=THREE;
    if(!data.bridgeSurface321){
      const a=data.restGeometry.attributes,position=data.shell.mesh.geometry.attributes.position,index=data.restGeometry.index,eligible=new Float32Array(position.count),allowed=data.body.skeleton.bones.map(b=>/Spine|Hips|(Left|Right)(Shoulder|Arm)(?:_\d+)?$/.test(b.name));
      for(let i=0;i<position.count;i++)for(let k=0;k<4;k++)if(allowed[a.skinIndex[components[k]](i)])eligible[i]+=a.skinWeight[components[k]](i);
      const triangles=[];for(let i=0;i<index.count;i+=3){const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];if(ids.reduce((sum,j)=>sum+eligible[j],0)/3<.75)continue;const points=ids.map(j=>new T.Vector3().fromBufferAttribute(position,j));triangles.push({ids,triangle:new T.Triangle(...points)});}
      data.bridgeSurface321={triangles,point:new T.Vector3(),nearest:new T.Vector3()};
    }
    const state=data.bridgeSurface321;let best=Infinity,found;
    for(const entry of state.triangles){entry.triangle.closestPointToPoint(p,state.point);const distance=state.point.distanceToSquared(p);if(distance<best){best=distance;found=entry;state.nearest.copy(state.point);}}
    if(!found)return null;
    const bary=found.triangle.getBarycoord(state.nearest,new T.Vector3()),normal=found.triangle.getNormal(new T.Vector3()),relief=Math.min(.004,Math.abs(p.clone().sub(state.nearest).dot(normal))*.25);
    p.copy(state.nearest).addScaledVector(normal,.008+relief);
    return {ids:found.ids,bary:bary.toArray()};
  }
  function fitGeometry(source, transform, data, slot, conformChest = false, trunkChest = false, bridgeChest = false) {
    const T = THREE;
    let variants = fitted.get(source); if (!variants) fitted.set(source, variants = new Map());
    const key = data.restGeometry.uuid+':'+slot+':'+conformChest+':'+trunkChest+':'+bridgeChest+':'+transform.elements.map(x => x.toFixed(6)).join(',');
    if (variants.has(key)) return variants.get(key);
    const geometry = source.clone().applyMatrix4(transform), pos = geometry.attributes.position;
    const indices = new Uint16Array(pos.count*4), weights = new Float32Array(pos.count*4), p = new T.Vector3(), n = new T.Vector3(), samplePoint = new T.Vector3();
    const blend = new T.Matrix4(), normal = new T.Matrix3(), normals = geometry.attributes.normal;
    let flatPlate=false;const bridgeSamples=bridgeChest?new Array(pos.count):null;
    if(slot==='chest'){
      geometry.computeBoundingBox();const box=geometry.boundingBox,center=box.getCenter(new T.Vector3()),depth=box.max.z-box.min.z;
      // The source breastplate was a flat panel 17 cm in front of the torso.
      // Fit its surface to the actual skin, including the shoulder-strap tips.
      // The selected Roman model is a front breastplate, despite its curved
      // depth. Fit its inner surface and unsupported edges to the torso while
      // leaving its rigid inventory/drop geometry unchanged.
      flatPlate=!(trunkChest||bridgeChest)&&(depth<.20||conformChest);
      if(flatPlate)for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i);const relief=.008+.009*(p.z-box.min.z)/Math.max(.001,depth);
        if(!conformChest)p.x=center.x+(p.x-center.x)*.86;
        const torsoOnly=conformChest&&p.y<1.61;
        let z=chestSurface(p,data,torsoOnly);
        for(let n=0;!conformChest&&z===null&&n<8;n++){p.x=center.x+(p.x-center.x)*.9;z=chestSurface(p,data);}
        // Pull only unsupported lower side edges onto the torso silhouette;
        // retaining their deep source Z would leave a wing behind the ribs.
        for(let n=0;torsoOnly&&z===null&&n<12;n++){p.x=center.x+(p.x-center.x)*.95;z=chestSurface(p,data,true);}
        if(z!==null)p.z=conformChest?Math.max(p.z,z+.018):z+relief;
        pos.setXYZ(i,p.x,p.y,p.z);
      }
      if(bridgeChest)for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i);bridgeSamples[i]=bridgeSurface(p,data);pos.setXYZ(i,p.x,p.y,p.z);}
      geometry.computeVertexNormals();
    }
    // Transfer in the captured rest pose. The shoulder rim/straps need the same
    // clavicle/upper-arm blend as the skin; exclude hands and lower arms above.
    const surface = data.surface;
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos,i);
      samplePoint.copy(p);
      // Use the same trunk blend across each horizontal row of the rigid Roman
      // panel. Nearby arm weights otherwise pull its side out during a strike.
      if(conformChest&&p.y<1.61){samplePoint.x=0;const z=chestSurface(samplePoint,data,true);if(z!==null)samplePoint.z=z;}
      const samples = bridgeSamples?.[i]?bridgeSamples[i].ids.map((vertex,j)=>({point:{ids:components.map(k=>data.restGeometry.attributes.skinIndex[k](vertex)),weights:components.map(k=>data.restGeometry.attributes.skinWeight[k](vertex))},influence:bridgeSamples[i].bary[j]})):nearest(surface,samplePoint), influences = new Map();
      for (const {point,d,influence:exactInfluence} of samples) {
        const influence = exactInfluence??(1/Math.max(.000004,d));
        for (let k = 0; k < 4; k++) if (point.weights[k]) {
          // A metal breastplate must not stretch sideways with the upper arm.
          // Roman tips can follow the shoulder. The joined Kuro bridges follow the torso.
          const id=trunkChest?data.kuroTorsoIds[point.ids[k]]:bridgeChest?data.kuroBridgeIds[point.ids[k]]:(flatPlate&&p.y<1.61||slot==='strap')?data.torsoIds[point.ids[k]]:point.ids[k];
          influences.set(id,(influences.get(id)||0)+point.weights[k]*influence);
        }
      }
      const ranked = [...influences].sort((a,b) => b[1]-a[1]).slice(0,4), total = ranked.reduce((sum,x) => sum+x[1],0);
      blend.elements.fill(0);
      for (let k = 0; k < ranked.length; k++) {
        const [id,value] = ranked[k], w = value/total;
        indices[i*4+k] = id; weights[i*4+k] = w;
        const e = data.restBones[id].elements;
        for (let j = 0; j < 16; j++) blend.elements[j] += e[j]*w;
      }
      // The GLB's authored rest pose differs from its inverse-bind pose. Undo
      // that exact blended transform, otherwise the first animation displaces gear.
      blend.invert(); p.applyMatrix4(blend); pos.setXYZ(i,p.x,p.y,p.z);
      normal.getNormalMatrix(blend); n.fromBufferAttribute(normals,i).applyNormalMatrix(normal); normals.setXYZ(i,n.x,n.y,n.z);
    }
    geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
    geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    variants.set(key,geometry);
    let owned=bodyVariants.get(data.restGeometry);if(!owned)bodyVariants.set(data.restGeometry,owned=[]);
    owned.push({variants,key,geometry});return geometry;
  }
  // A full cuirass needs radial clearance on broad/bellied cosmetic bodies.
  // Read the captured neutral skin, never the animation frame at download time.
  function kuroChestFit(m,group,data){
    if(!m.gladiatorAppearance)return {height:1,radial:1};
    if(kuroFits322.has(data.restGeometry))return kuroFits322.get(data.restGeometry);
    const T=THREE,height=m.gladiatorAppearance.appearance.height/178,inverse=data.anchors.chest.clone().invert(),a=data.restGeometry.attributes,skin=data.shell.mesh.geometry.attributes.position;
    const trunk=data.body.skeleton.bones.map(b=>/Spine|Hips|Neck/.test(b.name)),bins=new Map(),p=new T.Vector3();
    for(let i=0;i<skin.count;i++){
      let weight=0;for(let k=0;k<4;k++)if(trunk[a.skinIndex[components[k]](i)])weight+=a.skinWeight[components[k]](i);
      if(weight<.75)continue;p.fromBufferAttribute(skin,i).applyMatrix4(inverse).divideScalar(height);
      if(p.y<-.355||p.y>.107)continue;
      const z=p.z-.075,r=Math.hypot(p.x,z),angle=Math.atan2(p.x,z),key=Math.floor((p.y+.355)/.603*18)+':'+Math.floor((angle+Math.PI)/(Math.PI*2)*24),old=bins.get(key);
      if(!old||r>old.radius)bins.set(key,{point:p.clone(),radius:r});
    }
    const sample=group.clone(true),material=new T.MeshBasicMaterial({side:T.DoubleSide}),ray=new T.Raycaster();
    sample.position.set(0,0,0);sample.quaternion.identity();sample.scale.set(1,1,1);sample.traverse(o=>{if(o.isMesh)o.material=material;});sample.updateMatrixWorld(true);
    let radial=1.09;for(const {point,radius}of bins.values()){
      if(radius<.025)continue;
      const origin=new T.Vector3(0,point.y,.075),direction=point.clone().sub(origin).normalize();ray.set(origin,direction);
      const hit=ray.intersectObject(sample,true).find(h=>h.distance>.025);
      if(hit)radial=Math.max(radial,(radius+.006)/hit.distance);
    }
    // The extra raised belt leaves less room at the waist when the model bends.
    // Preserve the minimum stand-off measured for the wider V320 variants.
    if(radial>1.1)radial+=.055;
    material.dispose();const fit={height,radial};kuroFits322.set(data.restGeometry,fit);return fit;
  }
  // Keep the existing skin, wrap and bind data intact. The complete set uses
  // black textile underneath the helmet, sleeves, trousers, gloves and tabi.
  // Restore the exact materials on the first partial loadout or dropped piece.
  let kuroCloth322;
  function lining(m,data){
    const full=m.gear.helmet.group.visible&&['kuro_helmet','kipcak_helmet'].includes(m.gear.helmet.group.userData.catalogId)
        &&m.gear.chest.group.visible&&m.chestModel==='kuro_chest'
        &&m.gear.armUpper.group.visible&&m.manicaId196==='kuro_manica'
        &&m.gear.Leftgreave.group.visible&&m.greaveModel321==='kuro_greaves'
        &&!!m.greaveSource321&&!m.navalGreaves;
    if(full&&!data.underlayer){
      kuroCloth322 ||= new THREE.MeshStandardMaterial({name:'Kuro • woven lining',color:0x24262a,roughness:.78});
      data.underlayer=[];
      m.visual.traverse(o=>{
        if(o===data.body || o.name==='GladiatorWrap'){
          data.underlayer.push([o,o.material,o.visible]);
          // The old wrap intersects the articulated thigh panels on long strides.
          if(o.name==='GladiatorWrap')o.visible=false;
          else o.material=kuroCloth322;
        }
      });
    }else if(!full&&data.underlayer){
      for(const [o,mat,visible] of data.underlayer){
        if(o.name==='GladiatorWrap')o.visible=visible;
        else if(o.material===kuroCloth322)o.material=mat;
      }
      data.underlayer=null;
    }
  }
  function sync(m) {
    if(m.teamBand)m.teamBand.group.visible=!m.gear.chest.group.visible;
    // V259: the Roman dome cut into the forehead/crown by up to 15 mm.
    // Fit the worn shell once; keep the inventory model and shared buffers intact.
    const helmet=m.gear.helmet.group;
    if(m.helmetStyle==='roman'&&!helmet.userData.romanFit259){
      helmet.scale.multiply(new THREE.Vector3(1.15,1.03,1.08));
      const headScale=m.helmetFit?.scale||[1,1,1];
      helmet.position.y+=.016*headScale[1];helmet.position.z+=.004*headScale[2];
      helmet.userData.romanFit259=true;
    }
    globalThis.GladiatorAppearance?.fitHelmet?.(m);
    m.gear.helmet.group.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material = wornMaterial(o.material); } });
    const data = m.equipmentFit164; if (!data) return;
    lining(m,data);
    const T = THREE;
    for (const name of slots) {
      const group = m.gear[name].group;
      if (group.userData.fitted164 || group.userData.rigidArmour196) continue;
      group.updateMatrix();
      const placement = group.matrix.clone();
      // The imported caps were centred in front of the deltoid; the full cuirass
      // also had 7 cm of excess depth. Keep these corrections out of item previews.
      if (name === 'shoulder' || name === 'otherShoulder') placement.elements[14] -= .05;
      if (name === 'collar') placement.elements[14] -= .045;
      if (name === 'chest' && m.chestModel === 'gladiator_chest') placement.multiply(new T.Matrix4().makeScale(1,1,.84));
      // Narrow the worn front plate to the ribs; keep the item preview unchanged.
      if (name === 'chest' && m.chestModel === 'roman_chest') placement.multiply(new T.Matrix4().makeScale(.54/.62,1,1));
      if(name==='chest'&&m.chestModel==='kuro_chest'){
        const fit=data.kuroChestScale322=kuroChestFit(m,group,data),h=fit.height,r=fit.radial;
        placement.multiply(new T.Matrix4().makeTranslation(0,0,.075*h)).multiply(new T.Matrix4().makeScale(h*r,h,h*r)).multiply(new T.Matrix4().makeTranslation(0,0,-.075));
      }
      const base = data.anchors[name].clone().multiply(placement), meshes = [];
      group.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) meshes.push(o); });
      for (const old of meshes) {
        old.updateMatrix(); const local = old.matrix.clone();
        for (let parent = old.parent; parent && parent !== group; parent = parent.parent) { parent.updateMatrix(); local.premultiply(parent.matrix); }
        const kuro=name==='chest'&&m.chestModel==='kuro_chest';let bridge=false;
        if(kuro)for(let node=old;node&&node!==group;node=node.parent)if(node.name==='kuro_chest_bridges'){bridge=true;break;}
        const geometry = fitGeometry(old.geometry,base.clone().multiply(local),data,name,name==='chest'&&m.chestModel==='roman_chest',kuro&&!bridge,bridge);
        const mesh = new T.SkinnedMesh(geometry,wornMaterial(old.material));
        mesh.name = old.name; mesh.userData = {...old.userData, wornEquipment164:true, ...(bridge?{kuroBridge322:true}:{})};
        mesh.castShadow = old.castShadow; mesh.receiveShadow = old.receiveShadow;
        // Rest-pose bounds are invalid during duck/roll; use the same policy as the body.
        mesh.frustumCulled = false;
        mesh.bind(data.body.skeleton,data.bind);
        old.parent.add(mesh); old.removeFromParent();
      }
      if(name==='chest'&&m.chestModel==='chest_plate'){
        strapMaterial=strapMaterial||new T.MeshStandardMaterial({color:0x211b16,roughness:.8,metalness:.05,side:T.DoubleSide});
        const mesh=new T.SkinnedMesh(fitGeometry(straps(data),new T.Matrix4(),data,'strap'),wornMaterial(strapMaterial));
        mesh.name='fitted-breastplate-straps';mesh.userData.wornEquipment164=true;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.bind(data.body.skeleton,data.bind);group.add(mesh);
      }
      group.userData.fitted164 = true;
    }
  }
  const officerNames = Object.freeze({
    officer_chest: 'Roma subayı göğüs zırhı',
    officer_chest_black: 'Siyah Roma subayı göğüs zırhı',
    roman_chest: 'Roma göğüs zırhı',
    kuro_chest: 'Kuro göğüs zırhı'
  });
  const officerTemplates = new Map(), officerLoads = new Map(), officerFailures = new Map();
  let pendingChest;
  async function makeOfficer(id) {
    const T = THREE;
    if (id === 'officer_chest_black') {
      const [base, map] = await Promise.all([
        loadOfficer('officer_chest'),
        new T.TextureLoader().loadAsync('assets/armor-v295/officer_chest_black.jpg')
      ]);
      const variant = base.clone(true);
      map.colorSpace = T.SRGBColorSpace;
      map.flipY = false;
      variant.traverse(mesh => {
        if (!mesh.isMesh) return;
        const material = mesh.material.clone();
        material.name = 'OfficerBlack';
        material.map = map;
        mesh.material = material;
      });
      return variant;
    }
    if(id === 'kuro_chest') return globalThis.LudusEquipmentCatalog.load(THREE,id);
    const bytes = await ArenaAssetLoad(id === 'roman_chest' ? 'assets/armor-v301/roman_chest.glb' : 'assets/armor-v295/officer_chest.glb');
    const {scene} = await new T.GLTFLoader().parseAsync(bytes, '');
    // The exported mesh is centred and faces +Z. Size the worn shell once;
    // the black material reuses these same immutable geometry buffers.
    const size = new T.Box3().setFromObject(scene).getSize(new T.Vector3());
    const target = id === 'roman_chest' ? new T.Vector3(.62,.605,.28) : new T.Vector3(.88,.605,.425);
    const scale = new T.Matrix4().makeScale(target.x/size.x,target.y/size.y,target.z/size.z);
    scene.traverse(mesh => {
      if (!mesh.isMesh) return;
      mesh.geometry.applyMatrix4(scale);
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
      mesh.material.envMapIntensity = .8;
      mesh.castShadow = mesh.receiveShadow = true;
    });
    return scene;
  }
  function loadOfficer(id) {
    if (!Object.hasOwn(officerNames,id)) return Promise.reject(Error('Bilinmeyen subay zırhı'));
    if (officerTemplates.has(id)) return Promise.resolve(officerTemplates.get(id));
    if (!officerLoads.has(id)) {
      const task = makeOfficer(id).then(group => {
        group.name = officerNames[id];
        group.userData.armourModel = id;
        officerTemplates.set(id,group);
        officerFailures.delete(id);
        return group;
      }).catch(error => {
        const delay = Math.min(60000,(officerFailures.get(id)?.delay || 2500)*2);
        officerFailures.set(id,{delay,retryAt:Date.now()+delay});
        throw error;
      }).finally(() => officerLoads.delete(id));
      officerLoads.set(id,task);
    }
    return officerLoads.get(id);
  }
  function requestOfficerIfDue(id) {
    if (officerLoads.has(id)) return;
    const failure = officerFailures.get(id);
    if (failure && Date.now() < failure.retryAt) return;
    loadOfficer(id).catch(error=>console.warn('Subay zırhı yüklenemedi',error));
  }
  const officer = Object.freeze({
    names:officerNames, has:id=>Object.hasOwn(officerNames,id),
    peek(id) {
      if (officerFailures.has(id)) requestOfficerIfDue(id);
      return officerTemplates.get(id);
    },
    load:loadOfficer,
    request(id) {
      const template = officerTemplates.get(id);
      if (template) return template;
      requestOfficerIfDue(id);
      if (!pendingChest) {
        pendingChest = new THREE.Group();
        pendingChest.userData.pendingEquipment = true;
      }
      return pendingChest;
    }
  });
  function placeChest(group,id) {
    if (id === 'kuro_chest') group.position.set(0,0,0);
    else if (officer.has(id)) group.position.set(-.010,-.078,.039);
    else group.position.set(-.025,-.09,id === 'chest_plate' ? .17 : .04);
  }
  // Called only after the last actor using a cosmetic body shape is disposed.
  function releaseBody(geometry){
    for(const entry of bodyVariants.get(geometry)||[]){if(entry.variants.get(entry.key)===entry.geometry)entry.variants.delete(entry.key);entry.geometry.dispose();}
    bodyVariants.delete(geometry);surfaces.delete(geometry);
    const shell=bodies.get(geometry);if(shell){shell.mesh.geometry.dispose();shell.mesh.material.dispose();shell.torso?.geometry.dispose();shell.straps?.dispose();bodies.delete(geometry);}
  }
  return { capture, sync, officer, placeChest, releaseBody };
})();
