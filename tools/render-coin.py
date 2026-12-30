"""Renders the coin with Blender's Cycles, from the height maps of coin-relief.py: python tools/render-coin.py OUT_DIR [--draft]"""
import bpy, numpy as np, math, sys, tempfile
from mathutils import Vector, Quaternion
from PIL import Image
from scipy import ndimage as nd
OUT=sys.argv[1]; DRAFT='--draft' in sys.argv; TMP=tempfile.mkdtemp(); TH=.075
F,B=np.load('front.npy'),np.load('back.npy'); N=F.shape[0]; rng=np.random.default_rng(3)
def patina(h,photo=None):  # dirt stays in the hollows, high places are rubbed bright
    low=h-nd.gaussian_filter(h,22); low2=h-nd.gaussian_filter(h,6); n=nd.gaussian_filter(rng.standard_normal((N,N)),40); n/=n.std(); m=nd.gaussian_filter(rng.standard_normal((N,N)),3); m/=m.std()
    v=np.clip(.50+low*16+low2*42+n*.07+m*.035,0,1)
    if photo is not None: w=photo[...,1]; v=v*(1-w)+np.clip(photo[...,0]+n*.02+m*.015,0,1)*w
    return (v*65535).astype('uint16')
def scuffs():
    from PIL import ImageDraw
    a=Image.new('L',(N,N),128); p=ImageDraw.Draw(a)
    for _ in range(420):
        x,y,t,l=rng.uniform(0,N),rng.uniform(0,N),rng.uniform(0,6.3),rng.gamma(1.6,28); p.line([x,y,x+math.cos(t)*l,y+math.sin(t)*l],fill=int(rng.uniform(85,120)),width=1)
    for _ in range(90): x,y,q=rng.uniform(0,N),rng.uniform(0,N),rng.uniform(1,3.5); p.ellipse([x-q,y-q,x+q,y+q],fill=int(rng.uniform(70,110)))
    return a
for n,h in (('f',F),('b',B)): Image.fromarray(patina(h,np.load('tone.npy') if n=='f' else None)).save(f'{TMP}/{n}.png'); scuffs().save(f'{TMP}/{n}s.png')
for n,m in (('f',np.load('tone.npy')[...,1]),('b',np.zeros((N,N)))): Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).save(f'{TMP}/{n}m.png')
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.use_denoising=True; cy.max_bounces=5
sc.render.film_transparent=True; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.location=(0,-9,0); cam.rotation_euler=(math.pi/2,0,0); cam.data.sensor_width=36; cam.data.lens=36*9/2.24
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.045,.045,.05,1)
def lamp(loc,size,sy,power,color=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size,l.size_y,l.energy,l.color=size,sy,power,color; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
lamp((-4.5,-3.2,4.5),3.2,1.6,520,(1,.95,.87)); lamp((4.8,-2.2,.6),.8,4,150,(.80,.89,1)); lamp((-1,-6,-4),4,1.2,70,(1,.93,.85)); lamp((.8,-8,3.2),3.4,2.2,120)
def metal(n):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); new=t.nodes.new; L=t.links.new
    out=new('ShaderNodeOutputMaterial'); p=new('ShaderNodeBsdfPrincipled'); L(p.outputs[0],out.inputs[0]); p.inputs['Metallic'].default_value=1
    if n=='edge': p.inputs['Base Color'].default_value=(.36,.32,.25,1); p.inputs['Roughness'].default_value=.34; return m
    uv=new('ShaderNodeUVMap'); a=new('ShaderNodeTexImage'); a.image=bpy.data.images.load(f'{TMP}/{n}.png'); a.image.colorspace_settings.name='Non-Color'; L(uv.outputs[0],a.inputs[0])
    c=new('ShaderNodeValToRGB'); e=c.color_ramp.elements; e[0].position=.10; e[0].color=(.020,.015,.011,1); e[1].position=.92; e[1].color=(.86,.80,.69,1)
    q=e.new(.36); q.color=(.17,.132,.088,1); q=e.new(.56); q.color=(.50,.435,.335,1); L(a.outputs[0],c.inputs[0]); L(c.outputs[0],p.inputs['Base Color'])
    r=new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=.62; r.inputs['To Max'].default_value=.24; L(a.outputs[0],r.inputs['Value']); k=new('ShaderNodeTexImage'); k.image=bpy.data.images.load(f'{TMP}/{n}m.png'); k.image.colorspace_settings.name='Non-Color'; L(uv.outputs[0],k.inputs[0]); x=new('ShaderNodeMix'); L(k.outputs[0],x.inputs[0]); L(r.outputs[0],x.inputs[2]); x.inputs[3].default_value=.46; L(x.outputs[0],p.inputs['Roughness'])
    s=new('ShaderNodeTexImage'); s.image=bpy.data.images.load(f'{TMP}/{n}s.png'); s.image.colorspace_settings.name='Non-Color'; L(uv.outputs[0],s.inputs[0])
    g=new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value=150; g.inputs['Detail'].default_value=5; b0=new('ShaderNodeBump'); b0.inputs['Strength'].default_value=.10; b0.inputs['Distance'].default_value=.004; L(uv.outputs[0],g.inputs['Vector']); L(g.outputs[0],b0.inputs['Height'])
    b=new('ShaderNodeBump'); b.inputs['Strength'].default_value=.8; b.inputs['Distance'].default_value=.006; L(s.outputs[0],b.inputs['Height']); L(b0.outputs[0],b.inputs['Normal']); L(b.outputs[0],p.inputs['Normal']); return m
