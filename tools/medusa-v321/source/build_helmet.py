"""Colosseum & Magnus — editable original reference-inspired helmet.
Run: blender -b --python build_helmet.py -- /absolute/output/directory
Blender coordinates: metres, Z up, -Y front. Origin: canonical naked-head centre.
"""
import bpy, math, os, sys, json, random
from mathutils import Vector
from math import sin, cos, pi, sqrt
from pathlib import Path
random.seed(80)
OUT=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path(__file__).resolve().parent.parent
OUT.mkdir(parents=True, exist_ok=True)
for p in ('textures','previews','source'): (OUT/p).mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for d in bpy.data.materials: bpy.data.materials.remove(d)
scene=bpy.context.scene
scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1

def mat(name,color,metallic,roughness):
    m=bpy.data.materials.new(name);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metallic;bs.inputs['Roughness'].default_value=roughness
    return m
gold=mat('Aurum • satin gold',(.65,.39,.105),1,.29)
trim=mat('Aurum • raised edge',(.8,.53,.20),1,.26)
dark=mat('Recessed bronze',(.255,.13,.035),1,.38)
leather=mat('Interior • oxblood leather',(.028,.012,.009),0,.72)
hair=mat('Horsehair • purple and burgundy',(.07,.012,.11),0,.90)

hair.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=0.0

def tex_image(name,w,h,pixels,colorspace='sRGB'):
    im=bpy.data.images.new(name,width=w,height=h,alpha=True)
    im.pixels.foreach_set(pixels); im.filepath_raw=str(OUT/'textures'/(name+'.png'));im.file_format='PNG';im.save();im.colorspace_settings.name=colorspace
    return im

# Portable UV texture for fine horsehair; opaque geometry avoids mobile alpha sorting.
import numpy as np
rng=np.random.default_rng(80);w=1024;h=512
u=np.linspace(0,1,w)[None,:];v=np.linspace(0,1,h)[:,None]
stripes=(.5+.5*np.sin(u*2*pi*5.7+.9*np.sin(u*21)))**3
strand=.62+.24*rng.random((1,w))+.09*np.sin(2*pi*(u*340+v*.25))
purple=np.array([.24,.025,.41]);red=np.array([.49,.022,.065])
rgb=(purple[None,None,:]*(1-stripes[:,:,None])+red[None,None,:]*stripes[:,:,None])*strand[:,:,None]
rgb=rgb*np.ones((h,1,1))*(.81+.18*np.sin(v*pi))[:,:,None]
arr=np.concatenate([rgb,np.ones((h,w,1))],axis=2).astype(np.float32)
im=tex_image('Sorguc_BaseColor',w,h,arr.reshape(-1))
nt=hair.node_tree;n=nt.nodes.new('ShaderNodeTexImage');n.image=im;nt.links.new(n.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])

def mesh(name,verts,faces,material,smooth=True,uv=None):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    ob.data.materials.append(material)
    for p in me.polygons:p.use_smooth=smooth
    if uv:
        layer=me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            for li in p.loop_indices:layer.data[li].uv=uv[me.loops[li].vertex_index]
    return ob
def active(ob):
    bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
def apply(ob):
    active(ob)
    for m in list(ob.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
def solid(ob,thickness=.0025,bevel=.0008,interior=False):
    s=ob.modifiers.new('Forged wall thickness','SOLIDIFY');s.thickness=thickness;s.offset=-1
    if interior:
        ob.data.materials.append(leather);s.material_offset=1;s.material_offset_rim=0
    if bevel:
        b=ob.modifiers.new('Soft forged edges','BEVEL');b.width=bevel;b.segments=2
    apply(ob)
    return ob
def tube(name,points,radius,material=trim,sides=5,closed=False):
    points=[Vector(p) for p in points];verts=[];faces=[];cnt=len(points)
    for i,p in enumerate(points):
        d=(points[(i+1)%cnt]-points[(i-1)%cnt]) if closed or 0<i<cnt-1 else (points[1]-points[0] if i==0 else points[-1]-points[-2])
        d.normalize();ref=Vector((1,0,0)) if abs(d.x)<.85 else Vector((0,1,0));a=d.cross(ref).normalized();b=d.cross(a).normalized()
        for k in range(sides):verts.append(p+radius*(a*cos(k*2*pi/sides)+b*sin(k*2*pi/sides)))
    for i in range(cnt if closed else cnt-1):
        for k in range(sides):faces.append((i*sides+k,i*sides+(k+1)%sides,((i+1)%cnt)*sides+(k+1)%sides,((i+1)%cnt)*sides+k))
    if not closed:faces.extend([tuple(range(sides-1,-1,-1)),tuple((cnt-1)*sides+k for k in range(sides))])
    return mesh(name,verts,faces,material)
def interp(x,keys):
    for (a,va),(b,vb) in zip(keys,keys[1:]):
        if a<=x<=b:
            t=(x-a)/(b-a); t=t*t*(3-2*t);return va+(vb-va)*t
    return keys[0][1] if x<keys[0][0] else keys[-1][1]
def aa(t): return min(t%(2*pi),2*pi-(t%(2*pi)))
def brow(t):return interp(aa(t),[(0,.021),(.54,.038),(1.05,.012),(1.5,-.009),(pi,-.025)])
def cap(t,q):
    z=brow(t)+( .151-brow(t))*sin(q*pi/2)
    r=max(0,cos(q*pi/2))**.65
    return (.110*r*sin(t),-.129*r*cos(t),z)
N=96;R=20
verts=[];uv=[];faces=[]
for j in range(R+1):
    for i in range(N+1):verts.append(cap(2*pi*i/N,j/R));uv.append((i/N,j/R))
for j in range(R):
    for i in range(N):a=j*(N+1)+i;faces.append((a,a+1,a+N+2,a+N+1))
dome=mesh('01_Hollow_helmet_shell',verts,faces,gold,uv=uv)
# Merge the pole before solidification.
active(dome);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.00001);bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');solid(dome,bevel=0,interior=True)

