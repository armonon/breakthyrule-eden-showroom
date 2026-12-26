# Reading the pendants' models. The four scripts here gave the necklaces their loop and ring (December 2026), in this order:
#   export PENDANTS=<work folder>          the originals, with the old strap, go in $PENDANTS/orig; they are in git history:
#   git show 9736a3c1:pendant-collection/models/<slug>-discovery.glb > $PENDANTS/orig/<slug>-discovery.glb
#   python3 remake.py [slug...]            cuts the old strap and post off and closes the metal behind them (cut.py: where they were)
#   python3 build.py [slug...]             hangs the piece from a tapered loop and a soldered ring (seat.py: where the ring sits), 1.85 times larger
#   cp $PENDANTS/new/*.glb pendant-collection/models/, then from the site's folder: node tools/site/pendants/pack.mjs (the packed copies pages load),
#   node tools/site/pendants/film.cjs (films and pictures). Sizes in catalog.json are the finished pieces, loop included.
# Needs numpy, scipy, numba, matplotlib and mapbox_earcut.
import os,json,struct,numpy as np
WORK=os.environ.get('PENDANTS','.').rstrip('/')+'/'
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
CT={5123:np.uint16,5125:np.uint32,5126:np.float32,5121:np.uint8}
def load(f):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b[28+n:]
def acc(j,B,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC3':3}[a['type']]
    return np.frombuffer(B,CT[a['componentType']],a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
def mesh(j,B,k):
    p=j['meshes'][k]['primitives'][0];return acc(j,B,p['attributes']['POSITION']).astype(float),acc(j,B,p['attributes']['NORMAL']).astype(float),acc(j,B,p['indices']).reshape(-1,3).astype(int)
def comps(P,F):
    q=np.unique(np.round(P,6),axis=0,return_inverse=True)[1].reshape(-1);e=q[F];n=q.max()+1
    m=coo_matrix((np.ones(len(F)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,2]])),(n,n));c,l=connected_components(m,False);return l[q],c
