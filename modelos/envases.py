# Envases 3D de los productos sin foto (public/producto/*.webp). Ver modelos/LEEME.md
import bpy,sys,math,random,os
from mathutils import Vector,noise
kind,out,S,N=sys.argv[sys.argv.index('--')+1:][:4]; S=int(S);N=int(N)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def mat(name,col,rough=.5,metal=0,coat=0,bump=0,scale=60,band=None,logo=None,col2=(.95,.20,.02)):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; L=t.links
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.15
    c=t.nodes.new('ShaderNodeRGB'); c.outputs[0].default_value=(*col,1); cur=c.outputs[0]
    tc=t.nodes.new('ShaderNodeTexCoord'); sep=t.nodes.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sep.inputs[0])
    def mix(f,other):
        nonlocal cur
        x=t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; L.new(f,x.inputs[0]); L.new(cur,x.inputs[6]); x.inputs[7].default_value=(*other,1); cur=x.outputs[2]
    def mth(op,a,v):
        n=t.nodes.new('ShaderNodeMath'); n.operation=op; L.new(a,n.inputs[0])
        if isinstance(v,(int,float)): n.inputs[1].default_value=v
        else: L.new(v,n.inputs[1])
        return n.outputs[0]
    for lo,hi,cc in band or []:
        mix(mth('MULTIPLY',mth('GREATER_THAN',sep.outputs[2],lo),mth('LESS_THAN',sep.outputs[2],hi)),cc)
    if logo:
        x0,z0,size,cc=logo; im=t.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','emblema.png'),check_existing=True); im.extension='CLIP'
        com=t.nodes.new('ShaderNodeCombineXYZ'); L.new(mth('ADD',mth('DIVIDE',mth('SUBTRACT',sep.outputs[0],x0),size),.5),com.inputs[0]); L.new(mth('ADD',mth('DIVIDE',mth('SUBTRACT',sep.outputs[2],z0),size),.5),com.inputs[1]); L.new(com.outputs[0],im.inputs[0])
        g=t.nodes.new('ShaderNodeNewGeometry'); s2=t.nodes.new('ShaderNodeSeparateXYZ'); vt=t.nodes.new('ShaderNodeVectorTransform'); vt.convert_from='WORLD'; vt.convert_to='OBJECT'; L.new(g.outputs['Normal'],vt.inputs[0]); L.new(vt.outputs[0],s2.inputs[0])
        mix(mth('MULTIPLY',im.outputs['Alpha'],mth('LESS_THAN',s2.outputs[1],-.2)),cc)
    L.new(cur,b.inputs['Base Color'])
    if bump:
        n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; bu=t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.01; L.new(tc.outputs['Object'],n.inputs[0]); L.new(n.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    return m
O=(.95,.20,.02);K=(.022,.021,.023);G=(.10,.095,.09);W=(.75,.70,.62)
def mesh(name,v,f,m,sub=0):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); o.data.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    if sub: q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=sub
    return o
def lathe(name,prof,m,n=96,sub=0):
    v=[(r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z) for r,z in prof for i in range(n)]
    f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(prof)-1) for i in range(n)]
    return mesh(name,v,f,m,sub)
def box(name,s,loc,m,bev=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(scale=True,location=True); o.data.materials.append(m)
    q=o.modifiers.new('b','BEVEL'); q.width=bev; q.segments=4
    for p in o.data.polygons: p.use_smooth=True
    return o
objs=[]
if kind=='bolsa':
    n,rows=160,150; H=2.1; v=[]
    ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
    for j in range(rows+1):
        z=j/rows; body=ss(1.0,.42,z)**.8*.40*(.82+.18*ss(0,.25,z)) if z<.86 else 0
        body=max(.40*(1-ss(.25,.87,z))+.0,0)*(.86+.14*ss(0,.12,z))+.012
        if z>.88: body=.012
        wid=.76-.035*math.sin(math.pi*min(z/.88,1)) 
        for i in range(n):
            a=2*math.pi*i/n; c,s=math.cos(a),math.sin(a); e=.62
            x=wid*math.copysign(abs(c)**e,c); y=body*math.copysign(abs(s)**(1.05),s)
            k=ss(.0,.15,z)*(1-ss(.8,.88,z)); w=noise.noise(Vector((x*2.2,s*1.5,z*3.2)))*.05+noise.noise(Vector((x*6,s*3,z*5+3)))*.016
            y+=w*k*(1 if s>0 else -1)*(-1 if s<0 else 1)*min(1,abs(s)*2)
            if z>.88: y+=.006*math.sin(z*H*150)
            v.append((x,y,z*H))
    f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(rows) for i in range(n)]+[tuple(range(n))[::-1],tuple(range(rows*n,rows*n+n))]
    objs.append(mesh('b',v,f,mat('b',K,.38,0,.25,.12,30,band=[(1.80,1.835,O),(.30,.34,O)],logo=(0,1.02,.92,O))))
    look,dist,rot=(0,0,1.03),5.9,-24