# Lower bowl with a real open face, eye holes and ear clearance.
def cheek_top(t):
    a=aa(t)
    return interp(a,[(.20,-.049),(.60,-.021),(1.05,brow(1.05))]) if a<1.05 else brow(t)+.0003
def cheek_bottom(t):return interp(aa(t),[(.20,-.195),(.65,-.171),(1.10,-.115),(1.47,-.051),(1.75,-.072),(2.1,-.112),(pi,-.117)])
def cheek(t,q):
    # The lower front edge sweeps back a little to clear the mouth and jaw.
    d=.085*q*max(0,1-aa(t)/1.2)
    t=t+d if t<pi else t-d
    z=cheek_top(t)*(1-q)+cheek_bottom(t)*q
    return (.110*(1+.04*q)*sin(t),-.129*(1+.055*q)*cos(t),z)
N=100;R=12;v=[];f=[];uv=[]
for j in range(R+1):
    for i in range(N+1):t=.20+(2*pi-.4)*i/N;v.append(cheek(t,j/R));uv.append((i/N,j/R))
for j in range(R):
    for i in range(N):a=j*(N+1)+i;f.append((a,a+N+1,a+N+2,a+1))
lower=mesh('02_Cheek_plates_and_nape',v,f,gold,uv=uv);solid(lower,bevel=0,interior=True)
# Continuous trim on eye-line and open cheek boundaries.
for side in (-1,1):
    ts=[.2+(pi-.2)*i/75 for i in range(76)]
    upper=[cheek(t if side==1 else 2*pi-t,0) for t in ts]
    bottom=[cheek(t if side==1 else 2*pi-t,1) for t in ts[::-1]]
    front=[cheek(.2 if side==1 else 2*pi-.2,q/18) for q in range(18,-1,-1)]
    tube('Cheek rolled edge',upper+bottom+front,.00165,trim,6)
    # Additional fine inset border under eyes and around cheek tips.
    pts=[]
    for t in np.linspace(.23,1.05,29):
        x,y,z=cheek(t if side==1 else 2*pi-t,.027);pts.append((x*1.01,y*1.01,z-.001))
    for q in np.linspace(.03,.94,30):
        x,y,z=cheek(.23 if side==1 else 2*pi-.23,q);pts.append((x*1.01,y*1.01,z))
    tube('Cheek engraved border',pts,.0007,dark,4)
    pts=[cap(t if side==1 else 2*pi-t,0) for t in np.linspace(0,1.6,65)]
    tube('Sculpted brow rim',pts,.00225,trim,6)
    pts=[cap(t if side==1 else 2*pi-t,.037) for t in np.linspace(.04,1.55,62)]
    tube('Brow fine border',pts,.00085,dark,4)

# Long, rounded central nasal guard, convex at the midline.
v=[];f=[]
for j in range(17):
    q=j/16;z=.025-.132*q;width=.015*(1-q)+.0073*q
    for k in range(7):
        u=-1+2*k/6
        endround=.006*sqrt(max(0,1-u*u))*q**12
        v.append((u*width,-.130-.0085*(1-u*u)-.006*q,z-endround))
for j in range(16):
    for k in range(6):a=j*7+k;f.append((a,a+7,a+8,a+1))
nose=mesh('03_Nasal_guard',v,f,gold);solid(nose,bevel=0,interior=True)
for s in [-1,1]:
    pts=[]
    for j in range(21):
        q=j/20;pts.append((s*(.015*(1-q)+.0073*q),-.130-.006*q,.025-.132*q))
    tube('Nasal rim',pts,.0013,trim,6)
