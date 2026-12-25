# light for every point: each lamp traced directly with soft shadows, then bounced round the rooms until it settles
import numpy as np,sys,os,time
from embreex import rtcore_scene as rt; from embreex.mesh_construction import TriangleMesh
import os; D=os.path.dirname(os.path.abspath(__file__))+'/'; Z=np.load(D+'geo.npz'); V,N,T,A,E,G,LT,SKY=[Z[k] for k in('V','N','T','A','E','G','lights','sky')]; ns,nd=int(Z['n_static']),int(Z['n_door'])
mode,k,of=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); STEP=int(sys.argv[4]) if len(sys.argv)>4 else 1
use=(G!=1); TT=T[use]; AA,EE=A[use],E[use]
def scene(tri): s=rt.EmbreeScene(); TriangleMesh(s,V.astype('f4'),tri.astype('i4')); return s
def onb(n): # two directions square to n
    a=np.where(np.abs(n[:,2:3])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]])); u=np.cross(a,n); u/=np.linalg.norm(u,axis=1,keepdims=True)+1e-9; return u,np.cross(n,u)
rng=np.random.default_rng(77+k)
def occl(s,o,d,far):
    out=np.empty(len(o),bool); B=1<<18
    for i in range(0,len(o),B): out[i:i+B]=np.asarray(s.run(o[i:i+B].astype('f4'),d[i:i+B].astype('f4'),dists=far[i:i+B].astype('f4'),query='OCCLUDED'))==0
    return out
def direct(ids,S,ns_pt=4,ns_ar=12,cut=.0012):
    P=(V[ids]+N[ids]*.003).astype('f8'); n=N[ids]; out=np.zeros((len(ids),3))
    for L in LT:
        ty=int(L[0]); c=L[1:4]; X,Y,Dn=L[4:7],L[7:10],L[10:13]; W=L[13:16]; d=c-P; r2=(d**2).sum(1)+1e-4; peak=W.max()/(4*np.pi**2)*(4 if ty==2 else 1)/r2; q=np.nonzero(peak>cut)[0]
        if ty: q=q[((P[q]-c)@Dn>-.02)]
        q=q[((c-P[q])*n[q]).sum(1)>-(L[17]+L[18]+L[16]+.05)]
        if not len(q): continue
        m=ns_ar if ty==2 else ns_pt; m=(12 if L[16]>.2 else m); acc=np.zeros(len(q)); g=int(round(m**.5)) if ty!=2 else None
        for i in range(m):
            if ty==2:
                a,b=L[17],L[18]; na,nb=(4,3) if min(a,b)/max(a,b)>.3 else ((12,1) if a>b else (1,12)); u=((i%na)+rng.random(len(q)))/na-.5; v=((i//na)%nb+rng.random(len(q)))/nb-.5; p=c+u[:,None]*a*X+v[:,None]*b*Y
            else: w=rng.normal(size=(len(q),3)); w/=np.linalg.norm(w,axis=1,keepdims=True); p=c+w*L[16]
            d=p-P[q]; dist=np.linalg.norm(d,axis=1)+1e-6; d/=dist[:,None]; cs=np.clip((d*n[q]).sum(1),0,None)
            if ty==2: f=cs*np.clip(-(d@Dn),0,None)/(np.pi*np.pi)/np.maximum(dist**2,.004)
            else:
                f=cs/(4*np.pi*np.pi)/np.maximum(dist**2,.004)
                if ty==1: ct=-(d@Dn); h=np.cos(L[19]/2); t=np.clip((ct-h)/((1-h)*L[20]+1e-6),0,1); f=f*t*t*(3-2*t)
            j=np.nonzero(f>0)[0]
            if len(j): vis=occl(S,P[q[j]],d[j],dist[j]-(.012 if ty!=2 else .02)); acc[j]+=f[j]*vis
        out[q]+=(acc/m)[:,None]*W
    return out
def cosdirs(n,i,m):
    u1=(i+rng.random(len(n)))/m; u2=(i*0.61803399+rng.random(len(n))*.0+PH)%1; r=np.sqrt(u1); a=2*np.pi*u2; x,y=onb(n); return x*(r*np.cos(a))[:,None]+y*(r*np.sin(a))[:,None]+n*np.sqrt(1-u1)[:,None]
def sky(d): h,w=SKY.shape[:2]; u=(np.arctan2(d[:,1],-d[:,0])/(2*np.pi)+.5)%1; v=np.arcsin(np.clip(d[:,2],-1,1))/np.pi+.5; return SKY[np.minimum((v*h).astype(int),h-1),np.minimum((u*w).astype(int),w-1)]
t0=time.time()
if mode=='direct':
    S=scene(TT); ids=np.arange(k,ns,of*STEP); out=np.concatenate([direct(ids[i:i+60000],S) for i in range(0,len(ids),60000)]); np.save(D+f'light/dir_{k}.npy',out.astype('f4')); print('D',k,len(ids),round(time.time()-t0,1),out.mean(0).round(4),flush=True)
    if k==0: # the door is seen shut, from outside
        S=scene(T); i=np.arange(ns,ns+nd); np.save(D+'light/door_dir.npy',direct(i,S).astype('f4'))
if mode=='gather':
    M=int(sys.argv[5]); S=scene(TT); L=np.load(D+'light/direct.npy'); a=ns*k//of; b=ns*(k+1)//of; n=N[a:b]; P=V[a:b]+n*.003; PH=rng.random(b-a); H=np.empty((M,b-a),'i4'); SK=np.zeros((b-a,3),'f4')
    for i in range(M):
        d=cosdirs(n,i,M).astype('f4'); h=np.concatenate([np.asarray(S.run(P[j:j+262144].astype('f4'),d[j:j+262144])) for j in range(0,b-a,262144)]); H[i]=h; m=h<0; SK[m]+=sky(d[m])
    np.savez(D+f'light/g_{k}.npz',SK=SK/M); np.save(D+f'light/h_{k}.npy',H); print('G',k,b-a,round(time.time()-t0,1),flush=True)
if mode=='solve':
    M=np.load(D+'light/h_0.npy',mmap_mode='r').shape[0]; Ld=np.load(D+'light/direct.npy').astype('f4'); full=np.zeros((len(V),3),'f4'); full[:ns]=Ld; ind=0
    for it in range(5):
        fr=np.minimum(full[TT].mean(1),12)*AA+EE; fr=np.r_[fr,np.zeros((1,3))].astype('f4'); ind=[]
        for q in range(of):
            H=np.load(D+f'light/h_{q}.npy',mmap_mode='r'); s=np.load(D+f'light/g_{q}.npz')['SK'].copy()
            for i in range(M): s+=fr[H[i]]/M
            ind.append(s)
        ind=np.concatenate(ind); full[:ns]=Ld+ind; print('S',it,ind.mean(0).round(4),full[:ns].mean(0).round(4),round(time.time()-t0,1),flush=True)
    np.save(D+'light/indirect.npy',ind); x=np.load(D+'light/door_dir.npy'); np.save(D+'light/door_d_1.npy',x+np.array([.16,.13,.13],'f4'))
