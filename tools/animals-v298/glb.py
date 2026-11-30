import copy
import io
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation, Slerp

DTYPES = {5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
WIDTHS = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
PATHS = ('translation','rotation','scale')
DEFAULTS = ([0,0,0],[0,0,0,1],[1,1,1])

class Model:
    def __init__(self, path):
        data = Path(path).read_bytes()
        size = struct.unpack_from('<I',data,12)[0]
        self.doc = json.loads(data[20:20+size])
        self.data = bytearray(data[28+size:])
        self.nodes = self.doc['nodes']
        self.parents = {child:i for i,n in enumerate(self.nodes) for child in n.get('children',[])}
        self.names = {n.get('name'):i for i,n in enumerate(self.nodes)}
        self.clips = {a['name']:a for a in self.doc.get('animations',[])}
        self.reset_rest()

    def reset_rest(self):
        self.rest = [trs(n) for n in self.nodes]
        self.world = self.worlds(self.rest)
    
    def view(self, index):
        view = self.doc['bufferViews'][index]
        start = view.get('byteOffset',0)
        return bytes(self.data[start:start+view['byteLength']])

    def get(self, index):
        a = self.doc['accessors'][index]
        v = self.doc['bufferViews'][a['bufferView']]
        dtype, width = np.dtype(DTYPES[a['componentType']]), WIDTHS[a['type']]
        start = v.get('byteOffset',0)+a.get('byteOffset',0)
        stride = v.get('byteStride',dtype.itemsize*width)
        return np.ndarray((a['count'],width),dtype, self.data,start,(stride,dtype.itemsize)).copy()

    def put_view(self, data, **fields):
        self.data.extend(b'\0'*(-len(self.data)%4))
        views=self.doc['bufferViews']
        views.append(dict(buffer=0,byteOffset=len(self.data),byteLength=len(data),**fields))
        self.data.extend(data)
        return len(views)-1

    def put(self, values, kind, component=5126, bounds=False, target=None):
        data=np.asarray(values,dtype=DTYPES[component]).reshape(-1,WIDTHS[kind])
        desc=dict(bufferView=self.put_view(data.tobytes(),**({'target':target} if target else {})),
                  componentType=component,count=len(data),type=kind)
        if bounds:
            desc.update(min=data.min(axis=0).tolist(),max=data.max(axis=0).tolist())
        self.doc['accessors'].append(desc)
        return len(self.doc['accessors'])-1

    def tracks(self, name, times):
        animation=self.clips[name]
        tracks={}
        for channel in animation['channels']:
            target=channel['target']
            key=(target['node'],target['path'])
            sampler=animation['samplers'][channel['sampler']]
            x=self.get(sampler['input']).ravel()
            y=self.get(sampler['output'])
            interpolation=sampler.get('interpolation','LINEAR')
            query=np.clip(times,x[0],x[-1])
            if interpolation=='STEP':
                result=y[np.searchsorted(x,query,side='right')-1]
            elif interpolation=='CUBICSPLINE':
                # glTF stores separate incoming and outgoing derivatives per key.
                triples=y.reshape(len(x),3,-1)
                result=[]
                for t in query:
                    i=min(len(x)-2,max(0,np.searchsorted(x,t,side='right')-1))
                    u=(t-x[i])/(x[i+1]-x[i])
                    result.append((2*u**3-3*u**2+1)*triples[i,1]+
                                  (u**3-2*u**2+u)*(x[i+1]-x[i])*triples[i,2]+
                                  (-2*u**3+3*u**2)*triples[i+1,1]+
                                  (u**3-u**2)*(x[i+1]-x[i])*triples[i+1,0])
                result=np.asarray(result)
                if key[1]=='rotation': result/=np.linalg.norm(result,axis=1,keepdims=True)
            elif len(x)==1:
                result=np.repeat(y,len(times),axis=0)
            elif key[1]=='rotation':
                result=Slerp(x,Rotation.from_quat(y))(query).as_quat()
            else:
                result=np.column_stack([np.interp(query,x,c) for c in y.T])
            tracks[key]=result
        return tracks

    def pose(self, tracks, index):
        posed = [list(v) for v in self.rest]
        for (i,path),data in tracks.items():
            if path in PATHS:
                posed[i][PATHS.index(path)]=data[index]
        return posed

    def worlds(self, poses):
        matrices=[None]*len(self.nodes)
        def to_world(i):
            if matrices[i] is None:
                local=matrix(poses[i])
                matrices[i]=to_world(self.parents[i])@local if i in self.parents else local
            return matrices[i]
        return np.array([to_world(i) for i in range(len(self.nodes))])

    def duration(self, name):
        return max(float(self.get(s['input'])[-1,0]) for s in self.clips[name]['samplers'])

    def animation(self,name,times,tracks):
        channels, samplers = [], []
        time_accessor=self.put(times,'SCALAR', bounds=True)
        for (node,path), values in sorted(tracks.items()):
            # Preserve meaningful constant offsets, including the clip's starting stance.
            if path=='rotation':
                values=np.asarray(values).copy()
                for i in range(1,len(values)):
                    if np.dot(values[i-1],values[i])<0:
                        values[i]*=-1
            if np.max(np.abs(values-values[0]))<1e-6:
                rest=self.rest[node][PATHS.index(path)]
                if np.allclose(values[0],rest,atol=1e-6) or path=='rotation' and np.allclose(-values[0],rest,atol=1e-6):
                    continue
                input_accessor=self.put([times[0],times[-1]],'SCALAR',bounds=True)
                values=np.stack([values[0],values[0]])
            else:
                input_accessor=time_accessor
            output=self.put(values,'VEC4' if path=='rotation' else 'VEC3')
            channels.append(dict(sampler=len(samplers),target=dict(node=node,path=path)))
            samplers.append(dict(input=input_accessor,output=output,interpolation='LINEAR'))
        return dict(name=name,channels=channels,samplers=samplers)

    def save(self,path,animations):
        doc=copy.deepcopy(self.doc)
        doc['animations']=animations
        accessors=set()
        for mesh in doc['meshes']:
            for prim in mesh['primitives']:
                accessors.update(prim['attributes'].values())
                if 'indices' in prim: accessors.add(prim['indices'])
                for t in prim.get('targets',[]): accessors.update(t.values())
        accessors.update(s['inverseBindMatrices'] for s in doc.get('skins',[]) if 'inverseBindMatrices' in s)
        for clip in animations:
            for s in clip['samplers']: accessors.update((s['input'],s['output']))
        index_map={a:k for k,a in enumerate(sorted(accessors))}
        doc['accessors']=[doc['accessors'][a] for a in sorted(accessors)]
        for mesh in doc['meshes']:
            for prim in mesh['primitives']:
                prim['attributes']={k:index_map[v] for k,v in prim['attributes'].items()}
                if 'indices' in prim: prim['indices']=index_map[prim['indices']]
                if 'targets' in prim: prim['targets']=[{k:index_map[v] for k,v in t.items()} for t in prim['targets']]
        for skin in doc.get('skins',[]):
            if 'inverseBindMatrices' in skin:
                skin['inverseBindMatrices']=index_map[skin['inverseBindMatrices']]
        for clip in animations:
            for s in clip['samplers']:
                s.update(input=index_map[s['input']],output=index_map[s['output']])
        entries=doc['accessors']+[i for i in doc.get('images',[]) if 'bufferView' in i]
        retained=sorted({e['bufferView'] for e in entries})
        views, data=[],bytearray()
        for old_view in retained:
            data.extend(b'\0'*(-len(data)%4))
            views.append(dict(doc['bufferViews'][old_view],byteOffset=len(data)))
            data.extend(self.view(old_view))
        view_map={v:k for k,v in enumerate(retained)}
        for e in entries: e['bufferView']=view_map[e['bufferView']]
        doc['bufferViews']=views
        data.extend(b'\0'*(-len(data)%4))
        doc['buffers']=[{'byteLength':len(data)}]
        raw=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode()
        raw+=b' '*(-len(raw)%4)
        Path(path).write_bytes(struct.pack('<4sII',b'glTF',2,28+len(raw)+len(data))+
                               struct.pack('<I4s',len(raw),b'JSON')+raw+
                               struct.pack('<I4s',len(data),b'BIN\0')+data)

    def textures(self):
        diffuse=set()
        for material in self.doc['materials']:
            extensions=material.get('extensions',{})
            spec=extensions.pop('KHR_materials_pbrSpecularGlossiness',None)
            pbr=material.setdefault('pbrMetallicRoughness',{})
            if spec:
                pbr.update(baseColorFactor=spec.get('diffuseFactor',[1,1,1]),
                           metallicFactor=0,roughnessFactor=max(.47,1-spec.get('glossinessFactor',1)))
                if 'diffuseTexture' in spec:
                    pbr['baseColorTexture']=spec['diffuseTexture']
            if 'baseColorTexture' in pbr:
                diffuse.add(self.doc['textures'][pbr['baseColorTexture']['index']]['source'])
        for key in ('extensionsRequired','extensionsUsed'):
            if key in self.doc:
                self.doc[key]=[e for e in self.doc[key] if e!='KHR_materials_pbrSpecularGlossiness']
                if not self.doc[key]: del self.doc[key]
        for i,image in enumerate(self.doc.get('images',[])):
            source=Image.open(io.BytesIO(self.view(image['bufferView'])))
            source.thumbnail((1024,1024) if i in diffuse else (512,512),Image.Resampling.LANCZOS)
            output=io.BytesIO()
            has_alpha='A' in source.getbands() and source.getchannel('A').getextrema()[0]<255
            if i in diffuse and not has_alpha:
                source.convert('RGB').save(output,format='JPEG',quality=91,optimize=True,subsampling=0)
                image['mimeType']='image/jpeg'
            else:
                source.save(output,format='PNG',optimize=True)
                image['mimeType']='image/png'
            image['bufferView']=self.put_view(output.getvalue())
    
def trs(node):
    if 'matrix' in node:
        m=np.asarray(node['matrix']).reshape(4,4).T
        scale=np.linalg.norm(m[:3,:3],axis=0)
        return m[:3,3],Rotation.from_matrix(m[:3,:3]/scale).as_quat(),scale
    return tuple(np.asarray(node.get(k,v),dtype=float) for k,v in zip(PATHS,DEFAULTS))

def matrix(transform):
    t,r,s=transform
    m=np.eye(4)
    m[:3,:3]=Rotation.from_quat(r).as_matrix()*s
    m[:3,3]=t
    return m

def rotation(m):
    m=m[:3,:3]
    return Rotation.from_matrix(m/np.linalg.norm(m,axis=0))

def mesh_points(model, world):
    parts=[]
    for i,n in enumerate(model.nodes):
        if 'mesh' not in n: continue
        for p in model.doc['meshes'][n['mesh']]['primitives']:
            a=p['attributes']
            v=model.get(a['POSITION'])
            if 'skin' not in n:
                parts.append(v@world[i,:3,:3].T+world[i,:3,3])
                continue
            skin=model.doc['skins'][n['skin']]
            inv=model.get(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
            joints=model.get(a['JOINTS_0'])
            weights=model.get(a['WEIGHTS_0']).astype(float)
            weights/=np.maximum(weights.sum(axis=1,keepdims=True),1e-8)
            transforms=world[skin['joints']]@inv
            pose=transforms[joints]
            coords=np.einsum('nkij,nj->nki',pose[:,:,:3,:3],v)+pose[:,:,:3,3]
            parts.append((coords*weights[:,:,None]).sum(axis=1))
    return np.vstack(parts)
