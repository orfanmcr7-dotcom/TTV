import bpy, math, numpy as np, os
from contextlib import contextmanager
from mathutils import Matrix
D=os.path.dirname(os.path.abspath(__file__)); PH=D+'/../ph/tex/'
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=np.random.default_rng(4); BUF={}; T=[np.eye(4)]; ROOM=['x']; SC={}; MATS={}
def lin(h):
    if not isinstance(h,str): return h
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c)
def img(p,data=False):
    i=bpy.data.images.load(p,check_existing=True)
    if data: i.colorspace_settings.name='Non-Color'
    return i
MEAN={}
def gray(N,L,t,path,gain): # only the weave of a cloth is kept, so it can be dyed any colour
    if path not in MEAN:
        from PIL import Image; a=np.asarray(Image.open(path).convert('RGB').resize((128,128)))/255.; a=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92); MEAN[path]=float((a@[.2126,.7152,.0722]).mean())
    b=N.new('ShaderNodeRGBToBW'); L.new(t.outputs[0],b.inputs[0]); d=N.new('ShaderNodeMath'); d.operation='DIVIDE'; L.new(b.outputs[0],d.inputs[0]); d.inputs[1].default_value=MEAN[path]; p=N.new('ShaderNodeMath'); p.operation='POWER'; L.new(d.outputs[0],p.inputs[0]); p.inputs[1].default_value=.8; return p.outputs[0]
# every surface is mapped in real metres from its position, so nothing needs unwrapping
def M(name,col='#ffffff',tex=None,scale=1.,rough=.5,metal=0,bump=0,emit=0,kind='std',rot=0,mix=1.,gain=1.,dye=False,off=(0,0,0)):
    if name in MATS: return name
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; p=N['Principled BSDF']; m['kind']=kind; m['emit']=emit; m['rough']=rough; m['metal']=metal
    p.inputs['Base Color'].default_value=(*lin(col),1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    if tex:
        g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/scale,)*3; mp.inputs['Rotation'].default_value=(0,0,math.radians(rot)); mp.inputs['Location'].default_value=off
        L.new(g.outputs['Position'],mp.inputs['Vector'])
        src=mp.outputs[0]
        def im(path,data=False):
            t=N.new('ShaderNodeTexImage'); t.image=img(path,data); t.projection='BOX'; t.projection_blend=.15; t.interpolation='Linear'; L.new(src,t.inputs[0]); return t
        path=D+f'/tex/{tex}.png' if os.path.exists(D+f'/tex/{tex}.png') else PH+tex+'_Diffuse.jpg'
        t=im(path); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=mix; L.new(gray(N,L,t,path,gain) if dye else t.outputs[0],x.inputs[6]); x.inputs[7].default_value=(*[c*(1 if dye else gain) for c in lin(col)],1); x.clamp_result=False
        L.new(x.outputs[2],p.inputs['Base Color'])
        nr=PH+tex+'_nor_gl.jpg'
        if bump and os.path.exists(nr):
            b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.004; s=N.new('ShaderNodeSeparateColor'); L.new(t.outputs[0],s.inputs[0]); L.new(s.outputs[1],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    if emit: p.inputs['Emission Color'].default_value=(*lin(col),1); p.inputs['Emission Strength'].default_value=emit
    if kind=='glass':
        tr=N.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.97,.985,.98,1); gl=N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=0; fr=N.new('ShaderNodeLayerWeight'); fr.inputs[0].default_value=.12; mx=N.new('ShaderNodeMixShader'); ge=N.new('ShaderNodeNewGeometry'); su=N.new('ShaderNodeMath'); su.operation='SUBTRACT'; su.use_clamp=True; L.new(fr.outputs['Fresnel'],su.inputs[0]); L.new(ge.outputs['Backfacing'],su.inputs[1]); L.new(su.outputs[0],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(gl.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],N['Material Output'].inputs[0])
    MATS[name]=m; return name
