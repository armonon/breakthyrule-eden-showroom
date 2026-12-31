# new hardware + whole necklace, metres, both facing front
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from glb import *;from cut import G
GROW=1.85;C=WORK+'cut/'
from seat import SEAT
def grid(p,closeU=True,closeV=True): # (U,V,3) -> verts, normals, tris
    U,V=p.shape[:2];du=np.roll(p,-1,0)-np.roll(p,1,0);dv=np.roll(p,-1,1)-np.roll(p,1,1);n=np.cross(du,dv);n/=np.linalg.norm(n,axis=2)[...,None]+1e-12
    a=np.arange(U*V).reshape(U,V);b=np.roll(a,-1,0);c=np.roll(a,-1,1);d=np.roll(b,-1,1)
    return p.reshape(-1,3),n.reshape(-1,3),np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([b,d,c],-1).reshape(-1,3)])
def out(m): # normals outward: away from the local centre line
    return m
def bail(H=14.,rt=3.7,rb=1.75,wt=7.2,wb=2.7,th=1.25,U=160,V=40):
    # centre line in the side view (z,y): a teardrop, two arcs joined by straight tangents; inner top at y=0
    L=H-th-rt-rb;ct=-(rt-0)+0;cb=ct-L;be=np.arcsin((rt-rb)/L);pts=[]
    ang=np.linspace(-be,np.pi+be,4000);A=np.c_[rt*np.cos(ang),ct+rt*np.sin(ang)]
    an2=np.linspace(np.pi+be,2*np.pi-be,2000);B_=np.c_[rb*np.cos(an2),cb+rb*np.sin(an2)]
    q=np.r_[A,np.linspace(A[-1],B_[0],2000)[1:-1],B_,np.linspace(B_[-1],A[0],2000)[1:-1]]
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[q,q[:1]],axis=0),axis=1))];t=np.linspace(0,s[-1],U,endpoint=False);qq=np.r_[q,q[:1]];z=np.interp(t,s,qq[:,0]);y=np.interp(t,s,qq[:,1])
    y+=th/2 # the inner top sits at 0
    tz=np.roll(z,-1)-np.roll(z,1);ty=np.roll(y,-1)-np.roll(y,1);l=np.hypot(tz,ty);nz,ny=ty/l,-tz/l # outward
    k=np.clip((y-y.min())/(y.max()-y.min()),0,1);k=k*k*(3-2*k);w=wb+(wt-wb)*k;w=np.convolve(np.r_[w[-6:],w,w[:6]],np.ones(13)/13,'valid')
    a=np.linspace(0,2*np.pi,V,endpoint=False);ca,sa=np.cos(a),np.sin(a);se=lambda v,e:np.sign(v)*abs(v)**e
    cx=se(ca,.55);cy=np.where(sa>0,se(sa,.9),se(sa,.35)*.62) # domed outside, flatter inside
    p=np.zeros((U,V,3));p[...,0]=w[:,None]/2*cx;p[...,1]=y[:,None]+ny[:,None]*cy*th*(.5+.18*(sa>0));p[...,2]=z[:,None]+nz[:,None]*cy*th*(.5+.18*(sa>0))
    v,n,f=grid(p);ctr=np.repeat(np.c_[0*y,y,z],V,0);fl=np.sign(np.einsum('ij,ij->i',n,v-ctr));
    if np.median(fl)<0:n=-n;f=f[:,::-1]
    inner=y.min()+th*.31 # inner bottom of the loop
    return v,n,f,inner
def torus(R,r,U=96,V=28):
    u=np.linspace(0,2*np.pi,U,endpoint=False)[:,None];v=np.linspace(0,2*np.pi,V,endpoint=False)[None]
    p=np.stack([(R+r*np.cos(v))*np.cos(u),(R+r*np.cos(v))*np.sin(u),r*np.sin(v)+0*u],-1);a,n,f=grid(p);c=np.stack([R*np.cos(u)+0*v,R*np.sin(u)+0*v,0*u+0*v],-1).reshape(-1,3)
    if np.einsum('ij,ij->i',n,a-c).mean()<0:n=-n;f=f[:,::-1]
    return a,n,f