tube('Nasal tip',[(.0073*cos(a),-.136-.003*sin(a),-.107-.006*sin(a)) for a in np.linspace(0,pi,14)],.0013,trim,6)

# Rear interior brow liner: no sealed bottom or face-blocking insert.
liner_v=[];liner_f=[]
for j in range(2):
    for i in range(65):
        t=1.0+(2*pi-2)*i/64;x,y,z=cap(t,.055+j*.045);liner_v.append((x*.973,y*.973,z-.002))
for i in range(64):liner_f.append((i,i+1,i+66,i+65))
solid(mesh('04_Inner_leather_band',liner_v,liner_f,leather),.0012,0)

# Gold crest follows the sagittal dome, with narrow fluted side plates.
def crest(a,r,x=0):return (x,-.129*cos(a)*(r/.14),.009+r*sin(a))
a0=.83;a1=3.32;N=64
for side in (-1,1):
    v=[];f=[]
    for j,r in enumerate([.140,.185]):
        for i in range(N+1):v.append(crest(a0+(a1-a0)*i/N,r,side*.0105))
    for i in range(N):f.append((i,i+1,N+i+2,N+i+1))
    ob=mesh('05_Crest_gilded_side',v,f,gold);solid(ob,.002,0)
    for r in (.142,.149,.176,.183):tube('Crest border', [crest(a,r,side*.012) for a in np.linspace(a0,a1,65)],.0014,trim,5)
    for i,a in enumerate(np.linspace(a0+.055,a1-.055,30)):
        pts=[]
        # Capsule-shaped fluting, echoing the reference's gold crest base.
        for k in range(13):
            b=2*pi*k/12;pts.append(crest(a+.017*cos(b),.1625+.0114*sin(b),side*.0122))
        tube('Crest fluting',pts,.00085,trim,4)
# close top/bottom of crest base
v=[];f=[]
for i in range(N+1):
    a=a0+(a1-a0)*i/N
    for r,x in [(.140,-.0105),(.185,-.0105),(.185,.0105),(.140,.0105)]:v.append(crest(a,r,x))
for i in range(N):
    for k in [1,3]:f.append((4*i+k,4*(i+1)+k,4*(i+1)+(k+1)%4,4*i+(k+1)%4))
f.extend([(0,1,2,3),tuple(4*N+k for k in (3,2,1,0))])
mesh('06_Crest_support',v,f,gold)

# Opaque volumetric horsehair fan with radial UV fibres and individually broken tips.
v=[];f=[];uv=[];B=180;L=7
outer_r=[.301+.018*sin(a0+(a1-a0+.12)*i/B)+random.uniform(-.005,.005) for i in range(B+1)]
for side in (-1,1):
    offset=len(v)
    for j in range(L+1):
        t=j/L
        for i in range(B+1):
            a=a0-.015+(a1-a0+.12)*i/B
            r=.183+(outer_r[i]-.183)*t
            lean=.10*t*t
            base=Vector(crest(a+lean,r))
            if a>2.7:base.z-=.09*((a-2.7)/.78)**1.7*t
            base.x=side*(.014+.003*sin(t*pi))*(1-.12*t)
            v.append(base);uv.append((i/B,t))
    for j in range(L):
        for i in range(B):
            q=offset+j*(B+1)+i
            face=(q,q+1,q+B+2,q+B+1)
            f.append(face if side==1 else face[::-1])
side_count=(L+1)*(B+1)
for i in range(B):
    a=L*(B+1)+i;f.append((a,a+1,a+1+side_count,a+side_count))
for i in (0,B):
    for j in range(L):
        a=j*(B+1)+i;f.append((a,a+B+1,a+B+1+side_count,a+side_count))
plume=mesh('07_Purple_burgundy_horsehair',v,f,hair,uv=uv)

# Ornaments are original low relief geometry authored in the accompanying module.
sys.path.insert(0,str(Path(__file__).resolve().parent))
from helmet_ornaments import add_ornaments
add_ornaments(trim,dark)

assets=[o for o in scene.objects if o.type=='MESH']
for ob in assets:
    if not ob.data.uv_layers:
        active(ob);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(island_margin=.01);bpy.ops.object.mode_set(mode='OBJECT')
    # Orient disconnected shells and relief independently before export.
    active(ob);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')

