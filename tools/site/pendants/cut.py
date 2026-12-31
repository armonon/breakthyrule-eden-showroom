import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from glb import *
D='''absolute-darkness 194,168 195 0;circle-of-anarchy 559,323 591 0;crimson-screamer 999,140 998 0;crimson-sentinel 1398,139 1380 0;equine-reverie 1780,137 1803 0
ethereal-insight 196,590 196 1;gunho 546,587 553 1;heatwave-rifle 1044,590 1031 1;lion-rampant 1361,597 1368 1;love-birds 1807,625 1784 1
magenta-ornate-cross 196,1061 196 2;neon-mosaic-horse-and-pink-star 531,1094 564 2;neon-shamrock 990,1061 990 2;obsidian-knight 1439,1060 1440 2;orange 1820,1071 1807 2
peaceful-flight 197,1560 197 3;prem 593,1524 593 3;sara-la-kali 993,1523 991 3;shoota 1327,1524 1327 3;stickman 1785,1523 1786 3'''
G={}
FIX={'prem':((0,26),(-.06,16)),'magenta-ornate-cross':((0,28),(0,18)),'obsidian-knight':((7.92,29),(7.92,19)),'stickman':((-.2,28),(-.2,18)),'heatwave-rifle':((6.32,17.05),(6.87,7.07)),'ethereal-insight':((0,19.7),(0,9.7))}
for n,l in enumerate(D.replace('\n',';').split(';')):
    s,b,a,r=l.split();c=n%5;bx,by=map(float,b.split(','));k=7/1.08156;r=int(r)
    f=lambda x,y:((x-c*430/1.08156-212/1.08156)/k,-(y-r*500/1.08156-8/1.08156)/k)
    G[s]=(f(float(a),r*462.3+72),f(bx,by))
def fit(q,c,R,span):
    best=(0,c,R)
    for st in(.2,.05):
        c0=best[1]
        for dx in np.arange(-span,span+.01,st):
            for dy in np.arange(-span,span+.01,st):
                d=np.hypot(q[:,0]-c0[0]-dx,q[:,1]-c0[1]-dy);n=(abs(d-R)<.04).sum()
                if n>best[0]:best=(n,(c0[0]+dx,c0[1]+dy),R)
        span=.2
    return best
def seg(p,a,b):
    a,b=np.array(a),np.array(b);u=b-a;t=np.clip(((p-a)@u)/(u@u),0,1);return np.linalg.norm(p-a-t[...,None]*u,axis=-1)
def cut(s,verbose=1):
    j,B=load(WORK+f'orig/{s}-discovery.glb');P,N,F=mesh(j,B,1);P=P*1e3;top=P[:,1].max();a,b=G[s]
    a=(a[0],top+a[1]);b=(b[0],top+b[1]);near=lambda c,r:P[(np.hypot(P[:,0]-c[0],P[:,1]-c[1])<r)&(P[:,2]<1.45)]
    fa=[fit(near(a,4),a,R,.8) for R in(1.5,1.6)];fa=max(fa);fb=fit(P[np.hypot(P[:,0]-b[0],P[:,1]-b[1])<4],b,1.8,.9)
    a,ra=fa[1],1.6;b=fb[1]
    if s in FIX:a,b=FIX[s]
    if verbose:print(s,'A',np.round(a,2),fa[0],'r',ra,'B',np.round(b,2),fb[0],flush=True)
    segs=[(a,b,ra,1.8,1.8)]
    if s=='love-birds':segs.append(((.1,23.1),(-3.9,14.0),.89,1.8,1.2))
    if s=='lion-rampant':segs.append(((20.4,12.9),(10.55,-9.5),.89,1.8,1.8))
    t=P[F];n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
    kill=np.zeros(len(F),bool);xy,z=t[:,:,:2],t[:,:,2];e=.07
    if len(segs)>1:
        a_,b_,ra_,rb_,rq_=segs[1];near=lambda c,r:P[(np.hypot(P[:,0]-c[0],P[:,1]-c[1])<r)&(P[:,2]<1.45)];fa_,fb_=fit(near(a_,3),a_,rq_,.8),fit(near(b_,3),b_,rb_,.8);print('   second bar',fa_,fb_);segs[1]=(fa_[1],fb_[1],ra_,rb_,rq_)
    for a_,b_,ra_,rb_,rq_ in segs:
        d=seg(xy,a_,b_);db=np.linalg.norm(xy-np.array(b_),axis=-1);da=np.linalg.norm(xy-np.array(a_),axis=-1)
        inn=(d<ra_+e).all(1)
        th=1.4 if ra_>1 else 1.23;kill|=inn&(abs(z-th)<e).all(1)
        flat=inn&(abs(z)<e).all(1);kill|=flat
        kill|=(abs(d-ra_)<e).all(1)&(z<1.4+e).all(1)&(abs(n[:,2])<.2)
        if rq_<1.5 or s=='lion-rampant' and ra_<1:kill|=((abs(da-rq_)<e).all(1)&(abs(n[:,2])<.2))|((da<rq_+e).all(1)&(abs(z)<e).all(1))
        kill|=(abs(db-1.8)<e).all(1)&(abs(n[:,2])<.2)
        kill|=(db<1.8+e).all(1)&(abs(z)<e).all(1)
    # the strap: every triangle in its own box
    bx=(P[P[:,1]>top-.5][:,0].min()+P[P[:,1]>top-.5][:,0].max())/2;zc=P[P[:,1]>top-.5][:,2];
    wide=2.15;box=(abs(xy[:,:,0]-bx)<wide).all(1)&(xy[:,:,1]>top-12.2).all(1)
    keep=~kill;Fk=F[keep]
    l,c=comps(P,Fk);tl=l[np.argmax(P[:,1])];print('   strap comp tris',(l[Fk[:,0]]==tl).sum(),'lowest',round(top-P[l==tl][:,1].min(),1),'width',round(np.ptp(P[l==tl][:,0]),1),'n comps',len(np.unique(l[Fk[:,0]])))
    return dict(P=P,N=N,F=F,kill=kill,top=top,box=box,l=l,tl=tl,a=a,b=b,bx=bx)
if __name__=='__main__':
    for s in sys.argv[1:] or G:cut(s)