def picture(name,path,emit=0):
    if name in MATS: return name
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; p=N['Principled BSDF']; t=N.new('ShaderNodeTexImage'); t.image=img(path); m.node_tree.links.new(t.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.7
    if emit: m.node_tree.links.new(t.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=emit
    m['kind']='pic'; m['emit']=emit; m['rough']=.7; m['metal']=0; MATS[name]=m; return name
@contextmanager
def at(x=0,y=0,z=0,r=0,s=1):
    a=math.radians(r); c,q=math.cos(a)*s,math.sin(a)*s; T.append(T[-1]@np.array([[c,-q,0,x],[q,c,0,y],[0,0,s,z],[0,0,0,1.]])); yield; T.pop()
@contextmanager
def room(n): ROOM.append(n); yield; ROOM.pop()
def put(mat,v,f,uv=None):
    assert mat in MATS,mat
    v=np.c_[v,np.ones(len(v))]@T[-1].T; BUF.setdefault((ROOM[-1],mat),[]).append((v[:,:3],np.asarray(f,int),uv))
def grid(nu,nv,off=0,flip=False):
    a=np.arange(nu*nv).reshape(nu,nv)+off; q=np.stack([a[:-1,:-1],a[1:,:-1],a[1:,1:],a[:-1,1:]],-1).reshape(-1,4); return q[:,::-1] if flip else q
def rbox(mat,x,y,z,a,b,c,r=.004,res=.07,k=1,puff=0,rz=0,skip=''):
    """box centred on x,y with its base at z; r rounds the edges, puff swells the top like a cushion"""
    h=np.array([a,b,c])/2; r=min(r,h.min()*.98); ax=[]
    for d in h:
        e=(1-np.cos(np.linspace(0,1,k+1)*np.pi/2))*r if k>1 else np.array([0,r]); n=max(1,int(math.ceil((2*d-2*r)/res))); mid=np.linspace(-d+r,d-r,n+1); ax.append(np.unique(np.round(np.r_[-d+e,mid,d-e],6)))
    V=[];F=[];o=0
    for i in range(3):
        j,l=(i+1)%3,(i+2)%3
        for s in (-1,1):
            if '-+'[s>0]+'xyz'[i] in skip: continue
            u,w=np.meshgrid(ax[j],ax[l],indexing='ij'); p=np.zeros((u.size,3)); p[:,i]=s*h[i]; p[:,j]=u.ravel(); p[:,l]=w.ravel(); V.append(p); F.append(grid(len(ax[j]),len(ax[l]),o,s<0)); o+=len(p)
    V=np.concatenate(V);F=np.concatenate(F); q=np.clip(V,-(h-r),h-r); d=V-q; n=np.linalg.norm(d,axis=1,keepdims=True); V=q+d/np.maximum(n,1e-9)*r
    _,i,inv=np.unique(np.round(V,5),axis=0,return_index=True,return_inverse=True); V=V[i]; F=inv.reshape(-1)[F]
    if puff: V[:,2]+=puff*np.sign(V[:,2])*(1-(V[:,0]/h[0])**2)*(1-(V[:,1]/h[1])**2)
    if rz: g=math.radians(rz); V[:,:2]=V[:,:2]@np.array([[math.cos(g),math.sin(g)],[-math.sin(g),math.cos(g)]])
    put(mat,V+[x,y,z+h[2]],F)
def slab(mat,x0,y0,z0,x1,y1,z1,**k): rbox(mat,(x0+x1)/2,(y0+y1)/2,min(z0,z1),abs(x1-x0),abs(y1-y0),abs(z1-z0),**k)
def lathe(mat,x,y,z,prof,seg=28,ar=1,axis='z'):
    p=np.array(prof,float); a=np.linspace(0,2*np.pi,seg,endpoint=False); V=np.stack([np.outer(p[:,0],np.cos(a)),np.outer(p[:,0],np.sin(a))*ar,np.repeat(p[:,1:2],seg,1)],-1).reshape(-1,3); F=[]
    for i in range(len(p)-1):
        for j in range(seg): F.append((i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j))
    if axis=='x': V=V[:,[2,0,1]]
    if axis=='y': V=V[:,[1,2,0]]
    put(mat,V+[x,y,z],F)
def cyl(mat,x,y,z,r,h,seg=24,res=.12,axis='z',r2=None):
    r2=r if r2 is None else r2; e=min(.004,r*.2,h*.2); n=max(1,int(h/res)); s=[(1e-4,0),(r*.5,0),(r-e,0),(r,e)]+[(r+(r2-r)*t,e+(h-2*e)*t) for t in np.linspace(0,1,n+1)[1:-1]]+[(r2,h-e),(r2-e,h),(r2*.5,h),(1e-4,h)]
    if r>.3: s=[(1e-4,0)]+[(q,0) for q in np.arange(res,r-e,res)]+s[2:-2]+[(q,h) for q in np.arange(res,r2-e,res)[::-1]]+[(1e-4,h)]
    lathe(mat,x,y,z,s,seg,axis=axis)
def tube(mat,pts,r,seg=8):
    P=np.array(pts,float); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; up=np.array([0,0,1.]); V=[]
    for p,d in zip(P,t):
        a=np.cross(d,up if abs(d[2])<.95 else [1,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); g=np.linspace(0,2*np.pi,seg,endpoint=False); V.append(p+r*(np.outer(np.cos(g),a)+np.outer(np.sin(g),b)))
    F=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(len(P)-1) for j in range(seg)]; put(mat,np.concatenate(V),F)
def sheet(mat,fn,nu,nv,uv=False,flip=False):
    u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij'); put(mat,np.stack(fn(u,v),-1).reshape(-1,3),grid(nu,nv,flip=flip),np.stack([u,v],-1).reshape(-1,2) if uv else None)
def art(name,x,y,z,w,h,face,frame='brass',depth=.04,emit=0,path=None):
    """picture centred at z on a wall; face is the way it looks: s n e w"""
    m=picture(name if not emit else name+'_on',path or D+f'/tex/{name}.png',emit)
    with at(x,y,z,{'s':0,'e':90,'n':180,'w':270}[face]):
        sheet(m,lambda u,v:((u-.5)*w,-depth*.7*np.ones_like(u),(v-.5)*h),max(2,int(w/.08)),max(2,int(h/.08)),True)
        if frame:
            t=.03
            for s in (-1,1): rbox(frame,s*(w/2+t/2),-depth/2,-h/2-t,t,depth,h+2*t,res=.2); rbox(frame,0,-depth/2,s*(h/2+t/2)-t/2,w,depth,t,res=.2)
# scans
def scan(name,x,y,z=0,r=0,s=1,tint=None,keep=1):
    if name not in SC:
        bpy.ops.object.select_all(action='DESELECT'); bpy.ops.import_scene.gltf(filepath=D+f'/scans/{name}.glb'); obs=[]
        sel=list(bpy.context.selected_objects); bpy.context.view_layer.update()
        for o in sel:
            if o.type=='MESH': me=o.data.copy(); me.transform(o.matrix_world); obs.append(me)
        for o in sel: bpy.data.objects.remove(o)
        P=np.concatenate([np.array([v.co for v in me.vertices]) for me in obs]); lo,hi=P.min(0),P.max(0)
        for me in obs:
            me.transform(Matrix.Translation((-(lo[0]+hi[0])/2,-(lo[1]+hi[1])/2,-lo[2])))
            for m in me.materials: m['kind']='scan'; m['emit']=0
        SC[name]=(obs,hi-lo)
    a=T[-1]@np.array([[1,0,0,x],[0,1,0,y],[0,0,1,z],[0,0,0,1.]]); mw=Matrix(a.tolist())@Matrix.Rotation(math.radians(r),4,'Z')@Matrix.Scale(s,4)
    for me in SC[name][0]:
        c=me.copy(); o=bpy.data.objects.new(f'{ROOM[-1]}_{name}',c); c.transform(mw); o['room']=ROOM[-1]
        if tint:
            for i,m in enumerate(c.materials):
                k=f'{m.name}|{tint}'
                if k not in MATS:
                    n=m.copy(); p=next(q for q in n.node_tree.nodes if q.type=='BSDF_PRINCIPLED'); x=n.node_tree.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=(*lin(tint),1); l=p.inputs['Base Color'].links
                    if l: n.node_tree.links.new(l[0].from_socket,x.inputs[6])
                    else: x.inputs[6].default_value=p.inputs['Base Color'].default_value
                    n.node_tree.links.new(x.outputs[2],p.inputs['Base Color']); MATS[k]=n
                c.materials[i]=MATS[k]
        bpy.context.scene.collection.objects.link(o)
    return SC[name][1]*s
# lights, only used while the light is being worked out
WARM=(1,.85,.68); SOFT=(1,.92,.82); COOL=(.72,.84,1)
def area(x,y,z,a,b,w,col=WARM,rot=(0,0,0),spread=180):
    d=bpy.data.lights.new('a','AREA'); d.shape='RECTANGLE'; d.size=a; d.size_y=b; d.energy=w; d.color=col; d.spread=math.radians(spread); o=bpy.data.objects.new('light',d); p=T[-1]@np.array([x,y,z,1]); o.location=p[:3]; o.rotation_euler=[math.radians(q) for q in rot]; bpy.context.scene.collection.objects.link(o)
def lamp(x,y,z,w,r=.05,col=WARM):
    d=bpy.data.lights.new('p','POINT'); d.energy=w; d.color=col; d.shadow_soft_size=r; o=bpy.data.objects.new('light',d); p=T[-1]@np.array([x,y,z,1]); o.location=p[:3]; bpy.context.scene.collection.objects.link(o)
def down(x,y,z,w=22,col=WARM): # recessed ceiling spot
    cyl('glow',x,y,z-.012,.045,.012,14); cyl('brass',x,y,z-.008,.06,.008,18); d=bpy.data.lights.new('s','SPOT'); d.energy=w*6; d.color=col; d.spot_size=math.radians(95); d.spot_blend=.9; d.shadow_soft_size=.05; o=bpy.data.objects.new('light',d); p=T[-1]@np.array([x,y,z-.04,1]); o.location=p[:3]; bpy.context.scene.collection.objects.link(o)
def build():
    """turn everything gathered so far into one mesh per room and material"""
    for (rm,mat),parts in BUF.items():
        n=0;V=[];F=[];U=[]
        for v,f,uv in parts: V.append(v);F.append(f+n);n+=len(v);U.append(uv if uv is not None else np.zeros((len(v),2)))
        V=np.concatenate(V).astype('f4');F=np.concatenate(F).astype('i4');U=np.concatenate(U).astype('f4'); me=bpy.data.meshes.new(f'{rm}_{mat}'); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype='i4')); me.polygons.foreach_set('use_smooth',np.full(len(F),mat!='glass'))
        if any(p[2] is not None for p in parts): l=me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv',U[F.ravel()].ravel())
        me.update(calc_edges=True); me.materials.append(MATS[mat]); o=bpy.data.objects.new(f'{rm}_{mat}',me); o['room']=rm; bpy.context.scene.collection.objects.link(o)
    BUF.clear()
