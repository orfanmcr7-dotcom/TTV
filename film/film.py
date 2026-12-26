# draws the film: stored light on every surface, live reflections on top
import bpy,sys,os,math,time,numpy as np; from path import camera
from scipy import sparse
import os; D=os.path.dirname(os.path.abspath(__file__))+'/'
A=dict(a.split('=') for a in sys.argv[1:]); frames=A.get('f','0:1:1'); out=A.get('out','film'); W=int(A.get('w',1280)); H=int(A.get('h',720)); SPP=int(A.get('spp',12)); TH=int(A.get('t',4)); LENS=float(A.get('lens',20.5)); EXP=float(A.get('exp',.45)); k,of=map(int,A.get('part','0/1').split('/'))
bpy.ops.wm.open_mainfile(filepath=D+'house_j.blend'); s=bpy.context.scene
for o in list(s.objects):
    if o.type=='LIGHT': bpy.data.objects.remove(o)
LT=A.get('light','final')
for n in ('static','door'):
    o=s.objects[n]; L=np.load(D+f'light/{n}_{LT}.npy') if os.path.exists(D+f'light/{n}_{LT}.npy') else np.full((len(o.data.vertices),3),.3,'f4'); o.data.color_attributes['L'].data.foreach_set('color',np.c_[L,np.ones(len(L))].astype('f4').ravel())
def finish(m):
    nt=m.node_tree; N=nt.nodes; K=nt.links; kind=m.get('kind'); p=next((q for q in N if q.type=='BSDF_PRINCIPLED'),None); m.cycles.emission_sampling='NONE' if hasattr(m.cycles,'emission_sampling') else None
    if kind=='glass' or p is None: return
    o=next(q for q in N if q.type=='OUTPUT_MATERIAL')
    def get(name,sock,mk=None):
        i=p.inputs[name]
        if i.links: K.new(i.links[0].from_socket,sock)
        else: sock.default_value=i.default_value
    if m.get('emit',0)>0:
        e=N.new('ShaderNodeEmission'); get('Emission Color',e.inputs[0]); e.inputs[1].default_value=min(m['emit'],7); K.new(e.outputs[0],o.inputs[0]); return
    if kind=='water': e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(.02,.32,.42,1); e.inputs[1].default_value=.55; base=e
    else:
        at=N.new('ShaderNodeAttribute'); at.attribute_name='L'; mu=N.new('ShaderNodeVectorMath'); mu.operation='MULTIPLY'; col=N.new('ShaderNodeMix'); col.data_type='RGBA'; col.inputs[0].default_value=0; get('Base Color',col.inputs[6]); K.new(col.outputs[2],mu.inputs[0]); K.new(at.outputs['Color'],mu.inputs[1]); base=N.new('ShaderNodeEmission'); src=mu.outputs[0]
        if p.inputs['Normal'].links: # weave and grain catch the light from above and the side
            g=N.new('ShaderNodeNewGeometry'); sb=N.new('ShaderNodeVectorMath'); sb.operation='SUBTRACT'; K.new(p.inputs['Normal'].links[0].from_socket,sb.inputs[0]); K.new(g.outputs['Normal'],sb.inputs[1]); dt=N.new('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; K.new(sb.outputs[0],dt.inputs[0]); dt.inputs[1].default_value=(.45,.35,.8); ad=N.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; K.new(dt.outputs['Value'],ad.inputs[0]); ad.inputs[1].default_value=.8; ad.inputs[2].default_value=1; cl=N.new('ShaderNodeClamp'); cl.inputs[1].default_value=.45; cl.inputs[2].default_value=1.7; K.new(ad.outputs[0],cl.inputs[0]); sc=N.new('ShaderNodeVectorMath'); sc.operation='SCALE'; K.new(src,sc.inputs[0]); K.new(cl.outputs[0],sc.inputs['Scale']); src=sc.outputs[0]
        K.new(src,base.inputs[0])
    r=p.inputs['Roughness'].default_value; metal=p.inputs['Metallic']; scan=kind=='scan'
    if not scan and not metal.default_value and r>.75: K.new(base.outputs[0],o.inputs[0]); return
    gl=N.new('ShaderNodeBsdfGlossy'); get('Roughness',gl.inputs['Roughness'])
    if p.inputs['Normal'].links and r>.15: K.new(p.inputs['Normal'].links[0].from_socket,gl.inputs['Normal'])
    fr=N.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.33 if kind=='water' else 1.5; rg=N.new('ShaderNodeMath'); rg.operation='MULTIPLY'; K.new(fr.outputs[0],rg.inputs[0]); rg.inputs[1].default_value=1
    if metal.links or metal.default_value>0:
        mx=N.new('ShaderNodeMath'); mx.operation='MAXIMUM'; K.new(rg.outputs[0],mx.inputs[0]); get('Metallic',mx.inputs[1]); gc=N.new('ShaderNodeMix'); gc.data_type='RGBA'; get('Metallic',gc.inputs[0]); gc.inputs[6].default_value=(1,1,1,1); get('Base Color',gc.inputs[7]); K.new(gc.outputs[2],gl.inputs[0]); fac=mx
    else: gl.inputs[0].default_value=(1,1,1,1); fac=rg; rg.inputs[1].default_value=max(.25,1-.8*r) if not scan else .5
    ms=N.new('ShaderNodeMixShader'); K.new(fac.outputs[0],ms.inputs[0]); K.new(base.outputs[0],ms.inputs[1]); K.new(gl.outputs[0],ms.inputs[2]); K.new(ms.outputs[0],o.inputs[0])
for m in bpy.data.materials:
    if m.use_nodes: finish(m)
for m in bpy.data.materials: 
    try: m.cycles.emission_sampling='NONE'
    except Exception: pass
# the door swings on its left-hand hinge
from mathutils import Matrix
door=[o for o in s.objects if o.get('room')=='door']; hinge=(-.575,-.12,0); C=camera(); yd=C['y']; DP=0
def pose(f):
    global DP
    if yd[f]>-.6:
        if DP: return
        DP=1
    else: DP=0
    y=yd[f]; t=np.clip((y+3.3)/2.35,0,1); t=t*t*(3-2*t); a=math.radians(96)*t; mw=Matrix.Translation(hinge)@Matrix.Rotation(a,4,'Z')@Matrix.Translation([-q for q in hinge])
    for o in door:
        if o.matrix_world!=mw: o.matrix_world=mw
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); s.collection.objects.link(cam); s.camera=cam; cd.lens=LENS; cd.clip_start=.03; cd.sensor_fit='HORIZONTAL' if W>H else 'VERTICAL'
R=s.render; R.engine='CYCLES'; c=s.cycles; c.samples=SPP; c.use_adaptive_sampling=False; c.max_bounces=int(A.get('gb',3))+1; c.diffuse_bounces=0; c.glossy_bounces=int(A.get('gb',3)); c.transmission_bounces=0; c.transparent_max_bounces=10; c.sample_clamp_indirect=1.1; c.sample_clamp_direct=0; c.use_denoising=A.get('dn','1')=='1'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='FAST' if A.get('fastdn')=='1' else 'ACCURATE'; c.denoising_quality='FAST' if A.get('fastdn') in ('1','2') else 'BALANCED'; c.pixel_filter_type='BLACKMAN_HARRIS'; c.filter_width=1.4; c.seed=1; c.use_light_tree=False
s.world.cycles.sampling_method='NONE'; R.use_persistent_data=True; R.resolution_x=W; R.resolution_y=H; R.threads_mode='FIXED'; R.threads=TH; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=EXP; R.image_settings.file_format='JPEG'; R.image_settings.quality=97
MT=np.load(D+'meter.npy') if os.path.exists(D+'meter.npy') and A.get('meter')!='0' else None
FR=np.arange(C['n']); cam.rotation_mode='XYZ'; ac=bpy.data.actions.new('walk'); cam.animation_data_create()
cam.keyframe_insert('location',frame=0); cam.keyframe_insert('rotation_euler',frame=0)
act=cam.animation_data.action; fcs=act.fcurves if hasattr(act,'fcurves') else act.layers[0].strips[0].channelbags[0].fcurves
data={('location',0):C['x'],('location',1):C['y'],('location',2):C['z'],('rotation_euler',0):np.pi/2+C['pitch'],('rotation_euler',1):C['roll'],('rotation_euler',2):C['yaw']-np.pi/2}
for fc in fcs:
    v=data[(fc.data_path,fc.array_index)]; fc.keyframe_points.clear(); fc.keyframe_points.add(len(v)); fc.keyframe_points.foreach_set('co',np.c_[FR,v].astype('f4').ravel())
    for kp in fc.keyframe_points: kp.interpolation='LINEAR'
    fc.update()
