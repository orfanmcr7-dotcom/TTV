from mats import *
F=4.0 # upper floor
ROOMS={ # x0,x1,y0,y1,floor z,ceiling z, wall, floor, ceiling
 'foyer':(-4.5,4.5,0,11,0,7.2,'paint','calacatta'),'living':(-14.5,-4.5,0,9,0,3.5,'greige','herring'),'dining':(-14.5,-4.5,9,15,0,3.5,'green','walnutfloor'),'kitchen':(-4.5,4.5,11,19,0,3.5,'paint','stonefloor'),
 'club':(4.5,14.5,9,17,0,3.5,'navy','carpet'),'library':(4.5,14.5,0,9,0,3.5,'rosewood','walnutfloor'),'hall':(-14.5,14.5,11,13.6,F,7.2,'paint','oakfloor'),'main':(-14.5,-4.5,4.5,11,F,7.2,'blue','oakfloor'),
 'bath':(-14.5,-8.2,0,4.5,F,7.2,'azul','calacatta'),'dressing':(-8.2,-4.5,0,4.5,F,7.2,'sand','herring'),'guest':(4.5,14.5,4.5,11,F,7.2,'clay','oakfloor'),'kids':(9.2,14.5,0,4.5,F,7.2,'sage','oakfloor'),
 'jack':(4.5,9.2,0,4.5,F,7.2,'crema','stonefloor'),'sky':(-4.5,4.5,13.6,19,F,7.2,'paint','crema')}
O=[ # axis, wall, from, to, sill, head, kind (z from that floor), floor level
 ('y',0,-.6,.6,0,2.35,'front',0),('x',-4.5,1.7,4.1,0,2.7,'case',0),('x',4.5,1.7,4.1,0,2.7,'case',0),('y',9,-10.6,-8.8,0,2.6,'case',0),('x',-4.5,12,14.4,0,2.7,'case',0),('x',4.5,12,14.4,0,2.7,'case',0),('y',9,6.1,7.7,0,2.6,'case',0),
 ('y',11,-7.6,-6.1,0,2.4,'case',F),('y',4.5,-12.9,-11.6,0,2.4,'case',F),('x',-8.2,1.6,2.9,0,2.4,'case',F),('y',4.5,-6.4,-5.1,0,2.4,'case',F),('y',11,5.5,7,0,2.4,'case',F),('y',4.5,11.6,12.9,0,2.4,'case',F),('x',9.2,1.6,2.9,0,2.4,'case',F),('y',4.5,5.1,6.4,0,2.4,'case',F),('y',13.6,-2.2,2.2,0,2.7,'case',F),
 ('y',0,-13.2,-10.4,.35,2.9,'win',0),('y',0,-8.6,-5.8,.35,2.9,'win',0),('x',-14.5,10.6,13.4,.5,2.9,'win',0),('y',19,-4.1,4.1,0,3.1,'win',0),('y',0,5.8,8.6,.35,2.9,'win',0),('y',0,10.4,13.2,.35,2.9,'win',0),
 ('y',0,-3.4,-1.3,.3,2.6,'win',0),('y',0,1.3,3.4,.3,2.6,'win',0),('y',0,-1.4,1.4,4.3,6.8,'win',0),('x',-14.5,11.4,13.2,.4,2.7,'win',F),('x',14.5,11.4,13.2,.4,2.7,'win',F),
 ('x',-14.5,5.3,7.9,.3,2.8,'win',F),('x',-14.5,1.1,3.4,.9,2.7,'win',F),('x',14.5,5.6,9.4,.3,2.8,'win',F),('x',14.5,1.2,3.3,.7,2.6,'win',F),('y',0,6.2,7.6,1.2,2.6,'win',F),
 ('y',19,-4.3,4.3,0,3.1,'win',F),('x',-4.5,14.2,18.7,0,3.1,'win',F),('x',4.5,14.2,18.7,0,3.1,'win',F)]
