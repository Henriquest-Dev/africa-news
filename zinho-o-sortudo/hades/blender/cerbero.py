# Cérbero modelado por esqueleto de volumes (modificador Skin) + relevo de músculo e pelo -> glb com 3 cabeças, mandíbulas e cauda separadas
import bpy,math,sys,os
from mathutils import Vector,noise
bpy.ops.wm.read_factory_settings(use_empty=True)
def V(*a): return Vector(a)
def bolas(nome,L,res=.035,rug=.012,thr=.6):
    mb=bpy.data.metaballs.new(nome);mb.resolution=res;mb.threshold=thr;o=bpy.data.objects.new(nome,mb);bpy.context.collection.objects.link(o)
    for a,b,ra,rb in L:
        a,b=V(*a),V(*b);n=max(2,int((b-a).length/(min(ra,rb)*.45))+1)
        for i in range(n):
            k=i/(n-1);e=mb.elements.new();e.co=a.lerp(b,k);e.radius=(ra+(rb-ra)*k)*1.45
    bpy.context.view_layer.update();m=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o)
    q=bpy.data.objects.new(nome,m);bpy.context.collection.objects.link(q);bpy.context.view_layer.objects.active=q
    for v in m.vertices:
        c=v.co;v.co=c+v.normal*(rug*(noise.noise(V(c.x*9,c.y*4,c.z*14))+.5*noise.noise(c*26)))
    for p in m.polygons: p.use_smooth=True
    return q
def mat(n,c,r=.8,e=None,me=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=me
    if e: b.inputs['Emission Color'].default_value=(*e,1);b.inputs['Emission Strength'].default_value=3
    return m
pelo=mat('pelo',(.035,.032,.045),.7);den=mat('dente',(.8,.74,.6),.35);olho=mat('olho',(.1,.9,.8),.3,(.1,1,.85));gen=mat('gengiva',(.3,.04,.05),.4);ouro=mat('ouro',(.6,.38,.1),.3,None,.8);unha=mat('unha',(.12,.1,.09),.4)
# eixos Blender: x lado, -y frente, z cima
L=[((0,.95,1.22),(0,.35,1.18),.27,.25),((0,.35,1.18),(0,-.5,1.3),.27,.37),((0,-.5,1.3),(0,-.72,1.5),.36,.33)]
for s in(-1,1):
    L+=[((s*.24,-.55,1.25),(s*.27,-.62,.85),.2,.13),((s*.27,-.62,.85),(s*.27,-.55,.5),.125,.085),((s*.27,-.55,.5),(s*.27,-.6,.12),.08,.07),((s*.27,-.62,.09),(s*.27,-.78,.07),.095,.085),
        ((s*.2,.9,1.15),(s*.27,.75,.72),.24,.15),((s*.27,.75,.72),(s*.27,1.08,.46),.12,.075),((s*.27,1.08,.46),(s*.27,.98,.12),.07,.065),((s*.27,.96,.09),(s*.27,.8,.07),.09,.082),
        ((0,-.62,1.45),(s*.4,-.95,1.75),.28,.2)]
L+=[((0,-.7,1.5),(0,-1.1,1.98),.3,.2)]
corpo=bolas('corpo',L);corpo.data.materials.append(pelo)
def cone(n,a,b,r,m,pai):
    a,b=V(*a),V(*b);bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=r,radius2=0,depth=(b-a).length,location=(a+b)/2);o=bpy.context.object;o.rotation_mode='QUATERNION';o.rotation_quaternion=(b-a).to_track_quat('Z','Y');o.data.materials.append(m);o.name=n;o.parent=pai;return o
for s in(-1,1):
    for y in(-.87,.72):
        for k in(-1,0,1): cone('u',(s*.27+k*.05,y+.03,.07),(s*.27+k*.055,y-.06,.02),.02,unha,corpo)
for i in range(13):
    k=i/12;y=-.75+1.5*k;z=1.72-.22*min(1,k*2.2)-.0*k;cone('e',(0,y,z-.1),(0,y+.1,z+.1*(1-k*.5)),.05,pelo,corpo)
