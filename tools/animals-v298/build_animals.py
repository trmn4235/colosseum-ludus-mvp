"""Bake the credited source animals into self-contained, +Z-forward arena GLBs."""

import argparse
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation

from glb import Model, PATHS, matrix, mesh_points, rotation, trs

HZ=24
JAG='skeleton #1|skeleton #1|skeleton #1|All Animations_skeleton #1'
SPECS={
 'lion':dict(yaw=-157.3,height=1.33,body=(12,27),feet=(17,22,32,43),
             head=38,jaw=36,base=('Idle',0),clips={
                 'idle':'Idle','walk':'Walk','run':'Runing Fast','swipe':'Attack Right Paw','bite':'Attack Jaw','death':'Death','taunt':'Roarning'}),
 'tiger':dict(yaw=90,height=1.25,body=(9,12),feet=(30,36,42,48),
              head=14,jaw=22,base=('Walk',.95),clips={
                 'walk':'Walk','run':'Run','bite':('Attack',.37,1.46,1.08),'taunt':'Howl'}),
 'jaguar':dict(yaw=30,height=.96,body=(8,12),feet=(145,183,235,279),
               head=16,jaw=48,base=(JAG,0),clips={
                   'idle':(JAG,0,1.3,2.5),'taunt':(JAG,1.32,4.72,2.7)}),
 'bear':dict(yaw=0,height=1.66,body=(12,25),feet=(16,21,30,52),
             head=34,jaw=35,base=('Stand_Breathing_01',0),clips={
                 'idle':'Stand_Breathing_01','walk':'Walk','run':'Run','swipe':'Attack_StandAngry_01_High',
                 'charge':'Attack_Run_01_AttackF','hit':('Hit_Stand_F01',0,1.08,.72),'death':'Death_Stand_R01','taunt':'StandAngry_Breathing_01'}),
 'elephant':dict(yaw=0,height=2.75,body=(47,14),feet=(19,24,52,57),
                 head=26,jaw=35,base=('TRS|idle',0),clips={
                     'idle':'TRS|idle','walk':'TRS|walk','run':'TRS|run','sweep':'TRS|attack',
                     'charge':'TRS|run attack','hit':'TRS|hit front','hitLeft':'TRS|hit left','hitRight':'TRS|hit right',
                     'death':'TRS|death','taunt':'TRS|idle Trumped'}),
}

def time_grid(duration):
    return np.linspace(0,duration,max(2,round(duration*HZ)+1))

def curve(x,points):
    return np.interp(x,*zip(*points))

def smooth(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)

def load_clip(m, arg):
    if isinstance(arg,str):
        arg=(arg,0,m.duration(arg),m.duration(arg))
    clip,first,last,duration=arg
    t=time_grid(duration)
    mapped=np.interp(t,[0,duration],[first,last])
    tracks=m.tracks(clip,mapped)
    return t,[m.pose(tracks,i) for i in range(len(t))]

def base_pose(model,spec):
    name,t=spec['base']
    return model.pose(model.tracks(name,[t]),0)

def local_delta(world, rotation_world):
    return rotation(world).inv()*rotation_world*rotation(world)

def additive(model, base, corrections, shift=None):
    world=model.worlds(base)
    pose=[list(a) for a in base]
    for i,r in corrections.items():
        pose[i][1]=(Rotation.from_quat(pose[i][1])*local_delta(world[i],r)).as_quat()
    if shift is not None:
        i,displacement=shift
        pose[i][0]=pose[i][0]+np.linalg.solve(world[model.parents[i],:3,:3],displacement) if i in model.parents else pose[i][0]+displacement
    return pose

