import house
from lib import *
s=bpy.context.scene
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; N=w.node_tree.nodes; L=w.node_tree.links
t=N.new('ShaderNodeTexEnvironment'); t.image=img(D+'/../ph/sky/belfast_sunset_puresky.jpg'); m=N.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value=(0,0,math.radians(0)); c=N.new('ShaderNodeTexCoord'); L.new(c.outputs['Generated'],m.inputs[0]); L.new(m.outputs[0],t.inputs[0]); L.new(t.outputs[0],N['Background'].inputs[0]); N['Background'].inputs[1].default_value=1.3
vs=sum(len(o.data.vertices) for o in s.objects if o.type=='MESH'); print('objects',len(s.objects),'verts',vs,'lights',sum(o.type=='LIGHT' for o in s.objects))
bpy.ops.wm.save_as_mainfile(filepath=D+'/house.blend')
