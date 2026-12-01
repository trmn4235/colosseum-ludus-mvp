"""Normalize licensed source animals and bake compact, in-place combat GLBs.

Requires the three GLBs downloaded from the listed Sketchfab pages. Original
files stay outside the repository; only optimized credited derivatives ship.
"""
import argparse
import json
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'animals-v298'))
from glb import Model, np, Rotation, mesh_points
from build_animals import (load_clip, base_pose, install_wrapper, relevant_nodes,
                           bake, time_grid, additive, smooth, blend,
                           clear_unused_joint_indices)

RHINO='RHINOCEROS.001|RHINOCEROS.001|{}|Base Layer'
SPECS={
 'rhino':dict(yaw=0, height=1.65,body=(12,22),feet=(16,20,27,38),head=31,jaw=32,
              base=(RHINO.format('idleBreathe'),0),clips={
               'idle':RHINO.format('idleBreathe'),'walk':RHINO.format('walk'),
               'run':RHINO.format('run'),'horn':RHINO.format('simpleAttack'),
               'charge':RHINO.format('2HitAttack'),'hit':RHINO.format('getHit'),
               'death':RHINO.format('death')}),
 'hyena':dict(yaw=-.79,height=.95,body=(24,30),feet=(19,23,37,41),head=32,jaw=33,
              base=('Idle',0),clips={'idle':'Idle','walk':'Walk','run':'Run',
              'bite':'Attack','hit':'Hit Front','death':('Death',0,.5,.88),'taunt':'Fight Idle'}),
 'crocodile':dict(yaw=135.12,height=.42,body=(14,29),feet=(20,26,35,51),head=38,jaw=39,
              base=('crocodileidle',0),clips={'idle':'crocodileidle',
              'walk':('crocodilerun',0,.633,1.3),'run':'crocodilerun',
              'bite':('crocodileattack',0,.567,.98),
              'stomp':('crocodilestomp',0,.567,.85)})
}

def measured_gait(model,feet,clip):
    """Median rearward foot velocity during low stance, in normalized m/s."""
    times=np.linspace(0,model.duration(clip),81)
    tracks=model.tracks(clip,times)
    points=np.array([model.worlds(model.pose(tracks,i))[list(feet),:3,3] for i in range(len(times))])
    speed=np.diff(points[:,:,2],axis=0)/(times[1]-times[0])
    y=(points[:-1,:,1]+points[1:,:,1])*.5
    stance=(y<np.quantile(y,.30,axis=0)[None,:]+.02)&(speed<-.01)
    return round(float(np.median(-speed[stance])),2)

def crocodile_authored(m,spec,base,kind):
    """Short recoil and a settled side collapse, with articulated legs and tail."""
    duration=.50 if kind=='hit' else 1.65
    times=time_grid(duration)
    axes=Rotation.from_euler('y',spec['yaw'],degrees=True).inv().apply(np.eye(3))
    height=float(np.ptp(mesh_points(m,m.worlds(base))[:,1]))
    poses=[]
    for t in times:
        u=t/duration
        motion=np.sin(np.pi*u)**1.5 if kind=='hit' else smooth((u-.05)/.78)
        rotations={}
        def twist(node,xyz):
            rotations[node]=Rotation.from_rotvec(np.asarray(xyz)@axes*np.pi/180)
        if kind=='hit':
            twist(14,(0,-5*motion,3*motion));twist(29,(-2*motion,5*motion,0))
            twist(38,(-7*motion,11*motion,0));twist(53,(0,-6*motion,0))
            shift=-height*.03*motion
        else:
            twist(14,(0,0,62*motion));twist(29,(3*motion,-4*motion,4*motion))
            twist(38,(11*motion,8*motion,0));twist(39,(4*motion,0,0))
            for node,side in [(16,1),(22,-1),(32,1),(48,-1)]:
                twist(node,(-7*motion,0,side*13*motion))
            for node in [17,23,33,49]:twist(node,(13*motion,0,0))
            for node,amount in [(53,5),(54,7),(55,10),(56,7)]:twist(node,(0,amount*motion,0))
            shift=-height*.14*motion
        poses.append(additive(m,base,rotations,(14,[0,shift,0])))
    return times,poses