def shell(n,panels=False,res=.09,crown='trim',base='trim',fres=.05,feature={},open_sides=''):
    x0,x1,y0,y1,z,c,wall,fl=ROOMS[n]; cx,cy=(x0+x1)/2,(y0+y1)/2; h=c-z; t=.1
    slab(fl,x0,y0,z-.1,x1,y1,z,res=fres,skip='-z')
    if n!='foyer': slab('ceil',x0,y0,c,x1,y1,c+.1,res=.12,skip='+z')
    else: slab('ceil',x0,y0,c,x1,y1,c+.1,res=.14,skip='+z')
    for side,L,ox,oy,rot in (('n',x1-x0,cx,y1,0),('s',x1-x0,cx,y0,180),('w',y1-y0,x0,cy,90),('e',y1-y0,x1,cy,270)):
        if side in open_sides: continue
        ax,pos=('y',oy) if side in 'ns' else ('x',ox); mid=cx if side in 'ns' else cy; sg=1 if side in 'nw' else -1; H=[]
        for a,p,u0,u1,s0,s1,k,lv in O:
            zz=lv-z
            if a==ax and abs(p-pos)<.01 and u0>=mid-L/2-.01 and u1<=mid+L/2+.01 and -.01<=zz+s0<h: H.append((*sorted((sg*(u0-mid),sg*(u1-mid))),zz+s0,zz+s1))
        H.sort(); w=feature.get(side,wall); g=.1
        with at(ox,oy,z,rot):
            def pan(a,b,lo,hi):
                if b-a<.02 or hi-lo<.02: return
                rbox(w,(a+b)/2,-g/2,lo,b-a,g,hi-lo,r=.002,res=res)
                if panels and side not in feature and b-a>.55 and lo<.01 and hi-lo>2:
                    k=max(1,round((b-a)/1.3)); q=(b-a)/k
                    for i in range(k):
                        m=a+q*(i+.5); ww=q-.24
                        for l0,l1 in (([(.22,.85),(1.05,h-.4)]) if h<5 else [(.22,.85),(1.05,3.3),(4.15,h-.4)]):
                            for s in (-1,1): rbox(w,m+s*ww/2,-g-.012,l0,.035,.024,l1-l0,r=.008,res=.2)
                            for zz in (l0,l1): rbox(w,m,-g-.012,zz-.017,ww+.035,.024,.035,r=.008,res=.2)
            cuts=sorted({-L/2,L/2,*[q for o in H for q in o[:2]]})
            for a,b in zip(cuts,cuts[1:]):
                m=(a+b)/2; hs=sorted([(o[2],o[3]) for o in H if o[0]<m<o[1]]); lo=0
                for s0,s1 in hs: pan(a,b,lo,s0); lo=s1
                pan(a,b,lo,h)
                if base and not any(s0<.05 for s0,_ in hs): rbox(base,m,-g-.011,0,b-a,.022,.16,r=.005,res=.15)
            if crown: rbox(crown,0,-g-.05,h-.1,L-.2,.1,.1,r=.03,k=3,res=.15); rbox(crown,0,-g-.02,h-.18,L-.2,.04,.08,r=.012,res=.15)
def openings():
    for a,p,u0,u1,s0,s1,k,lv in O:
        rm='kitchen' if (a,p)==('y',19) and lv==0 else 'arch'
        with room(rm), at(*(((u0+u1)/2,p) if a=='y' else (p,(u0+u1)/2)),lv+s0,0 if a=='y' else 90):
            w,h=u1-u0,s1-s0
            if k in('case','front'):
                m='trim'
                for s in (-1,1):
                    rbox(m,s*(w/2-.012),0,0,.024,.25,h,res=.1)
                    for f in (-1,1): rbox(m,s*(w/2+.055),f*.112,0,.13,.03,h,r=.008,res=.12); rbox(m,s*(w/2+.115),f*.121,0,.026,.045,h-.002,r=.008,res=.2)
                rbox(m,0,0,h-.024,w,.25,.024,res=.1)
                for f in (-1,1): rbox(m,0,f*.112,h,w+.24,.03,.13,r=.008,res=.12); rbox(m,0,f*.13,h+.13,w+.32,.07,.045,r=.012,res=.15)
                rbox('brass',0,0,0,w,.05,.004,res=.2) if k=='case' else None
            else:
                big=w>5 or h>3; fr='black'; n=max(1,round(w/(1.7 if big else .95)))
                for s in (-1,1): rbox(fr,s*(w/2-.03),0,0,.06,.14,h,res=.15)
                for zz in (0,h-.06): rbox(fr,0,0,zz,w,.14,.06,res=.15)
                for i in range(1,n): rbox(fr,-w/2+w*i/n,0,0,.045,.08,h,res=.2)
                if not big: rbox(fr,0,0,h*.72,w,.06,.035,res=.2)
                rbox('glass',0,.01,.03,w-.08,.008,h-.06,res=5,r=.001)
                if s0>.05 and lv+s0<4.2: 
                    for f in (-1,1): rbox('trim',0,f*.14,-.05,w+.16,.12,.05,r=.012,res=.12)
