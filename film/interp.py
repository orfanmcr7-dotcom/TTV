# builds the frames between the rendered ones: every pixel is traced to its true place in the house and picked up from the nearest renders
import numpy as np,cv2,sys,os,time; from path import camera; from embreex import rtcore_scene as rt; from embreex.mesh_construction import TriangleMesh
A=dict(a.split('=') for a in sys.argv[1:]); src,out=A['src'],A['out']; W,H=int(A.get('w',1280)),int(A.get('h',720)); LENS=float(A.get('lens',20.5)); k,of=map(int,A.get('part','0/1').split('/')); STEP=3; SHARP=A.get('blur','1')=='0'; cv2.setNumThreads(1)
C=camera(); n=C['n']; a,b=[int(q) for q in A.get('f',f'0:{n}').split(':')]; b=min(b,n); FULL=int(np.argmax(C['y']>-.6))+1
Z=np.load('geo.npz'); V,T,G=Z['V'].astype('f4'),Z['T'].astype('i4'),Z['G']; ns,nd=int(Z['n_static']),int(Z['n_door']); th=np.radians(96); D=V[ns:ns+nd]-[-.575,-.12,0]; V[ns:ns+nd]=np.c_[D[:,0]*np.cos(th)-D[:,1]*np.sin(th),D[:,0]*np.sin(th)+D[:,1]*np.cos(th),D[:,2]]+[-.575,-.12,0]
S=rt.EmbreeScene(); TriangleMesh(S,V,T); fx=LENS/(36 if W>H else 24)*max(W,H); # the renderer's sensor is 36 wide, 24 tall
u,v=np.meshgrid((np.arange(W)+.5-W/2)/fx,-(np.arange(H)+.5-H/2)/fx); R0=np.stack([u,v,-np.ones_like(u)],-1).reshape(-1,3); R0n=(R0/np.linalg.norm(R0,axis=1,keepdims=True)).astype('f4')
def cam(t):
    i=int(np.clip(np.floor(t),0,n-2)); q=t-i; g=lambda s:C[s][i]*(1-q)+C[s][i+1]*q; x,y,z=np.pi/2+g('pitch'),g('roll'),g('yaw')-np.pi/2; cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    M=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]); return np.array([g('x'),g('y'),g('z')]),M
def trace(t):
    p,M=cam(t); d=(R0n@M.T.astype('f4')).astype('f4'); r=np.empty(len(d),'f4'); B=1<<17
    for i in range(0,len(d),B): r[i:i+B]=S.run(np.broadcast_to(p.astype('f4'),d[i:i+B].shape).copy(),d[i:i+B],query='DISTANCE')
    r=np.where((r<=0)|(r>400),4000,r); return p,M,d,r
cache={}
def key(f):
    if f not in cache:
        if len(cache)>3: cache.pop(min(cache))
        im=cv2.imread(f'{src}/{f:05d}.jpg').astype('f4'); p,M,d,r=trace(f); r=r.reshape(H,W); e3=np.ones((3,3),'u1'); cache[f]=(im,p,M,r,cv2.erode(r,e3),cv2.dilate(r,e3))
    return cache[f]
def pick(K,P): # colour of the point P seen from key K, and whether K could see it
    im,p,M,r,near,far=K; q=(P-p)@M; z=np.maximum(-q[:,2],1e-3); x=(q[:,0]/z*fx+W/2-.5).astype('f4').reshape(H,W); y=(-q[:,1]/z*fx+H/2-.5).astype('f4').reshape(H,W); dist=np.linalg.norm(q,axis=1).reshape(H,W)
    c=cv2.remap(im,x,y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); dd=cv2.remap(r,x,y,cv2.INTER_NEAREST,borderMode=cv2.BORDER_CONSTANT,borderValue=0); tol=.03+.02*dist; ok=(np.abs(dd-dist)<tol)&(q[:,2].reshape(H,W)<0)
    g=lambda m: cv2.remap(m,x,y,cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE)
    edge=(g(near)<dist-tol)|(g(far)>dist+tol+.02*dist); return c,ok.astype('f4')*np.where(edge,.04,1).astype('f4') # a pixel on an edge carries a bit of its neighbour: use the other render if it can
def make(f):
    lo=f//STEP*STEP; hi=lo+STEP
    if SHARP and (f==lo or hi>LAST): return cv2.imread(f'{src}/{min(lo,LAST):05d}.jpg').astype('f4')
    if f==lo or hi>LAST: K=key(min(lo,LAST)); im,p,M,r=K[:4]; r=r.ravel(); P=p+(R0n@M.T.astype('f4'))*r[:,None]
    else:
        p,M,d,r=trace(f); P=p+d*r[:,None]; q=(f-lo)/STEP; q=q*q*(3-2*q); a_,oa=pick(key(lo),P); b_,ob=pick(key(hi),P); wa=(1-q)*(oa+1e-3)+1e-5; wb=q*(ob+1e-3)+1e-5; wa=cv2.blur(wa,(3,3)); wb=cv2.blur(wb,(3,3)); im=(a_*wa[...,None]+b_*wb[...,None])/(wa+wb)[...,None]
    if SHARP: return im # for scrolling: every frame can be stopped on, so none may be smeared
    # motion blur: smear every pixel along the way it moves while the shutter is open
    p2,M2=cam(min(f+.25,n-1.001)); q=(P-p2)@M2; z=np.maximum(-q[:,2],.02); dx=np.clip((q[:,0]/z*fx+W/2-.5).reshape(H,W)-GX,-40,40).astype('f4'); dy=np.clip((-q[:,1]/z*fx+H/2-.5).reshape(H,W)-GY,-40,40).astype('f4'); im=im.astype('f4')
    return sum(cv2.remap(im,GX+dx*s,GY+dy*s,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) for s in (-1,-.6,-.2,.2,.6,1))/6
GX,GY=np.meshgrid(np.arange(W,dtype='f4'),np.arange(H,dtype='f4'))
LAST=(n-1)//STEP*STEP
if A.get('last'): LAST=int(A['last'])
os.makedirs(out,exist_ok=True); t0=time.time(); a0,b0=a+(b-a)*k//of,a+(b-a)*(k+1)//of; c=0
for f in range(a0,b0):
    o=f'{out}/{f:05d}.jpg'
    if os.path.exists(o): continue
    if f<FULL: im=cv2.imread(f'{src}/{f:05d}.jpg').astype('f4')
    else: im=make(f)
    cv2.imwrite(o+'.tmp.jpg',np.clip(im+.5,0,255).astype('u1'),[cv2.IMWRITE_JPEG_QUALITY,96]); os.rename(o+'.tmp.jpg',o); c+=1
print('INTERP',k,c,round((time.time()-t0)/max(c,1),2),'s each',flush=True)
