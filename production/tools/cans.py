import bpy as b, math, os, random
from mathutils import Vector
from math import pi, sin, cos
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=36
sc.cycles.use_denoising=True
sc.cycles.max_bounces=7
sc.render.film_transparent=True
sc.render.resolution_x=612
sc.render.resolution_y=1160
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.view_settings.view_transform='AgX'
try:
    pr=b.context.preferences.addons['cycles'].preferences
    pr.compute_device_type='OPTIX'
    pr.get_devices()
    for d in pr.devices: d.use=d.type=='OPTIX'
    if any(d.use for d in pr.devices): sc.cycles.device='GPU'
except Exception as e: print(e)
sc.world=b.data.worlds.new("Studio")
sc.world.use_nodes=True
sc.world.node_tree.nodes.get("Background").inputs[0].default_value=(.18,.18,.2,1)
folder=os.path.dirname(os.path.abspath(__file__))
def mat(name,c,m,r):
    a=b.data.materials.new(name)
    a.use_nodes=True
    p=a.node_tree.nodes.get("Principled BSDF")
    p.inputs['Base Color'].default_value=(*c,1)
    p.inputs['Metallic'].default_value=m
    p.inputs['Roughness'].default_value=r
    return a,p
silver,_=mat("Spun aluminium",(.81,.83,.86),.96,.22)
label,node=mat("Printed lacquer",(1,.3,.4),.24,.3)
node.inputs['Coat Weight'].default_value=.42
node.inputs['Coat Roughness'].default_value=.19
tx=label.node_tree.nodes.new('ShaderNodeTexImage')
label.node_tree.links.new(tx.outputs['Color'],node.inputs['Base Color'])
water,p=mat('Condensation',(.99,1,1),0,.048)
p.inputs['Transmission Weight'].default_value=1
p.inputs['IOR'].default_value=1.333
def obj(name,verts,faces,m):
    mesh=b.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    ob=b.data.objects.new(name,mesh)
    sc.collection.objects.link(ob)
    mesh.materials.append(m)
    for f in mesh.polygons: f.use_smooth=True
    return ob
def lathe(name,profile,m,segments=224):
    verts=[];faces=[];uv=[]
    for j,(r,z) in enumerate(profile):
        for i in range(segments):
            a=(i/segments-.5)*2*pi
            verts.append((r*sin(a),-r*cos(a),z))
            if j:
                v=(j-1)*segments
                k=(i+1)%segments
                faces.append((v+i,v+k,v+k+segments,v+i+segments))
                for x,y in [(i,j-1),(i+1,j-1),(i+1,j),(i,j)]:
                    uv.append((x/segments,(profile[y][1]+1.65)/3.30))
    ob=obj(name,verts,faces,m)
    layer=ob.data.uv_layers.new(name="Label")
    for i,v in enumerate(uv): layer.data[i].uv=v
    return ob
body=lathe("Can",[(.001,-1.7),(.65,-1.75),(.72,-1.79),(.755,-1.837),(.78,-1.845),(.8,-1.842),(.825,-1.79),(.87,-1.748),(.964,-1.679),(.991,-1.636),(.999,-1.599),(1,-1.564),(1,1.436),(.998,1.475),(.99,1.51),(.971,1.552),(.877,1.68),(.864,1.71),(.855,1.758),(.853,1.815)],silver)
body.data.materials.append(label)
for f in body.data.polygons:
    if 8<=f.index//224<18:f.material_index=1
lathe("Rolled seam",[(.851,1.75),(.875,1.767),(.887,1.8),(.887,1.837),(.876,1.863),(.857,1.868),(.831,1.86),(.819,1.845),(.816,1.79),(.8,1.76),(.767,1.758),(.738,1.79),(.713,1.795),(.703,1.789),(.674,1.78),(.001,1.78)],silver)
b.ops.mesh.primitive_torus_add(major_radius=.234,minor_radius=.073,location=(0,.14,1.805))
tab=b.context.object
tab.scale=(.68,1.37,.41)
tab.data.materials.append(silver)
b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=(0,-.19,1.787))
riv=b.context.object
riv.scale=(.17,.19,.028)
riv.data.materials.append(silver)
random.seed(35)
verts=[];faces=[];placed=[]
for k in range(1600):
    a=random.uniform(-1.63,1.63)
    z=random.uniform(-1.555,1.43)
    rad=.004+.045*random.random()**5
    if abs(a)<.28 and random.random()<.72:continue
    if any((a-x)**2+(z-y)**2<(rad+r)**2 for x,y,r in placed):continue
    placed.append((a,z,rad))
    base=len(verts)
    for j in range(9):
        v=j*pi/8
        for i in range(14):
            u=i*pi/7
            R=.999+rad*.66*cos(v)
            w=a+rad*sin(v)*sin(u)
            verts.append((R*sin(w),-R*cos(w),z+rad*sin(v)*cos(u)*(1+rad*4)))
            if j:
                a0=base+(j-1)*14+i
                a1=base+(j-1)*14+(i+1)%14
                faces.append((a0,a1,a1+14,a0+14))
drops=obj("Dew",verts,faces,water)
def aim(ob):
    ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
def light(loc,power,w,h):
    b.ops.object.light_add(type='AREA',location=loc)
    ob=b.context.object
    ob.data.shape='RECTANGLE'
    ob.data.size=w;ob.data.size_y=h;ob.data.energy=power
    aim(ob)
light((-4,-4,3),340,2.3,6)
light((4,-1,1),170,.67,5.7)
light((1,3,5),500,4,4)
light((0,-5,-4),70,4,.65)
light((0,-5,1),100,5,6)
light((-3,1,0),130,.45,6)
b.ops.object.camera_add(location=(0,-10.5,1.07))
cam=b.context.object
aim(cam)
cam.data.type='ORTHO'
cam.data.ortho_scale=4.035
sc.camera=cam
for name in ['cherry','yuzu','lime','orange','grape','berry']:
    tx.image=b.data.images.load(os.path.join(folder,name+'.png'))
    sc.render.filepath=os.path.join(folder,'can-'+name+'.png')
    b.ops.render.render(write_still=True)
for img in b.data.images:
    if img.source=='FILE':img.pack()
b.ops.wm.save_as_mainfile(filepath=os.path.join(folder,'PopFizz.blend'))