def curtain(x,y,z,w,h,face,mat='drape',sheer=True,gather=.62):
    with at(x,y,z,{'s':0,'e':90,'n':180,'w':270}[face]):
        cyl('brass',-w/2-.35,-.16,h,.014,w+.7,10,res=.4,axis='x')
        for s in (-1,1):
            sh=lambda u,v,s=s:(s*(w/2+.28-u*gather),-.16+.045*np.sin(u*2*np.pi*7+s)*(.75+.25*np.cos(v*3)),.015+v*(h-.02)); sheet(mat,sh,85,26,flip=s>0)
def coffer(n,nx,ny,d=.16,mat='ceil',led=True):
    x0,x1,y0,y1,z,c=ROOMS[n][:6]
    for i in range(nx+1): x=x0+.25+(x1-x0-.5)*i/nx; slab(mat,x-.1,y0+.1,c-d,x+.1,y1-.1,c,res=.15,r=.012)
    for i in range(ny+1): y=y0+.25+(y1-y0-.5)*i/ny; slab(mat,x0+.1,y-.1,c-d+.002,x1-.1,y+.1,c,res=.15,r=.012)
def tray(n,m=.75,d=.22,mat='ceil',led='led',w=60,col=WARM):
    """a dropped border with light hidden along its inside edge"""
    x0,x1,y0,y1,z,c=ROOMS[n][:6]; zz=c-d
    slab(mat,x0+.1,y0+.1,zz,x1-.1,y0+m,zz+.09,res=.13); slab(mat,x0+.1,y1-m,zz,x1-.1,y1-.1,zz+.09,res=.13); slab(mat,x0+.1,y0+m,zz,x0+m,y1-m,zz+.09,res=.13); slab(mat,x1-m,y0+m,zz,x1-.1,y1-m,zz+.09,res=.13)
    a,b=x1-x0-2*m,y1-y0-2*m; cx,cy=(x0+x1)/2,(y0+y1)/2
    for yy in (y0+m-.08,y1-m+.08): slab(led,x0+m,yy-.015,zz+.1,x1-m,yy+.015,zz+.115,res=.3); area(cx,yy,zz+.13,a,.06,w*a/(a+b)/2,col,(180,0,0))
    for xx in (x0+m-.08,x1-m+.08): slab(led,xx-.015,y0+m,zz+.1,xx+.015,y1-m,zz+.115,res=.3); area(xx,cy,zz+.13,.06,b,w*b/(a+b)/2,col,(180,0,0))
def rug(mat,x,y,z,a,b,border=None,r=0):
    with at(x,y,z,r):
        rbox(mat,0,0,.001,a,b,.016,r=.007,res=.05)
        if border: 
            for s in (-1,1): rbox(border,s*(a/2-.18),0,.006,.05,b-.31,.0125,res=.1); rbox(border,0,s*(b/2-.18),.006,a-.31,.05,.0125,res=.1)