def retarget(source, target, source_base, target_base, source_poses, pairs, source_yaw, target_yaw,
             source_body, target_body, vertical_factor=1, align_trunk=False):
    sw=source.worlds(source_base)
    tw=target.worlds(target_base)
    axis=target_yaw.inv()*source_yaw
    base_source=Rotation.from_matrix(np.array([rotation(sw[i]).as_matrix() for i in range(len(sw))]))
    base_target=Rotation.from_matrix(np.array([rotation(tw[i]).as_matrix() for i in range(len(tw))]))
    by_target={b:a for a,b in pairs}
    trunk=[(a,b) for a,b in pairs if 'proboscis' in target.nodes[b].get('name','')]
    results=[]
    for sample in source_poses:
        animated=source.worlds(sample)
        pose=[list(a) for a in target_base]
        matrices={}
        def place(i):
            if i in matrices: return matrices[i]
            parent=place(target.parents[i]) if i in target.parents else np.eye(4)
            t,r,s=pose[i]
            if i in by_target:
                a=by_target[i]
                delta=rotation(animated[a])*base_source[a].inv()
                goal=axis*delta*axis.inv()*base_target[i]
                if align_trunk and any(b==i for _,b in trunk):
                    next_source=next((j for j in source.nodes[a].get('children',[]) if 'trunk' in source.nodes[j].get('name','')),None)
                    next_target=next((j for j in target.nodes[i].get('children',[]) if 'proboscis' in target.nodes[j].get('name','')),None)
                    if next_source is not None and next_target is not None:
                        tangent=axis.apply(animated[next_source,:3,3]-animated[a,:3,3])
                        current=(goal*base_target[i].inv()).apply(tw[next_target,:3,3]-tw[i,:3,3])
                        u=current/np.linalg.norm(current)
                        v=tangent/np.linalg.norm(tangent)
                        cross=np.cross(u,v)
                        norm=np.linalg.norm(cross)
                        if norm>1e-6:
                            goal=Rotation.from_rotvec(cross/norm*np.arctan2(norm,np.dot(u,v)))*goal
                r=(rotation(parent).inv()*goal).as_quat()
            if i==target_body:
                rise=(animated[source_body,1,3]-sw[source_body,1,3])*vertical_factor
                t=t+np.linalg.solve(parent[:3,:3],[0,rise,0])
            pose[i]=(t,r,s)
            matrices[i]=parent@matrix(pose[i])
            return matrices[i]
        for i in range(len(pose)): place(i)
        results.append(pose)
    return results

def elephant_attack(donor,m,base):
    key={
        10:'DEF-pelvis',11:'DEF-spine_01',12:'DEF-spine_02',13:'DEF-spine_03',14:'DEF-spine_04',
        25:'DEF-neck_01',26:'DEF-head',27:'DEF-ear_root.L',28:'DEF-ear_mid_02.L',29:'DEF-ear_mid_03.L',
        31:'DEF-ear_root.R',32:'DEF-ear_mid_02.R',33:'DEF-ear_mid_03.R',35:'DEF-jaw',
        47:'DEF-pelvis',58:'DEF-tail_01',59:'DEF-tail_03',60:'DEF-tail_05',61:'DEF-tail_07',
    }
    for start,side in [(15,'L'),(20,'R'),(48,'L'),(53,'R')]:
        fore=start<25
        for j,bone in enumerate(['humerus','forearm','manus','pad_fore'] if fore else ['femur','tibia','pes','pad_hind']):
            key[start+j]='DEF-'+bone+'.'+side
    for j,n in enumerate([1,2,4,6,8,10,12,14,16]):
        key[37+j]=f'DEF-trunk_{n:02d}'
    t,poses=load_clip(donor,'05_Attack')
    donor_base=base_pose(donor,{'base':('01_Idle',0)})
    pairs=[(donor.names[k],i) for i,k in key.items()]
    out=retarget(donor,m,donor_base,base,poses,pairs,Rotation.identity(),Rotation.identity(),donor.names['DEF-pelvis'],10,.39,True)
    # Small easing handles blend into and out of the original 6-second performance.
    for i,s in enumerate(t):
        w=smooth(min(s/.20,(6-s)/.33))
        if w<1: out[i]=blend(base,out[i],w)
    return t,out

def blend(first,second,w):
    result=[]
    for a,b in zip(first,second):
        q=b[1] if np.dot(a[1],b[1])>=0 else -np.asarray(b[1])
        r=(1-w)*np.asarray(a[1])+w*q
        result.append((np.asarray(a[0])*(1-w)+np.asarray(b[0])*w,r/np.linalg.norm(r),
                       np.asarray(a[2])*(1-w)+np.asarray(b[2])*w))
    return result

