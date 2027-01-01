# blender -b -P tunica.py -- corpo.json... : túnica lisa (sem golas, botões nem bolsos), colada ao corpo e com os mesmos pesos
import bpy,bmesh,json,sys,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
for f in sys.argv[sys.argv.index('--')+1:]:
    d=json.load(open(f));W=np.array(d['w']).reshape(-1,3);ID=np.array(d['id']);A=np.array(d['arm']);G=np.array(d['g']);MI=np.array(d['mi']);SI=np.array(d['si']).reshape(-1,4);SW=np.array(d['sw']).reshape(-1,4);J=d['J']
    n=ID.max()+1;P=np.zeros((n,3));P[ID]=W;rep=np.zeros(n,int);rep[ID]=np.arange(len(ID))
    T=ID.reshape(-1,3);ok=(MI.reshape(-1,3)==0).all(1)&(G[:,0].reshape(-1,3)<.6).all(1)&(W[:,1].reshape(-1,3)>J['Pelvis'][1]-.16).all(1);T=T[ok];T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
    def obj(nome,v,t):
        m=bpy.data.meshes.new(nome);m.from_pydata(v.tolist(),[],t.tolist());m.update();o=bpy.data.objects.new(nome,m);bpy.context.scene.collection.objects.link(o);return o
    usa=np.unique(T);mp=-np.ones(n,int);mp[usa]=np.arange(len(usa));bv=P[usa];bt=mp[T];orig=obj('o',bv,bt);o=obj('t',bv,bt)
    bm=bmesh.new();bm.from_mesh(o.data)
    # só a casca maior (botões e cintos soltos saem)
    bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0);bm.to_mesh(o.data);bm.free()
    bpy.context.view_layer.objects.active=o
    def mod(t,**k):
        m=o.modifiers.new('m',t);[setattr(m,a,b) for a,b in k.items()];bpy.ops.object.modifier_apply(modifier=m.name)
    mod('SOLIDIFY',thickness=.03,offset=1);mod('REMESH',mode='VOXEL',voxel_size=.013,use_smooth_shade=True)
    mod('SMOOTH',factor=.5,iterations=14)
    arv=BVHTree.FromPolygons([Vector(x) for x in bv],bt.tolist())
    def empurra(folga):
        for v in o.data.vertices:
            c,nn,i,dist=arv.find_nearest(v.co)
            e=v.co-c;s=1 if e.dot(nn)>=0 else -1
            if s*dist<folga: v.co=c+nn*folga if s<0 or dist<1e-5 else c+e.normalized()*folga
    for it in range(3): empurra(.014);mod('SMOOTH',factor=.5,iterations=5 if it<2 else 2)
    empurra(.011)
    # tampa interior: fica só a casca de fora
    bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table();vis=set();best=[]
    for f0 in bm.faces:
        if f0.index in vis: continue
        st=[f0];c=[];vis.add(f0.index)
        while st:
            x=st.pop();c.append(x)
            for e in x.edges:
                for y in e.link_faces:
                    if y.index not in vis: vis.add(y.index);st.append(y)
        if len(c)>len(best): best=c
    k=set(best);bmesh.ops.delete(bm,geom=[x for x in bm.faces if x not in k],context='FACES');bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free()
    nf=len(o.data.polygons)
    if nf>15000: mod('DECIMATE',ratio=15000/nf)
    from mathutils.kdtree import KDTree
    nb=SI.max()+1;WB=np.zeros((n,nb))
    for q in range(4): np.add.at(WB,(np.arange(n),SI[rep,q]),SW[rep,q])
    AR=A[rep]
    def guarda(me,usa,bv,ext):
        v=np.array([x.co[:] for x in me.vertices]);nr=np.array([x.normal[:] for x in me.vertices]);t=[list(x.vertices) for x in me.polygons];si=[];sw=[];ar=[]
        kd=KDTree(len(usa));[kd.insert(Vector(x),i) for i,x in enumerate(bv)];kd.balance()
        for x in v:
            z=kd.find_n(Vector(x),8);e=np.array([1/(a[2]+.006)**2 for a in z]);e/=e.sum();ix=usa[[a[1] for a in z]];w=(WB[ix]*e[:,None]).sum(0);o4=np.argsort(-w)[:4];w4=w[o4]/w[o4].sum();si+=o4.tolist();sw+=[round(float(a),4) for a in w4];ar.append(round(float((AR[ix]*e).sum()),4))
        json.dump(dict(v=[round(float(a),5) for a in v.ravel()],n=[round(float(a),3) for a in nr.ravel()],t=[a for x in t for a in x],si=si,sw=sw,a=ar),open(f.replace('/corpo/','/blend/').replace('.json',ext),'w'));print(ext,f.split('/')[-1],len(v),len(t),flush=True)
    guarda(o.data,usa,bv,'.tun.json')
    # braços e pernas nus: volume liso com o perfil de um membro verdadeiro, no lugar das mangas e calças
    fem='Female' in f
    for lado in (1,-1):
        pass
    JL={k:np.array(x) for k,x in J.items()}
    T=ID.reshape(-1,3);L0=G[:,3].reshape(-1,3);ok=(MI.reshape(-1,3)==0).all(1)&(((A.reshape(-1,3)>.12).all(1)&(G[:,0].reshape(-1,3)<.75).all(1))|((L0>.55).all(1)))
    T=T[ok];T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];usa=np.unique(T);mp=-np.ones(n,int);mp[usa]=np.arange(len(usa));bv=P[usa];o=obj('m',bv,mp[T]);bpy.context.view_layer.objects.active=o
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0);bm.to_mesh(o.data);bm.free()
    mod('SOLIDIFY',thickness=.03,offset=1);mod('REMESH',mode='VOXEL',voxel_size=.012,use_smooth_shade=True);mod('SMOOTH',factor=.5,iterations=25)
    bm=bmesh.new();bm.from_mesh(o.data);vis=set();gr={}
    for f0 in bm.faces:
        if f0.index in vis: continue
        st=[f0];c=[];vis.add(f0.index)
        while st:
            x=st.pop();c.append(x)
            for e in x.edges:
                for y in e.link_faces:
                    if y.index not in vis: vis.add(y.index);st.append(y)
        c=[x for x in c if min(v.co.x for v in x.verts)*max(v.co.x for v in x.verts)>0]
        if not c: continue
        m=c[0].calc_center_median();k=(m.x>0,m.y>JL['Spine'][1]-.02 or abs(m.x)>.32)
        if len(c)>len(gr.get(k,[])): gr[k]=c
    k=set(x for c in gr.values() for x in c);bmesh.ops.delete(bm,geom=[x for x in bm.faces if x not in k],context='FACES');bm.to_mesh(o.data);bm.free()
    PF=[('UpperArm','Forearm',[.056,.055,.053,.046,.042]),('Forearm','Hand',[.042,.047,.043,.034,.029]),('Thigh','Calf',[.094,.088,.078,.066,.056]),('Calf','Foot',[.054,.059,.053,.041,.036])];k0=.86 if fem else 1.04
    for v in o.data.vertices:
        x=np.array(v.co);lado=1 if x[0]>0 else -1;best=None
        for a,b,pf in PF:
            p=JL['L_'+a]*[lado,1,1];q=JL['L_'+b]*[lado,1,1];ab=q-p;t=float(np.clip((x-p)@ab/(ab@ab),0,1));c=p+ab*t;r=np.linalg.norm(x-c)
            if best is None or r<best[0]: best=(r,c,t,pf,a)
        r,c,t,pf,a=best;alvo=np.interp(t,[0,.25,.5,.75,1],pf)*k0
        d=(x-c)/max(r,1e-5)
        if a=='Calf': d2=d.copy();alvo*=1+.14*max(0,-d2[2])*(1-abs(t-.28)*2.2 if abs(t-.28)<.45 else 0)
        v.co=Vector(c+d*(alvo*.9+min(r,alvo*1.25)*.1))
    mod('SMOOTH',factor=.5,iterations=5)
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();nf=len(o.data.polygons)
    if nf>9000: mod('DECIMATE',ratio=9000/nf)
    guarda(o.data,usa,bv,'.pele.json')
    for q in list(bpy.data.objects): bpy.data.objects.remove(q,do_unlink=True)