def pillow(mat,x,y,z,s=.46,r=0,lean=20):
    n=15; u=np.linspace(-1,1,n); U,W=np.meshgrid(u,u,indexing='ij'); t=(1-U**4)*(1-W**4); sx=s/2*(1-.07*(1-np.abs(W))*np.abs(U)**3); a=math.radians(lean); g=math.radians(r)
    for f in (1,-1):
        X=U*sx; Z=W*s/2*(1-.07*(1-np.abs(U))*np.abs(W)**3); Y=f*.085*np.sqrt(np.maximum(t,0)); p=np.stack([X.ravel(),(Y*math.cos(a)+Z*math.sin(a)).ravel(),(-Y*math.sin(a)+Z*math.cos(a)).ravel()+s/2],-1); p[:,:2]=p[:,:2]@np.array([[math.cos(g),math.sin(g)],[-math.sin(g),math.cos(g)]]); put(mat,p+[x,y,z],grid(n,n,flip=f<0))
def sofa(mat,x,y,z,w,r=0,d=1.02,seats=3,legs='brass',pil=(),arm=.2,chaise=0,low=False):
    with at(x,y,z,r):
        bh=.72 if low else .8
        rbox(mat,0,0,.1,w,d,.2,r=.05,k=3); rbox(mat,0,d/2-.13,.12,w,.26,bh-.12,r=.1,k=4)
        for s in (-1,1): rbox(mat,s*(w/2-arm/2),0,.12,arm,d,.5,r=.08,k=4)
        q=(w-2*arm)/seats
        for i in range(seats):
            cx=-w/2+arm+q*(i+.5); ext=chaise if i==seats-1 else 0
            rbox(mat,cx,-.13-ext/2,.29,q-.012,d-.26+ext,.19,r=.06,k=4,puff=.02); rbox(mat,cx,d/2-.33,.46,q-.02,.2,.36 if low else .42,r=.09,k=4)
            if ext: rbox(mat,cx,-d/2-ext/2+.05,.1,q,ext+.1,.2,r=.05,k=3)
        for a in (-1,1):
            for b in (-1,1): cyl(legs,a*(w/2-.12),b*(d/2-.12),0,.018,.11,10)
        for m,px,rr in pil: pillow(m,px,d/2-.52,.47,.46,rr,22)
def curved(mat,x,y,z,R,a0,a1,r=0,legs='brass',d=.95): # a sofa on an arc
    with at(x,y,z,r):
        def ring(m,r0,r1,z0,z1,e,n=60):
            pr=[(r0+e,z0),(r1-e,z0),(r1-e*.3,z0+e*.3),(r1,z0+e),(r1,(z0+z1)/2),(r1,z1-e),(r1-e*.3,z1-e*.3),(r1-e,z1),((r0+r1)/2,z1+.012),(r0+e,z1),(r0+e*.3,z1-e*.3),(r0,z1-e),(r0,z0+e),(r0+e*.3,z0+e*.3),(r0+e,z0)]; A=np.linspace(math.radians(a0),math.radians(a1),n); V=np.concatenate([[(q*math.cos(t),q*math.sin(t),h) for q,h in pr] for t in A]); k=len(pr); put(m,V,grid(n,k,flip=True))
            for t in (0,n-1): c=V[t*k:(t+1)*k]; m0=c.mean(0); put(m,np.r_[c,[m0]],[(i,(i+1)%k,k,k) if t else ((i+1)%k,i,k,k) for i in range(k)])
        ring(mat,R-d,R,.06,.28,.06); ring(mat,R-d+.03,R-.2,.28,.46,.07); ring(mat,R-.28,R,.2,.78,.11)
def roundtable(top,leg,x,y,z,r,h,th=.03):
    cyl(top,x,y,z+h-th,r,th,48,res=.07); lathe(leg,x,y,z,[(1e-4,0),(r*.55,0),(r*.55,.015),(r*.2,.05),(r*.12,h*.4),(r*.16,h*.8),(r*.4,h-th)],32)
