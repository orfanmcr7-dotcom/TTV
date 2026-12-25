# joins the frames into the web film, in short groups with no look-ahead frames so src/reel.js can step through it either way; the built frames are sharpened to match their rendered neighbours, so the picture does not pulse
import cv2,numpy as np,subprocess,sys,os
from path import camera
A=dict(a.split('=') for a in sys.argv[1:]); src,out=A['src'],A['out']; C=camera(); n=C['n']; a,b=[int(q) for q in A.get('f',f'0:{n}').split(':')]; b=min(b,n); FULL=int(np.argmax(C['y']>-.6))+1; cv2.setNumThreads(1)
im=lambda f: cv2.imread(f'{src}/{f:05d}.jpg').astype('f4')
S=lambda i: cv2.Laplacian(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY),cv2.CV_32F).std()
H,W=im(a).shape[:2]; ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset',A.get('preset','slow'),'-crf',A.get('crf','22'),'-profile:v','high','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-vf','scale=out_color_matrix=bt709:out_range=tv','-g',A.get('g','12'),'-keyint_min',A.get('g','12'),'-sc_threshold','0','-bf','0','-x264-params','aq-mode=3:aq-strength=0.9','-threads',A.get('t','4'),'-movflags','+faststart','-an',out],stdin=subprocess.PIPE)
key={}; rec=[]
def ks(f):
    if f not in key: key[f]=S(im(f))
    return key[f]
for f in range(a,b):
    i=im(f); s=S(i)
    if f>=FULL and f%3 and f+3<n:
        lo=f//3*3; q=(f-lo)/3; want=ks(lo)*(1-q)+ks(lo+3)*q if lo>=a and lo+3<b else s; h=i-cv2.GaussianBlur(i,(0,0),.8); k=0.
        if want>s:
            k=.25; r=S(i+k*h); k=np.clip(k*(want-s)/max(r-s,1e-3),0,.8); i=i+k*h; s=S(i)
    rec.append(s); ff.stdin.write(np.clip(i+.5,0,255).astype('u1').tobytes())
ff.stdin.close(); ff.wait(); L=np.array(rec); r=(L/np.convolve(L,np.ones(3)/3,'same'))[1:-1]; ph=(np.arange(a,b))[1:-1]%3; print('ENC',out,b-a,'frames',round(os.path.getsize(out)/1e6,2),'MB','sharpness by phase',[round(float(r[ph==k].mean()),3) for k in range(3)],flush=True)
