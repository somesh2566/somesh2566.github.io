import bpy as b, math, random, os
from math import pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(27)
root=os.path.dirname(os.path.abspath(__file__))
assets=os.path.join(root,'room-assets')
dst=os.path.join(os.getcwd(),'lab','lounge')
def material(name,color,metal=0,rough=.6,tex=None,tile=1):
    m=b.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    if tex:
        n=m.node_tree.nodes.new('ShaderNodeTexImage')
        n.image=b.data.images.load(tex)
        m.node_tree.links.new(n.outputs['Color'],p.inputs['Base Color'])
    return m
def box(name,pos,dim,mat,r=0,angle=0):
    x,y,z=pos
    a,h,d=dim
    b.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
    o=b.context.object
    o.name=name
    o.dimensions=(a,d,h)
    o.data.materials.append(mat)
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for loop in o.data.uv_layers.active.data:
        loop.uv*=4
    if r:
        bv=o.modifiers.new('Rounded edges','BEVEL')
        bv.width=r
        bv.segments=4
        bv.harden_normals=True
        o.modifiers.new('Face normals','WEIGHTED_NORMAL')
    o.rotation_euler.z=angle
    return o
def plane(name,pos,w,h,mat,rot=(0,0,0),tile=(1,1)):
    x,y,z=pos
    b.ops.mesh.primitive_plane_add(size=1,location=(x,-z,y))
    ob=b.context.object
    ob.name=name
    ob.scale=(w,h,1)
    ob.rotation_euler=rot
    for l in ob.data.uv_layers.active.data:
        l.uv.x*=tile[0]
        l.uv.y*=tile[1]
    ob.data.materials.append(mat)
    return ob
def disc(name,pos,r,h,mat,front=False):
    x,y,z=pos
    b.ops.mesh.primitive_cylinder_add(vertices=72,radius=r,depth=h,location=(x,-z,y))
    ob=b.context.object
    ob.name=name
    ob.data.materials.append(mat)
    if front:ob.rotation_euler.x=pi/2
    for p in ob.data.polygons:p.use_smooth=len(p.vertices)==4
    return ob
def model(asset,name,pos,size=1,yaw=0):
    b.ops.import_scene.gltf(filepath=os.path.join(assets,asset,'model.gltf'))
    obs=list(b.context.selected_objects)
    for o in obs:
        if o.type=='MESH':
            o.name=name
    b.context.view_layer.update()
    pts=[o.matrix_world@Vector(q) for o in obs if o.type=='MESH' for q in o.bound_box]
    floor=min(p.z for p in pts)
    x,y,z=pos
    b.ops.object.empty_add(type='PLAIN_AXES',location=(0,0,0))
    parent=b.context.object; parent.name=name+'Root'
    for o in obs:
        if o.parent is None:o.parent=parent
    parent.scale=(size,)*3
    parent.location=(x,-z,y-floor*size)
    parent.rotation_euler.z=yaw
    print(name,round((max(p.z for p in pts)-floor)*size,3))
    return parent
wood=material('Smoked oak','81563d')
walnut=material('Walnut','513023')
ivory=material('Cotton','eee0c6')
gold=material('Brass','dba35f',.78,.26)
black=material('Graphite','282629',.4,.33)
coral=material('Vermilion','de532d')
blue=material('Ultramarine','233ba1')
green=material('Olive','626947')
pink=material('Blush','e6b692')
yellow=material('Sun','f4ac29')
paper=material('Paper','fff7e0')
parquet=material('Parquet','ffffff',0,.48,assets+'/herringbone_parquet.jpg')
rug=material('Wool','ffffff',0,.9,assets+'/poly_wool_herringbone.jpg')
wall=material('Limewash','ffffff',0,.98,assets+'/painted_plaster_wall.jpg')
sky=material('Seascape','ffffff',0,.9,os.path.join(os.getcwd(),'media','atelier-vela','coast-cliff-1600.webp'))
plane('Floor',(0,0,0),7.4,6.5,parquet,tile=(2.65,2.3))
plane('Plaster',(0,1.65,-3.25),7.4,3.3,wall,(pi/2,0,0),(2.24,1))
plane('Plaster',(0,1.65,3.25),7.4,3.3,wall,(pi/2,0,pi),(2.24,1))
plane('Plaster',(3.7,1.65,0),6.5,3.3,wall,(pi/2,0,-pi/2),(2.1,1))
box('Ceiling',(0,3.35,0),(7.4,.1,6.5),ivory)
for z in [-3.22,3.22]:
    for y in [.067,3.24]:box('Trim',(0,y,z),(7.4,.12,.065),walnut,.007)