def boar_rig(model):
    node=next(n for n in model.nodes if 'mesh' in n)
    slot=model.nodes.index(node)
    prim=model.doc['meshes'][node['mesh']]['primitives'][0]
    attributes=prim['attributes']
    frame=model.world[slot]
    positions=model.get(attributes['POSITION'])@frame[:3,:3].T+frame[:3,3]
    normals=model.get(attributes['NORMAL'])@rotation(frame).as_matrix().T
    positions[:,1]+=1.349
    positions[:,2]-=1.61
    scale=.35
    positions*=scale
    attributes['POSITION']=model.put(positions,'VEC3',bounds=True,target=34962)
    attributes['NORMAL']=model.put(normals,'VEC3',target=34962)
    if 'TANGENT' in attributes:
        tangents=model.get(attributes['TANGENT'])
        tangents[:,:3]=rotation(frame).apply(tangents[:,:3])
        attributes['TANGENT']=model.put(tangents,'VEC4',target=34962)
    new=[dict(name='Boar surface',mesh=node['mesh'],skin=0)]
    anatomy=[('pelvis',None,[0,.59,-.43]),('chest',0,[0,.64,.20]),
             ('neck',1,[0,.63,.40]),('head',2,[0,.59,.59]),('jaw',3,[0,.46,.65]),
             ('tail',0,[0,.54,-.65])]
    for fore in (False,True):
        for side in (-1,1):
            x=side*(.125 if fore else .135)
            z=.24 if fore else -.44
            base=len(anatomy)
            anatomy.extend([(f'upper{base}',1 if fore else 0,[x,.47,z]),
                            (f'lower{base}',base,[x,.27,z+(-.07 if fore else .07)]),
                            (f'hoof{base}',base+1,[x,.12,z+.05])])
    joints=np.array([joint[2] for joint in anatomy])
    for i,(name,parent,point) in enumerate(anatomy):
        t=np.array(point)-(joints[parent] if parent is not None else 0)
        new.append(dict(name=name,translation=t.tolist()))
        if parent is not None: new[1+parent].setdefault('children',[]).append(i+1)
    model.nodes[:]=new
    model.parents={child:i for i,n in enumerate(new) for child in n.get('children',[])}
    model.doc['scenes']=[{'nodes':[0,1]}]
    model.doc['scene']=0
    model.reset_rest()
    inverse=np.linalg.inv(model.world[1:]).transpose(0,2,1)
    model.doc['skins']=[dict(joints=list(range(1,len(new))),skeleton=1,inverseBindMatrices=model.put(inverse,'MAT4'))]
    x,y,z=positions.T
    w=np.zeros((len(y),len(anatomy)))
    front=smooth((z+.3)/.72)
    neck=smooth((z-.32)/.28)
    jaw=smooth((z-.60)/.19)*smooth((.50-y)/.14)*.65
    tail=smooth((-.58-z)/.14)*smooth((.62-y)/.21)
    w[:,0]=(1-front)*(1-tail)
    w[:,1]=front*(1-neck)
    w[:,2]=front*neck*(1-smooth((z-.45)/.19))
    w[:,3]=front*neck*smooth((z-.45)/.19)*(1-jaw)
    w[:,4]=front*neck*smooth((z-.45)/.19)*jaw
    w[:,5]=tail
    for k in (6,9,12,15):
        cx,cy,cz=joints[k]
        side=np.sign(cx)
        area=smooth((x*side-.045)/.07)*smooth((.33-abs(z-cz))/.17)*smooth((.52-y)/.18)
        lower=smooth((.40-y)/.21)
        hoof=smooth((.19-y)/.11)
        w*=1-area[:,None]
        w[:,k]=area*(1-lower)
        w[:,k+1]=area*lower*(1-hoof)
        w[:,k+2]=area*lower*hoof
    ids=np.argsort(w,axis=1)[:,-4:]
    weights=np.take_along_axis(w,ids,axis=1)
    weights/=weights.sum(axis=1,keepdims=True)
    attributes['JOINTS_0']=model.put(ids,'VEC4',5121,target=34962)
    attributes['WEIGHTS_0']=model.put(weights,'VEC4',target=34962)
    return dict(yaw=0,height=.88,body=(1,2),feet=(9,12,15,18),head=4,jaw=5,clips={})

