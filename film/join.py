import bpy,time
import os; D=os.path.dirname(os.path.abspath(__file__))+'/'; bpy.ops.wm.open_mainfile(filepath=D+'house.blend'); s=bpy.context.scene; SKIP={'glass','mirror','water'}
ok=lambda o:not all(m.get('kind') in SKIP or m.get('emit',0)>0 for m in o.data.materials)
G={'static':[],'door':[],'rest':[]}
for o in s.objects:
    if o.type=='MESH': G['door' if o.get('room')=='door' else 'static' if ok(o) else 'rest'].append(o)
for n in ('static','door'):
    bpy.ops.object.select_all(action='DESELECT')
    for o in G[n]:
        for l in list(o.data.color_attributes): o.data.color_attributes.remove(l)
        o.data['kind']=0; o.select_set(True)
        if o.data.uv_layers: o.data.uv_layers[0].name='UVMap'
    a=G[n][0]; bpy.context.view_layer.objects.active=a; bpy.ops.object.join(); a.name=n; a['room']=n; c=a.data.color_attributes.new('L','FLOAT_COLOR','POINT'); a.data.color_attributes.active_color=c; print('J',n,len(a.data.vertices),len(a.data.materials),flush=True)
bpy.ops.wm.save_as_mainfile(filepath=D+'house_j.blend')