def build(sources,out):
    report={}
    for key,spec0 in SPECS.items():
        spec=dict(spec0)
        m=Model(sources/(key+'.glb'))
        base=base_pose(m,spec)
        clips={name:load_clip(m,source) for name,source in spec['clips'].items()}
        if key=='crocodile':
            for kind in ['hit','death']:clips[kind]=crocodile_authored(m,spec,base,kind)
            # The source has only a running cycle. The slow crawl retains its leg
            # contacts while reducing upper-body bounce and making a longer stride.
            t,poses=clips['walk']
            for i,pose in enumerate(poses):
                blended=blend(base,pose,.68)
                # Retain full authored leg trajectories so feet do not freeze.
                for node in list(range(16,28))+list(range(31,37))+list(range(47,53)):
                    blended[node]=pose[node]
                poses[i]=blended
        spec['relevant']=relevant_nodes(m)
        # AttackCollider is an authored semantic marker, retain it for trajectory export.
        if key=='rhino':spec['relevant'].add(34)
        wrapper=install_wrapper(m,spec,base)
        anims=[]
        for name,(times,poses) in sorted(clips.items()):
            anims.append(bake(m,spec,wrapper,times,poses,name))
        # Imported pivots can be metres behind the body (notably the rhino).
        # Add a stable outer origin at the idle mesh's horizontal centre, leaving
        # all authored bone transforms and their in-place motion unchanged.
        m.clips={a['name']:a for a in anims}
        idle_world=m.worlds(m.pose(m.tracks('idle',[0]),0))
        idle_points=mesh_points(m,idle_world)
        centre=(idle_points.min(0)+idle_points.max(0))*.5
        scene=m.doc['scenes'][m.doc.get('scene',0)]
        outer=len(m.nodes)
        m.nodes.append({'name':'ArenaBodyCenter','translation':[-float(centre[0]),0,-float(centre[2])],
                        'children':scene['nodes']})
        for child in scene['nodes']:m.parents[child]=outer
        scene['nodes']=[outer];m.reset_rest()
        clear_unused_joint_indices(m)
        # Only the first UV set is used by these materials. Remove unused source
        # export channels without changing the visible surface.
        for mesh in m.doc['meshes']:
            for primitive in mesh['primitives']:
                for attr in list(primitive['attributes']):
                    if attr.startswith('TEXCOORD_') and attr!='TEXCOORD_0':
                        del primitive['attributes'][attr]
        m.textures()
        target=out/(key+'.glb');m.save(target,anims)
        check=Model(target)
        posed=check.worlds(check.pose(check.tracks('idle',[0]),0))
        points=mesh_points(check,posed)
        lo,hi=points.min(0),points.max(0)
        report[key]={'bytes':target.stat().st_size,'triangles':sum(
          check.doc['accessors'][p['indices']]['count']//3 for mesh in check.doc['meshes']
          for p in mesh['primitives'] if 'indices' in p),
          'bounds':[lo.round(5).tolist(),hi.round(5).tolist()],
          'height':round(float(hi[1]-lo[1]),5),'width':round(float((hi[0]-lo[0])*.5),5),
          'front':round(float(hi[2]),5),'back':round(float(-lo[2]),5),
          'gait':[measured_gait(check,spec['feet'],clip) for clip in ['walk','run']],
          'collisionHalfExtents':{'rhino':[.55,1.25],'hyena':[.23,.52],'crocodile':[.38,.72]}[key],
          'clips':{n:round(check.duration(n),5) for n in check.clips}}
        print(key,json.dumps(report[key]),flush=True)
    (out/'build-report.json').write_text(json.dumps(report,indent=2)+'\n')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('sources',type=Path);p.add_argument('output',type=Path)
    args=p.parse_args();args.output.mkdir(parents=True,exist_ok=True);build(args.sources,args.output)
