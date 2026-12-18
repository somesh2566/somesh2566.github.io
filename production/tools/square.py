import bpy as b,os
b.ops.wm.read_factory_settings(use_empty=True)
def finish(ob,name,r):
    ob.name=name
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if r:
        bevel=ob.modifiers.new('Polished profile','BEVEL')
        bevel.width=r
        bevel.segments=10
        bevel.harden_normals=True
        ob.modifiers.new('Planar highlights','WEIGHTED_NORMAL')
    for face in ob.data.polygons:face.use_smooth=True
def block(name,dims,z,r):
    b.ops.mesh.primitive_cube_add(size=1, location=(0,0,z))
    o=b.context.object
    o.dimensions=dims
    finish(o,name,r)
def cylinder(name,r,depth,z,bevel):
    b.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=depth,location=(0,0,z))
    finish(b.context.object,name,bevel)
block('glass',(1.95,1.04,2.05),1.025,.175)
block('liquid',(1.79,.88,1.67),1.055,.137)
cylinder('tube',.013,1.88,1.21,.003)
cylinder('cap',.385,.722,2.447,.035)
cap=b.context.object
cylinder('collar',.292,.163,2.04,.016)
cap.select_set(True)
b.context.view_layer.objects.active=cap
b.ops.object.join()
b.ops.mesh.primitive_plane_add(size=1,location=(0,-.526,1.13),rotation=(1.57079633,0,0))
o=b.context.object
o.name='label'
o.scale=(1.24,1.24/2.53,1)
b.ops.object.transform_apply(location=False,rotation=True,scale=True)
b.ops.export_scene.gltf(filepath=os.path.join(os.getcwd(),'models','perfume-bottle-square.glb'),export_format='GLB',export_apply=True,export_yup=True,export_materials='NONE')
