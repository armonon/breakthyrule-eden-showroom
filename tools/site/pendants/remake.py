import sys,os;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from cut import *
GROW=1.85
# where the ring is soldered: x (and how far to look either side) in the model's own mm; None = the balance point
SEAT={}
def weld(P,F):
    u,i=np.unique(np.round(P,5),axis=0,return_inverse=True);F=i.reshape(-1)[F];ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]);return u,F[ok],ok
import mapbox_earcut as me
def ear(p2,loop):
    p=np.array(p2,np.float64);return [tuple(loop[i] for i in t) for t in me.triangulate_float64(p,np.array([len(p)],np.uint32)).reshape(-1,3)]
from scipy.spatial import Delaunay,cKDTree
from scipy.interpolate import RBFInterpolator
from matplotlib.path import Path
def patch(U,Fw,L,near,free=False): # a smooth surface over a hole that carries on the curve of what is round it
    q=U[L];ctr=q.mean(0);w=np.linalg.svd(q-ctr,full_matrices=False)[2]
    if abs(w[2][2])>.55:w=np.array([[1,0,0],[0,1,0],[0,0,1.]]) # seen from behind
    b=(q-ctr)@w.T;p2=b[:,:2];pa=Path(np.r_[p2,p2[:1]],closed=True);area=abs(sum(p2[i,0]*p2[i-1,1]-p2[i-1,0]*p2[i,1] for i in range(len(p2))))/2
    if len(L)<9 or area<.5:return None
    st=max(.22,np.sqrt(area/1600));g=np.stack(np.meshgrid(np.arange(p2[:,0].min(),p2[:,0].max(),st),np.arange(p2[:,1].min(),p2[:,1].max(),st)),-1).reshape(-1,2)
    g=g[pa.contains_points(g)];g=g[cKDTree(p2).query(g)[0]>st*.6] if len(g) else g
    if len(g)<4:return None
    # the band of real surface round the hole, on the same side
    if np.ptp(b[:,2])<.15:near=near[:0]
    A=near;a=(A-ctr)@w.T;d,i=cKDTree(b).query(a);m=(d<1.1)&(d>.02);a=a[m]
    if len(a)>900:a=a[np.random.default_rng(1).choice(len(a),900,False)]
    k=a if free and len(a)>30 else np.r_[b[::max(1,len(b)//250)],a];u,ix=np.unique(np.round(k[:,:2],2),axis=0,return_index=True);k=k[ix]
    # where the band folds over itself (a rim) the plate would ripple: a little smoothing, and stay within the band's own depth
    h=RBFInterpolator(k[:,:2],k[:,2],kernel='thin_plate_spline',smoothing=.3 if free else .08,neighbors=120)(g);h=np.clip(h,k[:,2].min(),k[:,2].max())
    ez=b[:,2]
    if free and len(a)>30:ez=np.clip(RBFInterpolator(k[:,:2],k[:,2],kernel='thin_plate_spline',smoothing=.3,neighbors=120)(p2),k[:,2].min(),k[:,2].max())
    al=np.r_[p2,g];ze=np.r_[ez,h];T=Delaunay(al).simplices;c=al[T].mean(1);T=T[pa.contains_points(c)]
    V=np.c_[al,ze]@w+ctr;return V,T
def loops(F):
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);S=set(map(tuple,e));nx={}
    for a,b in S:
        if (b,a) not in S:nx.setdefault(b,[]).append(a) # walk the hole's side
    out=[]
    while nx:
        s=next(iter(nx));path=[s];pos={s:0}
        while True:
            c=path[-1]
            if c not in nx:break
            d=nx[c].pop();
            if not nx[c]:del nx[c]
            if d in pos:
                i=pos[d];out.append(path[i:]);
                for q in path[i+1:]:pos.pop(q)
                path=path[:i+1]
                if len(path)==1 and path[0] not in nx:break
            else:pos[d]=len(path);path.append(d)
    return [l for l in out if len(l)>2]
def sculpture(s,verbose=True):
    r=cut(s,0);P,F,N=r['P'],r['F'],r['N'];keep=~r['kill'];t=P[F]
    if s=='heatwave-rifle':keep&=~((abs(t[:,:,0]-r['bx'])<2.35).all(1)&(t[:,:,1]>r['top']-13.2).all(1))&~((abs(t[:,:,0]-r['bx'])<3).all(1)&(t[:,:,1]>13.15).all(1))
    Fk=F[keep];l,c=comps(P,Fk);tl=l[np.argmax(P[:,1])];Fk=Fk[l[Fk[:,0]]!=tl]
    touched=np.unique(np.round(P[F[~keep]].reshape(-1,3),5),axis=0)
    l,c=comps(P,Fk);cnt=np.bincount(l[Fk[:,0]],minlength=c);v_=P[Fk];ar=np.bincount(l[Fk[:,0]],weights=np.linalg.norm(np.cross(v_[:,1]-v_[:,0],v_[:,2]-v_[:,0]),axis=1)/2,minlength=c);small=(cnt[l[Fk[:,0]]]<60)&(ar[l[Fk[:,0]]]<1.5);lowy=np.full(c,1e9);np.minimum.at(lowy,l[Fk[:,0]],v_[:,:,1].min(1));small|=(cnt[l[Fk[:,0]]]<60)&(lowy[l[Fk[:,0]]]>r['top']-9.5);Fk=Fk[~small]
    big=sorted([int(x) for x in cnt if x>=60])[::-1]
    U,Fw,ok=weld(P,Fk);Nk=N[Fk[ok]]
    key=set(map(tuple,touched));T=np.array([tuple(u) in key for u in U])
    add=[];hol=[];caps=[]
    fn=np.cross(U[Fw[:,1]]-U[Fw[:,0]],U[Fw[:,2]]-U[Fw[:,0]]);vn_=np.zeros_like(U)
    for k in range(3):np.add.at(vn_,Fw[:,k],fn)
    vn_/=np.linalg.norm(vn_,axis=1)[:,None]+1e-12
    for L in loops(Fw):
        if not T[L].any():continue
        q=U[L];ctr=q.mean(0)
        # neighbours that belong to the rim: points of triangles touching the loop, two rings out
        on=np.zeros(len(U),bool);on[L]=True
        for _ in range(3):on[Fw[on[Fw].any(1)].reshape(-1)]=True
        c=patch(U,Fw,L,U[on&(vn_[:,2]<-.6)],s in('prem','sara-la-kali','neon-shamrock','magenta-ornate-cross'))
        if c is None:
            w=np.linalg.svd(q-ctr,full_matrices=False)[2];add+=ear(((q-ctr)@w[:2].T),L)
        else:
            caps.append(c);
        if len(L)>8:hol.append((len(L),np.round(ctr,1).tolist(),np.round(np.ptp(q,axis=0),1).tolist(),c is not None))
    add=np.array(add,int).reshape(-1,3)
    if verbose:print(s,'parts',big,'holes',hol,flush=True)
    # vertices: the old corners with their old normals; caps get their own flat normals
    q=U[add];n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
    pos=np.concatenate([U[Fw].reshape(-1,3),q.reshape(-1,3)]);nor=np.concatenate([Nk.reshape(-1,3),np.repeat(n,3,0)])
    for V,T_ in caps:
        fnn=np.cross(V[T_[:,1]]-V[T_[:,0]],V[T_[:,2]]-V[T_[:,0]]);vn=np.zeros_like(V)
        for k in range(3):np.add.at(vn,T_[:,k],fnn)
        vn/=np.linalg.norm(vn,axis=1)[:,None]+1e-12
        if vn[:,2].mean()>0:vn=-vn;T_=T_[:,::-1]
        pos=np.concatenate([pos,V[T_].reshape(-1,3)]);nor=np.concatenate([nor,vn[T_].reshape(-1,3)])
    full=np.arange(len(pos)).reshape(-1,3)
    v=pos.reshape(-1,3,3);vol=np.einsum('ij,ij->i',np.cross(v[:,0],v[:,1]),v[:,2]);com=(vol[:,None]*v.sum(1)/4).sum(0)/vol.sum()
    if s=='love-birds': # the heart above the two beaks hung on the plate alone: it comes down to rest on them
        l,c=comps(pos,full);h=[i for i in range(c) if (l==i).sum()>100 and pos[l==i][:,1].min()>19];
        for i in h:print('  heart',pos[l==i].min(0).round(1),pos[l==i].max(0).round(1));r.setdefault('heart',[]).append(l==i)
    return pos,nor,com,r
if __name__=='__main__':
    for s in sys.argv[1:] or G:
        pos,nor,com,r=sculpture(s);os.makedirs(WORK+'cut',exist_ok=True);np.savez(WORK+f'cut/{s}.npz',pos=pos,nor=nor,com=com)
        x=np.arange(-8,8.1,2)+com[0];print('   com',com.round(1),'tops',[(round(a,1),*[round(float(k),1) for k in (lambda m:(pos[m][:,1].max(),pos[m][np.argmax(pos[m][:,1]),2]) if m.any() else (-99,0))(abs(pos[:,0]-a)<1)]) for a in x])