# Large soft studio sources reveal metal and relief without hiding the real mesh.
scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.use_denoising=False
scene.world.color=(.22,.22,.22)
scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.28,.31,.36,1);scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.55
def area(name,loc,power,size,color, target=(0,0,.05),size_y=None):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='RECTANGLE';d.size=size;d.size_y=size_y or size;d.color=color
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Key softbox',(.5,-.7,.7),55,.65,(1,.88,.72),size_y=.9)
area('Cool fill',(-.5,-.35,.24),32,.5,(.7,.79,1),size_y=.7)
area('Rear rim',(.25,.5,.55),65,.45,(1,.78,.52))
area('Front strip',(0,-.6,.15),5,.09,(1,1,1),size_y=.5)
camd=bpy.data.cameras.new('Preview camera');cam=bpy.data.objects.new('Preview camera',camd);scene.collection.objects.link(cam);scene.camera=cam
camd.type='ORTHO';camd.ortho_scale=.63
scene.view_settings.view_transform='AgX'
scene.render.resolution_x=1100;scene.render.resolution_y=1100;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=True
def camera(loc,target=(0,0,.055)):
    cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
camera((.58,-.90,.34))
for im in bpy.data.images:
    if im.source=='FILE':im.pack()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Medusa-Migferi.blend'))

# Export a material-batched static asset. Separate editable construction stays in .blend.
bpy.ops.object.select_all(action='DESELECT')
for o in assets:o.select_set(True)
bpy.context.view_layer.objects.active=assets[0];bpy.ops.object.join();asset=bpy.context.object;asset.name='helmet_medusa_gold_lod0'
active(asset);bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
for m in list(asset.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
tr=asset.modifiers.new('Game triangulation','TRIANGULATE');apply(asset)
high_normals=asset.copy();high_normals.data=asset.data.copy();bpy.context.collection.objects.link(high_normals);high_normals.hide_render=True
active(asset)
de=asset.modifiers.new('Mobile geometry reduction','DECIMATE');de.ratio=.48;de.use_collapse_triangulate=True;apply(asset)
dt=asset.modifiers.new('Preserve curved surface shading','DATA_TRANSFER');dt.object=high_normals;dt.use_loop_data=True;dt.data_types_loops={'CUSTOM_NORMAL'};dt.loop_mapping='POLYINTERP_NEAREST';apply(asset)
bpy.data.objects.remove(high_normals,do_unlink=True)
asset.data.validate();asset.data.update()
asset['asset_id']='helmet-medusa-gold';asset['canonical_head_xyz_gltf']=[.1978765,.2702729,.22554745]
asset['front_axis']='glTF +Z';asset['pivot']='naked_head_center';asset['status']='integration_candidate_not_published'
bpy.ops.export_scene.gltf(filepath=str(OUT/'Medusa-Migferi.glb'),export_format='GLB',use_selection=True,export_apply=True,export_extras=True,export_yup=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
stats={'triangles':len(asset.data.polygons),'vertices':len(asset.data.vertices),'material_slots':len(asset.data.materials),'bytes':(OUT/'Medusa-Migferi.glb').stat().st_size,'bounds_blender':[[min((asset.matrix_world@v.co)[i] for v in asset.data.vertices) for i in range(3)],[max((asset.matrix_world@v.co)[i] for v in asset.data.vertices) for i in range(3)]]}

for name,loc in [('Onizleme',(.58,-.90,.34)),('On', (0,-1,.13)),('Yan',(.9,-.03,.18)),('Arka',(.6,.9,.25))]:
    camera(loc);scene.render.filepath=str(OUT/'previews'/(name+'.png'));bpy.ops.render.render(write_still=True)
camera((.58,-.90,.34));scene.render.resolution_x=512;scene.render.resolution_y=512
scene.render.filepath=str(OUT/'Medusa-Migferi-Icon.png');bpy.ops.render.render(write_still=True)
# FBX companion for Unreal; texture folder is retained next to the file.
active(asset)
bpy.ops.export_scene.fbx(filepath=str(OUT/'Medusa-Migferi.fbx'),use_selection=True,object_types={'MESH'},apply_unit_scale=True,axis_forward='-Y',axis_up='Z',use_mesh_modifiers=True,path_mode='COPY',embed_textures=True,add_leaf_bones=False,bake_anim=False)
# A separate lower-detail model for distance rendering.
dec=asset.modifiers.new('Distance LOD','DECIMATE');dec.ratio=.43;dec.use_collapse_triangulate=True;apply(asset)
asset.data.validate();asset.data.update()
asset.name='helmet_medusa_gold_lod1'
bpy.ops.export_scene.gltf(filepath=str(OUT/'Medusa-Migferi-LOD1.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
stats['lod1_triangles']=sum(len(p.vertices)-2 for p in asset.data.polygons);stats['lod1_bytes']=(OUT/'Medusa-Migferi-LOD1.glb').stat().st_size
(OUT/'mesh-stats.json').write_text(json.dumps(stats,indent=2))
print('HELMET_RESULT '+json.dumps(stats))