R.use_motion_blur=A.get('mb','0')=='1'; R.motion_blur_shutter=.42
if A.get('meter')=='make': # how bright is each step of the walk, and how far should the eye open for it
    from scipy.interpolate import PchipInterpolator; from scipy.ndimage import gaussian_filter1d
    R.resolution_x,R.resolution_y=96,54; c.samples=4; c.use_denoising=False; R.use_motion_blur=False; from PIL import Image; R.image_settings.file_format='PNG'; s.view_settings.view_transform='Standard'; s.view_settings.look='None'; s.view_settings.exposure=-1.5; F=np.unique(np.r_[np.arange(0,C['n'],30),C['n']-1]); K=[]
    for f in F:
        pose(int(f)); s.frame_set(int(f)); R.filepath=D+'meter.png'; bpy.ops.render.render(write_still=True); p=np.asarray(Image.open(R.filepath).convert('RGB'))/255.; p=np.where(p>.04045,((p+.055)/1.055)**2.4,p/12.92)*2**1.5; l=p.reshape(-1,3)@[.2126,.7152,.0722]; print('m',f,flush=True); K.append((np.exp(np.log(np.clip(l,.004,2)).mean()),np.percentile(l,85)))
    K=np.array(K); e=.62*np.log2(.2/K[:,0]); hi=np.log2(.78/K[:,1]); e=np.clip(np.minimum(e,hi+.3),-1.2,.32)-.06; E=gaussian_filter1d(np.interp(np.arange(C['n']),F,e),32,mode='nearest'); np.save(D+'meter.npy',E); print('METER',len(F),E[::120].round(2)); sys.exit()
os.makedirs(D+out,exist_ok=True); a,b,st=[int(q) if q else None for q in frames.split(':')]; b=min(b if b else C['n'],C['n']); t0=time.time(); LIM=float(A.get('lim',1e9))
for j,f in enumerate(range(a,b,st or 1)):
    if A.get('keys')=='1' and yd[max(f-1,0)]>-.6 and f%3: continue
    if j%of!=k or os.path.exists(D+f'{out}/{f:05d}.jpg'): continue
    if time.time()-t0>LIM: break
    t=time.time(); pose(f); s.frame_set(f); c.seed=f; s.view_settings.exposure=float(MT[f]) if MT is not None else EXP; R.filepath=D+f'{out}/tmp{k}_{f:05d}.jpg'; bpy.ops.render.render(write_still=True); os.rename(R.filepath,D+f'{out}/{f:05d}.jpg'); print('FR',f,round(time.time()-t,2),flush=True)
print('DONE',flush=True)
