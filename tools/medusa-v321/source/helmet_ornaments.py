"""Original low relief ornaments for the Gorgoneion Corinthian helmet.
Blender 4.3; metres; X lateral, negative Y forward, Z up.
No textures, source meshes or external assets are required.
"""
import bpy
import math
from mathutils import Vector
from mathutils.geometry import tessellate_polygon


def add_ornaments(gold, dark_gold):
    """Return four mesh objects: Gorgon and paired lions, each in two metals.
    Faces are projected onto the helmet's ellipsoidal forehead or cheek.
    Materials must be Blender materials. All mesh coordinates are in metres.
    """
    buckets = {}
    def put(group, mat, vertices, faces):
        k=(group,mat)
        v,f=buckets.setdefault(k,([],[]))
        ofs=len(v); v.extend(vertices); f.extend(tuple(i+ofs for i in face) for face in faces)

    def interp(x, keys):
        for (a,va),(b,vb) in zip(keys,keys[1:]):
            if a <= x <= b:
                t=(x-a)/(b-a); t=t*t*(3-2*t)
                return va+(vb-va)*t
        return keys[0][1] if x<keys[0][0] else keys[-1][1]

    def brow(t):
        return interp(abs(t),[(0,.021),(.54,.038),(1.05,.012),(1.5,-.009),(math.pi,-.025)])

    def front(x,z,d=0.0):
        # Invert the actual variable-brow cap (radial exponent 0.65).
        # Solving theta prevents the ornaments from disappearing in the wider scalp.
        def radial(theta):
            b=brow(theta); u=max(0,min(.999999,(z-b)/(.151-b)))
            return max(0,1-u*u)**.325
        lo=0; hi=math.pi/2; xx=abs(x)
        for _ in range(38):
            t=(lo+hi)/2
            if .110*radial(t)*math.sin(t)<xx: lo=t
            else: hi=t
        theta=(lo+hi)/2; r=radial(theta)
        return Vector((x,-.129*r*math.cos(theta)-d,z))

    def catmull(points,steps=3):
        pts=[Vector(p) for p in points]
        out=[]
        for i in range(len(pts)-1):
            p0=pts[max(i-1,0)];p1=pts[i];p2=pts[i+1];p3=pts[min(i+2,len(pts)-1)]
            for j in range(steps):
                t=j/steps
                out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t))
        out.append(pts[-1]);return out

    def tube(name,pts,r,mat=0,sides=5,steps=2,taper=1):
        ps=catmull(pts,steps) if steps else [Vector(p) for p in pts]
        vs=[];fs=[]
        for i,p in enumerate(ps):
            tan=(ps[min(i+1,len(ps)-1)]-ps[max(0,i-1)]).normalized()
            axis=tan.cross(Vector((0,1,0)))
            if axis.length<.01:axis=tan.cross(Vector((1,0,0)))
            axis.normalize();up=tan.cross(axis).normalized()
            rr=r*((1-(i/(len(ps)-1)))* (1-taper)+taper)
            for j in range(sides):
                a=2*math.pi*j/sides;vs.append(tuple(p+rr*(math.cos(a)*axis+math.sin(a)*up)))
        for i in range(len(ps)-1):
            for j in range(sides):
                a=i*sides+j;b=i*sides+(j+1)%sides
                fs.append((a,b,b+sides,a+sides))
        fs.extend([tuple(range(sides-1,-1,-1)),tuple((len(ps)-1)*sides+j for j in range(sides))])
        put(name,mat,vs,fs)

    def poly(name,points,mat=0):
        verts=[Vector(p) for p in points]
        tri=tessellate_polygon([verts])
        index={tuple(v):i for i,v in enumerate(verts)}
        faces=[tuple(v if isinstance(v,int) else index[tuple(v)] for v in t) for t in tri]
        fixed=[]
        for f in faces:
            a,b,c=(verts[i] for i in f)
            normal=(b-a).cross(c-a)
            center=(a+b+c)/3
            outward=Vector((0,-1,0)) if name=='Gorgon' else Vector((center.x/(.109**2),center.y/(.127**2),0))
            fixed.append(f if normal.dot(outward)>=0 else tuple(reversed(f)))
        put(name,mat,[tuple(v) for v in verts],fixed)

    def disc(name,c,rx,rz,mat=0,project=None,depth=0,n=12):
        if project is None:
            points=[(c[0]+rx*math.cos(2*math.pi*i/n),c[1],c[2]+rz*math.sin(2*math.pi*i/n)) for i in range(n)]
        else:
            points=[project(c[0]+rx*math.cos(2*math.pi*i/n),c[1]+rz*math.sin(2*math.pi*i/n),depth) for i in range(n)]
        poly(name,points,mat)

    def fpath(coords,depth=.0035):
        return [front(x,z,depth) for x,z in coords]

    # The face: a hammered, shallow sculpted Gorgoneion, not a spherical mask.
    cz=.076
    N=40;R=6
    vs=[tuple(front(0,cz,.0052))];fs=[]
    def relief(x,z):
        zz=z-cz
        return (.0012+.0028*math.exp(-((x/.020)**2+(zz/.026)**2))
                +.0013*(math.exp(-(((x-.013)/.008)**2+((zz+.006)/.009)**2))
                         +math.exp(-(((x+.013)/.008)**2+((zz+.006)/.009)**2)))
                -.0015*(math.exp(-(((x-.009)/.006)**2+((zz-.005)/.004)**2))
                         +math.exp(-(((x+.009)/.006)**2+((zz-.005)/.004)**2))))
    for r in range(1,R+1):
        t=r/R
        for j in range(N):
            a=2*math.pi*j/N
            # Broader temples, contracted chin, slightly pointed bottom.
            x=.0225*math.cos(a)*t*(1+.08*math.sin(a))
            z=cz+.025*math.sin(a)*t
            vs.append(tuple(front(x,z,relief(x,z))))
    for j in range(N):fs.append((0,1+j,1+(j+1)%N))
    for r in range(R-1):
        a=1+r*N;b=a+N
        for j in range(N):fs.append((a+j,b+j,b+(j+1)%N,a+(j+1)%N))
    put('Gorgon',0,vs,fs)

    # Almond eyes and brows. Dark metal makes the recess readable at game scale.
    for sign in (-1,1):
        eye=[(sign*.0035,cz+.006),(sign*.008,cz+.0086),(sign*.0142,cz+.0078),(sign*.017,cz+.0058),(sign*.012,cz+.0033),(sign*.007,cz+.0037)]
        poly('Gorgon',fpath(eye,.0048),1)
        tube('Gorgon',fpath(eye+[eye[0]],.00515),.00065,0,5,1)
        disc('Gorgon',(sign*.010,cz+.0058),.0014,.0016,0,front,.0057,10)
        disc('Gorgon',(sign*.010,cz+.0058),.00052,.0008,1,front,.006,8)
        brow_path=[(sign*.003,cz+.0105),(sign*.008,cz+.013),(sign*.015,cz+.012),(sign*.020,cz+.008)]
        tube('Gorgon',fpath(brow_path,.0042),.0011,0,5,3,taper=.65)
        # Cheek wrinkle flowing into the grin.
        tube('Gorgon',fpath([(sign*.0178,cz+.001),(sign*.019,cz-.004),(sign*.015,cz-.011)],.0048),.00064,0,5,3)

    # Angular bridge and blunt flared nose with two recessed nostrils.
    nose=[front(0,cz+.012,.0045),front(-.0032,cz+.002,.0051),front(-.0055,cz-.002,.0061),front(-.0028,cz-.005,.0065),front(0,cz-.003,.010),front(.0028,cz-.005,.0065),front(.0055,cz-.002,.0061),front(.0032,cz+.002,.0051)]
    center=front(0,cz+.001,.0098)
    put('Gorgon',0,[tuple(center)]+[tuple(v) for v in nose],[(0,1+i,1+(i+1)%len(nose)) for i in range(len(nose))])
    for sign in (-1,1):disc('Gorgon',(sign*.0032,cz-.0035),.0013,.0007,1,front,.0071,8)

    # Broad archaic smile, carefully scaled individual teeth and lip ridge.
    mouth=[(-.015,cz-.0105),(-.010,cz-.0137),(0,cz-.0149),(.010,cz-.0137),(.015,cz-.0105),(.012,cz-.018),(0,cz-.020),(-.012,cz-.018)]
    poly('Gorgon',fpath(mouth,.0059),1)
    tube('Gorgon',fpath(mouth+[mouth[0]],.0063),.0009,0,5,2)
    for i in range(9):
        x=(i-4)*.00255
        zz=cz-.015+.0019*(x/.012)**2
        points=[(x-.00095,zz+.0012),(x+.00095,zz+.0012),(x+.0008,zz-.00165),(x-.0008,zz-.00165)]
        poly('Gorgon',fpath(points,.0065),0)
    # Small tongue and classical tapered beard / snake tassels.
    poly('Gorgon',fpath([(-.0022,cz-.019),(.0022,cz-.019),(.0016,cz-.026),(0,cz-.028),(-.0016,cz-.026)],.0062),0)
    for sign in (-1,1):
        for i in range(3):
            x=sign*(.006+i*.0045)
            tube('Gorgon',fpath([(x,cz-.018),(x+sign*.002,cz-.025),(x-sign*.001,cz-.031+i*.002)],.0033),.0011,0,5,2,taper=.1)

    # Four intertwined serpents on each side, individually tapered and headed.
    snake_paths=[
        [(.010,.100),(.020,.112),(.014,.124),(.005,.125),(.003,.118),(.009,.114),(.015,.119)],
        [(.016,.098),(.031,.104),(.033,.116),(.027,.124),(.031,.132),(.041,.129),(.039,.122)],
        [(.018,.087),(.035,.089),(.040,.101),(.037,.108),(.043,.114),(.052,.110),(.050,.103)],
        [(.020,.075),(.036,.076),(.044,.068),(.051,.074),(.048,.084),(.055,.088)],
    ]
    for sign in (-1,1):
        for idx,path in enumerate(snake_paths):
            p=[(sign*x,z) for x,z in path]
            tube('Gorgon',fpath(p,.0028),.00165 if idx<2 else .00145,0,6,4,taper=.75)
            x,z=p[-1];px,pz=p[-2]
            dx=x-px;dz=z-pz;ln=math.hypot(dx,dz);dx/=ln;dz/=ln
            # Flat pointed serpent head, tiny dark eye; avoids ball-like ends.
            outline=[(x-dx*.0019-dz*.0016,z-dz*.0019+dx*.0016),
                     (x+dx*.001-dz*.0014,z+dz*.001+dx*.0014),
                     (x+dx*.0032,z+dz*.0032),
                     (x+dx*.001+dz*.0014,z+dz*.001-dx*.0014),
                     (x-dx*.0019+dz*.0016,z-dz*.0019-dx*.0016)]
            poly('Gorgon',fpath(outline,.0047),0)
            disc('Gorgon',(x-dz*.0007,z+dx*.0007),.00045,.00045,1,front,.005,7)
            # Forked tongue as three extremely light strips.
            end=(x+dx*.0057,z+dz*.0057)
            tube('Gorgon',fpath([(x+dx*.003,z+dz*.003),end],.0032),.00024,1,4,1)
            for t in (-1,1):
                tube('Gorgon',fpath([end,(end[0]+dx*.0017-dz*.0008*t,end[1]+dz*.0017+dx*.0008*t)],.0032),.00018,1,4,1)

    # Paired lion relief. The projected silhouette follows the cheek curvature.
    def cheek(sign,u,v,d=0):
        # Lion faces toward the outer cheek; feet clear the rolled bottom edge.
        theta=.92-.55*u
        z=-.136+.067*v
        top=interp(theta,[(.20,-.049),(.60,-.021),(1.05,brow(1.05))]) if theta<1.05 else brow(theta)
        bottom=interp(theta,[(.20,-.195),(.65,-.171),(1.10,-.115),(1.47,-.051),(1.75,-.072),(2.1,-.112),(math.pi,-.117)])
        z=max(bottom+.004,min(top-.004,z))
        q=(top-z)/(top-bottom)
        return Vector(((.110*(1+.04*q)+d)*math.sin(theta)*sign,-(.129*(1+.055*q)+d)*math.cos(theta),z))
    silhouette=[(.12,.79),(.11,.86),(.17,.91),(.25,.90),(.30,.84),(.31,.76),(.36,.66),(.47,.61),(.61,.62),(.72,.59),(.80,.49),(.79,.39),(.71,.29),(.70,.16),(.77,.10),(.76,.065),(.65,.065),(.61,.13),(.62,.34),(.55,.40),(.41,.39),(.34,.43),(.29,.31),(.24,.16),(.31,.10),(.30,.065),(.19,.065),(.16,.15),(.20,.39),(.20,.53),(.13,.63),(.06,.65),(.055,.70),(.13,.71),(.17,.74)]
    for sign in (-1,1):
        group='Cheek_lions'
        top=[cheek(sign,u,v,.0020) for u,v in silhouette]
        poly(group,top,0)
        bottom=[cheek(sign,u,v,.0005) for u,v in silhouette]
        vv=[tuple(p) for p in top+bottom];n=len(top)
        put(group,0,vv,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
        def cpath(coords,d=.003):return [cheek(sign,u,v,d) for u,v in coords]
        # Tail is curled high above the hindquarter.
        tube(group,cpath([(.72,.48),(.87,.52),(.91,.68),(.85,.78),(.75,.75),(.77,.66),(.83,.67)]),.00125,0,5,3,taper=.55)
        # Sculpted shoulder, muscular belly and haunch line.
        tube(group,cpath([(.30,.70),(.34,.57),(.29,.46),(.23,.35)]),.0007,1,4,2)
        tube(group,cpath([(.38,.46),(.51,.45),(.61,.49),(.69,.45),(.69,.35)]),.0007,1,4,2)
        tube(group,cpath([(.61,.36),(.67,.26),(.65,.14)]),.00055,1,4,2)
        # Swept layered mane, each relief line has a tapered lower tip.
        for i in range(5):
            u=.19+.026*i
            path=[(u,.86-i*.014),(u+.055,.77-i*.016),(u+.044,.65-i*.018),(u+.005,.58-i*.018)]
            tube(group,cpath(path,.0030),.00075,0,5,2,taper=.22)
        # Lion profile eye, nose, muzzle and pointed ear.
        p=cheek(sign,.175,.825,.0036)
        # Flat dark lentil in the local cheek tangent plane.
        poly(group,cpath([(.144,.831),(.172,.849),(.201,.831),(.174,.815)],.0037),1)
        poly(group,cpath([(.113,.795),(.083,.783),(.100,.765),(.132,.774)],.0033),1)
        tube(group,cpath([(.101,.738),(.165,.735),(.191,.756)],.0032),.0007,1,4,2)
        poly(group,cpath([(.219,.876),(.245,.955),(.278,.873)],.0026),0)
        # A floral chariot rosette, as on the reference's lower cheek.
        uc=(.92-.78)/.55;vc=(-.137+.136)/.067
        ring=[(uc+.085*math.cos(2*math.pi*j/24),vc+.105*math.sin(2*math.pi*j/24)) for j in range(25)]
        tube(group,cpath(ring,.0018),.00075,0,5,1)
        for j in range(10):
            a=2*math.pi*j/10
            petal=[(uc+.018*math.cos(a),vc+.017*math.sin(a)),
                   (uc+.070*math.cos(a-.16),vc+.077*math.sin(a-.16)),
                   (uc+.080*math.cos(a),vc+.088*math.sin(a)),
                   (uc+.070*math.cos(a+.16),vc+.077*math.sin(a+.16))]
            poly(group,cpath(petal,.0023),0)
        # Tiny central boss.
        poly(group,cpath([(uc+.018*math.cos(2*math.pi*j/10),vc+.017*math.sin(2*math.pi*j/10)) for j in range(10)],.003),0)

    objs=[]
    for (group,mi),(verts,faces) in buckets.items():
        mesh=bpy.data.meshes.new('Helmet_'+group+('_gold' if mi==0 else '_incised'))
        mesh.from_pydata(verts,[],faces);mesh.update()
        obj=bpy.data.objects.new(mesh.name,mesh);bpy.context.collection.objects.link(obj)
        obj.data.materials.append(gold if mi==0 else dark_gold)
        for p in mesh.polygons:p.use_smooth=True
        obj['ornament_group']=group
        obj['construction']='Original procedural bas-relief; projected to ellipsoid'
        objs.append(obj)
    return objs