def ball(rx,ry,rz,U=40,V=20):
    u=np.linspace(0,2*np.pi,U,endpoint=False)[:,None];v=np.linspace(-np.pi/2,np.pi/2,V)[None];n=np.stack([np.cos(v)*np.cos(u),np.sin(v)+0*u,np.cos(v)*np.sin(u)],-1);p=n*[rx,ry,rz];n=n/[rx,ry,rz];n/=np.linalg.norm(n,axis=2)[...,None]
    a=np.arange(U*V).reshape(U,V);b=np.roll(a,-1,0);f=np.concatenate([np.stack([a[:,:-1],a[:,1:],b[:,:-1]],-1).reshape(-1,3),np.stack([b[:,:-1],a[:,1:],b[:,1:]],-1).reshape(-1,3)]);return p.reshape(-1,3),n.reshape(-1,3),f
def join(ms):
    P=[];N=[];F=[];o=0
    for p,n,f in ms:P.append(p);N.append(n);F.append(f+o);o+=len(p)
    return np.concatenate(P),np.concatenate(N),np.concatenate(F)
def necklace(s):
    d=np.load(C+s+'.npz');P,N=d['pos'].copy(),d['nor'];com=d['com'];seat=SEAT.get(s,{})
    if s=='love-birds':
        l=np.load(C+s+'.heart.npy') if 0 else None
        m=((P[:,1].reshape(-1,3).min(1)>19)&(abs(P[:,0]).reshape(-1,3).max(1)<3.2)).repeat(3);P[m]+=np.array([0,seat['heart'],seat.get('heartz',0)])
    x0=seat.get('x',com[0]);w=seat.get('w',.8);m=abs(P[:,0]-x0)<w
    if 'z' in seat:m&=abs(P[:,2]-seat['z'])<seat.get('zw',1)
    if 'below' in seat:m&=P[:,1]<seat['below']
    i=np.where(m)[0][np.argmax(P[m][:,1])];a=P[i].copy();a[1]-=seat.get('sink',0)
    if 'at' in seat:a=np.array(seat['at'],float)
    j,B=load(WORK+'orig/'+s+'-discovery.glb')
    CP,CN,CF=mesh(j,B,0);CP=CP*[1e3,-1e3,-1e3]+[0,31.79,0];CN=CN*[1,-1,-1];low=CP[:,1]<CP[:,1].min()+9;mid=(abs(CP[:,0])<1.6)&low;ctop=CP[mid][:,1].max()
    R,r=seat.get('R',2.9),seat.get('r',.95)
    bp,bn,bf,inner=bail(**seat.get('bail',{}));bp=bp+[0,ctop+.05,0]
    ty=ctop+.05+inner+r # centre of the ring's tube where it hangs in the loop
    rp,rn,rf=torus(R,r);rc=np.array([0,ty-R,0]);rp=rp+rc
    base=rc[1]-R-r*.35 # the sculpture's seat meets the lower part of the ring
    ms=[(bp,bn,bf),(rp,rn,rf)]
    if seat.get('collar',1):c=ball(1.75,.75,1.55);ms.append((c[0]+[0,base+.1,0],c[1],c[2]))
    Q=(P-a)*GROW+[0,base,0]
    if 'stem' in seat:pass
    F=np.arange(len(Q)).reshape(-1,3)
    # shared corners share a vertex when their normals agree
    K=np.unique(np.c_[np.round(Q,4),np.round(N,2)],axis=0,return_index=True,return_inverse=True);Q2,N2,F2=Q[K[1]],N[K[1]],K[2].reshape(-1)[F]
    return (CP,CN,CF),join([(Q2,N2,F2)]+ms),len(F2),(com-a)[0]*GROW