def authored(model,spec,base,kind):
    duration={'idle':2.2,'walk':.93,'run':.52,'swipe':1.15,'bite':1.02,
              'charge':1.32,'hit':.53,'death':1.35,'taunt':1.65}[kind]
    t=time_grid(duration)
    yaw=Rotation.from_euler('y',spec['yaw'],degrees=True)
    ox,oy,oz=yaw.inv().apply(np.eye(3))
    height=np.ptp(mesh_points(model,model.worlds(base))[:,1])
    body,chest=spec['body']; head=spec['head']; jaw=spec['jaw']
    boar=not model.clips
    legs=[(i,i+1) for i in (7,10,13,16)] if boar else []
    if kind=='swipe' and not boar:
        legs=spec.get('fore',[])
    poses=[]
    for u in t/duration:
        cycle=np.sin(2*np.pi*u)
        wind=smooth(u/.3)*(1-smooth((u-.34)/.19))
        impact=smooth((u-.29)/.24)*(1-smooth((u-.60)/.40))
        hurt=np.sin(np.pi*u)**1.5
        fall=smooth((u-.12)/.71)
        rot={}
        shift=0
        def twist(i,angles):
            rot[i]=Rotation.from_rotvec((ox*angles[0]+oy*angles[1]+oz*angles[2])*np.pi/180)
        if kind in ('idle','taunt'):
            twist(chest,(1.1*cycle,0,.9*cycle))
            twist(head,(2*cycle+(-14*hurt if kind=='taunt' else 0),2.4*cycle,0))
            if kind=='taunt': twist(jaw,(13*hurt,0,0))
            if boar: twist(6,(0,13*cycle,0))
        elif kind in ('walk','run'):
            run=kind=='run'
            shift=height*(.042 if run else .015)*np.sin(2*np.pi*u)**2
            twist(chest,((3.5 if run else 1.5)*cycle,1.5*cycle,1.1*cycle))
            twist(head,(-2.5*cycle,0,0))
            for (upper,lower),offset in zip(legs,(0,.5,.5,0) if run else (0,.5,.25,.75)):
                phase=2*np.pi*(u+offset)
                twist(upper,((49 if run else 31)*np.sin(phase),0,0))
                twist(lower,((59 if run else 27)*max(0,-np.cos(phase)),0,0))
        elif kind in ('bite','swipe','charge'):
            twist(body,(-8*wind+6*impact,0,0))
            twist(chest,(-9*wind+13*impact,-9*wind+7*impact,0))
            lead=16 if boar and kind=='charge' else 0
            twist(head,((14+lead)*wind-(24-lead)*impact,6*wind-5*impact,0))
            twist(jaw,(6*wind+18*impact,0,0))
            if boar:
                for (upper,lower),side in zip(legs,(1,-1,-1,1)):
                    twist(upper,(22*wind*side-28*impact*side,0,0))
                    twist(lower,(15*impact,0,0))
            elif legs:
                upper,lower=legs[0]
                twist(upper,(-14*wind-52*impact,0,-8*impact))
                twist(lower,(37*wind+12*impact,0,0))
            shift=height*(-.055*wind+.085*impact)
        elif kind=='hit':
            twist(body,(0,-8*hurt,8*hurt))
            twist(chest,(-6*hurt,-6*hurt,-3*hurt))
            twist(head,(-14*hurt,14*hurt,0))
            shift=-height*.055*hurt
        elif kind=='death':
            twist(body,(-7*fall,3*fall,88*fall))
            twist(chest,(7*fall,-9*fall,6*fall))
            twist(head,(11*fall,13*fall,13*fall))
            twist(jaw,(11*fall,0,0))
            for (upper,lower) in legs:
                twist(upper,(-29*fall,0,0));twist(lower,(36*fall,0,0))
        poses.append(additive(model,base,rot,(body,[0,shift,0])))
    return t,poses

def cat_pairs():
    pairs=[(12,8),(23,9),(25,10),(26,11),(27,12),(33,13),(34,14),(35,15),(38,16),(36,48)]
    for src,dst in [(28,180),(39,142),(13,276),(18,232)]:
        pairs.extend((src+i,dst+i) for i in range(4))
    return pairs

def install_wrapper(m,spec,base):
    yaw=Rotation.from_euler('y',spec['yaw'],degrees=True)
    w=m.worlds(base)
    points=yaw.apply(mesh_points(m,w))
    body=yaw.apply(w[list(spec['body']),:3,3].mean(axis=0))
    height=np.ptp(points[:,1])
    scale=spec['height']/height
    translation=-np.array([body[0],points[:,1].min(),body[2]])*scale
    scene=m.doc['scenes'][m.doc.get('scene',0)]
    index=len(m.nodes)
    m.nodes.append(dict(name='ArenaOrigin',children=scene['nodes'],translation=translation.tolist(),
                        rotation=yaw.as_quat().tolist(),scale=[scale]*3))
    scene['nodes']=[index]
    for child in m.nodes[index]['children']: m.parents[child]=index
    m.reset_rest()
    return index,trs(m.nodes[index])