def cabeca(nome,pos,rz,rx):
    e=bpy.data.objects.new(nome,None);bpy.context.collection.objects.link(e)
    c=bolas(nome+'_cr',[((0,.1,0),(0,-.05,.05),.18,.155),((0,-.1,-.01),(0,-.46,-.04),.105,.066),((.1,-.19,.15),(.035,-.25,.10),.034,.026),((-.1,-.19,.15),(-.035,-.25,.10),.034,.026),((.1,-.06,.1),(.07,-.16,.09),.065,.055),((-.1,-.06,.1),(-.07,-.16,.09),.065,.055),((0,-.42,-.0),(0,-.47,.0),.07,.058)],.022,.006);c.data.materials.append(pelo);c.parent=e
    j=bpy.data.objects.new(nome+'_mand',None);bpy.context.collection.objects.link(j);j.parent=e;j.location=(0,-.0,-.1)
    q=bolas(nome+'_m',[((0,.02,.0),(0,-.34,-.03),.085,.052),((.06,.03,.01),(.045,-.15,-.01),.05,.04),((-.06,.03,.01),(-.045,-.15,-.01),.05,.04)],.02,.004);q.data.materials.append(pelo);q.parent=j
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=(0,-.17,.035));g=bpy.context.object;g.scale=(.055,.16,.018);g.data.materials.append(gen);g.parent=j
    for s in(-1,1):
        cone('d',(s*.055,-.43,-.08),(s*.055,-.44,-.18),.018,den,e);cone('d',(s*.05,-.32,.02),(s*.052,-.33,.1),.016,den,j)
        for k in range(4): cone('d',(s*.075,-.36+k*.06,-.085),(s*.075,-.36+k*.06,-.125),.012,den,e);cone('d',(s*.058,-.27+k*.055,.02),(s*.06,-.27+k*.055,.06),.011,den,j)
        o=cone('or',(s*.13,.05,.13),(s*.25,.1,.5),.1,pelo,e);o.scale=(1,.5,1)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.027,location=(s*.095,-.262,.085));b=bpy.context.object;b.scale=(1.25,.9,.75);b.data.materials.append(olho);b.parent=e
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.036,location=(0,-.525,.02));b=bpy.context.object;b.scale=(1,.7,.75);b.data.materials.append(unha);b.parent=e
    import random;rd=random.Random(nome)
    for i in range(46):
        a=rd.uniform(-2.2,2.2);y=rd.uniform(.02,.3);rr=.2+.1*y;x=math.sin(a)*rr;z=math.cos(a)*rr*.95;cone('j',(x*.85,y,z*.85-.02),(x*1.45,y+.24,z*1.45-.05),.045,pelo,e)
    e.location=pos;e.rotation_euler=(rx,0,rz);e.parent=corpo;return e
cabeca('cab1',(0,-1.22,2.1),0,.12);cabeca('cab2',(.52,-1.1,1.85),.42,.05);cabeca('cab3',(-.52,-1.1,1.85),-.42,.05)
for x,y,z,t in((0,-1.02,1.88,.75),(.38,-.93,1.73,.6),(-.38,-.93,1.73,.6)):
    bpy.ops.mesh.primitive_torus_add(major_radius=.235 if x==0 else .225,minor_radius=.03,location=(x,y,z));o=bpy.context.object;o.rotation_euler=(t,0 if x==0 else (.5 if x>0 else -.5),0);o.data.materials.append(ouro);o.parent=corpo
pai=corpo;p0=V(0,1.12,1.25)
for i in range(6):
    e=bpy.data.objects.new('cauda%d'%i,None);bpy.context.collection.objects.link(e);e.parent=pai;e.location=p0 if i==0 else (0,.17,.02);q=bolas('ct',[((0,0,0),(0,.17,.02),.085-.011*i,.078-.011*i)],.02,.006);q.data.materials.append(pelo);q.parent=e;pai=e
bpy.ops.export_scene.gltf(filepath=sys.argv[-1],export_apply=True,export_yup=True);print('CERBERO',sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH'))