elif kind=='caja':
    objs.append(box('c',(1.35,.55,1.95),(0,0,.975),mat('c',K,.55,0,.1,.08,90,band=[(0,.42,O)],logo=(0,1.18,.95,O)),.018))
    objs.append(box('t',(.5,.02,.012),(0,-.27,1.955),mat('l',G,.6),.004))
    look,dist,rot=(0,0,.95),5.8,-30
elif kind=='tarro':
    m=mat('t',K,.42,0,.3,.05,80,band=[(.16,.26,O)],logo=(0,.74,.86,O))
    objs.append(lathe('t',[(0,.02),(.50,.02),(.54,.0),(.57,.03),(.60,.10),(.76,1.30),(.77,1.34),(.86,1.36),(.87,1.39),(.86,1.41),(0,1.41)],m))
    a=mat('foil',(.80,.77,.73),.36,.75,0,.5,9)
    n=120; pr=[]
    lid=lathe('l',[(0,1.425),(.3,1.424),(.6,1.428),(.80,1.432),(.885,1.428),(.895,1.418),(.893,1.395)],a,n)
    for q in lid.data.vertices:
        r=math.hypot(q.co.x,q.co.y)
        if r>.86:
            an=math.atan2(q.co.y,q.co.x); k=1+.012*math.sin(an*60); q.co.x*=k;q.co.y*=k
    objs.append(lid)
    v=[];
    for i in range(9):
        for j in range(5): v.append((.80+.34*i/8,(-.16+.08*j)*(1-.45*(i/8)**2),1.425+.10*(i/8)**1.6))
    tab=mesh('tab',v,[(i*5+j,i*5+j+1,(i+1)*5+j+1,(i+1)*5+j) for i in range(8) for j in range(4)],a,1); q=tab.modifiers.new('so','SOLIDIFY');q.thickness=.012
    tab.rotation_euler[2]=math.radians(-62); objs.append(tab)
    look,dist,rot=(0,0,.70),4.75,-8
elif kind=='botella':
    m=mat('b',K,.25,0,.6,0,50,band=[(.52,.57,O),(1.42,1.47,O)],logo=(0,1.0,.66,O))
    objs.append(lathe('b',[(0,.06),(.34,.02),(.43,.0),(.47,.04),(.48,.12),(.48,1.55),(.47,1.68),(.40,1.86),(.28,2.02),(.225,2.12),(.215,2.22),(.25,2.23),(.25,2.26),(.215,2.27),(.215,2.4)],m,sub=1))
    n=144; cap=lathe('c',[(0,2.60),(.20,2.60),(.245,2.585),(.255,2.55),(.255,2.30),(.245,2.29)],mat('cap',O,.4),n)
    for q in cap.data.vertices:
        if math.hypot(q.co.x,q.co.y)>.25:
            k=1+.022*(math.sin(math.atan2(q.co.y,q.co.x)*36)>0); q.co.x*=k;q.co.y*=k
    objs.append(cap); look,dist,rot=(0,0,1.29),6.9,-10