def flowers(x,y,z,s=1,col='white',n=26): # white blooms on stems
    r=np.random.default_rng(int(abs(x*97+y*31))+n)
    for i in range(n):
        a=r.uniform(0,6.28); q=r.uniform(.03,.17)*s; h=r.uniform(.12,.3)*s-q*.5; tube('hedge',[(x,y,z),(x+q*.4*math.cos(a),y+q*.4*math.sin(a),z+h*.6),(x+q*math.cos(a),y+q*math.sin(a),z+h)],.003*s,5); rr=r.uniform(.025,.045)*s
        lathe(col,x+q*math.cos(a),y+q*math.sin(a),z+h,[(1e-4,0),(rr*.7,rr*.25),(rr,rr*.8),(rr*.8,rr*1.3),(rr*.35,rr*1.1),(1e-4,rr*.9)],9)
def sconce(x,y,z,face,w=9):
    with at(x,y,z,{'s':0,'e':90,'n':180,'w':270}[face]): rbox('brass',0,-.012,-.12,.07,.024,.24,r=.01); cyl('shade',0,-.09,-.1,.045,.22,16); cyl('brass',0,-.09,-.115,.05,.015,16); lamp(0,-.2,.0,w,.05)
def tablelamp(x,y,z,base='brass',h=.6,w=14):
    lathe(base,x,y,z,[(1e-4,0),(.075,0),(.075,.015),(.03,.04),(.065,h*.22),(.05,h*.4),(.012,h*.52),(.01,h*.72)],20); lathe('shade',x,y,z+h*.55,[(.17,0),(.13,h*.45)],28); lathe('shade',x,y,z+h*.55,[(.125,h*.45),(.165,0)],28); lamp(x,y,z+h*.74,w*.6,.05); lamp(x,y,z+h*1.08,w*.4,.05)
def floorlamp(x,y,z,w=22): cyl('brass',x,y,z,.15,.02,28); cyl('brass',x,y,z,.011,1.45,10); lathe('shade',x,y,z+1.36,[(.22,0),(.17,.28)],32); lathe('shade',x,y,z+1.36,[(.165,.28),(.215,0)],32); lamp(x,y,z+1.72,w*.6); lamp(x,y,z+1.3,w*.6)
def ringlight(x,y,z,rs,top,w=60): # stacked glowing rings
    for r,dz,dx in rs:
        a=np.linspace(0,2*np.pi,65); tube('brass',np.stack([x+dx+r*np.cos(a),y+r*np.sin(a),np.full(65,z+dz)],-1),.02,8); tube('glow',np.stack([x+dx+r*np.cos(a),y+r*np.sin(a),np.full(65,z+dz-.02)],-1),.013,8)
        for t in (0,2.1,4.2): tube('brass',[(x+dx+r*math.cos(t),y+r*math.sin(t),z+dz),(x,y,top)],.002,4)
        for t in range(6): lamp(x+dx+r*math.cos(t*1.05),y+r*math.sin(t*1.05),z+dz-.09,w/6/len(rs),.06)
    cyl('brass',x,y,top-.03,.12,.03,24)
def globes(pts,z,top,r=.1,w=12):
    for x,y in pts: cyl('brass',x,y,z+r,.006,top-z-r,6,res=1); a=np.linspace(-np.pi/2,np.pi/2,12); lathe('glow',x,y,z,[(max(1e-4,r*math.cos(t)),r*math.sin(t)) for t in a],20); cyl('brass',x,y,z+r*.85,.035,.05,14); lamp(x,y,z-r-.03,w,.1)
def firebox(x,y,z,w,h,face,sur='calacatta',top=None,W=2.4): # slab-to-ceiling fireplace with a long flame
    with at(x,y,0,{'s':0,'e':90,'n':180,'w':270}[face]):
        H=top; d=.35
        rbox(sur,-(W+w)/4,-d/2,z-.5,(W-w)/2,d,h+.5+.0,res=.08); rbox(sur,(W+w)/4,-d/2,z-.5,(W-w)/2,d,h+.5,res=.08); rbox(sur,0,-d/2,z+h,W,d,H-z-h,res=.08); rbox(sur,0,-d/2-.12,z-.5,W+.3,d+.24,.5-.0 if z>.5 else z,res=.08) if z>.02 else None
        rbox('black',0,-.03,z,w,.04,h,res=.2); rbox('black',0,-d/2,z,w,d-.04,.02,res=.2)
        for s in (-1,1): rbox('brass',s*(w/2+.0),-d-.004,z,.02,.02,h,res=.3)
        rbox('brass',0,-d-.004,z+h-.01,w,.02,.02,res=.3); r=np.random.default_rng(3)
        for i in range(int(w/.045)): 
            fx=-w/2+.06+i*.045+r.uniform(-.01,.01); fh=r.uniform(.08,.24)*min(1,h/.45); lathe('fire',fx,-d/2+r.uniform(-.05,.05),z+.03,[(1e-4,0),(.016,.02),(.02,fh*.3),(.009,fh*.7),(1e-4,fh)],7)
        area(0,-d+.02,z+h*.45,w*.9,h*.6,45,(1,.42,.12),(90,0,0))