for x in [-3.67,3.67]:
    for y in [.067,3.24]:box('Trim',(x,y,0),(.065,.12,6.5),walnut,.007)
# View through deep walnut window casements
plane('View',(-10,1.8,0),30,18,sky,(pi/2,0,pi/2))
for z in [-2.87,2.87]:
    box('Pier',(-3.63,1.65,z),(.14,3.3,.76),ivory)
for y,h in [(.18,.36),(3.05,.50)]:
    box('Pier',(-3.62,y,0),(.16,h,5.),ivory)
for z in [-2.5,-1.25,0,1.25,2.5]:
    box('Mullion',(-3.57,1.57,z),(.16,2.6,.062),walnut,.006)
for y in [.36,2.36,2.8]:box('Rail',(-3.56,y,0),(.21,.065,5.12),wood,.007)
# Wool rug and woven border
box('Carpet',(0,.013,-.76),(4.18,.024,3.45),ivory,.011)
plane('Rug',(0,.027,-.76),4.15,3.42,rug,tile=(4,3.3))
for x in [-2,2]:
    for offset in [0,.045,.09]:
        box('Ribbon',(x*(1-offset),.029,-.76),(.021,.002,3.4),coral)
model('modern_wooden_cabinet','Sideboard',(0,0,-2.87))
model('mid_century_lounge_chair','Chair',(-1.52,.03,-1.51),.97,.64)
model('mid_century_lounge_chair','Chair',(1.56,.03,-1.5),.97,-.68)
model('Ottoman_01','Footrest',(-1.01,.03,-.33),.85,.64)
model('side_table_tall_01','Table',(-2.28,0,-.65),.86)
model('potted_plant_04','Fig',(-2.7,0,-2.28),3.65)
model('potted_plant_02','Plant',(.88,.69,-2.87),1.26)
model('ceramic_vase_01','Clay',(-.92,.69,-2.88))
model('brass_vase_01','Brass',(-.68,.69,-2.91),.74)
model('modern_ceiling_lamp_01','Lamp',(0,2.44,-.85),1.6)
disc('LampCord',(0,2.91,-.85),.011,.78,black)
disc('LampBase',(0,3.28,-.85),.089,.045,gold)
disc('Bulb',(0,2.454,-.85),.152,.038,paper)
# Record player
box('Player',(0,.74,-2.84),(.71,.101,.43),walnut,.016)
disc('Platter',(-.056,.806,-2.84),.18,.03,black)
disc('Vinyl',(-.056,.825,-2.84),.175,.009,black)
disc('Label',(-.056,.831,-2.84),.065,.004,coral)
disc('Pin',(-.056,.84,-2.84),.006,.021,gold)
box('Stylus',(.177,.858,-2.83),(.014,.017,.3),gold,.005,-.38)
box('Needle',(.12,.848,-2.7),(.03,.024,.05),black,.004)
for sign in [-1,1]:
    x=sign*.47
    box('Speaker',(x,.819,-2.88),(.18,.259,.19),wood,.012)
    disc('Cone',(x,.79,-2.78),.067,.014,black,True)
    disc('Tweeter',(x,.903,-2.78),.025,.014,gold,True)