def bake(m,spec,wrapper,t,poses,kind):
    index,root=wrapper
    track={}
    # Correct authored trajectory and ground in the exported data. Preserve short physical
    # shifts and jumps, and let the arena integrate movement in world space.
    for pose in poses: pose.append(list(root))
    first=m.worlds(poses[0])[list(spec['body']),:3,3].mean(axis=0)
    last=m.worlds(poses[-1])[list(spec['body']),:3,3].mean(axis=0)
    for k,(s,p) in enumerate(zip(t,poses)):
        u=s/t[-1]
        world=m.worlds(p)
        body=world[list(spec['body']),:3,3].mean(axis=0)
        drift=(body-first)-u*(last-first)
        origin=np.array(root[0])
        correction=-body+np.clip(drift,-.20,.20)
        if kind in {'walk','run'}: correction=-body
        origin[[0,2]]+=correction[[0,2]]
        points=mesh_points(m,world)
        low=float(points[:,1].min())
        if kind=='death':
            # Keep the body above the sand as the support shifts from paws to flank.
            origin[1]-=low
        elif kind=='run':
            origin[1]-=min(0,low)
        else:
            origin[1]-=min(.055,low)
        p[index][0]=origin
        for i,transform in enumerate(p):
            if i==index or i in spec['relevant']:
                for path,value in zip(PATHS,transform):
                    track.setdefault((i,path),[]).append(value)

    if kind in {'idle','walk','run'}:
        # Micro-blend only the seam. The beginning remains the source artist's pose.
        window=min(.105,t[-1]*.14)
        for (node,path),values in track.items():
            for j in np.where(t>t[-1]-window)[0]:
                w=smooth(1-(t[-1]-t[j])/window)
                a,b=np.asarray(values[j]),np.asarray(values[0])
                if path=='rotation' and np.dot(a,b)<0: b=-b
                values[j]=(1-w)*a+w*b
                if path=='rotation': values[j]/=np.linalg.norm(values[j])
    return m.animation(kind,t,{k:np.asarray(v) for k,v in track.items()})

def clear_unused_joint_indices(model):
    for mesh in model.doc['meshes']:
        for primitive in mesh['primitives']:
            attributes=primitive['attributes']
            for key in [k for k in attributes if k.startswith('JOINTS_')]:
                weights=model.get(attributes[key.replace('JOINTS_','WEIGHTS_')])
                joints=model.get(attributes[key])
                mask=(weights==0)&(joints!=0)
                if not mask.any():
                    continue
                joints[mask]=0
                component=model.doc['accessors'][attributes[key]]['componentType']
                attributes[key]=model.put(joints,'VEC4',component,target=34962)

def relevant_nodes(m):
    required=set()
    for n in m.nodes:
        if 'skin' not in n: continue
        skin=m.doc['skins'][n['skin']]
        for p in m.doc['meshes'][n['mesh']]['primitives']:
            a=p['attributes']
            joints=m.get(a['JOINTS_0'])
            weights=m.get(a['WEIGHTS_0'])
            required.update(skin['joints'][j] for j in np.unique(joints[weights>0]))
    for i in tuple(required):
        while i in m.parents:
            i=m.parents[i]
            required.add(i)
    return required

def produce(sources, output, requested):
    for name in requested:
        m=Model(sources/(name+'.glb'))
        spec=boar_rig(m) if name=='boar' else dict(SPECS[name])
        if name=='tiger': spec['fore']=[(33,34)]
        if name=='jaguar': spec['fore']=[(143,144)]
        base=base_pose(m,spec) if 'base' in spec else [list(v) for v in m.rest]
        clips={key:load_clip(m,clip) for key,clip in spec['clips'].items()}
        if name=='elephant':
            clips['trunkWhip']=elephant_attack(Model(sources/'donor-elephant.glb'),m,base)
        if name=='jaguar':
            lion=Model(sources/'lion.glb')
            source_base=base_pose(lion,SPECS['lion'])
            for key,clip in [('walk','Walk'),('run','Runing Fast'),('swipe','Attack Right Paw')]:
                t,poses=load_clip(lion,clip)
                out=retarget(lion,m,source_base,base,poses,cat_pairs(),
                    Rotation.from_euler('y',SPECS['lion']['yaw'],degrees=True),
                    Rotation.from_euler('y',spec['yaw'],degrees=True),12,8,.59)
                clips[key]=t,out
        for key in {'idle','walk','run','hit','death','taunt'}.union(
            {'charge','bite'} if name=='boar' else {'swipe','bite'} if name in {'jaguar','tiger'} else set()
        )-clips.keys():
            clips[key]=authored(m,spec,base,key)
        spec['relevant']=relevant_nodes(m)
        wrapper=install_wrapper(m,spec,base)
        animations=[]
        for key,(t,poses) in sorted(clips.items()):
            animation=bake(m,spec,wrapper,t,poses,key)
            if not animation['channels']: raise ValueError(f'No motion for {name}/{key}')
            animations.append(animation)
        clear_unused_joint_indices(m)
        m.textures()
        path=output/(name+'.glb')
        m.save(path,animations)
        print(name,path.stat().st_size,[(a['name'],len(a['channels'])) for a in animations],flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('sources',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('names',nargs='*',default=[])
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    produce(args.sources,args.output,args.names or ['elephant','lion','tiger','jaguar','bear','boar'])