def shelfunit(x,y,z,w,h,face,mat='walnut',bays=3,rows=5,books=True,led=True,seed=1):
    r=np.random.default_rng(seed)
    with at(x,y,z,{'s':0,'e':90,'n':180,'w':270}[face]):
        d=.36; rbox(mat,0,-.01,0,w,.02,h,res=.12)
        for i in range(bays+1): rbox(mat,-w/2+w*i/bays,-d/2,0,.035,d,h,res=.12)
        for j in range(rows+1): rbox(mat,0,-d/2,.62+(h-.66)*j/rows if j else .6,w,d,.035,res=.12)
        q=w/bays
        for i in range(bays):
            c=-w/2+q*(i+.5); rbox(mat,c,-d-.01,.05,q-.03,.022,.54,r=.004,res=.12); cyl('brass',c+q*.32,-d-.04,.25,.007,.2,8)
            for j in range(rows):
                zz=.655+(h-.66)*j/rows if j else .636
                if led: rbox('led',c,-.05,zz+(h-.66)/rows-.055,q-.06,.012,.008,res=.4); area(c,-.12,zz+(h-.66)/rows-.06,q-.1,.04,2.2,WARM)
                if books and r.random()<.8:
                    bw=min(q-.08,r.uniform(.45,.98)*q); bh=min(.33,(h-.66)/rows-.1); cx=c+(q-.06-bw)/2*r.choice([-1,1]); o=r.uniform(0,1); sheet_books(cx,-d+.07,zz,bw,bh,o)
                else: scan(['ceramic_vase_01','brass_vase_02','horse_head','marble_bust_01','ceramic_vase_02','carved_wooden_elephant'][int(r.integers(5))],c,-.2,zz,r.uniform(-30,30),min(.8,((h-.66)/rows-.1)/.5))
def sheet_books(x,y,z,w,h,o):
    m=picture('bookrow',D+'/tex/books.png'); n=max(2,int(w/.06)); u=np.linspace(0,1,n); V=[];U=[]
    for k,(yy,zz) in enumerate([(y,z),(y,z+h),(y+.2,z+h*.98)]):
        V+= [(x-w/2+t*w,yy,zz) for t in u]; U+=[(o+t*w/1.2,[0,.93,.94][k]) for t in u]
    i=np.arange(3*n).reshape(3,n); f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); put(m,np.array(V),f,np.array(U))
