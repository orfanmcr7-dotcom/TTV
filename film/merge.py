import bpy,sys,glob,numpy as np
from scipy import sparse
import os; D=os.path.dirname(os.path.abspath(__file__))+'/'; bpy.ops.wm.open_mainfile(filepath=D+'house_j.blend')
def smooth(o,L): # a light brush over the stored light, never across an edge
    me=o.data; n=len(me.vertices); e=np.empty(len(me.edges)*2,'i4'); me.edges.foreach_get('vertices',e); e=e.reshape(-1,2); N=np.empty(n*3,'f4'); me.vertices.foreach_get('normal',N); N=N.reshape(-1,3); C=np.empty(n*3,'f4'); me.vertices.foreach_get('co',C); C=C.reshape(-1,3)
    d=np.linalg.norm(C[e[:,0]]-C[e[:,1]],axis=1); w=np.clip((N[e[:,0]]*N[e[:,1]]).sum(1),0,1)**12*(d<.2); a=(L[e[:,0]].mean(1)+1e-3);b=(L[e[:,1]].mean(1)+1e-3); w=w*np.exp(-(np.log(a/b)/.45)**2)
    M=sparse.coo_matrix((np.r_[w,w],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); dg=np.asarray(M.sum(1)).ravel()
    for _ in range(int(sys.argv[3])): L=(L+.8*(M@L))/(1+.8*dg)[:,None]
    return L
src,out,it=sys.argv[1],sys.argv[2],int(sys.argv[3])
for n in ('static','door'):
    f=glob.glob(D+f'light/{src}_*.npy') if n=='static' else glob.glob(D+'light/door_d_*.npy')
    if not f: continue
    L=np.mean([np.load(q) for q in f],0); print(n,len(f),L.mean(0),np.percentile(L,[5,50,95,99.9])); np.save(D+f'light/{n}_{out}.npy',smooth(bpy.data.objects[n],np.minimum(L,30)).astype('f4'))