root=bpy.data.objects.new('coin',None); sc.collection.objects.link(root); root.rotation_mode='QUATERNION'
def side(h,n,sign):  # rings from the middle to the rim
    nr,na=(420,900) if DRAFT else (640,1500); r=np.linspace(0,1,nr); r[0]=1e-4; a=np.arange(na)*2*np.pi/na; X=r[:,None]*np.cos(a); Z=r[:,None]*np.sin(a)
    z=nd.map_coordinates(h,[(1-Z)*N/2*.9995,(X+1)*N/2*.9995],order=1); 
    v=np.stack([X*sign,-(TH+z)*sign,Z],-1).reshape(-1,3); i=np.arange(nr*na).reshape(nr,na); j=np.roll(i,-1,1)
    f=np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4)[:, ::(-1)]
    me=bpy.data.meshes.new(n); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype('f').ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel().astype('i')); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype='i')); me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth',[True]*len(f)); l=me.uv_layers.new(); uv=np.stack([(X+1)/2,(Z+1)/2],-1).reshape(-1,2); l.data.foreach_set('uv',uv[f.ravel()].astype('f').ravel()); me.materials.append(metal(n))
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); o.parent=root; return z[-1].mean()
e1,e2=side(F,'f',1),side(B,'b',-1)
na=2880; a=np.arange(na)*2*np.pi/na; reed=1-.016*(.5+.5*np.sign(np.sin(a*180))*np.abs(np.sin(a*180))**.4); ys=[-(TH+e1),-(TH+e1)+.012,(TH+e2)-.012,(TH+e2)]
v=np.concatenate([np.stack([np.cos(a)*q,np.full(na,y),np.sin(a)*q],-1) for y,q in zip(ys,(np.ones(na),reed,reed,np.ones(na)))]); i=np.arange(4*na).reshape(4,na); j=np.roll(i,-1,1); f=np.stack([i[:-1],i[1:],j[1:],j[:-1]],-1).reshape(-1,4)
me=bpy.data.meshes.new('edge'); me.from_pydata(v.tolist(),[],f.tolist()); me.materials.append(metal('edge')); o=bpy.data.objects.new('edge',me); sc.collection.objects.link(o); o.parent=root
REST=Quaternion((0,0,1),math.radians(-9))@Quaternion((1,0,0),math.radians(-8)); AX=Vector((1,0,-.28)).normalized()
def flat(name,size,spp,q): shoot(name,0,size,spp,q,Quaternion((0,0,1),math.radians(171))@Quaternion((1,0,0),math.radians(8)))
def shoot(name,turn,size,spp,q,pose=None):
    root.rotation_quaternion=pose or Quaternion(AX,math.radians(turn))@REST; cy.samples=spp; sc.render.resolution_x=sc.render.resolution_y=size; sc.render.filepath=f'{TMP}/o.png'; bpy.ops.render.render(write_still=True)
    Image.open(f'{TMP}/o.png').save(f'{OUT}/{name}.webp',quality=q,alpha_quality=90,method=6); print('done',name,flush=True)
if '--signs' in sys.argv: shoot(sys.argv[-1],0,1000,110,90); sys.exit()
if DRAFT:
    shoot('rest',0,800,48,88); flat('back',800,48,88)
else:
    shoot('rest',0,1000,110,86); flat('back',1000,110,86)
    for k in range(24): shoot(f'spin-{k:02d}',-15*k,480,40,74)