def bed(x,y,z,w,r=0,head='velvetblue',cover='white',throw='velvetnavy',pil=('velvetnavy','boucle'),hh=1.5,tuft=8,base=None):
    with at(x,y,z,r): # headboard on +y
        L=2.15; b=base or head; rbox(b,0,0,.08,w-.03,L-.03,.26,r=.04,k=3); rbox('white',0,0,.32,w-.04,L-.08,.24,r=.07,k=4)
        n=70; U,Vv=np.meshgrid(np.linspace(-1,1,n),np.linspace(0,1,56),indexing='ij'); rr=np.random.default_rng(2); drop=np.maximum(0,np.abs(U)-.86)/.14; X=U*(w/2+.03)-np.sign(U)*drop*.0; wr=.012*np.sin(U*9+Vv*13)+.009*np.sin(U*17-Vv*21)+.007*np.sin(U*31+Vv*5); Z=.6+wr*(1-drop)-.34*drop**1.3; Y=-L/2-.03+Vv*(L*.68); f=np.maximum(0,.09-Vv)/.09; Z=np.minimum(Z,.6-.3*f**1.4+wr*.3); X=X+np.sign(U)*drop*(.03+.012*np.sin(Vv*40)); put(cover,np.stack([X,Y,Z],-1).reshape(-1,3),grid(n,56))
        rbox(cover,0,L*.17,.585,w+.05,.36,.06,r=.028,k=3,puff=.01)
        T0=np.stack([U*(w/2+.055),-L/2+.12+Vv*.62+.02*np.sin(U*4),.638+.006*np.sin(U*9+3)-.35*drop**1.3],-1); T0[...,0]+=np.sign(U)*drop*(.055+.006*np.sin(Vv*18)); put(throw,T0.reshape(-1,3),grid(n,56))
        for s in (-1,1): rbox('white',s*w*.24,L/2-.27,.58,w*.43,.42,.17,r=.08,k=4,puff=.02); pillow('white',s*w*.24,L/2-.42,.58,.56,s*3,24); pillow(pil[0],s*w*.2,L/2-.62,.58,.46,s*5,26)
        pillow(pil[1],0,L/2-.78,.58,.36,0,28)
        if hh: 
            for i in range(tuft): q=(w+.5)/tuft; rbox(head,-(w+.5)/2+q*(i+.5),L/2+.07,.05,q-.004,.13,hh,r=.045,k=4)
def nightstand(x,y,z,r=0,mat='walnut',top='calacatta'):
    with at(x,y,z,r):
        rbox(mat,0,0,.12,.62,.44,.42,r=.01); rbox(top,0,0,.54,.65,.47,.025)
        for j in (0,1): rbox(mat,0,-.225,.14+j*.2,.58,.02,.185); rbox('brass',0,-.245,.225+j*.2,.2,.012,.012)
        for a in (-1,1): 
            for b in (-1,1): cyl('brass',a*.26,b*.17,0,.012,.12,8)
def cabinets(x,y,z,w,h,d,r=0,n=4,mat='lacquer',handle='brass',kick=.1,top=None,drawers=0,split=0,sh=True):
    with at(x,y,z,r): # back on +y
        rbox(mat,0,d/2-(d-.02)/2,kick,w,d-.02,h-kick,res=.12); rbox('black',0,.03,0,w-.04,d-.1,kick,res=.3); q=w/n
        for i in range(n):
            c=-w/2+q*(i+.5); rows=[(kick,h)] if not drawers else [(kick+(h-kick)*j/drawers,kick+(h-kick)*(j+1)/drawers) for j in range(drawers)]
            if split: rows=[(kick,split),(split,h)]
            for a,b in rows:
                rbox(mat,c,-d/2+.0,a+.002,q-.004,.022,b-a-.004,r=.003,res=.1)
                if sh and b-a>.2:
                    for s in (-1,1): rbox(mat,c+s*(q/2-.035),-d/2-.014,a+.002,.065,.01,b-a-.004,r=.003,res=.2)
                    for e in (a+.002,b-.067): rbox(mat,c,-d/2-.014,e,q-.13,.01,.065,r=.003,res=.2)
                if drawers: rbox(handle,c,-d/2-.04,(a+b)/2+(b-a)*.2,min(.3,q*.5),.012,.012)
                else: rbox(handle,c+(q/2-.05)*(1 if i%2==0 else -1),-d/2-.042,a+(b-a)*(.5 if b-a>1.2 else (.62 if a<.5 else .08)),.012,.012,min(.34,(b-a)*.3))
        if top: rbox(top,0,-.01,h,w+.02,d+.04,.03,res=.06)
def basin(x,y,z): lathe('porcelain',x,y,z,[(1e-4,.02),(.12,.02),(.19,.06),(.215,.12),(.205,.12),(.18,.06),(.1,.035),(1e-4,.03)],32,ar=.78)
def tap(x,y,z,r=0,h=.26):
    with at(x,y,z,r): cyl('brass',0,0,0,.022,.02,14); a=np.linspace(0,np.pi,14); tube('brass',[(0,0,0),(0,0,h*.6)]+[(0,-.07+.07*math.cos(t),h*.7+.07*math.sin(t)) for t in a]+[(0,-.14,h*.55)],.011,10); rbox('brass',.06,0,.0,.014,.014,.09)