# A dimensional relief printed in the studio colours
def art(z,flip):
    box('Frame',(0,1.84,z),(1.88,1.61,.064),walnut,.017)
    box('Mount',(0,1.84,z+.04*flip),(1.81,1.54,.029),paper)
    disc('Sun',(-.34,2.06,z+.061*flip),.375,.014,yellow,True)
    disc('Orb',(.305,1.659,z+.071*flip),.475,.014,blue,True)
    for i in range(6):
        box('Inlay',(-.43,1.27+i*.096,z+.08*flip),(.62,.046,.018),coral,.008)
    box('Inlay',(.56,2.284,z+.081*flip),(.328,.32,.016),green)
art(-3.19,1)
# Reading corner and library
for z in [-2.42,-.82,.78]:
    box('Bookcase',(3.61,1.35,z),(.15,2.66,1.56),walnut)
    for a in [-.77,.77]:box('Side',(3.46,1.35,z+a),(.45,2.66,.055),wood)
    for i in range(6):
        y=.14+i*.5
        box('Shelf',(3.45,y,z),(.48,.042,1.54),wood,.005)
        if i==5:break
        start=z-.69
        for k in range(random.randint(9,16)):
            d=random.uniform(.04,.1)
            if start+d>z+.7:break
            h=random.uniform(.24,.42)
            box('Book',(3.42,y+.021+h/2,start),(random.uniform(.27,.36),h,d),random.choice([ivory,walnut,coral,green,blue,pink,black]))
            start+=d+.006
box('Door',(3.63,1.19,2.34),(.15,2.38,1.38),walnut,.01)
box('Door inset',(3.54,1.18,2.34),(.055,2.16,1.19),wood,.01)
box('Handle',(3.46,1.06,1.86),(.094,.44,.032),gold,.014)
# Rear settee and wall panels
for i in range(31):box('Fluting',(-3.5+i*.158,1.65,3.15),(.105,3.3,.145),wood,.014)
box('Bench',(-1.03,.27,2.68),(3.28,.4,.86),walnut,.05)
for i in [-1,0,1]:
    box('Cushion',(i*1.05-1.03,.532,2.61),(1.047,.21,.8),coral,.085)
    box('Backrest',(i*1.05-1.03,.9,2.929),(1.047,.81,.23),coral,.093)
for i in [-1.89,.04]:
    o=box('Pillow',(i,.902,2.598),(.528,.52,.235),ivory,.114)
    o.rotation_euler.x=.19
    o.rotation_euler.y=i*.11
disc('Mirror rim',(-1.03,2.16,3.025),.646,.064,gold,True)
disc('Wall print',(-1.03,2.16,2.98),.61,.036,blue,True)
disc('Moon',(-1.12,2.23,2.952),.321,.025,ivory,True)
disc('Eclipse',(-.98,2.3,2.925),.296,.025,blue,True)
model('potted_plant_02','Plant',(1.66,0,2.58),3.4)
# Merge static solids by material after applying bevels
b.ops.object.select_all(action='DESELECT')
for ob in list(b.context.scene.objects):
    if ob.type=='MESH' and ob.modifiers:
        b.context.view_layer.objects.active=ob
        for m in list(ob.modifiers):b.ops.object.modifier_apply(modifier=m.name)
for prefix in ['Book','Fluting','Shelf','Ribbon','Side.','Inlay','Trim','Mullion','Pier','Rail']:
    group=[o for o in b.context.scene.objects if o.name.startswith(prefix) and o.type=='MESH']
    if len(group)<2:continue
    b.ops.object.select_all(action='DESELECT')
    for o in group:o.select_set(True)
    b.context.view_layer.objects.active=group[0];b.ops.object.join()
b.ops.export_scene.gltf(filepath=os.path.join(root,'room.glb'),export_format='GLB',export_apply=True,export_yup=True,export_image_format='JPEG',export_jpeg_quality=86)
b.ops.wm.save_as_mainfile(filepath=os.path.join(root,'The-Alder.blend'))
