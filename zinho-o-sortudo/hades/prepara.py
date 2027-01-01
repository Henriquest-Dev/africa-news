# texturas e céus com o acabamento desenhado -> assets/hades/d
import glob,os,sys,cv2
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../vilao'));from desenha import desenha
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/hades/');cv2.setNumThreads(1)
def f(p):
    o=A+'d/'+os.path.basename(p)
    if os.path.exists(o): return
    i=cv2.imread(p);ceu='/hdri/' in p;i=cv2.resize(i,(4096,2048) if ceu else (1536,1536),interpolation=cv2.INTER_AREA);cv2.imwrite(o,i if ceu else desenha(i,(5,22),.3,1.08),[1,92])
if __name__=='__main__':
    os.makedirs(A+'d',exist_ok=True)
    with ProcessPoolExecutor(4) as e: list(e.map(f,[p for p in glob.glob(A+'tex/*.jpg') if not p.endswith('_n.jpg')]+glob.glob(A+'hdri/*.jpg')))
    print(len(os.listdir(A+'d')))