def plant(x,y,z,s=1,r=0): scan('potted_plant_01',x,y,z,r,s)
def tree(x,y,z,h=2.2,seed=1,pot='porcelain'): # indoor olive
    r=np.random.default_rng(seed); lathe(pot,x,y,z,[(1e-4,0),(.17,0),(.24,.2),(.25,.42),(.225,.42),(.22,.37),(1e-4,.36)],28); tube('bronze',[(x,y,z+.3),(x+.03,y,z+h*.35),(x-.02,y+.02,z+h*.6)],.022,8); V=[];F=[]
    for k in range(15):
        a=r.uniform(0,6.28); b=np.array([x,y,z+h*r.uniform(.42,.62)]); e=b+np.array([math.cos(a)*r.uniform(.2,.5),math.sin(a)*r.uniform(.2,.5),h*r.uniform(.12,.4)]); tube('bronze',[b,(b+e)/2+[0,0,.04],e],.006,5)
        for i in range(48):
            p=b+(e-b)*r.uniform(.25,1.05)+r.normal(0,.075,3); d=r.normal(0,1,3); d[2]*=.5; d/=np.linalg.norm(d); w=np.cross(d,r.normal(0,1,3)); w/=np.linalg.norm(w); l=r.uniform(.05,.085); n=len(V)*1; V+=[p,p+d*l*.5+w*.013,p+d*l,p+d*l*.5-w*.013]; F.append((n,n+1,n+2,n+3))
    put('hedge',np.array(V),F)

def shoe(mat,x,y,z): # toe towards -y
    pr=[(-.13,.036,.052),(-.115,.04,.05),(-.08,.044,.052),(-.03,.042,.07),(.02,.036,.1),(.06,.034,.118),(.1,.036,.12),(.125,.03,.115)]; a=np.linspace(0,np.pi,12); V=[]
    for yy,w,h in pr: V+=[(x+w*math.cos(t),y+yy,z+.012+(h-.012)*math.sin(t)**.7) for t in a]
    put(mat,np.array(V),grid(len(pr),12)); rbox('ink',x,y,z,.078,.255,.012,r=.005); rbox('ink',x,y+.09,z,.06,.07,.022,r=.004)
    put(mat,np.array([(x+pr[0][1]*math.cos(t),y+pr[0][0],z+.012+(pr[0][2]-.012)*max(0,math.sin(t))**.7) for t in a]+[(x,y+pr[0][0]-.012,z+.03)]),[(i+1,i,12,12) for i in range(11)])
def bag(mat,x,y,z):
    rbox(mat,x,y,z,.28,.13,.2,r=.035,k=3); rbox('brass',x,y-.067,z+.12,.05,.008,.025); a=np.linspace(0,np.pi,16); [tube(mat,[(x+.08*math.cos(t),y+q,z+.19+.1*math.sin(t)) for t in a],.007,8) for q in (-.035,.035)]
def garment(mat,x,y,z,L,w,seed): # on a hanger, seen from its edge
    r=np.random.default_rng(seed); n,m=13,16; ph=r.uniform(0,6); lean=r.uniform(-.012,.012)
    for f in (-1,1):
        u,v=np.meshgrid(np.linspace(-1,1,n),np.linspace(0,1,m),indexing='ij'); sh=.07*np.abs(u)**1.6; Y=u*w/2*(1+.06*v); X=f*(.006+.016*np.sqrt(np.maximum(0,1-u**4))*(1-.35*v)+.004*np.sin(u*8+ph)*v)+lean*v*2+.004*np.sin(v*5+ph); Z=-v*L-sh*(1-v)**2; put(mat,np.stack([x+X,y+Y,z+Z],-1).reshape(-1,3),grid(n,m,flip=f<0))
    tube('brass',[(x,y,z-.01),(x,y,z+.05)],.002,5)
