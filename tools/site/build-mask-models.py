import numpy as np, json, struct, sys
def build(tex, out, ratio, name, H=0.48, seed=1):
    """A tube mask: outer printed shell, plain lining, rolled hems. ratio = flat width / height."""
    C=2*ratio*H; r=C/(2*np.pi); NU,NV=128,80
    u=np.linspace(0,1,NU+1); v=np.linspace(0,1,NV+1); U,V=np.meshgrid(u,v)
    th=U*2*np.pi-np.pi/2
    def shell(off):
        # soft folds that run down the cloth, a slight oval, a little flare at the hems
        fold=.022*np.sin(3*th+2.6*V+seed)+.014*np.sin(5*th-4.1*V+2*seed)+.008*np.sin(9*th+7*V)
        flare=.03*(2*V-1)**4
        R=(r+off)*(1+fold+flare)
        x=R*1.12*np.sin(th); z=R*.88*np.cos(th)
        y=(V-.5)*H+.004*np.sin(4*th+seed)*(.3+V)
        return np.stack([x,y,z],-1)
    def normals(P):
        du=np.roll(P,-1,1)-np.roll(P,1,1); du[:,0]=P[:,1]-P[:,-2]; du[:,-1]=du[:,0]
        dv=np.gradient(P,axis=0); n=np.cross(dv,du); n/=np.linalg.norm(n,axis=-1,keepdims=True); return n
    def grid(flip):
        i=np.arange(NV)[:,None]*(NU+1)+np.arange(NU)[None]; a,b,c,d=i,i+1,i+NU+1,i+NU+2
        t=np.stack([a,c,b,b,c,d],-1) if flip else np.stack([a,b,c,b,d,c],-1)
        return t.reshape(-1).astype(np.uint16)
    Po=shell(0); No=normals(Po); Pi=shell(-.0025); Ni=-normals(Pi)
    uv=np.stack([U,1-V],-1)
    # hems: a small rolled edge joining the two shells, top and bottom
    hp=[];hn=[]
    for row,s in ((0,-1),(NV,1)):
        for k in range(5):
            a=k/4*np.pi; w=(1+np.cos(a))/2
            p=Po[row]*w+Pi[row]*(1-w); p=p.copy(); p[:,1]+=s*.0016*np.sin(a)
            n=No[row]*np.cos(a)+np.array([0,s,0])*np.sin(a); hp.append(p); hn.append(n/np.linalg.norm(n,axis=-1,keepdims=True))
    hp=np.array(hp); hn=np.array(hn)
    hi=[]
    for base,flip in ((0,True),(5,False)):
        for k in range(4):
            i=(base+k)*(NU+1)+np.arange(NU); a,b,c,d=i,i+1,i+NU+1,i+NU+2
            hi.append((np.stack([a,c,b,b,c,d],-1) if flip else np.stack([a,b,c,b,d,c],-1)).reshape(-1))
    hi=np.concatenate(hi).astype(np.uint16)
    img=open(tex,'rb').read()
    blobs=[];views=[];acc=[]
    def add(arr,target=None,typ=None,ct=5126,mm=False):
        b=arr.tobytes(); off=sum(len(x) for x in blobs); blobs.append(b+b'\0'*((4-len(b)%4)%4))
        bv={'buffer':0,'byteOffset':off,'byteLength':len(b)}
        if target: bv['target']=target
        views.append(bv)
        if typ:
            a={'bufferView':len(views)-1,'componentType':ct,'count':int(arr.size if typ=='SCALAR' else len(arr)),'type':typ}
            if mm: a['min']=arr.min(0).tolist(); a['max']=arr.max(0).tolist()
            acc.append(a); return len(acc)-1
    f32=lambda a:np.ascontiguousarray(a.reshape(-1,a.shape[-1]),np.float32)
    prims=[]
    for P,Nn,ix,mat,t in ((Po,No,grid(False),0,True),(Pi,Ni,grid(True),1,False),(hp,hn,hi,1,False)):
        at={'POSITION':add(f32(P),34962,'VEC3',mm=True),'NORMAL':add(f32(Nn),34962,'VEC3')}
        if t: at['TEXCOORD_0']=add(f32(uv),34962,'VEC2')
        prims.append({'attributes':at,'indices':add(ix,34963,'SCALAR',5123),'material':mat})
    add(np.frombuffer(img,np.uint8))
    j={'asset':{'version':'2.0','generator':'tools/site/build-mask-models.py'},'scene':0,'scenes':[{'nodes':[0]}],
       'nodes':[{'mesh':0,'name':name}],'meshes':[{'name':name,'primitives':prims}],
       'materials':[{'name':'Mask print','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.92}},
                    {'name':'Mask lining','pbrMetallicRoughness':{'baseColorFactor':[.93,.92,.9,1],'metallicFactor':0,'roughnessFactor':.95}}],
       'textures':[{'sampler':0,'source':0}],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':33071}],
       'images':[{'bufferView':len(views)-1,'mimeType':'image/jpeg'}],
       'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':sum(len(b) for b in blobs)}]}
    js=json.dumps(j,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4); bn=b''.join(blobs)
    open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(bn))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bn),0x004E4942)+bn)
if __name__=='__main__':
    tex,out,ratio,name=sys.argv[1:5]; build(tex,out,float(ratio),name,seed=len(name))