def write(s,chain,pend,file,ao=None):
    bin_=b'';bv=[];ac=[]
    def put(a,t,tgt):
        nonlocal bin_
        b=a.tobytes();b+=b'\0'*(-len(b)%4);bv.append(dict(buffer=0,byteOffset=len(bin_),byteLength=a.nbytes,target=tgt));bin_+=b
        e=dict(bufferView=len(bv)-1,componentType={'float32':5126,'uint32':5125,'uint8':5121}[a.dtype.name],count=len(a) if a.ndim>1 else a.size,type=t)
        if t=='VEC3' and tgt==34962 and a.dtype==np.float32:e.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        if a.dtype==np.uint8:e['normalized']=True
        ac.append(e);return len(ac)-1
    ms=[]
    for k,(p,n,f) in enumerate((chain,pend)):
        at=dict(POSITION=put((p/1e3).astype(np.float32),'VEC3',34962),NORMAL=put(n.astype(np.float32),'VEC3',34962))
        if ao is not None:c=np.repeat(np.round(ao[k]*255).astype(np.uint8)[:,None],4,1);c[:,3]=255;at['COLOR_0']=put(c,'VEC4',34962)
        ms.append(dict(name=['assumed-geometric-oval-link','Sculpture with soldered ring and tapered bail'][k],primitives=[dict(attributes=at,indices=put(f.astype(np.uint32).reshape(-1),'SCALAR',34963),material=0)]))
    J=dict(asset=dict(version='2.0',generator='Break Thy Rule pendant remake'),scene=0,scenes=[dict(nodes=[0,1])],nodes=[dict(mesh=0,name=s+' — French cable chain 130 links'),dict(mesh=1,name=s+' — sculptural pendant')],meshes=ms,materials=[dict(name='Studio silver',doubleSided=True,pbrMetallicRoughness=dict(baseColorFactor=[.69,.73,.79,1],metallicFactor=.94,roughnessFactor=.265))],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(bin_))])
    js=json.dumps(J,ensure_ascii=False).encode();js+=b' '*(-len(js)%4);open(file,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(bin_))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(bin_),b'BIN\0')+bin_)
import numba as nb
@nb.njit(cache=True,fastmath=True)
def zbuf(X,Y,Z,F,R):
    B=np.full((R,R),-1e9)
    for t in range(F.shape[0]):
        a,b,c=F[t];x0,x1,x2,y0,y1,y2=X[a],X[b],X[c],Y[a],Y[b],Y[c];d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-9:continue
        for j in range(max(0,int(min(y0,y1,y2))),min(R-1,int(max(y0,y1,y2))+1)+1):
            for i in range(max(0,int(min(x0,x1,x2))),min(R-1,int(max(x0,x1,x2))+1)+1):
                u=((i-x0)*(y2-y0)-(x2-x0)*(j-y0))/d;v=((x1-x0)*(j-y0)-(i-x0)*(y1-y0))/d
                if u>=-.01 and v>=-.01 and u+v<=1.01:
                    z=Z[a]+u*(Z[b]-Z[a])+v*(Z[c]-Z[a])
                    if z>B[j,i]:B[j,i]=z
    return B
def shade(P,N,F,K=110,R=620): # how open each point is to the light round it: 1 open, less in the hollows
    ctr=(P.min(0)+P.max(0))/2;Q=P-ctr;rad=np.linalg.norm(Q,axis=1).max()*1.02;acc=np.zeros(len(P));wt=np.zeros(len(P));gold=np.pi*(3-5**.5)
    for k in range(K):
        y=1-2*(k+.5)/K;q=np.sqrt(1-y*y);D=np.array([q*np.cos(gold*k),y,q*np.sin(gold*k)]);U=np.cross(D,[0,1,0] if abs(y)<.9 else [1,0,0]);U/=np.linalg.norm(U);V=np.cross(D,U)
        s=(R-1)/2/rad;S_=Q+N*.12;X=(Q@U+rad)*s;Y=(Q@V+rad)*s;B=zbuf(X,Y,Q@D,F.astype(np.int64),R);x=np.clip(np.round((S_@U+rad)*s).astype(int),0,R-1);y_=np.clip(np.round((S_@V+rad)*s).astype(int),0,R-1)
        c=np.maximum(0,N@D);vis=(S_@D)>B[y_,x]-.28;acc+=c*vis;wt+=c
    return np.clip(acc/np.maximum(wt,1e-6),0,1)
if __name__=='__main__':
    import os;o=WORK+'new/';os.makedirs(o,exist_ok=True)
    for s in sys.argv[1:] or G:
        c,p,n,off=necklace(s);a=shade(*p);ao=[np.full(len(c[0]),.97),.30+.70*np.clip(a*1.12,0,1)**1.15];write(s,c,p,o+s+'-discovery.glb',ao);e=np.ptp(p[0],axis=0);print(s,'tris',n,'balance off',round(off,1),'size',e.round(0),flush=True)
