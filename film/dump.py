import bpy,numpy as np,math
import os; D=os.path.dirname(os.path.abspath(__file__))+'/'; bpy.ops.wm.open_mainfile(filepath=D+'house_j.blend'); s=bpy.context.scene; cache={}
def imean(im):
    if im.name not in cache:
        w,h=im.size; a=np.empty(w*h*4,'f4'); im.pixels.foreach_get(a); a=a.reshape(-1,4)[::97,:3]; cache[im.name]=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92).mean(0)
    return cache[im.name]
def alb(m):
    p=next((q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'),None); l=p.inputs['Base Color'].links; c=np.array(p.inputs['Base Color'].default_value[:3])
    if l:
        n=l[0].from_node
        if n.type=='MIX':
            t=n.inputs[6].links[0].from_node if n.inputs[6].links else None; b=np.array(n.inputs[7].default_value[:3]); f=n.inputs[0].default_value; a=imean(t.image) if t and t.type=='TEX_IMAGE' else np.ones(3); c=a*(1-f+f*b)
        elif n.type=='TEX_IMAGE': c=imean(n.image)
        else: c=np.full(3,.3)
    if p.inputs['Metallic'].default_value>.5: c=c*.45
    return np.clip(c,.01,.92)
out={}; off=0; V=[];N=[];T=[];Al=[];Em=[];G=[]
for g,obs in (('static',[s.objects['static']]),('door',[s.objects['door']]),('rest',[o for o in s.objects if o.type=='MESH' and o.name not in('static','door')])):
    for o in obs:
        me=o.data; n=len(me.vertices); v=np.empty(n*3,'f4'); me.vertices.foreach_get('co',v); nn=np.empty(n*3,'f4'); me.vertices.foreach_get('normal',nn); me.calc_loop_triangles(); k=len(me.loop_triangles); t=np.empty(k*3,'i4'); me.loop_triangles.foreach_get('vertices',t); mi=np.empty(k,'i4'); me.loop_triangles.foreach_get('material_index',mi)
        A=[];E=[]; keep=[]
        for m in me.materials:
            e=m.get('emit',0); kd=m.get('kind'); A.append(alb(m) if kd not in('glass',) else np.zeros(3)); em=np.zeros(3)
            if e>0: A[-1]=np.zeros(3); p=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'); l=p.inputs['Emission Color'].links; em=(imean(l[0].from_node.image) if l else np.array(p.inputs['Emission Color'].default_value[:3]))*min(e,2.5)
            if kd=='water': em=np.array([.01,.18,.23]); A[-1]=np.zeros(3)
            E.append(em); keep.append(kd!='glass')
        q=np.array(keep)[mi]; t=t.reshape(-1,3)[q]; mi=mi[q]; V.append(v.reshape(-1,3));N.append(nn.reshape(-1,3));T.append(t+off);Al.append(np.array(A,'f4')[mi]);Em.append(np.array(E,'f4')[mi]);G.append(np.full(len(t),{'static':0,'door':1,'rest':2}[g])); 
        out[f'n_{g}']=out.get(f'n_{g}',0)+n; off+=n
Lt=[]
for o in s.objects:
    if o.type!='LIGHT': continue
    d=o.data; M=np.array(o.matrix_world); Lt.append([{'POINT':0,'SPOT':1,'AREA':2}[d.type],*M[:3,3],*M[:3,0],*M[:3,1],*(-M[:3,2]),*(np.array(d.color)*d.energy),d.shadow_soft_size if d.type!='AREA' else 0,d.size if d.type=='AREA' else 0,d.size_y if d.type=='AREA' else 0,d.spot_size if d.type=='SPOT' else 0,d.spot_blend if d.type=='SPOT' else 0])
im=next(i for i in bpy.data.images if 'belfast' in i.name); w,h=im.size; a=np.empty(w*h*4,'f4'); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[:,:,:3]; k=w//256; a=a[:h//k*k,:w//k*k].reshape(h//k,k,w//k,k,3).mean((1,3)); a=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92)
np.savez(D+'geo.npz',V=np.concatenate(V),N=np.concatenate(N),T=np.concatenate(T),A=np.concatenate(Al),E=np.concatenate(Em),G=np.concatenate(G),lights=np.array(Lt,'f4'),sky=a.astype('f4')*1.3,**out); print('OK',len(np.concatenate(T)),len(Lt),out,a.shape,a.mean((0,1)))