elif kind=='plato':
    m=mat('p',K,.35,0,.4,.05,60,band=[(.60,.64,O)])
    objs.append(lathe('p',[(0,.06),(.36,.06),(.38,.0),(.44,.0),(.46,.07),(.72,.18),(.95,.40),(1.04,.64),(1.03,.665),(1.0,.65),(.90,.43),(.68,.24),(0,.16)],m,sub=1))
    random.seed(3)
    objs.append(lathe('arroz',[(0,.60),(.4,.585),(.75,.54),(.96,.47)],mat('base',(.55,.43,.25),.7,0,0,1.0,45)))
    def ball(r,x,y,z,mm,sq=1,rot=(0,0,0)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=r,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=(1,1,sq); o.data.materials.append(mm)
        for p in o.data.polygons:p.use_smooth=True
        objs.append(o); return o
    tom=mat('tom',(.72,.035,.012),.18,0,.6); chick=mat('ch',(.66,.40,.15),.55,0,0,.3,20); leaf=mat('leaf',(.06,.20,.025),.45,0,.1,.5,12)
    for a,r in ((200,.62),(228,.70),(252,.58)):
        ball(.165,r*math.cos(math.radians(a)),r*math.sin(math.radians(a)),.67,tom,.94)
    for k in range(34):
        a=math.radians(random.uniform(278,372)); r=random.uniform(.15,.78); ball(random.uniform(.075,.09),r*math.cos(a),r*math.sin(a),.62+.04*(1-r)+random.uniform(0,.05),chick)
    for k in range(26):
        a=math.radians(random.uniform(20,175)); r=random.uniform(.2,.78); v=[]
        for i in range(9):
            for j in range(5):
                t=i/8; w=.15*math.sin(math.pi*min(1,t*.92+.06))**.8; v.append(((t-.5)*.52,(j/4-.5)*2*w,.10*math.sin(t*3)+.05*abs(j/4-.5)*2+.018*math.sin(t*14+j)))
        o=mesh('h',v,[(i*5+j,i*5+j+1,(i+1)*5+j+1,(i+1)*5+j) for i in range(8) for j in range(4)],leaf,2); o.location=(r*math.cos(a),r*math.sin(a),.60+random.uniform(0,.13)); o.rotation_euler=(random.uniform(-.5,.5),random.uniform(-.5,.4),random.uniform(0,6.3)); objs.append(o)
    look,dist,rot=(0,0,.40),5.1,0
root=bpy.data.objects.new('root',None); sc.collection.objects.link(root)
for o in objs:o.parent=root
root.rotation_euler[2]=math.radians(-rot)
# suelo curvo y luces calidas
v=[];ys=[-6+i*.25 for i in range(60)]
for y in ys: v+=[(-12,y,0 if y<4 else (y-4)**2*.25),(12,y,0 if y<4 else (y-4)**2*.25)]
mesh('suelo',v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(59)],mat('s',(.040,.030,.026),.42))
def area(loc,to,e,size,col,sy=None):
    l=bpy.data.lights.new('l','AREA'); l.energy=e;l.size=size;l.color=col
    if sy:l.shape='RECTANGLE';l.size_y=sy
    o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-3.6,-3.6,5),(0,0,.9),430,2.4,(1,.92,.84))
area((3.9,-.8,2.6),(0,0,1),260,.8,(1,.52,.24),3)
area((-3.4,2.2,2.6),(0,0,1.2),230,.7,(1,.75,.55),3)
area((0,1.6,6),(0,0,1),160,2.5,(1,.85,.72))
area((0,3.2,.8),(0,7,1.8),110,3,(1,.33,.10))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.03,.022,.02,1);w.node_tree.nodes['Background'].inputs[1].default_value=.6
c=bpy.data.cameras.new('c');c.lens=70;co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);el=math.radians(34 if kind=='plato' else 17)
co.location=(0,-dist*math.cos(el),look[2]+dist*math.sin(el));co.rotation_euler=(Vector(look)-co.location).to_track_quat('-Z','Y').to_euler();sc.camera=co
sc.render.engine='CYCLES';sc.cycles.samples=N;sc.cycles.use_denoising=True;sc.render.resolution_x=sc.render.resolution_y=S;sc.render.threads_mode='FIXED';sc.render.threads=3
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.render.filepath=os.path.abspath(out);sc.render.image_settings.file_format='WEBP';sc.render.image_settings.quality=84
if '--blend' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out).rsplit('.',1)[0]+'.blend')
else: bpy.ops.render.render(write_still=True)
