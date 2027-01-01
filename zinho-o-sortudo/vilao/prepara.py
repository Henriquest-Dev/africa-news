# elenco + cenários -> assets/vilao (texturas 1k, estilo desenhado)
import glob,os,sys,shutil,cv2
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
cv2.setNumThreads(1);from desenha import desenha
A='../assets/vilao/';R='/home/user/microsoft/microsoft-rocketbox/Assets/'
def gente(d):
    n=os.path.basename(d);o=A+'gente/'+n;os.makedirs(o+'/d',exist_ok=True)
    if os.path.exists(o+'/ok'): return
    shutil.copy(f'{d}/Export/{n}_facial.fbx',o+'/m.fbx')
    for t in glob.glob(d+'/Textures/*.tga'):
        k=os.path.basename(t)[:-4];k=k[k.index('_')+1:]
        if 'specular' in k: continue
        i=Image.open(t).resize((1024,1024),Image.LANCZOS)
        if 'opacity' in k: i.save(f'{o}/d/{k}.png')
        else:
            p=f'{o}/{k}.jpg';i.convert('RGB').save(p,quality=92)
            if 'color' in k: cv2.imwrite(f'{o}/d/{k}.jpg',desenha(cv2.imread(p),(5,22),.3,1.1),[1,93])
    open(o+'/ok','w').close();return n
def fundo(f):
    o=A+'fundo/'+os.path.basename(f)
    if not os.path.exists(o): a=cv2.imread(f);a=cv2.resize(a,(8192,4096),interpolation=cv2.INTER_AREA) if a.shape[1]!=8192 else a;cv2.imwrite(o,desenha(a),[1,92])
    return o
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e:
        g=list(e.map(gente,sorted(d for d in glob.glob(R+'Avatars/*/*') if glob.glob(d+'/Export/*_facial.fbx'))));print(len(g),'pessoas',flush=True)
        for o in e.map(fundo,sorted(glob.glob(A+'hdri/*.jpg'))): print(o,flush=True)
